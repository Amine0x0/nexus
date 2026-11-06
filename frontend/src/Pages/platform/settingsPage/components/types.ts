export interface ProfileFormState {
  username: string;
  userTag: string;
  roleTitle: string;
  email: string;
  status: string;
  avatarUrl: string;
  bio: string;
}

export interface SettingsFormState {
  theme: string;
  compactMode: boolean;
  twoFactorAuth: boolean;
  language: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
}
