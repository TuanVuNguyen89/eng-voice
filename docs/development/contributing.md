# Quy ước đóng góp

## Quy trình

1. Tạo branch từ `main`.
2. Commit nhỏ, message mô tả rõ thay đổi.
3. Mở Pull Request vào `main`.

> ⚠️ Merge vào `main` sẽ kích hoạt CI build image, và VPS **tự deploy** trong khoảng 1 phút sau khi image sẵn sàng.

## Quy tắc

- **Sửa nội dung luyện tập**: chỉ sửa `backend/tools/samples_src.py`, sau đó chạy:
  ```bash
  python backend/tools/build_topics.py
  ```
  Không sửa `backend/app/content/topics.json` bằng tay.
- **Ngôn ngữ**: mọi chữ trên giao diện web và app nằm trong `shared/i18n/en.json` và `vi.json` (chạy `npm run check:i18n`, xem [Chữ trên giao diện](i18n.md)). Comment trong code có thể dùng tiếng Việt hoặc tiếng Anh.
- **Line endings**: repo dùng LF (đã cấu hình `.gitattributes`). `deploy/vps-agent.sh` bắt buộc là LF, vì bash trên VPS lỗi nếu có `\r`.
- **Secret**: không commit `.env`, key hay token. Kiểm tra `git status` trước mỗi lần commit.
- **Lint và định dạng**: trước khi commit, code phải qua lint (CI `lint.yml` chạy trên mỗi PR):
  ```bash
  cd frontend && npm run lint && npm run format     # ESLint + Prettier
  cd backend && ruff check . && ruff format .       # ruff (pip install ruff)
  ```
  Cấu hình nằm ở `frontend/eslint.config.js`, `frontend/.prettierrc.json` và `backend/ruff.toml`.
- **Thay đổi schema**: `create_all` chỉ tạo bảng mới. Thêm hoặc sửa cột của bảng đã tồn tại cần viết migration thủ công (tham khảo `backend/app/core/db.py`).
- **Chỗ đặt code mới ở backend**: route HTTP vào `app/api/` (mỗi tính năng một file), logic vào `app/services/`, bảng vào `app/models.py`. `api` gọi `services`, `services` gọi `core` và `models`, không bao giờ ngược lại. Xem [Kiến trúc](../architecture/overview.md#backend).
- **File chỉ để ở máy**: `e2e/`, `design/`, `design-system/`, `.claude/` đã được git ignore, đừng commit.
