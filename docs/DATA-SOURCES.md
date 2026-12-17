# Nguồn dữ liệu thật (cập nhật v0.1.3)

Từ v0.1.1, mọi nội dung về NHUTDOAN trong `apps/web/src/data/seed.ts` lấy từ tin nhắn của NHUTDOAN hoặc từ file NHUTDOAN gửi. Không có số liệu, kinh nghiệm, ghi chú, bài viết, tin tuyển dụng hay bài báo nào được bịa thêm. Ô nào chưa có nguồn thì để trống và giao diện ẩn đi.

Ghi chú, nhật ký, tin tuyển dụng, bài báo, file Studio và hoạt động hiện **trống**. Chúng sẽ có khi NHUTDOAN tự nhập trong workspace.

## Hồ sơ

| Trường | Giá trị | Nguồn |
| --- | --- | --- |
| Họ tên | Nguyễn Nhựt Đoàn | Tin nhắn của NHUTDOAN |
| Tên hiển thị | NHUTDOAN | Tin nhắn của NHUTDOAN |
| Học vấn | Sinh viên năm 4, Kỹ thuật phần mềm, Trường Đại học Công nghiệp TP. Hồ Chí Minh | Tin nhắn của NHUTDOAN |
| GitHub | https://github.com/nhutdoan-code | Tin nhắn của NHUTDOAN |
| Email | nhutdoan2005@gmail.com | Tin nhắn của NHUTDOAN |
| Điện thoại | 0389122734 | Tin nhắn của NHUTDOAN; NHUTDOAN đồng ý để công khai |
| Hệ đào tạo | Kỹ sư (không phải cử nhân), nhập học 2023, dự kiến tốt nghiệp 2028 | Câu trả lời của NHUTDOAN (v0.1.2) |
| Ngoại ngữ | Chứng chỉ B1 theo Khung năng lực ngoại ngữ 6 bậc dùng cho Việt Nam | Câu trả lời của NHUTDOAN. Không ghi tên ngoại ngữ vì NHUTDOAN không nêu |
| Địa điểm công khai | TP. Hồ Chí Minh | Rút gọn từ địa chỉ tạm trú NHUTDOAN gửi. Địa chỉ đường/phường tạm trú và thường trú **không** đưa lên trang công khai hay CV |
| Định hướng nghề nghiệp | **trống** | NHUTDOAN yêu cầu để trống |
| Kinh nghiệm làm việc | **trống** | Chưa có nguồn |

## Dự án

### Personal Digital Workspace (khoá luận)
- Nguồn: đề cương khoá luận NHUTDOAN gửi trong project, mã nguồn repo này.
- Ngày bắt đầu `2026-11-27`: mốc bản v0.0.1 trong project. Sửa nếu khoá luận bắt đầu ngày khác.
- Repo công khai: **trống**.

### Zenith Books
- Nguồn: file `ZENITH (2).zip` (README.md, DEPLOY.md, package.json, server/package.json, .git/config).
- Repo: https://github.com/nhutdoan-code/ZENITH. Version `zenith-books` 2.8.0, server 2.7.2.
- Stack và tính năng: theo README/package.json (React 19 + Vite, Node.js + pg, PostgreSQL, Docker Compose + Caddy, VNPay, Azure TTS, Vitest, GitHub Actions amd64 + arm64).
- Sơ đồ kiến trúc: vẽ lại đúng sơ đồ trong DEPLOY.md.
- Cập nhật `2026-11-23`: ngày file mới nhất trong zip.
- Câu trả lời của NHUTDOAN (v0.1.2): làm một mình; bắt đầu tháng 4/2026; đang chạy thật tại https://zenithbooks.io.vn (đã gắn link demo); phần chính đã xong, chỉ còn chỉnh sửa nhỏ, nên trạng thái là Hoàn thành.

### Commerce Platform (frontend mobile)
- Nguồn: `commerce-platform-frontend-mobile.zip` (package.json, src/), `commerce-platform-backend.zip`, `commerce-platform-docs.zip`; vai trò "phụ trách phần FE" theo tin nhắn của NHUTDOAN.
- Repo FE: https://github.com/e-commercial-marketplace/commerce-platform-frontend-mobile.
- Stack FE: Expo, React Native, TypeScript, React Navigation, TanStack Query, Axios, i18next, SecureStore, Jest + React Native Testing Library.
- Backend (của nhóm, không ghi là phần của NHUTDOAN): Spring Boot, Java 21, PostgreSQL 16 + pgvector, Redis cache tuỳ chọn, Spring AI, VNPAY sandbox, WebSocket chat.
- Cập nhật `2026-11-05`: ngày file mới nhất trong zip FE.
- Câu trả lời của NHUTDOAN (v0.1.2): nhóm 2 người; bắt đầu tháng 10/2026; đã hoàn thành.

### Lucent
- Nguồn: README Lucent NHUTDOAN dán trong tin nhắn (Unity 2022.3 LTS, FPP, Android ngang + PC, phase 3D 24/24 test, phase 4A 36/36 EditMode test chờ nghiệm thu 2026-11-17, shader FoliagePBR/SurfacePBR/Horizon, SolveGroundSafePitch).
- Câu trả lời của NHUTDOAN (v0.1.2): làm một mình; bắt đầu tháng 11/2026; đang làm; chưa có repo công khai.

### PhoneNest (đồ án môn Lập trình WWW, Nhóm 10)
- Nguồn: `phonenest (23).zip` (README.md, FE/package.json, BE/phonenest/pom.xml, .git), `Nhom10_LapTrinhWWW_Final_v10.docx` (báo cáo), tin nhắn của NHUTDOAN (nhóm trưởng, đã hoàn thành, bắt đầu tháng 10/2026).
- Repo: https://github.com/nhutdoan-code/N10_WWW_Project.
- Lớp DHKTPM19A, GVHD ThS. Đặng Thị Thu Hà, nhóm 5 người. Phần phụ trách lấy đúng bảng Thành viên trong README.
- Stack: Spring Boot 3.5.6, Java 21, Spring Security + JWT, Spring Data JPA, Spring AI 1.1.0 (Gemini, Ollama), MariaDB, React 19, Vite 8, React Router 7, Axios; JUnit 5, Mockito, Playwright.
- Cập nhật `2026-12-02`: commit mới nhất trong `.git`. Commit đầu tiên 17/10/2026.
- Lưu ý: bìa báo cáo ghi ngày 29/09/2026, sớm hơn tháng 10/2026. Đang dùng mốc tháng 10/2026 theo tin nhắn.
- Tên và MSSV của các thành viên khác **không** đưa lên trang công khai.

### Ứng dụng bán vé tàu tại nhà ga (đồ án môn Phát triển ứng dụng)
- Nguồn: `QuanLyBanVeTau.rar` (mã nguồn), `Nhom05_ApplicationDevelopment_Full.docx` (báo cáo).
- Nhóm 05, 4 thành viên; lớp DHKHMT19B; GVHD ThS. Phạm Thanh Hùng; ngày bìa báo cáo 27/05/2025.
- Công nghệ: Java Swing + FlatLaf, SQL Server (mssql-jdbc), iText PDF, JFreeChart, ZXing, JCalendar.
- Phần NHUTDOAN làm (theo bảng phân công trong báo cáo): quy định/câu hỏi khảo sát, sơ đồ activity, sơ đồ lớp, lược đồ CSDL, một số màn hình.
- Tên và MSSV của các thành viên khác **không** đưa lên trang công khai.
- Lưu ý: nhật ký công việc trong báo cáo ghi tháng 8–9/2025, khác ngày bìa 27/05/2025. Đang dùng ngày bìa.

## Bổ sung v0.1.3

| Thông tin | Giá trị trên trang | Nguồn |
| --- | --- | --- |
| Chứng chỉ | Google UX Design Professional Certificate (Coursera, 8 khoá), 23/10/2026, link xác minh coursera.org/verify/professional-cert/PWN4284HZPYW | Tin nhắn + file PDF chứng chỉ NHUTDOAN gửi |
| Chứng chỉ B1 | Học và thi 06/2025, nhận chứng chỉ 11/2025 | Tin nhắn của NHUTDOAN |
| PhoneNest chạy thật | https://phonenest.io.vn | Tin nhắn của NHUTDOAN (v0.1.4). Chưa có ngày lên chạy thật nên không có mốc trên dòng thời gian |
| Học bổng | Học bổng khuyến khích học tập HKII 2025–2026, mức 30%, khoảng 06/2026 | Tin nhắn của NHUTDOAN (tháng là ước lượng "tầm tháng 6") |
| Ảnh chân dung | Ảnh thứ 4 NHUTDOAN gửi, cắt bỏ watermark góc phải dưới | Tệp NHUTDOAN gửi |
| Số liệu dự án (bảng, test, màn hình, commit, endpoint) | Ví dụ Zenith 43 bảng / 8 migration; PhoneNest 39 entity, 33 controller, 67 file test; Commerce 32 màn hình, 41 component, 129 file test | Đếm trực tiếp từ mã nguồn trong các file zip NHUTDOAN gửi |
| Mốc 30/09/2026 (Zenith lên Git), 25/10/2026 (backend Zenith) | Dòng thời gian | Lịch sử commit trong zip Zenith |

### Giả định, cần NHUTDOAN xác nhận
- **Vị trí mong muốn**: "Kỹ sư phần mềm Full-stack", nhãn "Sẵn sàng cho vị trí thực tập / fresher". Bản v0.1.2 để trống định hướng nghề nghiệp theo yêu cầu, nhưng yêu cầu v0.1.3 cần trang nói rõ "tôi muốn gì", nên đã suy ra từ các dự án.
- **Tháng nhập học**: 09/2023 (chỉ biết năm 2023). Tốt nghiệp dự kiến 06/2028.
- **Zenith Books chạy thật**: đặt khoảng 11/2026.
- Các mốc có dấu "≈" trên dòng thời gian là mốc ước lượng.

## Câu hỏi còn mở cho NHUTDOAN
1. Có muốn hiện địa chỉ chi tiết hơn "TP. Hồ Chí Minh" không.
