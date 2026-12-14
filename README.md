# the-gentle-nature-api

API NestJS cho website **Tiệm Mộc Lành / The Gentle Nature**: danh mục sản phẩm, ảnh sản phẩm, trợ lý chat, form "Cần tư vấn" và đăng nhập quản trị. Giao diện (cửa hàng và trang `/admin`) nằm ở repo `the-gentle-nature-web`.

NestJS 12 (ESM), TypeScript strict, PostgreSQL qua TypeORM (migration, không `synchronize`), Zod để kiểm tra dữ liệu, `@nestjs/authentication` (JWT cho admin), `@nestjs/storage` (ảnh trên ổ đĩa hoặc Cloudflare R2), `@nestjs/throttler`, `@nestjs/terminus`, sharp.

## Chạy nhanh bằng Docker (chỉ backend)

```bash
cp .env.example .env
# Điền POSTGRES_PASSWORD, JWT_SECRET (openssl rand -base64 32) và ADMIN_PASSWORD_HASH (xem bên dưới)
docker compose up -d --build
docker compose run --rm api npm run seed      # lần đầu: nhập 12 sản phẩm, ảnh và câu hỏi chat ban đầu
curl http://localhost:4000/ready
```

Tạo `ADMIN_PASSWORD_HASH` (mật khẩu đọc từ bàn phím, không lưu vào lịch sử lệnh):

```bash
docker compose run --rm -it api npm run hash-password
# hoặc không dùng Docker: npm run build && npm run hash-password
```

Dán kết quả vào `.env` trong dấu nháy đơn: `ADMIN_PASSWORD_HASH='$scrypt$...'`.

Chạy cả website (cửa hàng + API + database + Cloudflare Tunnel) bằng `docker-compose.yml` của repo web, file đó dùng lại file compose của repo này.

## Chạy khi phát triển

```bash
npm install
docker compose up -d db          # chỉ PostgreSQL, mở ở 127.0.0.1:5432
npm run start:dev                # http://localhost:4000, tự chạy migration khi khởi động
npm run build && npm run seed
```

| Lệnh | Việc |
|---|---|
| `npm run start:dev` | Chạy và tự nạp lại khi sửa code |
| `npm run build` / `npm run start:prod` | Build ra `dist/`, chạy bản build |
| `npm run lint`, `npm run typecheck` | oxlint (có kiểm tra kiểu), tsc |
| `npm test` | Unit test (Vitest) |
| `npm run test:e2e` | Test toàn bộ API với PostgreSQL thật (database `<POSTGRES_DB>_test`, tự tạo) |
| `npm run migration:generate -- src/database/migrations/TenMigration` | Sinh migration từ thay đổi entity, rồi thêm class vào `MIGRATIONS` trong `typeorm-options.ts` |
| `npm run seed` | Nhập dữ liệu ban đầu từ `seed/`. Chạy lại không tạo trùng |

## API

Tiền tố `/api`, trừ `/health`, `/ready` và `/uploads/*`.

| Phương thức và đường dẫn | Quyền | Việc |
|---|---|---|
| `GET /health`, `GET /ready` | Công khai | Kiểm tra tiến trình, kiểm tra database |
| `GET /api/products`, `GET /api/products/:slug` | Công khai | Danh mục cho cửa hàng (`{ products }`, `{ product }`) |
| `GET /api/chat/suggestions`, `POST /api/chat` | Công khai | Câu hỏi gợi ý; trả lời `{ message }` hoặc `{ topicId }` |
| `POST /api/consult` | Công khai | Gửi yêu cầu tư vấn tới Telegram hoặc Zalo |
| `GET /uploads/*` | Công khai | Ảnh trên ổ đĩa cục bộ |
| `POST /api/auth/token` | Công khai | Đăng nhập admin, trả `{ accessToken, expiresIn }` |
| `GET /api/auth/me` | Admin | Kiểm tra token |
| `GET/POST /api/admin/products`, `GET/PATCH/DELETE /api/admin/products/:id`, `POST /api/admin/products/:id/restore` | Admin | Quản lý sản phẩm. Xóa là ẩn (xóa mềm), khôi phục được |
| `POST /api/admin/products/:id/images` (multipart `images`), `PUT .../images/order`, `PATCH/DELETE .../images/:imageId` | Admin | Ảnh sản phẩm |
| `GET/POST /api/admin/chat-topics`, `GET/PATCH/DELETE /api/admin/chat-topics/:id` | Admin | Câu hỏi của trợ lý chat |

Route admin cần header `Authorization: Bearer <accessToken>`. Lỗi trả theo dạng của Nest: `{ statusCode, message, error }`.

Giới hạn tần suất theo IP: 120 yêu cầu mỗi phút, đăng nhập 5, gửi tư vấn 5, chat 30. Sau proxy (Docker, Cloudflare) đặt `TRUST_PROXY` và `CLIENT_IP_HEADER` (ví dụ `cf-connecting-ip`), nếu không mọi khách sẽ dùng chung một IP.

## Ảnh

Ảnh tải lên được kiểm tra theo nội dung file (JPG, PNG, WebP, AVIF, tối đa 10 MB), xoay theo EXIF, xóa metadata (vị trí GPS, máy chụp), thu nhỏ tối đa 2000 px và lưu WebP chất lượng 90. Mỗi ảnh có tên mới nên được cache vĩnh viễn.

- `STORAGE_DRIVER=local`: lưu ở `STORAGE_ROOT` (volume `media` trong Docker), phục vụ tại `/uploads/...`. Cửa hàng chuyển tiếp `/uploads` về API.
- `STORAGE_DRIVER=s3`: Cloudflare R2 hoặc S3. Đặt `S3_ENDPOINT`, `S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, và `MEDIA_BASE_URL` là domain công khai của bucket. Khi đó cần thêm domain này vào `images.remotePatterns` của repo web.

## Cấu trúc

```text
src/
  main.ts, configure-app.ts   Khởi động; prefix, validation, helmet, trust proxy (dùng chung với e2e test)
  app.module.ts               Ghép các module; cấu hình đăng nhập toàn cục
  config/env.schema.ts        Kiểm tra mọi biến môi trường khi khởi động
  database/                   Kết nối TypeORM, data source cho CLI, migrations
  auth/                       Đăng nhập admin (một tài khoản trong .env), JWT
  products/                   Sản phẩm, ảnh sản phẩm, danh mục; controller công khai và admin
  chat/                       Câu hỏi chat, bộ so khớp từ khóa (chat-engine.ts), controller
  consult/                    Form tư vấn, tin nhắn gửi shop, Telegram/Zalo (notifiers/)
  media/                      Lưu ảnh, xử lý ảnh bằng sharp, phục vụ /uploads
  rate-limit/, health/        Giới hạn tần suất, health check
  seed/seed.ts                Nhập dữ liệu ban đầu
seed/                         products.json, chat.json, images/ (dữ liệu cũ từ file Excel)
test/                         e2e test
```

Mỗi tính năng có module, controller (chỉ HTTP), service (quy tắc), entity, schema Zod và mapper riêng. API không trả entity trực tiếp.

## Lưu ý khi vận hành

- Ổ đĩa cục bộ và giới hạn tần suất trong bộ nhớ phù hợp với **một** instance. Chạy nhiều instance thì chuyển ảnh sang R2 và chạy migration như một bước riêng.
- Sao lưu database định kỳ, ví dụ `docker compose exec db pg_dump -U gentle gentle_nature > backup.sql`, và sao lưu volume `media` nếu ảnh nằm trên máy.
- Đổi mật khẩu admin: tạo hash mới, sửa `.env`, khởi động lại `api`. Token cũ hết hạn sau `ADMIN_TOKEN_TTL` (mặc định 8 giờ).
