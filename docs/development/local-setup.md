# Phát triển local

Chạy backend và frontend trực tiếp trên máy giúp hot reload và debug nhanh hơn. PostgreSQL và MinIO vẫn chạy bằng Docker (dev compose đã mở port trên `127.0.0.1`).

```bash
docker compose up -d postgres minio
```

### Backend (FastAPI)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt

export DATABASE_URL="postgresql+psycopg://speak:speak_dev_pw@localhost:5432/speak"
export MINIO_ENDPOINT="localhost:9000"
export MINIO_ACCESS_KEY="minioadmin"
export MINIO_SECRET_KEY="minioadmin123"
export OPENAI_API_KEY="..."          # bỏ trống để chạy chế độ offline

uvicorn app.main:app --reload --port 8000
```

> Trên PowerShell, đặt biến bằng `$env:NAME="..."`.

Kiểm tra tại <http://localhost:8000/docs> (Swagger UI) và <http://localhost:8000/api/health>.

### Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Mở **<http://localhost:5173>**. Vite tự proxy các request `/api` sang `http://localhost:8000`.

| Lệnh | Mô tả |
|---|---|
| `npm run dev` | Dev server có hot reload |
| `npm run build` | Build production vào `dist/` |
| `npm run preview` | Chạy thử bản build |
| `npm run lint` / `npm run lint:fix` | ESLint (React, hooks, a11y) cho `frontend/` và `shared/`; `:fix` tự sửa được phần nào thì sửa |
| `npm run format` / `npm run format:check` | Prettier định dạng lại / chỉ kiểm tra (cả `shared/`) |
| `npm test` | Unit test của `shared/` (`node --test`, không cần cài gì thêm) |
| `npm run check:i18n` | Kiểm tra bản dịch: mọi key dùng trong code web và app đều có trong `shared/i18n/en.json` và `vi.json` |

App iOS/Android: xem [Phát triển app mobile](../mobile/development.md).
