<div align="center">

# 🌟 Speak English with Sao

**Web app luyện nói tiếng Anh bằng giọng nói, có AI chấm lỗi ngữ pháp và gợi ý phát âm.**

[![Python](https://img.shields.io/badge/Python-3.12+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)

[Production](https://eng.ntuanvu89.id.vn) · [Hướng dẫn triển khai](DEPLOY.md) · [Báo lỗi](https://github.com/TuanVuNguyen89/eng-voice/issues)

</div>

---

## Mục lục

- [Giới thiệu](#giới-thiệu)
- [Tính năng](#tính-năng)
- [Công nghệ](#công-nghệ)
- [Kiến trúc](#kiến-trúc)
- [Bắt đầu nhanh](#bắt-đầu-nhanh)
- [Phát triển local](#phát-triển-local)
- [Cấu hình](#cấu-hình)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [API](#api)
- [Quy ước đóng góp](#quy-ước-đóng-góp)
- [Kiểm thử](#kiểm-thử)
- [Xử lý sự cố](#xử-lý-sự-cố)
- [Triển khai](#triển-khai)
- [Phát hành app mobile](#phát-hành-app-mobile)
- [Giấy phép](#giấy-phép)

## Giới thiệu

Bạn trò chuyện với **Sao**, một nhân vật robot-sao đội nón lá. Sao trả lời bằng giọng nói, chấm lỗi ngữ pháp trong câu bạn vừa nói và gợi ý cách phát âm. Giao diện có tiếng Anh và tiếng Việt (chọn ở màn đăng nhập hoặc *Settings → Language*); cuộc trò chuyện với Sao luôn bằng tiếng Anh.

Đọc câu trả lời (TTS) chạy ngay trong trình duyệt. Nhận giọng nói (STT) mặc định cũng chạy trong trình duyệt qua **Web Speech API** (Chrome, Edge, Safari), chữ hiện ngay khi bạn nói. Trình duyệt không có Web Speech API (Firefox, trình duyệt nhúng trong một số app) thì app tự chuyển sang **nhận giọng nói trên server**: ghi âm từng câu, tự nhận ra lúc bạn ngừng nói, rồi gửi lên backend để chuyển thành chữ (OpenAI `/audio/transcriptions`). Có thể chọn cách nhận giọng nói trong *Settings → Voice input*.

## Tính năng

| Tab | Mô tả |
|---|---|
| **Talk** | Nói hoặc gõ. Sao trò chuyện theo **29 chủ đề**, mỗi chủ đề có 4 câu mở đầu ngẫu nhiên. Mục **Role-play** có 8 tình huống nhập vai (gọi đồ ở quán cà phê, nhận phòng khách sạn, khám bệnh, hỏi đường, đổi trả hàng, phỏng vấn xin việc, làm thủ tục sân bay, đặt bàn qua điện thoại): Sao đóng một vai, bạn có 3 mục tiêu và mỗi mục được đánh dấu khi bạn hoàn thành. Nút **Review** cho tổng kết cuộc trò chuyện: số câu, số từ, điểm trung bình, điểm làm tốt, lỗi cần sửa, âm cần luyện, cụm từ nên dùng lần sau và một bước luyện tiếp theo. |
| **Practice** | Ba kiểu luyện. *Sentences*: đọc câu mẫu, app so khớp từng từ với những gì micro nghe được; câu đọc đúng 100% được đánh dấu *Mastered* và đồng bộ theo tài khoản, nên mọi thiết bị (web và app) đều thấy. *My mistakes*: nói lại các câu bạn từng nói sai và các từ cần luyện phát âm. *Sound pairs*: các cặp âm hay nhầm. |
| **Notebook** | Sổ từ vựng: bấm **＋ Save** cạnh một lỗi đã sửa, một từ cần luyện phát âm hay một cụm từ (trong Talk, bản tổng kết, My mistakes), hoặc tự thêm. Mỗi mục có giải thích bằng tiếng Việt do AI viết. Mục **ôn tập ngắt quãng** đưa ra các thẻ đến hạn: bạn nói câu trả lời, Sao chấm và gợi ý mức nhớ (Again / Hard / Good / Easy), rồi hẹn lần ôn tiếp theo (10 phút, 1 ngày, 3 ngày, 8 ngày…). Tab hiện số thẻ cần ôn. |
| **Progress** | Streak, số câu đã nói, biểu đồ 14 ngày, trình độ hiện tại, rồi các cuộc trò chuyện có lượt nói: tìm kiếm, lọc theo chủ đề, nghe lại file ghi âm và xem tổng kết của từng cuộc. |
| **Kiểm tra trình độ** | Bài nói khoảng 3 phút (mở ở Progress hoặc Practice): đọc to 4 câu từ A1 đến B2, rồi trả lời 3 câu hỏi mở. Kết quả gồm trình độ CEFR (A1–C1), điểm phát âm, ngữ pháp, từ vựng, độ trôi chảy, điểm mạnh và việc nên luyện. Practice mặc định chọn độ khó hợp trình độ, và Sao nói ở mức bạn theo kịp. |

*Settings → Explanations* chọn **tiếng Việt** để Sao giải thích lỗi, mẹo phát âm và bản tổng kết bằng tiếng Việt (cuộc trò chuyện vẫn bằng tiếng Anh). Lựa chọn này độc lập với ngôn ngữ giao diện, và có ở cả web lẫn app.

Chế độ **offline**: khi không đặt API key, app vẫn chạy. Sao hỏi theo kịch bản có sẵn và không chấm lỗi. Không có nhận giọng nói trên server; phần tổng kết chỉ có các con số và một lời khuyên chung; sổ từ vẫn dùng được nhưng không có giải thích tiếng Việt. Role-play đi theo lời thoại có sẵn và mục tiêu chỉ để tham khảo; bài kiểm tra trình độ cho mức ước lượng từ phần đọc và độ dài câu trả lời.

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

## Kiến trúc

```
Trình duyệt (React + Web Speech API)
        │  /api/*
        ▼
nginx (container frontend, :80) ──► FastAPI backend (:8000)
                                        ├──► PostgreSQL   (users, sessions, messages)
                                        ├──► MinIO        (file ghi âm)
                                        └──► LLM API      (OpenAI-compatible)
```

- Xác thực bằng **HTTP Basic**, mật khẩu băm **PBKDF2**.
- API key của LLM chỉ nằm ở backend. Trình duyệt không bao giờ nhận được key.
- Bảng database được tạo bằng `create_all` khi backend khởi động.

## Bắt đầu nhanh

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

Muốn bật AI chấm lỗi, điền `OPENAI_API_KEY` trong `.env` (xem [Cấu hình](#cấu-hình)) rồi chạy lại `docker compose up -d`.

### Lệnh thường dùng

```bash
docker compose ps                  # trạng thái các container
docker compose logs -f backend     # xem log backend
docker compose up -d --build       # build lại sau khi sửa code
docker compose down                # dừng, giữ dữ liệu
docker compose down -v             # dừng và XOÁ database + file ghi âm
```

## Phát triển local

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

### App mobile (Expo)

App iOS/Android nằm trong `mobile/`, dùng chung code với web qua `shared/`, cùng giao diện Meadow, cùng bản dịch tiếng Anh/tiếng Việt và cùng các tab: Talk (nói hoặc gõ, chế độ rảnh tay, feedback, role-play, tổng kết), Practice (câu mẫu, lỗi của tôi, cặp âm), Notebook (sổ từ, ôn tập), Progress (streak, biểu đồ 14 ngày, trình độ, kiểm tra trình độ, hội thoại cũ) và Settings (giọng đọc, tốc độ, rảnh tay, ngôn ngữ, lời giải thích, Tự động/Ngày/Đêm, nhắc luyện tập hằng ngày, xoá tài khoản).

**Nhắc luyện tập hằng ngày** là thông báo cục bộ, không cần server push. App chỉ xin quyền thông báo khi người dùng bật nhắc trong Settings. App đặt sẵn lịch cho 14 ngày tới vào giờ đã chọn (mặc định 20:00), và đặt lại mỗi lần app được mở hoặc gửi xong một câu. Hôm nào đã luyện thì không nhắc; streak chỉ được nhắc tới khi vẫn còn giữ được. Lời nhắc viết bằng ngôn ngữ giao diện đang chọn. Bấm vào thông báo sẽ mở tab Talk. Trong bản development, *Settings → Developer* cho biết đang có bao nhiêu nhắc nhở và có nút gửi thử một nhắc nhở sau 10 giây.

App dùng bộ nhận dạng giọng nói có sẵn của iOS/Android (`expo-speech-recognition`), nên **không chạy trong Expo Go**: cần một *development build*, tức là bản app riêng có kèm module native. Build ngay trên máy:

```bash
cd mobile
npm install
npm run ios          # cần Xcode: build, cài lên iOS Simulator (hoặc iPhone đang cắm cáp: npm run ios -- --device)
npm run android      # cần Android Studio / Android SDK (ANDROID_HOME): build, cài lên emulator hoặc máy đang cắm cáp
```

Thư mục `ios/` và `android/` do lệnh trên tự sinh từ `app.config.ts` và không commit. Sau khi đã cài development build, những lần sau chỉ cần chạy `npx expo start` (code JS tự nạp lại). Chỉ build lại khi thêm hoặc đổi thư viện native, hoặc khi sửa `app.config.ts`.

App mặc định gọi server thật `https://eng.ntuanvu89.id.vn`. Muốn dùng backend local (Docker ở port 8080) thì đặt địa chỉ IP LAN của máy tính:

```bash
EXPO_PUBLIC_API_ORIGIN=http://192.168.1.10:8080 npx expo start
```

**Thử micro:** trong bản development có mục *Settings → Developer → Voice check*. Ở đó thử được giọng đọc, nghe theo lượt (tự gửi sau 2 s im lặng, hoặc 4 s nếu câu bỏ lửng), nghe một câu và mức âm lượng mic. iOS Simulator thường không có đầu vào micro, nên phần nghe cần thử trên máy thật.

| Lệnh | Mô tả |
|---|---|
| `npm run lint` / `npm run lint:fix` | ESLint (bộ luật của Expo + quy tắc style giống web) |
| `npm run format` / `npm run format:check` | Prettier, cùng cấu hình với web |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm test` | Unit test cho lớp speech, định dạng ghi âm và lịch nhắc (module native giả, chạy bằng `node --test`) |
| `npm run doctor` | `expo-doctor`: kiểm tra phiên bản thư viện và cấu hình |

Tên app (`APP_NAME`) và bundle id (`BUNDLE_ID`) nằm ở đầu `mobile/app.config.ts`. Đổi thoải mái cho tới khi app được đăng ký trên App Store Connect hoặc Google Play. Icon và ảnh splash được vẽ từ `mobile/assets/src/sao.svg` bằng `mobile/scripts/make-icons.mjs`.

### Port dùng khi phát triển

| Dịch vụ | Địa chỉ |
|---|---|
| Web (Docker) | <http://localhost:8080> |
| Frontend (Vite) | <http://localhost:5173> |
| Backend API | <http://localhost:8000> |
| PostgreSQL | `localhost:5432` |
| MinIO API | `localhost:9000` |
| MinIO Console | <http://localhost:9001> |

## Cấu hình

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

## Cấu trúc thư mục

```
eng-voice/
├── backend/
│   ├── app/
│   │   ├── main.py            # toàn bộ API endpoint
│   │   ├── auth.py            # đăng nhập bằng session token (hết hạn sau 60 ngày không dùng), băm PBKDF2, giới hạn nhập sai mật khẩu
│   │   ├── config.py          # đọc biến môi trường
│   │   ├── llm.py             # prompt và gọi model: chấm lỗi, viết tổng kết
│   │   ├── stt.py             # gửi file ghi âm tới /audio/transcriptions
│   │   ├── review.py          # tổng kết một cuộc trò chuyện (đếm từ dữ liệu + lời nhận xét của AI)
│   │   ├── vocab.py           # sổ từ: các loại mục, giới hạn, khoá chống trùng
│   │   ├── limits.py          # giới hạn lượt dùng AI mỗi phút / mỗi ngày theo gói, giới hạn đăng ký theo IP
│   │   ├── plans.py           # đổi gói của người học bằng tay: python -m app.plans <username> premium [ngày]
│   │   ├── observability.py   # báo cáo lỗi tới Sentry (khi có SENTRY_DSN), không gửi dữ liệu cá nhân
│   │   ├── placement.py       # bài kiểm tra trình độ: nội dung, chấm phần đọc, mức ước lượng khi không có AI
│   │   ├── scenarios.json     # 8 tình huống nhập vai: vai của Sao, của bạn, mục tiêu, lời thoại offline
│   │   ├── srs.py             # ôn tập ngắt quãng (biến thể SM-2), hạn ôn tính từ nửa đêm giờ địa phương
│   │   ├── db.py              # kết nối PostgreSQL, tạo bảng khi khởi động
│   │   ├── models.py          # User, Session, Message, MasteredSentence, VocabItem, PlacementResult
│   │   ├── storage.py         # MinIO: lưu và đọc file ghi âm
│   │   └── topics.json        # 29 chủ đề (SINH TỰ ĐỘNG, đừng sửa tay)
│   ├── samples_src.py         # NGUỒN câu luyện, câu mở đầu, ghi chú phát âm
│   ├── tests/                 # pytest: phần không cần database (AI giả, không gọi mạng)
│   └── scripts/
│       └── build_topics.py    # sinh lại topics.json từ samples_src.py
├── e2e/                       # kiểm thử end-to-end bản web: script Playwright + AI giả (fake-ai/)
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
│   │                          #   conversation/[id], topics, placement, voices, settings, voice-check (chỉ bản dev)
│   ├── src/components/        # ui/ (Button, Txt, Panel, Sheet, Segmented…), brand/ (Logo, Mascot, Scene), learning/,
│   │                          #   talk/, practice/, notebook/, progress/, settings/: giống cách chia của frontend/
│   ├── src/hooks/             # useVoiceTurns, useReadAloud, useSay, useMastered, useReminders, useKeyboardInset…
│   ├── src/i18n.ts            # i18next với shared/i18n; ngôn ngữ theo lựa chọn hoặc theo máy
│   ├── src/format.ts          # ngày giờ, "sau 3 ngày"… theo ngôn ngữ đang chọn
│   ├── src/state/             # đăng nhập (auth.tsx), cài đặt (prefs.tsx), chủ đề và hội thoại đang mở (workspace.tsx)
│   ├── src/api.ts             # createApi() trỏ tới server
│   ├── src/speech.ts          # đọc (expo-speech), nghe theo lượt / một câu và ghi âm (expo-speech-recognition)
│   ├── src/recording.ts       # gửi ghi âm của một lượt, tải ghi âm đã lưu về để nghe lại
│   ├── src/notifications.ts   # nhắc luyện tập hằng ngày (expo-notifications); lịch tính ở reminderPlan.ts
│   ├── src/haptics.ts         # rung nhẹ khi mở mic, gửi câu, đọc đúng 100%
│   ├── src/storage.ts         # SecureStore (đăng nhập) + AsyncStorage (cài đặt)
│   ├── src/theme.ts           # màu sáng/tối (shared/tokens.js) và font Inter, giống web
│   └── test/                  # unit test (node --test) với module native giả
├── deploy/                    # agent chạy trên VPS và cấu hình nginx
├── .github/workflows/         # CI: lint/test, build image lên Docker Hub, build app mobile trên EAS
├── docker-compose.yml         # môi trường dev
├── docker-compose.prod.yml    # môi trường production
└── DEPLOY.md                  # hướng dẫn triển khai
```

## API

Mọi endpoint có tiền tố `/api`. Trừ `health` và `auth/register`, các endpoint đều yêu cầu header `Authorization: Basic`. Tài liệu đầy đủ ở `/docs` (Swagger) khi chạy backend.

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/health` | Health check, trả `{"ok": true}` |
| `POST` | `/api/auth/register` | Tạo tài khoản |
| `POST` | `/api/auth/login` | Kiểm tra thông tin đăng nhập |
| `DELETE` | `/api/account` | Xoá tài khoản, mọi cuộc trò chuyện và file ghi âm. Nếu MinIO lỗi thì trả 503 và giữ nguyên tài khoản |
| `GET` | `/api/config` | Trả `{"ai_enabled": bool, "stt_enabled": bool, "min_app_version": str \| null}` (không lộ tên model) |
| `POST` | `/api/transcribe` | Chuyển một câu ghi âm (form: `audio`) thành chữ, trả `{"text": str}`. Trả 503 khi server không có API key |
| `GET` | `/api/mastered` | Các câu luyện đã đọc đúng 100% của tài khoản |
| `POST` | `/api/mastered` | Thêm câu (JSON `{"sentences": [...]}`, tối đa 500 câu, mỗi câu tối đa 500 ký tự), trả lại cả danh sách |
| `GET` | `/api/vocab` | Sổ từ của tài khoản, mới nhất trước. Mỗi mục có `due_at` và `next` (số ngày tới lần ôn sau cho từng mức) |
| `POST` | `/api/vocab` | Lưu một mục (JSON `{"kind": "phrase"\|"fix"\|"word", "text", "prompt"?, "note"?}`), kèm giải thích tiếng Việt nếu có AI. Lưu trùng thì trả `200` và mục cũ; tối đa 1000 mục |
| `POST` | `/api/vocab/{id}/review` | Chấm một lần ôn (JSON `{"grade": "again"\|"hard"\|"good"\|"easy", "tz": <phút>}`) và hẹn lần ôn sau |
| `POST` | `/api/vocab/{id}/explain` | Viết lại giải thích tiếng Việt (khi lúc lưu AI bị lỗi). Trả 503 khi server không có API key |
| `DELETE` | `/api/vocab/{id}` | Xoá một mục khỏi sổ từ |
| `GET` | `/api/topics` | Danh sách chủ đề |
| `GET` | `/api/scenarios` | 8 tình huống nhập vai (vai, mục tiêu, từ gợi ý). Tạo hội thoại nhập vai bằng `POST /api/sessions` với `{"scenario_id": ...}`; mỗi lượt nói trả thêm `goals_done` |
| `GET` | `/api/placement/test` | Nội dung bài kiểm tra: 4 câu đọc (A1–B2) và 3 câu hỏi |
| `POST` | `/api/placement` | Chấm bài (JSON `{"answers": {"r1": "...", "q1": "..."}, "lang": "en"\|"vi"}`), lưu và trả trình độ, điểm thành phần, nhận xét, `practice_level` |
| `GET` | `/api/placement` | Kết quả gần nhất (`latest`, `null` nếu chưa làm) và 10 lần gần nhất (`history`) |
| `GET` | `/api/drills` | Câu đã sửa và từ cần luyện phát âm, lấy từ các lượt nói trước của người dùng |
| `GET` | `/api/progress?tz=<phút>` | Chuỗi ngày luyện, số câu theo ngày (14 ngày) và điểm trung bình 7 ngày. `tz` là `Date.getTimezoneOffset()` của trình duyệt |
| `GET` | `/api/sessions` | Danh sách cuộc trò chuyện, kèm điểm trung bình (`avg_score`) |
| `POST` | `/api/sessions` | Tạo cuộc trò chuyện mới |
| `GET` | `/api/sessions/{id}` | Chi tiết một cuộc trò chuyện |
| `GET` | `/api/sessions/{id}/has-turns` | Cuộc trò chuyện đã có lượt nói chưa |
| `GET` | `/api/sessions/{id}/review?lang=en\|vi` | Tổng kết cuộc trò chuyện. Được lưu lại và dùng lại cho tới khi có lượt nói mới hoặc đổi ngôn ngữ; nếu AI lỗi thì vẫn trả phần đếm được (`ai: false`) và không lưu |
| `DELETE` | `/api/sessions/{id}` | Xoá cuộc trò chuyện và các file ghi âm của nó |
| `POST` | `/api/sessions/{id}/turns` | Gửi một lượt nói (form: `text`, `audio` tuỳ chọn, `lang` = `en` hoặc `vi` cho ngôn ngữ giải thích), nhận câu trả lời và nhận xét |
| `GET` | `/api/audio/{key}` | Tải file ghi âm (chỉ chủ sở hữu) |

## Quy ước đóng góp

### Quy trình

1. Tạo branch từ `main`.
2. Commit nhỏ, message mô tả rõ thay đổi.
3. Mở Pull Request vào `main`.

> ⚠️ Merge vào `main` sẽ kích hoạt CI build image, và VPS **tự deploy** trong khoảng 1 phút sau khi image sẵn sàng.

### Quy tắc

- **Sửa nội dung luyện tập**: chỉ sửa `backend/samples_src.py`, sau đó chạy:
  ```bash
  python backend/scripts/build_topics.py
  ```
  Không sửa `topics.json` bằng tay.
- **Ngôn ngữ**: mọi chữ trên giao diện web và app nằm trong `shared/i18n/en.json` và `vi.json` (chạy `npm run check:i18n`). Comment trong code có thể dùng tiếng Việt hoặc tiếng Anh.
- **Line endings**: repo dùng LF (đã cấu hình `.gitattributes`). `deploy/vps-agent.sh` bắt buộc là LF, vì bash trên VPS lỗi nếu có `\r`.
- **Secret**: không commit `.env`, key hay token. Kiểm tra `git status` trước mỗi lần commit.
- **Lint và định dạng**: trước khi commit, code phải qua lint (CI `lint.yml` chạy trên mỗi PR):
  ```bash
  cd frontend && npm run lint && npm run format     # ESLint + Prettier
  cd backend && ruff check . && ruff format .       # ruff (pip install ruff)
  ```
  Cấu hình nằm ở `frontend/eslint.config.js`, `frontend/.prettierrc.json` và `backend/ruff.toml`.
- **Thay đổi schema**: `create_all` chỉ tạo bảng mới. Thêm hoặc sửa cột của bảng đã tồn tại cần viết migration thủ công (tham khảo `backend/app/db.py`).

## Kiểm thử

Test tự động (CI chạy cả ba trên mỗi PR):

```bash
cd backend && python -m pytest       # backend: gọi AI, nhận giọng nói, tổng kết, lịch ôn tập (AI giả, không cần database)
cd frontend && npm test              # shared/: chấm điểm, API client, nhận ra lúc ngừng nói, đồng bộ Mastered, sổ từ…
cd mobile && npm test                # lớp speech, lịch nhắc của app mobile
npm run check:i18n                   # (trong frontend/ hoặc mobile/) bản dịch en và vi đủ key
```

Kiểm thử end-to-end bản web (trình duyệt thật, micro giả, AI giả; chạy trên stack Docker local, chưa chạy trên CI). Cách chạy xem [e2e/README.md](e2e/README.md):

```bash
cd e2e && npm test                   # đăng nhập, Talk, Practice, Notebook, Progress, Settings, mất kết nối
```

Trước khi mở PR, kiểm tra thêm bằng tay những gì e2e không thay được (giọng đọc và micro thật):

```bash
curl http://localhost:8080/api/health    # {"ok":true}
```

- [ ] Đăng ký tài khoản mới và đăng nhập
- [ ] Talk một lượt bằng chữ và một lượt bằng giọng nói
- [ ] Đổi *Settings → Voice input* sang *Sao server* và nói một câu
- [ ] Bấm *Review* trong Talk, rồi xem tổng kết ở Progress
- [ ] Đọc đúng một câu ở Practice, tải lại trang: câu đó vẫn *Mastered*
- [ ] Practice → *My mistakes* và *Sound pairs*
- [ ] Bấm *＋ Save* cạnh một lỗi, mở Notebook, bấm *Start review*, nói câu trả lời rồi chọn mức nhớ
- [ ] Chọn *Settings → Explanations → Tiếng Việt*, gửi một câu sai: lời giải thích bằng tiếng Việt
- [ ] Mở Progress và nghe lại file ghi âm
- [ ] Đổi *Settings → Language* sang Tiếng Việt: mọi màn đổi ngôn ngữ ngay
- [ ] Talk → *Role-play* → *Order at a café*: gọi đồ, hỏi đồ ăn, trả tiền, cả 3 mục tiêu được đánh dấu
- [ ] Progress → *Take the 3-minute test*: làm hết bài, xem trình độ; Practice chuyển sang độ khó tương ứng

## Xử lý sự cố

| Triệu chứng | Cách xử lý |
|---|---|
| Micro không hoạt động | Mở qua `localhost` hoặc `https` và cho phép micro khi trình duyệt hỏi. Firefox cần server có `OPENAI_API_KEY` (nhận giọng nói trên server). Nhận giọng nói của trình duyệt chập chờn thì thử *Settings → Voice input → Sao server* |
| Chỉ thấy *"Sao is replying..."* rồi không có trả lời | Kiểm tra `OPENAI_API_KEY` và `OPENAI_BASE_URL`. Lỗi API hiện ngay trong khung chat. Xem `docker compose logs backend` |
| Port 8080 đã bị chiếm | Đổi `APP_PORT` trong `.env` |
| Sửa code nhưng trang không đổi | Docker: `docker compose up -d --build`. Vite: tải lại trang |
| `/api` trả `401` | Phiên đăng nhập hết hạn, đăng nhập lại |
| Ảnh preview mạng xã hội không hiện ở local | Bình thường: thẻ `og:image` trỏ tới domain production |

## Triển khai

Production chạy trên VPS, tự cập nhật theo luồng:

```
push main → GitHub Actions build image → Docker Hub
          → cron trên VPS phát hiện commit mới → compose pull + up -d → health check
```

Chi tiết cài đặt Docker Hub, GitHub secrets, agent trên VPS, nginx và Cloudflare: xem **[DEPLOY.md](DEPLOY.md)**.

## Phát hành app mobile

App iOS/Android được build trên **EAS** (máy build của Expo), nên không cần Mac để build bản phát hành. Có hai workflow:

| Workflow | Chạy khi | Làm gì |
|---|---|---|
| `mobile-release.yml` | push tag `mobile-vX.Y.Z`, hoặc bấm *Run workflow* | Build bản `production` cho cả hai nền tảng rồi tự gửi lên TestFlight và Google Play (track *internal*, dạng nháp). Bấm tay thì chọn được profile `preview`: bản cài thử, không qua store |
| `mobile-update.yml` | bấm *Run workflow* | Gửi bản sửa **chỉ ở phần JS** tới app đã cài (OTA), không cần store duyệt. App tải về khi mở và dùng từ lần mở sau |

Workflow chỉ xếp lịch build (`--no-wait`). Theo dõi tiến trình trên expo.dev; Expo gửi email khi build xong.

### Cài đặt một lần

1. **Tài khoản:** Apple Developer (99 USD/năm), Google Play Console (25 USD), Expo (miễn phí).
2. **Chốt tên app và bundle id** ở đầu `mobile/app.config.ts` (`APP_NAME`, `BUNDLE_ID`). Sau khi đã tạo app trên store thì bundle id không đổi được nữa.
3. **Tạo project EAS:** chạy `npx eas-cli init` trong `mobile/`, rồi chép id nó in ra vào `EAS_PROJECT_ID` trong `mobile/app.config.ts`.
4. **GitHub secret `EXPO_TOKEN`:** expo.dev → *Account settings → Access tokens*, tạo token rồi thêm vào *Settings → Secrets and variables → Actions* của repo.
5. **Build lần đầu trên máy bạn**, để EAS tạo chứng chỉ ký app. Lần đầu cần đăng nhập Apple, nên CI không tự làm được:
   ```bash
   cd mobile
   npx eas-cli build --platform all --profile production
   ```
6. **Google Play:** tạo app trong Play Console, rồi tải file `.aab` của lần build đầu lên track *Internal testing* **bằng tay**, vì Google bắt buộc lần tải đầu phải làm tay. Sau đó tạo *service account* có quyền phát hành, rồi tải khoá JSON của nó lên EAS (`npx eas-cli credentials` → Android → *Google Service Account*). Từ đó `eas submit` gửi lên được.
7. **App Store Connect:** tạo app với đúng bundle id. Chạy `npx eas-cli submit --platform ios --latest` một lần, để EAS tạo *App Store Connect API key* cho các lần gửi tự động sau.
8. **Thông tin store:**
   - URL chính sách bảo mật: `https://eng.ntuanvu89.id.vn/privacy`.
   - Form *Data safety* (Google) và *App Privacy* (Apple): app thu giọng nói và văn bản, gửi tới server và OpenAI để chấm và trả lời; không bán dữ liệu; người dùng xoá được tài khoản ngay trong app.
   - **Tài khoản demo** cho người duyệt đăng nhập.

### Mỗi lần phát hành

1. Tăng `version` trong `mobile/app.config.ts` (ví dụ `0.2.0`) và merge vào `main`. Số build tự tăng trên EAS.
2. Gắn tag và push:
   ```bash
   git tag mobile-v0.2.0 && git push origin mobile-v0.2.0
   ```
   Tag phải khớp với `version`, nếu không workflow dừng và báo lỗi.
3. Thử bản mới trên TestFlight và Google Play internal, rồi đưa lên production trong App Store Connect và Play Console.

### Cập nhật OTA và buộc cập nhật

- Bản OTA chỉ tới được các bản build **cùng `version`** (runtimeVersion theo `appVersion`). Thay đổi nào đụng tới code native thì phải tăng `version` và build lại; ví dụ thêm hoặc nâng thư viện native, hay sửa `app.config.ts`.
- Trong Settings, dòng *Version* cho biết máy đang chạy bản OTA nào (`· update xxxxxxxx`).
- Muốn buộc người dùng cài bản mới, đặt `MIN_APP_VERSION` trên server (xem [Cấu hình](#cấu-hình)). App cũ hơn mức này sẽ hiện màn *Time to update Sao*.

## Giấy phép

Repo hiện chưa có file giấy phép. Mọi quyền thuộc về tác giả cho đến khi một giấy phép được thêm vào.
