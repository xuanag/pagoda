# Phát hành lên Ubuntu Server

Áp dụng cho **Ubuntu 22.04 / 24.04 LTS**. Mô hình: Node.js chạy `server/server.mjs` bằng systemd trên `127.0.0.1:8080`, Nginx đứng trước nhận HTTPS (Let's Encrypt) và chuyển tiếp cả WebSocket.

Các lệnh dưới đây dùng tên miền ví dụ `chanhdien.example.vn` và thư mục `/opt/chanhdien`: thay bằng giá trị của bạn.

## 0. Chuẩn bị

- Máy chủ Ubuntu có quyền `sudo`. Cấu hình tối thiểu 1 vCPU, 1 GB RAM là đủ cho vài trăm người cùng lúc.
- Tên miền đã trỏ bản ghi **A** (và **AAAA** nếu có IPv6) về IP máy chủ.
- Cổng **80** và **443** mở từ Internet (kiểm tra cả tường lửa của nhà cung cấp cloud: Security Group, Firewall…).

## 1. Cài Node.js và Nginx

```bash
sudo apt update && sudo apt -y upgrade
sudo apt -y install ca-certificates curl gnupg nginx rsync
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt -y install nodejs
node -v    # cần v20 trở lên
```

## 2. Tạo tài khoản chạy dịch vụ và thư mục

```bash
sudo useradd --system --home /opt/chanhdien --shell /usr/sbin/nologin chanhdien
sudo mkdir -p /opt/chanhdien /var/log/chanhdien
sudo chown chanhdien:chanhdien /var/log/chanhdien
sudo chmod 750 /var/log/chanhdien
```

## 3. Đưa mã nguồn lên máy chủ

Chép **nội dung thư mục `sourcecodes/`** (thư mục có `index.html`, `assets/`, `server/`…). Từ máy của bạn:

```bash
rsync -av --delete --exclude node_modules --exclude live/tts --exclude .env \
  ./sourcecodes/ <user>@<ip-máy-chủ>:/tmp/chanhdien/
```

Trên máy chủ:

```bash
sudo rsync -a --delete --exclude server/node_modules /tmp/chanhdien/ /opt/chanhdien/
cd /opt/chanhdien/server
sudo npm ci --omit=dev
# mã nguồn thuộc root, dịch vụ chỉ được đọc
sudo chown -R root:chanhdien /opt/chanhdien
sudo chmod -R u=rwX,g=rX,o= /opt/chanhdien
```

(Dùng Git thì `git clone` vào `/opt/chanhdien` rồi làm từ bước `npm ci`.)

## 4. Cấu hình biến môi trường

```bash
sudo cp /opt/chanhdien/server/.env.example /etc/chanhdien.env
sudo nano /etc/chanhdien.env
```

Giá trị nên dùng:

```ini
PORT=8080
HOST=127.0.0.1
TRUST_PROXY=1
ALLOWED_ORIGINS=https://chanhdien.example.vn
ADMIN_TOKEN=<mã-ngẫu-nhiên-≥24-ký-tự>
MAX_CLIENTS=1000
MAX_PER_IP=8
CHAT_LOG=/var/log/chanhdien/chat.log
```

Tạo mã ngẫu nhiên: `node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"`

Khóa quyền đọc file (chứa mã quản trị):

```bash
sudo chown root:chanhdien /etc/chanhdien.env
sudo chmod 640 /etc/chanhdien.env
```

## 5. Chạy bằng systemd

```bash
sudo cp /opt/chanhdien/deploy/ubuntu/chanhdien.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now chanhdien
sudo systemctl status chanhdien
curl -s http://127.0.0.1:8080/healthz      # {"ok":true,...}
```

Xem nhật ký: `journalctl -u chanhdien -f`

## 6. Cấu hình Nginx

```bash
sudo cp /opt/chanhdien/deploy/ubuntu/nginx-chanhdien.conf /etc/nginx/sites-available/chanhdien
sudo sed -i 's/chanhdien.example.vn/<tên-miền-của-bạn>/' /etc/nginx/sites-available/chanhdien
sudo ln -s /etc/nginx/sites-available/chanhdien /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

Ba điểm bắt buộc trong cấu hình (file mẫu đã có sẵn):
- `proxy_set_header Upgrade` và `Connection`: để WebSocket (trò chuyện) đi qua.
- `proxy_set_header Host $host`: máy chủ dùng để kiểm tra nguồn kết nối.
- `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for`: để lấy IP thật cho chống spam và chặn.

## 7. Tường lửa

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

**Không** mở cổng 8080.

## 8. HTTPS với Let's Encrypt

```bash
sudo apt -y install certbot python3-certbot-nginx
sudo certbot --nginx -d chanhdien.example.vn --redirect
sudo certbot renew --dry-run     # kiểm tra gia hạn tự động
```

Certbot tự thêm khối `listen 443 ssl` và chuyển http sang https.

## 9. Xoay vòng nhật ký trò chuyện

Tạo `/etc/logrotate.d/chanhdien`:

```
/var/log/chanhdien/*.log {
    weekly
    rotate 8
    compress
    missingok
    notifempty
    copytruncate
    su chanhdien chanhdien
}
```

Nhật ký được giữ 8 tuần. Đổi `rotate` theo quy định lưu trữ dữ liệu của đơn vị.

## 10. Kiểm tra sau khi phát hành

```bash
D=https://chanhdien.example.vn
curl -s -o /dev/null -w "%{http_code}\n" $D/                    # 200
curl -s -o /dev/null -w "%{http_code}\n" $D/server/server.mjs   # 404
curl -s -o /dev/null -w "%{http_code}\n" $D/.env                # 404
curl -s -o /dev/null -w "%{http_code}\n" -H "Range: bytes=0-99" $D/assets/music/music1.mp3   # 206
curl -s $D/healthz
```

Sau đó mở trang trên hai thiết bị (một điện thoại), vào chánh điện ở cả hai, gửi tin và kiểm tra bên kia nhận được. Mở `/admin.html`, đăng nhập bằng `ADMIN_TOKEN`.

## 11. Vận hành hằng ngày

| Việc | Lệnh |
|---|---|
| Khởi động lại | `sudo systemctl restart chanhdien` |
| Dừng / chạy | `sudo systemctl stop chanhdien` / `start` |
| Xem nhật ký | `journalctl -u chanhdien -f` |
| Xem nhật ký trò chuyện | `sudo tail -f /var/log/chanhdien/chat.log` |
| Sửa từ cấm | `sudo nano /opt/chanhdien/server/blocked-words.txt` (tự nạp lại, không cần khởi động lại) |
| Sửa tên, logo | `sudo nano /opt/chanhdien/assets/site-config.js` |

**Cập nhật phiên bản mới:**

```bash
# chép bản mới lên /tmp/chanhdien như bước 3, rồi:
sudo cp /opt/chanhdien/assets/site-config.js /opt/chanhdien/server/blocked-words.txt /root/   # sao lưu
sudo rsync -a --delete --exclude server/node_modules /tmp/chanhdien/ /opt/chanhdien/
sudo cp /root/site-config.js /opt/chanhdien/assets/ && sudo cp /root/blocked-words.txt /opt/chanhdien/server/
cd /opt/chanhdien/server && sudo npm ci --omit=dev
sudo chown -R root:chanhdien /opt/chanhdien && sudo chmod -R u=rwX,g=rX,o= /opt/chanhdien
sudo systemctl restart chanhdien
```

## 12. Trường hợp đặc biệt

**Dùng Cloudflare (proxy đám mây cam):** bật *Network → WebSockets*. Khi đó IP mà Nginx thấy là IP của Cloudflare, nên cần khai báo dải IP Cloudflare để Nginx khôi phục IP thật. Thêm vào khối `server`: các dòng `set_real_ip_from <dải IP Cloudflare>;` (danh sách tại cloudflare.com/ips) và `real_ip_header CF-Connecting-IP;`, sau đó đổi `X-Forwarded-For $proxy_add_x_forwarded_for` thành `X-Forwarded-For $remote_addr`.

**Dùng Caddy thay Nginx** (HTTPS tự động, cấu hình ngắn): cài Caddy theo caddyserver.com/docs/install, chép `deploy/Caddyfile` vào `/etc/caddy/Caddyfile`, sửa tên miền, `sudo systemctl reload caddy`. Bỏ qua bước 6 và 8.

**Chạy trong thư mục con** (ví dụ `example.vn/chanhdien/`): không hỗ trợ sẵn, vì trang kết nối WebSocket tới `/ws` ở gốc tên miền. Nên dùng tên miền con (`chanhdien.example.vn`).
