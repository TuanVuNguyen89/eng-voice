# Tính năng hiện có

Tình trạng tới ngày 14/12/2026. **Sao** là app luyện nói tiếng Anh cho học sinh, sinh viên Việt Nam: bạn nói chuyện với Sao (một robot-sao đội nón lá), Sao trả lời bằng giọng nói, sửa lỗi ngữ pháp và gợi ý phát âm.

| Nền tảng | Trạng thái |
|---|---|
| Web (React) | Đang chạy ở https://eng.ntuanvu89.id.vn |
| App iOS/Android (Expo) | Đủ tính năng như web, chưa lên store (bản 0.2.0 cần build native) |
| Admin Hub | Workspace **Sao** đã có trên Hub; còn chờ đặt `ADMIN_API_TOKEN` trên VPS |

Ký hiệu cột *Cần AI*: ✅ chỉ chạy khi server có `OPENAI_API_KEY`; ◐ không có AI vẫn chạy, nhưng ít hơn (xem [Chế độ offline](#chế-độ-offline)); để trống là không cần AI.

## 1. Trò chuyện (tab Talk)

| Tính năng | Mô tả | Cần AI |
|---|---|---|
| Nói hoặc gõ | Mỗi lượt có thể nói qua micro hoặc gõ chữ. Sao trả lời bằng chữ và đọc to | ◐ |
| 29 chủ đề | Từ đời thường tới học tập, công việc; mỗi chủ đề có 4 câu mở đầu ngẫu nhiên. Chọn ở màn *Topics* | |
| Nhập vai (Role-play) | 8 tình huống: quán cà phê, khách sạn, khám bệnh, hỏi đường, đổi trả hàng, phỏng vấn xin việc, sân bay, đặt bàn qua điện thoại. Sao đóng một vai; bạn có 3 mục tiêu, mỗi mục tự đánh dấu khi hoàn thành | ◐ |
| Nhận xét từng câu | Điểm câu nói, lỗi ngữ pháp (câu bạn nói → câu đúng → vì sao), mẹo phát âm từng từ; lỗi được tô ngay trong câu | ✅ |
| Rảnh tay | Sao nói xong thì tự nghe tiếp, không cần bấm mic | |
| Tự biết lúc nói xong | Im lặng 2 giây thì gửi câu; câu bỏ lửng thì chờ 4 giây | |
| Tổng kết (Review) | Số câu, số từ, điểm trung bình, điểm làm tốt, lỗi cần sửa, âm cần luyện, cụm từ nên dùng lần sau và bước luyện tiếp theo. Lưu lại cho tới khi có lượt nói mới | ◐ |
| Lưu vào sổ tay | Nút **＋ Save** cạnh lỗi đã sửa, từ cần luyện phát âm hay cụm từ | |
| Ghi âm | Mỗi lượt nói được lưu (MinIO) để nghe lại ở Progress | |
| Nói ở mức của bạn | Sau bài kiểm tra trình độ, Sao chọn từ và câu ở mức bạn theo kịp | ✅ |

## 2. Luyện nói (tab Practice)

| Tính năng | Mô tả | Cần AI |
|---|---|---|
| Câu mẫu (*Sentences*) | Đọc câu theo chủ đề và độ khó; app so từng từ với những gì micro nghe được và tô từ sai | |
| Mastered | Câu đọc đúng 100% được đánh dấu và đồng bộ theo tài khoản, nên web và app đều thấy | |
| Lỗi của tôi (*My mistakes*) | Nói lại các câu bạn từng nói sai và các từ cần luyện phát âm, lấy từ các cuộc trò chuyện trước | ✅ (cần nhận xét đã có) |
| Cặp âm (*Sound pairs*) | Luyện các cặp âm người Việt hay nhầm | |
| Độ khó theo trình độ | Có kết quả kiểm tra trình độ thì Practice tự chọn độ khó tương ứng | |

## 3. Sổ tay (tab Notebook)

| Tính năng | Mô tả | Cần AI |
|---|---|---|
| Lưu mục | Ba loại: cụm từ, lỗi đã sửa, từ. Lưu từ Talk, bản tổng kết, My mistakes, hoặc tự thêm. Lưu trùng thì giữ mục cũ; tối đa 1000 mục | |
| Giải thích tiếng Việt | AI viết giải thích cho từng mục; lúc lưu mà AI lỗi thì bấm viết lại sau | ✅ |
| Lọc, tìm, xoá | Theo loại và theo chữ | |
| Ôn tập ngắt quãng | Thẻ đến hạn hiện ra; bạn nói câu trả lời, Sao chấm và gợi ý mức nhớ (Again / Hard / Good / Easy), rồi hẹn lần sau (10 phút, 1 ngày, 3 ngày, 8 ngày…). Hạn tính theo nửa đêm giờ địa phương. Tab hiện số thẻ cần ôn | |

## 4. Tiến độ (tab Progress)

| Tính năng | Mô tả | Cần AI |
|---|---|---|
| Streak và số câu | Chuỗi ngày luyện liên tục, tổng số câu đã nói | |
| Biểu đồ 14 ngày | Số câu mỗi ngày, điểm trung bình 7 ngày | |
| Trình độ hiện tại | Kết quả kiểm tra gần nhất và các lần trước | |
| Hội thoại cũ | Nhóm theo ngày, tìm kiếm, lọc theo chủ đề; mở lại để đọc, nghe ghi âm và xem tổng kết; xoá được | |

## 5. Kiểm tra trình độ

Bài nói khoảng 3 phút, mở từ Progress hoặc Practice: đọc to 4 câu từ A1 đến B2, rồi trả lời 3 câu hỏi mở. Kết quả gồm trình độ CEFR (A1–C1), điểm phát âm, ngữ pháp, từ vựng, độ trôi chảy, điểm mạnh và việc nên luyện. Không có AI thì cho mức ước lượng từ phần đọc và độ dài câu trả lời; mức ước lượng không ghi đè mức đã được AI chấm. (◐)

## 6. Tài khoản và cài đặt

| Tính năng | Mô tả |
|---|---|
| Đăng ký, đăng nhập | Tên đăng nhập và mật khẩu. Đăng nhập bằng session token, hết hạn sau 60 ngày không dùng. Nhập sai 10 lần trong 15 phút thì tài khoản đó, từ máy đó, phải đợi 15 phút (người khác không khoá được tài khoản của bạn) |
| Thiết bị đang đăng nhập | Xem số thiết bị, đăng xuất các thiết bị khác |
| Đổi mật khẩu | Đổi xong thì các thiết bị khác bị đăng xuất |
| Gói và lượt dùng | Xem gói (Miễn phí / Premium) và số lượt AI đã dùng hôm nay |
| Góp ý | Gửi báo lỗi, ý tưởng hay ý kiến khác cho nhóm phát triển |
| Xoá tài khoản | Xoá tài khoản, mọi cuộc trò chuyện và file ghi âm (store yêu cầu) |
| Ngôn ngữ giao diện | Tiếng Anh hoặc tiếng Việt, đổi ngay |
| Ngôn ngữ giải thích | Lỗi, mẹo phát âm và tổng kết bằng tiếng Anh hoặc tiếng Việt; cuộc trò chuyện luôn bằng tiếng Anh |
| Giọng đọc của Sao | Chọn giọng, nghe thử, đổi tốc độ |
| Nhận giọng nói | *Tự động*, *Trình duyệt* (chữ hiện khi đang nói) hoặc *Sao server* (chạy ở mọi trình duyệt, kể cả Firefox) |
| Giao diện | Tự động, Ngày, Đêm |
| Chính sách bảo mật | Trang `/privacy` |

## 7. Riêng app mobile

| Tính năng | Mô tả |
|---|---|
| Nhận giọng nói của máy | Dùng bộ nhận dạng có sẵn của iOS/Android |
| Nhắc luyện tập hằng ngày | Thông báo cục bộ vào giờ đã chọn (mặc định 20:00). Hôm đã luyện thì không nhắc; nhắc giữ streak khi còn giữ được; bấm vào mở tab Talk |
| Rung nhẹ | Khi mở mic, gửi câu, đọc đúng 100% |
| Cập nhật OTA | Bản sửa phần JS tới máy mà không cần store duyệt |
| Buộc cập nhật | Server đặt `MIN_APP_VERSION`, app cũ hơn hiện màn *Time to update Sao* |
| Developer (chỉ bản dev) | *Voice check* (thử giọng đọc, nghe, mức âm lượng mic) và thử nhắc nhở |

## 8. Vận hành và quản trị

| Tính năng | Mô tả |
|---|---|
| Gói Miễn phí / Premium | Miễn phí 60 lượt AI mỗi ngày, Premium 300 (đổi được bằng biến môi trường), tính theo giờ Việt Nam; thêm giới hạn mỗi phút chống spam. Hết lượt thì báo bằng EN/VI và không lưu lượt bị từ chối |
| Đổi gói bằng tay | `vps-agent.sh plan` trên server, hoặc trên Admin Hub. Chưa có thanh toán |
| Admin Hub (workspace Sao) | Tổng quan (người dùng, người hoạt động, tỷ lệ quay lại, lượt AI), danh sách và chi tiết người học, đổi gói, đăng xuất người học khỏi mọi thiết bị, xử lý góp ý, nhật ký thao tác có lý do, cấu hình đang chạy. Không xem được câu người học nói, ghi âm hay sổ tay |
| Báo cáo lỗi | Sentry cho backend và web, không gửi tên đăng nhập, mật khẩu, IP hay câu người học nói |
| Giới hạn đăng ký | Tối đa `REGISTER_PER_HOUR` tài khoản mới mỗi giờ từ một IP |
| Tự deploy | Merge vào `main` → CI build image → VPS tự cập nhật trong khoảng 1 phút, có health check |
| Backup | Database và ghi âm mỗi đêm, giữ 7 ngày; backup database trước mỗi lần deploy; `restore` có hỏi lại |

## Chế độ offline

Khi server không có `OPENAI_API_KEY`, app vẫn chạy:

- Sao hỏi theo kịch bản có sẵn và không chấm lỗi.
- Không có nhận giọng nói trên server (nhận giọng của trình duyệt và của máy vẫn dùng được).
- Tổng kết chỉ có các con số và một lời khuyên chung.
- Sổ tay dùng được nhưng không có giải thích tiếng Việt.
- Role-play đi theo lời thoại có sẵn; mục tiêu chỉ để tham khảo.
- Kiểm tra trình độ cho mức ước lượng.

Server tạm sập lúc mở app thì người học vẫn giữ đăng nhập.

## Chưa có

Khôi phục mật khẩu (quên mật khẩu), thanh toán, phát hành app lên App Store và Google Play, backup ra ngoài VPS (`BACKUP_REMOTE` chưa đặt).
