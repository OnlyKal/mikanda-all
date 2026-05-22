import api from './api';

export interface HistoryEntry {
  id: number;
  demarche: number;
  demarche_title: string;
  demarche_slug: string;
  demarche_category: string;
  status: 'consulted' | 'in_progress' | 'completed' | 'abandoned';
  started_at: string;
  completed_at: string | null;
}

export const historyService = {
  getHistory: () =>
    api.get<{ count: number; results: HistoryEntry[] }>('/history/'),

  getRecent: () =>
    api.get<HistoryEntry[]>('/history/recent/'),

  create: (demarcheId: number) =>
    api.post<HistoryEntry>('/history/', { demarche: demarcheId }),

  update: (id: number, data: Partial<HistoryEntry>) =>
    api.patch<HistoryEntry>(`/history/${id}/`, data),

  remove: (id: number) =>
    api.delete(`/history/${id}/`),

  getOne: (id: number) =>
    api.get<HistoryEntry>(`/history/${id}/`),

  complete: (id: number) =>
    api.post<HistoryEntry>(`/history/${id}/complete/`),
};
