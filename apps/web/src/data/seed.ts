import type { Activity, Article, Cv, CvVersion, Entry, Job, Link, Note, Project, StudioFile } from './types'
import type { Loc } from '@/i18n'

/**
 * Real data of NHUTDOAN (Nguyễn Nhựt Đoàn). Every fact below comes from NHUTDOAN's own message or from
 * the project files they provided (README, package.json/pom.xml, docs, report). Fields with no source are
 * left empty on purpose and hidden in the UI; fill them in through the workspace, never with guesses.
 * Sources per project are listed in docs/DATA-SOURCES.md.
 */

export const profile: {
  name: string
  handle: string
  headline: Loc
  location: Loc
  focus: Loc
  career: Loc
  intro: Loc
  stack: string[]
} = {
  name: 'Nguyễn Nhựt Đoàn',
  handle: 'NHUTDOAN',
  headline: {
    vi: 'Sinh viên năm 4 · Kỹ thuật phần mềm · Trường Đại học Công nghiệp TP. Hồ Chí Minh',
    en: '4th-year Software Engineering student · Industrial University of Ho Chi Minh City',
  },
  location: { vi: 'TP. Hồ Chí Minh', en: 'Ho Chi Minh City, Vietnam' },
  focus: {
    vi: 'Khoá luận: nền tảng hỗ trợ phát triển phần mềm thông minh (Personal Digital Workspace)',
    en: 'Graduation project: an intelligent software development platform (Personal Digital Workspace)',
  },
  career: { vi: '', en: '' },
  intro: {
    vi: 'Sinh viên năm 4 chuyên ngành Kỹ thuật phần mềm (hệ Kỹ sư, 2023 – 2028) tại Trường Đại học Công nghiệp TP. Hồ Chí Minh. Xây sản phẩm trọn vòng từ dữ liệu, API đến giao diện web và mobile: nhà sách trực tuyến Zenith Books (đang chạy tại zenithbooks.io.vn), website bán điện thoại PhoneNest (đang chạy tại phonenest.io.vn), ứng dụng mobile cho marketplace thương mại điện tử, trò chơi 3D Lucent và ứng dụng bán vé tàu Java.',
    en: '4th-year Software Engineering student (Engineer programme, 2023 – 2028) at the Industrial University of Ho Chi Minh City. Builds products end to end, from data and APIs to web and mobile interfaces: the Zenith Books online bookstore (live at zenithbooks.io.vn), the PhoneNest phone store (live at phonenest.io.vn), a mobile app for an e-commerce marketplace, the Lucent 3D game and a Java train ticketing app.',
  },
  stack: ['JavaScript', 'TypeScript', 'React', 'React Native', 'Node.js', 'Java', 'Spring Boot', 'PostgreSQL', 'MariaDB', 'Unity', 'Docker'],
}

export const links: Link[] = [
  { label: 'GitHub', url: 'https://github.com/nhutdoan-code', kind: 'github' },
  { label: 'nhutdoan2005@gmail.com', url: 'mailto:nhutdoan2005@gmail.com', kind: 'email' },
  { label: '0389122734', url: 'tel:0389122734', kind: 'phone' },
]

const t = (id: string, title: string, status: 'todo' | 'doing' | 'done', created: string) => ({ id, title, status, created })
const emptyCase = { problem: '', motivation: '', objectives: [], architecture: '', decisions: [], challenges: [], features: [], lessons: [], future: [] }

export const seedProjects: Project[] = [
  {
    id: 'personal-workspace',
    name: 'Personal Digital Workspace',
    summary: 'Khoá luận tốt nghiệp: nền tảng hỗ trợ phát triển phần mềm thông minh tích hợp phân tích mã nguồn, quản lý tri thức kỹ thuật và khai thác dữ liệu ứng dụng AI.',
    status: 'active',
    kind: 'research',
    start: '2026-11-27',
    updated: '2026-12-03',
    stack: ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS', 'Spring Boot', 'Java 21', 'Python', 'FastAPI', 'PostgreSQL', 'pgvector', 'Redis', 'Docker Compose'],
    repo: '',
    role: 'Cá nhân · khoá luận tốt nghiệp',
    visibility: 'public',
    tags: ['khoá luận', 'ai', 'software-engineering'],
    objective: 'v0.1.1: thông tin thật và song ngữ Anh–Việt. Tiếp theo v0.2.0: Access Gate và đăng nhập thật.',
    diagram: 'pdw',
    caseStudy: {
      problem: 'Mã nguồn, tài liệu, quyết định kỹ thuật và dữ liệu phát triển nằm rời rạc; AI hỏi đáp thông thường không hiểu cấu trúc repository và dễ trả lời không có căn cứ.',
      motivation: 'Nâng cấp Personal Digital Workspace thành nền tảng Software Engineering Intelligence làm đề tài khoá luận tốt nghiệp.',
      objectives: [
        'Repository Intelligence: import, phân tích, tìm kiếm repository; AI trả lời có trích dẫn mã nguồn',
        'Data Intelligence: thu thập, phân tích, phát hiện bất thường, báo cáo từ dữ liệu phát triển',
        'Knowledge Engineering: knowledge graph có nguồn gốc, phân tích tác động thay đổi, Project Memory',
        'Security & Infrastructure: truy cập bằng lời mời / access key, phân quyền, cô lập project, audit',
      ],
      architecture: 'Web React gọi API Spring Boot; API điều phối dịch vụ Python FastAPI (parsing, AI, phân tích dữ liệu), PostgreSQL + pgvector và Redis. Database, Redis và dịch vụ Python nằm trong mạng nội bộ Docker, không mở cổng ra ngoài.',
      decisions: ['Spring Boot cho định danh, phân quyền, nghiệp vụ; Python cho parsing, AI, phân tích dữ liệu', 'PostgreSQL + pgvector cho dữ liệu, vector và graph dạng bảng', 'Giao từng version nhỏ, có danh sách kiểm tra trước khi sang version sau'],
      challenges: [],
      features: ['v0.0.1: portfolio công khai và workspace cá nhân (Dự án, Garden, Nhật ký, Career, Tin tức, Studio, File Lab, Sandbox)', 'v0.1.0: monorepo, backend Spring Boot + FastAPI + PostgreSQL/pgvector + Redis chạy bằng Docker Compose', 'v0.1.1: dữ liệu thật, song ngữ Anh–Việt'],
      lessons: [],
      future: ['v0.2.0 Access Gate', 'v0.4.0 Import và phân tích repository', 'v0.6.0 AI có trích dẫn', 'v0.9.0 Data Intelligence', 'v0.10.0 Knowledge Graph'],
    },
    tasks: [t('p1', 'v0.1.0 Nền tảng', 'done', '2026-12-03'), t('p2', 'v0.1.1 Dữ liệu thật + song ngữ', 'doing', '2026-12-03'), t('p3', 'v0.2.0 Access Gate', 'todo', '2026-12-03')],
    docs: '# Personal Digital Workspace\n\nXem `README.md`, `docs/` và `CHANGELOG.md` trong mã nguồn.',
    en: {
      summary: 'Graduation project: an intelligent software development platform combining source code analysis, technical knowledge management and AI-driven data analysis.',
      role: 'Solo · graduation project',
      objective: 'v0.1.1: real data and English–Vietnamese UI. Next, v0.2.0: access gate and real sign-in.',
      caseStudy: {
        problem: 'Source code, documents, technical decisions and development data are scattered; generic AI chat does not understand repository structure and often answers without evidence.',
        motivation: 'Grow Personal Digital Workspace into a Software Engineering Intelligence platform as the graduation project.',
        objectives: [
          'Repository Intelligence: import, analyse and search repositories; AI answers that cite source code',
          'Data Intelligence: collect and analyse development data, detect anomalies, generate reports',
          'Knowledge Engineering: knowledge graph with provenance, change impact analysis, Project Memory',
          'Security & Infrastructure: invite / access-key entry, roles, project isolation, audit',
        ],
        architecture: 'A React web app calls a Spring Boot API; the API coordinates a Python FastAPI service (parsing, AI, data analysis), PostgreSQL + pgvector and Redis. Database, Redis and the Python service sit on an internal Docker network with no ports exposed.',
        decisions: ['Spring Boot for identity, authorization and business logic; Python for parsing, AI and data analysis', 'PostgreSQL + pgvector for data, vectors and a table-based graph', 'Small versions, each with a check list, approved before the next one starts'],
        features: ['v0.0.1: public portfolio and personal workspace (Projects, Garden, Journal, Career, News, Studio, File Lab, Sandbox)', 'v0.1.0: monorepo, Spring Boot + FastAPI + PostgreSQL/pgvector + Redis backend on Docker Compose', 'v0.1.1: real data, English–Vietnamese UI'],
        future: ['v0.2.0 Access gate', 'v0.4.0 Repository import and analysis', 'v0.6.0 AI with citations', 'v0.9.0 Data Intelligence', 'v0.10.0 Knowledge Graph'],
      },
    },
  },
  {
    id: 'zenith-books',
    name: 'Zenith Books',
    summary: 'Website bán sách trực tuyến: cửa hàng sách, sách nói, truyện đọc theo chương, giỏ hàng và thanh toán, trợ lý gợi ý sách, trang quản trị; song ngữ Việt–Anh.',
    status: 'completed',
    kind: 'personal',
    start: '2026-04',
    updated: '2026-11-23',
    stack: ['React 19', 'Vite', 'React Router', 'Recharts', 'Node.js', 'PostgreSQL', 'Docker Compose', 'Caddy', 'Vitest', 'GitHub Actions'],
    repo: 'https://github.com/nhutdoan-code/ZENITH',
    demo: 'https://zenithbooks.io.vn',
    role: 'Làm một mình',
    visibility: 'public',
    tags: ['web', 'e-commerce'],
    objective: 'Đã xong phần chính; chỉ còn chỉnh sửa, cải tiến nhỏ.',
    diagram: 'zenith',
    caseStudy: {
      ...emptyCase,
      architecture: 'Giao diện React + Vite; máy chủ API Node.js (thư viện pg, nodemailer, Sentry) dùng PostgreSQL. Khi triển khai: Docker Compose gồm Caddy (HTTPS tự động) → ứng dụng Node (API + giao diện) → PostgreSQL, kèm dịch vụ sao lưu hằng ngày; chỉ Caddy mở cổng ra internet.',
      features: [
        'Trang chủ, cửa hàng có lọc theo thể loại / giá / đánh giá, sắp xếp, phân trang; trang chi tiết sách',
        'Giỏ hàng, thanh toán (COD / chuyển khoản, VNPay), lịch sử đơn hàng',
        'Trợ lý AI tìm sách chạy phía client, nhận mô tả bằng tiếng Việt hoặc tiếng Anh',
        'Sách nói: giọng đọc Microsoft Azure TTS hoặc file thu sẵn; truyện và trình đọc theo chương; bảng xếp hạng',
        'Quản trị: dashboard, sách, đơn hàng, người dùng, voucher, flash sale, kiểm duyệt, cài đặt thanh toán; trang cho tác giả',
        'Đổi giao diện sáng / tối, đổi ngôn ngữ Việt / Anh',
        'Xác minh email và đặt lại mật khẩu qua SMTP',
        'Kiểm thử giao diện (Vitest) và API; CI GitHub Actions build Docker cho amd64 + arm64',
      ],
    },
    tasks: [],
    docs: '',
    en: {
      role: 'Solo',
      objective: 'Main work is done; only small fixes and improvements remain.',
      summary: 'Online bookstore: book shop, audiobooks, chapter-based stories, cart and checkout, a book recommendation assistant and an admin area; Vietnamese–English UI.',
      caseStudy: {
        architecture: 'React + Vite frontend; a Node.js API server (pg, nodemailer, Sentry) on PostgreSQL. In production, Docker Compose runs Caddy (automatic HTTPS) → the Node app (API + UI) → PostgreSQL, plus a daily backup service; only Caddy is exposed to the internet.',
        features: [
          'Home, shop with category / price / rating filters, sorting and pagination; book detail page',
          'Cart, checkout (cash on delivery / bank transfer, VNPay), order history',
          'Client-side AI book finder that takes Vietnamese or English descriptions',
          'Audiobooks with Microsoft Azure TTS voices or uploaded recordings; stories with a chapter reader; rankings',
          'Admin: dashboard, books, orders, users, vouchers, flash sales, moderation, payment settings; author dashboard',
          'Light / dark theme, Vietnamese / English UI',
          'Email verification and password reset over SMTP',
          'UI tests (Vitest) and API tests; GitHub Actions CI building Docker images for amd64 + arm64',
        ],
      },
    },
  },
  {
    id: 'commerce-platform-mobile',
    name: 'E-Commerce Marketplace — Mobile',
    summary: 'Ứng dụng mobile React Native (Expo) cho marketplace thương mại điện tử nhiều người bán: mua sắm, chat với người bán, trợ lý AI.',
    status: 'completed',
    kind: 'team',
    start: '2026-10',
    updated: '2026-11-05',
    stack: ['React Native', 'Expo', 'TypeScript', 'React Navigation', 'TanStack Query', 'Axios', 'i18next', 'Expo SecureStore', 'Jest'],
    repo: 'https://github.com/e-commercial-marketplace/commerce-platform-frontend-mobile',
    role: 'Frontend mobile (React Native / Expo)',
    visibility: 'public',
    tags: ['mobile', 'e-commerce', 'team'],
    objective: '',
    diagram: 'commerce',
    caseStudy: {
      ...emptyCase,
      architecture: 'Client React Native (Expo) gọi REST API của backend Spring Boot (modular monolith, Java 21, PostgreSQL 16 + pgvector, Redis, Spring AI) do nhóm xây; WebSocket cho chat giữa khách hàng và người bán. App không gọi trực tiếp LLM: yêu cầu AI đi qua backend.',
      features: [
        'Đăng nhập, đăng ký, quên / đặt lại mật khẩu, hồ sơ, đổi mật khẩu; token lưu bằng Expo SecureStore',
        'Trang chủ, tìm kiếm, chi tiết sản phẩm, đánh giá, trang shop người bán',
        'Giỏ hàng, thanh toán, voucher, đơn hàng của tôi, chi tiết đơn và hành trình vận chuyển',
        'Trợ lý AI mua sắm; chat với người bán (danh sách hội thoại, phòng chat)',
        'Người bán: quản lý sản phẩm, tồn kho, xử lý đơn và tạo vận đơn',
        'Quản trị: người dùng, duyệt người bán, danh mục, đơn vị vận chuyển, voucher',
        'Đổi ngôn ngữ và giao diện; kiểm thử component bằng Jest + React Native Testing Library',
      ],
    },
    tasks: [],
    docs: '',
    en: {
      name: 'E-Commerce Marketplace — Mobile',
      summary: 'React Native (Expo) mobile app for a multi-seller e-commerce marketplace: shopping, chat with sellers, an AI assistant.',
      role: 'Mobile frontend (React Native / Expo)',
      caseStudy: {
        architecture: 'The React Native (Expo) client calls the REST API of the team\'s Spring Boot backend (modular monolith, Java 21, PostgreSQL 16 + pgvector, Redis, Spring AI); WebSocket carries customer–seller chat. The app never calls an LLM directly: AI requests go through the backend.',
        features: [
          'Sign in, sign up, forgot / reset password, profile, change password; tokens stored in Expo SecureStore',
          'Home, search, product detail, reviews, seller shop page',
          'Cart, checkout, vouchers, my orders, order detail and shipment timeline',
          'AI shopping assistant; customer–seller chat (conversation list, chat room)',
          'Seller: products, stock, order handling and shipments',
          'Admin: users, seller approval, categories, carriers, vouchers',
          'Language and theme switching; component tests with Jest + React Native Testing Library',
        ],
      },
    },
  },
  {
    id: 'lucent',
    name: 'Lucent',
    summary: 'Trò chơi 3D góc nhìn thứ nhất (FPP) mô phỏng chăm sóc cây bồ công anh và khám phá thiên nhiên trong khu vườn nông thôn châu Âu; đồ hoạ bán chân thực. Unity 2022.3 LTS, cho Android (ngang) và PC.',
    status: 'active',
    kind: 'personal',
    start: '2026-11',
    updated: '2026-11-17',
    stack: ['Unity 2022.3 LTS', 'C#', 'Shader (PBR)', 'Blender', 'Unity Test Framework'],
    repo: '',
    role: 'Làm một mình',
    visibility: 'public',
    tags: ['game', '3d', 'unity'],
    objective: 'Đợt 4A (rừng bao quanh & núi xa) chờ nghiệm thu.',
    caseStudy: {
      ...emptyCase,
      features: [
        'Thế giới thung lũng kín: địa hình đi được ±80 m, trung cảnh tới 300 m, núi xa tới 900 m (shader Lucent/Horizon)',
        'Rừng 3 tầng (250 / 1 000 / 1 800 cây ở mức High), đường mòn 2 nhánh vòng, tường vô hình và hồi sinh khi rơi',
        'Sương mù và màu núi đổi theo thời tiết; mây ở độ cao 95–130 m',
        'Vertical slice bán chân thực: mô hình OBJ có UV, bộ texture PBR; shader Lucent/FoliagePBR và Lucent/SurfacePBR (2 mặt, xuyên sáng SSS)',
        'Lá héo không xuyên đất: thuật toán SolveGroundSafePitch trên CPU kết hợp ràng buộc trong vertex shader',
        'Hạt bồ công anh bay theo vector gió thế giới (Particle System, World space)',
        'Camera FPP có nút / phím R đặt lại góc nhìn; bảng điều khiển PlantDemo thu gọn được',
      ],
      challenges: [
        { challenge: 'Lá héo xuyên xuống đất', solution: 'SolveGroundSafePitch giới hạn góc nghiêng theo hình học lá; vertex shader ép mọi đỉnh nằm trên mặt đất' },
        { challenge: 'Hạt không bay theo gió thế giới', solution: 'Chuyển Particle System sang World space, tách lực thổi ban đầu khỏi gia tốc gió' },
      ],
      future: ['Tồn tại Đợt 4A: vượt ngân sách tam giác và draw call; núi bị vành rừng che ở góc nhìn trong vườn'],
    },
    tasks: [t('lu1', 'Đợt 3D: vertical slice bán chân thực (24/24 test EditMode PASS)', 'done', '2026-11-17'), t('lu2', 'Đợt 4A: rừng bao quanh & núi xa (36/36 test EditMode PASS)', 'doing', '2026-11-17')],
    docs: '',
    en: {
      role: 'Solo',
      summary: 'First-person (FPP) 3D game about caring for dandelions and exploring nature in a rural European garden, with semi-realistic graphics. Unity 2022.3 LTS, targeting Android (landscape) and PC.',
      objective: 'Phase 4A (surrounding forest & distant mountains) awaiting acceptance.',
      caseStudy: {
        features: [
          'Enclosed valley world: walkable terrain ±80 m, mid-ground to 300 m, distant mountains to 900 m (Lucent/Horizon shader)',
          '3-layer forest (250 / 1,000 / 1,800 trees on High), a trail with 2 loops, invisible walls and respawn on fall',
          'Weather-driven fog and mountain colour; clouds at 95–130 m',
          'Semi-realistic vertical slice: UV-unwrapped OBJ models, PBR texture sets; Lucent/FoliagePBR and Lucent/SurfacePBR shaders (two-sided, SSS translucency)',
          'Wilted leaves never clip into the ground: CPU SolveGroundSafePitch plus a vertex-shader constraint',
          'Dandelion seeds follow the world wind vector (World-space Particle System)',
          'FPP camera with a reset button / R key; collapsible PlantDemo control panel',
        ],
        challenges: [
          { challenge: 'Wilted leaves clipping into the ground', solution: 'SolveGroundSafePitch limits leaf pitch from leaf geometry; the vertex shader clamps every vertex above ground' },
          { challenge: 'Seeds ignoring world wind', solution: 'World-space Particle System, with the initial blow force separated from wind acceleration' },
        ],
        future: ['Open issues from phase 4A: triangle and draw-call budgets exceeded; mountains hidden by the forest rim from inside the garden'],
      },
    },
  },
  {
    id: 'phonenest',
    name: 'PhoneNest',
    summary: 'Đồ án môn Lập trình WWW (Java), Nhóm 10: website giới thiệu và bán điện thoại trực tuyến có thanh toán VNPay, hậu mãi, trang quản trị, trợ lý AI tư vấn và tìm kiếm ngữ nghĩa.',
    status: 'completed',
    kind: 'coursework',
    start: '2026-10',
    updated: '2026-12-02',
    stack: ['Java 21', 'Spring Boot 3.5', 'Spring Security', 'JWT', 'Spring Data JPA', 'Spring AI', 'MariaDB', 'React 19', 'Vite', 'React Router', 'Axios', 'JUnit 5', 'Mockito', 'Playwright'],
    repo: 'https://github.com/nhutdoan-code/N10_WWW_Project',
    demo: 'https://phonenest.io.vn',
    role: 'Nhóm trưởng: bảo mật JWT, tồn kho và checkout, voucher, nhật ký quản trị, thống kê, tìm kiếm AI, tích hợp và review PR',
    visibility: 'public',
    tags: ['web', 'e-commerce', 'team', 'coursework'],
    objective: '',
    diagram: 'phonenest',
    caseStudy: {
      ...emptyCase,
      motivation: 'Đồ án môn Lập trình WWW (Java), Khoa Công nghệ Thông tin, Trường Đại học Công nghiệp TP. Hồ Chí Minh, lớp DHKTPM19A. GVHD: ThS. Đặng Thị Thu Hà.',
      architecture: 'Backend Spring Boot 3.5.6 (Java 21) chia controller / service / repository / entity, bảo mật bằng Spring Security + JWT; MariaDB lưu dữ liệu và vector (kiểu VECTOR). Spring AI 1.1.0: Google Gemini cho chat, Ollama bge-m3 cho embedding, Ollama qwen2.5:7b làm chat dự phòng. Frontend React 19 + Vite gọi REST API /api.',
      features: [
        'Khách hàng: đăng ký, đăng nhập JWT, quên mật khẩu bằng OTP qua email; hồ sơ và sổ địa chỉ',
        'Danh mục dạng cây; tìm kiếm và lọc theo hãng, giá, RAM, bộ nhớ, tồn kho, đánh giá; so sánh, yêu thích',
        'Giỏ hàng cho khách vãng lai, đồng bộ khi đăng nhập; thanh toán COD và VNPay; phí vận chuyển theo vùng; voucher',
        'Hậu mãi: đổi trả, bảo hành, khiếu nại',
        'ChatBox AI tư vấn, gợi ý sản phẩm, thêm vào giỏ bằng câu chat; tìm kiếm ngữ nghĩa',
        'Quản trị: dashboard doanh thu, sản phẩm và phiên bản, kho (sổ biến động), đơn hàng, khuyến mãi, tài khoản, nhật ký hoạt động',
      ],
      decisions: [
        'Khoá bi quan SELECT … FOR UPDATE theo thứ tự cố định: chống bán vượt tồn kho và tránh deadlock khi nhiều đơn đặt cùng lúc',
        'Idempotency-Key cho thao tác Đặt hàng: bấm nhiều lần không tạo trùng đơn',
        'Kiểm tra chữ ký, partner code và số tiền của IPN VNPay: đơn trả trước chỉ được tạo sau khi IPN xác nhận thanh toán',
      ],
    },
    tasks: [],
    docs: '',
    en: {
      summary: 'Final project for the WWW Programming (Java) course, Group 10: a website for showcasing and selling phones online, with VNPay payment, after-sales, an admin area, an AI shopping assistant and semantic search.',
      role: 'Team lead: JWT security, inventory and checkout, vouchers, admin audit log, statistics, AI search, integration and PR review',
      caseStudy: {
        motivation: 'Final project for the WWW Programming (Java) course, Faculty of Information Technology, Industrial University of Ho Chi Minh City, class DHKTPM19A. Supervisor: Dang Thi Thu Ha, MSc.',
        architecture: 'Spring Boot 3.5.6 backend (Java 21) split into controller / service / repository / entity, secured with Spring Security + JWT; MariaDB stores data and vectors (VECTOR type). Spring AI 1.1.0: Google Gemini for chat, Ollama bge-m3 for embeddings, Ollama qwen2.5:7b as fallback chat. React 19 + Vite frontend calls the /api REST API.',
        features: [
          'Customers: sign up, JWT sign-in, password reset with email OTP; profile and address book',
          'Category tree; search and filters by brand, price, RAM, storage, stock, rating; compare, wishlist',
          'Guest cart synced on sign-in; cash on delivery and VNPay checkout; zone-based shipping fees; vouchers',
          'After-sales: returns, warranty, complaints',
          'AI ChatBox that advises, recommends products and adds them to the cart from a chat message; semantic search',
          'Admin: revenue dashboard, products and variants, inventory (stock ledger), orders, promotions, accounts, activity log',
        ],
        decisions: [
          'Pessimistic locking (SELECT … FOR UPDATE) in a fixed lock order: prevents overselling and avoids deadlocks under concurrent orders',
          'Idempotency-Key on Place order: repeated clicks never create duplicate orders',
          'Verify VNPay IPN signature, partner code and amount: prepaid orders are created only after the IPN confirms payment',
        ],
      },
    },
  },
  {
    id: 'quan-ly-ban-ve-tau',
    name: 'Ứng dụng bán vé tàu tại nhà ga',
    summary: 'Đồ án cuối kỳ môn Phát triển ứng dụng: ứng dụng desktop Java bán, đổi, trả vé tàu, quản lý chuyến đi, khách hàng, nhân viên, khuyến mãi, hoá đơn và thống kê doanh thu.',
    status: 'completed',
    kind: 'coursework',
    start: '',
    updated: '2025-05-27',
    stack: ['Java', 'Swing', 'FlatLaf', 'SQL Server', 'JDBC', 'iText PDF', 'JFreeChart', 'ZXing', 'JCalendar'],
    repo: '',
    role: 'Thành viên nhóm: sơ đồ activity, sơ đồ lớp, lược đồ CSDL, một số màn hình giao diện',
    visibility: 'public',
    tags: ['coursework', 'desktop', 'team'],
    objective: '',
    caseStudy: {
      ...emptyCase,
      motivation: 'Báo cáo cuối kỳ môn Phát triển ứng dụng, Khoa Công nghệ Thông tin, Trường Đại học Công nghiệp TP. Hồ Chí Minh. GVHD: ThS. Phạm Thanh Hùng.',
      architecture: 'Ứng dụng desktop Java Swing (giao diện FlatLaf) theo các tầng view / service / dao / model, kết nối SQL Server qua JDBC; cơ sở dữ liệu 14 bảng (nhân viên, tài khoản, khách hàng, tuyến đường, tàu, toa, ghế, chuyến tàu, thuế, vé, khuyến mãi, thanh toán, hoá đơn, chi tiết hoá đơn).',
      features: [
        'Tìm hành trình, chọn ghế, giỏ vé, nhập thông tin khách hàng, thanh toán',
        'Đổi vé, trả vé, kiểm tra vé',
        'Quản lý chuyến đi, khách hàng, nhân viên, khuyến mãi, hoá đơn',
        'Thống kê doanh thu bằng biểu đồ (JFreeChart); xuất vé / hoá đơn (iText PDF, HTML), mã QR (ZXing)',
        'Đăng nhập, đổi mật khẩu',
        '12 use case được đặc tả trong báo cáo (thêm vé, đổi vé, trả vé, báo cáo doanh thu, quản lý hoá đơn, ...)',
      ],
    },
    tasks: [],
    docs: '',
    en: {
      name: 'Train station ticketing app',
      summary: 'Final project for the Application Development course: a Java desktop app for selling, exchanging and refunding train tickets, managing trips, customers, staff, promotions and invoices, and reporting revenue.',
      role: 'Team member: activity diagrams, class diagram, database schema, some UI screens',
      caseStudy: {
        motivation: 'Final report for the Application Development course, Faculty of Information Technology, Industrial University of Ho Chi Minh City. Supervisor: Pham Thanh Hung, MSc.',
        architecture: 'Java Swing desktop app (FlatLaf look and feel) layered into view / service / dao / model, connected to SQL Server over JDBC; 14-table database (staff, accounts, customers, routes, trains, carriages, seats, trips, taxes, tickets, promotions, payments, invoices, invoice lines).',
        features: [
          'Trip search, seat selection, ticket cart, customer details, payment',
          'Ticket exchange, refund and check',
          'Trip, customer, staff, promotion and invoice management',
          'Revenue statistics with charts (JFreeChart); ticket / invoice export (iText PDF, HTML), QR codes (ZXing)',
          'Sign in, change password',
          '12 use cases specified in the report (add ticket, exchange, refund, revenue report, invoice management, ...)',
        ],
      },
    },
  },
]

export const noteFolders = ['Java', 'Spring', 'React', 'React Native', 'TypeScript', 'Database', 'API', 'Software architecture', 'Unity', 'Tools', 'Coursework', 'Uncategorized']

/** Empty on purpose: notes, journal entries, applications and articles are written by NHUTDOAN, not generated. */
export const seedNotes: Note[] = []
export const seedEntries: Entry[] = []
export const seedJobs: Job[] = []
/** No feed connected yet (RSS arrives in v0.7.0). */
export const seedArticles: Article[] = []
export const seedFiles: StudioFile[] = []
export const seedActivity: Activity[] = []

export const seedCv: Cv = {
  name: 'Nguyễn Nhựt Đoàn',
  title: 'Sinh viên Kỹ thuật phần mềm',
  email: 'nhutdoan2005@gmail.com',
  phone: '0389122734',
  location: 'TP. Hồ Chí Minh',
  links: [{ label: 'GitHub', url: 'github.com/nhutdoan-code' }],
  education: [{ school: 'Trường Đại học Công nghiệp TP. Hồ Chí Minh', degree: 'Kỹ sư Kỹ thuật phần mềm', years: '2023 – 2028 (dự kiến)', detail: 'Sinh viên năm 4 · Học bổng khuyến khích học tập HKII 2025 – 2026 (30%)' }],
  experience: [],
  skills: [
    { group: 'Frontend', items: ['React', 'React Native', 'Expo', 'TypeScript', 'JavaScript', 'Vite'] },
    { group: 'Backend', items: ['Node.js', 'Java', 'Spring Boot', 'Spring Security (JWT)', 'Spring AI', 'PostgreSQL', 'MariaDB', 'SQL Server'] },
    { group: 'Game & 3D', items: ['Unity', 'C#', 'Blender'] },
    { group: 'Công cụ', items: ['Git', 'Docker', 'GitHub Actions', 'Jest', 'Vitest', 'JUnit 5', 'Playwright'] },
  ],
  languages: [],
  certifications: ['Google UX Design Professional Certificate (Google · Coursera, 10/2026)', 'Chứng chỉ ngoại ngữ B1 (bậc 3) theo Khung năng lực ngoại ngữ 6 bậc dùng cho Việt Nam, 11/2025'],
  // Scholarship: Học bổng khuyến khích học tập HKII 2025 – 2026 (30%)
  activities: [],
  en: {
    certifications: ['Google UX Design Professional Certificate (Google · Coursera, Oct 2026)', "Foreign language certificate, B1 (level 3) of Vietnam's 6-level Foreign Language Proficiency Framework, Nov 2025"],
    title: 'Software Engineering student',
    location: 'Ho Chi Minh City, Vietnam',
    education: [{ school: 'Industrial University of Ho Chi Minh City', degree: 'Engineer in Software Engineering', years: '2023 – 2028 (expected)', detail: '4th-year student · Merit scholarship, semester II 2025 – 2026 (30%)' }],
    skills: [
      { group: 'Frontend', items: ['React', 'React Native', 'Expo', 'TypeScript', 'JavaScript', 'Vite'] },
      { group: 'Backend', items: ['Node.js', 'Java', 'Spring Boot', 'Spring Security (JWT)', 'Spring AI', 'PostgreSQL', 'MariaDB', 'SQL Server'] },
      { group: 'Game & 3D', items: ['Unity', 'C#', 'Blender'] },
      { group: 'Tools', items: ['Git', 'Docker', 'GitHub Actions', 'Jest', 'Vitest', 'JUnit 5', 'Playwright'] },
    ],
  },
}

/** One version, written only from facts above. Add tailored versions in Career. */
export const seedCvVersions: CvVersion[] = [
  {
    id: 'default', name: 'Mặc định', target: '',
    summary: 'Sinh viên năm 4 chuyên ngành Kỹ thuật phần mềm (hệ Kỹ sư, 2023 – 2028), Trường Đại học Công nghiệp TP. Hồ Chí Minh. Dự án: Zenith Books (React, Node.js, PostgreSQL; làm một mình, đang chạy thật), PhoneNest (Spring Boot, React, MariaDB; nhóm trưởng), frontend mobile React Native cho marketplace thương mại điện tử (nhóm 2 người), trò chơi 3D Lucent (Unity), ứng dụng bán vé tàu Java (đồ án nhóm).',
    order: ['summary', 'education', 'projects', 'skills', 'experience', 'languages', 'certifications', 'activities'],
    hidden: ['experience', 'languages', 'activities'],
    projectIds: ['personal-workspace', 'zenith-books', 'phonenest', 'commerce-platform-mobile', 'lucent', 'quan-ly-ban-ve-tau'],
  },
]

/** Neutral starter code for the Sandbox tool (not personal data). */
export const seedSandbox = {
  html: '<main>\n  <h1>Sandbox</h1>\n  <button id="b">Click</button>\n  <p id="out"></p>\n</main>',
  css: 'body { font: 15px system-ui; padding: 24px; color: #202723; }\nbutton { padding: 8px 14px; border-radius: 6px; border: 1px solid #c9d0c8; background: #fff; }',
  js: "let n = 0\ndocument.getElementById('b').onclick = () => {\n  n++\n  document.getElementById('out').textContent = String(n)\n  console.log('click', n)\n}",
}
