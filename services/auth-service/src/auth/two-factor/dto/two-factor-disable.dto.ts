import { IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';

export class TwoFactorDisableDto {
  @IsString()
  @IsOptional()
  password?: string;

  @IsString()
  @IsNotEmpty()
  @Length(6, 23, { message: 'Code must be a valid 2FA code or backup code.' })
  code: string;
}
