import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MovementType, Prisma, StockMovement, Supply } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import type { CreateMovementDto } from './dto/create-movement.dto';
import type { CreateSupplyDto } from './dto/create-supply.dto';
import type { ListMovementsQueryDto } from './dto/list-movements.query';
import type { ListSuppliesQueryDto } from './dto/list-supplies.query';
import type { UpdateSupplyDto } from './dto/update-supply.dto';
import {
  buildInactiveSupplyMessage,
  buildInsufficientStockMessage,
  composeMovementNote,
  computeAdjustmentDifference,
  formatAdjustmentNote,
  toStockDecimalString,
  toStockString,
} from './stock-math';

const INITIAL_STOCK_NOTE = 'Stock inicial';

/** Tamaño de página fijo del historial, igual que el listado de órdenes. */
export const MOVEMENTS_PAGE_SIZE = 20;

@Injectable()
export class SuppliesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * El alta y su stock inicial van juntos: si el insumo arranca con stock, ese
   * valor tiene que tener su ENTRADA en el historial.
   */
  async create(dto: CreateSupplyDto) {
    const name = dto.name.trim();
    const initialStock = dto.stock ?? 0;

    try {
      const supply = await this.prisma.$transaction(async (tx) => {
        const created = await tx.supply.create({
          data: {
            name,
            unit: dto.unit.trim(),
            stock: toStockDecimalString(initialStock),
            minStock: toStockDecimalString(dto.minStock ?? 0),
            active: dto.active ?? true,
          },
        });

        if (initialStock > 0) {
          await tx.stockMovement.create({
            data: {
              supplyId: created.id,
              type: MovementType.ENTRADA,
              quantity: toStockDecimalString(initialStock),
              note: INITIAL_STOCK_NOTE,
            },
          });
        }

        return created;
      });

      return this.serialize(supply);
    } catch (error: unknown) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException(
          `Ya existe un insumo con el nombre "${name}".`,
        );
      }

      throw error;
    }
  }

  async findAll(query: ListSuppliesQueryDto) {
    const supplies = await this.prisma.supply.findMany({
      where: query.active === undefined ? {} : { active: query.active },
      orderBy: { name: 'asc' },
    });

    return supplies.map((supply) => this.serialize(supply));
  }

  /**
   * Insumos activos que están en el mínimo o por debajo. Stock y mínimo son
   * columnas distintas, así que la comparación va en SQL y no en memoria.
   */
  async findLowStock() {
    const supplies = await this.prisma.$queryRaw<Supply[]>`
      SELECT id, name, unit, stock, "minStock", active
      FROM "Supply"
      WHERE active = true AND stock <= "minStock"
      ORDER BY name ASC
    `;

    return supplies.map((supply) => this.serialize(supply));
  }

  async update(id: string, dto: UpdateSupplyDto) {
    try {
      const supply = await this.prisma.supply.update({
        where: { id },
        data: {
          name: dto.name?.trim(),
          unit: dto.unit?.trim(),
          minStock:
            dto.minStock === undefined
              ? undefined
              : toStockDecimalString(dto.minStock),
          active: dto.active,
        },
      });

      return this.serialize(supply);
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(`No existe el insumo ${id}.`);
      }

      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException(
          `Ya existe un insumo con el nombre "${dto.name?.trim()}".`,
        );
      }

      throw error;
    }
  }

  /**
   * Todo movimiento actualiza el stock y deja su registro en la misma
   * transacción: o quedan las dos cosas, o no queda ninguna.
   */
  async createMovement(supplyId: string, dto: CreateMovementDto) {
    this.assertMovementPayload(dto);

    if (dto.orderId) {
      await this.assertOrderExists(dto.orderId);
    }

    return this.prisma.$transaction(async (tx) => {
      switch (dto.type) {
        case MovementType.ENTRADA:
          return this.registerEntry(tx, supplyId, dto);
        case MovementType.SALIDA:
          return this.registerExit(tx, supplyId, dto);
        default:
          return this.registerAdjustment(tx, supplyId, dto);
      }
    });
  }

  async findMovements(supplyId: string, query: ListMovementsQueryDto) {
    const supply = await this.prisma.supply.findUnique({
      where: { id: supplyId },
      select: { id: true },
    });

    if (!supply) {
      throw new NotFoundException(`No existe el insumo ${supplyId}.`);
    }

    const page = query.page ?? 1;
    const where = { supplyId };

    const [movements, total] = await this.prisma.$transaction([
      this.prisma.stockMovement.findMany({
        where,
        // id desempata los movimientos del mismo milisegundo para que la
        // paginación no repita ni saltee filas.
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * MOVEMENTS_PAGE_SIZE,
        take: MOVEMENTS_PAGE_SIZE,
      }),
      this.prisma.stockMovement.count({ where }),
    ]);

    return {
      data: movements.map((movement) => this.serializeMovement(movement)),
      meta: {
        page,
        pageSize: MOVEMENTS_PAGE_SIZE,
        total,
        totalPages: Math.ceil(total / MOVEMENTS_PAGE_SIZE),
      },
    };
  }

  /** Entrada: el stock sube en el propio UPDATE, sin leer antes. */
  private async registerEntry(
    tx: Prisma.TransactionClient,
    supplyId: string,
    dto: CreateMovementDto,
  ) {
    const quantity = toStockDecimalString(dto.quantity as number);

    // El insumo inactivo no recibe movimientos: la condición va en el WHERE.
    const [supply] = await tx.$queryRaw<Supply[]>`
      UPDATE "Supply"
      SET stock = stock + ${quantity}::numeric
      WHERE id = ${supplyId} AND active = true
      RETURNING id, name, unit, stock, "minStock", active
    `;

    if (!supply) {
      return this.throwSupplyNotMovable(tx, supplyId);
    }

    const movement = await this.createMovementRecord(tx, supplyId, dto, quantity);

    return this.movementResponse(supply, movement);
  }

  /**
   * Salida: la condición de stock vive en el WHERE del UPDATE. Si otra petición
   * consumió el stock mientras esta esperaba el lock de la fila, el UPDATE no
   * afecta ninguna fila y el stock nunca queda negativo.
   */
  private async registerExit(
    tx: Prisma.TransactionClient,
    supplyId: string,
    dto: CreateMovementDto,
  ) {
    const quantity = toStockDecimalString(dto.quantity as number);

    const [supply] = await tx.$queryRaw<Supply[]>`
      UPDATE "Supply"
      SET stock = stock - ${quantity}::numeric
      WHERE id = ${supplyId} AND active = true AND stock >= ${quantity}::numeric
      RETURNING id, name, unit, stock, "minStock", active
    `;

    if (!supply) {
      const current = await tx.supply.findUnique({ where: { id: supplyId } });

      if (!current) {
        throw new NotFoundException(`No existe el insumo ${supplyId}.`);
      }

      this.assertSupplyActive(current);

      throw new ConflictException(
        buildInsufficientStockMessage(
          current.name,
          current.unit,
          current.stock,
          quantity,
        ),
      );
    }

    const movement = await this.createMovementRecord(tx, supplyId, dto, quantity);

    return this.movementResponse(supply, movement);
  }

  /**
   * Ajuste: fija el stock en un valor absoluto y registra la diferencia. La
   * fila se bloquea para que el "antes" que se anota sea el real.
   */
  private async registerAdjustment(
    tx: Prisma.TransactionClient,
    supplyId: string,
    dto: CreateMovementDto,
  ) {
    const [current] = await tx.$queryRaw<
      Pick<Supply, 'name' | 'unit' | 'stock' | 'active'>[]
    >`
      SELECT name, unit, stock, active
      FROM "Supply"
      WHERE id = ${supplyId}
      FOR UPDATE
    `;

    if (!current) {
      throw new NotFoundException(`No existe el insumo ${supplyId}.`);
    }

    this.assertSupplyActive(current);

    const target = toStockDecimalString(dto.stock as number);
    const difference = computeAdjustmentDifference(current.stock, target);
    const defaultNote = formatAdjustmentNote(current.stock, target);

    const supply = await tx.supply.update({
      where: { id: supplyId },
      data: { stock: target },
    });

    const movement = await this.createMovementRecord(
      tx,
      supplyId,
      dto,
      difference.abs().toFixed(2),
      defaultNote,
    );

    return this.movementResponse(supply, movement);
  }

  private createMovementRecord(
    tx: Prisma.TransactionClient,
    supplyId: string,
    dto: CreateMovementDto,
    quantity: string,
    defaultNote?: string,
  ): Promise<StockMovement> {
    return tx.stockMovement.create({
      data: {
        supplyId,
        type: dto.type,
        quantity,
        note: composeMovementNote(defaultNote, dto.note),
        orderId: dto.orderId ?? null,
      },
    });
  }

  private assertMovementPayload(dto: CreateMovementDto): void {
    if (dto.type === MovementType.AJUSTE) {
      if (dto.stock === undefined) {
        throw new BadRequestException(
          'Un ajuste necesita stock: el valor final al que queda el insumo.',
        );
      }

      if (dto.quantity !== undefined) {
        throw new BadRequestException(
          'Un ajuste usa stock (valor final), no quantity.',
        );
      }

      return;
    }

    if (dto.quantity === undefined) {
      throw new BadRequestException(`${dto.type} necesita quantity.`);
    }
  }

  /**
   * Un UPDATE condicionado que no toca filas puede haber fallado por id
   * inexistente o por insumo inactivo; la relectura decide cuál de los dos.
   */
  private async throwSupplyNotMovable(
    tx: Prisma.TransactionClient,
    supplyId: string,
  ): Promise<never> {
    const current = await tx.supply.findUnique({ where: { id: supplyId } });

    if (!current) {
      throw new NotFoundException(`No existe el insumo ${supplyId}.`);
    }

    this.assertSupplyActive(current);

    // La entrada no depende del stock: si la fila existe, activa y el UPDATE
    // igual no afectó nada, es un error inesperado de la base.
    throw new ConflictException(
      `No se pudo registrar el movimiento del insumo ${supplyId}.`,
    );
  }

  private assertSupplyActive(supply: Pick<Supply, 'name' | 'active'>): void {
    if (!supply.active) {
      throw new ConflictException(buildInactiveSupplyMessage(supply.name));
    }
  }

  private async assertOrderExists(orderId: string): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true },
    });

    if (!order) {
      throw new BadRequestException(`El pedido ${orderId} no existe.`);
    }
  }

  private movementResponse(supply: Supply, movement: StockMovement) {
    return {
      supply: this.serialize(supply),
      movement: this.serializeMovement(movement),
    };
  }

  /** Stock y mínimo viajan como string con dos decimales, no como Decimal. */
  protected serialize(supply: Supply) {
    return {
      ...supply,
      stock: toStockString(supply.stock),
      minStock: toStockString(supply.minStock),
    };
  }

  protected serializeMovement(movement: StockMovement) {
    return {
      ...movement,
      quantity: toStockString(movement.quantity),
    };
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
