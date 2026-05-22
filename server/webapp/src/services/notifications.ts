import api from './api';

// ── Types ───────────────────────────────────────────────────────

export interface Notification {
  id: string;
  notification_type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  is_read: boolean;
  read_at: string | null;
  demarche: number | null;
  predossier: string | null;
  created_at: string;
}

export interface UnreadCount {
  count: number;
}

// ── Service ─────────────────────────────────────────────────────

export const notificationService = {
  getAll: (params?: Record<string, string>) =>
    api.get<Notification[]>('/notifications/', { params }),

  getOne: (id: string) =>
    api.get<Notification>(`/notifications/${id}/`),

  remove: (id: string) =>
    api.delete(`/notifications/${id}/`),

  markRead: (id: string) =>
    api.post<Notification>(`/notifications/${id}/mark_read/`),

  markAllRead: () =>
    api.post('/notifications/mark_all_read/'),

  unreadCount: () =>
    api.get<UnreadCount>('/notifications/unread_count/'),
};
