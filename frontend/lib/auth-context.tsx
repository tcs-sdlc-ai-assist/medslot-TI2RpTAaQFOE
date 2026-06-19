'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';

import { api, ApiError } from '@/lib/api';
import type { LoginResponse, RegisterRequest, User } from '@/types';

const TOKEN_KEY = 'medslot_token';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  register: (data: RegisterRequest) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function decodeTokenPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    const payload = parts[1];
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decoded) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function extractUserFromToken(token: string): User | null {
  const payload = decodeTokenPayload(token);
  if (!payload) {
    return null;
  }

  const id =
    (payload.sub as string) ??
    (payload.nameid as string) ??
    (payload[
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'
    ] as string) ??
    '';

  const email =
    (payload.email as string) ??
    (payload[
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'
    ] as string) ??
    '';

  const name =
    (payload.name as string) ??
    (payload.unique_name as string) ??
    (payload[
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'
    ] as string) ??
    '';

  const phone =
    (payload.phone as string) ??
    (payload[
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/mobilephone'
    ] as string) ??
    '';

  const role =
    (payload.role as string) ??
    (payload[
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
    ] as string) ??
    'Patient';

  if (!id) {
    return null;
  }

  return {
    id,
    email,
    name,
    phone,
    role: role as User['role'],
  };
}

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true,
  });

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      setState((prev) => ({ ...prev, isLoading: false }));
      return;
    }

    const payload = decodeTokenPayload(storedToken);
    if (payload) {
      const exp = payload.exp as number | undefined;
      if (exp && exp * 1000 < Date.now()) {
        localStorage.removeItem(TOKEN_KEY);
        setState((prev) => ({ ...prev, isLoading: false }));
        return;
      }
    }

    api<User>('/auth/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${storedToken}` },
    })
      .then((user) => {
        setState({
          user,
          token: storedToken,
          isAuthenticated: true,
          isLoading: false,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          setState({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
          });
        } else {
          const user = extractUserFromToken(storedToken);
          if (user) {
            setState({
              user,
              token: storedToken,
              isAuthenticated: true,
              isLoading: false,
            });
          } else {
            localStorage.removeItem(TOKEN_KEY);
            setState({
              user: null,
              token: null,
              isAuthenticated: false,
              isLoading: false,
            });
          }
        }
      });
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<void> => {
    const response = await api<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    const { token } = response;
    localStorage.setItem(TOKEN_KEY, token);

    let user: User | null = null;
    try {
      user = await api<User>('/auth/me', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      user = extractUserFromToken(token);
    }

    setState({
      user,
      token,
      isAuthenticated: true,
      isLoading: false,
    });
  }, []);

  const logout = useCallback((): void => {
    localStorage.removeItem(TOKEN_KEY);
    setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
    });
  }, []);

  const register = useCallback(async (data: RegisterRequest): Promise<void> => {
    await api<void>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login,
      logout,
      register,
    }),
    [state, login, logout, register],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
