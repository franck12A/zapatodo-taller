import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { ChangeStatusDto } from './dto/change-status.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  ListOrdersQueryDto,
  ReadyPendingQueryDto,
} from './dto/list-orders.query';
import { UpdateOrderDto } from './dto/update-order.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  create(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListOrdersQueryDto) {
    return this.ordersService.findAll(query);
  }

  // Declarada antes de @Get(':id') para que "ready-pending" no se tome como id.
  @Get('ready-pending')
  findReadyPending(@Query() query: ReadyPendingQueryDto) {
    return this.ordersService.findReadyPending(query.days);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ordersService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateOrderDto) {
    return this.ordersService.update(id, dto);
  }

  @Post(':id/status')
  @HttpCode(HttpStatus.OK)
  changeStatus(@Param('id') id: string, @Body() dto: ChangeStatusDto) {
    return this.ordersService.changeStatus(id, dto.to);
  }

  @Post(':id/notified')
  @HttpCode(HttpStatus.OK)
  markNotified(@Param('id') id: string) {
    return this.ordersService.markNotified(id);
  }
}
