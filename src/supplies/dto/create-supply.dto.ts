import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/** Tope de Decimal(10, 2). */
export const MAX_STOCK = 99999999.99;

export class CreateSupplyDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(10)
  unit!: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_STOCK)
  minStock?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  /** Stock inicial: si es mayor a 0 queda registrado como una ENTRADA. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_STOCK)
  stock?: number;
}
