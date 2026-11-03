# Chánh Điện Online

Chánh điện online 2.5D. Người dùng nhập pháp danh, chọn y phục, bước vào chánh điện, ngồi xuống bồ đoàn, nghe nhạc thiền, tụng kinh, dâng lễ và phóng sanh tượng trưng, rút quẻ đầu ngày, xem "số chiều nay" (số ngẫu nhiên cho vui) và **trò chuyện thời gian thực** với những người đang cùng an tọa. Giao diện tối ưu cho điện thoại. Kèm bộ công cụ phát TikTok LIVE.

Không gắn thương hiệu: tên, logo, chân trang và banner đặt trong `assets/site-config.js`.

| Thư mục / file | Là gì |
|---|---|
| `index.html`, `assets/` | Trang web công khai. Hướng dẫn sử dụng cho người dùng nằm ngay trong trang (trang đăng nhập → **Xem hướng dẫn sử dụng đầy đủ**) |
| `admin.html` | Trang quản trị: kiểm duyệt trò chuyện, thông báo, chế độ chậm, khóa / chặn |
| `server/` | Máy chủ Node.js: phục vụ trang web + WebSocket trò chuyện |
| `live/` | Bộ công cụ phát LIVE chạy trên máy phát: server, overlay 9:16, bảng điều khiển |
| `deploy/` | Cấu hình phát hành: systemd, Nginx, IIS, Caddy, script cài dịch vụ Windows |
| `docs/` | Tài liệu cho quản trị viên |

## Chạy thử trên máy

Cần Node.js 20 trở lên.

```bash
cd server
npm install
ADMIN_TOKEN=mot-ma-dai-it-nhat-16-ky-tu npm start     # PowerShell: $env:ADMIN_TOKEN="..."; npm start
```

Mở http://localhost:8080 (trang người dùng) và http://localhost:8080/admin.html (quản trị). Mở hai trình duyệt để thử trò chuyện qua lại.

Mở thẳng `index.html` hoặc đăng lên hosting tĩnh thì trang chạy ở **chế độ ngoại tuyến**: mọi thứ vẫn hoạt động, chỉ có tin nhắn không gửi được cho người khác.

## Tài liệu

- [docs/HUONG-DAN-ADMIN.md](docs/HUONG-DAN-ADMIN.md): kiến trúc, cấu hình, nhận diện, trang quản trị, từ cấm, nhật ký, bộ LIVE, kiểm tra bảo mật, sự cố.
- [docs/PHAT-HANH-UBUNTU.md](docs/PHAT-HANH-UBUNTU.md): phát hành lên Ubuntu (systemd + Nginx + Let's Encrypt).
- [docs/PHAT-HANH-WINDOWS.md](docs/PHAT-HANH-WINDOWS.md): phát hành lên Windows Server (NSSM + IIS/ARR hoặc Caddy).

## Bảo mật (tóm tắt)

- Máy chủ web chỉ lắng nghe `127.0.0.1` theo mặc định, đứng sau reverse proxy có HTTPS. Chỉ phục vụ `index.html`, `admin.html`, `/assets/*`. Mã nguồn, `.env`, `live/`, `docs/` đều trả 404.
- Trò chuyện: kiểm tra Origin, giới hạn kích thước gói tin, giới hạn tốc độ, giới hạn kết nối theo IP, lọc từ cấm, loại ký tự điều khiển. Mọi chữ hiển thị bằng `textContent` hoặc canvas, không chèn HTML.
- Quản trị: mã `ADMIN_TOKEN` ≥ 16 ký tự, so sánh an toàn theo thời gian, khóa 15 phút sau 5 lần nhập sai. Mọi thao tác được ghi nhật ký nếu bật `CHAT_LOG`.
- Bộ LIVE: chỉ mở trên `127.0.0.1`, không dùng tài khoản hay cookie TikTok (chi tiết trong tài liệu admin).

## Miễn trừ trách nhiệm

Phần mềm cung cấp "nguyên trạng" (AS IS), không kèm bảo đảm. Đơn vị vận hành tự chịu trách nhiệm về nội dung phát hành, việc kiểm duyệt trò chuyện, dữ liệu cá nhân trong nhật ký, việc tuân thủ điều khoản của TikTok và các nền tảng khác, và pháp luật nơi hoạt động. Khi dùng nội dung liên quan đến Phật giáo, xin giữ sự tôn kính và không dùng vào mục đích lừa đảo hay trục lợi.

`tiktok-live-connector` là thư viện cộng đồng, không phải API chính thức của TikTok. Hình trong `assets/` được tạo bằng Google Flow, nhạc nền bằng Gemini: kiểm tra điều khoản trước khi dùng thương mại, hoặc thay bằng tài nguyên của bạn.

## Giấy phép và ghi công

Dựa trên dự án mã nguồn mở **Chánh Điện Online** (giấy phép MIT). Giữ nguyên file `LICENSE` khi phân phối lại.
