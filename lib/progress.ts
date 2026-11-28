"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

type ProgressState = {
  completed: Record<string, number>; // slug -> timestamp
  markComplete: (slug: string) => void;
  isComplete: (slug: string) => boolean;
  reset: () => void;
};

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      completed: {},
      markComplete: (slug) =>
        set((s) => ({ completed: { ...s.completed, [slug]: Date.now() } })),
      isComplete: (slug) => Boolean(get().completed[slug]),
      reset: () => set({ completed: {} }),
    }),
    {
      name: "fhir-tutor:progress",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
