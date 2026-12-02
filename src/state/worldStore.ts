import { create } from "zustand";

type WorldState = {
  status: "idle" | "loading" | "ready" | "failed" | "unsupported";
  progress: number;
};

export const useWorldStore = create<WorldState>(() => ({ status: "idle", progress: 0 }));
