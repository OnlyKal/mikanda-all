import { useCallback, useState, useEffect } from 'react';

const STORAGE_KEY = 'mikanda_seen_businesses';

interface SeenBusinessRecord {
  lastSeenPostsCount: number;
  lastVisited: string;
}

type SeenBusinessesMap = Record<string, SeenBusinessRecord>;

/**
 * Hook to track which businesses have been viewed and their posts count.
 * Used to show "new publication" indicators when a business has new posts.
 */
export const useSeenBusinesses = () => {
  const [seenMap, setSeenMap] = useState<SeenBusinessesMap>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  // Persist to localStorage when map changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seenMap));
  }, [seenMap]);

  /**
   * Check if a business has new posts since last visit
   */
  const hasNewPosts = useCallback(
    (businessSlug: string, currentPostsCount: number): boolean => {
      const record = seenMap[businessSlug];
      
      // Never seen before and has posts = new
      if (!record && currentPostsCount > 0) {
        return true;
      }
      
      // Seen before but has more posts now = new
      if (record && currentPostsCount > record.lastSeenPostsCount) {
        return true;
      }
      
      return false;
    },
    [seenMap]
  );

  /**
   * Mark a business as seen with its current posts count
   */
  const markAsSeen = useCallback((businessSlug: string, postsCount: number) => {
    setSeenMap((prev) => ({
      ...prev,
      [businessSlug]: {
        lastSeenPostsCount: postsCount,
        lastVisited: new Date().toISOString(),
      },
    }));
  }, []);

  /**
   * Get the number of new posts for a business
   */
  const getNewPostsCount = useCallback(
    (businessSlug: string, currentPostsCount: number): number => {
      const record = seenMap[businessSlug];
      
      if (!record) {
        return currentPostsCount;
      }
      
      return Math.max(0, currentPostsCount - record.lastSeenPostsCount);
    },
    [seenMap]
  );

  return {
    hasNewPosts,
    markAsSeen,
    getNewPostsCount,
  };
};

export default useSeenBusinesses;
