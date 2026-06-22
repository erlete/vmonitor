import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CryptoModule } from './common/crypto.module';
import { AuditLogService } from './common/services/logging.service';
import { GithubModule } from './github/github.module';
import { setupPostgresTypeOrmConfig } from './lib/postgres';
import { RepositoryModule } from './repository/repository.module';
import { StatusModule } from './status/status.module';
import { WorkflowModule } from './workflow/workflow.module';

@Module({
  imports: [
    // region Config

    ConfigModule.forRoot({
      ignoreEnvFile: false,
      isGlobal: true,
    }),

    // region Redis/Bull

    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.getOrThrow<string>('BACKEND_REDIS_HOST'),
          password: configService.getOrThrow<string>('REDIS_BACKEND_PASSWORD'),
          port: configService.getOrThrow<number>('BACKEND_REDIS_PORT'),
        },
      }),
    }),

    // region TypeORM

    TypeOrmModule.forRoot(setupPostgresTypeOrmConfig()),

    // region App

    ScheduleModule.forRoot(),
    CryptoModule,
    GithubModule,
    RepositoryModule,
    WorkflowModule,
    StatusModule,
  ],
  providers: [Reflector, AuditLogService],
})
export class AppModule {}
