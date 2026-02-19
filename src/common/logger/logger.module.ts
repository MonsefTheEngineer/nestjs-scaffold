import { Module } from '@nestjs/common';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';

@Module({
  imports: [
    PinoLoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV !== 'production'
            ? {
                target: 'pino-pretty',
                options: {
                  messageKey: 'msg',
                  colorize: true,
                  singleLine: true,
                  translateTime: 'SYS:standard',
                },
              }
            : undefined,
        messageKey: 'msg',
        autoLogging: true,
        serializers: {
          req(req: { id: string; method: string; url: string }): {
            id: string;
            method: string;
            url: string;
          } {
            return {
              id: req.id,
              method: req.method,
              url: req.url,
            };
          },
          res(res: { statusCode: number }): { statusCode: number } {
            return {
              statusCode: res.statusCode,
            };
          },
        },
      },
    }),
  ],
})
export class LoggerModule {}
