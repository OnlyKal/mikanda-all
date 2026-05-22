import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Layout, ProtectedRoute, GuestRoute } from '@/components'
import './App.css';
import './styles/theme.css';
import './styles/Navbar.css';
import './styles/Footer.css';
import './styles/LandingPage.css';
import './styles/LandingPageExtra.css';
import './styles/DirectoryPage.css';
import './styles/DevelopersPage.css';

// ── Lazy-loaded pages (code splitting) ──────────────────────────
const HomePage = lazy(() => import('@/pages/HomePage'));
const DemarcheListPage = lazy(() => import('@/pages/DemarcheListPage'));
const DemarcheDetailPage = lazy(() => import('@/pages/DemarcheDetailPage'));
const ChecklistPage = lazy(() => import('@/pages/ChecklistPage'));
const HistoryPage = lazy(() => import('@/pages/HistoryPage'));
const AssistancePage = lazy(() => import('@/pages/AssistancePage'));
const CategoryPage = lazy(() => import('@/pages/CategoryPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const DocumentsPage = lazy(() => import('@/pages/DocumentsPage'));
const PreDossiersPage = lazy(() => import('@/pages/PreDossiersPage'));
const MapPage = lazy(() => import('@/pages/MapPage'));
const BookingPage = lazy(() => import('@/pages/BookingPage'));
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage'));
const TermsPage = lazy(() => import('@/pages/TermsPage'));
const LegalMentionsPage = lazy(() => import('@/pages/LegalMentionsPage'));
const DirectoryPage = lazy(() => import('@/pages/DirectoryPage'));
const BusinessDetailPage = lazy(() => import('@/pages/BusinessDetailPage'));
const DevelopersPage = lazy(() => import('@/pages/DevelopersPage'));
const CreateBusinessPage = lazy(() => import('@/pages/CreateBusinessPage'));

// ── Minimal fallback (no layout shift) ──────────────────────────
const PageLoader = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
    <div style={{ width: 36, height: 36, border: '3px solid #e0d8d0', borderTopColor: '#a05e4b', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
  </div>
);

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/demarches" element={<DemarcheListPage />} />
          <Route path="/demarches/:id" element={<DemarcheDetailPage />} />
          <Route path="/demarches/:id/checklist" element={<ProtectedRoute><ChecklistPage /></ProtectedRoute>} />
          <Route path="/demarches/:id/assistance" element={<AssistancePage />} />
          <Route path="/carte" element={<MapPage />} />
          <Route path="/reservations" element={<ProtectedRoute><BookingPage /></ProtectedRoute>} />
          <Route path="/categories/:id" element={<CategoryPage />} />
          <Route path="/documents" element={<ProtectedRoute><DocumentsPage /></ProtectedRoute>} />
          <Route path="/demarches-recentes" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
          <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/predossiers" element={<ProtectedRoute><PreDossiersPage /></ProtectedRoute>} />
          <Route path="/directory" element={<DirectoryPage />} />
          <Route path="/directory/create" element={<ProtectedRoute><CreateBusinessPage /></ProtectedRoute>} />
          <Route path="/directory/:slug" element={<BusinessDetailPage />} />
          <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
          <Route path="/confidentialite" element={<PrivacyPage />} />
          <Route path="/conditions" element={<TermsPage />} />
          <Route path="/mentions-legales" element={<LegalMentionsPage />} />
          <Route path="/developers" element={<DevelopersPage />} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
