import { createContext, useContext, useEffect, useReducer, useCallback, useMemo, type ReactNode } from 'react';
import { demarcheService, type Category, type DemarcheListItem } from '@/services/demarches';
import { useLanguage } from './LanguageContext';

// ── State ───────────────────────────────────────────────────────

interface DemarcheState {
  categories: Category[];
  featured: DemarcheListItem[];
  popular: DemarcheListItem[];
  isLoading: boolean;
  error: string | null;
}

const initialState: DemarcheState = {
  categories: [],
  featured: [],
  popular: [],
  isLoading: false,
  error: null,
};

// ── Actions ─────────────────────────────────────────────────────

type DemarcheAction =
  | { type: 'FETCH_START' }
  | { type: 'SET_CATEGORIES'; payload: Category[] }
  | { type: 'SET_FEATURED'; payload: DemarcheListItem[] }
  | { type: 'SET_POPULAR'; payload: DemarcheListItem[] }
  | { type: 'FETCH_DONE' }
  | { type: 'FETCH_ERROR'; payload: string };

function reducer(state: DemarcheState, action: DemarcheAction): DemarcheState {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, isLoading: true, error: null };
    case 'SET_CATEGORIES':
      return { ...state, categories: action.payload };
    case 'SET_FEATURED':
      return { ...state, featured: action.payload };
    case 'SET_POPULAR':
      return { ...state, popular: action.payload };
    case 'FETCH_DONE':
      return { ...state, isLoading: false };
    case 'FETCH_ERROR':
      return { ...state, isLoading: false, error: action.payload };
    default:
      return state;
  }
}

// ── Context ─────────────────────────────────────────────────────

interface DemarcheContextValue extends DemarcheState {
  refreshCategories: () => Promise<void>;
  refreshFeatured: () => Promise<void>;
  refreshPopular: () => Promise<void>;
  refreshAll: () => Promise<void>;
}

const DemarcheContext = createContext<DemarcheContextValue | undefined>(undefined);

export function DemarcheProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { language } = useLanguage();

  const refreshCategories = useCallback(async () => {
    const { data } = await demarcheService.getCategories();
     const cats = Array.isArray(data) ? data : (data as any).results ?? [];
    dispatch({ type: 'SET_CATEGORIES', payload: cats });
  }, []);

  const refreshFeatured = useCallback(async () => {
    const { data } = await demarcheService.getFeatured();
    dispatch({ type: 'SET_FEATURED', payload: Array.isArray(data) ? data : (data as any).results ?? [] });
  }, []);

  const refreshPopular = useCallback(async () => {
    const { data } = await demarcheService.getPopular();
    dispatch({ type: 'SET_POPULAR', payload: Array.isArray(data) ? data : (data as any).results ?? [] });
  }, []);

  const refreshAll = useCallback(async () => {
    dispatch({ type: 'FETCH_START' });
    try {
      await Promise.all([refreshCategories(), refreshFeatured(), refreshPopular()]);
      dispatch({ type: 'FETCH_DONE' });
    } catch (err) {
      dispatch({ type: 'FETCH_ERROR', payload: err instanceof Error ? err.message : 'Erreur de chargement' });
    }
  }, [refreshCategories, refreshFeatured, refreshPopular]);

  // Refresh data when language changes
  useEffect(() => {
    refreshAll();
  }, [language, refreshAll]);

  const value = useMemo(() => ({
    ...state, refreshCategories, refreshFeatured, refreshPopular, refreshAll
  }), [state, refreshCategories, refreshFeatured, refreshPopular, refreshAll]);

  return (
    <DemarcheContext.Provider value={value}>
      {children}
    </DemarcheContext.Provider>
  );
}

export function useDemarches() {
  const ctx = useContext(DemarcheContext);
  if (!ctx) throw new Error('useDemarches must be used within DemarcheProvider');
  return ctx;
}
