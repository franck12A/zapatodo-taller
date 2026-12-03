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

import { MAX_STOCK } from './create-supply.dto';

/**
 * El stock no se edita acá: solo cambia con movimientos, para que el historial
 * explique siempre cómo llegó a su valor.
 */
export class UpdateSupplyDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(10)
  unit?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_STOCK)
  minStock?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
