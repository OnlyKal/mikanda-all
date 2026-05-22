import api from './api';

// ── Types ───────────────────────────────────────────────────────

export interface DocumentTemplate {
  id: string;
  name: string;
  display_name: string;
  name_fr: string;
  name_ln: string;
  name_en: string;
  description: string;
  template_type: string;
  demarche: number | null;
  demarche_title: string;
  fields_schema: Record<string, unknown>;
  template_file: string | null;
  is_active: boolean;
  is_premium: boolean;
  created_at: string;
  updated_at: string;
}

export interface TemplatePreview {
  id: string;
  name: string;
  fields_schema: Record<string, unknown>;
}

export interface GeneratedDocument {
  id: string;
  user: number;
  template: string;
  template_name: string;
  title: string;
  filled_data: Record<string, unknown>;
  generated_file: string | null;
  status: 'draft' | 'generated' | 'downloaded';
  created_at: string;
  updated_at: string;
}

export interface ChecklistItem {
  id: string;
  checklist: string;
  title: string;
  description: string;
  order: number;
  is_checked: boolean;
  checked_at: string | null;
  created_at: string;
}

export interface Checklist {
  id: string;
  user: number;
  demarche: number;
  demarche_title: string;
  items: ChecklistItem[];
  progress: number;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

// ── Service ─────────────────────────────────────────────────────

export const documentService = {
  // ── Templates ──
  getTemplates: (params?: Record<string, string>) =>
    api.get<DocumentTemplate[]>('/documents/templates/', { params }),

  getTemplate: (id: string) =>
    api.get<DocumentTemplate>(`/documents/templates/${id}/`),

  previewTemplate: (id: string) =>
    api.get<TemplatePreview>(`/documents/templates/${id}/preview/`),

  // ── Generated Documents ──
  getGenerated: () =>
    api.get<GeneratedDocument[]>('/documents/generated/'),

  getGeneratedDoc: (id: string) =>
    api.get<GeneratedDocument>(`/documents/generated/${id}/`),

  createDocument: (data: { template: string; title: string; filled_data: Record<string, unknown> }) =>
    api.post<GeneratedDocument>('/documents/generated/', data),

  updateDocument: (id: string, data: Partial<GeneratedDocument>) =>
    api.patch<GeneratedDocument>(`/documents/generated/${id}/`, data),

  deleteDocument: (id: string) =>
    api.delete(`/documents/generated/${id}/`),

  generatePdf: (id: string) =>
    api.post<{ status: string; fileUrl: string }>(`/documents/generated/${id}/generate_pdf/`),

  downloadDocument: (id: string) =>
    api.get(`/documents/generated/${id}/download/`, { responseType: 'blob' }),

  // ── Checklists ──
  getChecklists: (params?: Record<string, string>) =>
    api.get<Checklist[]>('/documents/checklists/', { params }),

  getChecklist: (id: string) =>
    api.get<Checklist>(`/documents/checklists/${id}/`),

  createChecklist: (demarcheId: number) =>
    api.post<Checklist>('/documents/checklists/', { demarche: demarcheId }),

  deleteChecklist: (id: string) =>
    api.delete(`/documents/checklists/${id}/`),

  checkItem: (checklistId: string, itemId: string, isChecked: boolean) =>
    api.post<ChecklistItem>(`/documents/checklists/${checklistId}/check_item/`, {
      item_id: itemId,
      is_checked: isChecked,
    }),

  addItem: (checklistId: string, title: string, description?: string) =>
    api.post<ChecklistItem>(`/documents/checklists/${checklistId}/add_item/`, {
      title,
      description: description || '',
    }),

  removeItem: (checklistId: string, itemId: string) =>
    api.post(`/documents/checklists/${checklistId}/remove_item/`, { item_id: itemId }),

  // ── Checklist Items (direct) ──
  getChecklistItems: () =>
    api.get<ChecklistItem[]>('/documents/checklist-items/'),

  updateChecklistItem: (id: string, data: Partial<ChecklistItem>) =>
    api.patch<ChecklistItem>(`/documents/checklist-items/${id}/`, data),
};
