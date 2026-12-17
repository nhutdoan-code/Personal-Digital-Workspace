import { useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { NotebookPen, Plus, Trash2 } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { SplitView } from "@/components/layout/SplitView";
import { Button, Dialog, EmptyState, Markdown, Segmented } from "@/components/ui";
import { useJournal } from "@/stores/journal";
import { toast } from "@/stores/toast";
import type { JournalEntry } from "@/types";
import { formatDate, formatDateLong } from "@/utils/format";
import { cn } from "@/utils/cn";
import NotFoundPage from "../NotFound/NotFoundPage";

function EntryEditor({ entry }: { entry: JournalEntry }) {
  const update = useJournal((s) => s.update);
  const remove = useJournal((s) => s.remove);
  const navigate = useNavigate();
  const [mode, setMode] = useState<"write" | "read">(entry.body ? "read" : "write");
  const [confirm, setConfirm] = useState(false);
  const words = entry.body.trim() ? entry.body.trim().split(/\s+/).length : 0;

  return (
    <article className="overflow-hidden rounded-md border border-line-subtle bg-surface">
      <div className="flex items-center gap-2 border-b border-line-subtle px-4 py-2">
        <Segmented label="Mode" value={mode} onChange={setMode} options={[{ value: "write", label: "Write" }, { value: "read", label: "Read" }]} />
        <span className="t-mono ml-auto text-[11px] text-fg-muted">{words} words · saved locally</span>
        <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setConfirm(true)} aria-label="Delete entry">Delete</Button>
      </div>
      <div className="px-6 py-5">
        <p className="t-mono mb-2 text-[11.5px] text-fg-muted">{formatDateLong(entry.date)}</p>
        {mode === "write" ? (
          <>
            <input
              value={entry.title}
              onChange={(e) => update(entry.id, { title: e.target.value, draft: false })}
              placeholder="Title"
              aria-label="Entry title"
              className="w-full bg-transparent font-serif text-[24px] font-medium leading-[1.3] tracking-[-0.01em] text-fg outline-none placeholder:text-fg-disabled focus-visible:shadow-none"
            />
            <textarea
              value={entry.body}
              onChange={(e) => update(entry.id, { body: e.target.value, draft: false })}
              placeholder="Write in Markdown…"
              aria-label="Entry body"
              className="mt-3 min-h-[340px] w-full resize-y bg-transparent font-serif text-[16.5px] leading-[1.7] text-fg-secondary outline-none placeholder:text-fg-disabled focus-visible:shadow-none"
            />
          </>
        ) : (
          <>
            <h2 className="font-serif text-[24px] font-medium leading-[1.3] tracking-[-0.01em] text-fg">{entry.title || "Untitled entry"}</h2>
            <div className="mt-4 max-w-[64ch]">
              {entry.body ? <Markdown source={entry.body} className="prose font-serif text-[16.5px] leading-[1.7] [&_strong]:font-semibold" /> : <p className="t-meta">Nothing written yet.</p>}
            </div>
          </>
        )}
      </div>
      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Delete this entry?" description="It is removed from this browser. This cannot be undone." width={400}>
        <div className="flex justify-end gap-2 px-5 py-4">
          <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
          <Button
            variant="secondary"
            className="text-danger"
            onClick={() => { remove(entry.id); setConfirm(false); navigate("/journal"); toast("Entry deleted"); }}
          >
            Delete entry
          </Button>
        </div>
      </Dialog>
    </article>
  );
}

export default function JournalPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { entries, create } = useJournal();
  const sorted = useMemo(() => [...entries].sort((a, b) => b.date.localeCompare(a.date)), [entries]);
  const selected = id ? entries.find((e) => e.id === id) : undefined;
  if (id && !selected) return <NotFoundPage />;

  const newEntry = () => { const nid = create(); navigate(`/journal/${nid}`); };

  return (
    <Page>
      <PageHeader
        title="Journal"
        meta={`${entries.length} ${entries.length === 1 ? "entry" : "entries"} · stored in this browser`}
        description="Dated writing on decisions, progress and what was learned. Entries are saved locally as you type."
        actions={<Button variant="primary" icon={Plus} onClick={newEntry}>New entry</Button>}
      />
      <SplitView
        hasSelection={!!selected}
        backTo="/journal"
        backLabel="All entries"
        detailWidth={580}
        breakpoint={900}
        detail={selected ? <EntryEditor key={selected.id} entry={selected} /> : (
          <div className="rounded-md border border-dashed border-line">
            <EmptyState icon={NotebookPen} title="Select or start an entry" action={<Button icon={Plus} size="sm" onClick={newEntry}>New entry</Button>} />
          </div>
        )}
        list={
          sorted.length ? (
            <ul className="overflow-hidden rounded-md border border-line-subtle bg-surface">
              {sorted.map((e) => (
                <li key={e.id} className="border-b border-line-subtle last:border-0">
                  <Link
                    to={`/journal/${e.id}`}
                    aria-current={selected?.id === e.id ? "true" : undefined}
                    className={cn("flex gap-4 px-4 py-3 hover:bg-hover focus-visible:rounded-none focus-visible:shadow-[inset_0_0_0_1.5px_var(--accent)]", selected?.id === e.id && "bg-selected hover:bg-selected")}
                  >
                    <span className="t-mono w-12 shrink-0 pt-[3px] text-[11px] text-fg-muted">{formatDate(e.date)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-serif text-[16px] font-medium text-fg">{e.title || "Untitled entry"}</span>
                        {e.draft && <span className="rounded-xs border border-line px-1 text-[10.5px] text-fg-muted">Draft</span>}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-[1.5] text-fg-muted">{e.body.replace(/[*#`]/g, "") || "Empty"}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-md border border-dashed border-line">
              <EmptyState icon={NotebookPen} title="No entries yet" body="Write the first one." action={<Button icon={Plus} size="sm" onClick={newEntry}>New entry</Button>} />
            </div>
          )
        }
      />
    </Page>
  );
}
