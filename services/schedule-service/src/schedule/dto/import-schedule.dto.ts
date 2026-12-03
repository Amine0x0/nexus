import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDefined,
  IsIn,
  IsOptional,
  IsString,
} from 'class-validator';

export class ImportScheduleDto {
  @IsIn(['json', 'csv'])
  format!: 'json' | 'csv';

  @IsOptional()
  @IsBoolean()
  dryRun?: boolean;

  @IsDefined()
  data!: unknown;
}

export class BulkDeleteDto {
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  ids!: string[];
}
