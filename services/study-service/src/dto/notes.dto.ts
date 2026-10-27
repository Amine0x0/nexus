import { Transform, Type } from 'class-transformer';
import type { UIMessage } from 'ai';
import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class FindNotesQueryDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  user!: string;
}

export class CreateNodeDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsIn(['folder', 'note'])
  type!: 'folder' | 'note';

  @IsOptional()
  @IsString()
  parentId?: string | null;

  @IsOptional()
  @IsString()
  content?: string;
}

export class UpdateNodeDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  parentId?: string | null;

  @IsIn(['folder', 'note'])
  type!: 'folder' | 'note';
}

export class DeleteNodeQueryDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  user!: string;

  @IsIn(['folder', 'note'])
  type!: 'folder' | 'note';
}

export class ContextNoteDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  content?: string;
}

export class AiCopilotDto {
  @IsOptional()
  @IsString()
  prompt?: string;

  @IsOptional()
  @IsArray()
  @IsObject({ each: true })
  messages?: UIMessage[];

  @IsOptional()
  @IsString()
  noteContent?: string;

  @IsOptional()
  @IsArray()
  @Type(() => ContextNoteDto)
  @ValidateNested({ each: true })
  contextNotes?: ContextNoteDto[];
}
