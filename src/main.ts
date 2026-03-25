import compression from '@fastify/compress';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import cors from '@fastify/cors';
import {
  ValidationPipe,
  type ExceptionFilter,
  type NestInterceptor,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { DataSource } from 'typeorm';

import { AppModule } from './app.module';
import { SwaggerConfig } from './config/swagger.config';
import { GlobalExceptionFilter } from './core/filters/global-exception.filter';
import { LoggingInterceptor } from './core/interceptors/logging.interceptor';

async function configureApp(app: NestFastifyApplication): Promise<void> {
  await app.register(cors as never, {
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(helmet as never, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: [`'self'`],
        connectSrc: [`'self'`, '*'],
        styleSrc: [`'self'`, `'unsafe-inline'`, 'https://fonts.googleapis.com'],
        scriptSrc: [`'self'`, `'unsafe-inline'`, `'unsafe-eval'`],
        imgSrc: [`'self'`, 'data:', 'https:'],
        fontSrc: [`'self'`, 'https://fonts.gstatic.com'],
      },
    },
  });

  await app.register(compression as never, {
    encodings: ['gzip', 'deflate'],
  });

  await app.register(multipart as never, {
    limits: { fileSize: 10 * 1024 * 1024 },
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter() as ExceptionFilter);
  app.useGlobalInterceptors(new LoggingInterceptor() as NestInterceptor);
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      logger: true,
      trustProxy: true,
    }),
  );

  // Load timezone from database
  try {
    const dataSource = app.get(DataSource);
    const result = await dataSource.query(
      "SELECT defaultTimezone FROM global_parameters WHERE status = 'ACTIVE' LIMIT 1"
    );

    if (result?.[0]?.defaulttimezone) {
      process.env.TZ = result[0].defaulttimezone;
    } else {
      process.env.TZ = 'Asia/Kolkata';
    }
  } catch (error) {
    process.env.TZ = 'Asia/Kolkata';
  }

  console.log('Server started at:', new Date().toString());

  app.setGlobalPrefix('api/v1');

  await configureApp(app);

  const configService = app.get(ConfigService);
  const swaggerConfig = new SwaggerConfig(configService);
  swaggerConfig.setupSwagger(app);

  const port = Number(process.env.PORT) || 3000;

  await app.listen(port, '0.0.0.0');

  console.log(`🚀 Application running on: http://localhost:${port}`);
  console.log(`🔗 API available at: http://localhost:${port}/api/v1`);
  console.log(`📚 Swagger docs available at: http://localhost:${port}/swagger`);
}

void bootstrap();