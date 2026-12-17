# Threat model (bản nháp v0.1.0)

Phạm vi: nền tảng riêng tư, một chủ sở hữu, vài người được mời. Mục tiêu là bảo vệ repository, tri thức, dữ liệu cá nhân và khoá API.

## Tài sản cần bảo vệ

- Mã nguồn đã import và dữ liệu phân tích.
- Dữ liệu cá nhân: nhật ký, CV, đơn ứng tuyển.
- Khoá LLM, mật khẩu database, access key.
- Tính toàn vẹn của project (không ai sửa ngoài quyền).

## Mối đe doạ và biện pháp dự kiến

| # | Mối đe doạ | Biện pháp | Version |
| --- | --- | --- | --- |
| T1 | Người ngoài vào workspace | Access Gate, phiên `HttpOnly`, không có đăng ký công khai | v0.2.0 |
| T2 | Người được mời đọc project không được cấp | Lọc theo `project_id` ở backend, test tự động | v0.2.0 |
| T3 | Lộ access key | Lưu băm, hiện một lần, hết hạn, thu hồi, audit | v0.2.0 |
| T4 | Dò mật khẩu / key | Rate limit, khoá tạm | v0.13.0 |
| T5 | ZIP độc (zip-slip, symlink, zip bomb) | Kiểm tra đường dẫn, giới hạn dung lượng và số file | v0.4.0 |
| T6 | Secret nằm trong repo import | Quét và cảnh báo, không gửi cho LLM | v0.4.0 |
| T7 | Prompt injection qua README/code | Bọc nội dung repo như dữ liệu, AI chỉ có tool đọc, bộ test injection | v0.6.0, v0.13.0 |
| T8 | AI đọc dữ liệu project khác | Tool AI nhận `project_id` từ phiên, không từ model | v0.6.0 |
| T9 | Chạy code tuỳ ý trên server | Sandbox container không mạng, giới hạn CPU/RAM/thời gian | v0.12.0 |
| T10 | Dịch vụ nội bộ bị truy cập trực tiếp | db, redis, intel không publish cổng, mạng `internal` | v0.1.0 (đã làm) |
| T12 | SSRF qua tính năng đọc bài báo (intel bị lừa gọi vào mạng nội bộ) | Chỉ tải URL thuộc tên miền nguồn tin đã khai báo, chỉ https, tự xử lý chuyển hướng và kiểm tra lại từng bước, giới hạn dung lượng và thời gian | v0.1.3 (đã làm) |
| T13 | Lộ khoá Gemini | Khoá chỉ nằm trong `.env` (đã có trong `.gitignore`), truyền qua biến môi trường, không trả về client, không ghi log | v0.1.3 (đã làm) |
| T14 | Đoán mật khẩu mở khóa | Argon2id (19 MiB, 2 vòng); sau 5 lần sai chờ 30 giây, gấp đôi mỗi lần sai tiếp (tối đa 15 phút), tính chung toàn hệ thống vì chỉ có một tài khoản | v0.1.5 (đã làm) |
| T15 | Trộm phiên đăng nhập | Cookie HttpOnly, SameSite=Strict, chỉ gửi cho `/api`, Secure khi chạy HTTPS; máy chủ chỉ giữ SHA-256 của token; hết hạn sau 30 phút không thao tác hoặc 12 giờ | v0.1.5 (đã làm) |
| T16 | Mất mật khẩu | 10 mã khôi phục dùng một lần (chỉ lưu SHA-256), lệnh `reset-password` chỉ chạy được trên máy chủ | v0.1.5 (đã làm) |
| T11 | Lộ thông tin qua lỗi | Không trả stack trace hay message lỗi ra ngoài; health chỉ trả tên lỗi | v0.1.0 (đã làm) |

## Đã làm ở v0.1.0

- T10: `docker-compose.yml` chỉ publish web và api, bind `127.0.0.1`.
- T11: `server.error.include-stacktrace: never`; health probe rút gọn lỗi thành tên class.
- Container api và intel chạy bằng user không phải root.

## Đã làm ở v0.1.3

- Intel được nối thêm mạng `egress` để đọc RSS. Mạng `internal` vẫn giữ nguyên, intel vẫn không publish cổng.
- T12: `app/news/reader.py` kiểm tra tên miền trước mỗi request và sau mỗi chuyển hướng (`follow_redirects=False`), tối đa 4 lần, giới hạn 3 MB.
- T13: `GEMINI_API_KEY` chỉ đọc từ môi trường; lỗi Gemini trả về client chỉ là tên lỗi, không chứa khoá.

## Đã làm ở v0.1.13

- Hai route công khai mới không cần phiên: `POST /api/public/visit` và `POST /api/public/leave` (thêm vào danh sách mở của `AuthFilter`; các route `/api/public/*` khác vẫn 401).
- Mã phiên chỉ nhận `[A-Za-z0-9-]{8,64}`. Không lưu IP hay dữ liệu cá nhân; nguồn (IP đầu tiên trong `X-Forwarded-For`) chỉ nằm trong bộ nhớ để giới hạn 30 lượt mới mỗi giờ. Bộ nhớ presence giới hạn 20.000 phiên, phiên hết hạn sau 45 giây (đang xem) hoặc 1 ngày (đã tính lượt).
- Giới hạn còn lại: một người có thể đẩy tổng lượt lên tối đa 30 lượt mỗi giờ cho mỗi IP. Số này chỉ để tham khảo, không dùng cho quyết định nào.

## Đã làm ở v0.1.5

- Mọi route `/api` (trừ `health`, `auth/status`, `auth/unlock`, `auth/lock`) cần phiên đã mở khóa (`AuthFilter`). Tin tức không còn mở công khai.
- Khi chưa đặt mật khẩu, máy chủ vẫn chạy Argon2 với một hash giả để thời gian trả lời giống nhau.
- Phiên lưu trong bộ nhớ của API: khởi động lại API thì mọi phiên bị khóa. Sau `reset-password` nên khởi động lại API để đóng các phiên cũ.
- Giới hạn còn lại: dữ liệu workspace vẫn nằm trong localStorage của trình duyệt (chưa đồng bộ máy chủ), nên khóa chỉ chặn giao diện; ai dùng chung máy và mở DevTools vẫn đọc được. Chuyển dữ liệu lên máy chủ ở bản sau.

## Đã làm ở v0.2.0 (Access Gate)

- Hai vai trò: chủ (mật khẩu, như v0.1.5) và khách được mời. Khách không có tài khoản, chỉ có key do chủ tạo.
- Key khách dạng `PDWG-XXXXX-XXXXX-XXXXX-XXXXX` (100 bit ngẫu nhiên). Chỉ hiện một lần lúc tạo, máy chủ lưu SHA-256. Mỗi key có danh sách project được đọc, ngày hết hạn (1 đến 90 ngày), thu hồi được bất kỳ lúc nào; thu hồi thì mọi phiên khách đang mở của key đó kết thúc ngay.
- Phiên khách không bao giờ sống lâu hơn lời mời. `AuthFilter` chỉ cho phiên khách vào `/api/guest/**` và `/api/auth/ping`; mọi route khác trả 403 và ghi audit. Từng route project trong `/api/guest` kiểm tra phạm vi của lời mời ở máy chủ, không dựa vào giao diện.
- Khách nhập sai key bị giới hạn bằng bộ đếm riêng, nên đoán key khách không làm khoá ô mật khẩu của chủ.
- Nhật ký audit: mở khoá (đúng/sai), dùng mã khôi phục, đổi mật khẩu, khoá phiên, tạo/thu hồi lời mời, khách vào, yêu cầu bị chặn. Không lưu IP hay user agent; chỉ giữ 5000 dòng mới nhất.
- Giới hạn còn lại: nội dung project riêng (task, ghi chú) vẫn nằm trong trình duyệt của chủ đến v0.3.0, nên ở v0.2.0 khách chỉ thấy tên project và tài liệu công khai của project đó.


## Đã làm ở v0.3.0 (Dự án trên máy chủ, cộng tác viên)

- Dự án, task, bình luận và file nằm trên máy chủ. Chủ chuyển dữ liệu một lần từ trình duyệt (tải bản sao lưu trước); máy chủ từ chối nhập lần hai khi đã có dự án.
- Khách chỉ xem của v0.2.0 thành cộng tác viên: mỗi key mở đúng một project. Lời mời cũ bị thu hồi bởi migration V5.
- Lối vào riêng `/api/auth/collab` (key, tên, xác nhận). Key gõ vào ô mật khẩu của chủ bị trả `collab_key` mà không tính vào bộ đếm sai mật khẩu.
- `AuthFilter` cho phiên cộng tác viên vào `/api/projects/**`, `/api/collab/**` và `/api/auth/ping`. `ProjectService` quyết định từng thao tác: chỉ project trong lời mời; được xem, bình luận, nhận/trả task, đổi trạng thái task của mình, gửi/tải file, xoá bình luận và file của mình, báo dùng công cụ. Mọi việc khác (sửa project, tài liệu, tạo/xoá task, đổi task người khác, liệt kê project, project khác) trả 403 và ghi `access.denied` kèm tên.
- Nhật ký ghi mọi thao tác cộng tác viên kèm tên đã nhập và project, giữ 200.000 dòng, lọc và xuất CSV (ô bắt đầu bằng `= + - @` được vô hiệu hoá).
- File: lưu trên đĩa theo id (`PDW_FILES_DIR`, volume Docker), tên người dùng không bao giờ thành đường dẫn; giới hạn 20 MB một file, 500 MB một project (đổi bằng biến môi trường); SHA-256 lưu kèm. Tải về: `X-Content-Type-Options: nosniff`, `Content-Security-Policy: sandbox`, `Cache-Control: private, no-store`; chỉ ảnh, PDF, văn bản thuần mở trong trình duyệt, còn lại `attachment`. Xoá là xoá mềm, bytes còn trên đĩa để đối chiếu.
- `/api/public/projects` chỉ trả project công khai, bỏ task và tài liệu nội bộ.
- Công cụ (bảng, ảnh, PDF) chạy hoàn toàn trong trình duyệt; máy chủ chỉ nhận tên công cụ và mô tả ngắn để ghi nhật ký.
- Giới hạn còn lại: Garden, Nhật ký, Career… vẫn ở localStorage của chủ đến các bản v0.3.x. Một key dùng chung bởi nhiều người sẽ ghi các tên khác nhau dưới cùng một lời mời; chủ thấy điều đó trong nhật ký và có thể thu hồi.

## Đã làm ở v0.3.1 (Kho tài liệu, sơ đồ, email trong lời mời)

- Trang tài liệu (`pages`) nằm trong tài liệu JSON của project, nên đi qua đúng kiểm tra quyền của project: chủ sửa, cộng tác viên của project đó chỉ đọc (PUT project vẫn trả 403 cho cộng tác viên). `/api/public/projects` bỏ cả `docs` và `pages`.
- Sơ đồ Mermaid được vẽ thành SVG rồi hiện qua `<img src="data:image/svg+xml…">`. Ảnh SVG không chạy script và không tải tài nguyên ngoài, nên một sơ đồ do người khác viết không thể chèn mã vào trang.
- Email trong lời mời (không bắt buộc) chỉ trả về qua `/api/access/**` (chỉ chủ). Danh sách thành viên mà cộng tác viên thấy không có email. Kiểm tra định dạng, tối đa 254 ký tự, lưu chữ thường.

## Đã làm ở v0.4.0 (Studio code nối GitHub, sửa cùng lúc)

- **Token GitHub** chỉ đọc từ biến môi trường của API (`GITHUB_TOKEN_<PROJECT>` hoặc `GITHUB_TOKEN`, nạp từ `.env` qua `env_file`). Không lưu trong database, không ghi log, không có API trả về; trình duyệt chỉ nhận `hasToken: true/false`. Token chỉ được gửi tới `github.com`, vì chỉ nối được URL `https://github.com/<chủ>/<repo>` (đường dẫn trên máy chỉ bật bằng `PDW_GIT_ALLOW_LOCAL` cho kiểm thử). Thông báo lỗi từ git được làm sạch trước khi trả về.
- **Quyền theo nhánh:** chủ nối/gỡ repo và gộp nhánh. Cộng tác viên chỉ tạo nhánh cho task được giao cho chính họ và chỉ ghi vào nhánh của task mình (`task/<id>-…`), không bao giờ ghi vào nhánh chính. Mọi route kiểm tra quyền ở máy chủ; lần bị chặn trả 403 và vào nhật ký.
- **Sửa trực tiếp (WebSocket `/api/projects/*/code/live`):** khi bắt tay, máy chủ kiểm tra cookie phiên, project và quyền ghi nhánh, và chỉ nhận cùng nguồn (hoặc các nguồn trong `PDW_WS_ORIGINS` khi dev). Thay đổi gửi từ người chỉ xem bị bỏ. Khung tối đa 4 MB. Bản nháp vẫn chỉ được lưu qua route REST có kiểm tra quyền, nên socket không ghi được gì xuống đĩa.
- **Đường dẫn file:** chuẩn hoá và từ chối `..`, đường dẫn tuyệt đối, ký tự điều khiển và mọi thứ trong `.git`. Repo là bare clone, không checkout ra đĩa, nên file trong repo không bao giờ chạy trên máy chủ. Giới hạn 300 MB một repo, 1 MB một file soạn trên web.
- **Commit:** dựng trong bộ nhớ từ bản nháp và cây của nhánh. Nếu nhánh trên GitHub đã đổi đúng file đang có nháp thì báo xung đột thay vì ghi đè. `Co-authored-by` chỉ dùng email mà chủ ghi trong lời mời.
- **Một key là một người:** tên ghi ở lần đầu dùng key được gắn cố định (`guest_invite.person`); lần sau tên gõ thêm bị bỏ qua, nên nhật ký không thể bị đổi tên giữa chừng.

