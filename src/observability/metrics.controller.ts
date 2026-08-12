import {
  Controller,
  Get,
  Header,
  Headers,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { MetricsService } from './metrics.service';

@ApiExcludeController()
@Controller('metrics')
export class MetricsController {
  constructor(
    private readonly metricsService: MetricsService,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  metrics(
    @Headers('x-metrics-token') providedToken: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    const expectedToken = this.configService.get<string>('METRICS_TOKEN');
    if (expectedToken && providedToken !== expectedToken) {
      throw new UnauthorizedException('Token de métricas inválido');
    }

    response.type(this.metricsService.contentType());
    return this.metricsService.metrics();
  }
}
