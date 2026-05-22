import api from './api';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  password_confirm: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
}

export interface TokenResponse {
  access: string;
  refresh: string;
}

export interface UserProfile {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  role: string;
  province: string;
  city: string;
  is_verified: boolean;
  created_at: string;
}

export const authService = {
  login: (payload: LoginPayload) =>
    api.post<TokenResponse>('/users/token/', payload),

  register: (payload: RegisterPayload) =>
    api.post('/users/register/', payload),

  refreshToken: (refresh: string) =>
    api.post<{ access: string }>('/users/token/refresh/', { refresh }),

  getProfile: () =>
    api.get<UserProfile>('/users/profile/'),

  updateProfile: (data: Partial<UserProfile>) =>
    api.patch<UserProfile>('/users/profile/', data),

  changePassword: (data: { old_password: string; new_password: string; new_password_confirm: string }) =>
    api.put('/users/change-password/', data),
};
