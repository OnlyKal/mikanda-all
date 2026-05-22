/**
 * Centralized type re-exports for the Mikanda application.
 *
 * Import from '@/types' instead of individual services:
 *   import type { UserProfile, Category, DemarcheDetail } from '@/types';
 */

// ── Auth ────────────────────────────────────────────────────────
export type { LoginPayload, RegisterPayload, TokenResponse, UserProfile } from '@/services/auth';

// ── Démarches ───────────────────────────────────────────────────
export type {
  Category,
  DemarcheListItem,
  DemarcheDetail,
  Step,
  RequiredDocument,
  FAQ,
  SubmissionLocation,
  CommonMistake,
  Assistance,
  GlobalSubmissionLocation,
  PaginatedResponse,
} from '@/services/demarches';

// ── Documents ───────────────────────────────────────────────────
export type {
  DocumentTemplate,
  GeneratedDocument,
  ChecklistItem,
  Checklist,
} from '@/services/documents';

// ── Historique ──────────────────────────────────────────────────
export type { HistoryEntry } from '@/services/history';

// ── Notifications ───────────────────────────────────────────────
export type { Notification, UnreadCount } from '@/services/notifications';

// ── Pré-dossiers ────────────────────────────────────────────────
export type {
  PreDossierNote,
  PreDossierDocument,
  PreDossierListItem,
  PreDossierDetail,
  Appointment,
  PreDossierStats,
} from '@/services/predossiers';

// ── Paramètres ──────────────────────────────────────────────────
export type {
  Province, City, Ministry, AppSettings,
  Partner, PartnerCategory, ServiceBooking, ServiceBookingPayload,
  ChatbotFAQItem, TopicItem,
} from '@/services/settings';
