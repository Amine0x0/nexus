import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateSettingDto {
  @IsString()
  @IsOptional()
  userId?: string;

  @IsString()
  @IsOptional()
  userTagId?: string;

  @IsString()
  @IsOptional()
  userTag?: string;

  @IsOptional()
  id?: any;

  @IsString()
  @IsOptional()
  username?: string;

  @IsString()
  @IsOptional()
  email?: string;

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
  @IsOptional()
  roleTitle?: string;

  @IsString()
  @IsOptional()
  status?: string;

  @IsOptional()
  bio?: string;

  @IsOptional()
  notifications?: any;
}
