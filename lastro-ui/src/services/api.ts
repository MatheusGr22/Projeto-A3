import axios, { type AxiosError } from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5246',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(undefined, (error: AxiosError) => {
  const url = error.config?.url ?? '';
  if (
    error.response?.status === 401 &&
    !url.endsWith('/auth/login') &&
    !url.endsWith('/auth/me')
  ) {
    window.dispatchEvent(new Event('lastro:unauthorized'));
  }

  return Promise.reject(error);
});

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (
      typeof data === 'object' &&
      data !== null &&
      'mensagem' in data &&
      typeof data.mensagem === 'string'
    ) {
      return data.mensagem;
    }

    if (!error.response) {
      return 'Não foi possível conectar à API. Verifique se o backend está em execução.';
    }
  }

  return fallback;
}
