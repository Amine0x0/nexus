import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsObject,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class RoadmapStepDto {
  @Transform(trim)
  @IsString()
  @MaxLength(200)
  title!: string;

  @IsString()
  @MaxLength(4000)
  objective!: string;

  @Transform(trim)
  @IsString()
  @MaxLength(120)
  estimatedDuration!: string;

  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(2000, { each: true })
  tasks!: string[];
}

export class RoadmapContentDto {
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  title!: string;

  @IsString()
  @MaxLength(2000)
  goal!: string;

  @IsString()
  @MaxLength(12000)
  overview!: string;

  @Transform(trim)
  @IsString()
  @MaxLength(120)
  estimatedDuration!: string;

  @IsArray()
  @ArrayMaxSize(100)
  @IsObject({ each: true })
  @Type(() => RoadmapStepDto)
  @ValidateNested({ each: true })
  steps!: RoadmapStepDto[];
}

export class CreateRoadmapDto extends RoadmapContentDto {}

export class UpdateRoadmapDto extends RoadmapContentDto {}
