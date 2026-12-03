export interface ProfileFormState {
  username: string;
  userTag: string;
  email: string;
  status: string;
  avatarUrl: string;
}

export interface SettingsFormState {
  theme: string;
  twoFactorAuth: boolean;
  language: string;
  appNotifications: boolean;
}
