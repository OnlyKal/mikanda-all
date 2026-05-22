import { createContext, useContext, useEffect, useReducer, useCallback, useMemo, type ReactNode } from 'react';
import { historyService, type HistoryEntry } from '@/services/history';
import { useAuth } from './AuthContext';
import { useLanguage } from './LanguageContext';

// ── State ───────────────────────────────────────────────────────

interface HistoryState {
  entries: HistoryEntry[];
  isLoading: boolean;
  error: string | null;
}

const initialState: HistoryState = {
  entries: [],
  isLoading: false,
  error: null,
};

// ── Actions ─────────────────────────────────────────────────────

type HistoryAction =
  | { type: 'FETCH_START' }
  | { type: 'SET_ENTRIES'; payload: HistoryEntry[] }
  | { type: 'ADD_ENTRY'; payload: HistoryEntry }
  | { type: 'UPDATE_ENTRY'; payload: HistoryEntry }
  | { type: 'REMOVE_ENTRY'; payload: number }
  | { type: 'FETCH_ERROR'; payload: string }
  | { type: 'CLEAR' };

function reducer(state: HistoryState, action: HistoryAction): HistoryState {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, isLoading: true, error: null };
    case 'SET_ENTRIES':
      return { ...state, entries: action.payload, isLoading: false };
    case 'ADD_ENTRY': {
      // Éviter les doublons - si l'entrée existe déjà, la mettre à jour
      const exists = state.entries.some(e => e.id === action.payload.id);
      if (exists) {
        return {
          ...state,
          entries: state.entries.map(e => e.id === action.payload.id ? action.payload : e),
        };
      }
      return { ...state, entries: [action.payload, ...state.entries] };
    }
    case 'UPDATE_ENTRY':
      return {
        ...state,
        entries: state.entries.map(e => e.id === action.payload.id ? action.payload : e),
      };
    case 'REMOVE_ENTRY':
      return { ...state, entries: state.entries.filter(e => e.id !== action.payload) };
    case 'FETCH_ERROR':
      return { ...state, isLoading: false, error: action.payload };
    case 'CLEAR':
      return initialState;
    default:
      return state;
  }
}

// ── Context ─────────────────────────────────────────────────────

interface HistoryContextValue extends HistoryState {
  recent: HistoryEntry[];
  refresh: () => Promise<void>;
  addEntry: (demarcheId: number) => Promise<void>;
  markComplete: (id: number) => Promise<void>;
  markAbandon: (id: number) => Promise<void>;
  removeEntry: (id: number) => Promise<void>;
}

const HistoryContext = createContext<HistoryContextValue | undefined>(undefined);

export function HistoryProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const { language } = useLanguage();
  const [state, dispatch] = useReducer(reducer, initialState);

  const recent = useMemo(() => (state.entries || []).slice(0, 5), [state.entries]);

  const refresh = useCallback(async () => {
    dispatch({ type: 'FETCH_START' });
    try {
      const { data } = await historyService.getHistory();
      dispatch({ type: 'SET_ENTRIES', payload: Array.isArray(data) ? data : (data?.results ?? []) });
    } catch (err) {
      dispatch({ type: 'FETCH_ERROR', payload: err instanceof Error ? err.message : 'Erreur de chargement' });
    }
  }, []);

  const addEntry = useCallback(async (demarcheId: number) => {
    const { data } = await historyService.create(demarcheId);
    dispatch({ type: 'ADD_ENTRY', payload: data });
  }, []);

  const markComplete = useCallback(async (id: number) => {
    const { data } = await historyService.update(id, { status: 'completed' });
    dispatch({ type: 'UPDATE_ENTRY', payload: data });
  }, []);

  const markAbandon = useCallback(async (id: number) => {
    const { data } = await historyService.update(id, { status: 'abandoned' });
    dispatch({ type: 'UPDATE_ENTRY', payload: data });
  }, []);

  const removeEntry = useCallback(async (id: number) => {
    await historyService.remove(id);
    dispatch({ type: 'REMOVE_ENTRY', payload: id });
  }, []);

  // Refresh history when language changes
  useEffect(() => {
    if (isAuthenticated) {
      refresh();
    } else {
      dispatch({ type: 'CLEAR' });
    }
  }, [isAuthenticated, language, refresh]);

  const value = useMemo(() => ({
    ...state, recent, refresh, addEntry, markComplete, markAbandon, removeEntry
  }), [state, recent, refresh, addEntry, markComplete, markAbandon, removeEntry]);

  return (
    <HistoryContext.Provider value={value}>
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error('useHistory must be used within HistoryProvider');
  return ctx;
}
