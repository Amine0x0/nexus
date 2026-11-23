import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  IsIn,
} from 'class-validator';
import { CreateScheduleDto } from './create-schedule.dto.js';
import { PartialType } from '@nestjs/mapped-types';


export class UpdateScheduleDto extends PartialType(CreateScheduleDto) {
    @IsString()
  @IsOptional()
  userId?: string;

  @IsString()
  @IsOptional()
  userTagId?: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsNotEmpty()
  @IsDateString()
  date: string;

  @IsString()
  @IsNotEmpty()
  startTime: string;

  @IsString()
  @IsNotEmpty()
  duration: string;

  @IsString()
  @IsOptional()
  tag?: string;

  @IsOptional()
  @IsIn(['upcoming', 'now', 'finished'])
  status?: string;
}
