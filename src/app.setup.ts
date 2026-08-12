import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

function parseAllowedOrigins(value?: string) {
  return (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function configureApp(app: NestExpressApplication) {
  const configService = app.get(ConfigService);
  const allowedOrigins = parseAllowedOrigins(
    configService.get<string>('CORS_ORIGINS'),
  );

  app.use(helmet());
  app.useBodyParser('json', { limit: '32kb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '32kb' });
  app.enableCors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : false,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if (configService.get<boolean>('ENABLE_API_DOCS')) {
    const openApiConfig = new DocumentBuilder()
      .setTitle('Elixir API')
      .setDescription(
        'Catálogo, autenticação, favoritos, recomendações e administração do Elixir.',
      )
      .setVersion('2.0')
      .addBearerAuth()
      .build();
    const openApiDocument = SwaggerModule.createDocument(app, openApiConfig);
    SwaggerModule.setup('docs', app, openApiDocument, {
      jsonDocumentUrl: 'docs/openapi.json',
      swaggerOptions: {
        persistAuthorization: true,
      },
    });
  }
}
