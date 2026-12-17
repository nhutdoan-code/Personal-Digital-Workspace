# Kiểm tra v0.4.0

Cập nhật: giải nén đè thư mục cũ. Nếu đang mở dự án bằng VS Code thì đóng lại trước khi giải nén.

Thêm vào `.env` (xem mẫu trong `.env.example`):
- `GITHUB_TOKEN_PERSONAL_WORKSPACE=...`: tạo một fine-grained token trên GitHub (Settings → Developer settings → Fine-grained tokens). Chọn "Only select repositories" và chọn repo của project. Ở Repository permissions, đặt Contents = Read and write. Tên biến là `GITHUB_TOKEN_` cộng mã project viết hoa, dấu `-` đổi thành `_`. Có thể dùng một `GITHUB_TOKEN=` chung cho mọi project.
- `PDW_GIT_EMAIL=`: email GitHub của anh, để GitHub gắn commit vào tài khoản.

Sau đó chạy `docker compose up -d --build` (API tự chạy migration V7), rồi tải lại trang. Footer phải ghi `v0.4.0`.

1. **Key cũ không hỏi tên:** mời một cộng tác viên mới và vào bằng key ở cửa sổ ẩn danh. Lần đầu có ô "Tên của bạn". Thoát ra, dán lại key: không còn ô tên mà vào thẳng. Nếu tên đã ghi khác tên lúc mời, trang **Truy cập** hiện "Người dùng: <tên>" dưới lời mời đó.
2. **Tài liệu:** mở project, thẻ **Tài liệu** → **Thư mục**, chọn thư mục `docs` của repo trên máy. README và từng file `.md` hiện thành trang đọc được, và sơ đồ được vẽ.
3. **Nối repo:** thẻ **Code** → dán `https://github.com/<anh>/<repo>` → **Nối repo**. Cây thư mục hiện ra; mở một file để xem. Nếu báo thiếu token thì xem lại bước `.env` ở trên.
4. **Bàn làm việc:** giao một task cho cộng tác viên (thẻ Tasks). Ở cửa sổ của cộng tác viên, vào thẻ **Code**, bấm **Bắt đầu** ở task đó: nhánh `task/...` được tạo và mở ra. Chọn nhánh `main` thì thấy nhãn "chỉ xem".
5. **Sửa cùng lúc:** chủ mở cùng nhánh đó và cùng một file. Gõ ở hai cửa sổ: chữ hiện ngay bên kia, và mỗi người có con trỏ màu kèm tên.
6. **Commit:** ở cửa sổ cộng tác viên, ghi tiêu đề → **Commit và đẩy lên GitHub**. Trên GitHub, nhánh task có commit mang tên cộng tác viên, và cuối mô tả có dòng `Co-authored-by` của anh.
7. **Gộp:** cửa sổ chủ → chọn nhánh task → **Gộp vào main**. Trên GitHub, `main` có thay đổi.
8. **VS Code:** bấm **VS Code**, chạy các lệnh hiện ra trên máy, sửa một file rồi `git push`. Quay lại web, bấm **Kéo về**: thấy thay đổi. Nếu cùng lúc trên web có bản nháp sửa đúng file đó thì khi commit sẽ báo xung đột.
9. **Thử vượt quyền:** cộng tác viên không thấy nút Nối repo hay Gộp, và không sửa được `main`. Ở trang Truy cập, lọc "Chỉ việc bị chặn" để xem các lần bị chặn.
10. Trên điện thoại: thẻ Code xếp thành một cột (nhánh, bàn làm việc, cây file, trình soạn, commit, nhật ký).

## Kiểm tra v0.3.1 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build` (API tự chạy migration V6), tải lại trang. Footer phải ghi `v0.3.1`.

1. Màn hình rộng (laptop/desktop): mở **Hồ sơ**, **Cài đặt**, **Hoạt động**, **Kết nối**, **Truy cập**, **Data Intelligence**: nội dung trải ngang và căn giữa, không còn một bên trống.
2. Mở một project, thẻ **Tổng quan**: các mục là thẻ hai cột. Thẻ **Tài liệu**: bấm **Trang mới** → "Sơ đồ (Mermaid)". Bên phải phần xem trước hiện sơ đồ hai ô nối bằng mũi tên. Đổi tên trang, sửa chữ trong khối `mermaid`: sơ đồ vẽ lại.
3. Thẻ **Thảo luận**: bấm một task ở cột trái, viết bình luận: bình luận gắn đúng task đó. Bấm "Tất cả": thấy mọi bình luận.
4. **Mời cộng tác**: có ô "Email GitHub (không bắt buộc)". Ghi sai định dạng thì báo lỗi; để trống vẫn tạo được key. Danh sách lời mời hiện email dưới tên.
5. Vào bằng key ở cửa sổ ẩn danh: không gian cộng tác viên có thẻ **Tài liệu** (chỉ xem, có ô tìm và mục lục); thẻ Công cụ dùng hết chiều ngang. Trên điện thoại, danh sách trang tài liệu và chủ đề thảo luận là một hàng cuộn ngang.
6. Trang công khai: dự án vẫn hiện như cũ, không có trang tài liệu nội bộ.

## Kiểm tra v0.3.0 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build` (API tự chạy migration V5; lời mời khách cũ bị thu hồi), tải lại trang. Footer phải ghi `v0.3.0`.

Nếu lần build trước báo lỗi ở `src/pages/guest/Guest.tsx`: đó là file cũ của v0.2.0 còn sót khi giải nén đè. Gói v0.3.0 mới đã có file thay thế rỗng cho `Guest.tsx` và `GuestController.java`, nên chỉ cần giải nén đè lại rồi build.

1. Mở khoá workspace, vào **Dự án**. Có khung "Dự án đang nằm trong trình duyệt này". Bấm **Chuyển lên máy chủ** → **Tải bản sao lưu và chuyển**: trình duyệt tải về file `pdw-du-an-truoc-khi-chuyen-….json`, khung biến mất, góc trên ghi "Dự án trên máy chủ". Mở workspace ở trình duyệt khác: thấy đúng các dự án đó.
2. Mở một project, thẻ **Tasks**: thêm một task. Bấm **Mời cộng tác**: ghi tên (ví dụ "Thử"), project đã chọn sẵn, bấm **Tạo key**, chép lời nhắn.
3. Mở cửa sổ ẩn danh, vào đường dẫn trong lời nhắn (`/unlock?collab`): hiện thẻ "Cộng tác viên". Dán key, ghi tên, đánh dấu ô xác nhận, bấm **Vào project**. Phải vào không gian chỉ có project đó. Gõ `/w` trên thanh địa chỉ: bị đưa về `/c`.
4. Ở không gian cộng tác viên: nhận một task rồi đổi sang "Đang làm"; viết một bình luận; gửi một file; vào **Công cụ**, mở một file Excel hoặc CSV, xem thống kê, nhóm, lọc, xuất lại Excel.
5. Quay lại cửa sổ của chủ: task hiện người nhận, thẻ **Thảo luận** có bình luận, **Files** có file. Vào **Truy cập**: nhật ký có từng việc ở bước 4 kèm tên đã nhập; bấm **CSV** để tải nhật ký.
6. Thử vượt quyền: ở cửa sổ ẩn danh, dán key vào thẻ "Chủ workspace" (ô mật khẩu): được chuyển sang thẻ cộng tác viên, không bị tính sai mật khẩu. Ở trang Truy cập, đánh dấu "Chỉ việc bị chặn / lỗi" để xem các lần bị chặn.
7. Bấm **Thu hồi** lời mời: cửa sổ ẩn danh tải lại trang thì bị đưa ra trang mở khoá; dán lại key thì báo không đúng.
8. Trang công khai vẫn hiện đủ dự án như trước; đổi mô tả một dự án công khai trong workspace rồi tải lại trang công khai: thấy mô tả mới.

## Kiểm tra v0.2.0 (giữ lại, đã thay bằng v0.3.0)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build` (API tự chạy migration V4), tải lại trang. Footer phải ghi `v0.2.0`.

1. Mở khoá workspace, vào **Hệ thống → Truy cập**. Bấm **Mời khách**, ghi "Thử", chọn 1 project, hiệu lực 1 ngày, bấm **Tạo key**. Key hiện một lần; bấm "Chép lời nhắn kèm key".
2. Mở một cửa sổ ẩn danh, vào `/unlock`, dán key vào ô mật khẩu. Phải vào trang khách "Xin chào, Thử" với đúng project đã chọn. Thử gõ `/w` trên thanh địa chỉ: bị đưa về trang khách.
3. Quay lại cửa sổ của chủ, bấm **Tải lại**: lời mời có "Đã dùng 1". Nhật ký có dòng "Khách vào".
4. Bấm **Thu hồi**. Ở cửa sổ ẩn danh, tải lại trang: khách bị đưa ra trang mở khoá; dán lại key: báo sai.
5. Dán một key bịa (ví dụ `PDWG-00000-00000-00000-00000`) vài lần: bị chặn tạm thời, nhưng mật khẩu chủ vẫn mở được bình thường.

## Kiểm tra v0.1.20 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build`, tải lại trang. Góc phải dưới `/unlock` và footer phải ghi `v0.1.20`.

1. Trang công khai: không còn nút sáng/tối, mọi trang đều tối kể cả khi máy đang để giao diện sáng. Vào workspace: nút sáng/tối vẫn dùng được.
2. Điện thoại, trang Dự án: mỗi cảnh 3D đứng yên chiếm cả màn hình khi cuộn qua, tàu chạy, sách lật, hạt bay... Các điểm nổi bật hiện dần ở dưới cảnh, sau đó là thông tin đầy đủ và nút "Đọc tài liệu".
3. Máy tính bảng dựng đứng: giống điện thoại. Xoay ngang: giống máy tính.
4. Điện thoại, Tổng quan: có hệ hành tinh quay; kéo để xoay, chạm một hành tinh để mở chủ đề.

## Kiểm tra v0.1.19 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build`, tải lại trang. Góc phải dưới `/unlock` và footer phải ghi `v0.1.19`.

1. Dự án, dùng chuột có nút lăn: lăn từng nấc qua mỗi câu chuyện. Cảnh trôi liền mạch, không khựng giữa các nấc, không có đoạn lăn mà cảnh đứng yên.
2. Bán vé tàu: đầu máy diesel sơn đỏ trắng xanh có kính chắn gió hai tấm, đèn, lưỡi gạt, móc nối; kéo 4 toa khách. Không còn cột và dây điện phía trên ray, thay bằng cột điện báo bằng gỗ.
3. Zenith Books: dải ruy băng nằm sát gáy sách, không che chữ. Chữ tiếng Việt trên trang có dấu đúng chỗ (ví dụ "tuyến", "nghĩa"). Đổi sang English rồi về Tiếng Việt để xem lại.
4. Lucent: cuối câu chuyện hạt bay ngang sang phải rồi ra khỏi khung, không có hạt lao vào màn hình.
5. Personal Digital Workspace: bàn làm việc có màn hình chạy chính website (tự đổi VI/EN), laptop hiện danh sách 5 dịch vụ, máy chủ mini lên đèn từng dịch vụ, sổ danh sách kiểm tra được đánh dấu; cuối cùng máy quay tiến vào màn hình. Thử cả sáng và tối (tối: đèn bàn và màn hình chiếu sáng mặt bàn).
6. Điện thoại và bàn di: cuộn như cũ (không bị cuộn quán tính).

## Kiểm tra v0.1.18 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build`, tải lại trang. Góc phải dưới `/unlock` và footer phải ghi `v0.1.18`.

1. Mở trang Dự án: trang hiện ngay, không khựng. Cuộn tới đâu cảnh dựng tới đó (cảnh hiện mờ dần trong khoảng nửa giây).
2. E-Commerce Mobile: nhìn kỹ đế gỗ và mặt đường khi cuộn: không còn sọc nhấp nháy.
3. Bán vé tàu: hai bên đường ray không còn các hạt trắng.
4. PhoneNest: bàn trưng bày với hàng điện thoại trên giá mica, cáp chống trộm, thẻ thông tin. Máy ở giữa nhấc lên, khoe mặt lưng, xoay lại, mở khoá vào giao diện cửa hàng và cuộn.
5. Lucent: cuối câu chuyện các hạt bay lên như dù (chùm lông ở trên), nghiêng theo gió; nhiều hạt lướt qua sát màn hình.
6. Bấm nút sáng/tối khi đang xem một cảnh: cảnh mờ đi rồi hiện lại với màu hợp nền (sáng: gỗ nhạt, bàn trắng; tối: gỗ trầm, đèn ấm).
7. Trên máy tính: các góc, khe và chỗ vật chạm mặt bàn có bóng tối nhẹ (bóng tiếp xúc).

## Kiểm tra v0.1.17 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build`, tải lại trang. Góc phải dưới `/unlock` và footer phải ghi `v0.1.17`.

1. Dự án (máy tính): cuộn chậm qua từng dự án, thử cả giao diện sáng và tối.
2. Bán vé tàu: đoàn tàu 5 toa có mũi kính, cửa, dải màu, giá chuyển hướng và bánh quay; đường ray có tà vẹt, đá, cột điện và dây. Giao diện tối: đèn pha chiếu sáng đường.
3. Lucent: khối đất cắt ngang thấy các tầng đất và rễ; lá răng cưa xoè ra, thân vươn lên, hoa nở rồi thành quả cầu hạt, cuối cùng hạt bay về phía người xem.
4. Zenith Books: sách bìa da mạ vàng rơi xuống bàn gỗ, mở bìa (giấy lót vân đá), lật 3 tờ cong như giấy thật, nội dung in trên trang; cuối cùng máy quay sà vào trang cuối.
5. PhoneNest: điện thoại nằm trong tổ chim, nâng lên cho thấy mặt lưng và cụm 3 ống kính, xoay ra mặt trước, màn hình khởi động rồi cuộn giao diện cửa hàng.
6. E-Commerce Mobile: mô hình thành phố trên đế gỗ lên đèn dần, xe giao hàng chạy, tin nhắn bay thành vòng sáng; cuối cùng máy quay hạ xuống giữa phố.
7. Personal Digital Workspace: tủ rack mở cửa, 5 máy chủ (web, api, intel, db, redis) sáng đèn, cáp mạng có xung dữ liệu; máy chủ api trượt ra, mở nắp, thấy quạt, tản nhiệt CPU, RAM.
8. Ghi chú hiện đúng lúc và có đường dẫn chỉ vào chi tiết trên cảnh. Đổi ngôn ngữ: chữ in trên sách và màn hình điện thoại đổi theo.
9. Điện thoại: cảnh vẫn chạy (bản nhẹ hơn), thông tin nằm bên dưới.

## Kiểm tra v0.1.16 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build`, tải lại trang. Góc phải dưới `/unlock` và footer phải ghi `v0.1.16`.

1. Tổng quan (máy tính): ảnh nhỏ bên trái, tên vừa phải, các hành tinh quay quanh lõi sáng.
2. Nhấn một hành tinh: ảnh trượt ra bên trái, hệ hành tinh dời sang trái, hành tinh được chọn lớn lên và có tia sáng nối tới từng mục bên phải. Thử ← → và Esc.
3. Dự án: cuộn chậm qua dự án bán vé tàu. Tàu xuất hiện ở góc trên bên trái, to dần, rồi lao ra góc dưới bên phải; các ghi chú hiện dần và bám theo toa.
4. Cuộn qua 5 dự án còn lại: bồ công anh mọc rồi thổi hạt, sách bay tới và lật trang, điện thoại xoay mặt, khu phố gian hàng, đồ thị bay xuyên qua.
5. Điện thoại: tổng quan là ảnh nhỏ cạnh tên; nhấn một chủ đề thì nội dung mở ngay trong trang, có dải hành tinh để đổi chủ đề.

## Kiểm tra v0.1.15 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build`, tải lại trang. Góc phải dưới `/unlock` và footer phải ghi `v0.1.15`.

1. Tổng quan (máy tính): ảnh đầy đủ bên trái, tên vừa phải trên một dòng, các hành tinh quay quanh lõi sáng bên phải.
2. Nhấn một hành tinh: trang đọc mở ra từ chỗ bấm, mục lục bên trái. Bấm nút có tên phần kế tiếp hoặc → để sang, Esc để đóng.
3. Giới thiệu: một trang cuộn liền, ảnh và thông tin đứng yên bên trái, không còn thẻ.
4. Dự án: cuộn qua 6 dự án, mỗi dự án đầy màn hình. Tàu chạy chéo màn hình trên đường ray tự vẽ; bồ công anh mọc từ hạt; sách lật trang. Mục lục mảnh ở mép phải.
5. Thử lọc Web / Mobile, và mở "Đọc tài liệu" của một dự án.
6. Điện thoại: tổng quan là ảnh nhỏ cạnh tên và danh sách; dự án có hình ở trên, thông tin ở dưới.

## Kiểm tra v0.1.14 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build`, tải lại trang. Góc phải dưới `/unlock` và footer phải ghi `v0.1.14`.

1. Tổng quan (máy tính): tên nằm trên một dòng. Các hành tinh quay quanh ảnh; kéo để xoay; rê chuột vào một hành tinh thì quỹ đạo dừng và có tia nối.
2. Nhấn một hành tinh: màn hình mở ra từ chỗ bấm, sao kéo vệt, nội dung bay ra. Nhấn khoảng trống hoặc → để sang phần sau, Esc để quay về.
3. Giới thiệu: cuộn từ từ, mỗi trạm tiến lại, dừng để đọc rồi lướt qua. Bấm tên trạm ở thanh bên trái để nhảy tới.
4. Dự án: thông tin và cảnh 3D cùng trên một màn hình. Bấm từng dự án ở chặng đường dưới cùng, xem đủ 6 cảnh (tàu, bồ công anh, sách, điện thoại, kiện hàng, đồ thị). Thử lọc Web / Mobile.
5. Tài liệu một dự án: khối vai trò xoay khi chọn vai trò; thẻ quyết định lật khi nhấn.
6. Kỹ năng: chọn một năng lực, quả cầu tự xoay đưa nó ra trước.
7. Kinh nghiệm: mốc mới nhất ở trên cùng.
8. Điện thoại: tổng quan là chòm sao dọc; trang dự án có cảnh ở trên, thông tin ở dưới.

## Kiểm tra v0.1.13 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build` (API tự chạy migration V3), tải lại trang. Góc phải dưới `/unlock` phải ghi `v0.1.13`.

1. Bấm nút sáng/tối: màu mới lan ra thành vòng tròn từ chính nút đó (Chrome, Edge, Safari 18+).
2. Tổng quan: rê chuột thì sân khấu nghiêng; nhấn một thẻ bay, slide phóng ra từ thẻ; nhấn tiếp để sang slide sau, Esc để đóng.
3. Dự án: kéo vòng xoay, nhấn thẻ bên cạnh để xoay tới, nhấn thẻ phía trước để mở tài liệu. Kiểm tra các lọc vẫn đúng. Mở một tài liệu, xem từng sơ đồ.
4. Kỹ năng: kéo quả cầu, nhấn một năng lực, lật một chứng chỉ.
5. Hành trình: xoắn DNA quay, cuộn thì quay nhanh hơn, đổi chế độ "theo thời gian".
6. Footer: có "Lượt truy cập" và "Đang xem". Mở thêm một tab ẩn danh, trong khoảng 15 giây "Đang xem" tăng 1. Tải lại trang không làm tăng tổng lượt.
7. Thông tin trên các trang phải giống bản cũ, không có gì mới được viết thêm.

## Kiểm tra v0.1.12 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build`, tải lại trang. Góc phải dưới trang `/unlock` phải ghi `v0.1.12`.

1. Gõ sai mật khẩu, Enter, rồi để yên: code đỏ và nháy góc như v0.1.11.
2. Hết 5 giây: không còn lóe đỏ ở giữa. Code xoáy nhanh và bị hút vào một điểm sáng giữa màn hình, nền chuyển đen.
3. Điểm sáng nở thành vòng tròn, trang công khai hiện ra bên trong vòng và phủ kín màn hình. Sau đó trang dùng bình thường, cuộn và bấm được.
4. Gõ tiếp vào ô trong lúc cảnh báo: vẫn tắt cảnh báo như v0.1.11.

## Kiểm tra v0.1.11 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build`, tải lại trang. Góc phải dưới trang `/unlock` phải ghi `v0.1.11`.

1. Nhấp đúp, gõ sai mật khẩu, Enter, rồi để yên: code chuyển đỏ, 4 góc màn hình nháy đỏ, nhịp nhanh dần, code quay nhanh dần. Khoảng 5 giây sau, giữa màn hình bùng sáng đỏ và trang chuyển về trang công khai.
2. Gõ sai, Enter, rồi trong 5 giây gõ tiếp vào ô (hoặc nhấp vào ô): cảnh báo tắt, mọi thứ trở lại bình thường, không bị đẩy ra.
3. Gõ sai lần nữa: cảnh báo bắt đầu lại từ đầu.
4. Gõ đúng: mở khóa như cũ.

## Kiểm tra v0.1.10 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, `docker compose up -d --build`, tải lại trang. Góc phải dưới trang `/unlock` phải ghi `v0.1.10`.

1. Đứng trên bục, rê chuột lên sát mép trên: nửa dưới màn hình vẫn đầy code, không còn mảng đen.
2. Rê chuột về giữa rồi xuống dưới: vẫn có code như v0.1.9.

## Kiểm tra v0.1.9 (giữ lại)

Cập nhật: giải nén đè thư mục cũ, rồi **build lại** `docker compose up -d --build` (thiếu `--build` thì Docker vẫn chạy bản cũ). Tải lại trang bằng Ctrl+Shift+R.

1. Góc phải dưới trang `/unlock` có chữ mờ `v0.1.9`. Nếu thấy số khác, trình duyệt hoặc Docker vẫn đang chạy bản cũ.
2. Cảnh nhìn từ trên cao: các vòng code là vòng tròn trọn vẹn quanh bục, nửa trên có code như nửa dưới.
3. Đứng trên bục, chuột giữa màn hình: nửa dưới có các dải code nghiêng (từ v0.1.8), không còn mảng đen.

## Kiểm tra v0.1.8 (giữ lại)

1. Mở `/unlock`: cảnh nhìn từ trên cao giống v0.1.6, chỉ có các vòng code ghép quanh bục, không còn lớp code phủ sàn.
2. Sau khi camera hạ xuống, để chuột giữa màn hình: code có từ mép trên tới mép dưới, nửa dưới không còn mảng đen.
3. Rê chuột lên sát mép trên: vẫn có code ở phần dưới màn hình. Rê xuống: thấy bục, quanh bục vẫn có code.

## Kiểm tra v0.1.6 (giữ lại)

1. Trước khi đặt mật khẩu, mở `/unlock`: sau khi camera hạ xuống, đáy màn hình có khung "Chưa đặt mật khẩu" kèm lệnh `set-password`. Chạy lệnh, tải lại trang: khung không còn.
2. Đứng trên bục: nửa trên và nửa dưới màn hình đều có code; rê chuột lên thấy các dải code trên đầu, rê xuống thấy code quanh bục.
3. Cảnh xoay, ghép vòng và chuyển cảnh mượt, không khựng. Nếu máy yếu, ảnh có thể hơi mềm hơn sau vài giây (tự hạ độ phân giải) nhưng không giật.

## Kiểm tra v0.1.5 (giữ lại)

Cần backend: `docker compose up --build`, rồi đặt mật khẩu một lần: `docker compose exec api java -jar /app/app.jar set-password` (chép lại 10 mã khôi phục). Mở http://localhost:3000.

1. Bấm **Đăng nhập** ở góc trên trang công khai: tới `/unlock`. Thấy các đoạn code bay vào ghép thành vòng quanh bục, nhìn từ trên cao; sau khoảng 3 giây camera lao xuống và dừng ngang tầm mắt.
2. Rê chuột trái, phải, lên, xuống: góc nhìn xoay theo, kéo xuống đáy màn hình thì thấy bục dưới chân. Không có ô nhập, không có chữ gợi ý.
3. Nhấp một lần: không có gì xảy ra. **Nhấp đúp**: ô mật khẩu hiện giữa màn hình. Gõ vài ký tự: các vòng sáng dần. Nhấp ra ngoài hoặc Esc: ô ẩn.
4. Gõ sai rồi Enter: vòng đỏ và rung, ô lắc, báo "Sai mật khẩu · còn 4 lần". Sai đủ 5 lần: ô khóa và đếm ngược 30 giây.
5. Gõ đúng: bục nứt, rơi, sàn biến mất, rơi qua vòng xoáy code, ánh sáng xanh lan ra rồi vào Workspace.
6. Menu tài khoản (góc phải trên) → **Khóa workspace**: về trang công khai; gõ thẳng `/w` thì bị đưa về `/unlock`.
7. Mở khóa bằng một **mã khôi phục** (gõ vào chính ô mật khẩu, có hay không có dấu gạch đều được): vào Workspace và hiện hộp "Đặt mật khẩu mới" không đóng được. Đặt xong thấy 10 mã mới. Mã vừa dùng và các mã cũ không còn dùng được.
8. Cài đặt → **Mật khẩu mở khóa**: đổi mật khẩu (cần mật khẩu hiện tại).
9. Để yên 30 phút: lần thao tác tiếp theo bị đưa về `/unlock`. Đóng trình duyệt rồi mở lại: phải mở khóa lại.
10. `docker compose exec api java -jar /app/app.jar reset-password`: in ra mật khẩu ngẫu nhiên mới và 10 mã mới; mật khẩu cũ không còn dùng được.
11. Điện thoại: chạm hai lần để hiện ô mật khẩu; kéo ngón tay để nhìn quanh.

## Kiểm tra v0.1.4 (giữ lại)

1. `/`: ảnh chân dung nét, chỉ cao bằng ô tên ở đầu trang, thấy trọn tóc.
2. `/about`: ảnh nhỏ (tối đa 320 px), không cắt tóc. Văn bản không còn kiểu "tôi thích"; các mục là Thông tin cá nhân, Nguyên tắc làm việc, Lĩnh vực chuyên môn, Mục tiêu nghề nghiệp.
3. `/projects`: bấm nhanh liên tục Web → Mobile → Game 3D → Desktop → Tất cả nhiều lần; lần nào cũng hiện đúng dự án.
4. `/skills`: rê chuột trên bảng năng lực, không còn vùng sáng xanh bị cắt; cả hàng (kể cả cột tên) đổi màu.
5. `/projects/phonenest`: có nút "Mở bản chạy thật" tới phonenest.io.vn.

## Kiểm tra v0.1.3 (giữ lại)

## A00. Phần mới của v0.1.3

Chạy `cd apps/web && npm install && npm run dev` (http://localhost:5173) để xem giao diện. Tin tức cần backend: `docker compose up --build` (http://localhost:3000), máy có Internet.

1. Thanh tab trên cùng chỉ có: Tổng quan, Giới thiệu, Dự án, Kỹ năng, Học vấn & Kinh nghiệm. Không còn Bài viết, Kiến thức, Liên hệ.
2. `/`: tên hiện dần, ảnh chân dung có hiệu ứng hội tụ và nghiêng theo chuột, các ô Bento hiện khi cuộn, số đếm lên. Thu cửa sổ còn ~390 px: các ô xếp một cột, không tràn ngang.
3. Góc phải dưới có nút ảnh đại diện. Bấm: hiện email, điện thoại, GitHub (nút sao chép), ô soạn thư. Sau ~6 giây có bong bóng chào. Vào `/w` (workspace): nút này không còn.
4. Trang công khai không còn chữ "làm một mình", "nhóm", "nhóm trưởng", trừ mục **Bối cảnh** trong từng trang dự án.
5. `/projects/zenith-books`: có mục lục bên trái bám theo cuộn, thanh tiến độ đọc, kiến trúc, cây thư mục, luồng thanh toán, trạng thái đơn, bảng API.
6. `/skills`: ma trận năng lực × dự án; mục Chứng chỉ có Google UX Design (bấm mở link xác minh) và B1.
7. `/journey`: bấm Năm / Quý / Tháng, kéo thanh trượt, Ctrl + cuộn chuột để phóng to, kéo ngang để di chuyển. Bấm một mốc thì thẻ chi tiết đổi theo. Mốc học bổng 06/2026 và Google UX 10/2026 có.
8. Bấm EN và nút giao diện tối: mọi trang công khai đổi đúng.
9. Đăng nhập → Tin tức: có bài thật từ báo VN và quốc tế; đổi chủ đề, lọc nguồn, tìm "chuyen doi so" (không dấu) ra bài có dấu; bấm Đọc để xem toàn văn; bấm Tiếng Việt / English để tóm tắt. Chưa có `GEMINI_API_KEY` thì thấy ghi chú "tóm tắt rút trích". Bấm Lưu vào Garden tạo ghi chú mới.
10. `/writing` và `/knowledge` chuyển về trang chủ; `/experience` chuyển sang `/journey`.

Trình duyệt đã mở bản cũ sẽ tự nạp dữ liệu mới (khoá lưu `pdw-ws-v5`, từ v0.1.4 là `pdw-ws-v6`). Muốn giữ dữ liệu tự nhập ở bản cũ thì Xuất sao lưu trước.

## Kiểm tra v0.1.2 (giữ lại)

## A0. Phần mới của v0.1.2

1. `/projects`: có 6 dự án; PhoneNest, Zenith Books, Commerce, Bán vé tàu ở nhóm Hoàn thành; PDW và Lucent ở Đang làm.
2. `/projects/zenith-books`: vai trò "Làm một mình", thời gian 04/2026 → 23/11/2026, nút Live demo mở zenithbooks.io.vn.
3. `/projects/phonenest`: vai trò nhóm trưởng, sơ đồ kiến trúc React → Spring Boot → MariaDB / Spring AI / VNPay, nút Repository mở N10_WWW_Project.
4. `/about` và `/experience`: Kỹ sư Kỹ thuật phần mềm · 2023 – 2028 (dự kiến), mục Chứng chỉ có B1. Trang chủ hiện Địa điểm TP. Hồ Chí Minh.
5. Bấm EN: các mục trên đều có bản tiếng Anh.

Trình duyệt đã mở v0.1.1 sẽ tự nạp dữ liệu mới (khoá lưu đổi thành `pdw-ws-v4`). Nếu đã nhập gì ở v0.1.1 muốn giữ, hãy Xuất sao lưu ở bản cũ trước rồi Nhập lại.

## A. Phần mới của v0.1.1

Chạy web (`cd apps/web && npm install && npm run dev`, mở http://localhost:5173) hoặc `docker compose up --build` (http://localhost:3000).

1. Trang công khai `/`: tên **Nguyễn Nhựt Đoàn**, dòng "Sinh viên năm 4 · Kỹ thuật phần mềm · Trường Đại học Công nghiệp TP. Hồ Chí Minh". Không còn chữ "Lion", không còn ghi chú "dữ liệu mẫu".
2. `/projects`: đúng 5 dự án thật (Personal Digital Workspace, Zenith Books, Commerce Platform mobile, Lucent, Bán vé tàu). Mở từng dự án, đối chiếu với `docs/DATA-SOURCES.md`. Ô chưa có nguồn (vai trò Zenith/Lucent, ngày bắt đầu) không hiện.
3. `/contact`: GitHub nhutdoan-code, email nhutdoan2005@gmail.com, điện thoại 0389122734.
4. Bấm nút **VI/EN** trên thanh trên cùng: trang công khai, khung workspace (menu, thanh bên, tìm kiếm, AI panel), Home, Cài đặt, Hồ sơ đổi sang tiếng Anh. Bấm lại về tiếng Việt. Tải lại trang: ngôn ngữ được giữ.
5. Workspace → Cài đặt → "Giao diện & ngôn ngữ": đổi ngôn ngữ bằng ô chọn cũng được.
6. Trình duyệt đã từng mở v0.0.1/v0.1.0: dữ liệu mẫu cũ không còn hiện (bản này dùng khoá lưu mới `pdw-ws-v3`). File sao lưu cũ (`lion-pdw`) vẫn nhập được nếu cần.
7. Cài đặt → Dịch vụ backend: `API v0.1.2` khi chạy bằng Docker.

Chưa dịch sang tiếng Anh ở bản này (vẫn tiếng Việt khi chọn EN): trang chi tiết dự án trong workspace, Career, Garden, Graph, Nhật ký, Tin tức, Studio, File Lab, Sandbox, AI Lab, Kết nối, Thư viện, Hoạt động. Nội dung bạn tự viết giữ nguyên ngôn ngữ gốc.

## B. Kiểm tra nền tảng (giữ từ v0.1.0)

Làm theo thứ tự. Mỗi bước ghi kết quả mong đợi.

## 1. Khởi động

```bash
docker compose up --build
```

Mong đợi: 5 container `db`, `redis`, `intel`, `api`, `web` chạy; `docker compose ps` cho thấy db, redis, intel ở trạng thái `healthy`.

## 2. API health

```bash
curl http://localhost:8080/api/health
```

Mong đợi: `"status":"UP"`, `"version":"0.1.2"`, 4 dịch vụ `api`, `database` (có ghi pgvector), `redis` (`PONG`), `intel` đều `UP`.

## 3. Dịch vụ nội bộ không mở ra ngoài

```bash
curl -m 3 http://localhost:8000/health    # intel
curl -m 3 http://localhost:5432           # postgres
```

Mong đợi: cả hai không kết nối được. `docker compose ps` chỉ hiện cổng cho `api` (127.0.0.1:8080) và `web` (127.0.0.1:3000).

Ghi chú: trên Linux, máy host vẫn có thể gọi thẳng IP nội bộ của container (ví dụ 172.19.0.3) vì Docker tạo bridge trên chính máy đó. Đây là đặc điểm của Docker trên Linux, không phải cổng bị mở; người ngoài mạng không tới được. Trên Docker Desktop (Windows/macOS) thì không gọi được.

## 4. Lỗi một dịch vụ được báo đúng

```bash
docker compose stop intel
curl -i http://localhost:8080/api/health   # HTTP 503, intel DOWN
docker compose start intel
```

## 5. Database

```bash
docker compose exec db psql -U pdw -d pdw -c "select extname, extversion from pg_extension; select * from app_meta;"
```

Mong đợi: có `vector`; `app_meta` có dòng `installed_version = 0.1.0`.

## 6. Giao diện

Mở http://localhost:3000/login, bấm Đăng nhập.

- [ ] Sidebar có các nhóm: Tổng quan, Engineering, Kiến thức, Cá nhân, Công cụ, Hệ thống
- [ ] Cài đặt → "Dịch vụ backend" hiện 4 dòng "Hoạt động" và dòng `Web v0.1.0 · API v0.1.0`
- [ ] Repository Intelligence, Data Intelligence, Security mở trang kế hoạch có version
- [ ] Career, Tin tức, Nhật ký, Garden, Studio, File Lab, Sandbox và portfolio công khai `/` chạy như v0.0.1, dữ liệu cũ còn nguyên

## 7. Test tự động (tuỳ chọn, cần JDK 21 / Python)

```bash
cd services/api && mvn test
cd services/intel && pip install -r requirements-dev.txt && pytest
cd apps/web && npm ci && npm run build
```

## 8. Tài liệu

- [ ] Đọc `docs/02-architecture.md`, `docs/01-use-cases.md`, `docs/04-threat-model.md`, `docs/adr/ADR-001-stack.md`

## Kết quả khi Claude tự chạy (03/12/2026)

| Bước | Kết quả |
| --- | --- |
| 1 | 5 container chạy, db/redis/intel healthy |
| 2 | UP, PostgreSQL 16.16 · pgvector 0.8.7, Redis PONG, intel v0.1.0 |
| 3 | `localhost:8000` không kết nối được |
| 4 | Dừng intel → HTTP 503 |
| 5 | Flyway `V1 init` thành công, `app_meta` có `installed_version = 0.1.0` |
| 6 | Tất cả trang mở được, không lỗi console; Cài đặt hiện 4 dịch vụ Hoạt động |
| 7 | JUnit 2/2, pytest 2/2, `npm run build` thành công |

Ghi chú: môi trường của Claude đi qua proxy riêng nên khi chạy thử đã build jar/dist bên ngoài rồi đưa vào image. Dockerfile trong repo build từ mã nguồn như bình thường; nếu `docker compose up --build` lỗi ở bước tải thư viện trên máy NHUTDOAN thì báo lại.
