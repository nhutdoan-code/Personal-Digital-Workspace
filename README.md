# Personal Digital Workspace

**Intelligent Software Development Platform** với Repository Intelligence, Knowledge Engineering, Data Intelligence và Security & Infrastructure, xây trên nền Personal Digital Workspace của NHUTDOAN (Career, Tin tức, Nhật ký, Garden, Studio, File Lab, Sandbox, portfolio công khai).

Phiên bản hiện tại: **v0.1.12**. Cài đặt và chạy trên máy (Docker, IntelliJ, VS Code): **[docs/SETUP.md](docs/SETUP.md)**. Xem [CHANGELOG.md](CHANGELOG.md), cách kiểm tra ở [KIEM-TRA.md](KIEM-TRA.md), lộ trình ở [docs/ROADMAP.md](docs/ROADMAP.md).

## Cấu trúc

```
apps/web          React + TypeScript + Vite (giao diện, từ v0.0.1)
services/api      Spring Boot 4.2, Java 21 (định danh, phân quyền, project, audit)
services/intel    Python 3.13 + FastAPI (parsing, AI, phân tích dữ liệu)
docs/             use case, kiến trúc, mô hình dữ liệu, threat model, ADR
docker-compose.yml
```

## Chạy toàn bộ bằng Docker (khuyên dùng)

Cần Docker Desktop (Windows/macOS) hoặc Docker Engine + Compose (Linux).

```bash
cp .env.example .env          # tuỳ chọn, đổi mật khẩu database
docker compose up --build     # lần đầu mất vài phút để tải image và build
```

- Web: http://localhost:3000 (portfolio công khai) và http://localhost:3000/unlock (mở khóa workspace)
- Lần đầu phải đặt mật khẩu (từ v0.1.5): `docker compose exec api java -jar /app/app.jar set-password`. Lệnh in ra 10 mã khôi phục, cất ở nơi an toàn.
- API: http://localhost:8080/api/health
- Dừng: `docker compose down` (thêm `-v` để xoá cả dữ liệu database)

## Chạy từng phần khi phát triển

```bash
# 1. Database + Redis + Intel bằng Docker, mở cổng 127.0.0.1 cho dev (file docker-compose.dev.yml)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up db redis intel

# 2. API (cần JDK 21 + Maven), mật khẩu DB mặc định pdw_dev_password
cd services/api && DB_PASSWORD=pdw_dev_password mvn spring-boot:run

# 3. Web với hot reload; /api được proxy sang localhost:8080
cd apps/web && npm install && npm run dev     # http://localhost:5173
# Chỉ sửa giao diện, không chạy API: VITE_DEMO_AUTH=1 npm run dev (mật khẩu nào cũng mở được)
```

## Test

```bash
cd apps/web && npm run build                       # type check + build
cd services/api && mvn test                        # JUnit
cd services/intel && pip install -r requirements-dev.txt && pytest
```
