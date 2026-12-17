# Mô hình dữ liệu dự kiến

v0.1.0 chỉ có bảng `app_meta` và extension `vector`. Các bảng dưới đây là dự kiến, sẽ chốt trong từng version.

| Schema / bảng | Version | Nội dung chính |
| --- | --- | --- |
| `app_meta` | v0.1.0 | Thông tin cài đặt |
| `iam.users`, `iam.sessions`, `iam.access_keys`, `iam.roles` | v0.2.0 | Tài khoản, phiên, khoá (lưu băm), vai trò, phạm vi |
| `audit.events` | v0.2.0 | Ai làm gì, lúc nào, trên đối tượng nào |
| `guest_invite`, `audit_log` (đã có) | v0.2.0, v0.3.0, v0.3.1, v0.4.0 | Lời mời cộng tác viên (một project mỗi key, lưu băm, email GitHub không bắt buộc, tên người dùng gắn ở lần vào đầu tiên), nhật ký kèm tên và project |
| `project`, `project_task`, `project_comment`, `project_file` (đã có) | v0.3.0 | Dự án (tài liệu JSON, kể cả các trang tài liệu `pages` từ v0.3.1), task có người nhận, bình luận, metadata file (bytes trên đĩa) |
| `code_repo`, `code_branch`, `code_draft`, `code_contrib` (đã có) | v0.4.0 | Repo GitHub nối với project (URL, nhánh chính; bản clone nằm trên đĩa), nhánh của từng task và người mở, bản nháp chưa commit của từng file (nội dung NULL là xoá, kèm blob gốc để phát hiện xung đột), ai đã sửa gì để ghi `Co-authored-by` |
| `ws.notes`, `ws.entries`, `ws.cv`, `ws.cv_versions`, `ws.jobs`, `ws.articles`, `ws.studio_files` | v0.3.0 | Dữ liệu cá nhân chuyển từ localStorage |
| `repo.repositories`, `repo.snapshots`, `repo.files` | v0.4.0 | Repo, snapshot theo commit, file |
| `repo.symbols`, `repo.metrics` | v0.4.0 | Class, method, độ phức tạp |
| `repo.dependencies` | v0.5.0 | Cạnh phụ thuộc giữa file/class |
| `repo.chunks` (có cột `vector`) | v0.5.0 | Đoạn code + embedding |
| `kg.nodes`, `kg.edges` (có provenance) | v0.10.0 | Knowledge Graph |
| `kg.memory_items` | v0.11.0 | Project Memory |
| `data.commits`, `data.weekly_metrics` | v0.9.0 | Dữ liệu phân tích |

Quy ước: khoá chính `uuid`, thời gian `timestamptz`, mọi bảng nghiệp vụ có `project_id` để lọc theo quyền.
