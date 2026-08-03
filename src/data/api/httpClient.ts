import axios, { type AxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';

import { API_BASE_URL } from './config';

export const AUTH_TOKEN_KEY = 'smt.auth.token';
export const AUTH_USER_KEY = 'smt.auth.user';

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    Accept: 'application/json'
  }
});

httpClient.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export async function getStoredToken() {
  return SecureStore.getItemAsync(AUTH_TOKEN_KEY);
}

export function getApiErrorMessage(error: unknown) {
  const axiosError = error as AxiosError<{ message?: string; error?: string }>;

  return (
    axiosError.response?.data?.message ||
    axiosError.response?.data?.error ||
    axiosError.message ||
    'No se pudo completar la solicitud.'
  );
}

export type ApiEnvelope<T> = {
  ok: boolean;
  data: T;
  message?: string;
};

export function unwrapApiData<T>(payload: T | ApiEnvelope<T>): T {
  if (payload && typeof payload === 'object' && 'ok' in payload && 'data' in payload) {
    return (payload as ApiEnvelope<T>).data;
  }

  return payload as T;
}
