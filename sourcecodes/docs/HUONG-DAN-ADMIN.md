# Hướng dẫn quản trị · Chánh Điện Online

Tài liệu dành cho người cài đặt và vận hành hệ thống. Hướng dẫn cho người dùng cuối nằm ngay trong trang web (nút **Xem hướng dẫn sử dụng đầy đủ** ở trang đăng nhập, hoặc nút **?** trong chánh điện).

Phát hành lên máy chủ: xem [PHAT-HANH-UBUNTU.md](PHAT-HANH-UBUNTU.md), [PHAT-HANH-WINDOWS.md](PHAT-HANH-WINDOWS.md) và [PHAT-HANH-FLYIO.md](PHAT-HANH-FLYIO.md).

---

## 1. Hệ thống gồm những gì

| Thành phần | Thư mục | Chạy ở đâu | Dùng để |
|---|---|---|---|
| Trang web công khai | `index.html`, `assets/` | Máy chủ (qua `server/`) | Người dùng vào an tọa, tụng kinh, dâng lễ, phóng sanh, rút quẻ, số chiều nay, trò chuyện |
| Máy chủ web + trò chuyện | `server/` | Máy chủ Ubuntu / Windows | Phục vụ trang web, trò chuyện thời gian thực, kiểm duyệt |
| Trang quản trị | `admin.html` | Máy chủ (qua `server/`) | Xóa tin, khóa / chặn người vi phạm, thông báo, chế độ chậm |
| Bộ công cụ phát LIVE | `live/` | **Máy tính phát livestream**, không phải máy chủ | Overlay 9:16 cho TikTok LIVE / OBS, chỉ mở trên `127.0.0.1` |
| File cấu hình phát hành | `deploy/` | | systemd, Nginx, IIS, Caddy, script cài dịch vụ Windows |

Sơ đồ khi chạy thật:

```
Người dùng (trình duyệt) ──HTTPS / WSS──▶ Nginx · IIS · Caddy (cổng 443)
                                              │  reverse proxy
                                              ▼
                                    server/server.mjs (127.0.0.1:8080)
                                    ├─ GET /, /index.html, /admin.html, /assets/*
                                    ├─ WebSocket /ws  (trò chuyện, hiện diện, dâng lễ, phóng sanh, quản trị)
                                    └─ GET /healthz   (giám sát)
```

Máy chủ chỉ phục vụ đúng các file trong danh sách trên. Mọi đường dẫn khác (`/server/…`, `/live/…`, `/docs/…`, file ẩn `.env`, `.git`) đều trả 404.

Nếu đăng trang lên hosting tĩnh (Cloudflare Pages, GitHub Pages…) mà không chạy `server/`, trang vẫn hoạt động ở **chế độ ngoại tuyến**: vào an tọa, nhạc, tụng kinh, dâng lễ đều chạy, nhưng tin nhắn chỉ hiện trên máy người gửi.

---

## 2. Cấu hình máy chủ (biến môi trường)

Mẫu đầy đủ: `server/.env.example`.

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | `8080` | Cổng máy chủ lắng nghe |
| `HOST` | `127.0.0.1` | Địa chỉ lắng nghe. Giữ `127.0.0.1` khi có reverse proxy. Chỉ đặt `0.0.0.0` khi cố ý mở thẳng ra mạng |
| `TRUST_PROXY` | (tắt) | Đặt `1` khi chạy sau Nginx / IIS / Caddy để lấy đúng IP người dùng từ `X-Forwarded-For`. **Không** bật khi máy chủ mở thẳng ra Internet, vì người dùng có thể giả IP |
| `CLIENT_IP_HEADER` | (trống) | Khi `TRUST_PROXY=1`: đọc IP từ một header riêng của nền tảng thay cho `X-Forwarded-For`. Fly.io: `fly-client-ip` |
| `ALLOWED_ORIGINS` | (trống) | Danh sách tên miền được mở kết nối trò chuyện, cách nhau bằng dấu phẩy, ví dụ `https://chanhdien.vn,https://www.chanhdien.vn`. Trống thì so với header `Host`. **Bắt buộc đặt khi dùng IIS**, vì IIS đổi header `Host` |
| `ADMIN_TOKEN` | (trống) | Mã đăng nhập trang quản trị, **tối thiểu 16 ký tự**. Trống hoặc ngắn hơn thì trang quản trị bị tắt |
| `MAX_CLIENTS` | `1000` | Tổng số kết nối tối đa |
| `MAX_PER_IP` | `8` | Số kết nối tối đa từ một IP (một người mở nhiều thẻ, hoặc nhiều người chung mạng công ty / wifi) |
| `CHAT_LOG` | (trống) | Đường dẫn file nhật ký. Mỗi dòng là một JSON ghi tin nhắn kèm IP và mọi thao tác quản trị. Trống thì không ghi |

Tạo `ADMIN_TOKEN` ngẫu nhiên:

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"
```

Sau khi đổi biến môi trường phải **khởi động lại dịch vụ**.

### Giới hạn chống spam có sẵn (trong mã)

- Mỗi tin tối đa 200 ký tự, pháp danh tối đa 20 ký tự. Ký tự điều khiển và ký tự đảo chiều chữ bị loại bỏ.
- Mỗi người gửi liên tiếp được 5 tin, sau đó khoảng 2,5 giây một tin. Không được gửi lại đúng tin vừa gửi trong 15 giây.
- Dâng lễ và phóng sanh dùng chung giới hạn: tối đa 3 lần liên tiếp, sau đó khoảng 3 giây một lần.
- Điểm công đức lưu trên trình duyệt của người dùng (`localStorage`, khóa `congduc`) và được báo lên máy chủ khi vào chánh điện, tối đa 999.999 điểm. Vì điểm do máy người dùng tự báo nên có thể bị chỉnh tay: bảng **Tấm lòng thành** chỉ mang tính tượng trưng, đừng dùng để xét thưởng.
- Rút quẻ chạy hoàn toàn trên trình duyệt (20 quẻ trong `index.html`, mỗi ngày một quẻ, lưu ở `localStorage` khóa `que`), máy chủ không tham gia. Khi người dùng bấm **Chia sẻ với đại chúng**, quẻ được gửi như một tin nhắn trò chuyện bình thường nên vẫn qua lọc từ cấm, giới hạn tốc độ, chế độ chậm và khóa chat.
- **Số chiều nay** quay ngẫu nhiên một bảng số theo kiểu kết quả xổ số, chạy hoàn toàn trên trình duyệt (mỗi ngày một lần, lưu ở `localStorage` khóa `sochieunay`). Trang ghi rõ đây là số vui, không phải kết quả thật, và bảng số không được gửi vào khung trò chuyện. Không nên sửa để chia sẻ hay quảng bá các con số này như dự đoán xổ số.
- Phóng sanh (chim 9 con, cá 9 con, rùa 3 con, mỗi lần 10 điểm) cộng vào tổng số sinh linh của chánh điện, hiện trên trang người dùng và ở đầu trang quản trị. Tổng này nằm trong bộ nhớ, khởi động lại máy chủ thì đếm lại từ 0. Nếu bật `CHAT_LOG`, mỗi lần phóng sanh được ghi một dòng `type: "release"`.
- Một kết nối gửi quá nhiều gói tin sẽ bị ngắt.
- Nhập sai mã quản trị 5 lần thì IP đó bị khóa đăng nhập 15 phút.
- Máy chủ giữ 80 tin gần nhất trong bộ nhớ để người mới vào xem. Khởi động lại thì danh sách này mất.

---

## 3. Cấu hình nhận diện (tên, logo, chân trang)

Mặc định trang không gắn thương hiệu nào. Muốn đặt tên và logo riêng, sửa **`assets/site-config.js`**:

```js
window.SITE = {
  name: 'Chánh Điện Online',     // tên đầy đủ: tiêu đề tab, trang đăng nhập, hướng dẫn, trang quản trị
  shortName: '',                 // tên ngắn cạnh logo trên thanh trên cùng; '' để ẩn
  tagline: 'Nhập pháp danh, …',  // câu giới thiệu dưới tên ở trang đăng nhập
  logo: 'assets/logo.svg',       // logo vuông (SVG hoặc PNG); '' để ẩn
  footer: '',                    // dòng cuối trang đăng nhập và bảng điều khiển LIVE, ví dụ '© 2026 Tên đơn vị'
  contact: '',                   // liên hệ hỗ trợ, hiện cuối phần hướng dẫn
  banner: '',                    // dòng chữ hiện thoáng qua trên chánh điện và overlay LIVE mỗi 5–10 phút; '' để tắt
};
```

Lưu file rồi tải lại trang (Ctrl+F5). Không cần khởi động lại máy chủ. Trình duyệt có thể giữ bản cũ của `assets/` trong bộ nhớ đệm tối đa 7 ngày, nên khi đổi logo hãy **đặt tên file mới** (ví dụ `assets/logo-2026.svg`) rồi trỏ `logo` tới file đó.

Một số chỗ không đọc được file cấu hình, phải sửa tay nếu đổi tên:

| File | Sửa gì |
|---|---|
| `assets/manifest.webmanifest` | `name`, `short_name`, `icons`: tên và biểu tượng khi người dùng "Thêm vào màn hình chính" |
| `index.html` (phần `<head>`) | `<title>`, `og:title`, `description`: tên hiển thị khi chia sẻ link lên Facebook / Zalo (các trang này không chạy JavaScript) |
| `index.html`, `admin.html` | `<link rel="icon">` nếu đổi logo |
| Bảng điều khiển LIVE | Ô **Tên thiền đường** và **Dòng phụ** trên biển hiệu overlay (xem mục 8) |

---

## 4. Trang quản trị

Mở `https://<tên-miền>/admin.html` rồi nhập `ADMIN_TOKEN`. Trang quản trị dùng được trên cả điện thoại.

| Khu vực | Chức năng |
|---|---|
| **Phòng trò chuyện** | **Chế độ chậm**: mỗi người chỉ được gửi 1 tin trong 3/5/10/30/60 giây. **Tạm khóa trò chuyện**: không ai gửi được tin, chỉ ban quản trị gửi thông báo. **Dọn toàn bộ khung trò chuyện**: xóa tin trên màn hình mọi người |
| **Thông báo đến đại chúng** | Gửi tin có khung vàng, hiện nổi giữa màn hình mọi người, tối đa 300 ký tự |
| **Người trong chánh điện** | Danh sách người đang an tọa: pháp danh, giờ vào, IP, điểm dâng lễ. Nút **Khóa chat 10p / 1 giờ**, **Chặn 1 ngày** |
| **Tin nhắn gần đây** | 80 tin gần nhất kèm IP. **Xóa** một tin (mất trên màn hình mọi người), **Khóa chat 1 giờ**, **Chặn** |
| **Đang khóa / chặn** | Các IP đang bị xử lý và thời điểm hết hạn. Nút **Gỡ** để bỏ sớm |

Ý nghĩa các biện pháp:

- **Khóa chat**: người đó vẫn ngồi trong chánh điện, xem được, nhưng không gửi tin được. Lời nguyện kèm dâng lễ cũng bị bỏ.
- **Chặn**: ngắt kết nối ngay, không cho kết nối lại đến khi hết hạn, và xóa mọi tin của IP đó khỏi màn hình mọi người.
- Cả hai áp dụng **theo IP** và tự hết hạn. Nhiều người dùng chung mạng (cùng wifi, cùng công ty, cùng nhà mạng di động dùng CGNAT) có thể bị ảnh hưởng chung, nên ưu tiên khóa có thời hạn ngắn.
- **Đừng chặn chính IP của mình.** Phiên quản trị đang mở không bị ngắt, nhưng nếu mất kết nối thì chính trang quản trị cũng không vào lại được cho đến khi lệnh chặn hết hạn hoặc khởi động lại dịch vụ.

Dữ liệu khóa / chặn nằm trong bộ nhớ: khởi động lại dịch vụ thì danh sách trở về trống.

Mã quản trị chỉ lưu trong `sessionStorage` của trình duyệt (mất khi đóng trình duyệt), không lưu cookie. Bấm **Đăng xuất** khi dùng máy chung. Nếu nghi lộ mã: đổi `ADMIN_TOKEN` rồi khởi động lại dịch vụ.

---

## 5. Danh sách từ cấm

Sửa `server/blocked-words.txt`: mỗi dòng một từ hoặc cụm từ, không phân biệt hoa thường, dòng bắt đầu bằng `#` là ghi chú.

- Từ cấm trong tin nhắn và lời nguyện bị thay bằng `***`.
- Pháp danh chứa từ cấm bị từ chối.
- Chỉ khớp **nguyên từ**: cấm `ngu` không ảnh hưởng tới `nguyện`.
- Máy chủ tự nạp lại file khoảng 5 giây sau khi lưu, không cần khởi động lại. Nhật ký sẽ ghi `Đã nạp N từ cấm`.

---

## 6. Nhật ký và giám sát

- **Nhật ký dịch vụ** (người vào, đăng nhập quản trị, khóa / chặn, lỗi):
  - Ubuntu: `journalctl -u chanhdien -f`
  - Windows (NSSM): `C:\chanhdien\logs\service.log`
- **Nhật ký trò chuyện** (khi đặt `CHAT_LOG`): mỗi dòng một JSON, ví dụ
  `{"ts":"…","type":"chat","ip":"1.2.3.4","id":"…","name":"Minh Tâm","text":"…"}`.
  Loại `admin`, `admin-login`, `admin-fail` ghi thao tác quản trị. File này **chứa IP và nội dung tin nhắn**, là dữ liệu cá nhân: giới hạn quyền đọc, xoay vòng và xóa định kỳ (mục 9 trong tài liệu phát hành có cấu hình logrotate cho Ubuntu).
- **Kiểm tra sống**: `GET /healthz` trả `{"ok":true,"online":3,"viewers":10,"uptime":3600}`. `online` là số người đang an tọa, `viewers` là số kết nối. Có thể gắn vào UptimeRobot, Uptime Kuma, Zabbix…

---

## 7. Cập nhật, sao lưu, khôi phục

**Cần sao lưu:** `server/.env` (hoặc `/etc/chanhdien.env`), `assets/site-config.js`, logo, `server/blocked-words.txt`, file `CHAT_LOG` nếu cần lưu trữ. Phần còn lại lấy lại được từ mã nguồn.

**Cập nhật phiên bản mới:**

1. Sao lưu các file trên.
2. Chép đè mã nguồn mới, giữ lại các file đã sao lưu.
3. `cd server && npm ci --omit=dev`
4. Khởi động lại dịch vụ, rồi kiểm tra `/healthz` và mở thử trang.

Người dùng đang trong chánh điện sẽ thấy "Mất kết nối, đang thử kết nối lại…" vài giây rồi tự vào lại.

---

## 8. Bộ công cụ phát LIVE (`live/`)

Chạy trên **máy tính phát livestream**, không cài lên máy chủ web.

```bash
cd live
npm install
npm start
```

1. Mở `http://localhost:3000/live/control.html` (bảng điều khiển).
2. Bấm **Mở màn hình overlay 9:16**, rồi bấm **Bật âm thanh** một lần trong cửa sổ đó.
3. TikTok LIVE Studio: *Add source → Window capture* → chọn cửa sổ overlay. OBS: *Browser source* `http://localhost:3000/live/overlay.html`, kích thước 1080×1920.
4. Bật LIVE, nhập `@username` vào bảng điều khiển, bấm **Kết nối**.

Bảng điều khiển có: thử bình luận / tặng quà, đổ người mẫu, bot mô phỏng, giọng đọc (Edge TTS, cần Internet), nhạc, chuông, mõ, đọc kinh định kỳ, tên thiền đường trên biển hiệu.

Bảo mật: chỉ lắng nghe `127.0.0.1`, chỉ nhận lệnh từ trang của chính nó, không dùng mật khẩu hay cookie TikTok. **Không** mở bộ này ra Internet. Thư viện `tiktok-live-connector` không phải API chính thức của TikTok và có thể ngừng chạy khi TikTok thay đổi.

---

## 9. Danh sách kiểm tra bảo mật trước khi mở cho người dùng

- [ ] Chạy sau HTTPS (Nginx + certbot, IIS + chứng chỉ, hoặc Caddy).
- [ ] `HOST=127.0.0.1`, cổng 8080 **không** mở trên tường lửa.
- [ ] `TRUST_PROXY=1` và `ALLOWED_ORIGINS=https://<tên-miền>`.
- [ ] `ADMIN_TOKEN` ngẫu nhiên, dài ≥ 24 ký tự, chỉ người quản trị biết.
- [ ] Dịch vụ chạy bằng tài khoản thường (Ubuntu: user `chanhdien`; Windows: tài khoản dịch vụ ít quyền).
- [ ] Đã xem lại `server/blocked-words.txt`.
- [ ] Nếu bật `CHAT_LOG`: giới hạn quyền đọc file, có xoay vòng và thời hạn xóa.
- [ ] Đã sửa `assets/site-config.js` và manifest theo đơn vị của mình.
- [ ] Mở thử trên điện thoại thật (iPhone + Android): vào chánh điện, nghe nhạc, gửi tin, dâng lễ.
- [ ] Kiểm tra `https://<tên-miền>/server/server.mjs` và `/.env` trả 404.

---

## 10. Sự cố thường gặp

| Hiện tượng | Nguyên nhân và cách xử lý |
|---|---|
| Trang mở được nhưng chấm luôn xám / vàng, không trò chuyện được | WebSocket không qua được proxy. Nginx: thiếu các dòng `Upgrade` / `Connection`. IIS: chưa cài **WebSocket Protocol**. Cloudflare: bật **WebSockets** trong Network. Xem log trình duyệt (F12 → Console) |
| Kết nối `/ws` bị 403 | Origin không khớp. Đặt `ALLOWED_ORIGINS` đúng tên miền, có `https://`, không có `/` ở cuối |
| Kết nối `/ws` bị 429 | Quá `MAX_PER_IP` kết nối từ một IP. Tăng giới hạn nếu nhiều người dùng chung mạng. Nếu mọi người cùng hiện một IP (IP của proxy) thì chưa bật `TRUST_PROXY=1` |
| Trang quản trị báo "Máy chủ chưa bật quản trị" | Chưa đặt `ADMIN_TOKEN` hoặc ngắn hơn 16 ký tự, hoặc chưa khởi động lại dịch vụ sau khi đặt |
| Dịch vụ không chạy: "Cổng … đang bị chương trình khác dùng" | Đổi `PORT`, hoặc dừng chương trình đang dùng cổng (`ss -ltnp` trên Ubuntu, `netstat -ano` trên Windows) |
| Dịch vụ không chạy: "Không có quyền mở cổng" | Windows đang giữ dải cổng đó (Hyper-V / WSL): xem `netsh int ipv4 show excludedportrange protocol=tcp` và chọn cổng khác |
| iPhone không phát nhạc | Proxy làm mất header `Range`. Kiểm tra `curl -I -H "Range: bytes=0-99" https://<tên-miền>/assets/music/music1.mp3` phải trả `206` |
| Đổi logo / site-config mà không thấy thay đổi | Bộ nhớ đệm trình duyệt. Ctrl+F5, hoặc đặt tên file logo mới |
| Người dùng báo ngắt kết nối khi khóa màn hình điện thoại | Bình thường. Trang tự kết nối lại khi mở lại |

---

## Ghi công

Hình ảnh, nhạc nền, phần dựng chánh điện 2.5D và bộ công cụ LIVE dựa trên dự án mã nguồn mở **Chánh Điện Online** (giấy phép MIT, xem `LICENSE`). Khi phân phối lại mã nguồn phải giữ nguyên file `LICENSE`. Hình trong `assets/` được tạo bằng Google Flow, nhạc nền bằng Gemini: kiểm tra điều khoản của các dịch vụ đó trước khi dùng thương mại, hoặc thay bằng tài nguyên của đơn vị.
