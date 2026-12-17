# Lộ trình

Bản đầy đủ (phạm vi, sản phẩm, danh sách kiểm tra từng version) nằm trong doc "Lộ trình phát triển PDW → Intelligent Software Development Platform" của project.

| Version | Trọng tâm | Trạng thái |
| --- | --- | --- |
| v0.0.1 | Frontend Personal Digital Workspace (dữ liệu mẫu, localStorage) | Xong |
| v0.1.0 | Nền tảng: monorepo, điều hướng mới, backend + Docker Compose, tài liệu | Chờ NHUTDOAN kiểm tra |
| v0.1.1 | Dữ liệu thật của NHUTDOAN (hồ sơ, 5 dự án), song ngữ Việt–Anh | Chờ NHUTDOAN kiểm tra |
| v0.1.2 | Bổ sung thông tin thật, thêm dự án PhoneNest | Chờ NHUTDOAN kiểm tra |
| v0.1.3 | Thiết kế lại hồ sơ công khai (Bento, animation, timeline), Tin tức RSS thật + tóm tắt Việt/Anh | Chờ NHUTDOAN kiểm tra |
| v0.1.4 | Sửa ảnh chân dung, lọc dự án, bảng kỹ năng; Giới thiệu nghiêm túc; PhoneNest chạy thật | Xong |
| v0.1.5 | Trang mở khóa 3D, mật khẩu thật ở API, mã khôi phục | Xong |
| v0.1.6 | Unlock mượt hơn, nhiều code trên và dưới, gợi ý khi chưa đặt mật khẩu | Xong |
| v0.1.7 | Code phủ kín mọi hướng nhìn ở trang mở khóa (sàn code, vòm code) | Thay bằng v0.1.8 |
| v0.1.8 | Code ở nửa dưới tầm nhìn, cảnh từ trên trở lại như v0.1.6 | Xong |
| v0.1.9 | Sửa vòng code bị sàn che khi nhìn từ trên, hiện số phiên bản, không cache index.html | Xong |
| v0.1.10 | Ngẩng lên vẫn có code ở nửa dưới (sàn không còn đè lên dải code) | Xong |
| v0.1.11 | Cảnh báo đỏ khi nhập sai, 5 giây không thao tác thì về trang công khai | Xong |
| v0.1.12 | Thoát sau khi nhập sai: code bị hút vào một điểm, trang công khai mở ra từ điểm đó | Xong |
| v0.1.13 | Trang công khai phá cách: thẻ bay và trình chiếu, vòng xoay dự án 3D, quả cầu kỹ năng, xoắn DNA, lượt truy cập | Xong |
| v0.1.14 | Không gian 3D: hệ mặt trời ở tổng quan, giới thiệu thành chuyến bay, cảnh 3D theo chủ đề từng dự án, khối vai trò | Xong |
| v0.1.15 | Bỏ khung: dự án thành hình ảnh toàn màn hình có ghi chú, giới thiệu kiểu tạp chí, tổng quan ảnh lệch trái, trang đọc thay trình chiếu | Xong |
| v0.1.16 | Dự án thành câu chuyện 3D theo cuộn (tàu lao ra màn hình, bồ công anh thổi hạt...), tổng quan mở chủ đề tại chỗ với tia sáng nối nội dung | Xong |
| v0.1.17 | Cảnh dự án dựng lại bằng WebGL bán chân thực theo cấu tạo vật thật: tàu EMU, bồ công anh, sách bìa da, điện thoại trong tổ chim, mô hình thành phố, tủ rack máy chủ | Xong |
| v0.1.18 | Sửa theo góp ý: hết sọc nền thành phố, bỏ hạt trắng ở ray, PhoneNest thành bàn trưng bày cửa hàng, tải cảnh theo cuộn cho nhẹ, thêm bóng tiếp xúc, hạt bồ công anh bay như dù, màu theo chế độ sáng/tối | Xong |
| v0.1.19 | Tàu hoả diesel (đầu máy kiểu D19E + 4 toa khách, khổ 1 m, cột điện báo gỗ), ruy băng sách ở gáy và phông tiếng Việt, cuộn chuột có quán tính, hạt bồ công anh bay ngang, PDW thành cảnh bàn làm việc của lập trình viên | Xong |
| v0.1.20 | Trang công khai chỉ giữ giao diện tối; điện thoại và máy tính bảng ghim cảnh 3D toàn màn hình, tổng quan có hệ hành tinh | Xong |
| v0.2.0 | Access Gate: chủ + khách được mời bằng key có phạm vi project, hạn dùng, thu hồi; chặn theo vai trò ở API; nhật ký audit | Xong (khách chỉ xem được thay bằng cộng tác viên ở v0.3.0) |
| v0.3.0 | Dự án lên máy chủ (task, bình luận, file); cộng tác viên trên một project với lối vào riêng, quyền giới hạn, nhật ký đầy đủ; công cụ bảng, ảnh, PDF trong trình duyệt | Chờ NHUTDOAN kiểm tra |
| v0.3.1 | Bố cục lấp đầy màn hình rộng; kho tài liệu theo project (nhiều trang, sơ đồ Mermaid); thảo luận theo task; email (không bắt buộc) trong lời mời | Đã gửi, góp ý đưa vào v0.4.0 |
| v0.4.0 | Gộp v0.3.2 đến v0.3.4 thành một bản: key cũ không hỏi lại tên; nhập cả thư mục tài liệu; Studio code nối repo GitHub, bàn làm việc của từng cộng tác viên, mỗi task một nhánh, sửa code cùng lúc có con trỏ màu, commit/push một nút ghi `Co-authored-by`, chủ gộp nhánh, làm bằng VS Code rồi kéo về | Chờ NHUTDOAN kiểm tra |
| v0.4.1 | Mỗi cộng tác viên một AI riêng (bắt đầu với gói miễn phí), sửa code qua diff ngay trong editor, lịch sử chat riêng tư (chủ chỉ thấy số liệu) | |
| v0.4.2 | Repository Intelligence: parsing, tìm kiếm từ khoá, quét secret trên repo đã nối | |
| v0.4.x | Phần dữ liệu cá nhân còn lại lên máy chủ: Garden, Nhật ký, Career, Studio, Sandbox, liên kết | |
| v0.5.0 | Phụ thuộc, kiến trúc, semantic + hybrid search | |
| v0.6.0 | AI hiểu code có trích dẫn, điều tra lỗi, sinh tài liệu | |
| v0.7.0 | Tin tức: lưu chỉ mục vào database, lịch thu thập, chủ đề tuỳ chọn (bản đầu đã có ở v0.1.3); Nhật ký (devlog) | |
| v0.8.0 | Career (CV theo tin tuyển dụng, PDF/DOCX, nhắc hạn) | |
| v0.9.0 | Data Intelligence Level 1 + 2 | |
| v0.10.0 | Knowledge Graph, phân tích tác động | |
| v0.11.0 | Project Memory, cập nhật tăng dần | |
| v0.12.0 | Studio (Monaco), File Lab (PDF/DOCX/OCR), Sandbox container | |
| v0.13.0 | Củng cố bảo mật, đánh giá | |
| v0.14.0 | Triển khai VPS | |
| v1.0.0 | Bản bảo vệ | |
