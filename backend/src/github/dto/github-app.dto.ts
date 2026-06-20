import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

/**
 * Public, non-secret view of a GitHub App. The private key and webhook secret
 * are never serialized - only a key fingerprint is exposed for identification.
 */
export class GithubAppDto {
  @ApiProperty({ format: 'uuid', type: 'string' })
  id: string;

  @ApiProperty({
    description: 'Internal key (= GitHub App slug).',
    type: 'string',
  })
  key: string;

  @ApiProperty({ type: 'string' })
  appId: string;

  @ApiProperty({ type: 'string' })
  name: string;

  @ApiProperty({ type: 'boolean' })
  enabled: boolean;

  @ApiPropertyOptional({
    description: 'Short SHA-256 of the private key (not a secret).',
    nullable: true,
    type: 'string',
  })
  fingerprint: null | string;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: 'string' })
  lastValidatedAt: Date | null;

  @ApiProperty({ format: 'date-time', type: 'string' })
  createdAt: Date;

  @ApiProperty({ format: 'date-time', type: 'string' })
  updatedAt: Date;
}

/**
 * Create payload. `privateKeyPem` + `webhookSecret` are write-only and validated
 * against GitHub before persisting.
 */
export class CreateGithubAppDto {
  @ApiProperty({
    description: 'Internal key (= GitHub App slug).',
    type: 'string',
  })
  @IsString()
  @IsNotEmpty()
  key: string;

  @ApiProperty({ type: 'string' })
  @IsString()
  @IsNotEmpty()
  appId: string;

  @ApiProperty({ type: 'string' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'PEM private key (PKCS#1/PKCS#8).',
    type: 'string',
  })
  @IsString()
  @IsNotEmpty()
  privateKeyPem: string;

  @ApiProperty({ description: 'GitHub App webhook secret.', type: 'string' })
  @IsString()
  @IsNotEmpty()
  webhookSecret: string;
}

/**
 * Partial update. Provide `privateKeyPem` to rotate the key (re-validated), and
 * `webhookSecret` to rotate the secret. Identity (`key`, `appId`) is immutable.
 */
export class UpdateGithubAppDto {
  @ApiPropertyOptional({ type: 'string' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({ type: 'boolean' })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({
    description: 'New PEM private key to rotate to.',
    type: 'string',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  privateKeyPem?: string;

  @ApiPropertyOptional({
    description: 'New webhook secret to rotate to.',
    type: 'string',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  webhookSecret?: string;
}
