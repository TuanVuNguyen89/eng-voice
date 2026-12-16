# API

Mọi endpoint có tiền tố `/api`. Tài liệu đầy đủ (tham số, kiểu dữ liệu) ở `/docs` (Swagger) khi chạy backend local.

**Đăng nhập:** trừ nhóm *Hệ thống* và `auth/register`, `auth/session`, `auth/login`, mọi endpoint cần header `Authorization: Bearer <token>`. Token lấy từ `POST /api/auth/session`. Header `Authorization: Basic` (mật khẩu) còn được nhận tới `BASIC_AUTH_UNTIL`.

Mỗi nhóm là một file trong `backend/app/api/`.

## Hệ thống (`system.py`)

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/health` | Health check, trả `{"ok": true}` |
| `GET` | `/api/client-config` | Cấu hình app cần trước khi đăng nhập: DSN Sentry của bản web và `min_app_version` (app mobile kiểm tra ngay cả ở màn đăng nhập) |
| `GET` | `/api/config` | `{"ai_enabled", "stt_enabled", "min_app_version"}` (không lộ tên model) |

## Đăng nhập và thiết bị (`auth.py`)

| Method | Endpoint | Mô tả |
|---|---|---|
| `POST` | `/api/auth/register` | Tạo tài khoản (giới hạn theo IP: `REGISTER_PER_HOUR`) |
| `POST` | `/api/auth/session` | Đăng nhập một thiết bị, trả session token |
| `GET` | `/api/auth/me` | Người đang đăng nhập |
| `POST` | `/api/auth/login` | Cho app cũ kiểm tra login đã lưu; giống `GET /api/auth/me` |
| `POST` | `/api/auth/logout` | Đăng xuất thiết bị này: token hết hiệu lực ngay |
| `POST` | `/api/auth/password` | Đổi mật khẩu; các thiết bị khác bị đăng xuất, thiết bị này giữ nguyên |
| `GET` | `/api/auth/sessions` | Các thiết bị đang đăng nhập, dùng gần nhất trước |
| `POST` | `/api/auth/logout-others` | Đăng xuất mọi thiết bị khác |

## Tài khoản (`account.py`)

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/usage` | Gói hiện tại và số lượt AI đã dùng hôm nay |
| `POST` | `/api/feedback` | Gửi góp ý (`bug`, `idea`, `other`), tối đa 10 lần mỗi giờ |
| `DELETE` | `/api/account` | Xoá tài khoản, mọi cuộc trò chuyện và file ghi âm. Nếu MinIO lỗi thì trả 503 và giữ nguyên tài khoản |

## Trò chuyện (`conversations.py`)

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/topics` | Danh sách chủ đề |
| `GET` | `/api/scenarios` | 8 tình huống nhập vai (vai, mục tiêu, từ gợi ý). Tạo hội thoại nhập vai bằng `POST /api/sessions` với `{"scenario_id": ...}`; mỗi lượt nói trả thêm `goals_done` |
| `GET` | `/api/sessions` | Danh sách cuộc trò chuyện, kèm điểm trung bình (`avg_score`) |
| `POST` | `/api/sessions` | Tạo cuộc trò chuyện mới (theo chủ đề hoặc tình huống) |
| `GET` | `/api/sessions/{id}` | Chi tiết một cuộc trò chuyện |
| `GET` | `/api/sessions/{id}/has-turns` | Cuộc trò chuyện đã có lượt nói chưa |
| `GET` | `/api/sessions/{id}/review?lang=en\|vi` | Tổng kết cuộc trò chuyện. Được lưu lại và dùng lại cho tới khi có lượt nói mới hoặc đổi ngôn ngữ; nếu AI lỗi thì vẫn trả phần đếm được (`ai: false`) và không lưu |
| `DELETE` | `/api/sessions/{id}` | Xoá cuộc trò chuyện và các file ghi âm của nó |
| `POST` | `/api/sessions/{id}/turns` | Gửi một lượt nói (form: `text`, `audio` tuỳ chọn, `lang` = `en` hoặc `vi` cho ngôn ngữ giải thích), nhận câu trả lời và nhận xét. Lượt nói chỉ được lưu khi AI trả lời xong; AI lỗi thì trả `502`, không lưu gì và trả lại lượt AI đã trừ |
| `POST` | `/api/transcribe` | Chuyển một câu ghi âm (form: `audio`) thành chữ, trả `{"text": str}`. Trả 503 khi server không có API key |
| `GET` | `/api/audio/{key}` | Tải file ghi âm (chỉ chủ sở hữu) |

## Luyện tập (`practice.py`)

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/drills` | Câu đã sửa và từ cần luyện phát âm, lấy từ các lượt nói trước của người dùng |
| `GET` | `/api/mastered` | Các câu luyện đã đọc đúng 100% của tài khoản |
| `POST` | `/api/mastered` | Thêm câu (JSON `{"sentences": [...]}`, tối đa 500 câu, mỗi câu tối đa 500 ký tự), trả lại cả danh sách |

## Sổ tay (`notebook.py`)

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/vocab` | Sổ từ của tài khoản, mới nhất trước. Mỗi mục có `due_at` và `next` (số ngày tới lần ôn sau cho từng mức) |
| `POST` | `/api/vocab` | Lưu một mục (JSON `{"kind": "phrase"\|"fix"\|"word", "text", "prompt"?, "note"?}`), kèm giải thích tiếng Việt nếu có AI. Lưu trùng thì trả `200` và mục cũ; tối đa 1000 mục |
| `POST` | `/api/vocab/{id}/review` | Chấm một lần ôn (JSON `{"grade": "again"\|"hard"\|"good"\|"easy", "tz": <phút>}`) và hẹn lần ôn sau |
| `POST` | `/api/vocab/{id}/explain` | Viết lại giải thích tiếng Việt (khi lúc lưu AI bị lỗi). Trả 503 khi server không có API key |
| `DELETE` | `/api/vocab/{id}` | Xoá một mục khỏi sổ từ |

## Kiểm tra trình độ (`placement.py`)

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/placement/test` | Nội dung bài kiểm tra: 4 câu đọc (A1–B2) và 3 câu hỏi |
| `POST` | `/api/placement` | Chấm bài (JSON `{"answers": {"r1": "...", "q1": "..."}, "lang": "en"\|"vi"}`), lưu và trả trình độ, điểm thành phần, nhận xét, `practice_level` |
| `GET` | `/api/placement` | Kết quả gần nhất (`latest`, `null` nếu chưa làm) và 10 lần gần nhất (`history`) |

## Tiến độ (`progress.py`)

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/progress?tz=<phút>` | Chuỗi ngày luyện, số câu theo ngày (14 ngày) và điểm trung bình 7 ngày. `tz` là `Date.getTimezoneOffset()` của người học |

## Quản trị (`admin.py`)

Chỉ cho [Admin Hub](../deploy/admin-hub.md): cần header `Authorization: Bearer <ADMIN_API_TOKEN>`. Server không đặt `ADMIN_API_TOKEN` thì cả nhóm này trả 404.

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/admin/overview` | Số người dùng, người hoạt động, tỷ lệ quay lại, lượt AI |
| `GET` | `/api/admin/users` | Tìm và liệt kê người học |
| `GET` | `/api/admin/users/{id}` | Chi tiết một người học: gói, thiết bị, hoạt động (không có câu đã nói) |
| `POST` | `/api/admin/users/{id}/plan` | Cấp Premium (có hoặc không hạn) hoặc về Miễn phí, kèm lý do |
| `POST` | `/api/admin/users/{id}/sign-out` | Đăng xuất người học khỏi mọi thiết bị |
| `GET` | `/api/admin/feedback` | Góp ý của người học |
| `PATCH` | `/api/admin/feedback/{id}` | Đánh dấu góp ý đã xử lý |
| `GET` | `/api/admin/audit` | Nhật ký thao tác quản trị |
| `GET` | `/api/admin/system` | Cấu hình server đang chạy (không có secret) và vài con số dung lượng |
