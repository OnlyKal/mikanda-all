import api from './api';

// ── Types ───────────────────────────────────────────────────────

export interface Province {
  id: number;
  name: string;
  display_name: string;
  name_fr: string;
  name_ln: string;
  code: string;
  cities_count: number;
}

export interface City {
  id: string;
  name: string;
  display_name: string;
  name_fr: string;
  name_ln: string;
  province: string;
  province_name: string;
  is_capital: boolean;
}

export interface Ministry {
  id: number;
  name: string;
  display_name: string;
  name_fr: string;
  name_ln: string;
  abbreviation: string;
  website: string;
  phone: string;
  email: string;
  address: string;
  is_active: boolean;
}

export interface Partner {
  id: string;
  name: string;
  category: string;
  category_display: string;
  description: string;
  logo: string | null;
  website: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  commune: string;
  latitude: string | null;
  longitude: string | null;
  is_featured: boolean;
  is_verified: boolean;
  banner_image: string | null;
  promo_text: string;
  services: string;
  services_list: string[];
  opening_hours: string;
  landmark: string;
  is_active: boolean;
}

export interface PartnerCategory {
  value: string;
  label: string;
  count: number;
}

export interface ServiceBooking {
  id: string;
  partner: string;
  partner_name: string;
  demarche: number | null;
  demarche_title: string | null;
  service_type: string;
  description: string;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
  status_display: string;
  notes: string;
  reference_code: string;
  created_at: string;
  updated_at: string;
}

export interface ServiceBookingPayload {
  partner: string;
  demarche?: number;
  service_type: string;
  description?: string;
  scheduled_date: string;
  scheduled_time: string;
  notes?: string;
}

export interface ChatbotFAQItem {
  id: string;
  topic: string;
  topic_display: string;
  question: string;
  question_ln: string;
  question_en: string;
  display_question: string;
  answer: string;
  answer_ln: string;
  answer_en: string;
  display_answer: string;
  keywords: string;
  demarche_id: number | null;
  demarche_title: string | null;
  order: number;
}

export interface TopicItem {
  value: string;
  label: string;
  count: number;
}

export interface PDFSearchResult {
  text: string;
  source: string;
  page: number;
  similarity: number;
}

export interface ChatbotSearchResult {
  faq: ChatbotFAQItem[];
  pdf: PDFSearchResult[];
  combined: Array<
    | { type: 'faq'; data: ChatbotFAQItem }
    | { type: 'pdf'; data: PDFSearchResult }
  >;
}

export interface AppSettings {
  app_name: string;
  app_version: string;
  maintenance_mode: boolean;
  contact_email: string;
  contact_phone: string;
  terms_url: string;
  privacy_url: string;
}

// ── Service ─────────────────────────────────────────────────────

export const settingsService = {
  // ── Provinces ──
  getProvinces: (params?: Record<string, string>) =>
    api.get<Province[]>('/settings/provinces/', { params }),

  getProvince: (id: number) =>
    api.get<Province>(`/settings/provinces/${id}/`),

  getProvinceCities: (id: number) =>
    api.get<City[]>(`/settings/provinces/${id}/cities/`),

  // ── Cities ──
  getCities: (params?: Record<string, string>) =>
    api.get<City[]>('/settings/cities/', { params }),

  getCity: (id: number) =>
    api.get<City>(`/settings/cities/${id}/`),

  // ── Ministries ──
  getMinistries: (params?: Record<string, string>) =>
    api.get<Ministry[]>('/settings/ministries/', { params }),

  getMinistry: (id: number) =>
    api.get<Ministry>(`/settings/ministries/${id}/`),

  // ── Partners ──
  getPartners: (params?: Record<string, string>) =>
    api.get<Partner[]>('/settings/partners/', { params }),

  getPartner: (id: string) =>
    api.get<Partner>(`/settings/partners/${id}/`),

  getFeaturedPartners: () =>
    api.get<Partner[]>('/settings/partners/featured/'),

  getPartnerCategories: () =>
    api.get<PartnerCategory[]>('/settings/partners/categories/'),

  // ── Bookings ──
  getBookings: (params?: Record<string, string>) =>
    api.get<ServiceBooking[]>('/settings/bookings/', { params }),

  getBooking: (id: string) =>
    api.get<ServiceBooking>(`/settings/bookings/${id}/`),

  createBooking: (data: ServiceBookingPayload) =>
    api.post<ServiceBooking>('/settings/bookings/', data),

  cancelBooking: (id: string) =>
    api.post<ServiceBooking>(`/settings/bookings/${id}/cancel/`),

  // ── Chatbot FAQ ──
  getChatbotFAQs: (params?: Record<string, string>) =>
    api.get<ChatbotFAQItem[]>('/settings/chatbot/', { params }),

  getChatbotTopics: () =>
    api.get<TopicItem[]>('/settings/chatbot/topics/'),

  searchChatbot: (query: string) =>
    api.get<ChatbotSearchResult>('/settings/search-chatbot/', { params: { q: query } }),

  // ── MIKANDA LLM Chatbot ──
  chatWithAI: (message: string) =>
    fetch('https://llm.mikanda.app/api/v1/workspace/mikanda-space/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer 8V592SS-J1WM1Y7-P0XYS96-12TW8HK',
      },
      body: JSON.stringify({ message }),
    }).then(res => {
      if (!res.ok) throw new Error(`LLM API error: ${res.status}`);
      return res.json() as Promise<{ id: string; type: string; textResponse: string | null; error: string | null }>;
    }),

  // ── App Settings ──
  getAppSettings: () =>
    api.get<AppSettings>('/settings/app/'),
};
