# Backup và rollback

## Backup tự động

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

## Rollback

```bash
cd /opt/eng-voice
IMAGE_TAG=<sha-cũ> docker compose -f docker-compose.prod.yml up -d   # chạy ngay bản cũ
echo <sha-cũ> > /opt/eng-voice/.deployed-sha                          # để cron không ghi đè lại
```
Muốn quay về bản mới nhất: xoá file `/opt/eng-voice/.deployed-sha`, cron sẽ deploy lại `main` ở lần chạy kế tiếp.

Nếu bản lỗi đã làm hỏng dữ liệu, khôi phục database từ bản backup tự tạo ngay trước lần deploy đó (file `db-*.dump` có giờ gần nhất trước giờ deploy trong `deploy.log`).
