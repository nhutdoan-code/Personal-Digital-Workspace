import { create } from "zustand";
import { persist } from "zustand/middleware";
import { uid } from "@/utils/format";

export type AiRole = "user" | "system";

export interface AiMessage {
  id: string;
  role: AiRole;
  content: string; // markdown
  at: string;
  context: string;
}

export interface AiConversation {
  id: string;
  title: string;
  createdAt: string;
  messages: AiMessage[];
}

/** "auto" follows the current page; otherwise a pinned context. */
export type AiContextMode = "auto" | "home" | "project" | "garden" | "documentation" | "code" | "research";

interface AiState {
  conversations: AiConversation[];
  activeId: string | null;
  contextMode: AiContextMode;
  setContextMode: (m: AiContextMode) => void;
  newConversation: () => void;
  select: (id: string) => void;
  remove: (id: string) => void;
  send: (content: string, context: string, contextDetail: Record<string, unknown>) => void;
}

const now = () => new Date().toISOString();

/**
 * No model is connected in phase 1. Instead of fabricating an answer, the panel
 * replies with a system notice that shows exactly what would be sent.
 */
function demoReply(content: string, context: string, detail: Record<string, unknown>): string {
  const payload = { context, ...detail, message: content.length > 120 ? content.slice(0, 117) + "…" : content };
  return [
    "**Not processed — no model connected.**",
    "",
    "This panel is in demo mode. When a provider is configured under *Integrations*, this request would be sent with the following context:",
    "",
    "```json",
    JSON.stringify(payload, null, 2),
    "```",
    "",
    "Planned capabilities for this context:",
    "- Explain or review the selected item",
    "- Draft or continue documentation",
    "- Turn the conversation into a Garden note",
  ].join("\n");
}

export const useAi = create<AiState>()(
  persist(
    (set, get) => ({
      conversations: [],
      activeId: null,
      contextMode: "auto",
      setContextMode: (contextMode) => set({ contextMode }),
      newConversation: () => set({ activeId: null }),
      select: (activeId) => set({ activeId }),
      remove: (id) =>
        set((s) => ({
          conversations: s.conversations.filter((c) => c.id !== id),
          activeId: s.activeId === id ? null : s.activeId,
        })),
      send: (content, context, detail) => {
        const text = content.trim();
        if (!text) return;
        let { activeId, conversations } = get();
        if (!activeId || !conversations.some((c) => c.id === activeId)) {
          const conv: AiConversation = { id: uid("conv"), title: text.slice(0, 48), createdAt: now(), messages: [] };
          conversations = [conv, ...conversations];
          activeId = conv.id;
        }
        const user: AiMessage = { id: uid("m"), role: "user", content: text, at: now(), context };
        const reply: AiMessage = { id: uid("m"), role: "system", content: demoReply(text, context, detail), at: now(), context };
        set({
          activeId,
          conversations: conversations.map((c) => (c.id === activeId ? { ...c, messages: [...c.messages, user, reply] } : c)),
        });
      },
    }),
    { name: "pdw.ai", version: 1, partialize: (s) => ({ conversations: s.conversations, activeId: s.activeId, contextMode: s.contextMode }) },
  ),
);
