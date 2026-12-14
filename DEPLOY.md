# Triển khai lên VPS qua Docker Hub

Domain: **https://eng.ntuanvu89.id.vn**

## Luồng

```
git push main
  └─ GitHub Actions (.github/workflows/deploy.yml)
       └─ build backend + frontend → docker.io/<user>/eng-voice-{backend,frontend}:<sha>, :latest

VPS, cron mỗi phút (/opt/eng-voice/vps-agent.sh poll)
  ├─ hỏi GitHub API: commit mới nhất trên main là gì?
  ├─ so với commit đã deploy; nếu khác và image của commit đó đã có trên Docker Hub
  └─ tải docker-compose.prod.yml đúng commit đó, compose pull, up -d, health check

Trình duyệt → Cloudflare (proxy, SSL Full strict)
           → nginx biên 113.190.235.211:443 (origin.pem)
           → VPS 192.168.2.61:80 (nginx theo server_name)
           → 127.0.0.1:9120 (frontend) → backend / postgres / minio
```

GitHub không truy cập VPS. Cron chạy mỗi phút, nhưng gọi GitHub bằng ETag nên commit không đổi thì không tốn giới hạn API. VPS không cần git, chỉ cần curl để đọc GitHub và kéo image Docker Hub (image nên để Public).

## Phần A. Docker Hub

1. Đăng nhập https://hub.docker.com. Ghi nhớ **username**.
2. Vào **Account settings → Personal access tokens → Generate new token**.
   - Description: `github-actions-eng-voice`
   - Access permissions: **Read & Write**
   - Copy token ngay (chỉ hiện một lần).
3. (Tuỳ chọn) Tạo sẵn hai repository `eng-voice-backend` và `eng-voice-frontend`, để Public. Nếu không tạo sẵn, lần push đầu Docker Hub tự tạo, nhưng mặc định là Private.
   - Để Public thì VPS kéo image không cần đăng nhập.

## Phần B. GitHub: thêm secrets và variables

Repo `TuanVuNguyen89/eng-voice` → **Settings → Secrets and variables → Actions**.

**Tab "Variables" → New repository variable**

| Name | Value |
|---|---|
| `DOCKERHUB_USERNAME` | username Docker Hub của bạn |

**Tab "Secrets" → New repository secret**

| Name | Value |
|---|---|
| `DOCKERHUB_TOKEN` | token ở Phần A bước 2 |

Không cần đưa `OPENAI_API_KEY` hay mật khẩu database vào GitHub. CI chỉ build image; các giá trị đó nằm trong `.env` trên VPS.

Nếu sau này bạn muốn đặt env theo environment (ví dụ `production`), vào **Settings → Environments → New environment**. Các giá trị đặt ở đó chỉ dùng được cho job có khai báo `environment: production`, nên job build hiện tại không đọc được chúng.

## Phần C. VPS: cài đặt một lần (không cần git clone)

**VPS đã cài trước đó (cron 5 phút):** đổi sang mỗi phút bằng một trong hai cách:
- Chạy `crontab -e`, sửa `*/5 * * * *` thành `* * * * *` cho dòng `vps-agent.sh poll`.
- Hoặc tải lại `vps-agent.sh` mới rồi chạy `bash vps-agent.sh install`. Lệnh này thay dòng cron cũ và không hỏi lại `.env`.

Yêu cầu: VPS đã có Docker và `docker compose`, user hiện tại nằm trong nhóm `docker`, có `openssl` và `curl`.

**Repo đang private**, nên VPS cần một token để tải file. Có hai cách, chọn một:
- **Cách 1 (đơn giản nhất):** đổi repo `eng-voice` sang **Public** (Settings → General → Danger Zone → Change visibility). Code không có secret nào, `.env` đã được gitignore. Khi đó không cần token.
- **Cách 2:** giữ private. Tạo fine-grained PAT tại GitHub → Settings → Developer settings → Fine-grained tokens:
  - Repository access: chỉ chọn `eng-voice`
  - Permissions: **Contents: Read-only**
  - Dán token này vào lúc cài (hoặc sau này sửa `GH_TOKEN` trong `/opt/eng-voice/.env`).

Lệnh cài đặt, chạy trên VPS:

```bash
mkdir -p ~/eng-voice-setup && cd ~/eng-voice-setup
# Cách 1 (public):
curl -fsSL https://raw.githubusercontent.com/TuanVuNguyen89/eng-voice/main/deploy/vps-agent.sh -o vps-agent.sh
# Cách 2 (private): thêm header token
# curl -fsSL -H "Authorization: token <GH_TOKEN>" https://raw.githubusercontent.com/TuanVuNguyen89/eng-voice/main/deploy/vps-agent.sh -o vps-agent.sh

bash vps-agent.sh install
```

Script sẽ hỏi lần lượt: Docker Hub username, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`, `APP_PORT`, và `GH_TOKEN` (để trống nếu repo public). Nó tự tạo mật khẩu Postgres và MinIO ngẫu nhiên, tạo `/opt/eng-voice/.env`, bật cron mỗi phút, rồi chạy deploy đầu tiên.

Kiểm tra:
```bash
tail -f /opt/eng-voice/deploy.log
crontab -l
```

Lần deploy đầu có thể báo "chưa có image" nếu CI chưa build xong. Khi đó cron sẽ tự thử lại sau 1 phút.

## Phần D. Nginx và Cloudflare

**VPS nginx (port 80):** copy `deploy/vps-nginx-eng.conf` vào `/etc/nginx/sites-available/eng.ntuanvu89.id.vn`, rồi:
```bash
sudo ln -s /etc/nginx/sites-available/eng.ntuanvu89.id.vn /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

**nginx biên (113.190.235.211):** thêm site theo `deploy/edge-nginx-eng.conf`, kiểm tra đường dẫn cert, rồi `sudo nginx -t && sudo systemctl reload nginx`.

**Cloudflare:**
1. DNS → Add record: Type `A`, Name `eng`, IPv4 `113.190.235.211`, **Proxied** (cam).
2. SSL/TLS → Overview → **Full (strict)**.

## Phần E. Push code và chạy lần đầu

```bash
cd D:\project\english-bots
git add -A && git status        # KIỂM TRA: không có .env
git commit -m "..."
git push origin main
```

1. Vào tab **Actions** trên GitHub, đợi job `build-images` xanh.
2. Trên VPS, chờ tối đa 1 phút hoặc chạy tay: `bash /opt/eng-voice/vps-agent.sh poll`
3. Xem log: `tail -f ~/eng-voice-deploy.log`
4. Mở https://eng.ntuanvu89.id.vn.

## Backup

`vps-agent.sh` tự backup, không cần cài thêm gì:

- **Mỗi đêm lúc 03:15:** backup database (`db-*.dump`) và file ghi âm trên MinIO (`audio-*.tar.gz`) vào `/opt/eng-voice/backups/`, giữ 7 ngày. Log ghi ở `/opt/eng-voice/backup.log`.
- **Trước mỗi lần deploy:** backup database, để bản lỗi rollback được cùng dữ liệu của nó.
- Dòng cron backup tự được thêm ở lần deploy đầu tiên có script mới. Kiểm tra bằng `crontab -l`.

Chạy tay và khôi phục:

```bash
bash /opt/eng-voice/vps-agent.sh backup                 # database + ghi âm
bash /opt/eng-voice/vps-agent.sh backup db              # chỉ database
ls -lh /opt/eng-voice/backups/
bash /opt/eng-voice/vps-agent.sh restore /opt/eng-voice/backups/db-20261212-031500.dump
bash /opt/eng-voice/vps-agent.sh restore /opt/eng-voice/backups/audio-20261212-031500.tar.gz
```

`restore` hỏi lại trước khi ghi đè, và backup database hiện tại trước đã, phòng khi chọn nhầm file.

**Chép ra khỏi VPS (nên làm):** backup nằm cùng ổ đĩa với dữ liệu, nên VPS hỏng thì mất cả hai. Cài [rclone](https://rclone.org), cấu hình một remote (Google Drive, S3, Backblaze B2…) bằng `rclone config`, rồi thêm vào `/opt/eng-voice/.env`:

```bash
BACKUP_REMOTE=gdrive:eng-voice-backups   # tên remote:thư mục trong rclone
BACKUP_KEEP_DAYS=7                       # số ngày giữ backup trên VPS (tuỳ chọn)
```

Mỗi đêm script sẽ chép các file mới lên đó.

## Đăng nhập và phiên

- Đăng nhập xong, app nhận một **session token** và gửi nó kèm mọi request. App không lưu mật khẩu. DB chỉ lưu SHA-256 của token, trong bảng `auth_sessions`.
- Token hết hạn sau **60 ngày không dùng**. Đăng xuất là token hết hiệu lực ngay.
- Trong Cài đặt → Tài khoản, người học tự **đổi mật khẩu** (đổi xong thì mọi thiết bị khác bị đăng xuất) và xem có bao nhiêu thiết bị đang đăng nhập, có nút **đăng xuất các thiết bị khác**.
- Nhập sai mật khẩu 10 lần trong 15 phút thì tài khoản đó, hoặc IP đó, phải đợi 15 phút.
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
bash vps-agent.sh plan <username>                 # xem gói và số lượt hôm nay
bash vps-agent.sh plan <username> premium 30      # Premium 30 ngày (bỏ số ngày = không hết hạn)
bash vps-agent.sh plan <username> free            # về gói Miễn phí
```

Cách dễ hơn: đổi gói trên [Admin Hub](#trang-quản-trị-admin-hub), có ghi lý do vào nhật ký. Hết hạn thì tự về gói Miễn phí, không cần làm gì thêm. Sau này webhook thanh toán chỉ cần cập nhật 2 cột `users.plan` và `users.plan_until`.

## Đọc góp ý của người học

Người học gửi góp ý từ Cài đặt → Góp ý (web và mobile). Đọc và đánh dấu đã xử lý trên [Admin Hub](#trang-quản-trị-admin-hub), hoặc đọc thẳng bảng `feedback`:

```bash
cd /opt/eng-voice && docker compose -f docker-compose.prod.yml exec postgres \
  psql -U speak -d speak -c "select f.created_at, u.username, f.kind, f.app, f.message
                              from feedback f join users u on u.id = f.user_id
                              order by f.created_at desc limit 50"
```

`kind` là `bug`, `idea` hoặc `other`. `app` cho biết góp ý gửi từ đâu, ví dụ `web Chrome/147` hoặc `ios 0.2.0`. Mỗi người gửi tối đa 10 góp ý mỗi giờ.

## Trang quản trị (Admin Hub)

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

## Báo cáo lỗi (Sentry)

1. Tạo tài khoản miễn phí ở [sentry.io](https://sentry.io), tạo 2 project: một **Python (FastAPI)** cho backend, một **Browser JavaScript** cho bản web.
2. Thêm DSN của hai project vào `/opt/eng-voice/.env`:
   ```bash
   SENTRY_DSN=https://...@....ingest.sentry.io/...       # backend
   SENTRY_DSN_WEB=https://...@....ingest.sentry.io/...   # web
   ```
3. Áp dụng: `cd /opt/eng-voice && docker compose -f docker-compose.prod.yml up -d backend`. Bản web đọc DSN từ `/api/client-config`, nên không cần build lại.

Báo cáo không chứa tên đăng nhập, mật khẩu, IP, nội dung request hay câu người học nói.

## Rollback

```bash
cd /opt/eng-voice
IMAGE_TAG=<sha-cũ> docker compose -f docker-compose.prod.yml up -d   # chạy ngay bản cũ
echo <sha-cũ> > /opt/eng-voice/.deployed-sha                          # để cron không ghi đè lại
```
Muốn quay về bản mới nhất: xoá file `/opt/eng-voice/.deployed-sha`, cron sẽ deploy lại `main` ở lần chạy kế tiếp.

Nếu bản lỗi đã làm hỏng dữ liệu, khôi phục database từ bản backup tự tạo ngay trước lần deploy đó (file `db-*.dump` có giờ gần nhất trước giờ deploy trong `deploy.log`).

## Lưu ý bảo mật

- `.env` và token không bao giờ được commit. `.gitignore` đã chặn `.env`.
- Key OpenAI đã từng xuất hiện trong chat, nên đổi sang key mới.
- Đổi token Docker Hub nếu nó lộ.
- Basic Auth chỉ an toàn qua HTTPS. Đoạn nginx biên → VPS (`192.168.2.61:80`) là HTTP nên chỉ dùng trong mạng nội bộ đáng tin.
- Postgres và MinIO không publish ra ngoài. Chỉ frontend có port `127.0.0.1:9120`.
