import { OrderStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class ChangeStatusDto {
  @IsEnum(OrderStatus, {
    message: `to debe ser uno de: ${Object.values(OrderStatus).join(', ')}`,
  })
  to!: OrderStatus;
}
