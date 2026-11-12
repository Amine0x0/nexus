import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ConfirmDeletionDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  @MaxLength(256)
  token: string;
}
