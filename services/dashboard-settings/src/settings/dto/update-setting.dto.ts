import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class UpdateSettingDto {
  @IsString()
  @MaxLength(60)
  @IsOptional()
  userId?: string;

  @IsString()
  @MaxLength(60)
  @IsOptional()
  userTagId?: string;

  @IsString()
  @MaxLength(60)
  @IsOptional()
  userTag?: string;

  @IsString()
  @Matches(/^[A-Za-z0-9_-]{3,32}$/, {
    message: 'Username must be 3-32 characters: letters, numbers, _ or -',
  })
  @IsOptional()
  username?: string;

  @IsString()
  @IsOptional()
  avatarUrl?: string;

  @IsString()
  @IsIn(['dark', 'light'])
  @IsOptional()
  theme?: string;

  @IsString()
  @IsIn(['en', 'ar', 'fr'])
  @IsOptional()
  language?: string;

  @IsBoolean()
  @IsOptional()
  twoFactorAuth?: boolean;

  @IsBoolean()
  @IsOptional()
  appNotifications?: boolean;

  @IsString()
  @MaxLength(10)
  @IsOptional()
  roleTitle?: string;

  @IsString()
  @MaxLength(30)
  @IsOptional()
  status?: string;

  @IsString()
  @MaxLength(500)
  @IsOptional()
  bio?: string;

  @IsOptional()
  notifications?: any;
}
