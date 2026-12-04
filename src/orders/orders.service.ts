import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, Prisma } from '@prisma/client';

import { normalizePhone } from '../common/phone';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateOrderDto } from './dto/create-order.dto';
import type { ListOrdersQueryDto } from './dto/list-orders.query';
import type { UpdateOrderDto } from './dto/update-order.dto';
import {
  buildTransitionConflictMessage,
  validateTransition,
} from './order-status.transitions';

/** Tamaño de página fijo del listado: la API solo recibe `page`. */
export const ORDERS_PAGE_SIZE = 20;

/** Techo de la columna `Int4` de `Order.number`: por encima, Postgres falla. */
const ORDER_NUMBER_MAX = 2_147_483_647;

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_READY_PENDING_DAYS = 3;

const ORDER_INCLUDE = {
  customer: true,
  repairType: true,
  history: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.OrderInclude;

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrderDto) {
    const phone = this.normalizePhoneOrThrow(dto.customer.phone);

    if (dto.repairTypeId) {
      await this.assertRepairTypeExists(dto.repairTypeId);
    }

    const price = dto.price;
    const deposit = dto.deposit ?? 0;

    if (deposit > price) {
      throw new BadRequestException(
        'La seña no puede ser mayor que el precio.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // Reutiliza el cliente por teléfono ya normalizado.
      const existing = await tx.customer.findFirst({
        where: { phone },
        orderBy: { createdAt: 'asc' },
      });

      const customer =
        existing ??
        (await tx.customer.create({
          data: { name: dto.customer.name.trim(), phone },
        }));

      return tx.order.create({
        data: {
          customerId: customer.id,
          repairTypeId: dto.repairTypeId ?? null,
          description: dto.description.trim(),
          photoUrl: dto.photoUrl ?? null,
          price,
          deposit,
          estimatedDate: dto.estimatedDate ? new Date(dto.estimatedDate) : null,
          history: {
            create: [{ from: null, to: OrderStatus.RECIBIDO }],
          },
        },
        include: ORDER_INCLUDE,
      });
    });
  }

  async findAll(query: ListOrdersQueryDto) {
    const page = query.page ?? 1;
    const where = this.buildWhere(query);

    const [data, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: ORDER_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * ORDERS_PAGE_SIZE,
        take: ORDERS_PAGE_SIZE,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        pageSize: ORDERS_PAGE_SIZE,
        total,
        totalPages: Math.ceil(total / ORDERS_PAGE_SIZE),
      },
    };
  }

  async findOne(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: ORDER_INCLUDE,
    });

    if (!order) {
      throw new NotFoundException(`No existe la orden ${id}.`);
    }

    return order;
  }

  async update(id: string, dto: UpdateOrderDto) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      select: { id: true, price: true, deposit: true },
    });

    if (!order) {
      throw new NotFoundException(`No existe la orden ${id}.`);
    }

    const price = dto.price ?? order.price;
    const deposit = dto.deposit ?? order.deposit;

    if (deposit > price) {
      throw new BadRequestException(
        'La seña no puede ser mayor que el precio.',
      );
    }

    if (dto.repairTypeId) {
      await this.assertRepairTypeExists(dto.repairTypeId);
    }

    return this.prisma.order.update({
      where: { id },
      data: {
        repairTypeId: dto.repairTypeId,
        description: dto.description?.trim(),
        price: dto.price,
        deposit: dto.deposit,
        estimatedDate: dto.estimatedDate
          ? new Date(dto.estimatedDate)
          : undefined,
        photoUrl: dto.photoUrl,
      },
      include: ORDER_INCLUDE,
    });
  }

  /**
   * Cambia el estado de la orden en una sola transacción: valida la transición
   * con la función pura, actualiza la orden condicionada al estado de origen y
   * deja el registro de historial.
   */
  async changeStatus(id: string, to: OrderStatus) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        select: { id: true, number: true, status: true },
      });

      if (!order) {
        throw new NotFoundException(`No existe la orden ${id}.`);
      }

      const transition = validateTransition(order.status, to);

      if (!transition.ok) {
        throw new ConflictException(
          buildTransitionConflictMessage(
            order.number,
            order.status,
            to,
            transition.allowed,
          ),
        );
      }

      // El where incluye el estado de origen: si otra petición lo cambió entre
      // la lectura y el update, no se actualiza ninguna fila.
      const updated = await tx.order.updateMany({
        where: { id, status: order.status },
        data: this.buildStatusUpdate(to),
      });

      if (updated.count === 0) {
        const stillExists = await tx.order.count({ where: { id } });

        if (stillExists === 0) {
          throw new NotFoundException(`No existe la orden ${id}.`);
        }

        throw new ConflictException(
          `La orden #${order.number} cambió de estado mientras se procesaba el cambio. ` +
            'Recargá la orden y volvé a intentar.',
        );
      }

      await tx.orderStatusLog.create({
        data: { orderId: id, from: order.status, to },
      });

      return tx.order.findUniqueOrThrow({
        where: { id },
        include: ORDER_INCLUDE,
      });
    });
  }

  async markNotified(id: string) {
    try {
      return await this.prisma.order.update({
        where: { id },
        data: { notifiedAt: new Date() },
        include: ORDER_INCLUDE,
      });
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(`No existe la orden ${id}.`);
      }

      throw error;
    }
  }

  /** Órdenes LISTO hace al menos `days` días (para insistir con el retiro). */
  async findReadyPending(days?: number) {
    const pendingDays = days ?? DEFAULT_READY_PENDING_DAYS;
    const threshold = new Date(Date.now() - pendingDays * DAY_MS);

    return this.prisma.order.findMany({
      where: {
        status: OrderStatus.LISTO,
        readyAt: { lte: threshold },
      },
      include: ORDER_INCLUDE,
      orderBy: { readyAt: 'asc' },
    });
  }

  private buildStatusUpdate(
    to: OrderStatus,
  ): Prisma.OrderUpdateManyMutationInput {
    const now = new Date();

    switch (to) {
      case OrderStatus.LISTO:
        return { status: to, readyAt: now };
      case OrderStatus.RETIRADO:
        return { status: to, pickedUpAt: now };
      case OrderStatus.EN_TRABAJO:
        // Reingreso desde LISTO: la orden vuelve al taller, deja de estar lista
        // y hay que volver a avisar al cliente. Se limpian readyAt y notifiedAt
        // para que no quede como avisada/lista mientras se trabaja de nuevo.
        return { status: to, readyAt: null, notifiedAt: null };
      default:
        return { status: to };
    }
  }

  private buildWhere(query: ListOrdersQueryDto): Prisma.OrderWhereInput {
    const where: Prisma.OrderWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    const q = query.q?.trim();

    if (!q) {
      return where;
    }

    where.OR = this.buildSearchConditions(q);

    return where;
  }

  /**
   * Un `q` puede ser número de orden, teléfono o nombre. El número se usa solo
   * si son únicamente dígitos y entra en un Int4: `Order.number` es `Int4` y un
   * teléfono con código de país rompía la consulta entera. Si el texto tiene
   * forma de teléfono se normaliza con la misma función que el alta; si no, se
   * busca por nombre.
   */
  private buildSearchConditions(q: string): Prisma.OrderWhereInput[] {
    const conditions: Prisma.OrderWhereInput[] = [];
    const numeric = q.replace(/^#/, '').trim();

    if (/^\d+$/.test(numeric)) {
      const orderNumber = Number(numeric);

      if (orderNumber > 0 && orderNumber <= ORDER_NUMBER_MAX) {
        conditions.push({ number: orderNumber });
      }
    }

    const digits = q.replace(/\D/g, '');
    const looksLikePhone = /^[+\d\s()-]+$/.test(q) && digits.length >= 3;

    if (looksLikePhone) {
      const normalized = normalizePhone(q);

      if (normalized) {
        conditions.push({ customer: { phone: { contains: normalized } } });
      }

      conditions.push({ customer: { phone: { contains: digits } } });
    } else {
      conditions.push({
        customer: { name: { contains: q, mode: 'insensitive' } },
      });
    }

    return conditions;
  }

  private normalizePhoneOrThrow(raw: string): string {
    const phone = normalizePhone(raw);

    if (!phone) {
      throw new BadRequestException(
        `El teléfono "${raw}" no tiene un formato reconocible.`,
      );
    }

    return phone;
  }

  private async assertRepairTypeExists(repairTypeId: string): Promise<void> {
    const repairType = await this.prisma.repairType.findUnique({
      where: { id: repairTypeId },
      select: { id: true },
    });

    if (!repairType) {
      throw new BadRequestException(
        `El tipo de arreglo ${repairTypeId} no existe.`,
      );
    }
  }
}
