import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

/** La API solo recibe el número de página; el tamaño lo fija el servidor. */
export class ListMovementsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page debe ser un entero' })
  @Min(1, { message: 'page debe ser 1 o más' })
  page?: number;
}
