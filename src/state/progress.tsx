import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ThemeChoice = 'system' | 'light' | 'dark';

export interface ProgressState {
  solved: Record<string, true>;
  attempted: Record<string, true>;
  lastVisited?: { moduleId: string; drillId?: string };
}

const PROGRESS_KEY = 'ilp:progress';
const THEME_KEY = 'ilp:theme';

function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { solved: {}, attempted: {} };
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      solved: parsed.solved && typeof parsed.solved === 'object' ? parsed.solved : {},
      attempted: parsed.attempted && typeof parsed.attempted === 'object' ? parsed.attempted : {},
      lastVisited: parsed.lastVisited,
    };
  } catch {
    return { solved: {}, attempted: {} };
  }
}

function loadTheme(): ThemeChoice {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === 'light' || t === 'dark' || t === 'system') return t;
  } catch {
    // ignore storage errors
  }
  return 'system';
}

function applyThemeToDom(theme: ThemeChoice): void {
  const root = document.documentElement;
  if (theme === 'system') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', theme);
  }
}

interface AppStateContextValue {
  progress: ProgressState;
  markAttempted: (drillId: string, moduleId: string) => void;
  markSolved: (drillId: string, moduleId: string) => void;
  /** Records a solved exam part without changing lastVisited (parts have no route). */
  markPartSolved: (partId: string) => void;
  recordVisit: (moduleId: string, drillId?: string) => void;
  resetProgress: () => void;
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [progress, setProgress] = useState<ProgressState>(loadProgress);
  const [theme, setThemeState] = useState<ThemeChoice>(loadTheme);

  useEffect(() => {
    applyThemeToDom(theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const persistProgress = useCallback((next: ProgressState) => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const markAttempted = useCallback(
    (drillId: string, moduleId: string) => {
      setProgress((prev) => {
        if (prev.attempted[drillId] && prev.lastVisited?.drillId === drillId) return prev;
        const next: ProgressState = {
          ...prev,
          attempted: { ...prev.attempted, [drillId]: true },
          lastVisited: { moduleId, drillId },
        };
        persistProgress(next);
        return next;
      });
    },
    [persistProgress],
  );

  const markSolved = useCallback(
    (drillId: string, moduleId: string) => {
      setProgress((prev) => {
        if (prev.solved[drillId] && prev.attempted[drillId]) return prev;
        const next: ProgressState = {
          ...prev,
          attempted: { ...prev.attempted, [drillId]: true },
          solved: { ...prev.solved, [drillId]: true },
          lastVisited: { moduleId, drillId },
        };
        persistProgress(next);
        return next;
      });
    },
    [persistProgress],
  );

  const markPartSolved = useCallback(
    (partId: string) => {
      setProgress((prev) => {
        if (prev.solved[partId]) return prev;
        const next: ProgressState = { ...prev, solved: { ...prev.solved, [partId]: true } };
        persistProgress(next);
        return next;
      });
    },
    [persistProgress],
  );

  const recordVisit = useCallback(
    (moduleId: string, drillId?: string) => {
      setProgress((prev) => {
        if (prev.lastVisited?.moduleId === moduleId && prev.lastVisited?.drillId === drillId) {
          return prev;
        }
        const next: ProgressState = {
          ...prev,
          lastVisited: { moduleId, drillId },
        };
        persistProgress(next);
        return next;
      });
    },
    [persistProgress],
  );

  const resetProgress = useCallback(() => {
    const empty: ProgressState = { solved: {}, attempted: {} };
    setProgress(empty);
    persistProgress(empty);
  }, [persistProgress]);

  const setTheme = useCallback((next: ThemeChoice) => {
    setThemeState(next);
  }, []);

  return (
    <AppStateContext.Provider
      value={{
        progress,
        markAttempted,
        markSolved,
        markPartSolved,
        recordVisit,
        resetProgress,
        theme,
        setTheme,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
};

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
