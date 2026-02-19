import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '@/app.module';
import { AllExceptionsFilter } from '@/common/filters';
import { TransformInterceptor } from '@/common/interceptors';
import { PrismaService } from '@/database/prisma.service';
import { Server } from 'http';

describe('AppController (e2e)', () => {
  let app: INestApplication;
  let prismaService: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalInterceptors(new TransformInterceptor());
    app.setGlobalPrefix('api/v1');

    await app.init();

    prismaService = app.get(PrismaService);
  });

  afterAll(async () => {
    if (prismaService) {
      await prismaService.user.deleteMany().catch(() => undefined);
    }

    if (app) {
      await app.close();
    }
  });

  it('should return 404 for unknown routes', () => {
    return request(app.getHttpServer() as Server)
      .get('/api/v1/unknown')
      .expect(404);
  });
});
