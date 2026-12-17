import type { Loc } from '@/i18n'

/**
 * Public profile content (v0.1.3). Written as a professional profile: who NHUTDOAN is, what they want
 * to do and what they can do. Rule from NHUTDOAN: outside a single project's page, never say whether work
 * was solo or in a team. Every claim links back to a project that shows it (see `evidence`).
 * Fields marked ASSUMPTION are waiting for NHUTDOAN's confirmation (see docs/DATA-SOURCES.md).
 */
const L = (vi: string, en: string): Loc => ({ vi, en })

export const hero = {
  /** ASSUMPTION: target role, pending NHUTDOAN's confirmation. */
  role: L('Kỹ sư phần mềm Full-stack', 'Full-stack Software Engineer'),
  focus: L('Java · Spring Boot · React · React Native', 'Java · Spring Boot · React · React Native'),
  pitch: L(
    'Tôi xây sản phẩm phần mềm trọn vòng: phân tích nghiệp vụ, thiết kế dữ liệu, viết API, làm giao diện web và mobile, rồi đưa lên chạy thật.',
    'I build software end to end: business analysis, data design, APIs, web and mobile interfaces, then shipping it to production.',
  ),
  status: L('Sinh viên năm 4 Kỹ thuật phần mềm · ĐH Công nghiệp TP.HCM', '4th-year Software Engineering · Industrial University of HCMC'),
  /** ASSUMPTION: availability line. */
  open: L('Sẵn sàng cho vị trí thực tập / fresher', 'Open to internship / fresher roles'),
}

/** Three questions a reader should be able to answer from the overview alone. */
export const identity: { key: 'who' | 'want' | 'can'; q: Loc; a: Loc }[] = [
  {
    key: 'who',
    q: L('Tôi là ai', 'Who I am'),
    a: L(
      'Sinh viên năm 4 Kỹ thuật phần mềm (hệ Kỹ sư, 2023 – 2028) tại Trường Đại học Công nghiệp TP. Hồ Chí Minh, đã làm sản phẩm trên bốn nền tảng: web, mobile, desktop và game 3D.',
      'A 4th-year Software Engineering student (Engineer programme, 2023 – 2028) at the Industrial University of Ho Chi Minh City, with products on four platforms: web, mobile, desktop and 3D games.',
    ),
  },
  {
    key: 'want',
    q: L('Tôi muốn làm gì', 'What I want to do'),
    a: L(
      'Trở thành kỹ sư full-stack làm hệ thống thương mại và công cụ cho lập trình viên: backend Java/Spring Boot vững, giao diện React chỉn chu, có AI hỗ trợ nhưng luôn kiểm soát được.',
      'Grow into a full-stack engineer building commerce systems and developer tools: solid Java/Spring Boot backends, polished React interfaces, AI that helps but stays under control.',
    ),
  },
  {
    key: 'can',
    q: L('Tôi làm được gì', 'What I can do'),
    a: L(
      'Thiết kế và vận hành một hệ thống thương mại điện tử hoàn chỉnh: thanh toán VNPay, tồn kho chống bán vượt, phân quyền JWT, tìm kiếm ngữ nghĩa bằng vector, CI/CD và triển khai HTTPS trên VPS.',
      'Design and run a complete e-commerce system: VNPay payments, oversell-safe inventory, JWT roles, vector-based semantic search, CI/CD and HTTPS deployment on a VPS.',
    ),
  },
]

/** Headline numbers. Each is countable from the project list. */
export const stats: { value: number; suffix?: string; label: Loc }[] = [
  { value: 6, label: L('dự án đã xây', 'projects built') },
  { value: 4, label: L('nền tảng: web, mobile, desktop, 3D', 'platforms: web, mobile, desktop, 3D') },
  { value: 2, label: L('sản phẩm đang chạy thật', 'products live in production') },
  { value: 2028, label: L('dự kiến tốt nghiệp Kỹ sư', 'expected Engineer graduation') },
]

/** Short capability list for the overview tile. */
export const capabilities: { title: Loc; body: Loc; icon: 'server' | 'layout' | 'shield' | 'sparkles' | 'rocket' | 'box' }[] = [
  { icon: 'server', title: L('Backend & dữ liệu', 'Backend & data'), body: L('Spring Boot, Node.js, PostgreSQL, MariaDB; giao dịch, khoá dòng, migration.', 'Spring Boot, Node.js, PostgreSQL, MariaDB; transactions, row locks, migrations.') },
  { icon: 'layout', title: L('Web, mobile & UX', 'Web, mobile & UX'), body: L('React 19, React Native (Expo), TypeScript; thiết kế UX chuẩn Google (Figma).', 'React 19, React Native (Expo), TypeScript; Google-certified UX design (Figma).') },
  { icon: 'shield', title: L('Bảo mật & thanh toán', 'Security & payments'), body: L('JWT, phân quyền, chống trùng đơn, xác thực chữ ký VNPay.', 'JWT, roles, duplicate-order guard, VNPay signature checks.') },
  { icon: 'sparkles', title: L('AI có kiểm soát', 'Controlled AI'), body: L('RAG, pgvector, tool calling; câu trả lời được kiểm tra với dữ liệu thật.', 'RAG, pgvector, tool calling; answers checked against real data.') },
  { icon: 'rocket', title: L('Triển khai', 'Delivery'), body: L('Docker Compose, Caddy HTTPS, GitHub Actions, sao lưu hằng ngày.', 'Docker Compose, Caddy HTTPS, GitHub Actions, daily backups.') },
  { icon: 'box', title: L('Đồ hoạ 3D', '3D graphics'), body: L('Unity, shader PBR, tối ưu cảnh lớn trên mobile.', 'Unity, PBR shaders, large scenes tuned for mobile.') },
]

/* ------------------------------------------------------------------ About */

export const about = {
  lead: L(
    'Sinh viên năm 4 ngành Kỹ thuật phần mềm (hệ Kỹ sư) tại Trường Đại học Công nghiệp TP. Hồ Chí Minh, định hướng phát triển phần mềm full-stack với Java / Spring Boot và React.',
    'Final-year Software Engineering student (Engineer programme) at the Industrial University of Ho Chi Minh City, focused on full-stack development with Java / Spring Boot and React.',
  ),
  paragraphs: [
    L(
      'Kinh nghiệm chính tập trung vào hệ thống thương mại điện tử: thiết kế cơ sở dữ liệu, xây dựng luồng đặt hàng, thanh toán và tồn kho, phát triển giao diện web và mobile, triển khai và vận hành trên máy chủ. Hai sản phẩm đang vận hành thực tế: Zenith Books (zenithbooks.io.vn) và PhoneNest (phonenest.io.vn).',
      'Most of my experience is in e-commerce systems: database design, ordering, payment and inventory flows, web and mobile interfaces, deployment and operations. Two products are running in production: Zenith Books (zenithbooks.io.vn) and PhoneNest (phonenest.io.vn).',
    ),
    L(
      'Tích hợp AI theo nguyên tắc có kiểm soát: câu trả lời chỉ dựa trên dữ liệu của hệ thống, giá và sản phẩm được kiểm tra trước khi hiển thị. Khoá luận tốt nghiệp Personal Digital Workspace tiếp tục hướng này: nền tảng hỗ trợ lập trình viên phân tích repository và ra quyết định có căn cứ.',
      'AI is integrated under control: answers are grounded in system data, and prices and products are verified before they are shown. My graduation thesis, Personal Digital Workspace, continues this direction: a platform that helps developers analyse repositories and make evidence-based decisions.',
    ),
    L(
      'Ngoài ra có kinh nghiệm phát triển ứng dụng desktop (Java Swing, SQL Server) và trò chơi 3D trên Unity (shader, tối ưu hiệu năng, kiểm thử tự động).',
      'Additional experience covers desktop applications (Java Swing, SQL Server) and a 3D game in Unity (shaders, performance optimisation, automated testing).',
    ),
  ],
  facts: [
    { icon: 'grad', label: L('Học vấn', 'Education'), value: L('Kỹ sư Kỹ thuật phần mềm · ĐH Công nghiệp TP.HCM', 'Engineer in Software Engineering · Industrial University of HCMC') },
    { icon: 'calendar', label: L('Thời gian', 'Period'), value: L('2023 – 2028 (dự kiến) · năm 4', '2023 – 2028 (expected) · year 4') },
    { icon: 'pin', label: L('Địa điểm', 'Location'), value: L('TP. Hồ Chí Minh', 'Ho Chi Minh City, Vietnam') },
    { icon: 'award', label: L('Học bổng', 'Scholarship'), value: L('Khuyến khích học tập HKII 2025 – 2026 (30%)', 'Merit scholarship, semester II 2025 – 2026 (30%)') },
    { icon: 'cert', label: L('Chứng chỉ', 'Certificate'), value: L('Google UX Design (Coursera, 10/2026)', 'Google UX Design (Coursera, Oct 2026)') },
    { icon: 'lang', label: L('Ngoại ngữ', 'Languages'), value: L('Tiếng Việt · Chứng chỉ B1 (Khung 6 bậc VN)', 'Vietnamese · B1 certificate (Vietnam 6-level framework)') },
  ] as { icon: 'grad' | 'calendar' | 'pin' | 'lang' | 'award' | 'cert'; label: Loc; value: Loc }[],
  principles: [
    { title: L('Dữ liệu và luồng nghiệp vụ trước', 'Data and flows first'), body: L('Bắt đầu bằng use case, sơ đồ trạng thái và lược đồ dữ liệu, rồi mới đến màn hình.', 'Start with use cases, state diagrams and the data model, then the screens.'), proof: 'quan-ly-ban-ve-tau' },
    { title: L('Đúng dưới tải đồng thời', 'Correct under concurrency'), body: L('Khoá dòng theo thứ tự cố định, Idempotency-Key, giao dịch cho mọi thao tác tiền và kho.', 'Fixed-order row locks, idempotency keys, transactions for anything touching money or stock.'), proof: 'phonenest' },
    { title: L('Bảo mật mặc định', 'Secure by default'), body: L('Chỉ mở cổng cần thiết, băm mật khẩu bằng scrypt, giới hạn tần suất, kiểm chữ ký webhook.', 'Only the ports that matter, scrypt password hashing, rate limits, signed webhooks.'), proof: 'zenith-books' },
    { title: L('Giao từng phiên bản nhỏ', 'Ship in small versions'), body: L('Mỗi bản có changelog và danh sách kiểm tra, được duyệt trước khi sang bản tiếp theo.', 'Each version has a changelog and a check list, approved before the next one starts.'), proof: 'personal-workspace' },
    { title: L('Tài liệu là một phần sản phẩm', 'Docs are part of the product'), body: L('README, hướng dẫn triển khai, hợp đồng API, ADR, song ngữ khi cần.', 'READMEs, deployment guides, API contracts, ADRs, bilingual when useful.'), proof: 'commerce-platform-mobile' },
  ] as { title: Loc; body: Loc; proof: string }[],
  interests: [
    L('Phát triển backend Java / Spring Boot', 'Java / Spring Boot backend development'),
    L('Hệ thống thương mại điện tử và thanh toán trực tuyến', 'E-commerce and online payment systems'),
    L('Ứng dụng web và mobile đa nền tảng', 'Cross-platform web and mobile applications'),
    L('Tích hợp AI có kiểm soát', 'Controlled AI integration'),
    L('Thiết kế UX / UI', 'UX / UI design'),
    L('Triển khai và vận hành (Docker, CI/CD)', 'Deployment and operations (Docker, CI/CD)'),
    L('Đồ hoạ thời gian thực', 'Real-time graphics'),
  ],
  goals: [
    { when: L('Ngắn hạn', 'Short term'), what: L('Thực tập ở vị trí backend Java hoặc full-stack, làm việc trên sản phẩm có người dùng thật.', 'An internship in Java backend or full-stack, on a product with real users.') },
    { when: L('2026 – 2028', '2026 – 2028'), what: L('Hoàn thành khoá luận Personal Digital Workspace: phân tích repository, AI có trích dẫn, knowledge graph.', 'Finish the Personal Digital Workspace thesis: repository analysis, AI with citations, a knowledge graph.') },
    { when: L('Dài hạn', 'Long term'), what: L('Kỹ sư phần mềm thiết kế được hệ thống lớn, chịu trách nhiệm từ kiến trúc đến vận hành.', 'A software engineer who designs large systems and owns them from architecture to operations.') },
  ],
}

/* ------------------------------------------------------------------ Skills */

export type Competency = {
  id: string
  icon: 'arch' | 'db' | 'shield' | 'sparkles' | 'layout' | 'test' | 'rocket' | 'cube' | 'doc' | 'flow' | 'pen'
  title: Loc
  /** What a recruiter should take away, one sentence. */
  summary: Loc
  /** Concrete things done, each tied to a project id. */
  evidence: { text: Loc; project: string }[]
  tools: string[]
}

export const competencies: Competency[] = [
  {
    id: 'design', icon: 'arch',
    title: L('Thiết kế hệ thống & kiến trúc', 'System design & architecture'),
    summary: L('Chọn kiến trúc vừa với bài toán và vẽ ra được ranh giới giữa các phần.', 'Pick an architecture that fits the problem and draw clear boundaries between parts.'),
    evidence: [
      { project: 'commerce-platform-mobile', text: L('Modular monolith 12 module (auth, catalog, order, payment, shipment, ai…) trong một JVM, giao tiếp bằng service call.', 'A 12-module modular monolith (auth, catalog, order, payment, shipment, ai…) in one JVM, talking through service calls.') },
      { project: 'personal-workspace', text: L('Tách Spring Boot (định danh, nghiệp vụ) và Python (parsing, AI); DB, Redis, Python trong mạng Docker nội bộ.', 'Spring Boot (identity, business) split from Python (parsing, AI); DB, Redis and Python on an internal Docker network.') },
      { project: 'phonenest', text: L('Phân tầng controller / service / repository / entity / dto / mapper, AOP ghi log.', 'Controller / service / repository / entity / dto / mapper layers, logging through AOP.') },
    ],
    tools: ['Spring Boot', 'Docker Compose', 'REST', 'WebSocket', 'ADR'],
  },
  {
    id: 'data', icon: 'db',
    title: L('Backend & dữ liệu nhất quán', 'Backend & consistent data'),
    summary: L('Viết nghiệp vụ tiền và kho không sai khi nhiều người thao tác cùng lúc.', 'Write money and stock logic that stays right when many people act at once.'),
    evidence: [
      { project: 'phonenest', text: L('SELECT … FOR UPDATE theo thứ tự cố định chống bán vượt tồn kho và tránh deadlock.', 'SELECT … FOR UPDATE in a fixed order to stop overselling and avoid deadlocks.') },
      { project: 'zenith-books', text: L('Idempotency-Key cho đặt hàng; 8 migration SQL, hơn 40 bảng PostgreSQL.', 'Idempotency keys on checkout; 8 SQL migrations, 40+ PostgreSQL tables.') },
      { project: 'quan-ly-ban-ve-tau', text: L('Lược đồ 14 bảng cho bán, đổi, trả vé và hoá đơn.', 'A 14-table schema for selling, exchanging and refunding tickets and invoicing.') },
    ],
    tools: ['Java 21', 'Spring Data JPA', 'Node.js', 'PostgreSQL', 'MariaDB', 'SQL Server', 'Flyway', 'Redis'],
  },
  {
    id: 'security', icon: 'shield',
    title: L('Bảo mật ứng dụng', 'Application security'),
    summary: L('Coi bảo mật là yêu cầu chức năng, không phải bước cuối.', 'Treat security as a requirement, not a final step.'),
    evidence: [
      { project: 'phonenest', text: L('Spring Security + JWT phân quyền Guest / Customer / Admin; OTP email có giới hạn tần suất.', 'Spring Security + JWT for Guest / Customer / Admin; rate-limited email OTP.') },
      { project: 'zenith-books', text: L('Mật khẩu scrypt + so sánh thời gian hằng; rate limit lưu trong PostgreSQL; cookie Secure.', 'scrypt passwords with constant-time compare; rate limits stored in PostgreSQL; Secure cookies.') },
      { project: 'phonenest', text: L('Kiểm chữ ký, partner code và số tiền của IPN VNPay trước khi ghi nhận thanh toán.', 'Verify VNPay IPN signature, partner code and amount before recording a payment.') },
    ],
    tools: ['Spring Security', 'JWT', 'scrypt', 'HTTPS', 'Expo SecureStore'],
  },
  {
    id: 'ai', icon: 'sparkles',
    title: L('Tích hợp AI có kiểm soát', 'Controlled AI integration'),
    summary: L('Đưa LLM vào sản phẩm mà câu trả lời vẫn đúng dữ liệu và có đường lui khi lỗi.', 'Bring LLMs into products while answers stay true to data and degrade gracefully.'),
    evidence: [
      { project: 'zenith-books', text: L('Embedding 768 chiều trong pgvector (HNSW), chuỗi model dự phòng khi quá tải, kiểm tra mã sách trước khi trả lời.', '768-dim embeddings in pgvector (HNSW), fallback model chain on overload, book ids verified before answering.') },
      { project: 'phonenest', text: L('Spring AI: Gemini chat + tool calling, Ollama bge-m3 embedding, ChatPriceGuard chặn giá bịa.', 'Spring AI: Gemini chat with tool calling, Ollama bge-m3 embeddings, ChatPriceGuard blocks invented prices.') },
      { project: 'commerce-platform-mobile', text: L('App không gọi LLM trực tiếp; mọi yêu cầu AI đi qua backend, có chế độ trả lời theo luật khi LLM lỗi.', 'The app never calls an LLM directly; AI goes through the backend, with rule-based answers when the LLM fails.') },
    ],
    tools: ['Spring AI', 'Gemini', 'Ollama', 'pgvector', 'RAG'],
  },
  {
    id: 'ui', icon: 'layout',
    title: L('Giao diện web & mobile', 'Web & mobile UI'),
    summary: L('Làm giao diện chạy tốt trên nhiều thiết bị, song ngữ, có trạng thái rõ ràng.', 'Build interfaces that work across devices, in two languages, with clear states.'),
    evidence: [
      { project: 'commerce-platform-mobile', text: L('32 màn hình và 41 component React Native; TanStack Query, React Navigation, i18next, WebSocket chat.', '32 React Native screens and 41 components; TanStack Query, React Navigation, i18next, WebSocket chat.') },
      { project: 'zenith-books', text: L('React 19 + Vite: cửa hàng, trình đọc chương, sách nói, trang quản trị 10 mục; sáng / tối, Việt / Anh.', 'React 19 + Vite: shop, chapter reader, audiobooks, a 10-section admin; light / dark, Vietnamese / English.') },
      { project: 'personal-workspace', text: L('Design system riêng (token, component), Bento Grid, animation, hỗ trợ giảm chuyển động.', 'Own design system (tokens, components), Bento Grid, motion with reduced-motion support.') },
    ],
    tools: ['React 19', 'React Native', 'Expo', 'TypeScript', 'Tailwind CSS', 'Vite'],
  },
  {
    id: 'ux', icon: 'pen',
    title: L('Thiết kế UX / UI', 'UX / UI design'),
    summary: L('Thiết kế từ người dùng: nghiên cứu, wireframe, prototype rồi mới code giao diện.', 'Design from the user: research, wireframes and prototypes before writing UI code.'),
    evidence: [
      { project: 'cert:gux', text: L('Google UX Design Professional Certificate (8 khoá, 10/2026): research, wireframe, prototype Figma, usability test.', 'Google UX Design Professional Certificate (8 courses, Oct 2026): research, wireframes, Figma prototypes, usability tests.') },
      { project: 'personal-workspace', text: L('Hồ sơ này: Bento Grid responsive, phân cấp thông tin, chuyển động có chủ đích, hỗ trợ giảm chuyển động.', 'This profile: responsive Bento Grid, information hierarchy, purposeful motion, reduced-motion support.') },
      { project: 'zenith-books', text: L('Luồng mua sách từ khám phá đến thanh toán, sáng / tối tự chọn theo giờ, song ngữ.', 'A book-buying flow from discovery to checkout, time-based light / dark, bilingual.') },
    ],
    tools: ['Figma', 'Wireframe', 'Prototype', 'Usability testing', 'Design system'],
  },
  {
    id: 'quality', icon: 'test',
    title: L('Kiểm thử & chất lượng', 'Testing & quality'),
    summary: L('Viết test ở nhiều tầng để thay đổi không làm vỡ thứ đang chạy.', 'Test at several layers so changes do not break what already works.'),
    evidence: [
      { project: 'commerce-platform-mobile', text: L('129 file test Jest + React Native Testing Library cho hook, service, màn hình.', '129 Jest + React Native Testing Library test files for hooks, services and screens.') },
      { project: 'phonenest', text: L('JUnit 5 + Mockito cho service, Playwright E2E cho luồng duyệt bán và hồi quy.', 'JUnit 5 + Mockito for services, Playwright E2E for approval and regression flows.') },
      { project: 'lucent', text: L('36/36 test EditMode của Unity Test Framework cho cảnh 3D.', '36/36 Unity Test Framework EditMode tests for 3D scenes.') },
    ],
    tools: ['JUnit 5', 'Mockito', 'Jest', 'Vitest', 'Playwright', 'pytest'],
  },
  {
    id: 'ops', icon: 'rocket',
    title: L('Triển khai & vận hành', 'Deployment & operations'),
    summary: L('Đưa sản phẩm lên internet an toàn và giữ cho nó sống.', 'Put a product on the internet safely and keep it alive.'),
    evidence: [
      { project: 'zenith-books', text: L('VPS Ubuntu: Docker Compose, Caddy HTTPS tự động, fail2ban, sao lưu pg_dump hằng ngày, Sentry.', 'Ubuntu VPS: Docker Compose, automatic HTTPS with Caddy, fail2ban, daily pg_dump backups, Sentry.') },
      { project: 'zenith-books', text: L('GitHub Actions chạy test và build image Docker cho amd64 + arm64.', 'GitHub Actions runs tests and builds Docker images for amd64 + arm64.') },
      { project: 'personal-workspace', text: L('5 dịch vụ trong Docker Compose, health check xuyên dịch vụ, CI cho Java, Python và web.', '5 services in Docker Compose, cross-service health checks, CI for Java, Python and web.') },
    ],
    tools: ['Docker', 'Caddy', 'Nginx', 'GitHub Actions', 'Linux', 'Sentry'],
  },
  {
    id: 'graphics', icon: 'cube',
    title: L('Đồ hoạ 3D & hiệu năng', '3D graphics & performance'),
    summary: L('Hiểu pipeline đồ hoạ đủ để viết shader và tối ưu cảnh lớn.', 'Know the graphics pipeline well enough to write shaders and tune large scenes.'),
    evidence: [
      { project: 'lucent', text: L('Shader PBR tự viết (FoliagePBR, SurfacePBR, Horizon) có xuyên sáng SSS.', 'Custom PBR shaders (FoliagePBR, SurfacePBR, Horizon) with SSS translucency.') },
      { project: 'lucent', text: L('Rừng 3 tầng đến 1 800 cây, núi xa 900 m; theo dõi ngân sách tam giác và draw call.', 'A 3-layer forest up to 1,800 trees, mountains at 900 m; triangle and draw-call budgets tracked.') },
    ],
    tools: ['Unity 2022.3', 'C#', 'HLSL', 'Blender'],
  },
  {
    id: 'analysis', icon: 'doc',
    title: L('Phân tích & tài liệu', 'Analysis & documentation'),
    summary: L('Biến yêu cầu mơ hồ thành đặc tả, sơ đồ và tài liệu người khác dùng được.', 'Turn vague requirements into specs, diagrams and docs others can use.'),
    evidence: [
      { project: 'quan-ly-ban-ve-tau', text: L('Đặc tả 12 use case, sơ đồ activity, sơ đồ lớp, lược đồ CSDL.', '12 specified use cases, activity diagrams, class diagram, database schema.') },
      { project: 'commerce-platform-mobile', text: L('PRD, SRS, ERD, sơ đồ lớp, sequence diagram, hợp đồng API, song ngữ Việt – Anh.', 'PRD, SRS, ERD, class and sequence diagrams, API contract, in Vietnamese and English.') },
      { project: 'personal-workspace', text: L('ADR, threat model, roadmap theo version, hướng dẫn cài đặt chi tiết.', 'ADRs, threat model, versioned roadmap, a detailed setup guide.') },
    ],
    tools: ['UML', 'ERD', 'Mermaid', 'Markdown'],
  },
  {
    id: 'collab', icon: 'flow',
    title: L('Quy trình & phối hợp', 'Process & collaboration'),
    summary: L('Giữ cho mã nguồn nhiều người cùng sửa vẫn gọn và tích hợp được.', 'Keep a codebase many people touch clean and integrable.'),
    evidence: [
      { project: 'phonenest', text: L('Mỗi người một nhánh Git, review PR và tích hợp trước khi merge; 158 commit.', 'One Git branch per person, PR review and integration before merge; 158 commits.') },
      { project: 'personal-workspace', text: L('Changelog, danh sách kiểm tra cho từng bản phát hành.', 'Changelog and a check list for every release.') },
    ],
    tools: ['Git', 'GitHub', 'Pull request', 'Semantic versioning'],
  },
]

/** Technologies grouped by layer, shown as a compact secondary list on the skills page. */
export const toolbox: { group: Loc; items: string[] }[] = [
  { group: L('Ngôn ngữ', 'Languages'), items: ['Java', 'TypeScript', 'JavaScript', 'C#', 'Python', 'SQL'] },
  { group: L('Backend', 'Backend'), items: ['Spring Boot', 'Spring Security', 'Spring Data JPA', 'Spring AI', 'Node.js', 'FastAPI'] },
  { group: L('Frontend & mobile', 'Frontend & mobile'), items: ['React', 'React Native', 'Expo', 'Vite', 'Tailwind CSS', 'TanStack Query'] },
  { group: L('Dữ liệu', 'Data'), items: ['PostgreSQL', 'pgvector', 'MariaDB', 'SQL Server', 'Redis'] },
  { group: L('Hạ tầng', 'Infrastructure'), items: ['Docker', 'Docker Compose', 'Caddy', 'Nginx', 'GitHub Actions', 'Linux VPS'] },
  { group: L('Kiểm thử', 'Testing'), items: ['JUnit 5', 'Mockito', 'Jest', 'Vitest', 'Playwright', 'pytest'] },
  { group: L('Game & 3D', 'Game & 3D'), items: ['Unity', 'Shader', 'Blender'] },
]

/* ------------------------------------------------------------------ Journey (timeline) */

export type TimelineEvent = {
  id: string
  /** YYYY-MM or YYYY-MM-DD */
  start: string
  /** Range end; omitted = point milestone; 'now' = ongoing. */
  end?: string | 'now'
  kind: 'education' | 'project' | 'milestone' | 'future'
  title: Loc
  detail: Loc
  /** Important milestones are drawn larger and highlighted. */
  key?: boolean
  project?: string
  /** True when only the year or month is assumed (shown with "~"). */
  approx?: boolean
}

export const timeline: TimelineEvent[] = [
  { id: 'enrol', start: '2023-09', end: '2028-06', kind: 'education', key: true, approx: true,
    title: L('Kỹ sư Kỹ thuật phần mềm · ĐH Công nghiệp TP.HCM', 'Engineer in Software Engineering · IUH'),
    detail: L('Nhập học chương trình Kỹ sư Kỹ thuật phần mềm, khoá 2023. Dự kiến tốt nghiệp năm 2028.', 'Started the Software Engineering Engineer programme, class of 2023. Expected to graduate in 2028.') },
  { id: 'train', start: '2025-05', kind: 'milestone', project: 'quan-ly-ban-ve-tau',
    title: L('Ứng dụng bán vé tàu tại nhà ga', 'Train station ticketing app'),
    detail: L('Ứng dụng desktop Java Swing + SQL Server: bán, đổi, trả vé, hoá đơn, thống kê doanh thu, xuất PDF và mã QR.', 'A Java Swing + SQL Server desktop app: sell, exchange and refund tickets, invoices, revenue reports, PDF and QR export.') },
  { id: 'b1', start: '2025-11', kind: 'milestone', key: true,
    title: L('Chứng chỉ ngoại ngữ B1', 'B1 language certificate'),
    detail: L('Học và thi tháng 6/2025, nhận chứng chỉ B1 (bậc 3, Khung năng lực ngoại ngữ 6 bậc dùng cho Việt Nam) tháng 11/2025.', 'Studied and sat the exam in June 2025; received the B1 certificate (level 3, Vietnam 6-level framework) in November 2025.') },
  { id: 'scholar', start: '2026-06', kind: 'milestone', key: true, approx: true,
    title: L('Học bổng khuyến khích học tập', 'Academic merit scholarship'),
    detail: L('Học bổng khuyến khích học tập học kỳ II năm học 2025 – 2026, mức 30%.', 'Merit scholarship for semester II of the 2025 – 2026 academic year, 30% level.') },
  { id: 'zenith', start: '2026-04', end: '2026-11', kind: 'project', key: true, project: 'zenith-books',
    title: L('Zenith Books', 'Zenith Books'),
    detail: L('Nhà sách trực tuyến: cửa hàng, sách nói, truyện theo chương, thanh toán VNPay, trợ lý AI, trang quản trị.', 'Online bookstore: shop, audiobooks, chapter stories, VNPay checkout, AI assistant, admin area.') },
  { id: 'zenith-git', start: '2026-09-30', kind: 'milestone', project: 'zenith-books',
    title: L('Zenith Books lên GitHub', 'Zenith Books on GitHub'),
    detail: L('Commit đầu tiên trên kho mã; các bản v1.5 → v2.2 ra trong tháng 10 – 11/2026.', 'First commit on the repository; versions v1.5 → v2.2 shipped in Oct – Nov 2026.') },
  { id: 'gux', start: '2026-10-23', kind: 'milestone', key: true,
    title: L('Google UX Design Professional Certificate', 'Google UX Design Professional Certificate'),
    detail: L('Hoàn thành 8 khoá của Google trên Coursera: nghiên cứu người dùng, wireframe, prototype Figma, kiểm thử thiết kế, giao diện web responsive.', 'Completed 8 Google courses on Coursera: user research, wireframes, Figma prototypes, usability testing, responsive web UI.') },
  { id: 'zenith-be', start: '2026-10-25', kind: 'milestone', project: 'zenith-books',
    title: L('Zenith v1.9: backend Node.js + PostgreSQL', 'Zenith v1.9: Node.js + PostgreSQL backend'),
    detail: L('Chuyển từ lưu trữ phía trình duyệt sang máy chủ API và cơ sở dữ liệu thật.', 'Moved from browser storage to a real API server and database.') },
  { id: 'phonenest', start: '2026-10', end: '2026-12-02', kind: 'project', key: true, project: 'phonenest',
    title: L('PhoneNest', 'PhoneNest'),
    detail: L('Website bán điện thoại Spring Boot + React: VNPay, hậu mãi, quản trị kho, ChatBox AI và tìm kiếm ngữ nghĩa.', 'Spring Boot + React phone store: VNPay, after-sales, inventory admin, AI ChatBox and semantic search.') },
  { id: 'commerce', start: '2026-10', end: '2026-11-05', kind: 'project', project: 'commerce-platform-mobile',
    title: L('Marketplace mobile (React Native)', 'Marketplace mobile (React Native)'),
    detail: L('Ứng dụng Expo cho marketplace nhiều người bán: mua sắm, chat với người bán, trợ lý AI, màn hình người bán và quản trị.', 'Expo app for a multi-seller marketplace: shopping, chat with sellers, AI assistant, seller and admin screens.') },
  { id: 'zenith-live', start: '2026-11', kind: 'milestone', key: true, approx: true, project: 'zenith-books',
    title: L('zenithbooks.io.vn chạy thật', 'zenithbooks.io.vn goes live'),
    detail: L('Triển khai trên VPS với Caddy HTTPS, sao lưu hằng ngày, CI build đa kiến trúc.', 'Deployed on a VPS with Caddy HTTPS, daily backups and multi-arch CI builds.') },
  { id: 'lucent', start: '2026-11', end: 'now', kind: 'project', project: 'lucent',
    title: L('Lucent (Unity 3D)', 'Lucent (Unity 3D)'),
    detail: L('Trò chơi 3D góc nhìn thứ nhất, đồ hoạ bán chân thực; đang ở đợt 4A: rừng bao quanh và núi xa.', 'First-person 3D game with semi-realistic graphics; now in phase 4A: surrounding forest and distant mountains.') },
  { id: 'pdw', start: '2026-11-27', end: 'now', kind: 'project', key: true, project: 'personal-workspace',
    title: L('Khoá luận: Personal Digital Workspace', 'Thesis: Personal Digital Workspace'),
    detail: L('Nền tảng hỗ trợ phát triển phần mềm thông minh: phân tích repository, AI có trích dẫn, knowledge graph.', 'An intelligent software development platform: repository analysis, AI with citations, a knowledge graph.') },
  { id: 'grad', start: '2028-06', kind: 'future', key: true, approx: true,
    title: L('Tốt nghiệp Kỹ sư (dự kiến)', 'Engineer graduation (expected)'),
    detail: L('Hoàn thành chương trình Kỹ sư Kỹ thuật phần mềm.', 'Complete the Software Engineering Engineer programme.') },
]

/** Year summaries shown when the timeline is zoomed out. */
export const yearNotes: Record<number, Loc> = {
  2023: L('Bắt đầu chương trình Kỹ sư Kỹ thuật phần mềm.', 'Started the Software Engineering Engineer programme.'),
  2025: L('Đồ án đầu tiên có cơ sở dữ liệu thật (ứng dụng bán vé tàu Java) và chứng chỉ ngoại ngữ B1.', 'First project on a real database (a Java train ticketing app) and a B1 language certificate.'),
  2026: L('Năm của sản phẩm: học bổng khuyến khích HKII, chứng chỉ Google UX Design, hai hệ thống thương mại đang chạy thật, một app mobile, một game 3D và đề tài khoá luận.', 'The year of products: a merit scholarship, the Google UX Design certificate, two live commerce systems, a mobile app, a 3D game and the thesis.'),
  2028: L('Dự kiến tốt nghiệp.', 'Expected graduation.'),
}

export const certifications: { title: Loc; issuer: Loc; when?: string; url?: string; detail?: Loc }[] = [
  { title: L('Google UX Design Professional Certificate', 'Google UX Design Professional Certificate'), issuer: L('Google · Coursera', 'Google · Coursera'), when: '2026-10-23', url: 'https://coursera.org/verify/professional-cert/PWN4284HZPYW', detail: L('8 khoá: nền tảng UX, empathize – define – ideate, wireframe và prototype, nghiên cứu và kiểm thử, thiết kế high-fidelity trên Figma, giao diện web động.', '8 courses: UX foundations, empathize – define – ideate, wireframes and prototypes, research and testing, high-fidelity Figma design, dynamic web UI.') },
  { title: L('Chứng chỉ ngoại ngữ B1 (bậc 3)', 'Foreign language certificate, B1 (level 3)'), issuer: L('Khung năng lực ngoại ngữ 6 bậc dùng cho Việt Nam', "Vietnam's 6-level Foreign Language Proficiency Framework"), when: '2025-11' },
]
