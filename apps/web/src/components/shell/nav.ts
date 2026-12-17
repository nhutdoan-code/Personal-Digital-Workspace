import { Activity, BookMarked, Bot, Box, Briefcase, ChartNoAxesCombined, FileStack, FolderGit2, GitBranch, Home, Library, Newspaper, NotebookPen, PenTool, Plug, Settings, ShieldCheck, UserRound, Network } from 'lucide-react'
import type { Impl } from '@/components/ui'
import { getLang } from '@/i18n'

/** `since` = roadmap version in which a planned module starts working. */
export type NavItem = { key: string; label: string; en: string; noteEn: string; to: string; icon: typeof Home; impl: Impl; note: string; shortcut?: string; since?: string }
export type NavGroup = { key: string; label: string; en: string; items: NavItem[] }

/** Label / note in the current UI language. */
export const navLabel = (i: { label: string; en: string }) => (getLang() === 'en' ? i.en : i.label)
export const navNote = (i: NavItem) => (getLang() === 'en' ? i.noteEn : i.note)

/**
 * Single registry for workspace navigation. Drives the sidebar, command palette, mobile nav
 * and the implementation-status table in Settings, so status labels are never out of sync.
 */
export const wsNav: NavGroup[] = [
  { key: 'overview', label: 'Tổng quan', en: 'Overview', items: [
    { key: 'home', label: 'Home', en: 'Home', noteEn: 'Computed from real workspace data (projects, notes, journal, activity).', to: '/w', icon: Home, impl: 'done', note: 'Tính từ dữ liệu workspace thật (dự án, ghi chú, nhật ký, hoạt động).', shortcut: 'G H' },
    { key: 'activity', label: 'Hoạt động', en: 'Activity', noteEn: 'Change log recorded automatically as you create and edit content.', to: '/w/activity', icon: Activity, impl: 'done', note: 'Nhật ký thay đổi ghi tự động khi bạn tạo/sửa nội dung.' },
  ] },
  { key: 'engineering', label: 'Engineering', en: 'Engineering', items: [
    { key: 'projects', label: 'Dự án', en: 'Projects', noteEn: 'List / grid / kanban / timeline, tasks, docs, case study, visibility. On the server since v0.3.0 with discussion, files and collaborators; linked to repositories in v0.4.0.', to: '/w/projects', icon: FolderGit2, impl: 'done', note: 'Danh sách/lưới/kanban/timeline, tasks, docs, case study, quyền hiển thị. Trên máy chủ từ v0.3.0 kèm thảo luận, file, cộng tác viên; gắn repository ở v0.4.0.', shortcut: 'G P' },
    { key: 'repo', label: 'Repository Intelligence', en: 'Repository Intelligence', noteEn: 'Repository import, parsing, file explorer, search, dependencies, architecture. Starts in v0.4.0.', to: '/w/repo', icon: GitBranch, impl: 'planned', since: 'v0.4.0', note: 'Import repository, parsing, file explorer, tìm kiếm, phụ thuộc, kiến trúc. Bắt đầu ở v0.4.0.' },
    { key: 'ai', label: 'AI Lab', en: 'AI Lab', noteEn: 'Panel UI and context settings. Real model with source citations in v0.6.0.', to: '/w/ai', icon: Bot, impl: 'prototype', since: 'v0.6.0', note: 'Giao diện panel và cấu hình ngữ cảnh. Kết nối model thật, có trích dẫn nguồn ở v0.6.0.', shortcut: 'Ctrl J' },
    { key: 'data', label: 'Data Intelligence', en: 'Data Intelligence', noteEn: 'Development analytics, trends, anomalies, reports. Starts in v0.9.0.', to: '/w/data', icon: ChartNoAxesCombined, impl: 'planned', since: 'v0.9.0', note: 'Phân tích hoạt động phát triển, xu hướng, bất thường, báo cáo. Bắt đầu ở v0.9.0.' },
  ] },
  { key: 'knowledge', label: 'Kiến thức', en: 'Knowledge', items: [
    { key: 'garden', label: 'Garden', en: 'Garden', noteEn: 'Markdown, folders, tags, [[wikilinks]], backlinks, table of contents, pins, full-text search.', to: '/w/garden', icon: NotebookPen, impl: 'done', note: 'Markdown, thư mục, tags, [[wikilink]], backlinks, mục lục, ghim, tìm kiếm toàn văn.', shortcut: 'G G' },
    { key: 'graph', label: 'Knowledge graph', en: 'Knowledge graph', noteEn: 'Graph built from real wikilinks and project links. Extended to code entities in v0.10.0.', to: '/w/garden/graph', icon: Network, impl: 'done', note: 'Đồ thị từ wikilink và liên kết dự án thật. Mở rộng sang thực thể code ở v0.10.0.' },
    { key: 'library', label: 'Thư viện', en: 'Library', noteEn: 'Needs file storage (backend). Not built yet.', to: '/w/library', icon: Library, impl: 'planned', note: 'Cần lưu trữ file (backend). Chưa triển khai.' },
  ] },
  { key: 'personal', label: 'Cá nhân', en: 'Personal', items: [
    { key: 'career', label: 'Career & CV', en: 'Career & CV', noteEn: 'CV editor + preview, versions, job tracker. More in v0.8.0 (CV per job post, DOCX, reminders).', to: '/w/career', icon: Briefcase, impl: 'partial', note: 'CV editor + preview, nhiều phiên bản, job tracker. Phát triển tiếp ở v0.8.0 (CV theo tin tuyển dụng, DOCX, nhắc hạn).' },
    { key: 'profile', label: 'Hồ sơ', en: 'Profile', noteEn: 'Quick view of the public profile; edit through the CV editor.', to: '/w/profile', icon: UserRound, impl: 'partial', note: 'Xem nhanh thông tin hiển thị công khai; chỉnh sửa qua CV editor.' },
    { key: 'journal', label: 'Nhật ký', en: 'Journal', noteEn: 'Write, draft / public, timeline, calendar, focus mode. Auto-drafted devlog in v0.7.0.', to: '/w/journal', icon: BookMarked, impl: 'done', note: 'Viết, nháp/công khai, timeline, lịch, chế độ tập trung. Devlog tự nháp ở v0.7.0.' },
    { key: 'news', label: 'Tin tức', en: 'News', noteEn: 'Real RSS from official VN and international outlets, in-app reader, VI/EN summaries (Gemini or extractive).', to: '/w/news', icon: Newspaper, impl: 'partial', note: 'RSS thật từ báo chính thống VN và quốc tế, đọc trong app, tóm tắt Việt/Anh (Gemini hoặc trích xuất).' },
  ] },
  { key: 'tools', label: 'Công cụ', en: 'Tools', items: [
    { key: 'studio', label: 'Studio', en: 'Studio', noteEn: 'Tabs, Markdown + preview, code, scratchpad, whiteboard, autosave. Monaco in v0.12.0.', to: '/w/studio', icon: PenTool, impl: 'partial', note: 'Tabs, Markdown + preview, code, scratchpad, whiteboard, autosave. Monaco ở v0.12.0.' },
    { key: 'filelab', label: 'File Lab', en: 'File Lab', noteEn: 'Images (convert, resize, compress), TXT/MD/HTML. PDF/DOCX/OCR in v0.12.0.', to: '/w/filelab', icon: FileStack, impl: 'partial', note: 'Ảnh (đổi định dạng, resize, nén), TXT/MD/HTML. PDF/DOCX/OCR ở v0.12.0.' },
    { key: 'sandbox', label: 'Sandbox', en: 'Sandbox', noteEn: 'HTML/CSS/JS in a sandboxed iframe with console. Python/Node in an isolated container in v0.12.0.', to: '/w/sandbox', icon: Box, impl: 'partial', note: 'HTML/CSS/JS chạy trong iframe sandbox, có console. Chạy Python/Node trong container cô lập ở v0.12.0.' },
  ] },
  { key: 'system', label: 'Hệ thống', en: 'System', items: [
    { key: 'security', label: 'Truy cập', en: 'Access', noteEn: 'Collaborator invites (one project per key, expiry, revoke) and the log of everything collaborators do, with filters and CSV export.', to: '/w/security', icon: ShieldCheck, impl: 'done', since: 'v0.2.0', note: 'Mời cộng tác viên (mỗi key một project, hạn, thu hồi) và nhật ký mọi thao tác của họ, có lọc và xuất CSV.' },
    { key: 'integrations', label: 'Kết nối', en: 'Integrations', noteEn: 'GitHub OAuth needs the backend. Manual links only for now.', to: '/w/integrations', icon: Plug, impl: 'planned', note: 'GitHub OAuth cần backend. Hiện chỉ quản lý liên kết thủ công.' },
    { key: 'settings', label: 'Cài đặt', en: 'Settings', noteEn: 'Appearance, language, data, backend service status, module status table.', to: '/w/settings', icon: Settings, impl: 'done', note: 'Giao diện, dữ liệu, tình trạng dịch vụ backend, bảng trạng thái triển khai.' },
  ] },
]

export const allNavItems = wsNav.flatMap((g) => g.items)
export const navByKey = (k: string) => allNavItems.find((i) => i.key === k)!

/** Public tabs follow the sections of a standard job-application CV: summary, about, projects, skills, education & experience. */
export const publicNav = [
  { to: '/', label: 'Tổng quan', en: 'Overview' },
  { to: '/about', label: 'Giới thiệu', en: 'About' },
  { to: '/projects', label: 'Dự án', en: 'Projects' },
  { to: '/skills', label: 'Kỹ năng', en: 'Skills' },
  { to: '/journey', label: 'Học vấn & Kinh nghiệm', en: 'Education & Experience' },
]
