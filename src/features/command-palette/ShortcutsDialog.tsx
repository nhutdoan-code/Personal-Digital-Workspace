import { Dialog, Kbd } from "@/components/ui";
import { useUI } from "@/stores/ui";
import { modKey } from "@/hooks/useHotkey";

const rows: [string, string[]][] = [
  ["Open command palette", [modKey, "K"]],
  ["Toggle assistant panel", [modKey, "I"]],
  ["Toggle sidebar", [modKey, "B"]],
  ["Show keyboard shortcuts", ["?"]],
  ["Close dialog or panel", ["Esc"]],
  ["Move through lists", ["↑", "↓"]],
  ["Send message to assistant", ["Enter"]],
];

export function ShortcutsDialog() {
  const { shortcutsOpen, setShortcutsOpen } = useUI();
  return (
    <Dialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} title="Keyboard shortcuts" description="Ctrl on Windows and Linux, ⌘ on macOS." width={440}>
      <ul className="px-5 py-3">
        {rows.map(([label, keys]) => (
          <li key={label} className="flex h-9 items-center justify-between border-b border-line-subtle last:border-0">
            <span className="text-[13px] text-fg-secondary">{label}</span>
            <span className="flex gap-1">{keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</span>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
