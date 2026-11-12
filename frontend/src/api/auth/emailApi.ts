import { axiosInstance } from './axiosInstance';


//  Confirm an address. `token` comes from the URL fragment of the emailed link. 
export async function verifyEmail(token: string) {
  const { data } = await axiosInstance.post('/api/auth/email/verify', { token });
  return data as { message: string };
}

//  Ask for a fresh verification link. The backend answers generically.
export async function resendVerification(email: string) {
  const { data } = await axiosInstance.post('/api/auth/email/resend', { email });
  return data as { message: string };
}

//  Start an email change; the new address is only applied after confirmation.
export async function requestEmailChange(email: string) {
  const { data } = await axiosInstance.post('/api/auth/email/change', { email });
  return data as { message: string };
}

//  Confirm a pending email change from the emailed link.
export async function confirmEmailChange(token: string) {
  const { data } = await axiosInstance.post('/api/auth/email/change/confirm', { token });
  return data as { message: string; email: string };
}
