# Thiết kế — NHUTDOAN Personal Digital Workspace (v2)

## 1. Audit bản v1
| Hạng mục | v1 | Vấn đề |
|---|---|---|
| Điều hướng | Navbar ngang 7 tab + sidebar admin phẳng | Không phân cấp, không đủ cho 15 module |
| Typography | Newsreader serif 44–60px | Hero quá lớn, giống landing page |
| Màu | Nền xanh rừng cả section | Xanh dùng để trang trí, không mang nghĩa |
| Dữ liệu | Hằng số tĩnh + override hiển thị | Không sửa được nội dung, không có hoạt động thật |
| Module | 8/11 module chỉ là trang mô tả | Placeholder trông như công cụ |
| Thành phần | Card bo tròn lớn, minh hoạ khu vườn | Trang trí, mật độ thông tin thấp |

## 2. Kiến trúc
- **Hai shell riêng**: `WorkspaceShell` (/w/…, header 56px + sidebar nhóm 240/64px + main + AI panel 360px, bottom nav trên mobile) và `PublicShell` (/…, header gọn + sidebar hồ sơ 220px + nội dung đọc).
- **Một store** (`store/ws.ts`, Zustand + localStorage): projects, notes, entries, cv, cvVersions, jobs, articles, files, sandbox, activity, links. Mọi thay đổi ghi activity tự động.
- **Public chỉ đọc qua `usePublic()`**: lọc `visibility === 'public'`. Tasks, docs nội bộ, đơn ứng tuyển, Studio, AI, Sandbox không có đường vào view công khai.
- **Registry điều hướng** (`components/shell/nav.ts`): một nguồn cho sidebar, command palette, bảng trạng thái triển khai.

## 3. Design tokens (`src/styles/index.css`)
- Màu: bg `#F6F7F5`, surface `#FFF`, surface-2 `#F0F2EF`, line `#DFE4DE`, fg `#202723`, fg-2 `#6F7972`, fg-3 `#929B94`, primary `#245744` (hover `#2D6B52`, soft `#E5EFE9`). Dark: `#151917 / #1D2421 / #252D29 / #303A34`, primary `#83B99B`.
- Trạng thái: ok (xanh), warn (hổ phách), danger (đỏ), info (xanh dương) — chỉ dùng theo nghĩa.
- Chữ: Inter (UI), JetBrains Mono (code, path, metadata, phím tắt). Thang 11/12/13/14/15/18/22/28.
- Spacing lưới 4px. Radius 6 (control), 8 (panel), 10 (card), 12 (dialog). Button 36/28px, input 36px, topbar 56px, toolbar 44px.
- Chuyển động 140–180ms, tắt khi `prefers-reduced-motion`.

## 4. Thành phần (`src/components/ui`)
Button, ButtonLink, IconButton (tooltip), Input, Textarea, Select, Field (label/hint/error), Badge, Tag, VisibilityBadge, ProjectStatusBadge, JobStatusBadge, ImplBadge, Kbd, Breadcrumbs, PageHeader, Tabs, Segmented, Panel, Toolbar, EmptyState, Modal, Drawer, Menu (dropdown/context), useConfirm, Progress, Meta.
Ngoài ra: CommandPalette, MarkdownEditor, Markdown renderer (`lib/md.tsx`), ArchDiagram, Whiteboard.

## 5. Responsive
- ≥1024: sidebar đầy đủ (thu gọn được), panel phải theo ngữ cảnh.
- 768–1023: sidebar dạng icon + tooltip; AI/inspector thành drawer.
- <768: drawer điều hướng + bottom nav 5 mục; bảng chuyển thành dòng xếp chồng; không tràn ngang.

## 5b. Hồ sơ công khai (v0.1.3)
- Tab theo CV: Tổng quan, Giới thiệu, Dự án, Kỹ năng, Học vấn & Kinh nghiệm. Nội dung ở `src/data/profile.ts` (hồ sơ, năng lực, dòng thời gian) và `src/data/projectDocs.ts` (tài liệu từng dự án).
- Bento Grid: lớp `.bento` + `grid-template-areas` theo 4 mốc 560/820/1120 px; mỗi ô là `<Tile area="...">` (`components/public/fx.tsx`).
- Animation: thư viện `motion`. `Reveal`, `CountUp`, đèn chiếu theo chuột (`.tile::before`), `layoutId` cho tab, chuyển trang bằng `AnimatePresence`. `MotionConfig reducedMotion="user"` tắt chuyển động khi hệ điều hành yêu cầu.
- Thành phần riêng: `Portrait` (ảnh chân dung), `ContactDock` (liên hệ nổi, chỉ trong `PublicShell`), `Timeline` (thu phóng theo tháng, lane cho khoảng thời gian, nhãn tự lật khi sát mép phải).
- Quy tắc nội dung: trang công khai không nói làm một mình hay làm nhóm; chỉ mục "Bối cảnh" của trang dự án được nói.

## 5c. Trang công khai phá cách (v0.1.13)

- Nền chung `Cosmos` (canvas điểm sáng, parallax theo chuột), nội dung nằm trên lớp `pub-main`.
- Đổi theme bằng View Transitions: `lib/themeReveal.ts`, vòng tròn nở từ nút bấm.
- Tổng quan: sân khấu 3D (`perspective`, `preserve-3d`), thẻ `deck-card` lơ lửng, trình chiếu `Presenter` qua portal.
- Dự án: `Carousel3D` (vòng thẻ, `backface-visibility: hidden`). Tài liệu: `components/public/diagrams.tsx` (LayerStack, FolderTree, FlowPlayer, StateCycle, DataBubbles, ApiExplorer).
- Kỹ năng: `SkillGlobe` (cầu Fibonacci, cập nhật DOM bằng rAF, không re-render mỗi khung hình), băng chuyền công cụ, thẻ lật chứng chỉ.
- Hành trình: `Helix.tsx` (SVG xoắn kép, pha quay theo thời gian và tốc độ cuộn).
- Tất cả tôn trọng `prefers-reduced-motion` và tạm dừng khi tab ẩn.

## 5d. Không gian 3D (v0.1.14)

- `components/public/space.tsx`: `Planet` (hành tinh CSS), `Warp` (canvas sao bay, `jump()` để vào tốc độ ánh sáng), `useFrame` (vòng rAF, dừng khi tab ẩn).
- Tổng quan: `SolarSystem` tính vị trí 8 hành tinh trên elip mỗi khung hình (cập nhật DOM qua ref). `Presenter` mở bằng `clip-path: circle()` từ chỗ bấm.
- Giới thiệu: `FlyThrough` gắn camera vào tiến độ cuộn (`useScroll`), mỗi trạm đặt ở `translateZ(-i * 1500px)`, có đoạn dừng ở mỗi trạm để đọc.
- Dự án: `components/public/scenes.tsx`, một cảnh cho mỗi `icon` của tài liệu dự án (train, leaf, book, phone, mobile, workspace). Cảnh chỉ là hình, nghiêng theo chuột qua biến CSS `--px` / `--py`.
- Tài liệu: `RolePrism` (lăng trụ n mặt, bán kính `w / (2·tan(π/n))`), `FlipCards`.
- Bỏ `Carousel3D.tsx`.

## 5e. Bỏ khung (v0.1.15)

- Nguyên tắc: không đặt nội dung vào thẻ. Thông tin là chữ trần, đường kẻ mảnh (hairline) và ghi chú có đường dẫn; vũ trụ chỉ là phông nền rất nhẹ.
- `components/public/stages.tsx`: `ProjectStage` tràn ngang (`w-screen`, cao `100dvh - 64px`), chọn cảnh theo `icon`. `Note` là chấm neo + đường dẫn vẽ bằng `pathLength` + chữ. Tàu đặt toa bằng `getPointAtLength` trên đường cong S; bồ công anh mọc theo trình tự hạt → rễ → thân → lá → bông; sách lật lá với `rotateY(-180deg)` và z tăng dần; kiện hàng chạy bằng `offset-path`. Dưới 820px: hình 56vh, thông tin bên dưới.
- Tổng quan: lưới `[0.72fr 1.28fr]`, ảnh bên trái, `SolarSystem` quay quanh `.orbit-core`. `Reader` (thay `Presenter`) mở bằng `clip-path: circle()`, nội dung dạng hàng.
- Giới thiệu: bố cục tạp chí, cột trái `sticky`, đoạn văn `columns-2` có drop cap, các mục đánh số qua `Part`.
- Bỏ `Warp` khỏi `space.tsx` (không còn dùng).

## 5f. Câu chuyện 3D theo cuộn (v0.1.16)

- `stages.tsx`: mỗi dự án là một `section` cao 280–340vh, bên trong là khung `sticky` cao `100dvh - 64px`. `useStageProgress` tính tiến độ 0 → 1 từ vị trí cuộn; mọi chuyển động của cảnh lấy từ tiến độ này (MotionValue + `useTransform`, hoặc đọc trong `useFrame` có làm mượt). Điện thoại: cảnh cao 64vh, chạy khi cuộn ngang qua.
- Tàu: không dùng engine 3D. Đường ray là đường cong trên màn hình, hệ số tỷ lệ `k(u)` tăng theo hàm mũ dọc đường cong, quãng đường thật = độ dài trên màn hình / k (bảng tra cộng dồn). Mỗi toa là hộp 3D chiếu ra 2D: mặt hông, mái, mặt trước, cửa sổ nội suy song tuyến trên mặt hông.
- Ghi chú: `Note` (chấm, đường dẫn, chữ) và `Float` (chữ trôi, dùng khi điểm neo di chuyển trong 3D). Chữ có viền sáng màu nền (`note-float`, `note-halo`) để đọc được khi đè lên hình.
- Tổng quan: các lớp đặt tuyệt đối và đổi vị trí bằng motion khi mở chủ đề. Tia sáng vẽ trong một SVG phủ cả vùng, mỗi khung hình đọc vị trí hành tinh đang chọn và các chấm `[data-beam]`.
- Không dùng khung cuộn quanh hình có quầng sáng (tránh cắt hình).

## 5g. Cảnh 3D bán chân thực bằng three.js (v0.1.17)

- `components/public/three/`: tải theo nhu cầu (`import('./three')`), không nằm trong gói đầu trang. `engine.ts` dựng renderer (ACES, sRGB, đổ bóng PCF mềm), ánh sáng môi trường `RoomEnvironment` cho phản chiếu, bloom khi giao diện tối, và trả về `resize / frame(p, t, dt) / project(i) / dispose`. Chất lượng tự hạ trên điện thoại (`q = 0`: ít đối tượng, không bloom, không khử răng cưa).
- `tex.ts`: mọi vân bề mặt vẽ bằng canvas (đá ba-lát, bê tông, cỏ, đất, gỗ, da, mép giấy, bìa các-tông, chữ in), không tải ảnh.
- Mỗi cảnh dựng theo cấu tạo của vật thật: tàu (`train.ts`), bồ công anh (`dandelion.ts`), sách bìa cứng (`book.ts`), điện thoại trong tổ chim (`phone.ts`), mô hình thành phố (`market.ts`), tủ rack máy chủ (`rack.ts`). Mỗi cảnh trả về các điểm neo; `GLStage` chiếu điểm neo ra màn hình để vẽ đường dẫn tới ghi chú.
- Chữ in bên trong cảnh (trang sách, màn hình điện thoại) lấy từ dữ liệu dự án theo ngôn ngữ đang chọn (`Texts`).
- `GL` trong `stages.tsx` khai báo vị trí ghi chú, lúc hiện và chỗ đặt tiêu đề/số liệu cho từng cảnh. Nếu trình duyệt không có WebGL hoặc tải cảnh lỗi, trang dùng lại cảnh SVG của v0.1.16.
- `.gl-scrim`: dải màu nền mờ bên trái và mép trên để chữ đọc được khi đè lên cảnh.
- v0.1.18: `GLStage` chỉ dựng cảnh khi khung nằm trong khoảng 1,5 màn hình quanh vùng đang xem (`near`), dựng trong `requestIdleCallback`, giải phóng khi ra xa. Đổi sáng/tối thì dựng lại cảnh với bảng màu tương ứng (gỗ nhạt `wood(..., pale)` ở chế độ sáng). Trên máy tính (`q = 2`) có `GTAOPass` ở nửa độ phân giải; mỗi cảnh khai báo bán kính `ao` theo đơn vị của nó. Mọi đèn đổ bóng có `normalBias` để tránh sọc bóng.
- v0.1.19: `useSmoothWheel` (thư viện `lenis`, chỉ khi `pointer: fine` và không bật giảm chuyển động) nối các nấc lăn chuột thành một chuyển động; `GLStage` bám tiến độ với hằng số 200 ms; độ dài câu chuyện (`LEN`) giảm khoảng 20%. Chữ vẽ lên canvas chờ `document.fonts.load` cho Noto Serif / Inter với ký tự tiếng Việt (tối đa 1,5 s) và chuẩn hoá NFC. Cảnh `workspace` là `desk.ts` (bàn làm việc) thay `rack.ts`. `bake()` trong engine gộp lưới tĩnh theo vật liệu để giảm draw call (dùng cho tàu, bàn phím, máy chủ mini, sổ).
- v0.1.20: `App` ép `data-theme="dark"` cho mọi đường dẫn ngoài `/w`; `index.html` mặc định tối để không nháy sáng. Shell công khai ghi chiều cao header vào `--hdr`; trên điện thoại và máy tính bảng dựng đứng (`w < 820` hoặc màn hình đứng rộng dưới 1100 px) cảnh dự án ghim dưới header với độ dài `LEN × 0.6`, chú thích là danh sách ở đáy cảnh, `MobileFacts` nằm ngoài section. `SolarSystem small` dùng cho tổng quan trên màn hình nhỏ.

## 6. Trạng thái triển khai
| Module | Trạng thái | Ghi chú |
|---|---|---|
| Home, Hoạt động | Hoạt động | Tính từ dữ liệu thật trong store |
| Dự án | Hoạt động | List/Grid/Kanban/Timeline, lọc, sắp xếp, tasks kéo thả, docs, case study, quyền hiển thị. Files cần backend |
| Garden + Graph | Hoạt động | Markdown, wikilink, backlinks, TOC, ghim, tìm toàn văn, graph từ liên kết thật |
| Nhật ký | Hoạt động | Timeline, lịch, nháp/công khai, chế độ tập trung |
| Career & CV | Một phần | Editor + preview, phiên bản, job tracker list/kanban. PDF qua hộp thoại in; DOCX chưa có |
| Tin tức | Một phần (v0.1.3) | RSS thật 10 báo VN + quốc tế qua intel, tìm không dấu, đọc trong app, tóm tắt Việt/Anh (Gemini hoặc trích xuất), đọc sau, chuyển Garden. Chỉ mục nằm trong bộ nhớ intel |
| Studio | Một phần | Tabs, Markdown, code, scratch, whiteboard, xuất MD/TXT/HTML/PNG. Chưa Monaco/AI |
| File Lab | Một phần | Ảnh (đổi định dạng, resize, nén), TXT/MD/HTML. PDF/DOCX/OCR chưa có |
| Sandbox | Một phần | HTML/CSS/JS trong iframe + console. Không chạy project local/Expo |
| AI | Bản mẫu UI | Chưa kết nối model |
| Kết nối | Chưa triển khai | GitHub OAuth cần backend; link thủ công hoạt động |
| Thư viện | Chưa triển khai | Cần lưu trữ file |
| Cài đặt | Hoạt động | Theme, xuất/nhập/đặt lại dữ liệu (.pws.json), bảng trạng thái |
| Đăng nhập | Demo | Chưa xác thực thật |

## 7. Bước tiếp theo đề xuất
1. Backend + đăng nhập thật (Supabase hoặc Node/Hono + Postgres), đồng bộ store.
2. GitHub OAuth, file storage (mở khoá Files, Thư viện).
3. Monaco cho Studio; pdf-lib/pdf.js cho File Lab; RSS qua backend cho Tin tức.
4. Kết nối model AI với quyền Read/Suggest/Edit qua diff.
- v0.3.0: trang mở khoá có hai thẻ "Chủ workspace" / "Cộng tác viên" (hộp nền gần đặc để chữ không lẫn với code phía sau) và nút "Cộng tác viên? Nhập key" ở góc dưới trái. Không gian cộng tác viên `/c` dùng chung token với workspace (tối), một thanh trên cùng và thẻ, không có thanh bên. Biểu đồ trong công cụ bảng chỉ một chuỗi nên một màu `primary`, không chú giải; giá trị nằm ở bảng thống kê và tooltip; cột bo 4 px phía đầu, khe 2 px.
- v0.3.1: khung nội dung workspace là `mx-auto w-full max-w-[1440px]` (giống Home) cho mọi trang; không trang nào còn giới hạn chiều rộng mà không căn giữa. Trang nhiều khối dùng lưới hai cột (`lg`/`xl`) thay vì một cột hẹp. Danh sách phụ (trang tài liệu, chủ đề thảo luận) là cột trái 260 px trên màn hình lớn và một hàng cuộn ngang trên điện thoại. Tiêu đề trang giữ tối thiểu 280 px, nút hành động xuống dòng bên dưới. Sơ đồ Mermaid luôn nền trắng, chủ đề sáng, để đọc được ở cả giao diện tối.
- v0.4.0: thẻ Code là lưới ba cột trên màn hình rộng (bàn làm việc + cây file 280 px, trình soạn, commit + nhật ký 340 px) và một cột trên điện thoại. Trình soạn theo giao diện của trang (trang cộng tác viên luôn tối). Màu của từng người lấy từ một bảng 8 màu cố định theo tên, dùng chung cho con trỏ, avatar và chấm trong nhật ký; tên luôn đi kèm màu, không dùng màu một mình.
