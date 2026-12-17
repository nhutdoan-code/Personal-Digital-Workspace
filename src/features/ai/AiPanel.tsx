import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUp, Check, ChevronDown, Crosshair, History, Paperclip, Plus, Trash2, X, MessageSquareDashed, Plug,
} from "lucide-react";
import { IconButton, Markdown, Popover, Tooltip, EmptyState } from "@/components/ui";
import { useAi, type AiContextMode } from "@/stores/ai";
import { useRouteContext } from "@/hooks/useRouteContext";
import { modKey } from "@/hooks/useHotkey";
import { formatTime, formatDate } from "@/utils/format";
import { cn } from "@/utils/cn";

const pinned: { id: Exclude<AiContextMode, "auto">; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "project", label: "Project" },
  { id: "garden", label: "Garden note" },
  { id: "documentation", label: "Documentation" },
  { id: "code", label: "Code" },
  { id: "research", label: "Research" },
];

const suggestions: Record<string, string[]> = {
  home: ["Summarise what I worked on this week", "What should I focus on next?", "Draft a weekly review journal entry"],
  project: ["Explain this project's architecture", "Draft a README outline", "List risks before the next release"],
  garden: ["Turn this note into a study checklist", "What is missing from this note?", "Suggest related notes to write"],
  journal: ["Help me continue this entry", "Extract action items from this entry"],
  documentation: ["Outline the API reference", "Continue the current section"],
  code: ["Explain the selected file", "Review this change for bugs"],
  research: ["Summarise saved sources", "Compare these approaches"],
  page: ["What can this module do?", "Summarise this page"],
};

export function AiPanel({ variant, onClose }: { variant: "docked" | "drawer" | "fullscreen"; onClose: () => void }) {
  const route = useRouteContext();
  const { conversations, activeId, contextMode, setContextMode, newConversation, select, remove, send } = useAi();
  const active = conversations.find((c) => c.id === activeId) ?? null;

  const ctxLabel = contextMode === "auto" ? route.aiLabel : pinned.find((p) => p.id === contextMode)!.label;
  const ctxKind = contextMode === "auto" ? route.aiKind : contextMode;

  const [text, setText] = useState("");
  const [menu, setMenu] = useState<null | "ctx" | "history">(null);
  const ctxRef = useRef<HTMLButtonElement>(null);
  const histRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [active?.messages.length]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [text]);

  const submit = () => {
    if (!text.trim()) return;
    send(text, ctxLabel, contextMode === "auto" ? route.aiDetail : { pinned: contextMode });
    setText("");
  };

  const ideas = useMemo(() => suggestions[ctxKind] ?? suggestions.page, [ctxKind]);

  return (
    <aside
      aria-label="Assistant"
      className={cn(
        "flex h-full flex-col bg-workspace",
        variant === "docked" && "border-l border-line-subtle",
        variant === "drawer" && "border-l border-line shadow-modal",
      )}
      style={{ width: variant === "fullscreen" ? "100%" : "var(--ai-panel-w)" }}
    >
      {/* Header */}
      <div className="flex h-[var(--header-h)] shrink-0 items-center gap-2 border-b border-line-subtle pl-4 pr-2">
        <span className="text-[13px] font-semibold text-fg">Assistant</span>
        <span className="rounded-xs border border-[color-mix(in_srgb,var(--warning)_35%,transparent)] bg-warning-subtle px-1.5 py-px text-[10.5px] font-medium text-warning">Demo</span>
        <div className="ml-auto flex items-center">
          <IconButton ref={histRef} icon={History} label="Conversation history" size="sm" active={menu === "history"} onClick={() => setMenu(menu === "history" ? null : "history")} />
          <IconButton icon={Plus} label="New conversation" size="sm" onClick={() => { newConversation(); inputRef.current?.focus(); }} />
          <IconButton icon={X} label="Close assistant" shortcut={`${modKey} I`} size="sm" onClick={onClose} />
        </div>
      </div>

      <Popover open={menu === "history"} onClose={() => setMenu(null)} anchor={histRef} width={300} label="Conversation history">
        <div className="border-b border-line-subtle px-3 py-2 text-[12px] font-medium text-fg-secondary">History · stored in this browser</div>
        {conversations.length === 0 ? (
          <p className="px-3 py-4 t-meta">No conversations yet.</p>
        ) : (
          <ul className="max-h-[320px] overflow-y-auto p-1">
            {conversations.map((c) => (
              <li key={c.id} className="group flex items-center rounded-sm hover:bg-hover">
                <button onClick={() => { select(c.id); setMenu(null); }} className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left">
                  {c.id === activeId ? <Check size={13} className="shrink-0 text-accent" /> : <span className="w-[13px] shrink-0" />}
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-fg-secondary">{c.title}</span>
                  <span className="t-mono text-[10.5px] text-fg-muted">{formatDate(c.createdAt)}</span>
                </button>
                <button aria-label={`Delete ${c.title}`} onClick={() => remove(c.id)} className="mr-1 rounded-xs p-1 text-fg-muted opacity-0 hover:text-danger group-hover:opacity-100 focus-visible:opacity-100">
                  <Trash2 size={13} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Popover>

      {/* Context */}
      <div className="flex shrink-0 items-center gap-2 border-b border-line-subtle px-4 py-2">
        <span className="t-label">Context</span>
        <button
          ref={ctxRef}
          onClick={() => setMenu(menu === "ctx" ? null : "ctx")}
          aria-haspopup="menu"
          className="flex min-w-0 flex-1 items-center gap-1.5 rounded-sm border border-line-subtle bg-surface px-2 py-1 text-left text-[12px] text-fg-secondary hover:border-line hover:text-fg"
        >
          {contextMode === "auto" ? <Crosshair size={12} className="shrink-0 text-accent" /> : <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-fg-muted" />}
          <span className="min-w-0 flex-1 truncate">{ctxLabel}</span>
          <ChevronDown size={12} className="shrink-0 text-fg-muted" />
        </button>
      </div>
      <Popover open={menu === "ctx"} onClose={() => setMenu(null)} anchor={ctxRef} width={260} align="start" label="Assistant context">
        <div className="p-1">
          {[{ id: "auto" as const, label: `Follow current page`, hint: route.aiLabel }, ...pinned.map((p) => ({ ...p, hint: "Pinned" }))].map((o) => (
            <button
              key={o.id}
              onClick={() => { setContextMode(o.id); setMenu(null); }}
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left hover:bg-hover"
            >
              {contextMode === o.id ? <Check size={13} className="shrink-0 text-accent" /> : <span className="w-[13px] shrink-0" />}
              <span className="flex-1 text-[12.5px] text-fg-secondary">{o.label}</span>
              {o.id === "auto" && <span className="max-w-[110px] truncate t-meta">{o.hint}</span>}
            </button>
          ))}
        </div>
      </Popover>

      {/* Conversation */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-4 mt-3 flex items-start gap-2 rounded-sm border border-line-subtle bg-surface px-3 py-2">
          <Plug size={13} className="mt-[3px] shrink-0 text-warning" />
          <p className="text-[12px] leading-[1.5] text-fg-muted">
            No model is connected. Messages are kept in this browser and are not processed.{" "}
            <Link to="/integrations" className="text-fg-secondary underline decoration-line-strong underline-offset-2 hover:text-fg">Integrations</Link>
          </p>
        </div>

        {!active || active.messages.length === 0 ? (
          <div className="px-4 pb-4">
            <EmptyState icon={MessageSquareDashed} title="Work with the current context" body="The assistant will read the page you are on. Pick a starting point or write your own request." className="py-7" />
            <p className="t-label mb-1.5 px-1">Suggested for {ctxLabel.split(" · ")[0]}</p>
            <ul className="flex flex-col">
              {ideas.map((s) => (
                <li key={s}>
                  <button
                    onClick={() => { setText(s); inputRef.current?.focus(); }}
                    className="flex w-full items-center rounded-sm px-2 py-1.5 text-left text-[12.5px] text-fg-secondary hover:bg-hover hover:text-fg"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ol className="flex flex-col gap-5 px-4 py-4">
            {active.messages.map((m) => (
              <li key={m.id}>
                <div className="mb-1.5 flex items-center gap-2">
                  {m.role === "user" ? (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-selected text-[8px] font-semibold text-fg">ND</span>
                  ) : (
                    <span className="h-4 w-4 rounded-[4px] border border-line-strong bg-elevated" />
                  )}
                  <span className="text-[12px] font-medium text-fg-secondary">{m.role === "user" ? "You" : "Workspace"}</span>
                  <span className="t-mono text-[10.5px] text-fg-muted">{formatTime(m.at)}</span>
                </div>
                {m.role === "user" ? (
                  <p className="whitespace-pre-wrap pl-6 text-[13px] leading-[1.55] text-fg">{m.content}</p>
                ) : (
                  <div className="ml-6 border-l border-line pl-3">
                    <Markdown source={m.content} className="prose text-[12.5px]" />
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Composer */}
      <div className="shrink-0 p-3 pt-0">
        <div className="rounded-md border border-line bg-surface transition-colors focus-within:border-line-strong">
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
            }}
            rows={1}
            aria-label="Message the assistant"
            placeholder="Ask about this context…"
            className="block w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-[13px] leading-[1.5] text-fg outline-none focus-visible:shadow-none"
          />
          <div className="flex items-center gap-1 px-1.5 pb-1.5">
            <Tooltip label="Attach files · planned">
              <span>
                <button disabled aria-label="Attach files (planned)" className="flex h-7 w-7 items-center justify-center rounded-sm text-fg-disabled">
                  <Paperclip size={15} strokeWidth={1.75} />
                </button>
              </span>
            </Tooltip>
            <span className="t-mono truncate text-[10.5px] text-fg-muted">↵ send · ⇧↵ newline</span>
            <Tooltip label="Send" shortcut="Enter">
              <button
                onClick={submit}
                disabled={!text.trim()}
                aria-label="Send message"
                className="ml-auto flex h-7 w-7 items-center justify-center rounded-sm bg-accent text-fg-on-accent transition-colors hover:bg-accent-hover disabled:bg-elevated disabled:text-fg-disabled"
              >
                <ArrowUp size={15} strokeWidth={2} />
              </button>
            </Tooltip>
          </div>
        </div>
      </div>
    </aside>
  );
}
