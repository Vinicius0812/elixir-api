import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminListDrinksQueryDto } from './dto/admin-list-drinks-query.dto';
import { CreateDrinkDto } from './dto/create-drink.dto';
import { UpdateDrinkDto } from './dto/update-drink.dto';
import { DrinksService } from './drinks.service';

@Controller('admin/drinks')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminDrinksController {
  constructor(private readonly drinksService: DrinksService) {}

  @Get()
  findAll(@Query() query: AdminListDrinksQueryDto) {
    return this.drinksService.findAllForAdmin(query);
  }

  @Post()
  create(@Body() createDrinkDto: CreateDrinkDto) {
    return this.drinksService.create(createDrinkDto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDrinkDto: UpdateDrinkDto) {
    return this.drinksService.update(id, updateDrinkDto);
  }

  @Delete(':id')
  archive(@Param('id') id: string) {
    return this.drinksService.archive(id);
  }
}
