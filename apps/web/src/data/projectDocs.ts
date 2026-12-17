import type { Loc } from '@/i18n'

/**
 * Documentation-style content for each public project page (v0.1.3).
 * Sources: the repositories and reports NHUTDOAN provided (see docs/DATA-SOURCES.md). Nothing here is
 * code; it describes structure, data, flows and decisions so a reader can picture the inside of the system.
 * Team / solo information is allowed ONLY here (the `context` field), never on the other public pages.
 */
const L = (vi: string, en: string): Loc => ({ vi, en })

export type Endpoint = [method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'WS', path: string, what: Loc]

export type ProjectDoc = {
  id: string
  /** One line, no team/solo wording: used on cards everywhere. */
  tagline: Loc
  platform: Loc
  accent: string
  icon: 'book' | 'phone' | 'mobile' | 'leaf' | 'train' | 'workspace'
  featured?: boolean
  highlights: Loc[]
  metrics: { value: string; label: Loc }[]
  /** Background, scope and the owner's role. The only place where team / solo is mentioned. */
  context: Loc
  roleItems?: Loc[]
  layers: { name: string; body: Loc }[]
  structure?: string
  modules: { actor: Loc; items: Loc[] }[]
  data?: { groups: { name: Loc; entities: string[] }[]; note?: Loc }
  flows?: { title: Loc; steps: Loc[] }[]
  states?: { title: Loc; states: string[]; note?: Loc }[]
  api?: { group: string; endpoints: Endpoint[] }[]
  security?: Loc[]
  quality?: Loc[]
  decisions?: { d: Loc; why: Loc }[]
  challenges?: { c: Loc; s: Loc }[]
  next?: Loc[]
}

export const projectDocs: ProjectDoc[] = [
  /* ============================================================ Zenith Books */
  {
    id: 'zenith-books', accent: '#c2410c', icon: 'book', featured: true,
    tagline: L('Nhà sách trực tuyến đang chạy thật: cửa hàng, sách nói, truyện theo chương, thanh toán VNPay và trợ lý AI.', 'A live online bookstore: shop, audiobooks, chapter stories, VNPay checkout and an AI assistant.'),
    platform: L('Web · đang chạy tại zenithbooks.io.vn', 'Web · live at zenithbooks.io.vn'),
    highlights: [
      L('Sản phẩm chạy thật trên VPS, HTTPS tự động', 'Live on a VPS with automatic HTTPS'),
      L('Tìm sách theo nghĩa bằng pgvector + Gemini', 'Semantic book search with pgvector + Gemini'),
      L('Đặt hàng idempotent, khoá dòng khi giữ kho', 'Idempotent checkout, row locks on stock'),
      L('Song ngữ Việt / Anh, sáng / tối', 'Vietnamese / English, light / dark'),
    ],
    metrics: [
      { value: '43', label: L('bảng PostgreSQL', 'PostgreSQL tables') },
      { value: '8', label: L('migration SQL', 'SQL migrations') },
      { value: '40+', label: L('endpoint API', 'API endpoints') },
      { value: 'v2.8', label: L('phiên bản hiện tại', 'current version') },
    ],
    context: L(
      'Dự án cá nhân, tự làm toàn bộ từ tháng 4/2026: phân tích, thiết kế, frontend, backend, triển khai và vận hành. Bản đầu lưu dữ liệu ở trình duyệt; từ v1.9.0 (25/10/2026) chuyển sang máy chủ Node.js + PostgreSQL và đưa lên tên miền zenithbooks.io.vn.',
      'A personal project, built entirely by me since April 2026: analysis, design, frontend, backend, deployment and operations. The first versions stored data in the browser; from v1.9.0 (25 Oct 2026) it moved to a Node.js + PostgreSQL server and went live on zenithbooks.io.vn.',
    ),
    roleItems: [L('Toàn bộ sản phẩm', 'The whole product')],
    layers: [
      { name: 'Caddy', body: L('Reverse proxy duy nhất mở cổng 80/443, tự xin và gia hạn chứng chỉ HTTPS.', 'The only service exposing 80/443; obtains and renews HTTPS certificates.') },
      { name: 'Node.js (API + UI)', body: L('Máy chủ http thuần của Node, không framework: định tuyến, phiên cookie, rate limit, phục vụ luôn bản build React.', 'Plain Node http server, no framework: routing, cookie sessions, rate limits, and it serves the React build.') },
      { name: 'React 19 + Vite', body: L('SPA với 15 context (giỏ hàng, đơn, điểm thưởng, sách nói…), React Router, Recharts cho dashboard.', 'SPA with 15 contexts (cart, orders, points, audio…), React Router, Recharts for dashboards.') },
      { name: 'PostgreSQL + pgvector', body: L('Dữ liệu nghiệp vụ, phiên đăng nhập, rate limit và vector 768 chiều có chỉ mục HNSW.', 'Business data, sessions, rate limits and 768-dim vectors with an HNSW index.') },
      { name: 'Backup', body: L('Dịch vụ pg_dump chạy hằng ngày, kèm script khôi phục.', 'A daily pg_dump service with a restore script.') },
    ],
    structure: `ZENITH/
├── src/                    # React 19 + Vite
│   ├── pages/              # Home, Shop, BookDetail, Cart, Checkout, Stories, AudioList, Rankings…
│   │   └── admin/          # Dashboard, Books, Orders, Users, Vouchers, FlashSale, Audio, Moderation…
│   ├── components/         # BookCard, AIChatWidget, AudioPlayer, VoucherPicker, OrderProgress…
│   ├── context/            # Auth, Books, Cart, Orders, Points, Vouchers, Audio, Lang, Theme…
│   └── __tests__/          # Vitest
├── server/
│   ├── index.js            # HTTP server, routes
│   ├── lib/                # auth, checkout, orders, vouchers, points, ai, geo, mail, payments/…
│   ├── migrations/         # 001_schema … 008_order_fulfillment
│   └── test/               # unit + API integration on a real PostgreSQL
├── deploy/                 # Caddyfile, setup-vps.sh, backup.sh, restore.sh, nginx/
├── docker-compose.yml      # caddy · zenith · postgres · backup
└── .github/workflows/ci.yml`,
    modules: [
      { actor: L('Khách hàng', 'Customers'), items: [
        L('Cửa hàng: lọc thể loại / giá / đánh giá, sắp xếp, phân trang; chi tiết sách, sách liên quan', 'Shop: category / price / rating filters, sorting, pagination; book detail, related books'),
        L('Giỏ hàng, voucher, thanh toán COD / chuyển khoản / VNPay, theo dõi đơn', 'Cart, vouchers, COD / bank transfer / VNPay checkout, order tracking'),
        L('Truyện đọc theo chương (mở khoá chương), sách nói, bảng xếp hạng', 'Chapter-based stories (chapter unlocks), audiobooks, rankings'),
        L('Điểm thưởng, điểm danh hằng ngày, đổi khung avatar, ví voucher', 'Reward points, daily check-in, avatar frames, voucher wallet'),
        L('Trợ lý Zeni: hỏi đáp, gợi ý "dành cho bạn"', 'Zeni assistant: Q&A and "for you" picks'),
      ] },
      { actor: L('Tác giả', 'Authors'), items: [L('Trang tác giả: đăng truyện, chương, theo dõi doanh thu và yêu cầu chi trả', 'Author dashboard: publish stories and chapters, track revenue and payout requests')] },
      { actor: L('Quản trị', 'Admins'), items: [
        L('Dashboard doanh thu, tồn kho, cảnh báo sắp hết hàng', 'Revenue and stock dashboard, low-stock alerts'),
        L('Quản lý sách, chương, sách nói (giọng đọc Azure TTS), flash sale, voucher', 'Books, chapters, audiobooks (Azure TTS voices), flash sales, vouchers'),
        L('Đơn hàng theo trạng thái, kiểm duyệt bình luận, người dùng, cài đặt thanh toán, giao dịch ngân hàng', 'Orders by status, comment moderation, users, payment settings, bank transactions'),
      ] },
    ],
    data: {
      groups: [
        { name: L('Tài khoản', 'Accounts'), entities: ['users', 'sessions', 'auth_tokens', 'rate_limits', 'mails'] },
        { name: L('Danh mục', 'Catalog'), entities: ['categories', 'books', 'reviews', 'wishlist_items', 'flash_sales', 'flash_sale_items'] },
        { name: L('Bán hàng', 'Sales'), entities: ['orders', 'order_items', 'order_events', 'payments', 'payment_events', 'bank_transactions', 'vouchers', 'voucher_usages'] },
        { name: L('Nội dung', 'Content'), entities: ['stories', 'chapters', 'chapter_unlocks', 'story_comments', 'audiobooks', 'audiobook_parts', 'payouts'] },
        { name: L('Gắn kết', 'Engagement'), entities: ['point_accounts', 'point_transactions', 'daily_checkins', 'ad_passes'] },
        { name: L('AI', 'AI'), entities: ['ai_book_vectors', 'ai_conversations', 'ai_messages', 'user_events'] },
      ],
      note: L('Mỗi thay đổi lược đồ là một file migration đánh số, máy chủ tự chạy khi khởi động.', 'Every schema change is a numbered migration file that the server runs on start-up.'),
    },
    flows: [
      { title: L('Đặt hàng', 'Checkout'), steps: [
        L('Client gửi giỏ hàng kèm idempotencyKey', 'Client sends the cart with an idempotencyKey'),
        L('Server chuẩn hoá địa chỉ, kiểm tra voucher và tính phí', 'Server normalises the address, checks the voucher and computes fees'),
        L('Mở giao dịch, khoá dòng sách (FOR UPDATE), trừ kho', 'Opens a transaction, locks book rows (FOR UPDATE), reserves stock'),
        L('Tạo đơn + bản ghi thanh toán; trùng key thì trả lại đúng đơn cũ', 'Creates the order and payment; a repeated key returns the same order'),
        L('Chuyển sang VNPay / hiện hướng dẫn chuyển khoản', 'Redirects to VNPay / shows bank transfer instructions'),
      ] },
      { title: L('Xác nhận thanh toán', 'Payment confirmation'), steps: [
        L('VNPay gọi IPN; SePay gọi webhook khi có tiền vào tài khoản', 'VNPay calls the IPN; SePay calls a webhook when money arrives'),
        L('Kiểm chữ ký / API key, số tài khoản và số tiền', 'Verify signature / API key, account number and amount'),
        L('Xử lý idempotent theo mã giao dịch, ghi payment_events', 'Idempotent by transaction id, record payment_events'),
        L('Đơn chuyển trạng thái, ghi order_events, gửi email', 'Order transitions, order_events recorded, email sent'),
      ] },
      { title: L('Trợ lý tìm sách', 'Book assistant'), steps: [
        L('Mỗi sách được nhúng thành vector 768 chiều (gemini-embedding-001)', 'Each book is embedded as a 768-dim vector (gemini-embedding-001)'),
        L('Câu hỏi được nhúng và tìm gần nhất bằng HNSW cosine', 'The question is embedded and matched with HNSW cosine search'),
        L('Gemini trả lời với 12 lượt hội thoại gần nhất, sách gắn mã [[book:ID]]', 'Gemini answers with the last 12 turns, books tagged as [[book:ID]]'),
        L('Server kiểm tra mã sách tồn tại rồi mới trả về; lỗi thì dùng bộ trả lời có sẵn', 'Server checks each book id exists before replying; on failure, canned answers'),
      ] },
    ],
    states: [{ title: L('Đơn hàng', 'Order'), states: ['pending', 'confirmed', 'processing', 'shipping', 'delivered'], note: L('Nhánh phụ: đơn chưa giao có thể chuyển sang cancelled, kèm ghi ai huỷ (khách, quản trị hay hệ thống); mỗi bước được lưu vào order_events.', 'Side branch: an undelivered order can move to cancelled, recording who cancelled (customer, admin or system); every step is stored in order_events.') }],
    api: [
      { group: 'Auth', endpoints: [['POST', '/api/auth/register', L('Đăng ký', 'Sign up')], ['POST', '/api/auth/login', L('Đăng nhập (cookie phiên)', 'Sign in (session cookie)')], ['POST', '/api/auth/forgot', L('Quên mật khẩu', 'Forgot password')], ['POST', '/api/auth/verify-email', L('Xác minh email', 'Verify email')]] },
      { group: 'Orders & payments', endpoints: [['POST', '/api/orders', L('Đặt hàng', 'Place order')], ['POST', '/api/vouchers/validate', L('Kiểm tra voucher', 'Validate voucher')], ['GET', '/api/payments/vnpay/ipn', L('IPN VNPay', 'VNPay IPN')], ['POST', '/api/payments/sepay/webhook', L('Webhook chuyển khoản', 'Bank transfer webhook')]] },
      { group: 'AI', endpoints: [['POST', '/api/ai/chat', L('Hội thoại với trợ lý', 'Chat with the assistant')], ['GET', '/api/ai/for-you', L('Gợi ý cá nhân hoá', 'Personalised picks')], ['GET', '/api/search/semantic', L('Tìm theo nghĩa', 'Semantic search')]] },
      { group: 'Ops', endpoints: [['GET', '/api/health', L('Còn sống', 'Liveness')], ['GET', '/api/ready', L('Sẵn sàng (đã nối DB)', 'Readiness (DB reachable)')]] },
    ],
    security: [
      L('Mật khẩu scrypt + muối ngẫu nhiên, so sánh thời gian hằng; đăng nhập sai vẫn tốn thời gian như đúng', 'scrypt passwords with random salt, constant-time compare; failed logins take as long as real ones'),
      L('Phiên bằng cookie HttpOnly, Secure khi chạy production', 'HttpOnly session cookies, Secure in production'),
      L('Rate limit lưu trong PostgreSQL nên đúng khi chạy nhiều tiến trình', 'Rate limits stored in PostgreSQL, correct across processes'),
      L('Máy chủ từ chối khởi động nếu biến môi trường còn giá trị mẫu', 'Server refuses to start if env vars still hold sample values'),
      L('Chỉ Caddy mở cổng; app và DB chỉ nghe 127.0.0.1', 'Only Caddy is exposed; app and DB listen on 127.0.0.1'),
    ],
    quality: [
      L('Vitest cho giao diện; test đơn vị và test API trên PostgreSQL thật', 'Vitest for the UI; unit tests and API tests against a real PostgreSQL'),
      L('GitHub Actions: lint, test, build, build image amd64 + arm64 rồi gọi /api/ready', 'GitHub Actions: lint, test, build, amd64 + arm64 images, then a /api/ready smoke test'),
      L('Sentry thu lỗi phía máy chủ và lỗi client', 'Sentry collects server and client errors'),
    ],
    decisions: [
      { d: L('Node http thuần thay vì Express', 'Plain Node http instead of Express'), why: L('Ít phụ thuộc, kiểm soát hoàn toàn định tuyến và lỗi.', 'Fewer dependencies, full control of routing and errors.') },
      { d: L('pgvector, có phương án real[] dự phòng', 'pgvector with a real[] fallback'), why: L('Chạy được cả khi máy chủ không có extension vector.', 'Works even where the vector extension is missing.') },
      { d: L('Chuỗi model Gemini dự phòng + tạm né model quá tải 2 phút', 'Gemini fallback chain with a 2-minute cool-down'), why: L('Khách không phải chờ khi model chính trả 429 / 503.', 'Customers do not wait when the main model returns 429 / 503.') },
    ],
    next: [L('Tiếp tục chỉnh sửa giao diện và cải tiến nhỏ', 'Ongoing UI polish and small improvements')],
  },

  /* ============================================================ PhoneNest */
  {
    id: 'phonenest', accent: '#2563eb', icon: 'phone', featured: true,
    tagline: L('Website bán điện thoại Spring Boot + React có VNPay, hậu mãi, quản trị kho và trợ lý AI.', 'A Spring Boot + React phone store with VNPay, after-sales, inventory admin and an AI assistant.'),
    platform: L('Web · đang chạy tại phonenest.io.vn', 'Web · live at phonenest.io.vn'),
    highlights: [
      L('Chống bán vượt kho bằng khoá bi quan theo thứ tự', 'Oversell protection with ordered pessimistic locks'),
      L('Phiên thanh toán trả trước, đơn chỉ tạo sau IPN', 'Prepaid sessions: orders only after the IPN'),
      L('Trợ lý AI thêm hàng vào giỏ bằng câu chat', 'AI assistant adds items to the cart from chat'),
      L('Nhật ký quản trị: ai sửa gì, trước / sau', 'Admin audit log: who changed what, before / after'),
    ],
    metrics: [
      { value: '39', label: L('entity JPA', 'JPA entities') },
      { value: '33', label: L('REST controller', 'REST controllers') },
      { value: '67', label: L('file test backend', 'backend test files') },
      { value: '158', label: L('commit', 'commits') },
    ],
    context: L(
      'Đồ án môn Lập trình WWW (Java), Nhóm 10 lớp DHKTPM19A, Khoa CNTT – ĐH Công nghiệp TP.HCM, GVHD ThS. Đặng Thị Thu Hà. Nhóm 5 người, tôi là nhóm trưởng (95/158 commit). Thời gian 10 – 12/2026.',
      'Final project of the WWW Programming (Java) course, Group 10, class DHKTPM19A, Faculty of IT – Industrial University of HCMC, supervised by Dang Thi Thu Ha, MSc. Team of 5, I was the team lead (95 of 158 commits). Oct – Dec 2026.',
    ),
    roleItems: [
      L('Bảo mật Spring Security + JWT', 'Spring Security + JWT'),
      L('Tồn kho và checkout, voucher', 'Inventory, checkout, vouchers'),
      L('Nhật ký quản trị, thống kê', 'Admin audit log, statistics'),
      L('Tìm kiếm AI (embedding, vector store)', 'AI search (embeddings, vector store)'),
      L('Tích hợp nhánh và review PR', 'Branch integration and PR review'),
    ],
    layers: [
      { name: 'React 19 + Vite', body: L('Trang khách và trang admin, React Router 7, Axios, xuất Excel bằng xlsx.', 'Customer and admin pages, React Router 7, Axios, Excel export with xlsx.') },
      { name: 'Spring Security + JWT', body: L('JwtFilter đọc Bearer token; vai trò suy từ bảng QuanTriVien. 401 khi chưa đăng nhập, 403 khi sai vai trò.', 'JwtFilter reads the Bearer token; the role comes from the QuanTriVien table. 401 when signed out, 403 on wrong role.') },
      { name: 'Controller → Service → Repository', body: L('Controller mỏng; service giữ nghiệp vụ; repository Khoa* chuyên khoá dòng. AOP ghi log, GlobalExceptionHandler trả lỗi thống nhất.', 'Thin controllers; services own business rules; Khoa* repositories do row locking. AOP logging, a GlobalExceptionHandler for uniform errors.') },
      { name: 'Spring AI 1.1', body: L('Gemini cho chat có tool calling, Ollama bge-m3 (1024 chiều) cho embedding, qwen2.5:7b dự phòng.', 'Gemini for chat with tool calling, Ollama bge-m3 (1024-dim) for embeddings, qwen2.5:7b as fallback.') },
      { name: 'MariaDB 12', body: L('Dữ liệu và vector kiểu VECTOR; Hibernate ddl-auto=none, mọi thay đổi qua migration đánh số kèm rollback.', 'Data and VECTOR columns; Hibernate ddl-auto=none, every change through numbered migrations with rollbacks.') },
    ],
    structure: `phonenest/
├── BE/phonenest/src/main/java/nhom10/phonenest/
│   ├── controller/        # 33 REST controllers (/api/...)
│   ├── service/           # business logic
│   │   └── ai/            # EmbeddingModel, VectorStore, ProductTools, ChatPriceGuard, SemanticSearch
│   ├── repository/        # Spring Data JPA, Khoa*Repository for row locks
│   ├── entity/ dto/ mapper/ enums/
│   ├── security/config/   # SecurityConfig, JwtFilter
│   ├── aspect/            # LoggingAspect
│   └── exception/         # AppException, GlobalExceptionHandler
├── FE/src/{pages,components,layouts,context,hooks,service,routes}
│   └── e2e/               # Playwright
├── DB/{schema,seed,migrations}   # numbered migrations + _rollback
└── API_DOCUMENTATION.md`,
    modules: [
      { actor: L('Khách hàng', 'Customers'), items: [
        L('Đăng ký, đăng nhập JWT, quên mật khẩu bằng OTP email; hồ sơ, sổ địa chỉ theo tỉnh / phường sau sáp nhập', 'Sign up, JWT sign-in, email OTP reset; profile, address book with post-merger provinces / wards'),
        L('Danh mục dạng cây; lọc theo hãng, giá, RAM, bộ nhớ, tồn kho, đánh giá; so sánh, yêu thích', 'Category tree; filters by brand, price, RAM, storage, stock, rating; compare, wishlist'),
        L('Giỏ hàng khách vãng lai đồng bộ khi đăng nhập; phí ship theo 4 vùng; voucher', 'Guest cart synced on sign-in; shipping by 4 zones; vouchers'),
        L('Hậu mãi: đổi trả 7 ngày, bảo hành theo phiên bản, khiếu nại', 'After-sales: 7-day returns, warranty per variant, complaints'),
        L('ChatBox AI tư vấn và thêm hàng vào giỏ', 'AI ChatBox for advice and adding to cart'),
      ] },
      { actor: L('Quản trị', 'Admins'), items: [
        L('Dashboard doanh thu, đơn theo trạng thái, bán chạy, hành vi người dùng', 'Revenue dashboard, orders by status, best sellers, user behaviour'),
        L('Sản phẩm, phiên bản, ảnh, thương hiệu, danh mục; phê duyệt bán từng phiên bản', 'Products, variants, images, brands, categories; per-variant sale approval'),
        L('Kho: nhập, điều chỉnh, sổ biến động; đơn hàng, hoàn tiền VNPay', 'Stock: receipts, adjustments, ledger; orders, VNPay refunds'),
        L('Xử lý hậu mãi, khuyến mãi, phí vận chuyển, khoá tài khoản, nhật ký hoạt động', 'After-sales handling, promotions, shipping fees, account locks, activity log'),
      ] },
    ],
    data: {
      groups: [
        { name: L('Tài khoản', 'Accounts'), entities: ['TaiKhoan', 'KhachHang', 'QuanTriVien', 'DiaChi', 'PasswordResetOtp'] },
        { name: L('Sản phẩm', 'Catalog'), entities: ['SanPham', 'PhienBanSanPham', 'ThongSoKyThuat', 'HinhAnhSanPham', 'ThuongHieu', 'LoaiSanPham'] },
        { name: L('Bán hàng', 'Sales'), entities: ['GioHang', 'DonHang', 'ChiTietDonHang', 'LichSuTrangThaiDonHang', 'ThanhToan', 'PhienThanhToan', 'CheckoutIdempotency', 'KhuyenMai', 'SuDungKhuyenMai', 'PhiVanChuyen'] },
        { name: L('Kho & hậu mãi', 'Stock & after-sales'), entities: ['BienDongKho', 'YeuCauDoiTra', 'ChiTietDoiTra', 'YeuCauHauMai', 'LichSuHauMai', 'HuyDonHang'] },
        { name: L('Tương tác', 'Engagement'), entities: ['DanhGia', 'HoiDap', 'Wishlist', 'ThongBao', 'HanhViNguoiDung', 'CuocHoiThoaiChat', 'TinNhanChat', 'NhatKyHoatDong'] },
      ],
      note: L('39 entity, đặt tên tiếng Việt theo đặc tả môn học.', '39 entities, named in Vietnamese to match the course specification.'),
    },
    flows: [
      { title: L('Thanh toán trả trước (VNPay)', 'Prepaid checkout (VNPay)'), steps: [
        L('FE gọi POST /checkout/payment với header Idempotency-Key', 'FE calls POST /checkout/payment with an Idempotency-Key header'),
        L('Backend tạo phiên thanh toán CHO_THANH_TOAN và payUrl', 'Backend creates a CHO_THANH_TOAN session and a payUrl'),
        L('VNPay gọi IPN: kiểm HMAC-SHA512, mã merchant, số tiền', 'VNPay calls the IPN: HMAC-SHA512, merchant code and amount are checked'),
        L('Kiểm lại giá, voucher, tồn kho rồi mới tạo đơn CHO_XAC_NHAN', 'Price, voucher and stock are re-checked, then the order is created as CHO_XAC_NHAN'),
        L('Không tạo được đơn sau khi thu tiền → phiên CAN_HOAN_TIEN, báo admin', 'If the order cannot be created after payment → CAN_HOAN_TIEN, admin notified'),
      ] },
      { title: L('Giữ kho khi nhiều người đặt', 'Stock under concurrent orders'), steps: [
        L('Sắp xếp các phiên bản trong đơn theo mã', 'Sort the order lines by variant id'),
        L('SELECT … FOR UPDATE lần lượt theo thứ tự đó', 'SELECT … FOR UPDATE in that order'),
        L('Trừ kho, ghi BienDongKho trong cùng giao dịch', 'Deduct stock and write BienDongKho in the same transaction'),
        L('Thứ tự cố định nên hai đơn không thể khoá chéo nhau', 'A fixed order means two orders can never deadlock'),
      ] },
      { title: L('ChatBox AI', 'AI ChatBox'), steps: [
        L('Chỉ người đã đăng nhập mới gọi được /api/chat', 'Only signed-in users can call /api/chat'),
        L('Gemini dùng PhoneNestProductTools tra sản phẩm thật', 'Gemini uses PhoneNestProductTools to look up real products'),
        L('"Thêm Redmi 13C màu đen vào giỏ" → CART_ADDED, chỉ với biến thể được phép bán', '"Add a black Redmi 13C to my cart" → CART_ADDED, only for sellable variants'),
        L('ChatPriceGuard chặn mọi số tiền không thuộc giá công bố', 'ChatPriceGuard blocks any amount that is not a published price'),
      ] },
    ],
    states: [
      { title: L('Đơn hàng', 'Order'), states: ['CHO_THANH_TOAN', 'CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_CHUAN_BI', 'DANG_GIAO', 'CHO_KHACH_XAC_NHAN', 'DA_GIAO'], note: L('Huỷ được tới DANG_CHUAN_BI; sau khi bàn giao vận chuyển thì không.', 'Cancellable up to DANG_CHUAN_BI; not after hand-over to the carrier.') },
      { title: L('Đổi / trả', 'Returns'), states: ['CHO_DUYET', 'DA_DUYET', 'DANG_XU_LY', 'HOAN_TAT'], note: L('Từ chối phải kèm lý do.', 'Rejections require a reason.') },
    ],
    api: [
      { group: 'Public', endpoints: [['POST', '/api/auth/login', L('Đăng nhập, trả JWT', 'Sign in, returns a JWT')], ['GET', '/api/products/{id}', L('Chi tiết sản phẩm', 'Product detail')], ['GET', '/api/search?q=', L('Tìm nhanh', 'Quick search')]] },
      { group: 'Customer', endpoints: [['POST', '/api/customer/checkout/payment', L('Tạo phiên thanh toán', 'Create a payment session')], ['PUT', '/api/customer/orders/{ma}/cancel', L('Huỷ đơn', 'Cancel order')], ['POST', '/api/customer/returns', L('Yêu cầu đổi / trả', 'Request a return')], ['POST', '/api/chat', L('Chat với trợ lý', 'Chat with the assistant')]] },
      { group: 'Admin', endpoints: [['PUT', '/api/admin/returns/{ma}/status', L('Xử lý đổi / trả', 'Handle a return')], ['PUT', '/api/admin/checkout-payment-sessions/{id}/refund', L('Ghi nhận hoàn tiền', 'Record a refund')]] },
      { group: 'Payment', endpoints: [['GET', '/api/payment/vnpay/ipn', L('IPN VNPay', 'VNPay IPN')]] },
    ],
    security: [
      L('Ba nhóm quyền Guest / Customer / Admin theo đường dẫn', 'Three roles, Guest / Customer / Admin, by path'),
      L('URL return của trình duyệt không được dùng làm bằng chứng đã trả tiền', 'The browser return URL is never treated as proof of payment'),
      L('Giới hạn tần suất gửi OTP; không ghi OTP hay nội dung email ra log', 'Rate-limited OTPs; OTPs and email bodies never logged'),
    ],
    quality: [
      L('JUnit 5 + Mockito + Spring Boot Test cho service và controller', 'JUnit 5 + Mockito + Spring Boot Test for services and controllers'),
      L('Playwright E2E: luồng phê duyệt bán và hồi quy', 'Playwright E2E: sale approval and regression flows'),
      L('Kiểm tra lược đồ khi khởi động để phát hiện thiếu migration', 'Schema check on start-up to catch missing migrations'),
    ],
    decisions: [
      { d: L('Khoá bi quan thay vì lạc quan', 'Pessimistic rather than optimistic locking'), why: L('Hàng hot bị tranh nhiều; thử lại liên tục tệ hơn chờ khoá ngắn.', 'Hot items are heavily contended; constant retries are worse than a short lock wait.') },
      { d: L('Không giữ kho trong lúc khách thanh toán', 'No stock hold while the customer pays'), why: L('Tránh kho bị "treo" bởi phiên bỏ dở; kiểm lại sau IPN, thiếu thì hoàn tiền.', 'Avoids stock stuck in abandoned sessions; re-check after the IPN, refund if short.') },
      { d: L('Phê duyệt bán theo từng phiên bản', 'Sale approval per variant'), why: L('Giá hoặc cấu hình bị sửa sau duyệt thì tự khoá bán.', 'If price or specs change after approval, the variant is locked from sale.') },
    ],
  },

  /* ============================================================ Commerce mobile */
  {
    id: 'commerce-platform-mobile', accent: '#7c3aed', icon: 'mobile', featured: true,
    tagline: L('Ứng dụng mobile React Native cho marketplace nhiều người bán: mua sắm, chat với người bán và trợ lý AI.', 'A React Native app for a multi-seller marketplace: shopping, chat with sellers and an AI assistant.'),
    platform: L('Mobile · React Native (Expo)', 'Mobile · React Native (Expo)'),
    highlights: [
      L('Ba vai trò trong một app: khách, người bán, quản trị', 'Three roles in one app: customer, seller, admin'),
      L('Chat thời gian thực qua WebSocket', 'Real-time chat over WebSocket'),
      L('129 file test Jest + RNTL', '129 Jest + RNTL test files'),
      L('Song ngữ, sáng / tối, token trong SecureStore', 'Bilingual, light / dark, tokens in SecureStore'),
    ],
    metrics: [
      { value: '32', label: L('màn hình', 'screens') },
      { value: '41', label: L('component', 'components') },
      { value: '129', label: L('file test', 'test files') },
      { value: '19', label: L('hook dữ liệu', 'data hooks') },
    ],
    context: L(
      'Dự án nhóm 2 người, 10 – 11/2026. Tôi phụ trách toàn bộ frontend mobile (58/73 commit của repo frontend). Backend Spring Boot, tài liệu PRD / SRS / ERD / hợp đồng API do nhóm cùng xây dựng.',
      'A 2-person team project, Oct – Nov 2026. I owned the entire mobile frontend (58 of 73 commits in the frontend repo). The Spring Boot backend and the PRD / SRS / ERD / API contract were built by the team together.',
    ),
    roleItems: [L('Toàn bộ frontend mobile', 'The whole mobile frontend'), L('Kiến trúc tầng api / services / hooks', 'api / services / hooks layering'), L('Kiểm thử component', 'Component tests')],
    layers: [
      { name: 'Screens & navigation', body: L('React Navigation: stack + tab chính, deep link, điều hướng từ thông báo.', 'React Navigation: stack + main tabs, deep links, navigation from notifications.') },
      { name: 'Hooks (TanStack Query)', body: L('useProducts, useCart, useCheckout, useOrders, useChatWebSocket… gom cache, retry, invalidation.', 'useProducts, useCart, useCheckout, useOrders, useChatWebSocket… own cache, retry and invalidation.') },
      { name: 'Services', body: L('Mỗi miền một service (cart, order, payment, seller, voucher…), không chứa UI.', 'One service per domain (cart, order, payment, seller, voucher…), no UI.') },
      { name: 'API client', body: L('Axios client, queryKeys tập trung, chuẩn hoá lỗi theo envelope của backend.', 'Axios client, central query keys, errors normalised from the backend envelope.') },
      { name: 'Backend (Spring Boot)', body: L('Spring Boot modular monolith (Java 21), PostgreSQL 16 + pgvector, Spring AI, VNPay sandbox.', 'Spring Boot modular monolith (Java 21), PostgreSQL 16 + pgvector, Spring AI, VNPay sandbox.') },
    ],
    structure: `commerce-platform-frontend-mobile/src/
├── screens/          # Home, Search, ProductDetail, Cart, Checkout, MyOrders, OrderDetail,
│   │                 # ChatRoom, ConversationList, AiAssistant, Seller*, Vouchers, Profile…
│   └── admin/        # users, seller approval, categories, carriers, vouchers
├── navigation/       # AppNavigator, MainTabs, linking, navigationRef
├── hooks/            # 19 TanStack Query hooks
├── services/         # 18 services (domain + tokenStorage, chatWebSocketClient)
├── api/              # client, config, errors, queryClient, queryKeys
├── components/       # ai/, chat/, common/, seller/
├── i18n/locales/     # vi, en
├── theme/ animation/ context/ utils/ types/
└── **/__tests__/     # Jest + React Native Testing Library`,
    modules: [
      { actor: L('Khách hàng', 'Customers'), items: [
        L('Đăng nhập, đăng ký, quên / đặt lại mật khẩu, hồ sơ', 'Sign in, sign up, forgot / reset password, profile'),
        L('Trang chủ, tìm kiếm có debounce, chi tiết sản phẩm, đánh giá có ảnh, shop người bán', 'Home, debounced search, product detail, reviews with photos, seller shop'),
        L('Giỏ hàng, voucher, thanh toán COD / VNPay, đơn của tôi, hành trình giao hàng', 'Cart, vouchers, COD / VNPay checkout, my orders, shipment timeline'),
        L('Trợ lý AI mua sắm; chat với người bán', 'AI shopping assistant; chat with sellers'),
      ] },
      { actor: L('Người bán', 'Sellers'), items: [L('Sản phẩm, tồn kho, xử lý đơn và tạo vận đơn', 'Products, stock, order handling and shipments')] },
      { actor: L('Quản trị', 'Admins'), items: [L('Người dùng, duyệt người bán, danh mục, đơn vị vận chuyển, voucher', 'Users, seller approval, categories, carriers, vouchers')] },
    ],
    data: {
      groups: [
        { name: L('Người dùng', 'Users'), entities: ['USER'] },
        { name: L('Danh mục', 'Catalog'), entities: ['CATEGORY', 'PRODUCT', 'REVIEW'] },
        { name: L('Mua bán', 'Commerce'), entities: ['CART_ITEM', 'ORDER', 'ORDER_ITEM', 'PAYMENT', 'VOUCHER'] },
        { name: L('Giao hàng', 'Shipping'), entities: ['SHIPMENT', 'SHIPMENT_ORDER_ITEM', 'CARRIER'] },
        { name: L('Trao đổi', 'Messaging'), entities: ['CONVERSATION', 'MESSAGE', 'AI_CHAT_SESSION', 'AI_MESSAGE'] },
      ],
      note: L('Một đơn có thể gồm hàng của nhiều người bán; mỗi người bán có vận đơn riêng.', 'One order can contain items from several sellers; each seller has its own shipment.'),
    },
    flows: [
      { title: L('Một đơn, nhiều người bán', 'One order, many sellers'), steps: [
        L('Khách đặt một đơn gồm hàng của nhiều shop', 'The customer places one order with items from several shops'),
        L('Mỗi người bán tạo vận đơn cho phần hàng của mình', 'Each seller creates a shipment for its own lines'),
        L('App hiện trạng thái theo từng vận đơn, không gộp thành một', 'The app shows each shipment status separately, never merged'),
        L('Khách xác nhận đã nhận, hoặc tự hoàn tất sau 3 ngày', 'The customer confirms receipt, or it completes after 3 days'),
      ] },
      { title: L('AI qua backend', 'AI through the backend'), steps: [
        L('App gửi câu hỏi tới /api/v1/ai, không bao giờ gọi LLM trực tiếp', 'The app sends questions to /api/v1/ai, never to an LLM directly'),
        L('Backend dùng Spring AI ChatClient với tool chỉ đọc + RAG chính sách', 'Backend uses Spring AI ChatClient with read-only tools + policy RAG'),
        L('LLM lỗi hoặc vượt hạn mức → trả lời theo luật (answeredBy = RULES)', 'LLM down or rate-limited → rule-based answer (answeredBy = RULES)'),
      ] },
    ],
    states: [
      { title: L('Đơn trả trước', 'Prepaid order'), states: ['PENDING', 'PAID', 'DELIVERED', 'COMPLETED'], note: L('Quá hạn thanh toán 24 giờ → CANCELLED, hoàn kho đúng một lần.', 'Unpaid after 24 h → CANCELLED, stock restored exactly once.') },
      { title: L('Vận đơn', 'Shipment'), states: ['PENDING', 'PREPARING', 'SHIPPED', 'DELIVERED'], note: L('SHIPPED → FAILED → RETURNED; chỉ RETURNED mới hoàn kho.', 'SHIPPED → FAILED → RETURNED; only RETURNED restores stock.') },
    ],
    api: [
      { group: 'Auth & catalog', endpoints: [['POST', '/api/v1/auth/login', L('Đăng nhập', 'Sign in')], ['GET', '/api/v1/products', L('Danh sách sản phẩm', 'List products')], ['GET', '/api/v1/sellers/{id}', L('Shop người bán', 'Seller shop')]] },
      { group: 'Orders', endpoints: [['POST', '/api/v1/orders', L('Tạo đơn', 'Create order')], ['PATCH', '/api/v1/orders/{id}/received', L('Xác nhận đã nhận', 'Confirm receipt')]] },
      { group: 'Chat & AI', endpoints: [['WS', '/ws/chat', L('Chat khách – người bán', 'Customer – seller chat')], ['POST', '/api/v1/ai/chat', L('Trợ lý mua sắm', 'Shopping assistant')]] },
    ],
    security: [
      L('Access / refresh token lưu trong Expo SecureStore, không lưu AsyncStorage', 'Access / refresh tokens in Expo SecureStore, never in AsyncStorage'),
      L('Không có khoá LLM trong app', 'No LLM keys inside the app'),
    ],
    quality: [
      L('Jest + React Native Testing Library cho hook, service, màn hình, điều hướng, i18n, theme', 'Jest + React Native Testing Library for hooks, services, screens, navigation, i18n, theme'),
      L('Tài liệu song ngữ: PRD, SRS, ERD, sơ đồ lớp, sequence diagram, hợp đồng API', 'Bilingual docs: PRD, SRS, ERD, class and sequence diagrams, API contract'),
    ],
    decisions: [
      { d: L('TanStack Query thay vì store toàn cục', 'TanStack Query instead of a global store'), why: L('Dữ liệu máy chủ có cache, retry và làm mới đúng chỗ.', 'Server data gets caching, retry and targeted refresh.') },
      { d: L('Tách api / services / hooks', 'api / services / hooks split'), why: L('Màn hình chỉ gọi hook; test được từng tầng riêng.', 'Screens only call hooks; each layer is testable on its own.') },
    ],
  },

  /* ============================================================ Lucent */
  {
    id: 'lucent', accent: '#16a34a', icon: 'leaf', featured: true,
    tagline: L('Trò chơi 3D góc nhìn thứ nhất về chăm sóc cây bồ công anh trong một thung lũng châu Âu, đồ hoạ bán chân thực.', 'A first-person 3D game about caring for dandelions in a European valley, with semi-realistic graphics.'),
    platform: L('Game 3D · Unity · Android & PC', '3D game · Unity · Android & PC'),
    highlights: [
      L('Shader PBR tự viết, lá xuyên sáng', 'Custom PBR shaders with translucent leaves'),
      L('Thế giới thung lũng tới 900 m', 'A valley world reaching 900 m'),
      L('Hạt bay theo gió thế giới', 'Seeds that follow world wind'),
      L('36/36 test EditMode', '36/36 EditMode tests'),
    ],
    metrics: [
      { value: '1 800', label: L('cây ở mức High', 'trees on High') },
      { value: '900 m', label: L('tầm nhìn núi xa', 'distant mountain range') },
      { value: '3', label: L('shader tự viết', 'custom shaders') },
      { value: '36/36', label: L('test EditMode', 'EditMode tests') },
    ],
    context: L('Dự án cá nhân, bắt đầu tháng 11/2026, đang làm. Tự làm thiết kế, lập trình gameplay, shader và kiểm thử.', 'A personal project started in November 2026, in progress. I do the design, gameplay code, shaders and tests.'),
    layers: [
      { name: 'World', body: L('Địa hình đi được ±80 m, trung cảnh 300 m, núi xa 900 m (shader Horizon); tường vô hình và hồi sinh khi rơi.', 'Walkable terrain ±80 m, mid-ground 300 m, distant mountains 900 m (Horizon shader); invisible walls and respawn.') },
      { name: 'Foliage', body: L('Rừng 3 tầng 250 / 1 000 / 1 800 cây; shader FoliagePBR 2 mặt, xuyên sáng SSS.', 'A 3-layer forest of 250 / 1,000 / 1,800 trees; two-sided FoliagePBR shader with SSS.') },
      { name: 'Weather', body: L('Sương mù và màu núi đổi theo thời tiết; mây ở độ cao 95 – 130 m.', 'Weather-driven fog and mountain colour; clouds at 95 – 130 m.') },
      { name: 'Gameplay', body: L('Camera FPP có đặt lại góc nhìn (phím R); bảng PlantDemo thu gọn được.', 'FPP camera with view reset (R key); collapsible PlantDemo panel.') },
    ],
    modules: [{ actor: L('Người chơi', 'Player'), items: [
      L('Đi bộ khám phá thung lũng theo đường mòn 2 nhánh', 'Walk the valley along a two-loop trail'),
      L('Chăm cây bồ công anh: lá héo, hạt bay theo gió', 'Care for dandelions: wilting leaves, seeds carried by wind'),
    ] }],
    flows: [{ title: L('Giữ lá héo không xuyên đất', 'Keeping wilted leaves above ground'), steps: [
      L('CPU: SolveGroundSafePitch tính góc nghiêng tối đa từ hình học lá', 'CPU: SolveGroundSafePitch computes the maximum pitch from leaf geometry'),
      L('GPU: vertex shader ép mọi đỉnh nằm trên mặt đất', 'GPU: the vertex shader clamps every vertex above the ground'),
      L('Test EditMode kiểm tra lá ở nhiều góc và độ dốc', 'EditMode tests check leaves at many angles and slopes'),
    ] }],
    quality: [L('Unity Test Framework: đợt 3D 24/24, đợt 4A 36/36 test EditMode', 'Unity Test Framework: phase 3D 24/24, phase 4A 36/36 EditMode tests'), L('Làm theo từng đợt có nghiệm thu', 'Built in phases with acceptance checks')],
    challenges: [
      { c: L('Lá héo xuyên xuống đất', 'Wilted leaves clipping into the ground'), s: L('Kết hợp ràng buộc trên CPU và vertex shader', 'A CPU constraint combined with a vertex-shader clamp') },
      { c: L('Hạt không bay theo gió thế giới', 'Seeds ignoring world wind'), s: L('Particle System chuyển sang World space, tách lực thổi ban đầu khỏi gia tốc gió', 'World-space Particle System, initial blow force separated from wind acceleration') },
      { c: L('Vượt ngân sách tam giác và draw call (đợt 4A)', 'Triangle and draw-call budgets exceeded (phase 4A)'), s: L('Đang xử lý ở đợt tiếp theo', 'Being addressed in the next phase') },
    ],
    next: [L('Tối ưu ngân sách render cho Android', 'Bring the render budget within Android limits'), L('Sửa góc nhìn núi bị vành rừng che', 'Fix mountains hidden by the forest rim')],
  },

  /* ============================================================ PDW */
  {
    id: 'personal-workspace', accent: '#0f766e', icon: 'workspace',
    tagline: L('Nền tảng hỗ trợ phát triển phần mềm thông minh, và cũng chính là website bạn đang xem.', 'An intelligent software development platform, and also the very site you are reading.'),
    platform: L('Web · React + Spring Boot + Python', 'Web · React + Spring Boot + Python'),
    highlights: [
      L('5 dịch vụ trong Docker Compose', '5 services in Docker Compose'),
      L('Database, Redis, Python không mở cổng ra ngoài', 'Database, Redis and Python not exposed'),
      L('Song ngữ, Bento Grid, animation', 'Bilingual, Bento Grid, motion'),
      L('Giao từng bản có danh sách kiểm tra', 'Shipped in versions with check lists'),
    ],
    metrics: [
      { value: '5', label: L('dịch vụ', 'services') },
      { value: '3', label: L('ngôn ngữ backend / web', 'languages') },
      { value: '15+', label: L('module workspace', 'workspace modules') },
      { value: 'v0.4.0', label: L('phiên bản', 'version') },
    ],
    context: L('Khoá luận tốt nghiệp, thực hiện cá nhân, bắt đầu 27/11/2026. Mục tiêu: nâng một workspace cá nhân thành nền tảng Software Engineering Intelligence.', 'Graduation thesis, done individually, started 27 Nov 2026. Goal: grow a personal workspace into a Software Engineering Intelligence platform.'),
    layers: [
      { name: 'Web (React 19)', body: L('Trang hồ sơ công khai và workspace riêng; Tailwind CSS 4, Zustand, Motion.', 'Public profile and private workspace; Tailwind CSS 4, Zustand, Motion.') },
      { name: 'API (Spring Boot 4.2, Java 21)', body: L('Định danh, phân quyền, nghiệp vụ; điều phối dịch vụ Python; Flyway migration.', 'Identity, authorization, business logic; coordinates the Python service; Flyway migrations.') },
      { name: 'Intel (FastAPI)', body: L('Parsing, AI, phân tích dữ liệu; từ v0.1.3 có thu thập và tóm tắt tin tức.', 'Parsing, AI, data analysis; from v0.1.3 also news collection and summaries.') },
      { name: 'PostgreSQL 16 + pgvector, Redis', body: L('Dữ liệu, vector, graph dạng bảng; cache.', 'Data, vectors, a table-based graph; cache.') },
    ],
    structure: `Personal-Digital-Workspace/
├── apps/web/          # React 19 + Vite + Tailwind
│   └── src/{pages/public, pages/ws, components, data, store, i18n}
├── services/api/      # Spring Boot 4.2 · Java 21 · Flyway
├── services/intel/    # FastAPI · Python 3.13
├── docs/              # use cases, architecture, data model, threat model, ADR, roadmap
├── docker-compose.yml # db · redis · intel · api · web
└── .github/workflows/ci.yml`,
    modules: [
      { actor: L('Công khai', 'Public'), items: [L('Hồ sơ lập trình viên: tổng quan, giới thiệu, dự án dạng tài liệu, kỹ năng, hành trình', 'Developer profile: overview, about, documented projects, skills, journey')] },
      { actor: L('Workspace', 'Workspace'), items: [
        L('Dự án, Garden (ghi chú có wikilink), Knowledge graph, Nhật ký, Career & CV', 'Projects, Garden (wikilinked notes), knowledge graph, journal, Career & CV'),
        L('Tin tức từ báo chính thống, tìm kiếm, tóm tắt Việt / Anh', 'News from official outlets, search, Vietnamese / English summaries'),
        L('Studio, File Lab, Sandbox', 'Studio, File Lab, Sandbox'),
      ] },
    ],
    decisions: [
      { d: L('Spring Boot + Python thay vì một ngôn ngữ', 'Spring Boot + Python rather than one language'), why: L('Java cho nghiệp vụ và bảo mật; Python cho hệ sinh thái AI và xử lý văn bản.', 'Java for business logic and security; Python for the AI and text-processing ecosystem.') },
      { d: L('PostgreSQL + pgvector cho cả vector', 'PostgreSQL + pgvector for vectors too'), why: L('Một cơ sở dữ liệu, ít thành phần phải vận hành.', 'One database, fewer moving parts.') },
    ],
    next: [L('v0.2.0 Access Gate và đăng nhập thật', 'v0.2.0 access gate and real sign-in'), L('v0.4.0 Import và phân tích repository', 'v0.4.0 repository import and analysis'), L('v0.6.0 AI có trích dẫn', 'v0.6.0 AI with citations'), L('v0.10.0 Knowledge Graph', 'v0.10.0 knowledge graph')],
  },

  /* ============================================================ Train ticketing */
  {
    id: 'quan-ly-ban-ve-tau', accent: '#b45309', icon: 'train',
    tagline: L('Ứng dụng desktop Java bán, đổi, trả vé tàu tại nhà ga, kèm hoá đơn, mã QR và thống kê doanh thu.', 'A Java desktop app for selling, exchanging and refunding train tickets at the station, with invoices, QR codes and revenue reports.'),
    platform: L('Desktop · Java Swing + SQL Server', 'Desktop · Java Swing + SQL Server'),
    highlights: [
      L('12 use case được đặc tả đầy đủ', '12 fully specified use cases'),
      L('Lược đồ 14 bảng', 'A 14-table schema'),
      L('Xuất vé PDF và mã QR', 'PDF tickets and QR codes'),
      L('Biểu đồ doanh thu', 'Revenue charts'),
    ],
    metrics: [
      { value: '12', label: L('use case', 'use cases') },
      { value: '14', label: L('bảng CSDL', 'database tables') },
      { value: '4', label: L('tầng mã nguồn', 'code layers') },
      { value: '2025', label: L('năm hoàn thành', 'completed') },
    ],
    context: L('Đồ án cuối kỳ môn Phát triển ứng dụng, Nhóm 05 (4 thành viên), lớp DHKHMT19B, GVHD ThS. Phạm Thanh Hùng. Phần của tôi: khảo sát quy định, sơ đồ activity, sơ đồ lớp, lược đồ CSDL và một số màn hình.', 'Final project of the Application Development course, Group 05 (4 members), class DHKHMT19B, supervised by Pham Thanh Hung, MSc. My part: rules survey, activity diagrams, class diagram, database schema and some screens.'),
    roleItems: [L('Sơ đồ activity, sơ đồ lớp', 'Activity and class diagrams'), L('Lược đồ cơ sở dữ liệu', 'Database schema'), L('Một số màn hình giao diện', 'Some UI screens')],
    layers: [
      { name: 'View (Swing + FlatLaf)', body: L('Màn hình bán vé, chọn ghế, giỏ vé, quản lý, thống kê.', 'Ticketing, seat selection, ticket cart, management and report screens.') },
      { name: 'Service', body: L('Quy tắc bán / đổi / trả vé, khuyến mãi, thuế.', 'Selling / exchange / refund rules, promotions, taxes.') },
      { name: 'DAO (JDBC)', body: L('Truy vấn SQL Server qua mssql-jdbc.', 'SQL Server queries through mssql-jdbc.') },
      { name: 'Model', body: L('Lớp thực thể ánh xạ 14 bảng.', 'Entity classes mapping the 14 tables.') },
    ],
    modules: [
      { actor: L('Nhân viên bán vé', 'Ticket clerk'), items: [L('Tìm hành trình, chọn ghế, giỏ vé, nhập khách hàng, thanh toán', 'Search trips, pick seats, ticket cart, customer details, payment'), L('Đổi vé, trả vé, kiểm tra vé', 'Exchange, refund and check tickets'), L('In vé / hoá đơn PDF, mã QR', 'Print PDF tickets / invoices, QR codes')] },
      { actor: L('Quản lý', 'Manager'), items: [L('Chuyến đi, khách hàng, nhân viên, khuyến mãi, hoá đơn', 'Trips, customers, staff, promotions, invoices'), L('Báo cáo doanh thu bằng biểu đồ', 'Revenue reports with charts')] },
    ],
    data: { groups: [
      { name: L('Con người', 'People'), entities: ['NhanVien', 'TaiKhoan', 'KhachHang'] },
      { name: L('Hạ tầng', 'Network'), entities: ['TuyenDuong', 'Tau', 'Toa', 'Ghe', 'ChuyenTau'] },
      { name: L('Bán vé', 'Ticketing'), entities: ['Ve', 'KhuyenMai', 'Thue', 'ThanhToan', 'HoaDon', 'ChiTietHoaDon'] },
    ] },
    flows: [{ title: L('Bán vé (UC001)', 'Sell a ticket (UC001)'), steps: [
      L('Chọn ga đi, ga đến, ngày', 'Pick departure, arrival and date'),
      L('Chọn chuyến, toa và ghế còn trống', 'Choose a trip, carriage and free seat'),
      L('Thêm vào giỏ vé, nhập thông tin khách', 'Add to the ticket cart, enter customer details'),
      L('Áp khuyến mãi, tính thuế, thanh toán', 'Apply promotion, compute tax, pay'),
      L('Lập hoá đơn, in vé PDF có mã QR', 'Issue the invoice, print a PDF ticket with QR'),
    ] }],
    quality: [L('Báo cáo đặc tả 12 use case: thêm vé, tìm khách hàng, tìm nhân viên, đổi vé, báo cáo doanh thu, đăng nhập, tìm vé, thêm khách hàng, ẩn nhân viên, quản lý hoá đơn, thêm khuyến mãi, trả vé', 'Report specifies 12 use cases: add ticket, find customer, find staff, exchange, revenue report, sign in, find ticket, add customer, hide staff, invoice management, add promotion, refund')],
  },
]

export const docById = (id: string) => projectDocs.find((d) => d.id === id)
