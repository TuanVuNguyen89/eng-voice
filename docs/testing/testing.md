# Kiểm thử

Test tự động (CI chạy cả ba trên mỗi PR):

```bash
cd backend && python -m pytest       # backend: gọi AI, nhận giọng nói, tổng kết, lịch ôn tập (AI giả, không cần database)
cd frontend && npm test              # shared/: chấm điểm, API client, nhận ra lúc ngừng nói, đồng bộ Mastered, sổ từ…
cd mobile && npm test                # lớp speech, lịch nhắc của app mobile
npm run check:i18n                   # (trong frontend/ hoặc mobile/) bản dịch en và vi đủ key
```

Kiểm thử end-to-end bản web (trình duyệt thật, micro giả, AI giả) chạy trên stack Docker local. Thư mục `e2e/` **chỉ nằm trên máy người phát triển** (đã git ignore, CI không chạy). Cách chạy xem [e2e.md](e2e.md):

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
