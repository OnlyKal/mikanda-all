import { createContext, useContext, useEffect, useReducer, useCallback, type ReactNode } from 'react';
import { notificationService, type Notification } from '@/services/notifications';
import { useAuth } from './AuthContext';

// ── State ───────────────────────────────────────────────────────

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
}

const initialState: NotificationState = {
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
};

// ── Actions ─────────────────────────────────────────────────────

type NotifAction =
  | { type: 'FETCH_START' }
  | { type: 'SET_NOTIFICATIONS'; payload: Notification[] }
  | { type: 'SET_UNREAD_COUNT'; payload: number }
  | { type: 'MARK_READ'; payload: string }
  | { type: 'MARK_ALL_READ' }
  | { type: 'REMOVE'; payload: string }
  | { type: 'FETCH_ERROR'; payload: string }
  | { type: 'CLEAR' };

function reducer(state: NotificationState, action: NotifAction): NotificationState {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, isLoading: true, error: null };
    case 'SET_NOTIFICATIONS': {
      const notifications = action.payload;
      return {
        ...state,
        notifications,
        unreadCount: notifications.filter(n => !n.is_read).length,
        isLoading: false,
      };
    }
    case 'SET_UNREAD_COUNT':
      return { ...state, unreadCount: action.payload };
    case 'MARK_READ':
      return {
        ...state,
        notifications: state.notifications.map(n =>
          n.id === action.payload ? { ...n, is_read: true, read_at: new Date().toISOString() } : n,
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      };
    case 'MARK_ALL_READ':
      return {
        ...state,
        notifications: state.notifications.map(n => ({ ...n, is_read: true, read_at: n.read_at || new Date().toISOString() })),
        unreadCount: 0,
      };
    case 'REMOVE': {
      const removed = state.notifications.find(n => n.id === action.payload);
      return {
        ...state,
        notifications: state.notifications.filter(n => n.id !== action.payload),
        unreadCount: removed && !removed.is_read ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
      };
    }
    case 'FETCH_ERROR':
      return { ...state, isLoading: false, error: action.payload };
    case 'CLEAR':
      return initialState;
    default:
      return state;
  }
}

// ── Context ─────────────────────────────────────────────────────

interface NotificationContextValue extends NotificationState {
  refresh: () => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  removeNotification: (id: string) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

const POLL_INTERVAL = 60_000; // 1 minute

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [state, dispatch] = useReducer(reducer, initialState);

  const refresh = useCallback(async () => {
    dispatch({ type: 'FETCH_START' });
    try {
      const { data } = await notificationService.getAll();
      const list = Array.isArray(data) ? data : (data as unknown as { results: Notification[] }).results ?? [];
      dispatch({ type: 'SET_NOTIFICATIONS', payload: list });
    } catch (err) {
      dispatch({ type: 'FETCH_ERROR', payload: err instanceof Error ? err.message : 'Erreur de chargement' });
    }
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const { data } = await notificationService.unreadCount();
      dispatch({ type: 'SET_UNREAD_COUNT', payload: data.count });
    } catch { /* silent — polled in background */ }
  }, []);

  const markRead = useCallback(async (id: string) => {
    dispatch({ type: 'MARK_READ', payload: id });
    try {
      await notificationService.markRead(id);
    } catch {
      // Revert on error — refetch
      await refresh();
    }
  }, [refresh]);

  const markAllRead = useCallback(async () => {
    dispatch({ type: 'MARK_ALL_READ' });
    try {
      await notificationService.markAllRead();
    } catch {
      await refresh();
    }
  }, [refresh]);

  const removeNotification = useCallback(async (id: string) => {
    dispatch({ type: 'REMOVE', payload: id });
    try {
      await notificationService.remove(id);
    } catch {
      await refresh();
    }
  }, [refresh]);

  // Fetch on auth change
  useEffect(() => {
    if (isAuthenticated) {
      refresh();
    } else {
      dispatch({ type: 'CLEAR' });
    }
  }, [isAuthenticated, refresh]);

  // Poll unread count
  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(refreshUnreadCount, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [isAuthenticated, refreshUnreadCount]);

  return (
    <NotificationContext.Provider value={{
      ...state, refresh, refreshUnreadCount, markRead, markAllRead, removeNotification,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}
