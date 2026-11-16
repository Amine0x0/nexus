export type Role = 'ADMIN' | 'USER' | 'GUEST';

export type AuthUser = {
  userTagId: string;
  username: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
  hasPassword?: boolean;
};

// Shape of GET /api/auth/session. `expiresAt` is the absolute session deadline
// in epoch milliseconds; the frontend counts down to it to warn the user.
export type SessionResponse = {
  user: AuthUser | null;
  expiresAt?: number;
};