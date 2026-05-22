import { useState, useCallback } from 'react';
import { useToast } from '@/context/ToastContext';

// ── Types ───────────────────────────────────────────────────────

interface MutationOptions<T> {
  /** Toast message on success */
  successMessage?: string;
  /** Toast message on error (overrides global handler) */
  errorMessage?: string;
  /** Callback after successful mutation */
  onSuccess?: (data: T) => void;
  /** Callback on error */
  onError?: (err: unknown) => void;
}

interface UseApiMutationReturn<TArgs extends unknown[], TResult> {
  mutate: (...args: TArgs) => Promise<TResult | undefined>;
  isLoading: boolean;
}

// ── Hook ────────────────────────────────────────────────────────

/**
 * Hook for API mutations (POST/PUT/DELETE) with toast integration.
 *
 * @example
 * const { mutate: deleteEntry, isLoading } = useApiMutation(
 *   (id: number) => historyService.remove(id),
 *   { successMessage: 'Entrée supprimée.' }
 * );
 *
 * await deleteEntry(42);
 */
export function useApiMutation<TArgs extends unknown[], TResult>(
  mutationFn: (...args: TArgs) => Promise<{ data: TResult }>,
  options: MutationOptions<TResult> = {},
): UseApiMutationReturn<TArgs, TResult> {
  const [isLoading, setIsLoading] = useState(false);
  const { addToast } = useToast();

  const mutate = useCallback(
    async (...args: TArgs): Promise<TResult | undefined> => {
      setIsLoading(true);
      try {
        const { data } = await mutationFn(...args);
        if (options.successMessage) {
          addToast('success', options.successMessage);
        }
        options.onSuccess?.(data);
        return data;
      } catch (err) {
        if (options.errorMessage) {
          addToast('error', options.errorMessage);
        }
        options.onError?.(err);
        return undefined;
      } finally {
        setIsLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mutationFn, addToast],
  );

  return { mutate, isLoading };
}
