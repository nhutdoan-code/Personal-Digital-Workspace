import { profile } from "@/data/profile";
import { formatToday, greeting } from "@/utils/format";

interface Fact { label: string; value: string }

/** Compact personal header: who, what this place is, and a few derived facts. */
export function OverviewHeader({ facts }: { facts: Fact[] }) {
  const today = formatToday();
  return (
    <header className="mb-8 grid gap-x-10 gap-y-5 @min-[56rem]:grid-cols-[minmax(0,1fr)_auto] @min-[56rem]:items-end">
      <div className="min-w-0">
        <p className="t-mono mb-2 text-[11.5px] text-fg-muted">
          <time dateTime={today.iso}>{today.weekday} · {today.date}</time>
        </p>
        <h1 className="t-page">Workspace overview</h1>
        <p className="mt-2 text-[14px] text-fg-secondary">
          {greeting()}, <span className="font-medium text-fg">{profile.handle}</span>. {profile.descriptor}
        </p>
        <p className="t-editorial mt-3 max-w-[52ch] italic">“{profile.statement}”</p>
      </div>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-2.5 border-t border-line-subtle pt-4 @min-[36rem]:grid-cols-4 @min-[56rem]:border-0 @min-[56rem]:border-l @min-[56rem]:pl-8 @min-[56rem]:pt-0 @min-[56rem]:grid-cols-2">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="text-[11.5px] text-fg-muted">{f.label}</dt>
            <dd className="t-mono t-num mt-0.5 truncate text-[13px] text-fg">{f.value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
