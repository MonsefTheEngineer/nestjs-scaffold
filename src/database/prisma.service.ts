import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

const DEFAULT_MAX_RETRIES = 5;
const DEFAULT_RETRY_DELAY_MS = 3000;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit(): Promise<void> {
    const isTestEnvironment = process.env.NODE_ENV === 'test';
    const maxRetries = isTestEnvironment ? 1 : DEFAULT_MAX_RETRIES;
    const retryDelayMs = isTestEnvironment ? 250 : DEFAULT_RETRY_DELAY_MS;
    let retries = 0;

    while (retries < maxRetries) {
      try {
        await this.$connect();
        this.logger.log('Database connection established');
        return;
      } catch (error) {
        retries++;
        this.logger.warn(
          `Database connection attempt ${retries}/${maxRetries} failed. Retrying in ${retryDelayMs}ms...`,
        );
        if (retries >= maxRetries) {
          this.logger.error('Unable to connect to database after maximum retries');
          throw error;
        }
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
