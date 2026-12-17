import { NavLink, useLocation } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen, Settings, X } from "lucide-react";
import { navGroups, findNavItem, type NavItem } from "./nav";
import { Wordmark, Monogram } from "./Wordmark";
import { IconButton, Tooltip } from "@/components/ui";
import { cn } from "@/utils/cn";
import { modKey } from "@/hooks/useHotkey";
import { profile } from "@/data/profile";
import { useUI } from "@/stores/ui";

interface SidebarProps {
  collapsed: boolean;
  /** Drawer variant for tablet/mobile overlays. */
  variant?: "docked" | "drawer";
  onNavigate?: () => void;
  onToggle: () => void;
}

export function Sidebar({ collapsed, variant = "docked", onNavigate, onToggle }: SidebarProps) {
  const { pathname } = useLocation();
  const active = findNavItem(pathname);
  const setAiOpen = useUI((s) => s.setAiOpen);

  return (
    <nav
      aria-label="Primary"
      className={cn(
        "flex h-full flex-col border-r border-line-subtle bg-app",
        variant === "drawer" && "shadow-modal",
      )}
      style={{ width: collapsed ? "var(--sidebar-w-collapsed)" : "var(--sidebar-w)" }}
    >
      {/* Header — aligns with the 56px top bar */}
      <div className={cn("flex h-[var(--header-h)] shrink-0 items-center", collapsed ? "justify-center px-0" : "justify-between pl-4 pr-2")}>
        {collapsed ? (
          <Tooltip label="Expand sidebar" shortcut={`${modKey} B`} side="right">
            <button onClick={onToggle} aria-label="Expand sidebar" className="group relative rounded-[5px]">
              <span className="group-hover:opacity-0 transition-opacity"><Monogram /></span>
              <span className="absolute inset-0 flex items-center justify-center rounded-[5px] border border-line-strong bg-hover text-fg opacity-0 transition-opacity group-hover:opacity-100">
                <PanelLeftOpen size={14} strokeWidth={1.75} />
              </span>
            </button>
          </Tooltip>
        ) : (
          <>
            <NavLink to="/" onClick={onNavigate} className="min-w-0 rounded-sm" aria-label={`${profile.handle} — Home`}>
              <Wordmark />
            </NavLink>
            {variant === "drawer" ? (
              <IconButton icon={X} label="Close navigation" size="sm" onClick={onToggle} />
            ) : (
              <IconButton icon={PanelLeftClose} label="Collapse sidebar" shortcut={`${modKey} B`} size="sm" onClick={onToggle} />
            )}
          </>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2 pb-4 pt-1">
        {navGroups.map((g, gi) => (
          <div key={g.id} className={cn(gi > 0 && "mt-5")}>
            {collapsed ? (
              gi > 0 && <div className="mx-3 mb-3 h-px bg-line-subtle" aria-hidden />
            ) : (
              <div className="mb-1 flex h-6 items-center px-2.5 text-[11px] font-medium tracking-[0.02em] text-fg-muted">{g.label}</div>
            )}
            <ul className="flex flex-col gap-px">
              {g.items.map((item) => (
                <li key={item.id}>
                  <SidebarLink item={item} active={active?.id === item.id} collapsed={collapsed} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Footer — status and owner */}
      <div className="shrink-0 border-t border-line-subtle p-2">
        {!collapsed && (
          <div className="mb-1 flex flex-col gap-1 px-2.5 py-2">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="flex items-center gap-2 text-fg-muted"><span className="h-1.5 w-1.5 rounded-full bg-accent" />Workspace</span>
              <span className="t-mono text-[10.5px] text-fg-muted">local</span>
            </div>
            <button onClick={() => setAiOpen(true)} className="flex items-center justify-between rounded-xs text-left text-[11.5px] hover:text-fg-secondary">
              <span className="flex items-center gap-2 text-fg-muted"><span className="h-1.5 w-1.5 rounded-full bg-warning" />Assistant</span>
              <span className="t-mono text-[10.5px] text-fg-muted">demo</span>
            </button>
          </div>
        )}
        <div className={cn("flex items-center gap-2", collapsed ? "flex-col" : "px-1.5")}>
          <Tooltip label={`${profile.handle} · Owner`} side="right" disabled={!collapsed}>
            <NavLink to="/profile" onClick={onNavigate} className={cn("flex min-w-0 flex-1 items-center gap-2.5 rounded-sm py-1.5", collapsed ? "justify-center px-0" : "px-1 hover:bg-hover")}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-selected text-[11px] font-semibold text-fg">{profile.initials}</span>
              {!collapsed && (
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[12.5px] font-medium text-fg">{profile.handle}</span>
                  <span className="block text-[11px] text-fg-muted">Owner</span>
                </span>
              )}
            </NavLink>
          </Tooltip>
          <NavLinkIcon collapsed={collapsed} onNavigate={onNavigate} />
        </div>
      </div>
    </nav>
  );
}

function NavLinkIcon({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  return (
    <Tooltip label="Settings" side={collapsed ? "right" : "top"}>
      <NavLink to="/settings" onClick={onNavigate} aria-label="Settings" className="flex h-8 w-8 items-center justify-center rounded-sm text-fg-muted hover:bg-hover hover:text-fg">
        <Settings size={16} strokeWidth={1.75} />
      </NavLink>
    </Tooltip>
  );
}

function SidebarLink({ item, active, collapsed, onNavigate }: { item: NavItem; active: boolean; collapsed: boolean; onNavigate?: () => void }) {
  const Icon = item.icon;
  const planned = item.status === "planned";
  const link = (
    <NavLink
      to={item.path}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-8 items-center gap-2.5 rounded-sm text-[13px] transition-colors duration-[var(--dur-fast)]",
        collapsed ? "mx-auto w-10 justify-center" : "px-2.5",
        active ? "bg-selected font-medium text-fg" : planned ? "text-fg-muted hover:bg-hover hover:text-fg-secondary" : "text-fg-secondary hover:bg-hover hover:text-fg",
      )}
    >
      {active && <span aria-hidden className="absolute -left-2 top-2 bottom-2 w-[2px] rounded-r bg-accent" />}
      <Icon size={16} strokeWidth={active ? 1.9 : 1.7} className={cn("shrink-0", active ? "text-accent-fg" : planned ? "text-fg-disabled group-hover:text-fg-muted" : "text-fg-muted group-hover:text-fg-secondary")} />
      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
      {!collapsed && planned && (
        <span className="t-mono text-[10px] text-fg-disabled" title={`Planned for phase ${item.phase}`}>P{item.phase}</span>
      )}
      {!collapsed && item.status === "partial" && <span className="h-1 w-1 rounded-full bg-fg-disabled" title="Partially implemented" />}
    </NavLink>
  );
  if (!collapsed) return link;
  return (
    <Tooltip label={item.label} shortcut={planned ? `Planned · P${item.phase}` : undefined} side="right">
      {link}
    </Tooltip>
  );
}
