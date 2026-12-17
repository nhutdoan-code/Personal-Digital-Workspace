# Use case chính

Tài liệu này đã liệt kê các use case mà nền tảng phải đáp ứng khi hoàn thành v1.0.0. Mỗi use case ghi version dự kiến hoạt động.

## Tác nhân

| Tác nhân | Mô tả |
| --- | --- |
| Owner | Chủ nền tảng (NHUTDOAN). Toàn quyền, cấp và thu hồi khoá, thấy nhóm Cá nhân. |
| Developer | Được cấp quyền vào project, dùng công cụ phân tích và AI. |
| Researcher | Xem phân tích, tri thức, báo cáo; không sửa project. |
| Viewer | Chỉ xem nội dung được cấp. |
| Khách | Người ngoài. Chỉ xem portfolio công khai và trang nhập khoá. |

## Nhóm A: Truy cập và bảo mật

| ID | Use case | Tác nhân | Version |
| --- | --- | --- | --- |
| UC-A1 | Nhập lời mời / access key để kích hoạt tài khoản | Khách | v0.2.0 |
| UC-A2 | Đăng nhập, đăng xuất, hết hạn phiên | Mọi tài khoản | v0.2.0 |
| UC-A3 | Tạo, giới hạn phạm vi, thu hồi access key | Owner | v0.2.0 |
| UC-A4 | Xem audit log | Owner | v0.2.0 |
| UC-A5 | Cấu hình quyền tool AI theo vai trò | Owner | v0.13.0 |

## Nhóm B: Repository Intelligence và AI

| ID | Use case | Tác nhân | Version |
| --- | --- | --- | --- |
| UC-B1 | Import repository từ ZIP hoặc GitHub | Developer | v0.4.0 |
| UC-B2 | Duyệt cây thư mục, xem code, danh sách symbol | Developer, Researcher | v0.4.0 |
| UC-B3 | Tìm kiếm từ khoá và ngữ nghĩa trong repo | Developer, Researcher | v0.4.0, v0.5.0 |
| UC-B4 | Xem đồ thị phụ thuộc và kiến trúc | Developer, Researcher | v0.5.0 |
| UC-B5 | Hỏi AI về repo, nhận câu trả lời có trích dẫn file:dòng | Developer | v0.6.0 |
| UC-B6 | Dán stack trace để tìm vị trí lỗi nghi ngờ | Developer | v0.6.0 |
| UC-B7 | Sinh tài liệu kỹ thuật cho repo | Developer | v0.6.0 |

## Nhóm C: Tri thức

| ID | Use case | Tác nhân | Version |
| --- | --- | --- | --- |
| UC-C1 | Ghi chú Markdown, wikilink, backlinks (Garden) | Owner | v0.0.1 (đã có) |
| UC-C2 | Xem Knowledge Graph của repo, mở nguồn của từng quan hệ | Developer, Researcher | v0.10.0 |
| UC-C3 | Hỏi "sửa X thì ảnh hưởng gì" | Developer | v0.10.0 |
| UC-C4 | Quản lý Project Memory (quyết định, ràng buộc, lỗi đã biết) | Developer | v0.11.0 |

## Nhóm D: Data Intelligence

| ID | Use case | Tác nhân | Version |
| --- | --- | --- | --- |
| UC-D1 | Xem dashboard hoạt động phát triển theo thời gian, module | Researcher | v0.9.0 |
| UC-D2 | Nhận cảnh báo bất thường và báo cáo AI dựa trên số liệu | Researcher | v0.9.0 |

## Nhóm E: Cá nhân (giữ và phát triển tiếp)

| ID | Use case | Tác nhân | Version |
| --- | --- | --- | --- |
| UC-E1 | Viết nhật ký, devlog tự nháp từ hoạt động | Owner | v0.0.1, v0.7.0 |
| UC-E2 | Đọc tin RSS thật, AI tóm tắt và so sánh nguồn | Owner | v0.7.0 |
| UC-E3 | Soạn CV theo tin tuyển dụng, xuất PDF/DOCX, theo dõi ứng tuyển | Owner | v0.0.1, v0.8.0 |
| UC-E4 | Studio, File Lab, Sandbox | Owner | v0.0.1, v0.12.0 |
| UC-E5 | Xem portfolio công khai | Khách | v0.0.1, v0.3.0 |
