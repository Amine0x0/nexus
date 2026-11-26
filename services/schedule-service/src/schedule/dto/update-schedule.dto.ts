import { CreateScheduleDto } from './create-schedule.dto.js';
import { PartialType } from '@nestjs/mapped-types';


export class UpdateScheduleDto extends PartialType(CreateScheduleDto) {}
