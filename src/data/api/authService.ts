import * as SecureStore from 'expo-secure-store';

import { AUTH_TOKEN_KEY, AUTH_USER_KEY, httpClient, unwrapApiData, type ApiEnvelope } from './httpClient';
import type { AuthSession } from './realTypes';

type LoginResponse = {
  token: string;
  user: AuthSession['user'];
};

export const authService = {
  async login(username: string, password: string): Promise<AuthSession> {
    const { data } = await httpClient.post<ApiEnvelope<LoginResponse>>('/auth/mobile/login', { username, password });
    const session = unwrapApiData(data);

    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, session.token);
    await SecureStore.setItemAsync(AUTH_USER_KEY, JSON.stringify(session.user));

    return session;
  },

  async getStoredSession(): Promise<AuthSession | null> {
    const [token, storedUser] = await Promise.all([
      SecureStore.getItemAsync(AUTH_TOKEN_KEY),
      SecureStore.getItemAsync(AUTH_USER_KEY)
    ]);

    if (!token || !storedUser) {
      return null;
    }

    return { token, user: JSON.parse(storedUser) as AuthSession['user'] };
  },

  async clearSession() {
    await Promise.all([SecureStore.deleteItemAsync(AUTH_TOKEN_KEY), SecureStore.deleteItemAsync(AUTH_USER_KEY)]);
  },

  async requestPasswordReset(email: string) {
    const { data } = await httpClient.post<ApiEnvelope<{ message?: string }>>('/auth/forgot-password', { email });
    return unwrapApiData(data);
  }
};
