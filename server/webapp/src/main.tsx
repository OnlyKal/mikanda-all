import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import { AuthProvider, DemarcheProvider, HistoryProvider, ChecklistProvider, NotificationProvider, ToastProvider, LanguageProvider } from '@/context'
import { ErrorBoundary } from '@/components'
import App from './App'
import '@/styles/global.css'
import '@/styles/layout.css'
import '@/styles/components.css'

// Register service worker for PWA (auto-update on new content)
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ErrorBoundary>
        <LanguageProvider>
          <ToastProvider>
            <AuthProvider>
              <DemarcheProvider>
                <HistoryProvider>
                  <NotificationProvider>
                    <ChecklistProvider>
                      <App />
                    </ChecklistProvider>
                  </NotificationProvider>
                </HistoryProvider>
              </DemarcheProvider>
            </AuthProvider>
          </ToastProvider>
        </LanguageProvider>
      </ErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
)
