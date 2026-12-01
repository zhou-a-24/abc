"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AppState } from "@/lib/domain/types";
import type { LittleDetectiveApi } from "@/lib/api/types";
import { mockApi } from "@/lib/api/mock-api";
import { httpApi } from "@/lib/api/http-api";

const api: LittleDetectiveApi =
  process.env.NEXT_PUBLIC_MOCK_MODE === "true" ? mockApi : httpApi;

interface AppContextValue {
  state: AppState | null;
  ready: boolean;
  loading: boolean;
  error: string | null;
  mode: "mock" | "supabase";
  toast: string | null;
  setToast: (message: string | null) => void;
  refresh: () => Promise<void>;
  initFamily: (grade: 3 | 4 | 5 | 6) => Promise<void>;
  updateGrade: (grade: 3 | 4 | 5 | 6) => Promise<void>;
  deleteAllData: () => Promise<void>;
  resetDemo: () => Promise<void>;
  api: LittleDetectiveApi;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await api.load();
      setState(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "数据加载失败");
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .load()
      .then((next) => {
        if (!active) return;
        setState(next);
        setReady(true);
      })
      .catch(() => {
        if (!active) return;
        setError("本地数据读取失败，请刷新页面。");
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const run = useCallback(
    async (action: () => Promise<AppState>) => {
      setLoading(true);
      try {
        const next = await action();
        setState(next);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "操作失败，请重试");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      ready,
      loading,
      error,
      mode: api.mode,
      toast,
      setToast,
      refresh,
      api,
      initFamily: async (grade) => run(() => api.initFamily(grade, "v0.4-2026-11")),
      updateGrade: async (grade) => run(() => api.updateGrade(grade)),
      deleteAllData: async () => {
        const next = await api.deleteAllData();
        setState(next);
      },
      resetDemo: async () => {
        const next = await api.resetDemo();
        setState(next);
      },
    }),
    [state, ready, loading, error, toast, refresh, run],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp 必须在 AppProvider 内使用");
  return ctx;
}
