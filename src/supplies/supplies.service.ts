import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Supply } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import type { CreateSupplyDto } from './dto/create-supply.dto';
import type { ListSuppliesQueryDto } from './dto/list-supplies.query';
import type { UpdateSupplyDto } from './dto/update-supply.dto';
import { toStockDecimalString, toStockString } from './stock-math';

@Injectable()
export class SuppliesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSupplyDto) {
    const name = dto.name.trim();

    try {
      const supply = await this.prisma.supply.create({
        data: {
          name,
          unit: dto.unit.trim(),
          minStock: toStockDecimalString(dto.minStock ?? 0),
          active: dto.active ?? true,
        },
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

  /** Stock y mínimo viajan como string con dos decimales, no como Decimal. */
  protected serialize(supply: Supply) {
    return {
      ...supply,
      stock: toStockString(supply.stock),
      minStock: toStockString(supply.minStock),
    };
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
