# Phát hành app mobile

App iOS/Android được build trên **EAS** (máy build của Expo), nên không cần Mac để build bản phát hành. Có hai workflow:

| Workflow | Chạy khi | Làm gì |
|---|---|---|
| `mobile-release.yml` | push tag `mobile-vX.Y.Z`, hoặc bấm *Run workflow* | Build bản `production` cho cả hai nền tảng rồi tự gửi lên TestFlight và Google Play (track *internal*, dạng nháp). Bấm tay thì chọn được profile `preview`: bản cài thử, không qua store |
| `mobile-update.yml` | bấm *Run workflow* | Gửi bản sửa **chỉ ở phần JS** tới app đã cài (OTA), không cần store duyệt. App tải về khi mở và dùng từ lần mở sau |

Workflow chỉ xếp lịch build (`--no-wait`). Theo dõi tiến trình trên expo.dev; Expo gửi email khi build xong.

## Cài đặt một lần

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

## Mỗi lần phát hành

1. Tăng `version` trong `mobile/app.config.ts` (ví dụ `0.2.0`) và merge vào `main`. Số build tự tăng trên EAS.
2. Gắn tag và push:
   ```bash
   git tag mobile-v0.2.0 && git push origin mobile-v0.2.0
   ```
   Tag phải khớp với `version`, nếu không workflow dừng và báo lỗi.
3. Thử bản mới trên TestFlight và Google Play internal, rồi đưa lên production trong App Store Connect và Play Console.

## Cập nhật OTA và buộc cập nhật

- Bản OTA chỉ tới được các bản build **cùng `version`** (runtimeVersion theo `appVersion`). Thay đổi nào đụng tới code native thì phải tăng `version` và build lại; ví dụ thêm hoặc nâng thư viện native, hay sửa `app.config.ts`.
- Trong Settings, dòng *Version* cho biết máy đang chạy bản OTA nào (`· update xxxxxxxx`).
- Muốn buộc người dùng cài bản mới, đặt `MIN_APP_VERSION` trên server (xem [Cấu hình](../getting-started/configuration.md)). App cũ hơn mức này sẽ hiện màn *Time to update Sao*.
