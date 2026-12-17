import { Link, useLocation } from 'react-router'
import { allNavItems, navLabel, navNote } from '@/components/shell/nav'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Badge, EmptyState, PageHeader } from '@/components/ui'
import { useT, type Loc, pick } from '@/i18n'

/** What each planned module will deliver, mirrored from the roadmap (docs/ROADMAP.md). */
const plans: Record<string, { intro: Loc; items: [string, Loc][] }> = {
  repo: {
    intro: { vi: 'Đọc và hiểu repository: import, phân tích cấu trúc, tìm kiếm và kiến trúc. Đây là trụ cột chính của nền tảng.', en: 'Read and understand repositories: import, structural analysis, search and architecture. This is the core pillar of the platform.' },
    items: [
      ['v0.4.0', { vi: 'Import ZIP / GitHub, kiểm tra file, quét secret, file explorer', en: 'Import ZIP / GitHub, file checks, secret scanning, file explorer' }],
      ['v0.4.0', { vi: 'Parsing tree-sitter (Java, TS/JS, Python), symbol, độ phức tạp, tìm kiếm từ khoá', en: 'tree-sitter parsing (Java, TS/JS, Python), symbols, complexity, keyword search' }],
      ['v0.5.0', { vi: 'Đồ thị phụ thuộc, nhận diện tầng kiến trúc, endpoint REST', en: 'Dependency graph, architecture layer detection, REST endpoints' }],
      ['v0.5.0', { vi: 'Semantic + hybrid search, đánh giá Recall@5 / MRR', en: 'Semantic + hybrid search, evaluated with Recall@5 / MRR' }],
    ],
  },
  data: {
    intro: { vi: 'Biến lịch sử phát triển thành số liệu: thống kê, xu hướng, bất thường và báo cáo có căn cứ.', en: 'Turn development history into numbers: statistics, trends, anomalies and evidence-based reports.' },
    items: [
      ['v0.9.0', { vi: 'Thu thập lịch sử Git, churn, hotspot theo module', en: 'Collect Git history, churn, hotspots per module' }],
      ['v0.9.0', { vi: 'Dashboard, xu hướng, phát hiện bất thường (z-score, IQR)', en: 'Dashboard, trends, anomaly detection (z-score, IQR)' }],
      ['v0.9.0', { vi: 'Báo cáo AI chỉ diễn giải số đã tính', en: 'AI reports only interpret numbers already computed' }],
      ['v0.9.0', { vi: 'Thống kê cá nhân: phễu ứng tuyển, chủ đề đọc, nhịp viết nhật ký', en: 'Personal stats: application funnel, reading topics, journaling rhythm' }],
    ],
  },
  security: {
    intro: { vi: 'Workspace riêng tư: chỉ người có khoá mới vào được, quyền kiểm tra ở backend.', en: 'Private workspace: only key holders can enter, permissions checked on the backend.' },
    items: [
      ['v0.2.0', { vi: 'Lời mời / access key, đăng nhập thật, phiên an toàn', en: 'Invites / access keys, real sign-in, secure sessions' }],
      ['v0.2.0', { vi: 'Vai trò Owner, Developer, Researcher, Viewer; key có phạm vi và hạn dùng', en: 'Owner, Developer, Researcher, Viewer roles; scoped, expiring keys' }],
      ['v0.2.0', { vi: 'Cô lập dữ liệu theo project, audit log', en: 'Per-project data isolation, audit log' }],
      ['v0.13.0', { vi: 'Rate limit, quyền tool AI, bộ test prompt injection', en: 'Rate limits, AI tool permissions, prompt-injection test suite' }],
    ],
  },
}

export default function Planned() {
  const loc = useLocation()
  const t = useT()
  const item = allNavItems.find((i) => i.to !== '/w' && loc.pathname.startsWith(i.to))
  const plan = item ? plans[item.key] : undefined
  usePageTitle(item ? navLabel(item) : 'Module')
  if (!item || !plan) return null
  const label = navLabel(item)
  return (
    <>
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label }]} title={label} impl={item.impl} implNote={navNote(item)}
        meta={item.since && <span>{t('Bắt đầu hoạt động ở', 'Starts working in')} <span className="font-mono">{item.since}</span></span>} />
      <div className="mx-auto w-full max-w-[1440px] grid items-start gap-4 p-4 sm:p-6 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-surface">
          <EmptyState icon={<item.icon size={28} />} title={t(`${label} chưa triển khai`, `${label} is not implemented yet`)} body={pick(plan.intro)} />
        </div>
        <section className="rounded-lg border border-line bg-surface">
          <h2 className="border-b border-line px-3 py-2 text-sm font-medium">{t('Kế hoạch theo lộ trình', 'Roadmap plan')}</h2>
          <ul className="divide-y divide-line">
            {plan.items.map(([v, d]) => (
              <li key={d.vi} className="flex items-start gap-3 px-3 py-2 text-sm"><Badge className="font-mono">{v}</Badge><span className="text-fg-2">{pick(d)}</span></li>
            ))}
          </ul>
        </section>
        <p className="text-xs text-fg-3 lg:col-span-2">{t('Xem toàn bộ trạng thái module ở', 'See every module status in')} <Link to="/w/settings" className="text-primary hover:underline">{t('Cài đặt', 'Settings')}</Link>.</p>
      </div>
    </>
  )
}
