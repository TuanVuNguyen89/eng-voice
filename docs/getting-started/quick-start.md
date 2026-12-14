# Bắt đầu nhanh

### Yêu cầu

| Công cụ | Phiên bản | Khi nào cần |
|---|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | có `docker compose` | Luôn cần |
| [Git](https://git-scm.com/) | bất kỳ | Luôn cần |
| Chrome hoặc Edge | mới nhất | Nhận giọng nói tốt nhất. Firefox cần server có `OPENAI_API_KEY` (nhận giọng nói trên server) |
| [Node.js](https://nodejs.org/) + npm | 22+ | Chỉ khi phát triển frontend |
| [Python](https://www.python.org/) | 3.12+ | Chỉ khi chạy backend ngoài Docker |

### Chạy bằng Docker

```bash
git clone https://github.com/TuanVuNguyen89/eng-voice.git
cd eng-voice
cp .env.example .env          # Windows PowerShell: copy .env.example .env
docker compose up -d --build
```

Mở **<http://localhost:8080>**, tạo tài khoản và bắt đầu nói. Lần build đầu mất vài phút.

Muốn bật AI chấm lỗi, điền `OPENAI_API_KEY` trong `.env` (xem [Cấu hình](configuration.md)) rồi chạy lại `docker compose up -d`.

### Lệnh thường dùng

```bash
docker compose ps                  # trạng thái các container
docker compose logs -f backend     # xem log backend
docker compose up -d --build       # build lại sau khi sửa code
docker compose down                # dừng, giữ dữ liệu
docker compose down -v             # dừng và XOÁ database + file ghi âm
```

## Port dùng khi phát triển

| Dịch vụ | Địa chỉ |
|---|---|
| Web (Docker) | <http://localhost:8080> |
| Frontend (Vite) | <http://localhost:5173> |
| Backend API | <http://localhost:8000> |
| PostgreSQL | `localhost:5432` |
| MinIO API | `localhost:9000` |
| MinIO Console | <http://localhost:9001> |

## Xử lý sự cố

| Triệu chứng | Cách xử lý |
|---|---|
| Micro không hoạt động | Mở qua `localhost` hoặc `https` và cho phép micro khi trình duyệt hỏi. Firefox cần server có `OPENAI_API_KEY` (nhận giọng nói trên server). Nhận giọng nói của trình duyệt chập chờn thì thử *Settings → Voice input → Sao server* |
| Chỉ thấy *"Sao is replying..."* rồi không có trả lời | Kiểm tra `OPENAI_API_KEY` và `OPENAI_BASE_URL`. Lỗi API hiện ngay trong khung chat. Xem `docker compose logs backend` |
| Port 8080 đã bị chiếm | Đổi `APP_PORT` trong `.env` |
| Sửa code nhưng trang không đổi | Docker: `docker compose up -d --build`. Vite: tải lại trang |
| `/api` trả `401` | Phiên đăng nhập hết hạn, đăng nhập lại |
| Ảnh preview mạng xã hội không hiện ở local | Bình thường: thẻ `og:image` trỏ tới domain production |

Muốn chạy backend và frontend ngay trên máy (hot reload): xem [Phát triển local](../development/local-setup.md).
