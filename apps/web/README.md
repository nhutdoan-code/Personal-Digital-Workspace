# pdw-web

Giao diện của nền tảng (xem README ở thư mục gốc). Chạy cả hệ thống bằng `docker compose up` ở thư mục gốc; khi dev riêng web, `/api` được proxy sang `localhost:8080`.

Portfolio + Developer Portfolio + Digital Garden + không gian làm việc cá nhân của NHUTDOAN.

## Chạy

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # bản thật (BrowserRouter)
npm run build:preview  # 1 file HTML tự chứa, dùng cho bản xem trước
```

## Kiến trúc

Xem [DESIGN.md](DESIGN.md): audit v1, kiến trúc app shell, design tokens, thành phần, responsive và bảng trạng thái triển khai từng module.

Routes: trang công khai ở `/`, workspace ở `/w` (đăng nhập demo tại `/login`).

Phím tắt: `Ctrl K` tìm kiếm/lệnh · `Ctrl J` AI panel · `Ctrl Enter` chạy Sandbox.

## Lộ trình

| Phase | Nội dung |
|---|---|
| **P1 Nền tảng & Danh tính** (đang làm) | Design system, shell, 2 view, trang công khai, đăng nhập thật, GitHub, CV profile |
| P2 Kiến thức & Viết | Markdown/MDX cho Garden + Journal, Tiptap editor, tags, search, backlinks, publish |
| P3 Career & Tin tức | CV builder + xuất PDF, job tracker, News center (RSS VN + quốc tế), AI tóm tắt / so sánh nguồn |
| P4 Studio | Monaco code editor, Docs, Paint, Playground, File Lab (PDF⇄DOCX, OCR), định dạng `.pws` |
| P5 AI Agent & Sandbox | AI có ngữ cảnh + quyền (Read/Suggest/Edit/Execute/Publish), diff, preview, runtime chạy project |

Bước tiếp theo đề xuất: backend + auth thật (Supabase hoặc Node/Hono + Postgres), nội dung Garden/Journal bằng Markdown trong repo.

Nội dung hiện tại là dữ liệu mẫu, lưu trong localStorage của trình duyệt.
