import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { JournalEntry } from "@/types";
import { journalSeed } from "@/data/mock";
import { uid } from "@/utils/format";

interface JournalState {
  entries: JournalEntry[];
  create: () => string;
  update: (id: string, patch: Partial<JournalEntry>) => void;
  remove: (id: string) => void;
}

export const useJournal = create<JournalState>()(
  persist(
    (set, get) => ({
      entries: journalSeed,
      create: () => {
        const id = uid("j");
        const entry: JournalEntry = { id, title: "", date: new Date().toISOString().slice(0, 10), body: "", tags: [], draft: true };
        set({ entries: [entry, ...get().entries] });
        return id;
      },
      update: (id, patch) => set({ entries: get().entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) }),
      remove: (id) => set({ entries: get().entries.filter((e) => e.id !== id) }),
    }),
    { name: "pdw.journal", version: 1 },
  ),
);
