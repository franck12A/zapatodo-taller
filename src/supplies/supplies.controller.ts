import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { CreateMovementDto } from './dto/create-movement.dto';
import { CreateSupplyDto } from './dto/create-supply.dto';
import { ListMovementsQueryDto } from './dto/list-movements.query';
import { ListSuppliesQueryDto } from './dto/list-supplies.query';
import { UpdateSupplyDto } from './dto/update-supply.dto';
import { SuppliesService } from './supplies.service';

@Controller('supplies')
export class SuppliesController {
  constructor(private readonly suppliesService: SuppliesService) {}

  @Post()
  create(@Body() dto: CreateSupplyDto) {
    return this.suppliesService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListSuppliesQueryDto) {
    return this.suppliesService.findAll(query);
  }

  // Declarada antes de las rutas con :id para que "low-stock" no se tome como id.
  @Get('low-stock')
  findLowStock() {
    return this.suppliesService.findLowStock();
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateSupplyDto) {
    return this.suppliesService.update(id, dto);
  }

  @Post(':id/movements')
  registerMovement(@Param('id') id: string, @Body() dto: CreateMovementDto) {
    return this.suppliesService.createMovement(id, dto);
  }

  @Get(':id/movements')
  findMovements(
    @Param('id') id: string,
    @Query() query: ListMovementsQueryDto,
  ) {
    return this.suppliesService.findMovements(id, query);
  }
}
