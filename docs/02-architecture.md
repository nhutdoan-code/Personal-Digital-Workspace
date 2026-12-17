# Kiến trúc

## Sơ đồ thành phần (v0.1.0 và đích đến)

```mermaid
flowchart LR
  B[Trình duyệt] -->|HTTPS| W[web · nginx + React]
  W -->|/api| A[api · Spring Boot]
  A --> P[(PostgreSQL 16 + pgvector)]
  A --> R[(Redis)]
  A -->|HTTP nội bộ| I[intel · FastAPI]
  I --> P
  I -.->|từ v0.6.0| L[LLM provider qua adapter]
  subgraph internal [mạng internal: không cổng ra host]
    P
    R
    I
  end
```

## Trách nhiệm

| Thành phần | Thư mục | Trách nhiệm | Không làm |
| --- | --- | --- | --- |
| web | `apps/web` | Giao diện, điều hướng, hiển thị | Không giữ khoá bí mật, không gọi LLM, không gọi intel |
| api | `services/api` | Định danh, phân quyền, project, repository, audit, điều phối job | Không chạy phân tích nặng |
| intel | `services/intel` | Parsing, embedding, AI, phân tích dữ liệu, OCR | Không tự quyết quyền; chỉ nhận yêu cầu đã được api kiểm tra |
| db | (image) | Dữ liệu chính, vector, graph dạng bảng | |
| redis | (image) | Hàng đợi job, rate limit | Không lưu dữ liệu lâu dài |

## Quy tắc

1. Trình duyệt chỉ nói chuyện với `api` (qua nginx `/api`).
2. Quyền luôn kiểm tra ở `api`, không dựa vào việc frontend ẩn menu.
3. Nội dung repository, README, issue là dữ liệu không tin cậy, không bao giờ là lệnh cho AI.
4. `db`, `redis`, `intel` nằm trên mạng `internal` (Docker `internal: true`): không publish cổng ra máy host, không có đường ra internet. Khi intel cần gọi LLM (v0.6.0) sẽ thêm một đường ra có kiểm soát.
5. Mọi thay đổi schema đi qua Flyway (`services/api/src/main/resources/db/migration`).

## Cổng

| Dịch vụ | Cổng trên máy host |
| --- | --- |
| web | `127.0.0.1:3000` |
| api | `127.0.0.1:8080` |
| db, redis, intel | không có |
