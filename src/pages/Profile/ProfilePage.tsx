import { Link } from "react-router-dom";
import { Page, PageHeader, SampleNote } from "@/components/layout/Page";
import { SectionHeader, Token } from "@/components/ui";
import { profile } from "@/data/profile";
import { focus, projects, technologies, techGroups } from "@/data/mock";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-line-subtle px-4 py-3 last:border-0 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
      <dt className="text-[12.5px] text-fg-muted">{label}</dt>
      <dd className="text-[13px] text-fg-secondary">{children}</dd>
    </div>
  );
}

const Missing = ({ children }: { children: string }) => <span className="italic text-fg-disabled">{children}</span>;

export default function ProfilePage() {
  return (
    <Page>
      <PageHeader title="My Profile" meta="partially implemented · edit src/data/profile.ts" description="The identity this workspace is built around. Fields stay empty until you fill them in; nothing here is inferred." />
      <div className="grid gap-9 @min-[64rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section>
          <SectionHeader title="Identity" />
          <dl className="rounded-md border border-line-subtle bg-surface">
            <Row label="Handle"><span className="font-medium tracking-[0.04em] text-fg">{profile.handle}</span></Row>
            <Row label="Descriptor">{profile.descriptor}</Row>
            <Row label="Statement"><span className="font-serif text-[15px] italic">{profile.statement}</span></Row>
            <Row label="Location">{profile.location ?? <Missing>Not set</Missing>}</Row>
            <Row label="Links">{profile.links.length ? profile.links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>) : <Missing>No links added</Missing>}</Row>
            <Row label="Education & experience"><Missing>Planned with CV Builder (phase 2)</Missing></Row>
          </dl>
        </section>
        <section>
          <SectionHeader title="Current focus" meta={<SampleNote />} />
          <ul className="rounded-md border border-line-subtle bg-surface">
            {focus.map((f) => (
              <li key={f.id} className="border-b border-line-subtle px-4 py-3 last:border-0">
                <Link to={f.path} className="text-[13px] font-medium text-fg hover:underline decoration-line-strong underline-offset-2">{f.topic}</Link>
                <p className="t-meta mt-0.5">{f.category} · {f.status}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="@min-[64rem]:col-span-2">
          <SectionHeader title="Technologies by area" meta={<SampleNote>sample · confirm before publishing</SampleNote>} />
          <dl className="rounded-md border border-line-subtle bg-surface">
            {techGroups.map((g) => {
              const items = technologies.filter((t) => t.group === g.id);
              return (
                <Row key={g.id} label={g.label}>
                  <span className="flex flex-wrap gap-1">
                    {items.map((t) => (
                      <Token key={t.id}>
                        {t.name}
                        <span className="ml-1.5 text-fg-muted">{t.projects.map((p) => projects.find((x) => x.id === p)?.name.split(" ")[0]).join(", ") || "notes"}</span>
                      </Token>
                    ))}
                  </span>
                </Row>
              );
            })}
          </dl>
        </section>
      </div>
    </Page>
  );
}
