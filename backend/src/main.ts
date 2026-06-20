import { setup } from '@/lib/swagger';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { GlobalErrorInterceptor } from './common/error-handling/global-error.interceptor';
import { EndpointLogInterceptor } from './common/interceptors/endpoints-log.interceptor';

const logger = new Logger('Bootstrap');

// @TODO: REVIEW if this is extractable
const isProd = process.env.NODE_ENV === 'production';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    // @TODO: Move to nestjs-pino for full logger integration
    new FastifyAdapter({
      logger: isProd
        ? {
            level: 'info',
          }
        : {
            level: 'debug',
            transport: {
              options: {
                colorize: true,
                ignore: 'pid,hostname',
                translateTime: 'SYS:HH:MM:ss.l',
              },
              target: 'pino-pretty',
            },
          },
    }),
    { rawBody: true }, // Critical for webhook signature verification.
  );

  app.useGlobalInterceptors(new GlobalErrorInterceptor());
  app.useGlobalPipes(
    new ValidationPipe({
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
      stopAtFirstError: true,
      transform: true,
      whitelist: true,
    }),
  );
  app.use(helmet());
  app.enableCors();
  app.useGlobalInterceptors(new EndpointLogInterceptor());

  setup(app, {
    description: 'Documentation for the VMonitor private API',
    endpoint: 'docs',
    plugins: {
      authPlugin: true,
      collapsePlugin: true,
    },
    title: 'VMonitor Docs',
  });

  logger.log(
    `Application setup completed. Starting server on http://0.0.0.0:3000...`,
  );
  logger.log(
    'Note that 0.0.0.0 makes the server publicly available. This should only be set for internal Docker usage.',
  );

  await app.listen(3000, '0.0.0.0');
}

bootstrap().catch((err) => {
  logger.error('Error during app bootstrap: ', err);
});
