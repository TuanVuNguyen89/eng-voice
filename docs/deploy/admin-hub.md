# Trang quản trị (Admin Hub)

Admin Hub (repo riêng) có workspace **Sao**: tổng quan (người dùng, người hoạt động, tỷ lệ quay lại, lượt AI), danh sách người học, đổi gói, đăng xuất người học khỏi mọi thiết bị, xử lý góp ý, nhật ký thao tác và cấu hình đang chạy. Hub gọi `/api/admin/*` của server này bằng một token riêng.

1. Tạo token và thêm vào `/opt/eng-voice/.env`:
   ```bash
   echo "ADMIN_API_TOKEN=$(openssl rand -hex 32)" >> /opt/eng-voice/.env
   cd /opt/eng-voice && docker compose -f docker-compose.prod.yml up -d backend
   ```
2. Đặt cho Admin Hub 2 secret: `ENGVOICE_API_URL` (`https://eng.ntuanvu89.id.vn`) và `ENGVOICE_ADMIN_TOKEN` (đúng token ở bước 1). Xem README của Admin Hub.

Lưu ý:

- Không có `ADMIN_API_TOKEN` (hoặc ngắn hơn 32 ký tự) thì `/api/admin/*` trả 404, coi như không tồn tại.
- Sai token 10 lần trong 15 phút thì IP đó bị chặn 15 phút.
- Admin API chỉ trả số liệu, gói, thiết bị và góp ý người học tự gửi. Không trả câu người học nói, ghi âm hay sổ tay.
- Mọi thay đổi (đổi gói, đăng xuất, xử lý góp ý) được ghi vào bảng `admin_actions`, kèm lý do.
- Lộ token: tạo token mới, sửa `.env`, chạy lại backend, rồi cập nhật secret bên Hub.
