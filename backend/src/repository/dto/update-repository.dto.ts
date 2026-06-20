import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsOptional, IsString } from 'class-validator';

/**
 * Data Transfer Object for updating single repository settings.
 */
export class UpdateRepositoryDto {
  @ApiPropertyOptional({
    description:
      'If true, the repo is excluded from audits/ops that respect ignored.',
    example: false,
    type: Boolean,
  })
  @IsBoolean()
  @IsOptional()
  ignored?: boolean;
}

/**
 * Data Transfer Object for bulk updating repository settings.
 */
export class BulkUpdateRepositoryDto extends UpdateRepositoryDto {
  @ApiProperty({
    description: 'List of repository IDs to perform operations on',
    example: ['123e4567-e89b-12d3-a456-426614174000'],
    isArray: true,
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  repositoryIds: string[];
}
