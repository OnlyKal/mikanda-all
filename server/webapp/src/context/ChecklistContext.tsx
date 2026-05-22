import { createContext, useContext, useCallback, useState, useRef, type ReactNode } from 'react';
import { documentService, type Checklist, type ChecklistItem } from '@/services/documents';
import { useAuth } from './AuthContext';

// ── Types ───────────────────────────────────────────────────────

export interface ChecklistData {
  id: string | null;
  items: ChecklistItem[];
  progress: number;
  isCompleted: boolean;
  loading: boolean;
}

const STORAGE_PREFIX = 'mikanda_checklist_';

// ── localStorage helpers (fallback for unauthenticated users) ──

interface LocalCheckedMap { [docId: string]: boolean }

function loadLocal(demarcheId: string): LocalCheckedMap {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_PREFIX + demarcheId) || '{}');
  } catch { return {}; }
}

function saveLocal(demarcheId: string, map: LocalCheckedMap) {
  if (Object.keys(map).length === 0) localStorage.removeItem(STORAGE_PREFIX + demarcheId);
  else localStorage.setItem(STORAGE_PREFIX + demarcheId, JSON.stringify(map));
}

function clearLocal(demarcheId: string) {
  localStorage.removeItem(STORAGE_PREFIX + demarcheId);
}

// ── Context ─────────────────────────────────────────────────────

interface ChecklistContextValue {
  /** Load (or create) checklist from API for a demarche */
  loadChecklist: (demarcheId: string) => Promise<ChecklistData | null>;
  /** Get cached checklist state */
  getChecklistData: (demarcheId: string) => ChecklistData | null;
  /** Toggle an item (API or localStorage) */
  toggleItem: (demarcheId: string, itemId: string) => Promise<void>;
  /** Add a custom item (API only) */
  addItem: (demarcheId: string, title: string, description?: string) => Promise<void>;
  /** Remove an item (API only) */
  removeItem: (demarcheId: string, itemId: string) => Promise<void>;
  /** Delete and recreate checklist */
  resetChecklist: (demarcheId: string) => Promise<void>;
  /** Legacy: check by doc ID for unauthenticated inline usage */
  isItemCheckedLocal: (demarcheId: string, docId: number) => boolean;
  /** Legacy: toggle by doc ID for unauthenticated inline usage */
  toggleItemLocal: (demarcheId: string, docId: number) => void;
  /** Legacy: get local checked map */
  getCheckedLocal: (demarcheId: string) => LocalCheckedMap;
}

const ChecklistContext = createContext<ChecklistContextValue | undefined>(undefined);

export function ChecklistProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [checklists, setChecklists] = useState<Record<string, ChecklistData>>({});
  const [, forceUpdate] = useState(0);
  const loadingRef = useRef<Record<string, boolean>>({});
  // Ref to access checklists without causing re-renders in useCallback
  const checklistsRef = useRef(checklists);
  checklistsRef.current = checklists;

  // ── API-backed methods ──

  const loadChecklist = useCallback(async (demarcheId: string): Promise<ChecklistData | null> => {
    if (!isAuthenticated) return null;
    if (loadingRef.current[demarcheId]) return checklistsRef.current[demarcheId] || null;

    loadingRef.current[demarcheId] = true;
    setChecklists(prev => ({
      ...prev,
      [demarcheId]: { ...(prev[demarcheId] || { id: null, items: [], progress: 0, isCompleted: false }), loading: true },
    }));

    try {
      // Try to find existing checklist for this demarche
      const { data: list } = await documentService.getChecklists({ demarche: demarcheId });
      const results = Array.isArray(list) ? list : (list as unknown as { results: Checklist[] }).results || [];
      let checklist = results.find((c: Checklist) => String(c.demarche) === demarcheId);

      // Create if not found
      if (!checklist) {
        const { data: created } = await documentService.createChecklist(Number(demarcheId));
        checklist = created;
      }

      const data: ChecklistData = {
        id: checklist.id,
        items: checklist.items,
        progress: checklist.progress,
        isCompleted: checklist.is_completed,
        loading: false,
      };

      setChecklists(prev => ({ ...prev, [demarcheId]: data }));
      return data;
    } catch {
      setChecklists(prev => ({
        ...prev,
        [demarcheId]: { id: null, items: [], progress: 0, isCompleted: false, loading: false },
      }));
      return null;
    } finally {
      loadingRef.current[demarcheId] = false;
    }
  }, [isAuthenticated]);

  const getChecklistData = useCallback((demarcheId: string): ChecklistData | null => {
    return checklists[demarcheId] || null;
  }, [checklists]);

  const toggleItem = useCallback(async (demarcheId: string, itemId: string) => {
    if (!isAuthenticated) return;
    const cl = checklistsRef.current[demarcheId];
    if (!cl?.id) return;

    const item = cl.items.find(i => i.id === itemId);
    if (!item) return;
    const newChecked = !item.is_checked;

    // Optimistic update
    setChecklists(prev => {
      const current = prev[demarcheId];
      if (!current) return prev;
      const updatedItems = current.items.map(i =>
        i.id === itemId ? { ...i, is_checked: newChecked, checked_at: newChecked ? new Date().toISOString() : null } : i
      );
      const checkedCount = updatedItems.filter(i => i.is_checked).length;
      const progress = updatedItems.length > 0 ? Math.round((checkedCount / updatedItems.length) * 100) : 0;
      return {
        ...prev,
        [demarcheId]: { ...current, items: updatedItems, progress, isCompleted: progress === 100 },
      };
    });

    try {
      await documentService.checkItem(cl.id, itemId, newChecked);
    } catch {
      // Revert on error
      setChecklists(prev => {
        const current = prev[demarcheId];
        if (!current) return prev;
        const revertedItems = current.items.map(i =>
          i.id === itemId ? { ...i, is_checked: !newChecked, checked_at: !newChecked ? item.checked_at : null } : i
        );
        const checkedCount = revertedItems.filter(i => i.is_checked).length;
        const progress = revertedItems.length > 0 ? Math.round((checkedCount / revertedItems.length) * 100) : 0;
        return {
          ...prev,
          [demarcheId]: { ...current, items: revertedItems, progress, isCompleted: progress === 100 },
        };
      });
    }
  }, [isAuthenticated]);

  const addItem = useCallback(async (demarcheId: string, title: string, description?: string) => {
    if (!isAuthenticated) return;
    const cl = checklistsRef.current[demarcheId];
    if (!cl?.id) return;

    try {
      const { data: newItem } = await documentService.addItem(cl.id, title, description);
      setChecklists(prev => {
        const current = prev[demarcheId];
        if (!current) return prev;
        const updatedItems = [...current.items, newItem];
        const checkedCount = updatedItems.filter(i => i.is_checked).length;
        const progress = updatedItems.length > 0 ? Math.round((checkedCount / updatedItems.length) * 100) : 0;
        return {
          ...prev,
          [demarcheId]: { ...current, items: updatedItems, progress, isCompleted: progress === 100 },
        };
      });
    } catch { /* error handled by API interceptor */ }
  }, [isAuthenticated]);

  const removeItem = useCallback(async (demarcheId: string, itemId: string) => {
    if (!isAuthenticated) return;
    const cl = checklistsRef.current[demarcheId];
    if (!cl?.id) return;

    try {
      await documentService.removeItem(cl.id, itemId);
      setChecklists(prev => {
        const current = prev[demarcheId];
        if (!current) return prev;
        const updatedItems = current.items.filter(i => i.id !== itemId);
        const checkedCount = updatedItems.filter(i => i.is_checked).length;
        const progress = updatedItems.length > 0 ? Math.round((checkedCount / updatedItems.length) * 100) : 0;
        return {
          ...prev,
          [demarcheId]: { ...current, items: updatedItems, progress, isCompleted: progress === 100 },
        };
      });
    } catch { /* error handled by API interceptor */ }
  }, [isAuthenticated]);

  const resetChecklist = useCallback(async (demarcheId: string) => {
    if (!isAuthenticated) {
      clearLocal(demarcheId);
      forceUpdate(n => n + 1);
      return;
    }
    const cl = checklistsRef.current[demarcheId];
    if (!cl?.id) return;

    try {
      await documentService.deleteChecklist(cl.id);
      setChecklists(prev => {
        const { [demarcheId]: _, ...rest } = prev;
        return rest;
      });
      // Recreate fresh
      await loadChecklist(demarcheId);
    } catch { /* error handled by API interceptor */ }
  }, [isAuthenticated, loadChecklist]);

  // ── localStorage fallback methods ──

  const isItemCheckedLocal = useCallback((demarcheId: string, docId: number): boolean => {
    return !!loadLocal(demarcheId)[docId];
  }, []);

  const toggleItemLocal = useCallback((demarcheId: string, docId: number) => {
    const map = loadLocal(demarcheId);
    if (map[docId]) delete map[docId];
    else map[docId] = true;
    saveLocal(demarcheId, map);
    forceUpdate(n => n + 1);
  }, []);

  const getCheckedLocal = useCallback((demarcheId: string): LocalCheckedMap => {
    return loadLocal(demarcheId);
  }, []);

  return (
    <ChecklistContext.Provider value={{
      loadChecklist, getChecklistData, toggleItem, addItem, removeItem, resetChecklist,
      isItemCheckedLocal, toggleItemLocal, getCheckedLocal,
    }}>
      {children}
    </ChecklistContext.Provider>
  );
}

export function useChecklist() {
  const ctx = useContext(ChecklistContext);
  if (!ctx) throw new Error('useChecklist must be used within ChecklistProvider');
  return ctx;
}
