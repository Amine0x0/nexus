import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDefined,
  IsIn,
  IsOptional,
  IsString,
} from 'class-validator';

/**
 * Bulk import of schedule rows.
 *
 * `data` is either an array of row objects (`format: 'json'`) or the raw text of
 * a CSV file (`format: 'csv'`). Sending the CSV as a JSON string keeps the
 * endpoint on the already-configured JSON body limit and avoids adding a
 * multipart dependency; the file is read in the browser with `File.text()`.
 */
export class ImportScheduleDto {
  @IsIn(['json', 'csv'])
  format!: 'json' | 'csv';

  /** Validate and preview without writing anything. */
  @IsOptional()
  @IsBoolean()
  dryRun?: boolean;

  @IsDefined()
  data!: unknown;
}

/** Bulk delete of up to 100 owned rows in one call. */
export class BulkDeleteDto {
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  ids!: string[];
}
