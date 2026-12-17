# ADR-001: Chọn stack cho nền tảng

- Trạng thái: Đã chấp nhận (03/12/2026)
- Người quyết định: NHUTDOAN

## Bối cảnh

v0.0.1 là frontend React thuần, dữ liệu trong localStorage. Nền tảng mới cần xác thực thật, phân tích mã nguồn, AI, phân tích dữ liệu và knowledge graph.

## Quyết định

| Lớp | Chọn | Lý do |
| --- | --- | --- |
| Frontend | Giữ React + TypeScript + Vite + Tailwind | Đã có design system và module chạy được |
| API chính | Spring Boot 4.2, Java 21 | Java đã dùng ở đồ án Bán vé tàu (Swing); hệ sinh thái Spring quen thuộc trong nhóm commerce; Spring Security cho phân quyền; tách nghiệp vụ khỏi AI |
| Intel | Python 3.13 + FastAPI | tree-sitter, embedding, pandas, scikit-learn, OCR đều mạnh nhất trên Python |
| Database | PostgreSQL 16 + pgvector | Một nơi cho dữ liệu, vector và graph dạng bảng |
| Hàng đợi | Redis | Job import/parsing chạy nền, rate limit |
| Hạ tầng | Docker Compose | Chạy giống nhau ở local và VPS |
| LLM | Claude API qua adapter | Đổi provider không sửa nghiệp vụ; embedding chạy cục bộ |

## Hệ quả

- Hai backend nghĩa là hai bộ test và hai Dockerfile. Chấp nhận vì phần Python là cần thiết, còn Spring Boot gánh bảo mật.
- Lộ trình ban đầu ghi Spring Boot 3; bản phát hành mới nhất khi bắt đầu là 4.2.0 nên dùng 4.2.0.
- Knowledge Graph làm bằng bảng `nodes`/`edges` trong PostgreSQL; chỉ cân nhắc Neo4j nếu truy vấn graph trở thành nút thắt.
