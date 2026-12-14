# Phát triển app mobile (Expo)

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

Ghi chú cho AI agent khi sửa app (dùng `npx expo install`, Expo Router, EAS) nằm ở `mobile/AGENTS.md`; file đó phải ở trong `mobile/` để công cụ tự đọc.
