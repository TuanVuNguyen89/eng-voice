# Báo cáo lỗi (Sentry)

1. Tạo tài khoản miễn phí ở [sentry.io](https://sentry.io), tạo 2 project: một **Python (FastAPI)** cho backend, một **Browser JavaScript** cho bản web.
2. Thêm DSN của hai project vào `/opt/eng-voice/.env`:
   ```bash
   SENTRY_DSN=https://...@....ingest.sentry.io/...       # backend
   SENTRY_DSN_WEB=https://...@....ingest.sentry.io/...   # web
   ```
3. Áp dụng: `cd /opt/eng-voice && docker compose -f docker-compose.prod.yml up -d backend`. Bản web đọc DSN từ `/api/client-config`, nên không cần build lại.

Báo cáo không chứa tên đăng nhập, mật khẩu, IP, nội dung request hay câu người học nói.
