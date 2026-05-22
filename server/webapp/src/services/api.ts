import axios, { type AxiosError } from 'axios';

const BASE_URL = import.meta.env.DEV
  ? '/api/v1'                              // Dev: proxied by Vite
  : 'https://admin.mikanda.app/api/v1';    // Prod: direct API call

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Inject JWT token and language on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  // Add language parameter to all requests
  const language = localStorage.getItem('mikanda_language') || 'fr';
  config.params = {
    ...config.params,
    lang: language,
  };
  
  return config;
});

// ── Refresh-token queue (prevents concurrent refresh calls) ─────

let isRefreshing = false;
let refreshQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  refreshQueue.forEach(({ resolve, reject }) => {
    if (token) resolve(token);
    else reject(error);
  });
  refreshQueue = [];
}

// ── Global callbacks for toast & forced-logout integration ─────

type ApiErrorHandler = (message: string) => void;
let globalErrorHandler: ApiErrorHandler | null = null;

export function setApiErrorHandler(handler: ApiErrorHandler) {
  globalErrorHandler = handler;
}

type ApiLogoutHandler = () => void;
let globalLogoutHandler: ApiLogoutHandler | null = null;

export function setApiLogoutHandler(handler: ApiLogoutHandler) {
  globalLogoutHandler = handler;
}

function forceLogout() {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  if (globalLogoutHandler) {
    globalLogoutHandler();
  } else {
    window.location.href = '/login';
  }
}

function getErrorMessage(error: AxiosError<{ detail?: string; message?: string; [key: string]: unknown }>): string {
  const data = error.response?.data;
  
  // Log détaillé pour debug des erreurs 400
  if (error.response?.status === 400) {
    console.error('[API 400 Error]', {
      url: error.config?.url,
      method: error.config?.method,
      requestData: error.config?.data,
      responseData: data,
    });
    // Extraire les erreurs de validation Django
    if (typeof data === 'object' && data !== null) {
      const fieldErrors = Object.entries(data)
        .filter(([key]) => key !== 'detail' && key !== 'message')
        .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
        .join('; ');
      if (fieldErrors) return fieldErrors;
    }
  }
  
  if (data?.detail) return data.detail;
  if (data?.message) return data.message;
  if (error.response?.status === 403) return 'Accès refusé.';
  if (error.response?.status === 404) return 'Ressource introuvable.';
  if (error.response?.status === 500) return 'Erreur serveur. Réessayez plus tard.';
  if (!error.response) return 'Connexion impossible. Vérifiez votre réseau.';
  return 'Une erreur est survenue.';
}

// ── Response interceptor with queued refresh & global errors ────

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ detail?: string; message?: string; [key: string]: unknown }>) => {
    const original = error.config!;

    // Handle 401 with token refresh
    if (error.response?.status === 401 && !(original as { _retry?: boolean })._retry) {
      const refresh = localStorage.getItem('refresh_token');
      if (!refresh) {
        forceLogout();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        // Queue this request until the ongoing refresh completes
        return new Promise<string>((resolve, reject) => {
          refreshQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers!.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }

      (original as { _retry?: boolean })._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post('/api/v1/users/token/refresh/', { refresh });
        localStorage.setItem('access_token', data.access);
        original.headers!.Authorization = `Bearer ${data.access}`;
        processQueue(null, data.access);
        return api(original);
      } catch (refreshError) {
        processQueue(refreshError, null);
        forceLogout();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Global error notification (skip 401 — already handled above)
    if (error.response?.status !== 401 && globalErrorHandler) {
      globalErrorHandler(getErrorMessage(error));
    }

    return Promise.reject(error);
  },
);

export default api;
