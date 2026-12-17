import { Link } from "react-router-dom";
import { FolderKanban, PenLine, Sparkles } from "lucide-react";
import type { KnowledgeItem } from "@/types";
import { Button, Markdown } from "@/components/ui";
import { projectById } from "@/data/mock";
import { useUI } from "@/stores/ui";
import { formatDateLong } from "@/utils/format";
import { StageLabel } from "./StageGlyph";

export function NoteReader({ note }: { note: KnowledgeItem }) {
  const setAiOpen = useUI((s) => s.setAiOpen);
  return (
    <article className="overflow-hidden rounded-md border border-line-subtle bg-surface" aria-labelledby={`note-${note.id}`}>
      <header className="border-b border-line-subtle px-5 pb-4 pt-5">
        <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-fg-muted">
          <StageLabel stage={note.stage} />
          <span>{note.category}</span>
          <span className="t-mono text-[11px]">{note.technology}</span>
          <span className="t-mono ml-auto text-[11px]">updated {formatDateLong(note.updatedAt)}</span>
        </div>
        <h2 id={`note-${note.id}`} className="t-section">{note.title}</h2>
        <p className="mt-1.5 font-serif text-[16px] leading-[1.5] text-fg-secondary">{note.summary}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" icon={Sparkles} onClick={() => setAiOpen(true)}>Ask assistant</Button>
          <Button size="sm" variant="ghost" icon={PenLine} disabled title="Note editing is planned for phase 2">Edit · planned</Button>
        </div>
      </header>
      <div className="px-5 py-5">
        <Markdown source={note.body} />
      </div>
      {note.related.length > 0 && (
        <footer className="border-t border-line-subtle px-5 py-3.5">
          <p className="t-label mb-2">Used in</p>
          <ul className="flex flex-wrap gap-2">
            {note.related.map((id) => {
              const p = projectById(id);
              return p ? (
                <li key={id}>
                  <Link to={`/projects/${id}`} className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-line px-2 text-[12px] text-fg-secondary hover:bg-hover hover:text-fg">
                    <FolderKanban size={13} className="text-fg-muted" /> {p.name}
                  </Link>
                </li>
              ) : null;
            })}
          </ul>
        </footer>
      )}
    </article>
  );
}
