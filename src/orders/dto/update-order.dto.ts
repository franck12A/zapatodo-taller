import {
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/**
 * PATCH /orders/:id edita datos de la orden, nunca el estado: `status` no está
 * declarado, así que con forbidNonWhitelisted el request devuelve 400.
 * El estado solo cambia por POST /orders/:id/status.
 */
export class UpdateOrderDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  repairTypeId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  deposit?: number;

  @IsOptional()
  @IsISO8601()
  estimatedDate?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  photoUrl?: string;
}
