import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters';
import { TransformInterceptor } from './common/interceptors';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const configService = app.get(ConfigService);
  const logger = app.get(Logger);

  app.useLogger(logger);

  app.use(helmet());

  const corsOrigin = configService.getOrThrow<string>('app.cors.origin');
  const isWildcard = corsOrigin === '*';

  app.enableCors({
    origin: isWildcard ? '*' : corsOrigin.split(',').map((o) => o.trim()),
    credentials: !isWildcard,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  const globalPrefix = 'api/v1';
  app.setGlobalPrefix(globalPrefix);

  const swaggerEnabled = configService.getOrThrow<boolean>('app.swagger.enabled');
  const swaggerPath = configService.getOrThrow<string>('app.swagger.path');

  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('NestJS Scaffold API')
      .setDescription('API documentation for the NestJS scaffold.')
      .setVersion('1.0.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          in: 'header',
        },
        'access-token',
      )
      .addServer(`/${globalPrefix}`)
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(swaggerPath, app, document, {
      swaggerOptions: {
        persistAuthorization: true,
      },
    });
  }

  const port = configService.getOrThrow<number>('app.port');

  await app.listen(port);

  logger.log(`Application is running on: http://localhost:${port}/api/v1`);
  if (swaggerEnabled) {
    logger.log(`Swagger docs available at: http://localhost:${port}/${swaggerPath}`);
  }
}

bootstrap();
