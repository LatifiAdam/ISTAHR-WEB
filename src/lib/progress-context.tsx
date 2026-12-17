import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { emptyProgress, sanitizeProgress, type ProgressState } from "@/lib/progression";

const STORAGE_KEY = "ista-cyber-academy-web-progress-v1";

interface ProgressContextValue {
  progress: ProgressState;
  ready: boolean;
  updateProgress: (update: (current: ProgressState) => ProgressState) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<ProgressState>(emptyProgress);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setProgress(sanitizeProgress(JSON.parse(saved) as unknown));
    } catch {
      setProgress(emptyProgress());
    } finally {
      setReady(true);
    }
  }, []);

  const updateProgress = useCallback((update: (current: ProgressState) => ProgressState) => {
    setProgress((current) => {
      const next = update(current);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // The current session remains usable if browser storage is unavailable.
      }
      return next;
    });
  }, []);

  return (
    <ProgressContext.Provider value={{ progress, ready, updateProgress }}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error("useProgress must be used inside ProgressProvider");
  return context;
}