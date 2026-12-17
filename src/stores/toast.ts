import { create } from "zustand";
import { uid } from "@/utils/format";

export type ToastTone = "neutral" | "success" | "info" | "warning";

export interface Toast {
  id: string;
  tone: ToastTone;
  title: string;
  body?: string;
}

interface ToastState {
  toasts: Toast[];
  push: (t: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
}

export const useToasts = create<ToastState>()((set, get) => ({
  toasts: [],
  push: (t) => {
    const id = uid("toast");
    set({ toasts: [...get().toasts.slice(-2), { ...t, id }] });
    window.setTimeout(() => get().dismiss(id), 4200);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export const toast = (title: string, body?: string, tone: ToastTone = "neutral") =>
  useToasts.getState().push({ title, body, tone });
