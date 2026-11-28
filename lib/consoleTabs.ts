"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type Method = "GET" | "POST" | "PUT" | "DELETE";

export type RequestTab = {
  id: string;
  title: string;
  method: Method;
  path: string;
  body: string;
  autoTag: boolean;
  activeTemplateId?: string | null;
};

type TabState = {
  tabs: RequestTab[];
  activeTabId: string | null;
  addTab: (init?: Partial<RequestTab>) => string;
  closeTab: (id: string) => void;
  updateTab: (id: string, patch: Partial<RequestTab>) => void;
  setActive: (id: string) => void;
  renameTab: (id: string, title: string) => void;
  _ensureAtLeastOne: () => void;
};

function makeId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto)
    return crypto.randomUUID();
  return "t-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function freshTab(init: Partial<RequestTab> = {}): RequestTab {
  return {
    id: makeId(),
    title: "Untitled",
    method: "GET",
    path: "/metadata",
    body: "",
    autoTag: true,
    activeTemplateId: null,
    ...init,
  };
}

export const useConsoleTabs = create<TabState>()(
  persist(
    (set, get) => ({
      tabs: [],
      activeTabId: null,

      addTab: (init) => {
        const t = freshTab(init);
        set((s) => ({ tabs: [...s.tabs, t], activeTabId: t.id }));
        return t.id;
      },

      closeTab: (id) => {
        set((s) => {
          const idx = s.tabs.findIndex((t) => t.id === id);
          if (idx === -1) return s;
          const remaining = s.tabs.filter((t) => t.id !== id);
          let next = s.activeTabId;
          if (next === id) {
            const neighbor = remaining[idx] ?? remaining[idx - 1] ?? remaining[0];
            next = neighbor?.id ?? null;
          }
          return { tabs: remaining, activeTabId: next };
        });
        get()._ensureAtLeastOne();
      },

      updateTab: (id, patch) =>
        set((s) => ({
          tabs: s.tabs.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),

      setActive: (id) => set({ activeTabId: id }),

      renameTab: (id, title) =>
        set((s) => ({
          tabs: s.tabs.map((t) => (t.id === id ? { ...t, title } : t)),
        })),

      _ensureAtLeastOne: () => {
        if (get().tabs.length === 0) {
          const t = freshTab();
          set({ tabs: [t], activeTabId: t.id });
        }
      },
    }),
    {
      name: "fhir-tutor:console-tabs",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (state.tabs.length === 0) {
          const t = freshTab();
          state.tabs = [t];
          state.activeTabId = t.id;
        } else if (!state.activeTabId || !state.tabs.find((t) => t.id === state.activeTabId)) {
          state.activeTabId = state.tabs[0].id;
        }
      },
    },
  ),
);

export function deriveTabTitle(method: Method, path: string) {
  // e.g. "GET /Patient/893082" → trimmed
  const clean = path.replace(/^https?:\/\/[^/]+/, "").replace(/^\//, "");
  const trimmed = clean.length > 28 ? clean.slice(0, 28) + "…" : clean || "—";
  return `${method} ${trimmed}`;
}
