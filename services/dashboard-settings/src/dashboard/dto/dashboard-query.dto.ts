import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class GetDashboardQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  @Matches(/^[a-zA-Z0-9_.-]*$/, {
    message: 'userTagId must contain only alphanumeric characters, underscores, dashes, or dots',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  userTagId?: string;

  @IsOptional()
  @IsString()
  @IsIn(['true', 'false', '1', '0', ''])
  fresh?: string;

  @IsOptional()
  @IsString()
  _t?: string;
}

export class InvalidateDashboardQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  @Matches(/^[a-zA-Z0-9_.-]*$/, {
    message: 'userTagId must contain only alphanumeric characters, underscores, dashes, or dots',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  userTagId?: string;
}
