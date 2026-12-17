# Changelog

## v0.4.0 — Studio code nối GitHub, sửa code cùng lúc, commit ghi công; key cũ không hỏi lại tên (17/12/2026)

Gộp các bước v0.3.2 đến v0.3.4 trong lộ trình thành một bản để kiểm tra một lần. AI cho từng cộng tác viên chuyển sang v0.4.1.

### Sửa theo góp ý v0.3.1
- **Một key là một người.** Tên chỉ hỏi ở lần đầu dùng key, rồi gắn cố định vào key đó. Những lần sau chỉ cần dán key; ô tên không hiện nữa. Nhật ký và danh sách thành viên luôn dùng đúng một tên cho một key. Trang Truy cập hiện tên người dùng dưới lời mời khi tên đó khác tên lúc mời.
- **Xem được tài liệu thật trên web.** Thẻ Tài liệu có nút **File .md** và **Thư mục**: chọn thư mục `docs` (hoặc cả repo) trên máy, `README.md` thành trang README, các file `.md` khác thành từng trang mang tên theo đường dẫn. Sơ đồ Mermaid trong các file đó được vẽ luôn. Khi đã nối repo ở thẻ Code, mọi file trong repo cũng mở được ngay trên web.

### Thêm
- **Thẻ Code trong từng project** (chủ và cộng tác viên).
  - Chủ nối repo GitHub (chỉ `github.com`). Máy chủ tải repo về một lần. Token đặt trong `.env` trên máy chủ, theo từng project (`GITHUB_TOKEN_<ID_PROJECT>`) hoặc dùng chung (`GITHUB_TOKEN`), và không bao giờ gửi xuống trình duyệt.
  - Cây thư mục có ô tìm file. Có thể tạo file mới, tải lên file hoặc cả thư mục, và xoá file.
  - Trình soạn code tô màu theo ngôn ngữ.
- **Bàn làm việc của từng cộng tác viên.** Cộng tác viên thấy các task được giao cho mình.
  - Bấm **Bắt đầu** để tạo nhánh riêng `task/<mã>-<tên>` từ nhánh chính. Sau đó bấm **Mở** để vào lại nhánh đó.
  - Cộng tác viên chỉ sửa được nhánh của task mình được giao. Nhánh chính và nhánh của người khác chỉ xem được.
- **Sửa cùng lúc theo thời gian thực.** Nhiều người mở cùng một file trên cùng nhánh thì thấy chữ của nhau ngay lập tức. Mỗi người có một màu con trỏ kèm tên, và avatar những người đang mở file hiện ở góc trên.
  - Bản nháp tự lưu trên máy chủ, nên tải lại trang không mất.
  - Nếu kết nối trực tiếp bị chặn, trình soạn vẫn cho sửa một mình và lưu như thường.
- **Commit một nút.** Khung "Thay đổi chưa commit" liệt kê các file đã sửa kèm người sửa. Ghi tiêu đề và mô tả rồi bấm **Commit và đẩy lên GitHub**.
  - Người bấm là tác giả của commit.
  - Mọi người khác đã sửa trong lần đó được ghi `Co-authored-by: Tên <email>`, lấy email từ lời mời. Người không có email được ghi dòng "Cùng làm: …".
  - Nếu trên GitHub có người đã đẩy thay đổi vào cùng file đó (ví dụ từ VS Code), máy chủ báo xung đột và không ghi đè.
- **Chủ gộp nhánh** task vào nhánh chính bằng nút **Gộp vào main**. Nếu có xung đột, máy chủ báo tên file và không gộp.
- **Kéo về** để lấy thay đổi mới từ GitHub, và **Tải zip** để tải nhánh đang xem.
- **VS Code:** nút hiện sẵn các lệnh `git clone / switch / push` cho đúng nhánh. Làm xong trên máy thì bấm Kéo về là web thấy ngay.
- **Nhật ký hoạt động** của repo: ai mở nhánh, ai sửa file nào, ai commit, ai gộp. Thẻ "Commit của nhánh" xem lịch sử commit. Mọi thao tác này cũng vào nhật ký Truy cập của chủ.

### Bảo mật
- Token GitHub chỉ đọc từ biến môi trường trên máy chủ. Không có API nào trả token, và trình duyệt chỉ biết có token hay không.
- Chỉ nối được `https://github.com/<chủ>/<repo>`. Đường dẫn file được kiểm tra (không có `..` hay đường dẫn tuyệt đối, và không ghi vào `.git`). Giới hạn 300 MB một repo và 1 MB một file soạn trên web.
- Kết nối sửa trực tiếp (WebSocket) chỉ nhận từ cùng trang web, kiểm tra phiên đăng nhập và quyền theo nhánh lúc mở. Máy chủ bỏ mọi thay đổi gửi từ người chỉ có quyền xem.
- Cộng tác viên không nối hay gỡ repo, không gộp nhánh, và không ghi vào nhánh chính. Mọi lần bị chặn trả 403 và ghi nhật ký.
- Migration V7: cột `guest_invite.person`, các bảng `code_repo`, `code_branch`, `code_draft`, `code_contrib`.

## v0.3.1 — Bố cục lấp đầy màn hình, kho tài liệu theo project, thảo luận theo task (17/12/2026)

### Đổi
- **Bố cục toàn trang:** các trang trước đây dồn nội dung về bên trái và bỏ trống bên phải trên màn hình rộng (Hồ sơ, Cài đặt, Hoạt động, Kết nối, Truy cập, các module chưa làm, Nhật ký, các thẻ trong project, không gian cộng tác viên) nay trải đều tới 1440 px và căn giữa. Hồ sơ có thêm khung Kỹ năng, Kinh nghiệm, Ngôn ngữ & chứng chỉ lấy từ CV. Cài đặt chia hai cột. Tổng quan project là các thẻ hai cột. Công cụ bảng, ảnh, PDF dùng hết chiều ngang.
- Tiêu đề trang trên điện thoại không còn bị bóp hẹp: các nút xuống dòng dưới tiêu đề.

### Thêm
- **Kho tài liệu trong từng project** (thẻ Tài liệu, cả chủ và cộng tác viên): README cộng với nhiều trang khác (hướng dẫn, quy ước, sơ đồ). Chủ tạo trang trống hoặc theo khung có sẵn (chỉ có tiêu đề mục), đổi tên, sửa, xoá; cộng tác viên chỉ xem, có mục lục. Ô tìm trong mọi trang. Mỗi trang tải về được dạng `.md`.
- **Sơ đồ Mermaid:** khối ` ```mermaid ` trong bất kỳ tài liệu nào (project, Garden…) được vẽ thành sơ đồ. Thư viện chỉ tải khi trang có sơ đồ; sơ đồ hiện dưới dạng ảnh nên không chạy được mã.
- **Thảo luận theo task:** cột chủ đề bên trái (Tất cả, Chung cho project, từng task, kèm số bình luận). Chọn một task thì chỉ thấy bình luận của task đó, và bình luận mới tự gắn vào task đó.
- **Email GitHub (không bắt buộc) trong lời mời:** dùng ở bản sau để ghi `Co-authored-by` khi commit. Chỉ chủ thấy email; cộng tác viên khác không thấy.

### Bảo mật
- Trang tài liệu của project không bao giờ ra trang công khai (máy chủ bỏ cả `docs` lẫn `pages`).
- Migration V6: cột `guest_invite.email`.

## v0.3.0 — Dự án lên máy chủ, cộng tác viên trên từng project, bộ công cụ trong trình duyệt (17/12/2026)

### Thêm
- **Dự án lưu trên máy chủ.** Ở trang Dự án có nút "Chuyển lên máy chủ": trình duyệt tải về một file sao lưu JSON trước, rồi chuyển mọi dự án và task lên một lần. Sau đó mọi sửa đổi lưu thẳng lên máy chủ, nên mở trên máy khác vẫn thấy. Trang công khai đọc dự án công khai từ máy chủ (không bao giờ kèm task hay tài liệu nội bộ). Garden, Nhật ký, Career… vẫn ở trình duyệt, sẽ chuyển ở các bản v0.3.x sau.
- **Cộng tác viên trên một project.** Ở trang Truy cập hoặc nút "Mời cộng tác" trong project, chủ tạo key cho một người (tên, đúng một project, hiệu lực 1 đến 90 ngày). Người được mời vào bằng **lối riêng "Cộng tác viên"** ở trang mở khoá (nút ở góc dưới, thẻ "Cộng tác viên", hoặc đường dẫn `/unlock?collab`): nhập key, tên của mình, và đánh dấu xác nhận đồng ý mọi thao tác được ghi lại. Key dán vào ô mật khẩu của chủ bị từ chối và chuyển sang lối cộng tác viên, không tính là sai mật khẩu.
- **Không gian cộng tác viên** (`/c`): chỉ có project được mời, gồm Tổng quan (tài liệu chỉ xem, tiến độ, thành viên, quyền của bạn), Tasks (nhận task, đổi trạng thái task của mình, trả lại), Thảo luận, Files, Công cụ. Không thấy và không gọi được phần nào khác của workspace.
- **Trong project của chủ:** thẻ Thảo luận (bình luận chung hoặc gắn với task), Files thật (kéo thả, thanh tiến độ, tải về, xoá; tối đa 20 MB một file, 500 MB một project), giao task cho mình hoặc cho cộng tác viên.
- **Bộ công cụ chạy trong trình duyệt** (cho cộng tác viên ở thẻ Công cụ, cho chủ ở File Lab → "Bảng & PDF"): đọc CSV/TSV, Excel (.xlsx, mọi sheet), JSON; thống kê từng cột (min, max, trung bình, trung vị, tổng, giá trị hay gặp), biểu đồ phân bố, nhóm theo cột (đếm, tổng, trung bình, min, max), tìm và lọc theo điều kiện, sắp xếp; xuất lại CSV, Excel, JSON. Ảnh: đổi PNG/JPG/WebP, thu nhỏ, chỉnh chất lượng. PDF: gộp nhiều file, tách trang theo khoảng (1-3, 5, 8-) hoặc mỗi trang một file, ảnh JPG/PNG thành PDF khổ A4. File không rời máy người dùng.
- **Nhật ký đầy đủ để đối chiếu:** mọi thao tác của cộng tác viên đều ghi kèm tên họ đã nhập và project: vào, mở project, nhận/trả task, đổi trạng thái, bình luận, xoá bình luận, gửi/tải/xoá file (kèm dung lượng và mã SHA-256), dùng công cụ (tên công cụ và tên file), và mọi yêu cầu vượt quyền bị chặn. Trang Truy cập lọc theo người, project, chỉ việc bị chặn; xem cũ hơn; xuất CSV. Giữ tới 200.000 dòng.
- API: `/api/projects/**` (chủ và cộng tác viên, quyết định theo từng thao tác), `/api/projects/import`, `/api/public/projects`, `/api/auth/collab`, `/api/collab/me`, `/api/collab/tool`, `/api/access/audit` có bộ lọc, `/api/access/audit.csv`. Migration V5: bảng `project`, `project_task`, `project_comment`, `project_file`; nhật ký thêm tên và project.

### Đổi
- Lời mời v0.2.0 (khách chỉ xem nhiều project) đã được thu hồi khi cập nhật; mỗi key mới chỉ mở một project cho một người. Trang khách chỉ xem `/guest` bỏ, đường dẫn cũ chuyển sang lối cộng tác viên.
- Góc trên workspace ghi "Dự án trên máy chủ" sau khi chuyển.

### Bảo mật
- Máy chủ kiểm tra từng thao tác của cộng tác viên: không sửa thông tin hay tài liệu chính, không tạo hoặc xoá task, không đổi task của người khác, không xoá bình luận hay file của người khác, không vào project khác hay route nào ngoài `/api/projects/<project của họ>` và `/api/collab`. Mọi lần bị chặn trả 403 và ghi nhật ký.
- File: tên file không bao giờ thành đường dẫn (lưu theo số thứ tự trên đĩa), băm SHA-256, giới hạn dung lượng; tải về luôn kèm `nosniff`, chính sách nội dung khoá chặt, và chỉ ảnh, PDF, văn bản thuần mới mở trong trình duyệt, còn lại tải xuống. File bị xoá vẫn giữ trên đĩa để nhật ký còn đối chiếu được.
- CSV xuất ra (nhật ký và công cụ bảng) vô hiệu hoá công thức ở đầu ô.

## v0.2.0 — Access Gate: mời khách xem project, nhật ký truy cập (17/12/2026)

### Thêm
- Trang **Truy cập** trong workspace (mục Hệ thống): mời khách bằng key. Mỗi lời mời ghi rõ dành cho ai, được xem những project nào, hiệu lực 1, 7, 14, 30 hoặc 90 ngày. Key chỉ hiện một lần, có nút chép sẵn lời nhắn kèm đường dẫn. Danh sách lời mời cho biết trạng thái, số lần dùng, lần dùng gần nhất, và có nút thu hồi.
- Khách nhập key ở chính trang mở khoá (cùng ô với mật khẩu). Khách vào trang riêng, chỉ xem, thấy các project được mời và ngày hết hạn; không vào được workspace của chủ.
- Nhật ký truy cập: mở khoá đúng/sai, mã khôi phục, đổi mật khẩu, khoá phiên, tạo/thu hồi lời mời, khách vào, yêu cầu bị chặn. Không lưu IP hay thông tin trình duyệt.
- API: `/api/access/invites` (chủ: liệt kê, tạo, thu hồi), `/api/access/audit`, `/api/guest/me`, `/api/guest/projects/{id}` (kiểm tra phạm vi). Bảng `guest_invite` và `audit_log` (migration V4).

### Bảo mật
- Máy chủ chỉ lưu bản băm của key. Thu hồi lời mời là đăng xuất ngay mọi phiên khách của key đó; phiên khách tự hết khi lời mời hết hạn.
- Khách gọi bất kỳ API nào ngoài phần dành cho khách đều bị chặn (403) và ghi vào nhật ký. Đoán sai key khách bị giới hạn riêng, không làm khoá ô mật khẩu của chủ.

### Giới hạn
- Dữ liệu workspace (task, ghi chú...) vẫn lưu trong trình duyệt đến v0.3.0, nên khách hiện chỉ thấy tên project và tài liệu công khai của project. Khi dữ liệu lên máy chủ, nội dung project sẽ hiện cho khách qua đúng các route đã có kiểm tra phạm vi.

## v0.1.20 — Trang công khai chỉ dùng giao diện tối, hiển thị tốt trên điện thoại và máy tính bảng (17/12/2026)

### Đổi
- Trang công khai theo chủ đề vũ trụ nên chỉ còn giao diện tối: bỏ nút sáng/tối ở thanh trên cùng. Workspace riêng (sau khi đăng nhập) vẫn giữ lựa chọn sáng/tối như cũ.
- Điện thoại và máy tính bảng dựng đứng: cảnh 3D của từng dự án được ghim toàn màn hình và chạy theo cuộn như trên máy tính (câu chuyện ngắn hơn khoảng 40%). Tên dự án nằm ở trên, các điểm nổi bật hiện dần ở dưới cảnh, phần thông tin đầy đủ nằm ngay sau cảnh.
- Tổng quan trên điện thoại và máy tính bảng: thêm hệ hành tinh quay quanh lõi sáng (kéo để xoay, chạm để mở chủ đề), danh sách chủ đề vẫn nằm bên dưới.
- Hàng thẻ điều hướng trên điện thoại mờ dần ở mép phải để báo còn thẻ khi vuốt ngang.

### Nội dung
- Không thêm thông tin mới. Số phiên bản ở số liệu dự án PDW cập nhật thành v0.1.20.

## v0.1.19 — Tàu hoả diesel, cuộn mượt, cảnh bàn làm việc cho PDW (16/12/2026)

### Sửa
- Bán vé tàu: đổi đoàn tàu điện thành tàu hoả chạy dầu như ở Việt Nam. Đầu máy diesel hai buồng lái dựng theo kích thước dòng D19E (dài khoảng 17 m, rộng 2,9 m, cao 3,9 m, hai giá chuyển hướng 3 trục, bánh 1 m) và đối chiếu ảnh thật từng phần: kính chắn gió hai tấm nghiêng có gạt mưa, đèn pha trên nóc, hai đèn dưới và đèn hiệu, dầm đỡ, lưỡi gạt chướng ngại, móc nối ở giữa và ống gió, tay vịn, bậc lên xuống, cửa và cửa sổ buồng lái, các tấm lá sách thông gió thân máy, quạt két nước trên nóc (có quay), ống xả, còi, điều hoà, thùng dầu và bình khí nén dưới gầm, giá chuyển hướng có hộp trục, lò xo, động cơ kéo, guốc hãm, hộp cát. Kéo theo 4 toa khách (cửa sổ bo góc, cửa lên xuống có bậc và tay vịn, máng nước mưa, điều hoà và ống thông gió trên mái, hai trục mỗi giá, ống nối cao su giữa toa, đèn đuôi ở toa cuối). Sơn đỏ, trắng, xanh chung chung, không có chữ hay logo của hãng nào.
- Đường ray khổ 1 m, tà vẹt bê tông ngắn hơn cho khớp. Bỏ cột và dây điện phía trên (tàu diesel không cần), thay bằng hàng cột điện báo bằng gỗ có xà ngang, sứ cách điện và dây võng.
- Zenith Books: dải ruy băng đánh dấu nằm ở rãnh gáy sách như sách thật, không còn che chữ trên trang. Chữ tiếng Việt trên trang sách không còn tách dấu: dùng phông Noto Serif (đủ dấu tiếng Việt, tải trước khi vẽ), mọi chữ được chuẩn hoá về dạng dựng sẵn (NFC) trước khi in lên cảnh.
- Cuộn chuột: mỗi nấc lăn giờ được nối thành một chuyển động liền (cuộn có quán tính, chỉ trên máy tính dùng chuột; điện thoại, bàn di và chế độ giảm chuyển động giữ cuộn gốc). Cảnh bám theo cuộn mềm hơn, và mỗi câu chuyện ngắn đi khoảng một phần năm để nấc lăn nào cũng thấy cảnh chuyển, không còn đoạn đứng yên.
- Lucent: hạt bồ công anh rời đầu hoa từng hạt, bay ngang sang phải theo một luồng gió rồi ra khỏi khung hình, luôn cách xa người xem; không còn hạt lao thẳng vào màn hình.

### Đổi
- Personal Digital Workspace: thay tủ máy chủ bằng góc làm việc của lập trình viên: bàn gỗ sồi chân thép, thảm nỉ có đường may, màn hình 27 inch đang mở chính website này (lưới Bento, tự đổi qua lại tiếng Việt / tiếng Anh, đèn hắt phía sau), laptop mở terminal `docker compose ps` với 5 dịch vụ (chỉ web và api mở cổng trên máy, đúng như docker-compose.yml), máy chủ mini có một đèn cho mỗi dịch vụ, bàn phím cơ 60%, chuột, sổ ghi danh sách kiểm tra đang được đánh dấu, bút chì, cốc cà phê, chậu sen đá, đèn bàn kiến trúc sư bật sáng khi tối. Cuối câu chuyện máy quay tiến vào màn hình.
- Cây trong cảnh tàu là cụm tán nhiều khối, sáng ở trên, tối ở dưới, mặt lá gồ ghề hơn.

### Nội dung
- Không thêm thông tin mới. Số phiên bản ở số liệu dự án PDW cập nhật thành v0.1.19.
- Tham chiếu dùng để dựng đầu máy: https://en.wikipedia.org/wiki/D19E và https://www.railwaysinvietnam.com/D19E.html

## v0.1.18 — Sửa cảnh 3D theo góp ý: nhẹ hơn, chân thực hơn, PhoneNest đúng nghĩa (16/12/2026)

### Sửa
- E-Commerce Mobile: nền mô hình thành phố không còn sọc nhấp nháy. Mặt đế gỗ trước đây nằm trùng mặt đường nên hai mặt tranh nhau hiển thị; giờ đế thấp hơn một chút, và mọi nguồn sáng đổ bóng có độ lệch theo pháp tuyến để mặt phẳng lớn không bị sọc bóng.
- Bán vé tàu: bỏ lớp đá rời lấm tấm hai bên ray (chỗ hiện thành các hạt trắng).
- Tải trang nhanh hơn: trước đây cả 6 cảnh 3D được dựng ngay khi mở trang Dự án. Giờ mỗi cảnh chỉ dựng khi sắp cuộn tới, dựng lúc trình duyệt rảnh, và được giải phóng khi đã cuộn xa. Vân bề mặt nặng nhất (mặt đường, da bìa sách, giấy lót) được vẽ ở độ phân giải hợp lý hơn. Độ nét tối đa của cảnh hạ từ 1.75 xuống 1.5 lần.

### Đổi
- PhoneNest: "nest" là nơi tụ về của điện thoại, nên cảnh không còn tổ chim. Thay bằng bàn trưng bày của cửa hàng: một hàng điện thoại nhiều màu đứng trên giá mica, mỗi máy có cáp chống trộm xoắn lò xo cắm xuống bàn và thẻ thông tin phía trước; màn hình khoá có đồng hồ. Chiếc ở giữa nhấc khỏi giá, xoay khoe mặt lưng và cụm camera, rồi mở khoá vào giao diện cửa hàng.
- Chân thực hơn: thêm bóng tiếp xúc (ambient occlusion) trên máy tính, làm tối các khe, góc và chỗ vật chạm nhau. Ở các khe này ánh sáng gần như không lọt vào.
- Bồ công anh: hạt bay như chiếc dù thật: chùm lông luôn hướng lên, hơi nghiêng theo gió, xoay chậm và đung đưa. Mỗi hạt rời đầu hoa vào một lúc khác nhau, bay theo đường cong của gió, nhiều hạt lướt sát ống kính nên tràn khắp khung hình.
- Màu theo chế độ sáng/tối: khi đổi chế độ, cảnh mờ đi rồi dựng lại bằng bảng màu hợp với nền trang. Chế độ sáng dùng gỗ sồi nhạt cho bàn sách và đế thành phố, mặt bàn trưng bày trắng, tủ rack bên cạnh màu xám nhạt; chế độ tối giữ gỗ trầm, ánh đèn ấm và quầng sáng.

### Nội dung
- Không thêm thông tin mới. Số phiên bản ở số liệu dự án PDW cập nhật thành v0.1.18.

## v0.1.17 — Cảnh dự án 3D bán chân thực, dựng theo cấu tạo vật thật (16/12/2026)

### Đổi
- Dự án: sáu câu chuyện được dựng lại bằng WebGL (three.js) với vật liệu vật lý (kim loại, kính, da, giấy, gỗ có phản chiếu), ánh sáng có đổ bóng mềm và quầng sáng khi giao diện tối. Mỗi vật thể dựng lại theo cấu tạo của vật thật:
  - Bán vé tàu: đoàn tàu điện 5 toa (thân đùn theo mặt cắt, mũi kính buồng lái, đèn, cửa có gioăng, dải cửa sổ, điều hoà trên mái, cần lấy điện, giá chuyển hướng có lò xo, hộp trục, đĩa phanh, bánh có gờ quay theo tốc độ, ống nối giữa toa) trên đường ray có tà vẹt bê tông, kẹp ray, nền đá ba-lát, cột và dây điện. Ban đêm có đèn pha chiếu xuống ray.
  - Lucent: khối đất cắt ngang thấy tầng mùn, sỏi và rễ con; rễ cái mọc dọc mặt cắt; lá bồ công anh răng cưa xoè thành hoa thị; thân rỗng vươn lên; hoa nở trên lớp lá bắc rồi khép lại, thành quả cầu 160 hạt có mỏ và chùm lông; gió thổi hạt bay về phía người xem. Cỏ quanh cây đung đưa.
  - Zenith Books: sách bìa cứng bọc da có viền và tên sách mạ vàng, gáy tròn có gân, chỉ đầu sách, mép giấy xếp lớp, giấy lót vân đá, dải ruy băng đánh dấu. Ba tờ lật cong như giấy thật, hai mặt in nội dung dự án. Bàn gỗ đánh vecni, đèn bàn, cốc sứ, bút chì, bụi trong luồng sáng ban đêm.
  - PhoneNest: điện thoại khung nhôm bo cạnh, dải ăng-ten, nút bấm, cổng USB-C và lỗ loa; kính lưng nhám, cụm camera nổi có 3 ống kính (viền kim loại, kính phủ ánh cầu vồng), đèn flash, cảm biến. Nằm trong tổ chim đan từ vài trăm cành. Màn hình khởi động rồi cuộn giao diện cửa hàng in từ dữ liệu dự án.
  - E-Commerce Mobile: mô hình thành phố trên đế gỗ: đường có vạch và vạch qua đường, vỉa hè có bó vỉa, cửa hàng có mái hiên sọc và hàng trong tủ kính, chung cư gạch/vữa/kính có cửa sổ sáng dần, máy lạnh và bồn nước trên mái, cây, cột đèn, xe đỗ, xe giao hàng chạy vòng, kiện hàng trước cửa, tháp kính quản trị có đèn chớp; tin nhắn thời gian thực là các vòng sáng giữa cửa hàng và nhà. Cuối cùng máy quay xuống giữa phố.
  - Personal Digital Workspace: tủ rack 42U thật: khung, thanh ray có lỗ vuông, cửa lưới mở trên bản lề, tấm che trống, patch panel, switch có đèn cổng, 5 máy chủ đúng 5 dịch vụ Compose (web, api, intel, db, redis) có khay ổ đĩa và đèn trạng thái, UPS có màn hình, cáp mạng có xung dữ liệu (chỉ web có đường ra ngoài). Máy chủ api trượt ra, nắp nhấc lên: bo mạch, 2 tản nhiệt CPU có ống đồng, 16 thanh RAM, 6 quạt đang quay, 2 nguồn.
- Vân bề mặt đều vẽ bằng mã, không tải ảnh. Thư viện 3D chỉ tải khi mở trang dự án. Trên điện thoại cảnh tự giảm chi tiết.
- Nếu trình duyệt không hỗ trợ WebGL, trang tự dùng lại cảnh của v0.1.16.

### Nội dung
- Không thêm thông tin mới. Chữ in trong cảnh (trang sách, màn hình điện thoại) lấy từ tên, mô tả, điểm nổi bật và số liệu sẵn có của dự án. Nhãn giao diện mới trong cảnh: "Điểm nổi bật", "Con số", ô tìm kiếm mẫu. Số phiên bản ở số liệu dự án PDW cập nhật thành v0.1.17.

## v0.1.16 — Dự án thành câu chuyện 3D, tổng quan mở chủ đề tại chỗ (15/12/2026)

### Đổi
- Dự án: mỗi dự án là một câu chuyện 3D kể bằng cách cuộn. Khung hình đứng yên đầy màn hình, cuộn trang là cảnh chạy:
  - Bán vé tàu: đường ray có phối cảnh thật (tà vẹt dày dần, cột điện cao dần). Đoàn tàu xuất hiện nhỏ xíu ở góc trên bên trái, chạy chéo màn hình to dần, rồi lao ra khỏi góc dưới bên phải. Mỗi điểm nổi bật bám theo một toa bằng một đường dẫn.
  - Lucent: hạt rơi, mọc rễ, thân, lá, nở hoa; cuối cùng hạt bồ công anh bay về phía người xem.
  - Zenith Books: cuốn sách bay tới, mở bìa, lật từng trang; các điểm nổi bật bay lên quanh sách.
  - PhoneNest: điện thoại xoay từ mặt lưng ra mặt trước, từng phần màn hình sáng lên kèm ghi chú, rồi nghiêng ra phía người xem.
  - E-Commerce Mobile: một khu phố các gian hàng 3D trên mặt đất nghiêng, đường nối về ứng dụng ở giữa, kiện hàng chạy tới điểm giao và một kiện bay ra màn hình.
  - Personal Digital Workspace: đồ thị tri thức lớn dần rồi máy quay bay xuyên qua nó.
  Điểm nổi bật hiện dần đúng lúc trong câu chuyện và trôi nhẹ; thanh mảnh dưới đáy cho biết câu chuyện đã chạy tới đâu.
- Tổng quan: ảnh chân dung nhỏ lại, tên nhỏ lại. Nhấn một hành tinh thì ảnh trượt ra khỏi màn hình bên trái, hệ hành tinh dời sang trái và xoay hành tinh được chọn ra phía trước, bên phải mở nội dung đầy đủ của chủ đề, mỗi mục nối với hành tinh bằng một tia sáng. Nút "Tất cả chủ đề" hoặc Esc để quay lại, ← → để đổi chủ đề.
- Mỗi chủ đề có nhiều thông tin hơn, lấy từ dữ liệu sẵn có: Tôi là ai (học vấn, thời gian, địa điểm, học bổng, chứng chỉ, ngoại ngữ), Tôi muốn làm gì (mục tiêu ngắn hạn, 2026 – 2028, dài hạn, lĩnh vực quan tâm), Tôi làm được gì (6 năng lực), Con số, Dự án nổi bật (kèm mô tả), Đang tập trung (điểm nổi bật và công nghệ của khoá luận), Công cụ hằng ngày (7 nhóm), Liên hệ.
- Bỏ khung thẻ ở nhãn hành tinh và bỏ trang đọc riêng (nơi hành tinh bị khung cuộn cắt mất một phần).

### Sửa (đóng gói lại)
- Docker: bước build web dừng với lỗi `Unable to resolve @typescript/typescript-linux-x64`. TypeScript 7 tách trình biên dịch thành gói riêng cho từng hệ điều hành; nếu `package-lock.json` bị ghi lại trên Windows thì gói cho Linux có thể thiếu. Dockerfile của web giờ tự cài gói đúng nền tảng khi thiếu.

### Nội dung
- Không thêm thông tin mới. Chỉ thêm nhãn giao diện ("Tất cả chủ đề", "Cuộn để xem câu chuyện", "Tiếp theo"). Số phiên bản ở số liệu dự án PDW cập nhật thành v0.1.16. Trang giới thiệu, kỹ năng, kinh nghiệm giữ nguyên.

## v0.1.15 — Bỏ khung, bỏ thẻ: trang dự án toàn màn hình, giới thiệu kiểu tạp chí (15/12/2026)

### Đổi
- Tổng quan: chân dung hiện đầy đủ, đặt lệch bên trái (không còn cắt tròn khuôn mặt ở giữa). Tên nhỏ lại. Hệ hành tinh vẫn giữ nhưng quay quanh một lõi sáng nhẹ ở bên phải, kéo để xoay, nhấn một hành tinh để đọc. Điện thoại: ảnh nhỏ cạnh tên, các phần xếp thành danh sách có hành tinh.
- Bỏ màn trình chiếu "tốc độ ánh sáng". Nhấn một hành tinh giờ mở một trang đọc kiểu biên tập: mục lục bên trái, tiêu đề lớn hiện dần, nội dung xếp theo hàng có đường kẻ mảnh thay cho thẻ, nút sau ghi tên phần kế tiếp. Phím ← → ↑ ↓, Esc để đóng.
- Giới thiệu: dựng lại thành một trang tạp chí, thấy tất cả trong một lần cuộn, không còn mỗi đoạn một thẻ. Bên trái là ảnh, tên, vai trò và thông tin cá nhân luôn đứng yên; bên phải là câu mở đầu lớn, phần kể chia 2 cột có chữ cái lớn đầu đoạn, rồi 4 mục đánh số: nguyên tắc làm việc, chuyên môn, mục tiêu (dòng thời gian), chứng nhận.
- Dự án: bỏ khung và nhãn. Mỗi dự án là một hình ảnh tràn toàn màn hình, thông tin là các dòng ghi chú có đường dẫn chỉ vào hình:
  - Bán vé tàu: đường ray tự vẽ từ góc trên bên trái chéo xuống góc dưới bên phải, đoàn tàu chạy theo, ghi chú gắn vào từng toa.
  - Lucent: hạt rơi xuống đất, mọc rễ, thân vươn lên, ra lá rồi nở thành bông bồ công anh; các ghi chú lơ lửng quanh hoa, thân, lá, rễ; số liệu nằm trong lòng đất.
  - Zenith Books: cuốn sách nằm nghiêng mở bìa, lật từng trang; nội dung in ngay trên hai trang sách.
  - PhoneNest: điện thoại trong tổ vòng sáng, ghi chú chỉ vào từng phần màn hình.
  - E-Commerce Mobile: các gian hàng nối vào điện thoại, kiện hàng chạy theo đường giao.
  - Personal Digital Workspace: đồ thị tri thức xoay, công nghệ nằm trên các nút.
  Thanh mục lục mảnh ở mép phải để nhảy giữa các dự án. Bộ lọc nền tảng vẫn giữ.
- Nền vũ trụ nhẹ hơn: ít điểm sáng, đường nối mờ hơn, chỉ còn là phông nền.

### Nội dung
- Không thêm thông tin mới. Chữ lấy từ dữ liệu sẵn có; chỉ thêm nhãn giao diện. Số phiên bản ở số liệu dự án PDW cập nhật thành v0.1.15. Kỹ năng và kinh nghiệm giữ nguyên.

## v0.1.14 — Không gian 3D: hệ mặt trời, chuyến bay qua các trạm, cảnh riêng cho từng dự án (15/12/2026)

### Đổi
- Tổng quan: tên "Nguyễn Nhựt Đoàn" luôn nằm trên một dòng. Thay các thẻ bay bằng một hệ mặt trời: ảnh chân dung là mặt trời, 8 phần giới thiệu là 8 hành tinh quay trên quỹ đạo nghiêng quanh nó (hành tinh phía sau nhỏ và mờ đi). Kéo để xoay, rê chuột vào hành tinh thì quỹ đạo dừng lại và có tia nối từ mặt trời tới hành tinh đó. Điện thoại: các hành tinh xếp thành một chòm sao dọc.
- Mở một hành tinh: màn hình "lặn" vào hành tinh từ đúng chỗ bấm, sao kéo thành vệt như bay ở tốc độ ánh sáng, một hành tinh lớn cùng màu trôi ngang bên phải, nội dung bay ra từ chiều sâu và nghiêng theo chuột. Mỗi lần sang phần sau là một cú nhảy tốc độ ánh sáng mới; thanh điều hướng là một chòm sao. Nút "Xem trình chiếu" đổi thành "Bắt đầu hành trình".
- Giới thiệu: dựng lại thành một chuyến bay. Cuộn trang là bay về phía trước; mỗi phần (giới thiệu, 3 đoạn kinh nghiệm, thông tin cá nhân, nguyên tắc, chuyên môn, mục tiêu, chứng nhận) là một trạm lơ lửng tiến lại gần, dừng trước mặt để đọc rồi lướt qua. Có bụi sao bay ngang và thanh trạm bên trái để nhảy tới trạm bất kỳ.
- Dự án: bỏ vòng xoay thẻ và phần chi tiết tách bên dưới. Giờ mỗi lần một dự án trên một màn hình: bên trái là thông tin (trạng thái, nền tảng, mô tả, điểm nổi bật, số liệu, công nghệ, nút đọc tài liệu và bản chạy thật), bên phải là cảnh 3D riêng theo chủ đề của dự án:
  - Bán vé tàu: đoàn tàu chạy từ mép trái vào ga rồi dừng, một tấm vé có mã QR bay lên.
  - Lucent: cây bồ công anh ở giữa, hạt bay theo gió.
  - Zenith Books: cuốn sách mở bìa và tự lật trang, sóng âm của sách nói.
  - PhoneNest: điện thoại xoay trong "tổ" vòng sáng.
  - E-Commerce Mobile: các gian hàng nối vào điện thoại, kiện hàng bay ra tới điểm giao.
  - Personal Digital Workspace: đồ thị tri thức xoay quanh một lõi.
  Chuyển dự án bằng chặng đường ở dưới, nút mũi tên hoặc phím ← / →. Bộ lọc nền tảng vẫn giữ.
- Tài liệu dự án: đầu trang dùng cảnh 3D của dự án. "Chức năng theo vai trò" thành một khối lăng trụ, mỗi mặt là một vai trò, chọn vai trò để khối xoay (tự xoay khi đang xem). "Quyết định kỹ thuật" và "Thách thức" thành thẻ lật: mặt trước là quyết định hoặc thách thức, lật ra là lý do hoặc giải pháp.
- Kỹ năng: chọn một năng lực thì quả cầu tự xoay đưa nó ra trước, các năng lực liên quan sáng lên, năng lực khác mờ đi, có chấm sáng chạy dọc các đường nối và các "mặt trăng" màu của dự án chứng minh quay quanh nó.
- Kinh nghiệm: chuỗi xoắn DNA đảo chiều, mốc mới nhất ở trên cùng; tóm tắt năm cũng xếp từ năm mới nhất.

### Nội dung
- Không thêm thông tin mới. Chữ trên các trang lấy từ dữ liệu sẵn có; chỉ thêm nhãn giao diện (tên trạm, hướng dẫn thao tác). Hình trong các cảnh dự án là hình minh hoạ, không chứa chữ hay số liệu.

## v0.1.13 — Trang công khai phá cách: 3D, trình chiếu, xoắn DNA (15/12/2026)

### Thêm
- Đổi sáng/tối: nền mới lan ra thành vòng tròn từ đúng nút vừa bấm (khoảng 1 giây). Dùng View Transitions; trình duyệt chưa hỗ trợ hoặc bật giảm chuyển động thì đổi ngay.
- Nền trang công khai: bầu trời điểm sáng nối thành chòm, nghiêng nhẹ theo chuột.
- Tổng quan: chân dung và tên ở giữa một sân khấu 3D nghiêng theo chuột, hai bên là các thẻ bay lơ lửng (Tôi là ai, Đang tìm, Làm được gì, Con số, Dự án nổi bật, Đang làm, Công cụ, Liên hệ). Nhấn một thẻ để mở trình chiếu: thẻ phóng to thành slide, nhấn tiếp (hoặc →, Space, vuốt) để sang slide sau, ← để lùi, Esc để đóng.
- Dự án: vòng xoay 3D các thẻ dự án, kéo, cuộn ngang, phím mũi tên hoặc chấm để xoay; tự xoay cho tới khi người xem chạm vào. Nhấn thẻ phía trước để đọc tài liệu; bên dưới là điểm nổi bật, số liệu, công nghệ của dự án đang ở trước.
- Trang tài liệu dự án: sơ đồ tương tác thay cho khối chữ. Kiến trúc là các tầng xếp chồng 3D có một request chạy qua; cấu trúc thư mục là cây gập/mở; luồng xử lý tự chạy từng bước; vòng trạng thái có điểm chạy quanh; dữ liệu là các bong bóng theo nhóm, nhấn để xem bảng; API chia tab theo nhóm.
- Kỹ năng: quả cầu 3D 11 năng lực, kéo để xoay, đường nối giữa các năng lực dùng chung một dự án; nhấn một năng lực để xem tóm tắt, dự án chứng minh và công cụ. Công cụ chạy thành băng chuyền theo nhóm kèm số dự án dùng. Chứng chỉ là thẻ lật.
- Hành trình: sơ đồ xoắn kép DNA tự quay (quay nhanh hơn khi cuộn), mỗi mốc là một nút trên xoắn, thẻ thông tin lơ lửng hai bên. Có 2 chế độ: đều nhau hoặc theo thời gian thật; dòng "hôm nay"; tóm tắt từng năm bên dưới.
- Footer: tổng lượt truy cập và số người đang xem (cập nhật mỗi 15 giây). API mới `POST /api/public/visit`, `POST /api/public/leave`, bảng `site_stats` (migration V3).

### Quyền riêng tư
- Mỗi tab có một mã phiên ngẫu nhiên trong sessionStorage; một phiên chỉ được tính một lượt. Máy chủ không lưu IP, chỉ giữ trong bộ nhớ để giới hạn 30 lượt mới mỗi giờ cho một nguồn; "đang xem" là các phiên có tín hiệu trong 45 giây gần nhất.

### Nội dung
- Không thêm thông tin mới: mọi thẻ, slide, sơ đồ lấy từ dữ liệu sẵn có. Chỉ thêm nhãn giao diện. Số phiên bản ở số liệu dự án PDW cập nhật thành v0.1.13.

## v0.1.12 — Thoát sau khi nhập sai: hút vào một điểm, mở ra trang công khai (15/12/2026)

### Đổi
- Hết 5 giây cảnh báo: bỏ luồng sáng đỏ bùng ra giữa màn hình. Thay vào đó, code đỏ xoáy nhanh hơn nữa và bị hút vào một điểm ngay trước mắt (vòng code, dải code và cả bục), 4 góc đỏ tắt dần, sàn tối đi, chỉ còn một điểm sáng đỏ trắng giữa màn hình nền đen (khoảng 1,6 giây).
- Trang công khai mở ra từ chính điểm sáng đó: điểm sáng lóe nhẹ rồi nở thành vòng tròn, mép vòng ửng đỏ, bên trong là trang công khai, tới khi phủ kín màn hình (khoảng 1,1 giây).
- Ai bật chế độ giảm chuyển động trên máy thì bỏ qua hiệu ứng, chuyển thẳng về trang công khai.

## v0.1.11 — Cảnh báo khi nhập sai mật khẩu (14/12/2026)

### Thêm
- Nhập sai mật khẩu (hoặc bị chặn vì sai quá nhiều lần): mọi dòng code chuyển sang đỏ sáng, 4 góc màn hình sáng đỏ theo từng nhịp như cảnh báo mất máu. Nhịp và tốc độ quay tăng dần; sau 5 giây kể từ lần nhập sai cuối, code quay nhanh nhất (khoảng 12 lần bình thường), một luồng sáng đỏ bùng ra từ giữa màn hình rồi trang tự chuyển về trang công khai.
- Nhấp vào ô mật khẩu hoặc gõ phím trong ô thì cảnh báo dừng ngay, màu và tốc độ trở lại bình thường. Nhập sai lần nữa thì bắt đầu đếm lại 5 giây. Đóng ô (Esc, nhấp ra ngoài) không dừng cảnh báo.

## v0.1.10 — Ngẩng lên vẫn có code ở nửa dưới (14/12/2026)

### Sửa
- Đứng trên bục ngẩng lên thì nửa dưới màn hình đen: mặt sàn (trong suốt để có thể sụp và mờ đi) đôi khi được vẽ sau các dải code bên dưới đường chân trời và phủ màu sàn tối lên chúng. Thứ tự này phụ thuộc hướng camera, nên chỉ xảy ra khi ngẩng lên. Giờ sàn luôn được vẽ trước, các dải code luôn nằm trên.
- Các dải code bên dưới đường chân trời dày hơn ở sát chân trời (15 dải thay vì 9; 9 trên máy yếu), là chỗ mép dưới màn hình rơi vào khi ngẩng lên.

## v0.1.9 — Sửa thật lỗi mất nửa trên vòng code, hiện số phiên bản (14/12/2026)

### Sửa
- Cảnh nhìn từ trên cao mất code ở nửa trên: nguyên nhân là trong 3 giây ghép vòng, các vòng code nằm sát mặt sàn (cùng độ cao y = 0) nên mặt sàn che mất một phần mỗi vòng, tùy góc camera mà mất gần trọn nửa trên. Lỗi này có từ v0.1.5; các bản v0.1.7 và v0.1.8 chưa sửa đúng chỗ này. Giờ các vòng được đặt cao hơn sàn ngay từ khung hình đầu tiên, nhìn từ trên thấy trọn vòng tròn.
- Trình duyệt giữ trang cũ sau khi cập nhật: nginx gửi `Cache-Control: no-cache` cho `index.html` (file trong `/assets/` có mã băm trong tên nên vẫn được cache lâu). Sau khi build lại, tải lại trang là thấy bản mới.

### Thêm
- Góc phải dưới trang mở khóa có số phiên bản rất mờ (ví dụ `v0.1.9`) để biết đang chạy bản nào.

## v0.1.8 — Phần dưới tầm nhìn có code, trả lại cảnh nhìn từ trên như v0.1.6 (14/12/2026)

### Đổi
- Bỏ lớp code phủ sàn của v0.1.7 (nhìn từ trên cao bị rối). Cảnh mở đầu trở lại như v0.1.6: chỉ có các vòng code bay vào quanh bục.

### Sửa
- Đứng trên bục, nửa dưới màn hình vẫn đen: thêm 9 dải code (6 trên máy yếu) bên dưới đường chân trời, dựng nghiêng quay mặt về phía người đứng, từ sát chân trời xuống gần mép bục và luôn nằm trên mặt sàn. Nhìn thẳng, ngẩng lên hay cúi xuống đều có code tới mép dưới màn hình. Các dải này chỉ hiện khi camera đã hạ xuống, không xuất hiện ở cảnh nhìn từ trên.
- Giữ vòm code phía trên của v0.1.7.

## v0.1.7 — Code phủ kín mọi hướng nhìn ở trang mở khóa (14/12/2026, sàn code đã bỏ ở v0.1.8)

### Sửa
- Cảnh mở đầu nhìn từ trên cao: trước đó chỉ có các vòng quanh bục nên mép màn hình (nhất là nửa trên trên màn hình rộng) còn đen. Giờ cả mặt sàn là các vòng code đồng tâm, hiện dần trong 3 giây đầu, phủ kín màn hình.
- Đứng trên bục ngẩng lên thì nửa dưới màn hình trống: thêm vòm code phía trên (14 dải, 9 trên máy yếu) từ sát chân trời lên gần đỉnh đầu, cộng với sàn code. Nhìn lên, nhìn xuống hay sang hai bên đều có code từ mép trên tới mép dưới.
- Sàn code và vòm biến mất cùng mặt sàn khi mở khóa đúng. Thêm 18 lượt vẽ mỗi khung hình (sàn gộp thành 4 khối theo màu), không ảnh hưởng đáng kể tới độ mượt.

## v0.1.6 — Trang mở khóa mượt hơn, dày code hơn (14/12/2026)

### Đổi
- Đứng trên bục thấy code ở mọi hướng: thêm các dải code đứng sát quanh bục (phía dưới tầm mắt) và trên đầu, tường code xa ở đường chân trời, 24 vòng code (16 trên máy yếu) chia ba tầng thấp, ngang mắt, trên cao. Ngẩng lên được nhiều hơn (khoảng 30°) để nhìn tầng trên.
- Chữ trên các dải giữ đúng tỉ lệ (trước đó bị bóp ngang ở tường xa và vòng xoáy).
- Khi chưa đặt mật khẩu hoặc không kết nối được API, trang mở khóa hiện một khung nhỏ ở đáy màn hình kèm lệnh cần chạy. Bình thường vẫn không có chữ nào.

### Sửa
- Giật khi chạy: khử răng cưa chuyển vào bước hậu kỳ (MSAA 4x thay vì khử răng cưa của canvas, vốn bị bỏ phí khi có bloom), bóng của bục chỉ vẽ một lần cho tới lúc sụp, độ phân giải tối đa 1.25x, tự hạ từng bước nếu máy không giữ được khoảng 45 khung hình/giây, bớt cấp phát bộ nhớ mỗi khung hình. Chữ ít nhấp nháy khi xoay (lọc dị hướng 8x).

## v0.1.5 — Trang mở khóa 3D, mật khẩu thật (13/12/2026)

### Thêm
- Trang `/unlock` thay cho trang đăng nhập demo. Không có ô nhập nào lúc đầu:
  1. Nhìn từ trên cao, các đoạn code xanh lá, đỏ, trắng, đen bay vào ghép thành 12 vòng quanh một bục đen xám (khoảng 3 giây).
  2. Vòng khép kín và sáng lên, camera lao xuống tâm và dừng ngang tầm mắt người đứng trên bục (góc nhìn thứ nhất).
  3. Rê chuột để nhìn quanh: khoảng 35° hai bên, ngẩng lên một chút, cúi xuống thấy bục dưới chân. Xa hơn là các tường dòng code.
  4. **Nhấp đúp** mới hiện ô mật khẩu (điện thoại: chạm hai lần; bàn phím: Enter). Nhấp một lần hay nhấp ra ngoài thì ô ẩn đi, cảnh vẫn chạy. Mỗi ký tự gõ vào thắp sáng một vòng.
  5. Sai: các vòng trong chuyển đỏ và rung, ô nhập lắc, báo số lần còn lại hoặc thời gian phải chờ.
  6. Đúng: bục nứt thành 36 mảnh và rơi, mặt sàn biến mất, các vòng code xoay sang những trục khác nhau, bạn rơi vào vòng xoáy code tới điểm sáng ở đáy, rồi Workspace hiện ra.
  - Nhấp đúp trong lúc mở đầu để bỏ qua. Bật "giảm chuyển động" trong hệ điều hành thì bỏ phần mở đầu và chuyển cảnh.
  - Three.js chỉ tải khi vào `/unlock` (khoảng 140 KB gzip), không làm chậm trang công khai.
- API: xác thực thật cho chủ workspace (`/api/auth/status`, `/unlock`, `/lock`, `/password`). Một mật khẩu duy nhất, không tên đăng nhập. Argon2id; cookie phiên HttpOnly, SameSite=Strict; tự khóa sau 30 phút không thao tác hoặc 12 giờ; sai 5 lần thì chờ 30 giây, gấp đôi mỗi lần sai tiếp (tối đa 15 phút).
- Khôi phục mật khẩu: 10 mã dùng một lần, gõ vào chính ô mật khẩu. Vào bằng mã khôi phục thì phải đặt mật khẩu mới ngay và nhận bộ mã mới. Lệnh trên máy chủ: `set-password` (đặt lần đầu) và `reset-password` (tạo mật khẩu ngẫu nhiên). Xem `docs/SETUP.md` mục 3.1.
- Cài đặt → **Mật khẩu mở khóa**: đổi mật khẩu, nhận bộ mã khôi phục mới.
- Migration `V2__owner_auth.sql` (bảng `owner_auth`, `recovery_code`).

### Đổi
- Workspace (`/w`) hỏi API trước khi hiện; chưa mở khóa thì chuyển về `/unlock`. Menu tài khoản: "Đăng xuất" thành "Khóa workspace". `/login` chuyển sang `/unlock`.
- Mọi API (trừ health và mở khóa) cần phiên đã mở khóa, kể cả Tin tức.
- `npm run dev` không có API thì không vào được workspace. Chỉ sửa giao diện: `VITE_DEMO_AUTH=1 npm run dev`. Bản xem trước một file (`build:preview`) vẫn mở bằng mật khẩu bất kỳ vì không có máy chủ.

### Sửa
- API v0.1.3–v0.1.4 không khởi động được: `NewsController` có hai constructor mà không đánh dấu cái nào Spring dùng. Đã thêm `@Autowired`.

## v0.1.4 — Sửa sau khi chạy thử v0.1.3 (13/12/2026)

### Sửa
- Ảnh chân dung: xuất lại từ ảnh gốc 2048 px (960×1280, WebP chất lượng 90) nên không còn vỡ nét. Ô ảnh ở Tổng quan nhỏ lại (chỉ cao bằng ô giới thiệu đầu trang); ở Giới thiệu ảnh rộng tối đa 320 px. Ảnh căn theo đỉnh đầu, có thêm khoảng trống phía trên nên không còn cắt tóc.
- Trang Dự án: bấm lọc liên tục không còn làm mất danh sách. Lưới dự án được dựng lại mỗi lần đổi bộ lọc, thẻ dự án không còn phụ thuộc vào animation của phần tử cha.
- Trang Kỹ năng: bỏ vùng sáng theo chuột ở bảng năng lực × dự án (bị cột cố định che mất một phần). Cột tên năng lực đổi màu cùng hàng khi rê chuột.

### Đổi
- Giới thiệu viết lại theo giọng nghiêm túc, bỏ kiểu "tôi thích...". Tiêu đề mục: Thông tin cá nhân, Nguyên tắc làm việc, Lĩnh vực chuyên môn, Mục tiêu nghề nghiệp.
- PhoneNest có bản chạy thật tại https://phonenest.io.vn: nút "Mở bản chạy thật", số "2 sản phẩm đang chạy thật".
- Khoá lưu trình duyệt `pdw-ws-v6` để link PhoneNest mới tự hiện.

## v0.1.3 — Làm lại hồ sơ công khai, thêm Tin tức (13/12/2026)

### Hồ sơ công khai (thiết kế lại toàn bộ)
- Tab theo cấu trúc CV xin việc: **Tổng quan · Giới thiệu · Dự án · Kỹ năng · Học vấn & Kinh nghiệm**. Bỏ "Bài viết", ẩn "Kiến thức kỹ thuật", bỏ trang Liên hệ riêng (`/writing`, `/knowledge` về trang chủ; `/contact` mở khung liên hệ; `/experience` chuyển sang `/journey`).
- Bố cục Bento Grid (CSS grid-template-areas, 4 mốc 560/820/1120 px), chạy tốt từ 360 px đến màn rộng.
- Animation bằng thư viện `motion`: chữ tên hiện dần, thẻ hiện khi cuộn, đếm số, đèn chiếu theo chuột trên thẻ, tab trượt, chuyển trang, băng chuyền công nghệ. Tôn trọng tuỳ chọn "giảm chuyển động" của hệ điều hành.
- Ảnh chân dung (ảnh mờ chuyển động trên nền trắng) đặt ở ô lớn cạnh tên: ba "lớp phơi sáng" hội tụ khi tải, nghiêng theo chuột, trôi khi cuộn. Ảnh đã cắt bỏ watermark, nén WebP.
- Nội dung viết lại theo kiểu hồ sơ chuyên nghiệp: Tôi là ai / Tôi muốn gì / Tôi làm được gì. Trang công khai không còn nhắc làm một mình hay làm nhóm, trừ phần "Bối cảnh" trong từng trang dự án.
- Giới thiệu: đoạn mở, thông tin nhanh, 5 nguyên tắc làm việc (mỗi nguyên tắc dẫn tới dự án chứng minh), mục tiêu, sở thích kỹ thuật.
- Dự án: mỗi dự án là một trang tài liệu (mục lục bám theo cuộn): tổng quan, bối cảnh, vai trò, kiến trúc theo lớp, cây thư mục, module, nhóm dữ liệu, luồng nghiệp vụ, trạng thái, API tiêu biểu, bảo mật, chất lượng, quyết định kỹ thuật, khó khăn, hướng tiếp. Không công bố mã nguồn.
- Kỹ năng: 11 năng lực kỹ sư (thiết kế hệ thống, dữ liệu, API, bảo mật, kiểm thử, DevOps, UX...) có bằng chứng từ dự án, ma trận năng lực × dự án, bộ công cụ, chứng chỉ.
- Học vấn & Kinh nghiệm: trục thời gian thu phóng Năm/Quý/Tháng (thanh trượt, nút +/−, Ctrl + cuộn, chụm 2 ngón, kéo), mốc quan trọng nổi bật, thẻ tóm tắt từng năm.
- Nút liên hệ nổi góc phải dưới (chỉ ở trang công khai): email, điện thoại, GitHub (sao chép một chạm), soạn thư nhanh.
- Thêm: chứng chỉ **Google UX Design Professional Certificate** (Coursera, 23/10/2026, có link xác minh) và **học bổng khuyến khích học tập HKII 2025–2026 (30%)**. Chứng chỉ B1 có mốc 11/2025 (học và thi 06/2025).

### Tin tức (sau đăng nhập)
- Thay "Tin tức & Research" dữ liệu mẫu bằng tin thật từ RSS: VnExpress, Tuổi Trẻ, Thanh Niên, Dân trí, VietnamPlus, VnExpress International, BBC, The Guardian, NPR, Al Jazeera.
- Chọn chủ đề, lọc nguồn, Việt Nam / Quốc tế, tìm kiếm không cần dấu, đọc toàn văn trong app, tóm tắt **Tiếng Việt** hoặc **English**, ghi chú, đọc sau, lưu vào Garden.
- Tóm tắt dùng Gemini khi có `GEMINI_API_KEY` (tự chuyển model dự phòng); không có khoá thì dùng tóm tắt trích xuất (chọn câu quan trọng, không dịch).
- `services/intel`: module `app/news` (`GET /news/sources`, `GET /news`, `GET /news/article`, `POST /news/summarize`), chống SSRF bằng danh sách tên miền cho phép và kiểm tra từng lần chuyển hướng. Thêm `httpx`, `trafilatura`.
- `services/api`: `NewsController` chuyển tiếp `/api/news/**` sang intel, chỉ cho qua tham số đã biết.
- Docker: intel thêm mạng `egress` để ra Internet đọc RSS; vẫn không publish cổng.

### Khác
- Khoá lưu trình duyệt `pdw-ws-v5`. Favicon. Thư viện mới `motion`.
- Test: intel 15 test (13 mới cho tin tức), API thêm `NewsControllerTest`.

## v0.1.2 — Bổ sung thông tin thật (03/12/2026)

### Thêm
- Dự án **PhoneNest** (đồ án Lập trình WWW, Nhóm 10, NHUTDOAN là nhóm trưởng): mô tả, vai trò, stack, tính năng, quyết định kỹ thuật, sơ đồ kiến trúc, repo N10_WWW_Project.
- Học vấn: hệ Kỹ sư, 2023 – 2028 (dự kiến). Chứng chỉ ngoại ngữ B1 theo Khung năng lực ngoại ngữ 6 bậc dùng cho Việt Nam (hiện ở Giới thiệu, Kinh nghiệm & Học vấn, CV).
- Địa điểm: TP. Hồ Chí Minh.
- Zenith Books: link chạy thật zenithbooks.io.vn.

### Đổi
- Vai trò: Zenith Books và Lucent làm một mình; Commerce là nhóm 2 người.
- Ngày bắt đầu: Zenith 04/2026, Commerce 10/2026, Lucent 11/2026, PhoneNest 10/2026 (ngày chỉ biết tháng hiện dạng MM/YYYY).
- Trạng thái: Zenith và Commerce hoàn thành, Lucent đang làm.
- Khoá lưu trình duyệt đổi thành `pdw-ws-v4` để dữ liệu mới tự hiện.

## v0.1.1 — Dữ liệu thật và song ngữ (03/12/2026)

### Đổi
- Toàn bộ dữ liệu mẫu được thay bằng dữ liệu thật của NHUTDOAN: hồ sơ (Nguyễn Nhựt Đoàn, sinh viên năm 4 Kỹ thuật phần mềm, ĐH Công nghiệp TP.HCM), liên hệ (GitHub, email, điện thoại) và 5 dự án (Personal Digital Workspace, Zenith Books, Commerce Platform mobile, Lucent, Bán vé tàu). Nguồn từng thông tin: `docs/DATA-SOURCES.md`.
- Ghi chú, nhật ký, tin tuyển dụng, bài báo, file Studio, hoạt động: để trống (không còn dữ liệu mẫu).
- Sơ đồ kiến trúc vẽ lại theo tài liệu thật (Zenith theo DEPLOY.md, Commerce theo docs nhóm, PDW theo docker-compose). Bỏ sơ đồ cũ không có nguồn.
- Tên hiển thị "Lion" đổi thành NHUTDOAN trong giao diện và tài liệu. File sao lưu xuất ra mang mã `nhutdoan-pdw`, vẫn nhập được file `lion-pdw` cũ.
- Khoá lưu trình duyệt mới (`pdw-ws-v3`, `pdw-ui-v3`) để dữ liệu mẫu cũ không hiện lại. "Đặt lại dữ liệu mẫu" đổi thành "Khôi phục dữ liệu gốc".
- Dòng thời gian dự án vẽ được dự án chưa rõ ngày bắt đầu (hiện mốc ở ngày cập nhật).

### Thêm
- Song ngữ Việt–Anh: nút VI/EN ở thanh trên cùng (công khai và workspace), ô chọn ngôn ngữ trong Cài đặt, lưu lựa chọn trong trình duyệt. Đã dịch: toàn bộ trang công khai, khung workspace, điều hướng, command palette, AI panel, Home, Cài đặt, Hồ sơ, trang kế hoạch module, nhãn trạng thái, ngày giờ. Nội dung dự án và CV có bản tiếng Anh riêng.
- Liên kết loại điện thoại (`tel:`).
- `docs/DATA-SOURCES.md`.

### Chưa làm
- Dịch các trang workspace còn lại (chi tiết dự án, Career, Garden, Graph, Nhật ký, Tin tức, Studio, File Lab, Sandbox, AI Lab, Kết nối, Thư viện, Hoạt động): bản vá tiếp theo.

## v0.1.0 — Nền tảng (03/12/2026)

Bản đầu tiên sau v0.0.1. Dựng khung cho cả nền tảng; chưa có nghiệp vụ mới. Mọi module cũ vẫn chạy như trước.

### Thêm
- Monorepo: `apps/web`, `services/api`, `services/intel`, `docs/`.
- `services/api` (Spring Boot 4.2, Java 21): `GET /api/health` kiểm tra database, pgvector, Redis, Intel; trả 503 nếu một dịch vụ lỗi. Flyway migration `V1__init` bật extension `vector`, tạo bảng `app_meta`.
- `services/intel` (FastAPI): `GET /health`, tắt trang docs tự sinh.
- `docker-compose.yml`: db (PostgreSQL 16 + pgvector), redis, intel, api, web (nginx). db/redis/intel chỉ ở mạng `internal`, không có cổng ra máy host.
- Web: nhóm điều hướng mới Engineering (Dự án, Repository Intelligence, AI Lab, Data Intelligence) và Cá nhân (Career, Hồ sơ, Nhật ký, Tin tức); trang kế hoạch cho Repository Intelligence, Data Intelligence, Security; panel "Dịch vụ backend" trong Cài đặt; hiện số version.
- Vite dev server proxy `/api` sang `localhost:8080`.
- `docs/`: use case, kiến trúc, mô hình dữ liệu dự kiến, threat model nháp, ADR-001 chọn stack, ROADMAP.
- `docs/SETUP.md`: hướng dẫn cài đặt và chạy (Docker, IntelliJ, VS Code); run config IntelliJ `services/api/.run/`, cấu hình VS Code `.vscode/` (debug Intel, tasks).
- Test: 2 test JUnit (health), 2 test pytest (intel).

### Đổi
- Tên package web: `pdw-web`. AI Assistant đổi tên hiển thị thành AI Lab. Mô tả trạng thái module ghi rõ version sẽ phát triển tiếp.
- Spring Boot 4.2.0 thay vì 3.x như lộ trình ban đầu ghi, vì 4.2.0 là bản mới nhất lúc bắt đầu.

### Giữ nguyên
- Career, Tin tức, Nhật ký, Garden, Graph, Studio, File Lab, Sandbox, portfolio công khai, đăng nhập demo, dữ liệu localStorage.
