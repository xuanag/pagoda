# Phát hành lên Fly.io

Repo đã có sẵn `Dockerfile`, `.dockerignore` và `fly.toml` **ở thư mục gốc** (cùng cấp với `sourcecodes/`). Fly build image từ `Dockerfile`, chạy `server/server.mjs` trên cổng 8080 và tự lo HTTPS, WebSocket.

## Cách 1: từ giao diện web (Launch from GitHub)

1. Push code lên GitHub (cần có `Dockerfile` và `fly.toml` ở gốc repo).
2. Trên fly.io chọn **Launch an App** → chọn repo → **Region**: nên chọn **Singapore (sin)**, gần Việt Nam nhất → **Deploy**.
3. Sau khi chạy xong, làm tiếp mục "Sau lần phát hành đầu".

## Cách 2: từ máy tính (flyctl)

```bash
# cài flyctl: https://fly.io/docs/flyctl/install/
fly auth login
cd <thư-mục-repo>          # thư mục có Dockerfile và fly.toml
fly launch --copy-config --no-deploy   # lần đầu: tạo app theo fly.toml (có thể đổi tên app)
fly deploy
```

Các lần cập nhật sau chỉ cần `fly deploy`.

## Sau lần phát hành đầu (bắt buộc)

```bash
# 1. Chỉ chạy MỘT máy. Danh sách người, tin nhắn, khóa/chặn nằm trong bộ nhớ,
#    2 máy sẽ tách thành 2 phòng chat riêng (Fly mặc định tạo 2 máy).
fly scale count 1 --app pagoda-32tyma

# 2. Mã đăng nhập trang quản trị (≥ 16 ký tự). Fly tự khởi động lại máy.
fly secrets set ADMIN_TOKEN=$(node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))") --app pagoda-32tyma
fly secrets list --app pagoda-32tyma
```

Muốn xem lại mã đã đặt thì không được (Fly không hiển thị lại secret). Hãy tự tạo mã, ghi lại, rồi `fly secrets set ADMIN_TOKEN=<mã>`.

## Kiểm tra

- `https://pagoda-32tyma.fly.dev/`: trang đăng nhập, chấm xanh "Đã kết nối".
- `https://pagoda-32tyma.fly.dev/healthz`: `{"ok":true,...}`
- `https://pagoda-32tyma.fly.dev/admin.html`: đăng nhập bằng `ADMIN_TOKEN`.
- Nhật ký: `fly logs --app pagoda-32tyma`

## Ghi chú

- Cấu hình trong `fly.toml` (`[env]`): `HOST=0.0.0.0`, `TRUST_PROXY=1`, `CLIENT_IP_HEADER=fly-client-ip` (lấy IP thật để chống spam, khóa, chặn). Health check gọi `/healthz`.
- `min_machines_running = 1`: máy luôn chạy, người vào không phải chờ khởi động. Gói `shared-cpu-1x` 256 MB đủ cho vài trăm người cùng lúc.
- **Tên miền riêng**: `fly certs add chanhdien.example.vn`, rồi trỏ DNS theo hướng dẫn hiện ra. Không cần đặt `ALLOWED_ORIGINS`, vì máy chủ tự so với tên miền đang truy cập.
- Đổi tên, logo: sửa `sourcecodes/assets/site-config.js` → commit → `fly deploy` (hoặc push nếu đã nối GitHub để tự deploy).
- `CHAT_LOG` không nên bật trên Fly: ổ đĩa của máy bị xóa mỗi lần deploy. Xem nhật ký bằng `fly logs`.
- Bộ công cụ LIVE (`sourcecodes/live/`) **không** chạy trên Fly. Nó chạy trên máy phát livestream (xem HUONG-DAN-ADMIN.md mục 8).
