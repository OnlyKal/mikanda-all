import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService, type UserProfile } from '@/services/auth';
import { setApiErrorHandler, setApiLogoutHandler } from '@/services/api';
import { useToast } from './ToastContext';

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; password_confirm: string; first_name?: string; last_name?: string; phone?: string }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { addToast } = useToast();
  const navigate = useNavigate();

  const isAuthenticated = !!user;

  // Wire global API error handler to toast system
  useEffect(() => {
    setApiErrorHandler((message) => addToast('error', message));
  }, [addToast]);

  // Wire forced-logout handler (triggered by api.ts on expired refresh token)
  useEffect(() => {
    setApiLogoutHandler(() => {
      setUser(null);
      addToast('warning', 'Votre session a expiré. Veuillez vous reconnecter.');
      navigate('/login', { replace: true });
    });
  }, [addToast, navigate]);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      authService.getProfile()
        .then(({ data }) => setUser(data))
        .catch(() => {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await authService.login({ email, password });
    localStorage.setItem('access_token', data.access);
    localStorage.setItem('refresh_token', data.refresh);
    const profile = await authService.getProfile();
    setUser(profile.data);
  };

  const register = async (payload: { email: string; password: string; password_confirm: string; first_name?: string; last_name?: string; phone?: string }) => {
    await authService.register(payload);
    await login(payload.email, payload.password);
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
  };

  const refreshUser = async () => {
    const { data } = await authService.getProfile();
    setUser(data);
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    const { data: updated } = await authService.updateProfile(data);
    setUser(updated);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, register, logout, refreshUser, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
