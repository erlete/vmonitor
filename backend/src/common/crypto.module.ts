import { Global, Module } from '@nestjs/common';
import { EncryptionService } from './services/encryption.service';

/**
 * Provides {@link EncryptionService} for encrypting secrets at rest. Global so
 * any feature module can inject it without re-importing (ConfigModule, which it
 * depends on, is already global).
 */
@Global()
@Module({
  exports: [EncryptionService],
  providers: [EncryptionService],
})
export class CryptoModule {}
