"use client";

import { create } from "zustand";

type State = {
  lastIdByType: Record<string, string>;
  setLast: (resourceType: string, id: string) => void;
};

export const useSessionResources = create<State>()((set) => ({
  lastIdByType: {},
  setLast: (resourceType, id) =>
    set((s) => ({ lastIdByType: { ...s.lastIdByType, [resourceType]: id } })),
}));
