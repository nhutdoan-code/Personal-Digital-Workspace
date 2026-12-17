import { Monitor, Moon, Sun } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { Button, SectionHeader } from "@/components/ui";
import { useUI, type ThemePreference } from "@/stores/ui";
import { toast } from "@/stores/toast";
import { cn } from "@/utils/cn";

const themes: { id: ThemePreference; label: string; icon: typeof Moon; note: string }[] = [
  { id: "dark", label: "Dark", icon: Moon, note: "Primary theme" },
  { id: "light", label: "Light", icon: Sun, note: "Secondary" },
  { id: "system", label: "System", icon: Monitor, note: "Follows the OS" },
];

function Row({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-4 border-b border-line-subtle px-4 py-3.5 last:border-0">
      <div className="min-w-[220px] flex-1">
        <p className="text-[13px] font-medium text-fg">{title}</p>
        <p className="t-meta mt-0.5">{description}</p>
      </div>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { theme, setTheme, sidebarCollapsed, setSidebarCollapsed, aiOpen, setAiOpen } = useUI();
  const reset = () => {
    ["pdw.ui", "pdw.ai", "pdw.journal"].forEach((k) => localStorage.removeItem(k));
    toast("Local data cleared", "Reloading with defaults…", "info");
    window.setTimeout(() => window.location.reload(), 600);
  };
  return (
    <Page>
      <PageHeader title="Settings" meta="partially implemented" description="Preferences are stored in this browser." />
      <div className="flex max-w-[760px] flex-col gap-9">
        <section>
          <SectionHeader title="Appearance" />
          <div className="rounded-md border border-line-subtle bg-surface">
            <Row title="Theme" description="Dark is the designed default. Light is a secondary theme.">
              <div role="radiogroup" aria-label="Theme" className="flex gap-1.5">
                {themes.map((t) => {
                  const I = t.icon;
                  return (
                    <button
                      key={t.id}
                      role="radio"
                      aria-checked={theme === t.id}
                      onClick={() => setTheme(t.id)}
                      className={cn("flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-[12.5px]", theme === t.id ? "border-accent-muted bg-accent-subtle text-fg" : "border-line text-fg-secondary hover:bg-hover")}
                    >
                      <I size={14} strokeWidth={1.75} /> {t.label}
                    </button>
                  );
                })}
              </div>
            </Row>
            <Row title="Sidebar" description="Collapse to a 64px icon rail on desktop.">
              <Toggle checked={!sidebarCollapsed} onChange={(v) => setSidebarCollapsed(!v)} label="Expanded sidebar" />
            </Row>
            <Row title="Assistant panel" description="Keep the assistant docked on the right on wide screens.">
              <Toggle checked={aiOpen} onChange={setAiOpen} label="Assistant panel open" />
            </Row>
          </div>
        </section>
        <section>
          <SectionHeader title="Data" />
          <div className="rounded-md border border-line-subtle bg-surface">
            <Row title="Clear local data" description="Removes journal entries, assistant history and preferences from this browser.">
              <Button size="sm" onClick={reset}>Clear and reload</Button>
            </Row>
          </div>
        </section>
        <section>
          <SectionHeader title="Not yet available" />
          <ul className="rounded-md border border-dashed border-line px-4 py-3 text-[12.5px] leading-[1.9] text-fg-muted">
            <li>Account and sign-in · phase 2</li>
            <li>AI provider and API key · Integrations, phase 2</li>
            <li>Backup and sync · phase 2</li>
            <li>Public profile visibility · public view phase</li>
          </ul>
        </section>
      </div>
    </Page>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-5 w-9 shrink-0 rounded-full border transition-colors duration-[var(--dur-base)]", checked ? "border-accent bg-accent" : "border-line-strong bg-inset")}
    >
      <span className={cn("absolute top-[2px] h-3.5 w-3.5 rounded-full transition-[left] duration-[var(--dur-base)]", checked ? "left-[18px] bg-[var(--fg-on-accent)]" : "left-[2px] bg-fg-muted")} />
    </button>
  );
}
