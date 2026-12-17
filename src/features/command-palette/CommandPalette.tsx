import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CornerDownLeft, Search, SearchX } from "lucide-react";
import { Dialog, EmptyState, Kbd } from "@/components/ui";
import { useUI, type ThemePreference } from "@/stores/ui";
import { useJournal } from "@/stores/journal";
import { modKey } from "@/hooks/useHotkey";
import { score, splitMatch } from "@/utils/match";
import { toast } from "@/stores/toast";
import { cn } from "@/utils/cn";
import { buildCommands, type Command, type CommandGroup } from "./commands";

const groupOrder: CommandGroup[] = ["Actions", "Pages", "Projects", "Knowledge", "Journal"];
const themes: ThemePreference[] = ["dark", "light", "system"];

function Highlight({ text, query }: { text: string; query: string }) {
  const parts = splitMatch(text, query);
  if (!parts) return <>{text}</>;
  return (<>{parts[0]}<mark className="bg-transparent text-accent-fg">{parts[1]}</mark>{parts[2]}</>);
}

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen } = useUI();
  const navigate = useNavigate();
  const entries = useJournal((s) => s.entries);
  const createEntry = useJournal((s) => s.create);
  const [q, setQ] = useState("");
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const all = useMemo(() => buildCommands(entries, modKey), [entries]);

  const groups = useMemo(() => {
    const scored = all
      .map((c) => ({ c, s: Math.max(score(q, c.label), score(q, c.keywords ?? "", false) * 0.5, score(q, c.hint ?? "", false) * 0.3) }))
      .filter((x) => x.s > 0);
    const out: { group: CommandGroup; items: Command[]; best: number }[] = [];
    for (const g of groupOrder) {
      const ranked = scored.filter((x) => x.c.group === g).sort((a, b) => b.s - a.s);
      let items = ranked.map((x) => x.c);
      if (!q) items = g === "Pages" ? items.filter((c) => !c.badge) : items.slice(0, g === "Actions" ? 3 : 4);
      if (items.length) out.push({ group: g, items: items.slice(0, 8), best: ranked[0]?.s ?? 0 });
    }
    return q ? out.sort((a, b) => b.best - a.best) : out;
  }, [all, q]);

  const flat = groups.flatMap((g) => g.items);

  useEffect(() => { setIndex(0); }, [q]);
  useEffect(() => { if (paletteOpen) { setQ(""); setIndex(0); } }, [paletteOpen]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.scrollIntoView({ block: "nearest" });
  }, [index]);

  const close = () => setPaletteOpen(false);

  const run = (c: Command) => {
    close();
    if (c.run.type === "navigate") { navigate(c.run.to); return; }
    const ui = useUI.getState();
    switch (c.run.action) {
      case "toggle-ai": ui.toggleAi(); break;
      case "toggle-sidebar": ui.toggleSidebar(); break;
      case "cycle-theme": {
        const next = themes[(themes.indexOf(ui.theme) + 1) % themes.length];
        ui.setTheme(next);
        toast(`Theme: ${next[0].toUpperCase() + next.slice(1)}`);
        break;
      }
      case "new-journal": { const id = createEntry(); navigate(`/journal/${id}`); break; }
      case "shortcuts": ui.setShortcutsOpen(true); break;
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setIndex((i) => (i + 1) % Math.max(flat.length, 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setIndex((i) => (i - 1 + flat.length) % Math.max(flat.length, 1)); }
    else if (e.key === "Enter") { e.preventDefault(); const c = flat[index]; if (c) run(c); }
  };

  let n = -1;
  return (
    <Dialog open={paletteOpen} onClose={close} title="Command palette" hideHeader width={620} placement="top">
      <div onKeyDown={onKey}>
        <div className="flex h-12 items-center gap-2.5 border-b border-line-subtle px-4">
          <Search size={16} strokeWidth={1.75} className="text-fg-muted" />
          <input
            data-autofocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search pages, projects, notes and actions…"
            aria-label="Search"
            role="combobox"
            aria-expanded
            aria-controls="palette-list"
            aria-activedescendant={flat[index] ? `cmd-${flat[index].id}` : undefined}
            className="h-full flex-1 bg-transparent text-[14px] text-fg outline-none focus-visible:shadow-none"
          />
          <Kbd>Esc</Kbd>
        </div>
        <div ref={listRef} id="palette-list" role="listbox" className="max-h-[min(420px,60vh)] overflow-y-auto p-1.5">
          {flat.length === 0 && <EmptyState icon={SearchX} title="No results" body={`Nothing matches “${q}”.`} className="py-8" />}
          {groups.map((g) => (
            <div key={g.group} className="mb-1">
              <div className="px-2.5 pb-1 pt-2 t-label">{g.group}</div>
              {g.items.map((c) => {
                n++;
                const i = n;
                const Icon = c.icon;
                const sel = i === index;
                return (
                  <div
                    key={c.id}
                    id={`cmd-${c.id}`}
                    role="option"
                    aria-selected={sel}
                    data-index={i}
                    onMouseMove={() => setIndex(i)}
                    onClick={() => run(c)}
                    className={cn("flex h-9 cursor-pointer items-center gap-3 rounded-sm px-2.5", sel ? "bg-selected" : "")}
                  >
                    <Icon size={15} strokeWidth={1.75} className={cn("shrink-0", sel ? "text-fg" : "text-fg-muted")} />
                    <span className={cn("shrink-0 text-[13px]", sel ? "text-fg" : "text-fg-secondary")}><Highlight text={c.label} query={q} /></span>
                    {c.hint && <span className="min-w-0 flex-1 truncate t-meta">{c.hint}</span>}
                    {!c.hint && <span className="flex-1" />}
                    {c.badge && <span className="rounded-xs border border-line px-1 text-[10.5px] text-fg-muted">{c.badge}</span>}
                    {c.shortcut && <span className="t-mono text-[11px] text-fg-muted">{c.shortcut}</span>}
                    {sel && <CornerDownLeft size={13} className="shrink-0 text-fg-muted" />}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4 border-t border-line-subtle px-4 py-2 t-meta">
          <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> move</span>
          <span className="flex items-center gap-1"><Kbd>↵</Kbd> open</span>
          <span className="ml-auto t-mono text-[11px]">{flat.length} results</span>
        </div>
      </div>
    </Dialog>
  );
}
