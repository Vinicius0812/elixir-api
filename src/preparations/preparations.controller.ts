import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/authenticated-request';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Throttle } from '@nestjs/throttler';
import { CompletePreparationDto } from './dto/complete-preparation.dto';
import { ListPreparationsQueryDto } from './dto/list-preparations-query.dto';
import { StartPreparationDto } from './dto/start-preparation.dto';
import { PreparationsService } from './preparations.service';

@UseGuards(JwtAuthGuard)
@Controller('preparations')
export class PreparationsController {
  constructor(private readonly preparationsService: PreparationsService) {}

  @Post()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  start(
    @Req() request: AuthenticatedRequest,
    @Body() dto: StartPreparationDto,
  ) {
    return this.preparationsService.start(request.user.id, dto.drinkId);
  }

  @Patch(':sessionId/complete')
  complete(
    @Req() request: AuthenticatedRequest,
    @Param('sessionId') sessionId: string,
    @Body() dto: CompletePreparationDto,
  ) {
    return this.preparationsService.complete(request.user.id, sessionId, dto);
  }

  @Get()
  history(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListPreparationsQueryDto,
  ) {
    return this.preparationsService.history(request.user.id, query);
  }
}
