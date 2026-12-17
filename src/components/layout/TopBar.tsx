import { useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Bell, ChevronRight, Keyboard, Menu as MenuIcon, Monitor, Moon, NotebookPen, PanelRightClose, PanelRightOpen,
  Plus, Search, Settings, Sprout, Sun, UserRound, FolderKanban, Info, TriangleAlert, CircleCheck,
} from "lucide-react";
import { Button, IconButton, Menu, Popover, Kbd, Tooltip } from "@/components/ui";
import { useUI, type ThemePreference } from "@/stores/ui";
import { useJournal } from "@/stores/journal";
import { useRouteContext } from "@/hooks/useRouteContext";
import { modKey } from "@/hooks/useHotkey";
import { notifications } from "@/data/mock";
import { profile } from "@/data/profile";
import { toast } from "@/stores/toast";
import { cn } from "@/utils/cn";

const themeOrder: ThemePreference[] = ["dark", "light", "system"];
const themeMeta: Record<ThemePreference, { icon: typeof Moon; label: string }> = {
  dark: { icon: Moon, label: "Dark" },
  light: { icon: Sun, label: "Light" },
  system: { icon: Monitor, label: "System" },
};

export function TopBar({ mode, onOpenNav }: { mode: "desktop" | "tablet" | "mobile"; onOpenNav: () => void }) {
  const ctx = useRouteContext();
  const navigate = useNavigate();
  const { theme, setTheme, aiOpen, toggleAi, setPaletteOpen, setShortcutsOpen } = useUI();
  const createEntry = useJournal((s) => s.create);

  const newRef = useRef<HTMLButtonElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const userRef = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState<null | "new" | "bell" | "user">(null);
  const [seen, setSeen] = useState(false);
  const close = () => setMenu(null);

  const ThemeIcon = themeMeta[theme].icon;
  const nextTheme = themeOrder[(themeOrder.indexOf(theme) + 1) % themeOrder.length];

  const crumbs = (ctx.item ? [ctx.page?.label, ctx.item.label] : [ctx.group, ctx.page?.label]).filter(Boolean) as string[];
  const pageIndex = ctx.item ? 0 : 1;

  return (
    <header className="flex h-[var(--header-h)] shrink-0 items-center gap-3 border-b border-line-subtle bg-workspace px-3 md:px-5">
      {mode === "mobile" && <IconButton icon={MenuIcon} label="Open navigation" onClick={onOpenNav} />}

      {/* Location */}
      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px] md:flex-[1_1_0]">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          const href = i === pageIndex && ctx.page ? ctx.page.path : undefined;
          return (
            <span key={i} className={cn("flex min-w-0 items-center gap-1.5", i === 0 && crumbs.length > 1 && "hidden sm:flex")}>
              {i > 0 && <ChevronRight size={13} className={cn("shrink-0 text-fg-disabled", i === 1 && "hidden sm:block")} />}
              {href && !last ? (
                <Link to={href} className="truncate text-fg-muted hover:text-fg">{c}</Link>
              ) : (
                <span className={cn("truncate", last ? "font-medium text-fg" : "text-fg-muted")}>{c}</span>
              )}
            </span>
          );
        })}
        {ctx.page?.status === "planned" && !ctx.item && (
          <span className="ml-1 hidden rounded-xs border border-line px-1.5 py-px text-[10.5px] text-fg-muted sm:inline">Planned</span>
        )}
      </nav>

      {/* Search */}
      <div className="flex shrink-0 justify-center md:w-[clamp(220px,28vw,380px)]">
        {mode === "mobile" ? null : (
          <button
            onClick={() => setPaletteOpen(true)}
            className="flex h-8 w-full max-w-[380px] items-center gap-2 rounded-sm border border-line-subtle bg-surface px-2.5 text-left text-[13px] text-fg-muted transition-colors hover:border-line hover:text-fg-secondary"
          >
            <Search size={14} strokeWidth={1.75} />
            <span className="flex-1 truncate">Search everything...</span>
            <span className="flex items-center gap-0.5"><Kbd>{modKey}</Kbd><Kbd>K</Kbd></span>
          </button>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-0.5 md:flex-[1_1_0] md:justify-end">
        {mode === "mobile" && <IconButton icon={Search} label="Search" shortcut={`${modKey} K`} onClick={() => setPaletteOpen(true)} />}
        {mode === "desktop" ? (
          <Button ref={newRef} variant="ghost" size="sm" icon={Plus} onClick={() => setMenu(menu === "new" ? null : "new")} aria-haspopup="menu" aria-expanded={menu === "new"} className="mr-1">
            New
          </Button>
        ) : (
          <IconButton ref={newRef} icon={Plus} label="New" onClick={() => setMenu(menu === "new" ? null : "new")} />
        )}
        <Popover open={menu === "new"} onClose={close} anchor={newRef} width={240} label="Create">
          <Menu
            onDone={close}
            items={[
              { id: "journal", label: "Journal entry", icon: NotebookPen, onSelect: () => { const id = createEntry(); navigate(`/journal/${id}`); toast("Draft created", "Saved in this browser as you type.", "success"); } },
              { id: "note", label: "Garden note", icon: Sprout, disabled: true, badge: "Planned" },
              { id: "project", label: "Project", icon: FolderKanban, disabled: true, badge: "Planned" },
            ]}
          />
        </Popover>

        <IconButton
          className="max-sm:hidden"
          icon={ThemeIcon}
          label={`Theme: ${themeMeta[theme].label} — switch to ${themeMeta[nextTheme].label}`}
          onClick={() => { setTheme(nextTheme); toast(`Theme: ${themeMeta[nextTheme].label}`); }}
        />

        <span className="relative">
          <IconButton ref={bellRef} icon={Bell} label="Notifications" active={menu === "bell"} onClick={() => { setMenu(menu === "bell" ? null : "bell"); setSeen(true); }} />
          {!seen && <span className="pointer-events-none absolute right-[7px] top-[7px] h-1.5 w-1.5 rounded-full bg-accent ring-2 ring-[var(--bg-workspace)]" />}
        </span>
        <Popover open={menu === "bell"} onClose={close} anchor={bellRef} width={340} label="Notifications">
          <div className="flex items-center justify-between border-b border-line-subtle px-3.5 py-2.5">
            <span className="text-[13px] font-medium text-fg">Notifications</span>
            <span className="t-mono text-[11px] text-fg-muted">system</span>
          </div>
          <ul className="max-h-[360px] overflow-y-auto py-1">
            {notifications.map((n) => {
              const I = n.tone === "warning" ? TriangleAlert : n.tone === "success" ? CircleCheck : Info;
              return (
                <li key={n.id} className="flex gap-3 px-3.5 py-2.5">
                  <I size={15} strokeWidth={1.75} className={cn("mt-0.5 shrink-0", n.tone === "warning" ? "text-warning" : n.tone === "success" ? "text-accent" : "text-info")} />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-fg">{n.title}</p>
                    <p className="t-meta mt-0.5 leading-[1.45]">{n.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-line-subtle px-3.5 py-2 t-meta">Notification history is planned for phase 2.</div>
        </Popover>

        {mode !== "mobile" && <span className="mx-1.5 h-5 w-px bg-line-subtle" aria-hidden />}

        <IconButton
          icon={aiOpen ? PanelRightClose : PanelRightOpen}
          label={aiOpen ? "Close assistant" : "Open assistant"}
          shortcut={`${modKey} I`}
          active={aiOpen}
          onClick={toggleAi}
        />

        <Tooltip label="Account">
          <button
            ref={userRef}
            onClick={() => setMenu(menu === "user" ? null : "user")}
            aria-label="Account menu"
            aria-haspopup="menu"
            aria-expanded={menu === "user"}
            className="ml-1 flex h-7 w-7 items-center justify-center rounded-full border border-line bg-selected text-[10.5px] font-semibold text-fg hover:border-line-strong"
          >
            {profile.initials}
          </button>
        </Tooltip>
        <Popover open={menu === "user"} onClose={close} anchor={userRef} width={240} label="Account">
          <div className="border-b border-line-subtle px-3.5 py-2.5">
            <p className="text-[13px] font-medium text-fg">{profile.handle}</p>
            <p className="t-meta">Owner · {profile.workspace}</p>
          </div>
          <Menu
            onDone={close}
            items={[
              { id: "profile", label: "My Profile", icon: UserRound, onSelect: () => navigate("/profile") },
              { id: "settings", label: "Settings", icon: Settings, onSelect: () => navigate("/settings") },
              { id: "keys", label: "Keyboard shortcuts", icon: Keyboard, hint: "?", onSelect: () => setShortcutsOpen(true) },
            ]}
          />
        </Popover>
      </div>
    </header>
  );
}

