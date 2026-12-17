# Hướng dẫn cài đặt và chạy

Áp dụng từ v0.1.0. Hướng dẫn viết cho Windows (PowerShell); lệnh macOS/Linux ghi kèm khi khác.

Có hai cách chạy:

| Cách | Khi nào dùng | Cần cài |
| --- | --- | --- |
| **A. Docker Compose** | Kiểm tra một version, demo | Chỉ Docker Desktop |
| **B. Chế độ dev** | Sửa code: API trong IntelliJ, web và Intel trong VS Code | Docker Desktop, JDK 21, Node 22, Python 3.13 |

## 1. Cài đặt một lần

| Công cụ | Phiên bản | Ghi chú |
| --- | --- | --- |
| Docker Desktop | mới nhất | Windows: bật WSL 2 khi cài. Mở Docker Desktop và chờ chữ "Engine running" trước khi chạy lệnh |
| JDK | **21** (Temurin hoặc bản bất kỳ) | Trong IntelliJ: File → Project Structure → SDK → Download JDK → version 21 |
| Maven | không cần cài | IntelliJ có sẵn Maven |
| Node.js | **22 LTS** | Vite 8 cần Node ≥ 20.19 hoặc ≥ 22.12. Kiểm tra: `node -v` |
| Python | **3.13** (3.12 cũng được) | Windows: tick "Add python.exe to PATH" khi cài. Kiểm tra: `python --version` |
| VS Code extensions | | Mở thư mục gốc, VS Code sẽ gợi ý cài Python, Debugpy, ESLint, Tailwind, Docker (file `.vscode/extensions.json`) |

Kiểm tra cổng trống trên máy: **3000, 8080** (cách A) và thêm **5173, 5432, 6379, 8000** (cách B).
Nếu máy đã cài PostgreSQL thật, nó đang giữ cổng 5432: tắt service đó khi chạy cách B (Windows: `services.msc` → postgresql → Stop), hoặc xem mục Lỗi thường gặp.

## 2. Giải nén và cấu hình

1. Giải nén `pdw-vX.Y.Z.zip` (ví dụ `pdw-v0.1.1.zip`), được thư mục `Personal-Digital-Workspace`. Nên đặt ở đường dẫn không dấu, không khoảng trắng, ví dụ `D:\code\Personal-Digital-Workspace`.
2. Tạo file môi trường (tuỳ chọn, mặc định đã chạy được):
   ```powershell
   copy .env.example .env      # macOS/Linux: cp .env.example .env
   ```
   `.env` có `POSTGRES_PASSWORD` và (từ v0.1.3) `GEMINI_API_KEY` cho tóm tắt tin tức. Khoá Gemini lấy ở Google AI Studio, chỉ dán vào `.env` trên máy, không gửi cho ai và không commit. Để trống thì Tin tức vẫn chạy, tóm tắt dùng chế độ trích xuất.
   Từ v0.4.0, `.env` còn có token GitHub cho thẻ Code của project: `GITHUB_TOKEN_<MÃ_PROJECT>` (ví dụ `GITHUB_TOKEN_PERSONAL_WORKSPACE`) hoặc một `GITHUB_TOKEN` chung, và `PDW_GIT_EMAIL` (email GitHub của chủ, để commit gắn vào tài khoản). Token là fine-grained token, chỉ chọn đúng repo, quyền Contents = Read and write. Token chỉ nằm trên máy chủ, không bao giờ xuống trình duyệt, không commit.
    Nếu đổi mật khẩu ở đây thì cách B phải đổi cùng giá trị `DB_PASSWORD` trong IntelliJ. Đổi sau khi database đã tạo thì phải xoá dữ liệu: `docker compose down -v`.

## 3. Cách A: chạy toàn bộ bằng Docker

Mở terminal tại thư mục `Personal-Digital-Workspace` (trong VS Code: Terminal → New Terminal):

```powershell
docker compose up --build
```

Lần đầu mất 5–10 phút để tải image và build. Xong khi log của `api` có dòng `Started PdwApiApplication`.

- Web: http://localhost:3000 → portfolio công khai; http://localhost:3000/unlock → trang mở khóa workspace (xem mục 3.1)
- API: http://localhost:8080/api/health
- Dừng: `Ctrl + C`, rồi `docker compose down`. Xoá cả dữ liệu database: `docker compose down -v`

Trong VS Code có sẵn task: `Ctrl + Shift + P` → "Tasks: Run Task" → **docker: full stack**.

### 3.1. Mật khẩu mở khóa (từ v0.1.5)

Workspace chỉ có một chủ nên không có tên đăng nhập, email hay số điện thoại: chỉ một mật khẩu. Khi stack đang chạy, mở terminal thứ hai:

```powershell
docker compose exec api java -jar /app/app.jar set-password
```

Nhập mật khẩu hai lần (ít nhất 10 ký tự, gõ không hiện chữ). Lệnh in ra **10 mã khôi phục** dạng `XXXXX-XXXXX-XXXXX`: chép vào trình quản lý mật khẩu hoặc in ra giấy. Mỗi mã dùng được một lần.

Mở http://localhost:3000/unlock. Lúc đầu không có ô nhập nào: đợi các vòng code ghép xong và camera hạ xuống, rê chuột để nhìn quanh, **nhấp đúp** để hiện ô mật khẩu (trên điện thoại: chạm hai lần; bàn phím: Enter).

**Quên mật khẩu**, chọn một trong hai:
1. Gõ một mã khôi phục vào chính ô mật khẩu. Vào được workspace sẽ bị yêu cầu đặt mật khẩu mới ngay, và nhận bộ 10 mã mới (mã cũ hết hiệu lực).
2. Trên máy chủ: `docker compose exec api java -jar /app/app.jar reset-password` tạo mật khẩu ngẫu nhiên, in ra cùng bộ mã mới. Chỉ ai vào được máy chủ mới chạy được lệnh này.

Đổi mật khẩu thường ngày: Workspace → Cài đặt → **Mật khẩu mở khóa**.

Sai 5 lần liên tiếp thì phải chờ 30 giây, mỗi lần sai tiếp theo thời gian chờ gấp đôi (tối đa 15 phút). Workspace tự khóa sau 30 phút không thao tác, hoặc 12 giờ sau khi mở khóa, hoặc khi đóng trình duyệt. Khi chạy thật qua HTTPS, đặt `PDW_SECURE_COOKIE=true` trong `.env`.

Chế độ dev (cách B): chạy lệnh trong `services/api`: `mvn -q package -DskipTests` rồi `java -jar target/pdw-api-0.4.0.jar set-password` (cùng biến `DB_PASSWORD` như khi chạy API). Chỉ sửa giao diện mà không bật API: `VITE_DEMO_AUTH=1 npm run dev`, khi đó mật khẩu nào cũng mở được.

## 4. Cách B: chế độ dev (IntelliJ + VS Code)

Thứ tự bật: **(1) Docker cho db/redis → (2) Intel → (3) API trong IntelliJ → (4) Web trong VS Code.**

### 4.1. Database và Redis (Docker)

File `docker-compose.dev.yml` mở cổng `127.0.0.1` cho db, redis, intel để code chạy trên máy gọi được.

Chọn một trong hai:

```powershell
# Intel chạy trong Docker (đơn giản nhất, không cần Python)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up db redis intel

# Intel chạy trong VS Code để sửa/debug (bước 4.2)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up db redis
```

Hai lệnh này cũng có trong VS Code Tasks: **docker: db + redis + intel (dev)** và **docker: db + redis (dev, intel chạy ngoài)**.

### 4.2. Intel (FastAPI) trong VS Code — bỏ qua nếu đã chạy intel bằng Docker

```powershell
cd services/intel
python -m venv .venv
.venv\Scripts\activate                 # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
```

Cấu hình chạy đã nạp `.env` ở thư mục gốc (`envFile`), nên `GEMINI_API_KEY` có hiệu lực khi chạy intel từ VS Code. Tin tức cần máy có Internet.

Sau đó trong VS Code: tab **Run and Debug** (`Ctrl + Shift + D`) → chọn **Intel (FastAPI, :8000)** → F5. Có thể đặt breakpoint trong `services/intel/app/main.py`.
Kiểm tra: http://localhost:8000/health. Chạy test: Task **intel: test** hoặc `python -m pytest -q`.

### 4.3. API (Spring Boot) trong IntelliJ

1. **File → Open** → chọn thư mục `Personal-Digital-Workspace/services/api` (mở thư mục có `pom.xml`, không mở thư mục gốc). Chọn "Trust Project". IntelliJ tự tải thư viện Maven, chờ thanh tiến trình chạy xong.
2. **File → Project Structure → Project → SDK**: chọn JDK 21.
3. Góc trên bên phải, danh sách Run Configuration đã có sẵn **PdwApi (dev)** (lấy từ thư mục `.run/`, đã đặt `DB_PASSWORD=pdw_dev_password`). Bấm Run hoặc Debug.
   - Nếu không thấy: mở `src/main/java/dev/pdw/api/PdwApiApplication.java` → bấm nút chạy cạnh `main` → sau đó Edit Configurations → Environment variables → thêm `DB_PASSWORD=pdw_dev_password`.
4. Xong khi console có `Started PdwApiApplication`. Kiểm tra: http://localhost:8080/api/health, cả 4 dịch vụ `UP`.
5. Chạy test: chuột phải thư mục `src/test/java` → Run 'All Tests' (hoặc tab Maven → Lifecycle → test).

Biến môi trường API đọc (mặc định hợp với cách B, chỉ cần đổi khi bạn đổi cấu hình):

| Biến | Mặc định |
| --- | --- |
| `DB_URL` | `jdbc:postgresql://localhost:5432/pdw` |
| `DB_USER` / `DB_PASSWORD` | `pdw` / `pdw` (Docker dùng `pdw_dev_password`, nên run config đặt sẵn) |
| `REDIS_HOST` / `REDIS_PORT` | `localhost` / `6379` |
| `INTEL_URL` | `http://localhost:8000` |

Flyway tự tạo bảng khi API khởi động; không cần chạy SQL bằng tay.

### 4.4. Web trong VS Code

```powershell
cd apps/web
npm install          # lần đầu, hoặc khi package.json đổi
npm run dev
```

Hoặc Task **web: dev (:5173)**. Mở http://localhost:5173. Mọi yêu cầu `/api` được chuyển sang `localhost:8080` (IntelliJ). Sửa file trong `apps/web/src` là trình duyệt cập nhật ngay.
Kiểm tra lỗi type + build: `npm run build` (Task **web: build**).

### 4.5. Tắt

- Web, Intel: `Ctrl + C` trong terminal hoặc nút Stop.
- API: nút Stop trong IntelliJ.
- Docker: `Ctrl + C`, rồi `docker compose -f docker-compose.yml -f docker-compose.dev.yml down`.

## 5. Lỗi thường gặp

- **(v0.4.0) Thẻ Code ghi "Đang sửa một mình" ở chế độ dev (cách B):** trang chạy ở cổng 5173 còn API ở 8080, nên kết nối sửa trực tiếp bị từ chối vì khác nguồn. Thêm biến môi trường `PDW_WS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173` cho API trong IntelliJ. Chạy bằng Docker (cách A) thì không cần.
- **(v0.4.0) Nối repo báo thiếu token hoặc đẩy lên GitHub bị từ chối:** kiểm tra tên biến trong `.env` (mã project viết hoa, `-` thành `_`), quyền Contents = Read and write và token còn hạn, rồi `docker compose up -d` để API đọc lại `.env`.

| Hiện tượng | Nguyên nhân | Cách xử lý |
| --- | --- | --- |
| `Bind for 127.0.0.1:5432 failed: port is already allocated` | PostgreSQL cài sẵn trên máy đang chạy | Tắt service PostgreSQL trên máy; hoặc sửa `docker-compose.dev.yml` thành `"127.0.0.1:5433:5432"` và đặt `DB_URL=jdbc:postgresql://localhost:5433/pdw` trong run config IntelliJ |
| Cổng 3000/8080/8000 bị chiếm | Ứng dụng khác | Windows: `netstat -ano \| findstr :8080` để tìm PID rồi tắt; hoặc không chạy cùng lúc cách A và cách B |
| `/api/health` báo `database` DOWN, `PSQLException` trong log IntelliJ | Sai mật khẩu, hoặc db chưa bật | Kiểm tra `DB_PASSWORD` khớp `.env`; kiểm tra `docker compose ps` thấy `db` healthy |
| `intel` DOWN | Intel chưa chạy, hoặc chạy cả Docker lẫn VS Code (trùng cổng 8000) | Chỉ chạy một nơi (mục 4.1/4.2) |
| IntelliJ báo `release version 21 not supported` | SDK không phải 21 | Project Structure → SDK = 21; Settings → Build Tools → Maven → Runner → JRE = Project SDK |
| `docker compose` báo "cannot connect to the Docker daemon" | Docker Desktop chưa mở | Mở Docker Desktop, chờ "Engine running" |
| `npm run dev` lỗi về phiên bản Node | Node cũ | Cài Node 22 LTS |
| PowerShell chặn `activate` (`running scripts is disabled`) | Chính sách PowerShell | Chạy một lần: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| Workspace trống hoặc dữ liệu khác máy cũ | Dữ liệu vẫn lưu trong trình duyệt (localStorage), mỗi cổng (3000, 5173) là một kho riêng | Cài đặt → Xuất sao lưu ở chỗ cũ, Nhập từ file ở chỗ mới. Dữ liệu lên backend ở v0.3.0 |
