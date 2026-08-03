import { createContext, type PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';

import { unregisterPushNotifications } from '@/core/notifications/pushNotifications';
import { authService } from '@/data/api/authService';
import type { AuthSession } from '@/data/api/realTypes';

type AuthContextValue = {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthSession['user'] | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  signIn: (session?: AuthSession) => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    authService
      .getStoredSession()
      .then((storedSession) => {
        if (mounted) {
          setSession(storedSession);
        }
      })
      .finally(() => {
        if (mounted) {
          setIsLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: Boolean(session?.token),
      isLoading,
      user: session?.user || null,
      token: session?.token || null,
      login: async (email: string, password: string) => {
        const nextSession = await authService.login(email, password);
        setSession(nextSession);
      },
      signIn: (nextSession?: AuthSession) => {
        if (nextSession) {
          setSession(nextSession);
        }
      },
      signOut: async () => {
        await unregisterPushNotifications().catch(() => undefined);
        await authService.clearSession();
        setSession(null);
      }
    }),
    [isLoading, session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
