
import api from './api';

// ── Types ───────────────────────────────────────────────────────

export interface PreDossierNote {
  id: string;
  predossier: string;
  note_type: 'progress' | 'reminder' | 'note';
  content: string;
  created_at: string;
}

export interface PreDossierDocument {
  id: string;
  predossier: string;
  required_document: number | null;
  required_document_name: string;
  title: string;
  file: string | null;
  status: 'pending' | 'uploaded' | 'verified' | 'rejected';
  created_at: string;
  updated_at: string;
}

export interface PreDossierListItem {
  id: string;
  title: string;
  reference_number: string;
  demarche: number;
  demarche_title: string;
  status: string;
  priority: string;
  target_date: string | null;
  documents_count: number;
  started_at: string | null;
  submitted_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface PreDossierDetail extends PreDossierListItem {
  notes: string;
  documents: PreDossierDocument[];
  timeline_notes: PreDossierNote[];
  appointments: Appointment[];
  accompaniment_request: AccompanimentRequest | null;
  updated_at: string;
  demarche_official_cost?: number | string;
  demarche_accompaniment_price?: number | string;
}

export interface Appointment {
  id: string;
  predossier: string;
  predossier_title: string;
  title: string;
  description: string;
  location: string;
  scheduled_date: string;
  scheduled_time: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled' | 'missed';
  created_at: string;
  updated_at: string;
}

export interface AccompanimentRequest {
  id: string;
  predossier: string;
  predossier_title: string;
  predossier_status: string;
  demarche_title: string;
  status: 'pending' | 'approved' | 'awaiting_payment' | 'in_progress' | 'completed' | 'rejected' | 'cancelled';
  message: string;
  estimated_cost: number | null;
  accompaniment_price: number | null;
  reason_for_rejection: string;
  requested_at: string;
  approved_at: string | null;
  completed_at: string | null;
  updated_at: string;
}

export interface CreateAccompanimentRequest {
  predossier: string;
  message: string;
}

export interface PreDossierStats {
  total: number;
  not_started: number;
  in_progress: number;
  documents_ready: number;
  submitted: number;
  completed: number;
}

export type PaymentCurrency = 'CDF' | 'USD';
export type PaymentMethod = 1 | 2;
export type PaymentStatus = 'pending' | 'success' | 'failed';

export interface StartFlexPayPaymentResponse {
  success: boolean;
  message: string;
  orderNumber: string;
  reference: string;
  amount: string;
  currency: PaymentCurrency;
  status: PaymentStatus;
}

export interface CheckFlexPayPaymentResponse {
  success: boolean;
  status: PaymentStatus;
  message: string;
  transaction?: {
    orderNumber?: string;
    reference?: string;
    amount?: string;
    amountCustomer?: string;
    currency?: string;
    createdAt?: string;
    status?: string;
  };
}

// ── Service ─────────────────────────────────────────────────────

export const predossierService = {
  // ── Pre-dossiers ──
  getAll: (params?: Record<string, string>) =>
    api.get<PreDossierListItem[]>('/predossiers/predossiers/', { params }),

  getOne: (id: string) =>
    api.get<PreDossierDetail>(`/predossiers/predossiers/${id}/`),

  create: (data: { demarche: number; title: string; priority?: string; target_date?: string; notes?: string }) =>
    api.post<PreDossierDetail>('/predossiers/predossiers/', data),

  update: (id: string, data: Partial<PreDossierListItem>) =>
    api.patch<PreDossierDetail>(`/predossiers/predossiers/${id}/`, data),

  remove: (id: string) =>
    api.delete(`/predossiers/predossiers/${id}/`),

  addNote: (id: string, data: { note_type?: string; content: string }) =>
    api.post<PreDossierNote>(`/predossiers/predossiers/${id}/add_note/`, data),

  getTimeline: (id: string) =>
    api.get<PreDossierNote[]>(`/predossiers/predossiers/${id}/timeline/`),

  submit: (id: string) =>
    api.post<PreDossierDetail>(`/predossiers/predossiers/${id}/submit/`),

  addDocument: (id: string, file: File, title?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (title) formData.append('title', title);
    return api.post<PreDossierDocument>(`/predossiers/predossiers/${id}/add_document/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getStats: () =>
    api.get<PreDossierStats>('/predossiers/predossiers/stats/'),

  // ── Pre-dossier Documents ──
  getDocuments: () =>
    api.get<PreDossierDocument[]>('/predossiers/predossier-documents/'),

  getDocument: (id: string) =>
    api.get<PreDossierDocument>(`/predossiers/predossier-documents/${id}/`),

  uploadDocumentFile: (id: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<PreDossierDocument>(`/predossiers/predossier-documents/${id}/upload/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  deleteDocument: (id: string) =>
    api.delete(`/predossiers/predossier-documents/${id}/`),

  // ── Appointments ──
  getAppointments: (params?: Record<string, string>) =>
    api.get<Appointment[]>('/predossiers/appointments/', { params }),

  getAppointment: (id: string) =>
    api.get<Appointment>(`/predossiers/appointments/${id}/`),

  createAppointment: (data: Partial<Appointment>) =>
    api.post<Appointment>('/predossiers/appointments/', data),

  updateAppointment: (id: string, data: Partial<Appointment>) =>
    api.patch<Appointment>(`/predossiers/appointments/${id}/`, data),

  deleteAppointment: (id: string) =>
    api.delete(`/predossiers/appointments/${id}/`),

  getUpcomingAppointments: () =>
    api.get<Appointment[]>('/predossiers/appointments/upcoming/'),

  // ── Accompaniment Requests ──
  createAccompanimentRequest: (data: CreateAccompanimentRequest) =>
    api.post<AccompanimentRequest>('/predossiers/accompaniment-requests/', data),

  getAccompanimentRequests: () =>
    api.get<AccompanimentRequest[]>('/predossiers/accompaniment-requests/'),

  getAccompanimentRequest: (id: string) =>
    api.get<AccompanimentRequest>(`/predossiers/accompaniment-requests/${id}/`),

  getPendingAccompanimentRequests: () =>
    api.get<AccompanimentRequest[]>('/predossiers/accompaniment-requests/pending/'),

  getActiveAccompanimentRequests: () =>
    api.get<AccompanimentRequest[]>('/predossiers/accompaniment-requests/active/'),
  // ── Paiement FlexPay ──
  startFlexPayPayment: (predossierId: string, data: { phone: string; currency: PaymentCurrency; type: PaymentMethod }) =>
    api.post<StartFlexPayPaymentResponse>(`/predossiers/predossiers/${predossierId}/start_flexpay_payment/`, data),

  checkFlexPayPayment: (predossierId: string, orderNumber: string) =>
    api.get<CheckFlexPayPaymentResponse>(`/predossiers/predossiers/${predossierId}/check_flexpay_payment/${orderNumber}/`),

  // ── Paiement (simulation legacy) ──
  simulatePayment: (predossierId: string, phone: string) =>
    api.post(`/predossiers/predossiers/${predossierId}/simulate_payment/`, { phone }),
};
