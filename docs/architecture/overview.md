# Kiến trúc

## Công nghệ

| Lớp | Công nghệ |
|---|---|
| Frontend | React 18, Vite 5, Web Speech API, MediaRecorder |
| App mobile (đang làm) | Expo SDK 58, React Native, Expo Router, TypeScript |
| Backend | FastAPI, SQLAlchemy 2, Uvicorn, httpx |
| Cơ sở dữ liệu | PostgreSQL 16 |
| Lưu file ghi âm | MinIO (S3-compatible) |
| AI | Mọi endpoint tương thích OpenAI: `/chat/completions` (mặc định `gpt-4o-mini`) và `/audio/transcriptions` (mặc định `gpt-4o-mini-transcribe`) |
| Hạ tầng | Docker Compose, nginx, GitHub Actions, Docker Hub |

## Sơ đồ

```
Trình duyệt (React + Web Speech API)
        │  /api/*
        ▼
nginx (container frontend, :80) ──► FastAPI backend (:8000)
                                        ├──► PostgreSQL   (users, sessions, messages)
                                        ├──► MinIO        (file ghi âm)
                                        └──► LLM API      (OpenAI-compatible)
```

- Đăng nhập bằng **session token**: app gửi `Authorization: Bearer sao_…`; database chỉ lưu SHA-256 của token. Mật khẩu băm **PBKDF2**. Cách cũ (mật khẩu trong header Basic) còn nhận tới `BASIC_AUTH_UNTIL`, xem [Tài khoản, gói và góp ý](../deploy/accounts-and-plans.md).
- API key của LLM chỉ nằm ở backend. Trình duyệt và app không bao giờ nhận được key.
- Bảng database được tạo bằng `create_all` khi backend khởi động; cột mới thêm bằng các lệnh `ALTER` trong `app/core/db.py`.

## Backend

Chia theo tầng, phụ thuộc chỉ đi một chiều: `api` → `services` → `core` / `models` / `content`.

| Tầng | Thư mục | Chứa gì |
|---|---|---|
| Khởi động | `app/main.py` | Tạo app FastAPI, gắn các router, tạo bảng và bucket khi khởi động |
| HTTP | `app/api/` | Mỗi tính năng một router: kiểm tra input, gọi service, trả JSON. Không có logic nghiệp vụ |
| Nghiệp vụ | `app/services/` | Đăng nhập, gói và giới hạn lượt AI, gọi AI, nhận giọng nói, lưu ghi âm, chấm điểm, ôn tập |
| Nội dung | `app/content/` | Chủ đề và tình huống nhập vai (JSON) cùng hàm đọc chúng |
| Nền tảng | `app/core/`, `app/models.py` | Cấu hình từ biến môi trường, kết nối database, báo cáo lỗi; các bảng |
| Lệnh quản trị | `app/cli/` | Chạy trên server: `python -m app.cli.plans` |

## Cấu trúc thư mục

```
eng-voice/
├── backend/
│   ├── app/
│   │   ├── main.py            # tạo app, gắn router (uvicorn app.main:app)
│   │   ├── models.py          # bảng: User, Session, Message, VocabItem, PlacementResult, AuthSession, Feedback, AdminAction…
│   │   ├── core/
│   │   │   ├── config.py      # đọc biến môi trường
│   │   │   ├── db.py          # kết nối PostgreSQL, tạo bảng và thêm cột khi khởi động
│   │   │   └── observability.py # báo cáo lỗi tới Sentry (khi có SENTRY_DSN), không gửi dữ liệu cá nhân
│   │   ├── content/
│   │   │   ├── __init__.py    # nạp chủ đề và role-play, tên hiển thị, phần được gửi cho app
│   │   │   ├── topics.json    # 29 chủ đề (SINH TỰ ĐỘNG từ tools/samples_src.py, đừng sửa tay)
│   │   │   └── scenarios.json # 8 tình huống nhập vai: vai của Sao, của bạn, mục tiêu, lời thoại offline
│   │   ├── services/
│   │   │   ├── auth.py        # session token (hết hạn sau 60 ngày không dùng), PBKDF2, khoá tạm khi nhập sai
│   │   │   ├── limits.py      # gói Miễn phí / Premium, lượt AI mỗi phút / mỗi ngày, giới hạn đăng ký theo IP
│   │   │   ├── llm.py         # prompt và gọi model: trả lời, chấm lỗi, tổng kết, giải thích, chấm trình độ
│   │   │   ├── stt.py         # gửi file ghi âm tới /audio/transcriptions
│   │   │   ├── storage.py     # MinIO: lưu và đọc file ghi âm
│   │   │   ├── review.py      # tổng kết một cuộc trò chuyện (đếm từ dữ liệu + nhận xét của AI)
│   │   │   ├── progress.py    # streak, số câu theo ngày, điểm trung bình
│   │   │   ├── placement.py   # bài kiểm tra trình độ: nội dung, chấm phần đọc, mức ước lượng khi không có AI
│   │   │   ├── srs.py         # ôn tập ngắt quãng (biến thể SM-2), hạn ôn tính từ nửa đêm giờ địa phương
│   │   │   └── vocab.py       # sổ từ: giới hạn, khoá chống trùng
│   │   ├── api/               # router: system, auth, account, conversations, practice, notebook,
│   │   │                      #   placement, progress, admin (Admin Hub); common.py: kiểu và hàm dùng chung
│   │   └── cli/plans.py       # đổi gói bằng tay: python -m app.cli.plans <username> premium [ngày]
│   ├── tools/
│   │   ├── samples_src.py     # NGUỒN câu luyện, câu mở đầu, ghi chú phát âm
│   │   └── build_topics.py    # sinh lại app/content/topics.json từ samples_src.py
│   └── tests/                 # pytest: phần không cần database (AI giả, không gọi mạng)
├── frontend/
│   ├── src/
│   │   ├── main.jsx           # nạp CSS chung, giao diện sáng/tối, ngôn ngữ, rồi vẽ App
│   │   ├── app/               # App (kiểm tra đăng nhập), Workspace (tab, chủ đề, hội thoại đang mở), tabs.js
│   │   ├── features/          # mỗi màn hình một thư mục, kèm CSS riêng:
│   │   │   ├── talk/          #   Trò chuyện: trang chủ, hội thoại, mic, nhiệm vụ nhập vai, nhận xét, chọn chủ đề
│   │   │   ├── practice/      #   Luyện nói: câu mẫu, lỗi của tôi, cặp âm
│   │   │   ├── notebook/      #   Sổ tay: danh sách, thêm, ôn thẻ
│   │   │   ├── progress/      #   Tiến độ: số liệu, biểu đồ 14 ngày, trình độ, danh sách và chi tiết hội thoại
│   │   │   ├── placement/     #   bài kiểm tra trình độ
│   │   │   ├── settings/      #   ngăn Cài đặt
│   │   │   └── auth/          #   đăng nhập / đăng ký
│   │   ├── components/
│   │   │   ├── ui/            # Button, Badge, Segmented, Modal, ConfirmDialog, Toggle, Icon… (ui.css)
│   │   │   ├── layout/        # TopNav, BottomTabs, PageHeader (layout.css)
│   │   │   ├── brand/         # Logo, Mascot (Sao), Scene (cảnh đồng cỏ sáng/đêm)
│   │   │   └── learning/      # FeedbackCard, ScoredSentence, SaveButton, AudioClip, ListenButton, TopicLabel
│   │   ├── state/             # VocabProvider (sổ tay), VoiceProvider (giọng đọc), useProgress
│   │   ├── hooks/             # useMastered, useMicLevel, useFocusTrap
│   │   ├── lib/               # api.js, speech.js, serverSpeech.js, recording.js, storage.js, theme.js
│   │   ├── i18n/              # react-i18next: en.json, vi.json, format.js (ngày giờ, "sau 3 ngày"…)
│   │   └── styles/            # tokens.css (màu sáng/tối, cỡ chữ), base.css, motion.css (hiệu ứng chuyển trang)
│   ├── scripts/make_og.py     # vẽ ảnh preview mạng xã hội (public/og-image.png)
│   ├── public/privacy.html    # chính sách bảo mật, phục vụ ở /privacy (store yêu cầu)
│   └── nginx.conf             # phục vụ SPA và proxy /api
├── shared/                    # JS thuần dùng chung cho web và app mobile (import qua '@shared/...')
│   ├── words.js               # chấm điểm câu nói theo từng từ
│   ├── drills.js              # các cặp âm dễ nhầm
│   ├── apiClient.js           # createApi(): mọi lệnh gọi API, đăng nhập Basic, xử lý lỗi
│   ├── turnLogic.js           # im lặng bao lâu thì coi như nói xong một lượt
│   ├── silence.js             # nhận ra lúc ngừng nói từ độ lớn âm thanh micro (khi ghi âm cho server)
│   ├── voiceInput.js          # chọn nhận giọng nói bằng trình duyệt hay server
│   ├── mastered.js            # giữ bản sao câu Mastered trên thiết bị khớp với server
│   ├── vocab.js               # sổ từ: thẻ nào đến hạn, gợi ý mức nhớ, nhãn thời gian
│   ├── placement.js           # bài kiểm tra trình độ: các bước, tên trình độ, điểm thành phần
│   ├── progress.js            # nhãn cho biểu đồ 14 ngày
│   ├── history.js             # nhóm hội thoại theo ngày, tìm kiếm, lọc theo chủ đề
│   ├── version.js             # so sánh phiên bản app với min_app_version
│   ├── tokens.js              # màu sáng/tối và bo góc của giao diện Meadow (khớp với tokens.css của web, có test)
│   ├── i18n/                  # chữ trên giao diện, tiếng Anh (en.json) và tiếng Việt (vi.json), cho cả web và app
│   ├── scripts/check-i18n.mjs # code web hoặc app dùng key nào thì en và vi đều phải có
│   ├── *.d.ts                 # kiểu TypeScript cho app mobile
│   └── test/                  # unit test (node --test)
├── mobile/                    # app iOS/Android (Expo)
│   ├── app.config.ts          # tên app, bundle id, plugin
│   ├── eas.json               # profile build: development, preview, production
│   ├── src/app/               # màn hình (Expo Router): login, (tabs)/ (Talk, Practice, Notebook, Progress),
│   │                          #   conversation/[id], topics, placement, voices, settings, password, feedback,
│   │                          #   voice-check (chỉ bản dev)
│   ├── src/components/        # ui/, brand/, learning/, talk/, practice/, notebook/, progress/, settings/
│   ├── src/hooks/             # useVoiceTurns, useReadAloud, useSay, useMastered, useReminders, useKeyboardInset…
│   ├── src/state/             # đăng nhập (auth.tsx), cài đặt (prefs.tsx), sổ tay, chủ đề và hội thoại đang mở
│   ├── src/lib/               # module dùng khắp app:
│   │                          #   api.ts (createApi trỏ tới server), i18n.ts, format.ts (ngày giờ theo ngôn ngữ),
│   │                          #   speech.ts (đọc, nghe theo lượt, ghi âm), recording.ts, audioFormat.ts,
│   │                          #   notifications.ts + reminderPlan.ts (nhắc luyện tập), haptics.ts,
│   │                          #   storage.ts (SecureStore + AsyncStorage), theme.ts (màu, font)
│   ├── scripts/make-icons.mjs # vẽ icon và splash từ assets/src/sao.svg
│   ├── test/                  # unit test (node --test) với module native giả
│   └── AGENTS.md              # ghi chú cho AI agent khi sửa app
├── deploy/                    # agent chạy trên VPS (vps-agent.sh) và cấu hình nginx
├── docs/                      # tài liệu (bạn đang đọc)
├── .github/workflows/         # CI: lint/test, build image lên Docker Hub, build app mobile trên EAS
├── docker-compose.yml         # môi trường dev
└── docker-compose.prod.yml    # môi trường production (VPS tải file này theo từng commit, đừng đổi chỗ)
```

Thư mục chỉ có trên máy người phát triển (git ignore): `e2e/` (kiểm thử end-to-end, xem [e2e.md](../testing/e2e.md)), `design/`, `design-system/`, `.claude/`.
