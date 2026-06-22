import { create } from "zustand";
import { persist } from "zustand/middleware";

export type DayStatus = "not_started" | "in_progress" | "completed";

export type SavedPrompt = {
  id: string;
  dayNumber: number;
  title: string;
  content: string;
  createdAt: number;
};

type ProgressState = {
  progress: Record<number, DayStatus>;
  completedAt: Record<number, number>;
  savedPrompts: SavedPrompt[];
  streak: number;
  lastActiveDay: string | null;
  setStatus: (day: number, status: DayStatus) => void;
  completeDay: (day: number) => void;
  savePrompt: (p: Omit<SavedPrompt, "id" | "createdAt">) => void;
  deletePrompt: (id: string) => void;
  reset: () => void;
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      progress: {},
      completedAt: {},
      savedPrompts: [],
      streak: 0,
      lastActiveDay: null,
      setStatus: (day, status) => {
        const today = todayKey();
        const last = get().lastActiveDay;
        let nextStreak = get().streak;
        if (last !== today) {
          const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
          nextStreak = last === yesterday ? nextStreak + 1 : 1;
        }
        set((s) => ({
          progress: { ...s.progress, [day]: status },
          lastActiveDay: today,
          streak: nextStreak,
        }));
      },
      completeDay: (day) => {
        const today = todayKey();
        const last = get().lastActiveDay;
        let nextStreak = get().streak;
        if (last !== today) {
          const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
          nextStreak = last === yesterday ? nextStreak + 1 : 1;
        }
        set((s) => ({
          progress: { ...s.progress, [day]: "completed" },
          completedAt: { ...s.completedAt, [day]: Date.now() },
          lastActiveDay: today,
          streak: nextStreak,
        }));
      },
      savePrompt: (p) =>
        set((s) => ({
          savedPrompts: [
            { ...p, id: crypto.randomUUID(), createdAt: Date.now() },
            ...s.savedPrompts,
          ],
        })),
      deletePrompt: (id) =>
        set((s) => ({ savedPrompts: s.savedPrompts.filter((p) => p.id !== id) })),
      reset: () =>
        set({
          progress: {},
          completedAt: {},
          savedPrompts: [],
          streak: 0,
          lastActiveDay: null,
        }),
    }),
    { name: "promptcraft-progress" },
  ),
);