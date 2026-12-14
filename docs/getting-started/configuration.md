# Cấu hình

Mọi cấu hình nằm trong file `.env` ở thư mục gốc, tạo từ `.env.example`. File này đã được git ignore, **không commit**.

| Biến | Mô tả | Mặc định |
|---|---|---|
| `OPENAI_API_KEY` | Key của endpoint OpenAI-compatible. Bỏ trống để chạy offline | *(trống)* |
| `OPENAI_BASE_URL` | URL gốc của API | `https://api.openai.com/v1` |
| `OPENAI_MODEL` | Tên model | `gpt-4o-mini` |
| `OPENAI_STT_MODEL` | Model chuyển giọng nói thành chữ, dùng khi trình duyệt không tự nhận giọng nói được | `gpt-4o-mini-transcribe` |
| `POSTGRES_PASSWORD` | Mật khẩu PostgreSQL | `speak_dev_pw` |
| `MINIO_ROOT_USER` | Tài khoản MinIO | `minioadmin` |
| `MINIO_ROOT_PASSWORD` | Mật khẩu MinIO | `minioadmin123` |
| `MINIO_BUCKET` | Bucket lưu file ghi âm | `speak-audio` |
| `APP_PORT` | Port web trên máy bạn | `8080` |
| `MIN_APP_VERSION` | Phiên bản app mobile cũ nhất còn được dùng (ví dụ `1.2.0`); app cũ hơn sẽ nhắc người dùng cập nhật | *(trống: không giới hạn)* |
| `AI_PER_MINUTE` | Số lượt gọi AI tối đa mỗi người mỗi phút (chống spam). `0` = không giới hạn | `30` |
| `AI_PER_DAY_FREE` | Số lượt gọi AI tối đa mỗi ngày của gói **Miễn phí**, tính theo giờ Việt Nam. Mỗi câu nói nhận giọng qua máy chủ tốn 2 lượt (nhận giọng + trả lời). `0` = không giới hạn | `60` |
| `AI_PER_DAY_PREMIUM` | Như trên, cho gói **Premium** (tên cũ: `AI_PER_DAY`) | `300` |
| `BASIC_AUTH_UNTIL` | Ngày (giờ Việt Nam) server **tự ngừng** nhận cách đăng nhập cũ (mật khẩu gửi kèm mọi request). Trước ngày đó, app tự đổi login đã lưu sang session token. Để trống = không có hạn | `2027-01-10` |
| `ALLOW_BASIC_AUTH` | `false` = ngừng nhận cách đăng nhập cũ ngay, không chờ `BASIC_AUTH_UNTIL` | `true` |
| `ADMIN_API_TOKEN` | Token để trang quản trị (Admin Hub) gọi `/api/admin/*`: số liệu, người học, đổi gói, góp ý. Ít nhất 32 ký tự, tạo bằng `openssl rand -hex 32`. Bỏ trống = không có admin API | *(trống)* |
| `REGISTER_PER_HOUR` | Số tài khoản mới tối đa mỗi giờ từ một IP (cả lớp dùng chung WiFi trường là chung một IP). `0` = không giới hạn | `60` |
| `SENTRY_DSN` | DSN Sentry của backend, để nhận báo cáo lỗi. Bỏ trống = tắt | *(trống)* |
| `SENTRY_DSN_WEB` | DSN Sentry của bản web (một project riêng trên Sentry). Bỏ trống = tắt | *(trống)* |
| `SENTRY_ENVIRONMENT` | Tên môi trường trong Sentry | `production` (`local` khi chạy local) |
| `IMAGE_NAMESPACE` | Username Docker Hub chứa image (chỉ dùng cho `docker-compose.prod.yml`) | — |

> 💡 Muốn dùng model chạy local (Ollama, llama.cpp, LM Studio…), đặt `OPENAI_BASE_URL` về endpoint OpenAI-compatible của server đó.
