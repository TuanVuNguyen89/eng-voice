# Lưu ý bảo mật

- `.env` và token không bao giờ được commit. `.gitignore` đã chặn `.env`.
- Key OpenAI đã từng xuất hiện trong chat, nên đổi sang key mới.
- Đổi token Docker Hub nếu nó lộ.
- Basic Auth chỉ an toàn qua HTTPS. Đoạn nginx biên → VPS (`192.168.2.61:80`) là HTTP nên chỉ dùng trong mạng nội bộ đáng tin.
- Postgres và MinIO không publish ra ngoài. Chỉ frontend có port `127.0.0.1:9120`.
- `ADMIN_API_TOKEN` chỉ nằm trong `/opt/eng-voice/.env` và trong secret của Admin Hub. Lộ thì đổi ngay: xem [Admin Hub](admin-hub.md).
