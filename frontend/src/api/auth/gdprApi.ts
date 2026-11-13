import { axiosInstance } from './axiosInstance';


export type ExportFormat = 'json' | 'csv' | 'pdf';


export async function downloadMyData(format: ExportFormat = 'json'): Promise<void> {
  const { data } = await axiosInstance.get('/api/auth/gdpr/export', {
    params: { format },
    responseType: 'blob',
  });
  const url = URL.createObjectURL(data as Blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `nexuscampus-my-data.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}


export async function requestAccountDeletion(password: string) {
  const { data } = await axiosInstance.post('/api/auth/gdpr/delete/request', {
    password: password || undefined,
  });
  return data as { message: string };
}

export async function confirmAccountDeletion(token: string) {
  const { data } = await axiosInstance.post('/api/auth/gdpr/delete/confirm', {
    token,
  });
  return data as { message: string };
}
