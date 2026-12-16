# Tài khoản, gói và góp ý

Các thao tác trên server production (`/opt/eng-voice`).

## Đăng nhập và phiên

- Đăng nhập xong, app nhận một **session token** và gửi nó kèm mọi request. App không lưu mật khẩu. DB chỉ lưu SHA-256 của token, trong bảng `auth_sessions`.
- Token hết hạn sau **60 ngày không dùng**. Đăng xuất là token hết hiệu lực ngay.
- Trong Cài đặt → Tài khoản, người học tự **đổi mật khẩu** (đổi xong thì mọi thiết bị khác bị đăng xuất) và xem có bao nhiêu thiết bị đang đăng nhập, có nút **đăng xuất các thiết bị khác**.
- Nhập sai mật khẩu 10 lần trong 15 phút thì tài khoản đó **từ IP đó** phải đợi 15 phút. Người lạ gõ sai mật khẩu tên của bạn từ máy họ không khoá được bạn.
- Thêm hai giới hạn rộng hơn, cũng trong 15 phút: một tên đăng nhập sai tổng cộng 50 lần từ mọi IP (chống đoán từ nhiều máy), và một IP sai 50 lần với mọi tên (cả lớp dùng chung WiFi trường là chung một IP).
- **Giai đoạn chuyển tiếp:** login lưu từ bản cũ (mật khẩu dạng Basic) được tự đổi sang token ở lần mở app tiếp theo. Server **tự ngừng** nhận login cũ từ ngày `BASIC_AUTH_UNTIL` (mặc định **2027-01-10**, giờ Việt Nam), không cần làm gì. Ai chưa chuyển thì chỉ phải đăng nhập lại.
  - Xem còn bao nhiêu tài khoản dùng login cũ (mỗi tài khoản ghi log một lần mỗi lần backend khởi động):
    ```bash
    docker compose -f docker-compose.prod.yml logs --since 72h backend | grep -c "old Basic login"
    ```
  - Muốn ngừng sớm: `ALLOW_BASIC_AUTH=false`. Muốn lùi ngày: `BASIC_AUTH_UNTIL=2027-02-01`. Thêm vào `/opt/eng-voice/.env`, rồi chạy `docker compose -f docker-compose.prod.yml up -d backend`.
- Xem có bao nhiêu phiên đang hoạt động:
  ```bash
  docker compose -f docker-compose.prod.yml exec postgres psql -U speak -d speak -c \
    "select u.username, s.device, s.last_used_at from auth_sessions s join users u on u.id = s.user_id order by s.last_used_at desc limit 30"
  ```

## Gói Miễn phí / Premium

Mỗi người học có một gói. Gói **Miễn phí** được `AI_PER_DAY_FREE` lượt AI mỗi ngày (mặc định 60), gói **Premium** được `AI_PER_DAY_PREMIUM` lượt (mặc định 300). Người học thấy gói và số lượt đã dùng trong Cài đặt → Tài khoản.

Khi chưa có thanh toán, đổi gói bằng tay trên VPS:

```bash
bash /opt/eng-voice/vps-agent.sh plan <username>                 # xem gói và số lượt hôm nay
bash /opt/eng-voice/vps-agent.sh plan <username> premium 30      # Premium 30 ngày (bỏ số ngày = không hết hạn)
bash /opt/eng-voice/vps-agent.sh plan <username> free            # về gói Miễn phí
```

Cách dễ hơn: đổi gói trên [Admin Hub](admin-hub.md), có ghi lý do vào nhật ký. Hết hạn thì tự về gói Miễn phí, không cần làm gì thêm. Sau này webhook thanh toán chỉ cần cập nhật 2 cột `users.plan` và `users.plan_until`.

## Đọc góp ý của người học

Người học gửi góp ý từ Cài đặt → Góp ý (web và mobile). Đọc và đánh dấu đã xử lý trên [Admin Hub](admin-hub.md), hoặc đọc thẳng bảng `feedback`:

```bash
cd /opt/eng-voice && docker compose -f docker-compose.prod.yml exec postgres \
  psql -U speak -d speak -c "select f.created_at, u.username, f.kind, f.app, f.message
                              from feedback f join users u on u.id = f.user_id
                              order by f.created_at desc limit 50"
```

`kind` là `bug`, `idea` hoặc `other`. `app` cho biết góp ý gửi từ đâu, ví dụ `web Chrome/147` hoặc `ios 0.2.0`. Mỗi người gửi tối đa 10 góp ý mỗi giờ.
