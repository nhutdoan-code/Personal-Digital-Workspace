import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "@/stores/toast";

export function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      toast("Copy failed", "Clipboard access was blocked by the browser.", "warning");
    }
  };
  return (
    <div className="overflow-hidden rounded-md border border-line-subtle bg-inset">
      <div className="flex h-7 items-center justify-between border-b border-line-subtle px-2.5">
        <span className="t-mono text-[11px] text-fg-muted">{lang || "text"}</span>
        <button onClick={copy} aria-label="Copy code" className="inline-flex items-center gap-1 rounded-xs px-1 text-[11px] text-fg-muted hover:text-fg">
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="t-mono overflow-x-auto px-3 py-2.5 text-[12px] leading-[1.6] text-fg"><code>{code}</code></pre>
    </div>
  );
}
