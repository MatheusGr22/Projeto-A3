import { createContext } from 'react';

export interface AuthUser {
  nome: string;
  email: string;
  ehDemonstracao: boolean;
}

export interface LoginCredentials {
  email: string;
  senha: string;
  lembrarDeMim: boolean;
}

export interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  sessionError: string;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
