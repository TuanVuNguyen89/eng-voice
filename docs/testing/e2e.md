# Kiểm thử end-to-end (web)

> Thư mục `e2e/` **chỉ nằm trên máy người phát triển**: nó đã được git ignore và không có trên GitHub hay CI. Ai cần thì xin bản sao từ người đang giữ, đặt vào `e2e/` ở gốc repo.

Bộ test dùng trình duyệt Chromium thật để bấm qua bản web chạy trên Docker local, gồm cả micro giả. AI được thay bằng một server giả (`fake-ai/server.py`) trả lời cố định, nên không cần OpenAI key, không tốn tiền và kết quả luôn giống nhau.

| File               | Kiểm tra                                                                                                                                                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `01-auth`          | Đăng ký, đăng nhập, sai mật khẩu, ghi nhớ đăng nhập, đăng xuất, EN/VI                                                                                                                                                                                              |
| `02-talk`          | Trò chuyện gõ chữ và nói bằng micro, sửa lỗi, lưu sổ tay, đổi chủ đề, nhập vai, nhận xét, lỗi nhận giọng nói                                                                                                                                                       |
| `03-talk-more`     | Chế độ rảnh tay, giải thích bằng tiếng Việt, nhận xét dự phòng khi AI lỗi, cuộc trò chuyện mới                                                                                                                                                                     |
| `04-practice`      | Đọc câu (đúng hết hoặc thiếu từ), câu đã thuộc, độ khó, sửa câu, lỗi của tôi, cặp âm                                                                                                                                                                               |
| `05-notebook`      | Thêm, giải thích, trùng, lọc, tìm, xoá, ôn tập bằng giọng nói                                                                                                                                                                                                      |
| `06-progress`      | Thống kê, biểu đồ, danh sách và chi tiết hội thoại, xoá, bài test trình độ                                                                                                                                                                                         |
| `07-settings`      | Ngôn ngữ, giao diện, giọng đọc, lưu cài đặt, chính sách riêng tư, xoá tài khoản, màn hình điện thoại 390px                                                                                                                                                         |
| `08-voice-picker`  | Ô chọn giọng đọc: ngày, đêm, tiếng Việt, điện thoại                                                                                                                                                                                                                |
| `09-offline`       | Server sập lúc mở app vẫn giữ đăng nhập; mật khẩu đã lưu bị sai thì về màn đăng nhập                                                                                                                                                                               |
| `14-account`       | Cài đặt: số thiết bị đang đăng nhập và nút đăng xuất các thiết bị khác; đổi mật khẩu (sai mật khẩu hiện tại, hai mật khẩu mới không khớp, quá ngắn, có tiếng Việt), đổi xong thì thiết bị khác bị đăng xuất còn thiết bị này giữ nguyên                            |
| `13-sessions`      | Đăng nhập bằng session token (DB chỉ lưu hash), login cũ dạng Basic tự đổi sang token, đăng xuất làm token hết hiệu lực, phiên hết hạn quay về trang đăng nhập, khoá tạm sau 10 lần sai mật khẩu (có thông báo tiếng Việt), xoá tài khoản xoá luôn phiên           |
| `12-feedback`      | Cài đặt → Góp ý: gửi được, lưu kèm loại và nguồn (web/trình duyệt), có tiếng Việt; API từ chối góp ý rỗng, sai loại, quá dài, quá 10 lần/giờ                                                                                                                       |
| `11-error-reports` | Báo cáo lỗi tới Sentry (giả): có gửi, không lộ tên đăng nhập, câu đã nói hay mật khẩu. Bỏ qua nếu stack không có DSN                                                                                                                                               |
| `15-admin`         | Admin API cho Admin Hub: chỉ đúng token mới vào được, số liệu đếm đúng, tìm người học, cấp Premium rồi về Miễn phí, đăng xuất người học khỏi mọi thiết bị, xử lý góp ý, nhật ký kèm lý do; không lộ câu người học nói. Bỏ qua nếu stack không có `ADMIN_API_TOKEN` |
| `10-limits`        | Hết lượt AI trong ngày: thông báo EN/VI, lượt bị từ chối không được lưu; giới hạn mỗi phút                                                                                                                                                                         |

## Chạy

Cần: Docker, Node 20+, Python 3.

```bash
cd e2e
npm install
npm run setup            # tải Chromium cho Playwright (một lần)
npm run fake-ai          # terminal riêng: AI giả ở cổng 18999
```

Ở thư mục gốc repo, chạy stack với AI trỏ về server giả:

```bash
OPENAI_API_KEY=fake OPENAI_BASE_URL=http://host.docker.internal:18999/v1 REGISTER_PER_HOUR=0 \
  docker compose -p eng-voice up -d
```

Rồi chạy test:

```bash
cd e2e
npm test                 # tất cả
node run.mjs talk        # chỉ những file có "talk" trong tên
node 04-practice.mjs     # một file
```

Mỗi dòng in ra là `PASS` hoặc `FAIL`. Ảnh chụp màn hình nằm trong `e2e/shots/` (không commit).

Lưu ý:

- Mỗi lần chạy tạo vài tài khoản `e2e…` trong database local.
- `09-offline` tạm dừng container `backend` rồi bật lại.
- `11-error-reports` chỉ chạy khi stack được bật thêm `SENTRY_DSN=http://pub@host.docker.internal:18999/1 SENTRY_DSN_WEB=http://pub@localhost:18999/2`: AI giả nhận luôn báo cáo lỗi.
- `15-admin` chỉ chạy khi stack được bật thêm `ADMIN_API_TOKEN=` một chuỗi bất kỳ dài ít nhất 32 ký tự.
- `REGISTER_PER_HOUR=0` tắt giới hạn đăng ký theo IP, vì bộ test tạo khoảng 30 tài khoản mỗi lần chạy từ cùng một máy.
- Muốn dùng lại AI thật thì chạy lại `docker compose -p eng-voice up -d` với key thật.

## Biến môi trường

| Biến                  | Mặc định                 |                                    |
| --------------------- | ------------------------ | ---------------------------------- |
| `E2E_APP`             | `http://localhost:8080`  | Địa chỉ bản web                    |
| `E2E_FAKE_AI`         | `http://localhost:18999` | Địa chỉ AI giả                     |
| `E2E_FAKE_AI_PORT`    | `18999`                  | Cổng của `fake-ai/server.py`       |
| `E2E_COMPOSE_PROJECT` | `eng-voice`              | Tên project `docker compose -p`    |
| `E2E_CHROME`          | Chromium của Playwright  | Đường dẫn một Chrome/Chromium khác |

## Viết thêm test

`lib.mjs` có sẵn các hàm:

- `register()`: tạo tài khoản mới.
- `open({ user, prefs, mobile, dark })`: mở trình duyệt đã đăng nhập.
- `fake({...})`: điều khiển AI giả, ví dụ `fake({ stt_text: 'I go to school', fail_review: true })`.
- `check(name, ok, detail)` và `summary()`.
- `seen(locator)`: chờ phần tử hiện ra. Dùng hàm này thay cho `isVisible()`, vì `isVisible()` không chờ.

`explore.mjs` in cây phần tử của một màn hình để tìm selector, ví dụ:

```bash
node explore.mjs '[["click","Notebook"],["wait",1000],["tree",60]]'
```
