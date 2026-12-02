import { axiosInstance } from './axiosInstance';


export async function verifyEmail(token: string) {
  const { data } = await axiosInstance.post('/api/auth/email/verify', { token });
  return data as { message: string };
}

export async function resendVerification(email: string) {
  const { data } = await axiosInstance.post('/api/auth/email/resend', { email });
  return data as { message: string };
}

export async function requestEmailChange(email: string) {
  const { data } = await axiosInstance.post('/api/auth/email/change', { email });
  return data as { message: string };
}

export async function confirmEmailChange(token: string) {
  const { data } = await axiosInstance.post('/api/auth/email/change/confirm', { token });
  return data as { message: string; email: string };
}
