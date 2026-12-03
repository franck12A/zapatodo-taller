import { MovementType } from '@prisma/client';
import {
  IsDefined,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

import { MAX_STOCK } from './create-supply.dto';

/**
 * ENTRADA y SALIDA reciben `quantity` (siempre positiva: el tipo define el
 * signo); AJUSTE recibe `stock`, el valor final al que queda el insumo.
 */
export class CreateMovementDto {
  @IsEnum(MovementType, {
    message: `type debe ser uno de: ${Object.values(MovementType).join(', ')}`,
  })
  type!: MovementType;

  @ValidateIf((dto: CreateMovementDto) => dto.type !== MovementType.AJUSTE)
  @IsDefined({ message: 'quantity es obligatorio para ENTRADA y SALIDA' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(MAX_STOCK)
  quantity?: number;

  @ValidateIf((dto: CreateMovementDto) => dto.type === MovementType.AJUSTE)
  @IsDefined({ message: 'stock es obligatorio para AJUSTE' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_STOCK)
  stock?: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  orderId?: string;
}
