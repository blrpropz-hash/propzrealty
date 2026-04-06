import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getAuthChangeEventName } from "@/services/authService";
import {
  SHORTLIST_CHANGE_EVENT,
  getVisibleShortlistIds,
  loadShortlistIds,
  removeShortlistId,
  toggleShortlistId,
} from "@/services/shortlistService";

type ShortlistContextValue = {
  shortlistIds: string[];
  shortlistCount: number;
  shortlistLoading: boolean;
  isShortlisted: (projectId?: string) => boolean;
  toggleShortlist: (projectId?: string) => Promise<void>;
  removeShortlist: (projectId?: string) => Promise<void>;
  refreshShortlist: () => Promise<void>;
};

const ShortlistContext = createContext<ShortlistContextValue | undefined>(undefined);

export function ShortlistProvider({ children }: { children: ReactNode }) {
  const [shortlistIds, setShortlistIds] = useState<string[]>(() => getVisibleShortlistIds());
  const [shortlistLoading, setShortlistLoading] = useState(true);

  const refreshShortlist = async () => {
    setShortlistLoading(true);
    try {
      const ids = await loadShortlistIds();
      setShortlistIds(ids);
    } catch {
      setShortlistIds(getVisibleShortlistIds());
    } finally {
      setShortlistLoading(false);
    }
  };

  useEffect(() => {
    void refreshShortlist();

    const syncFromStorage = () => {
      setShortlistIds(getVisibleShortlistIds());
    };

    const handleAuthChanged = () => {
      void refreshShortlist();
    };

    window.addEventListener("storage", syncFromStorage);
    window.addEventListener(SHORTLIST_CHANGE_EVENT, syncFromStorage);
    window.addEventListener(getAuthChangeEventName(), handleAuthChanged);

    return () => {
      window.removeEventListener("storage", syncFromStorage);
      window.removeEventListener(SHORTLIST_CHANGE_EVENT, syncFromStorage);
      window.removeEventListener(getAuthChangeEventName(), handleAuthChanged);
    };
  }, []);

  const value = useMemo<ShortlistContextValue>(() => ({
    shortlistIds,
    shortlistCount: shortlistIds.length,
    shortlistLoading,
    isShortlisted: (projectId?: string) => Boolean(projectId) && shortlistIds.includes(String(projectId)),
    toggleShortlist: async (projectId?: string) => {
      if (!projectId) {
        return;
      }

      try {
        const ids = await toggleShortlistId(projectId);
        setShortlistIds(ids);
      } catch {
        setShortlistIds(getVisibleShortlistIds());
      }
    },
    removeShortlist: async (projectId?: string) => {
      if (!projectId) {
        return;
      }

      try {
        const ids = await removeShortlistId(projectId);
        setShortlistIds(ids);
      } catch {
        setShortlistIds(getVisibleShortlistIds());
      }
    },
    refreshShortlist,
  }), [shortlistIds, shortlistLoading]);

  return <ShortlistContext.Provider value={value}>{children}</ShortlistContext.Provider>;
}

export function useShortlist() {
  const context = useContext(ShortlistContext);

  if (!context) {
    throw new Error("useShortlist must be used within a ShortlistProvider");
  }

  return context;
}
