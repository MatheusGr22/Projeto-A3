import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../services/api';
import { AuthContext, type AuthUser, type LoginCredentials } from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');

  useEffect(() => {
    let active = true;

    api.get<AuthUser | null>('/api/auth/me')
      .then(({ data }) => {
        if (active) setUser(data);
      })
      .catch(() => {
        if (!active) return;
        setSessionError('Não foi possível verificar sua sessão. Confira se a API está disponível.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const handleUnauthorized = () => {
      setUser(null);
      setSessionError('Sua sessão expirou. Entre novamente para continuar.');
    };
    window.addEventListener('lastro:unauthorized', handleUnauthorized);

    return () => {
      active = false;
      window.removeEventListener('lastro:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setSessionError('');
    const { data } = await api.post<AuthUser>('/api/auth/login', credentials);
    setUser(data);
  }, []);

  const logout = useCallback(async () => {
    await api.post('/api/auth/logout');
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, sessionError, login, logout }),
    [user, isLoading, sessionError, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
