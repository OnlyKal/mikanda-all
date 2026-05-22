import api from './api';

export interface Category {
  id: number;
  name: string;
  display_name: string;
  slug: string;
  description: string;
  icon: string;
  demarches_count: number;
  representative_image: string | null;
}

export interface DemarcheListItem {
  id: number;
  slug: string;
  display_title: string;
  display_description: string;
  category: number;
  category_name: string;
  difficulty: string;
  estimated_time: string;
  cost: string;
  estimated_duration: string;
  estimated_cost: string;
  official_cost: number | string | null;
  accompaniment_price: number | string | null;
  status: string;
  reliability_status: string;
  administration: string;
  views_count: number;
  is_featured: boolean;
  is_favorited: boolean;
  thumbnail: string | null;
}

export interface Step {
  id: number;
  step_number: number;
  display_title: string;
  display_description: string;
  documents_needed: string;
  location: string;
  step_duration: string;
}

export interface RequiredDocument {
  id: number;
  display_name: string;
  display_description: string;
  is_mandatory: boolean;
  copies_needed: number;
  must_be_certified: boolean;
}

export interface FAQ {
  id: number;
  display_question: string;
  display_answer: string;
}

export interface SubmissionLocation {
  id: number;
  display_name: string;
  address: string;
  commune: string;
  city: string;
  phone: string;
  opening_hours: string;
  latitude: string;
  longitude: string;
  landmark: string;
}

export interface CommonMistake {
  id: number;
  display_title: string;
  display_description: string;
}

export interface Assistance {
  id: number;
  contact: string;
  email: string;
  useful_links: string;
  related_documents: string;
}

export interface GlobalSubmissionLocation extends SubmissionLocation {
  demarche: number;
  demarche_title: string;
}

export interface DemarcheUpdate {
  id: number;
  description: string;
  updated_at: string;
}

export interface DemarcheDetail extends DemarcheListItem {
  display_objective: string;
  display_use_case: string;
  schedule: string;
  steps: Step[];
  required_documents: RequiredDocument[];
  faqs: FAQ[];
  submission_locations: SubmissionLocation[];
  common_mistakes: CommonMistake[];
  assistances: Assistance[];
  updates: DemarcheUpdate[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export const demarcheService = {
  // Categories
  getCategories: () =>
    api.get<PaginatedResponse<Category>>('/categories/'),

  getCategory: (id: number) =>
    api.get<Category>(`/categories/${id}/`),

  getCategoryDemarches: (id: number) =>
    api.get<DemarcheListItem[]>(`/categories/${id}/demarches/`),

  // Demarches
  getDemarches: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<DemarcheListItem>>('/demarches/', { params }),

  getDemarche: (id: number) =>
    api.get<DemarcheDetail>(`/demarches/${id}/`),

  getFeatured: () =>
    api.get<DemarcheListItem[]>('/demarches/featured/'),

  getPopular: () =>
    api.get<DemarcheListItem[]>('/demarches/popular/'),

  search: (query: string) =>
    api.get<PaginatedResponse<DemarcheListItem>>('/demarches/search/', { params: { search: query } }),

  // Sub-resources
  getSteps: (id: number) =>
    api.get<Step[]>(`/demarches/${id}/steps/`),

  getDocuments: (id: number) =>
    api.get<RequiredDocument[]>(`/demarches/${id}/documents/`),

  getFAQs: (id: number) =>
    api.get<FAQ[]>(`/demarches/${id}/faqs/`),

  getLocations: (id: number) =>
    api.get<SubmissionLocation[]>(`/demarches/${id}/submission_locations/`),

  getMistakes: (id: number) =>
    api.get<CommonMistake[]>(`/demarches/${id}/common_mistakes/`),

  getAssistances: (id: number) =>
    api.get<Assistance[]>(`/demarches/${id}/assistances/`),

  getUpdates: (id: number) =>
    api.get<DemarcheUpdate[]>(`/demarches/${id}/updates/`),

  // Global locations
  getAllLocations: (params?: Record<string, string>) =>
    api.get<PaginatedResponse<GlobalSubmissionLocation>>('/locations/', { params }),
};
