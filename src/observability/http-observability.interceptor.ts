import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { MetricsService } from './metrics.service';

@Injectable()
export class HttpObservabilityInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  constructor(private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const requestId = request.header('x-request-id')?.trim() || randomUUID();
    const startedAt = process.hrtime.bigint();

    response.setHeader('x-request-id', requestId);

    return next.handle().pipe(
      finalize(() => {
        const durationSeconds =
          Number(process.hrtime.bigint() - startedAt) / 1_000_000_000;
        const matchedRoute = request.route as { path?: unknown } | undefined;
        const route =
          typeof matchedRoute?.path === 'string'
            ? `${request.baseUrl}${matchedRoute.path}`
            : 'unmatched';
        const labels = {
          method: request.method,
          route,
          status_code: String(response.statusCode),
        };

        this.metrics.requestDuration.observe(labels, durationSeconds);
        if (response.statusCode >= 400) {
          this.metrics.requestErrors.inc(labels);
        }

        this.logger.log(
          JSON.stringify({
            event: 'http_request',
            requestId,
            method: request.method,
            route,
            statusCode: response.statusCode,
            durationMs: Math.round(durationSeconds * 1000),
          }),
        );
      }),
    );
  }
}
