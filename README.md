<div align="center">

# 🌟 Speak English with Sao

**Web app luyện nói tiếng Anh bằng giọng nói, có AI chấm lỗi ngữ pháp và gợi ý phát âm.**

[![Python](https://img.shields.io/badge/Python-3.12+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)

[Production](https://eng.ntuanvu89.id.vn) · [Tài liệu](docs/README.md) · [Báo lỗi](https://github.com/TuanVuNguyen89/eng-voice/issues)

</div>

---

Bạn trò chuyện với **Sao**, một nhân vật robot-sao đội nón lá. Sao trả lời bằng giọng nói, chấm lỗi ngữ pháp trong câu bạn vừa nói và gợi ý cách phát âm. Giao diện có tiếng Anh và tiếng Việt (chọn ở màn đăng nhập hoặc *Settings → Language*); cuộc trò chuyện với Sao luôn bằng tiếng Anh.

Đọc câu trả lời (TTS) chạy ngay trong trình duyệt. Nhận giọng nói (STT) mặc định cũng chạy trong trình duyệt qua **Web Speech API** (Chrome, Edge, Safari), chữ hiện ngay khi bạn nói. Trình duyệt không có Web Speech API (Firefox, trình duyệt nhúng trong một số app) thì app tự chuyển sang **nhận giọng nói trên server**: ghi âm từng câu, tự nhận ra lúc bạn ngừng nói, rồi gửi lên backend để chuyển thành chữ (OpenAI `/audio/transcriptions`). Có thể chọn cách nhận giọng nói trong *Settings → Voice input*.

Có bản **web** (React) và **app iOS/Android** (Expo), dùng chung một backend FastAPI. Danh sách đầy đủ: [Tính năng hiện có](docs/features/current-features.md).

## Chạy thử

Cần [Docker Desktop](https://www.docker.com/products/docker-desktop/) và Git.

```bash
git clone https://github.com/TuanVuNguyen89/eng-voice.git
cd eng-voice
cp .env.example .env          # điền OPENAI_API_KEY để bật AI chấm lỗi (bỏ trống: chế độ offline)
docker compose up -d --build
```

Mở **<http://localhost:8080>**, tạo tài khoản và bắt đầu nói.

## Thư mục

| Thư mục | Nội dung |
|---|---|
| `backend/` | API FastAPI: `app/api` (route), `app/services` (logic), `app/core` (cấu hình, database), `app/content` (chủ đề) |
| `frontend/` | Bản web React + Vite, chia theo tính năng (`src/features`) |
| `mobile/` | App Expo; màn hình ở `src/app`, module dùng chung ở `src/lib` |
| `shared/` | JS dùng chung cho web và app: chấm điểm, API client, bản dịch |
| `deploy/` | Agent tự deploy trên VPS và cấu hình nginx |
| `docs/` | Toàn bộ tài liệu |

## Tài liệu

- [Bắt đầu nhanh](docs/getting-started/quick-start.md) · [Cấu hình](docs/getting-started/configuration.md)
- [Kiến trúc](docs/architecture/overview.md) · [API](docs/architecture/api.md)
- [Phát triển local](docs/development/local-setup.md) · [Quy ước đóng góp](docs/development/contributing.md) · [Kiểm thử](docs/testing/testing.md)
- [App mobile](docs/mobile/development.md) · [Phát hành app](docs/mobile/release.md)
- [Triển khai lên VPS](docs/deploy/vps-setup.md) · [Backup và rollback](docs/deploy/backup-and-rollback.md)

Mục lục đầy đủ: [docs/README.md](docs/README.md).

## Giấy phép

Repo hiện chưa có file giấy phép. Mọi quyền thuộc về tác giả cho đến khi một giấy phép được thêm vào.
