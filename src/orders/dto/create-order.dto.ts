import { Type } from 'class-transformer';
import {
  IsDefined,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

import { IsNotGreaterThan } from '../../common/validators/is-not-greater-than.decorator';

export class OrderCustomerDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @IsString()
  @MinLength(4)
  @MaxLength(40)
  phone!: string;
}

export class CreateOrderDto {
  @IsDefined()
  @ValidateNested()
  @Type(() => OrderCustomerDto)
  customer!: OrderCustomerDto;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  repairTypeId?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(500)
  description!: string;

  @IsInt()
  @Min(0)
  price!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @IsNotGreaterThan('price', {
    message: 'la seña no puede ser mayor que el precio',
  })
  deposit?: number;

  @IsOptional()
  @IsISO8601()
  estimatedDate?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  photoUrl?: string;
}
