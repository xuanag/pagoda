# Phát hành lên Windows Server

Áp dụng cho **Windows Server 2019 / 2022 / 2025**. Mô hình: Node.js chạy `server\server.mjs` thành Windows Service (bằng NSSM) trên `127.0.0.1:8080`, và **IIS** đứng trước nhận HTTPS, chuyển tiếp cả WebSocket. Nếu không muốn dùng IIS, có thể dùng **Caddy** (mục 6B): đơn giản hơn và có HTTPS tự động.

Ví dụ dùng tên miền `chanhdien.example.vn` và thư mục `C:\chanhdien`: thay bằng giá trị của bạn. Mọi lệnh chạy trong **PowerShell bằng quyền Administrator**.

## 0. Chuẩn bị

- Tên miền đã trỏ bản ghi **A** về IP máy chủ.
- Cổng **80** và **443** mở từ Internet (kể cả tường lửa của nhà cung cấp cloud).

## 1. Cài Node.js

Tải bản **LTS** (Windows Installer `.msi`, 64-bit) tại https://nodejs.org rồi cài với tùy chọn mặc định. Máy có `winget` (Server 2025) thì dùng lệnh:

```powershell
winget install OpenJS.NodeJS.LTS
```

Mở **cửa sổ PowerShell mới** rồi kiểm tra:

```powershell
node -v    # cần v20 trở lên
npm -v
```

## 2. Đưa mã nguồn lên máy chủ

Chép **nội dung thư mục `sourcecodes\`** (thư mục có `index.html`, `assets\`, `server\`…) vào `C:\chanhdien`. Không chép `node_modules`.

```powershell
cd C:\chanhdien\server
npm ci --omit=dev
```

## 3. Cấu hình biến môi trường

```powershell
Copy-Item C:\chanhdien\server\.env.example C:\chanhdien\server\.env
notepad C:\chanhdien\server\.env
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
CHAT_LOG=C:\chanhdien\logs\chat.log
```

- Với IIS, **bắt buộc đặt `ALLOWED_ORIGINS`**: IIS đổi header `Host` khi chuyển tiếp, nên máy chủ không tự so được nguồn kết nối.
- Tạo mã ngẫu nhiên: `node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"`

Chạy thử trước khi cài dịch vụ:

```powershell
cd C:\chanhdien\server
npm run start:env
```

Mở `http://127.0.0.1:8080` ngay trên máy chủ. Thấy trang đăng nhập là được. Bấm **Ctrl+C** để dừng.

> Nếu báo **"Không có quyền mở cổng 8080"**: Windows (Hyper-V / WSL / Docker) đang giữ dải cổng đó. Xem bằng `netsh int ipv4 show excludedportrange protocol=tcp`, rồi chọn cổng nằm ngoài các dải được liệt kê (sửa `PORT` trong `.env` và địa chỉ trong `web.config` / `Caddyfile`).

## 4. Cài thành Windows Service (NSSM)

1. Tải NSSM tại https://nssm.cc/download, giải nén, chép `win64\nssm.exe` vào `C:\tools\nssm\nssm.exe`.
2. Chạy script có sẵn. Script sẽ:
   - đọc `server\.env`,
   - tạo dịch vụ `ChanhDien` tự khởi động cùng Windows và tự chạy lại khi lỗi,
   - chạy bằng tài khoản ít quyền **LocalService**, chỉ được đọc `C:\chanhdien` và ghi vào `C:\chanhdien\logs`,
   - ghi log vào `C:\chanhdien\logs\service.log`, xoay vòng khi file đạt 10 MB.

```powershell
powershell -ExecutionPolicy Bypass -File C:\chanhdien\deploy\windows\install-service.ps1 -AppDir C:\chanhdien -Nssm C:\tools\nssm\nssm.exe
Invoke-WebRequest http://127.0.0.1:8080/healthz -UseBasicParsing | Select-Object -Expand Content
```

3. Khóa file `.env` (chứa mã quản trị) để người dùng thường trên máy không đọc được:

```powershell
icacls C:\chanhdien\server\.env /inheritance:r /grant "Administrators:F" "SYSTEM:F"
```

Biến môi trường đã được NSSM lưu sẵn vào cấu hình dịch vụ, nên dịch vụ không cần đọc file `.env`. **Mỗi lần sửa `.env` phải chạy lại script cài** ở bước 2 để cập nhật dịch vụ.

## 5. Mở tường lửa

```powershell
New-NetFirewallRule -DisplayName "Web HTTP/HTTPS" -Direction Inbound -Protocol TCP -LocalPort 80,443 -Action Allow
```

**Không** mở cổng 8080.

## 6A. Reverse proxy bằng IIS

**a) Cài IIS và WebSocket:**

```powershell
Install-WindowsFeature Web-Server, Web-WebSockets -IncludeManagementTools
```

Thiếu **Web-WebSockets** thì trang vẫn mở được nhưng trò chuyện không kết nối.

**b) Cài hai module của Microsoft** (tải tại iis.net):
- **URL Rewrite 2.1**
- **Application Request Routing (ARR) 3.0**

**c) Bật proxy cho ARR:**

```powershell
& "$env:windir\system32\inetsrv\appcmd.exe" set config -section:system.webServer/proxy /enabled:"True" /commit:apphost
```

Hoặc trong IIS Manager: chọn tên máy chủ → **Application Request Routing Cache** → **Server Proxy Settings** → tích **Enable proxy** → **Apply**. Giữ tích ô **Preserve client IP in the following header: X-Forwarded-For** (mặc định đã tích).

**d) Tạo website:**

```powershell
Import-Module WebAdministration
New-Item C:\inetpub\chanhdien -ItemType Directory -Force
Copy-Item C:\chanhdien\deploy\windows\web.config C:\inetpub\chanhdien\
New-Website -Name "ChanhDien" -PhysicalPath C:\inetpub\chanhdien -Port 80 -HostHeader "chanhdien.example.vn"
```

Thư mục `C:\inetpub\chanhdien` chỉ chứa `web.config`. Mọi yêu cầu đều được chuyển tới `http://127.0.0.1:8080`. Nếu đã đổi `PORT`, sửa cả địa chỉ này trong `web.config`.

Nếu website **Default Web Site** đang chiếm cổng 80 mà không có host header, vẫn chạy được vì website mới có host header riêng. Nếu không dùng Default Web Site thì có thể dừng nó.

**e) HTTPS với Let's Encrypt** bằng **win-acme** (https://www.win-acme.com):

1. Tải bản x64 trusted, giải nén vào `C:\tools\win-acme`.
2. Chạy `C:\tools\win-acme\wacs.exe` → **N** (tạo chứng chỉ mới) → chọn website `ChanhDien` → làm theo hướng dẫn. win-acme tự gắn binding 443 và tạo lịch tự gia hạn.
3. Bật chuyển http sang https: mở `C:\inetpub\chanhdien\web.config`, bỏ comment khối `Force HTTPS`.

## 6B. Thay IIS bằng Caddy (đơn giản hơn)

Caddy tự xin và gia hạn chứng chỉ HTTPS, tự chuyển WebSocket, chỉ cần một file cấu hình ngắn. Không cài IIS (hoặc dừng IIS để nhường cổng 80/443).

```powershell
New-Item C:\tools\caddy -ItemType Directory -Force
# tải caddy_windows_amd64.exe tại https://caddyserver.com/download, đổi tên thành caddy.exe, đặt vào C:\tools\caddy
Copy-Item C:\chanhdien\deploy\Caddyfile C:\tools\caddy\Caddyfile
notepad C:\tools\caddy\Caddyfile      # sửa tên miền
C:\tools\nssm\nssm.exe install Caddy C:\tools\caddy\caddy.exe run --config C:\tools\caddy\Caddyfile
C:\tools\nssm\nssm.exe set Caddy AppDirectory C:\tools\caddy
C:\tools\nssm\nssm.exe start Caddy
```

Với Caddy, `ALLOWED_ORIGINS` không bắt buộc (Caddy giữ nguyên `Host`), nhưng vẫn nên đặt.

## 7. Kiểm tra sau khi phát hành

```powershell
$D = "https://chanhdien.example.vn"
(Invoke-WebRequest "$D/" -UseBasicParsing).StatusCode                          # 200
try { Invoke-WebRequest "$D/server/server.mjs" -UseBasicParsing } catch { $_.Exception.Response.StatusCode.value__ }   # 404
(Invoke-WebRequest "$D/assets/music/music1.mp3" -Headers @{Range="bytes=0-99"} -UseBasicParsing).StatusCode           # 206
(Invoke-WebRequest "$D/healthz" -UseBasicParsing).Content
```

Sau đó mở trang trên hai thiết bị (một điện thoại), vào chánh điện ở cả hai, gửi tin và kiểm tra bên kia nhận được. Mở `/admin.html`, đăng nhập bằng `ADMIN_TOKEN`.

## 8. Vận hành hằng ngày

| Việc | Lệnh / vị trí |
|---|---|
| Khởi động lại | `Restart-Service ChanhDien` |
| Dừng / chạy | `Stop-Service ChanhDien` / `Start-Service ChanhDien` |
| Nhật ký dịch vụ | `Get-Content C:\chanhdien\logs\service.log -Tail 50 -Wait` |
| Nhật ký trò chuyện | `C:\chanhdien\logs\chat.log` |
| Sửa biến môi trường | Sửa `server\.env` → chạy lại `install-service.ps1` |
| Sửa từ cấm | `server\blocked-words.txt` (tự nạp lại) |
| Sửa tên, logo | `assets\site-config.js` |

`chat.log` không tự xoay vòng trên Windows. Hãy tạo một Scheduled Task hằng tuần để đổi tên hoặc nén file cũ, và xóa theo thời hạn lưu trữ của đơn vị. Có thể đổi tên file khi dịch vụ đang chạy, vì máy chủ mở lại file ở mỗi lần ghi.

**Cập nhật phiên bản mới:**

1. Sao lưu `server\.env`, `assets\site-config.js`, logo, `server\blocked-words.txt`.
2. `Stop-Service ChanhDien`
3. Chép đè mã nguồn mới vào `C:\chanhdien`, rồi chép lại các file đã sao lưu.
4. `cd C:\chanhdien\server; npm ci --omit=dev`
5. `Start-Service ChanhDien`, rồi kiểm tra `/healthz`.

## 9. Sự cố riêng trên Windows

| Hiện tượng | Cách xử lý |
|---|---|
| Trang mở được, trò chuyện không kết nối (chấm xám) | Chưa cài `Web-WebSockets`, hoặc chưa bật proxy ARR. Kiểm tra lại mục 6A a) và c) |
| `/ws` trả 403 | `ALLOWED_ORIGINS` sai hoặc chưa đặt. Phải đúng `https://tên-miền`, không có `/` ở cuối. Sửa `.env` → chạy lại `install-service.ps1` |
| IIS trả 502.3 | Dịch vụ `ChanhDien` không chạy, hoặc sai cổng trong `web.config`. Xem `service.log` |
| Mọi người cùng hiện một IP trong trang quản trị | Chưa đặt `TRUST_PROXY=1`, hoặc đã bỏ tích *Preserve client IP* trong ARR |
| Dịch vụ dừng ngay sau khi chạy | Xem `service.log`. Thường do thiếu `node_modules` (chưa chạy `npm ci`) hoặc cổng bị chiếm hoặc bị giữ (mục 3) |
| `install-service.ps1` báo không chạy được script | Chạy đúng lệnh có `-ExecutionPolicy Bypass` trong PowerShell Administrator |
