# PROJECT SPECIFICATION: HUMAN LIFECYCLE & BEHAVIORAL SUPER-APP (LIFE PLANNER & PAY-TO-SKIP EDITION)

> **CHỈ THỊ DÀNH CHO CLAUDE CODE (AUTO-BUILD & RELEASE MODE):**
> Thực hiện toàn bộ quy trình khởi tạo, copy tài nguyên, migrate code, cài đặt thư viện, fix lỗi TypeScript/ESLint và build bản phát hành tĩnh (`output: 'export'`) một cách **hoàn toàn tự động** từ đầu đến cuối. Không dừng lại để hỏi xác nhận giữa chừng.

---

## 0. NGUỒN TÀI NGUYÊN, MIGRATION & QUY TRÌNH PHÁT HÀNH TỰ ĐỘNG

1. **Khởi tạo Dự án & Cấu hình Static Export:**
   - Khởi tạo ứng dụng Next.js 15+ (App Router, TypeScript, Tailwind CSS) ngay tại thư mục gốc của dự án (nếu chưa có) hoặc cấu hình trực tiếp tại thư mục hiện tại.
   - Cấu hình `next.config.ts` (hoặc `next.config.mjs`) với `output: 'export'` và `images: { unoptimized: true }` để tương thích 100% với Static Hosting (Vercel / Cloudflare Pages / GitHub Pages).

2. **Xử lý Ảnh Mã QR Tĩnh (`.jpg`):**
   - Tìm file ảnh gốc tại: `pagoda\libraries\resources\xuantm-qr.jpg` (nếu file không có đuôi, vẫn đọc dưới định dạng JPG).
   - Copy sang thư mục đích: `public/images/tpbank-qr.jpg`.
   - Đảm bảo component `<StaticQRDonateModal />` và mọi nơi hiển thị QR đều trỏ chính xác tới đường dẫn `/images/tpbank-qr.jpg`.

3. **Migrate Mã Nguồn 2 Ứng Dụng Cũ (`Đi Chùa` & `Đi Nhà Thờ`):**
   - **Trạm Đi Chùa (`/temple`):** Đọc toàn bộ mã nguồn, giao diện, âm thanh (Web Audio/tiếng mõ/chuông) và logic từ thư mục `pagoda` (cùng cấp) $\rightarrow$ Migrate và tích hợp hoàn chỉnh vào `src/app/temple/page.tsx`.
   - **Trạm Đi Nhà Thờ (`/church`):** Đọc toàn bộ mã nguồn, giao diện, lời cầu nguyện/xưng tội và logic từ thư mục `vmed\church` $\rightarrow$ Migrate và tích hợp hoàn chỉnh vào `src/app/church/page.tsx`.
   - Đồng bộ dữ liệu điểm Công đức / Bình an của cả 2 trạm vào store chung `src/store/useLifeStore.ts` và tích hợp nút mở `<StaticQRDonateModal />`.

4. **Kiểm Tra & Đóng Gói Phát Hành (Auto-Release):**
   - Tự động cài đặt toàn bộ dependencies cần thiết (`zustand`, `lucide-react`, `framer-motion`, `canvas-confetti`, `@types/canvas-confetti`, shadcn/ui primitives...).
   - Chạy `npm run build` để kiểm tra toàn bộ TypeScript types, ESLint và xuất bản đóng gói tĩnh ra thư mục `out/`. Tự động sửa mọi lỗi biên dịch nếu phát sinh cho tới khi `npm run build` thành công 100%.
   - Tạo sẵn file cấu hình triển khai (`vercel.json` / `.github/workflows/deploy.yml`) sẵn sàng đẩy lên production.

---

## 1. KIẾN TRÚC TỔNG THỂ & TRIỂN KHAI (ZERO-BACKEND / FREE HOSTING)
Hợp nhất các web app rời rạc hiện có (`Đi Chùa`, `Đi Nhà Thờ`) và mở rộng thành **Hệ sinh thái Vòng đời Con người 14 Trạm** trên một Static Web App duy nhất (`output: 'export'`), deploy miễn phí lên Vercel / Cloudflare Pages / GitHub Pages mà không cần server hay database.

- **Tech Stack chuẩn:**
  - **Framework:** Next.js 15+ (App Router, Static Export `output: 'export'`), TypeScript.
  - **UI & Hiệu ứng:** Tailwind CSS, Shadcn/UI, Lucide Icons, Framer Motion, `canvas-confetti`, Web Audio API (tạo tiếng mõ, tiếng mưa, tiếng chuông không cần tải file mp3).
  - **Client-Side Persistence (Thay thế Database):**
    - Sử dụng **Zustand + `persist` middleware** đồng bộ tự động xuống `localStorage` key `human-lifecycle-universe-v2` (kèm hook `useHasMounted` để tránh lỗi SSR Hydration Mismatch).
    - Hỗ trợ **Export / Import Life Savefile (`.json`)** để lưu trữ và chuyển đổi dữ liệu giữa các máy.

---

## 2. CƠ CHẾ THANH TOÁN ĐƠN GIẢN (DUY NHẤT 1 ẢNH QR TĨNH CỦA CHỦ WEB)

Không dùng API sinh QR động rườm rà, toàn bộ hệ thống sử dụng **duy nhất ảnh mã QR TPBank gốc (`.jpg`)** của chủ web lưu tại `public/images/tpbank-qr.jpg` (STK: `01955638201` - `TRAN MINH XUAN`).

- **Component `<StaticQRDonateModal />` dùng chung toàn app:**
  - Bật lên mỗi khi người dùng chọn các tính năng trả phí/quyên góp/đốt giai đoạn ở bất kỳ trạm nào.
  - Hiển thị trực tiếp ảnh `/images/tpbank-qr.jpg` sắc nét, kèm thông tin dễ copy:
    - Ngân hàng: **TPBank**
    - Số tài khoản: **`01955638201`** (kèm nút Copy 1 chạm)
    - Chủ tài khoản: **`TRAN MINH XUAN`**
    - **Gợi ý mức ủng hộ / lệ phí:** Hiển thị con số gợi ý vui (VD: `20.000đ`, `50.000đ`, `99.000đ` hoặc "Tùy tâm") và **Gợi ý nội dung CK** (kèm nút Copy) để người dùng tự nhập khi quét.
  - Nút **"Tôi đã quét mã & Chuyển khoản xong"**: Lập tức mở khóa tính năng VIP / nhảy bước / đặc xá / nhận vật phẩm vào `localStorage` kèm hiệu ứng pháo hoa và thông báo cảm ơn.

---

## 3. TÍNH NĂNG CỐT LÕI MỚI: LẬP KẾ HOẠCH CUỘC ĐỜI & HỆ THỐNG "MOI TIỀN" (PAY-TO-SKIP)

### A. Trình Lập Kế Hoạch Cuộc Đời (`/life-planner` & Tích hợp trên Trang chủ)
- Trước hoặc trong khi chơi, người dùng tự thiết kế **Bản Đồ Kế Hoạch Kiếp Này (My Life Roadmap)** bằng cách chọn các mục tiêu muốn đạt được:
  - *Ví dụ lộ trình tự chọn:* `Đầu Thai` $\rightarrow$ `Đi Học` $\rightarrow$ `Đi Làm` $\rightarrow$ `Đi Bắt Đáy` $\rightarrow$ `Đi Đám Cưới NYC` $\rightarrow$ `Đi Chùa` $\rightarrow$ `Suất Chôn`.
  - Hoặc chọn các **Gói Kịch Bản Có Sẵn (Presets):**
    1. *"Con Nhà Người Ta"* (Học giỏi $\rightarrow$ Làm sếp $\rightarrow$ Cưới vợ giàu $\rightarrow$ Nghĩa trang 5 sao).
    2. *"Chiến Thần Bất Ổn"* (Trốn học $\rightarrow$ Đu đỉnh $\rightarrow$ Đi tù $\rightarrow$ Đi chùa sám hối $\rightarrow$ Hỏa táng).
    3. *"Tốc Độ Ánh Sáng"* (Đầu thai xong nhảy thẳng tới Suất Chôn).
- Hệ thống hiển thị thanh tiến độ **% Hoàn thành Kế hoạch Cuộc đời** trên Header.

### B. Hệ Thống "Moi Tiền" Tinh Tế (Pay-to-Skip / Đốt Giai Đoạn / Mua Đặc Quyền)
Tạo các nút **"Đường Tắt Nhân Phẩm" (Fast-Track)** xuất hiện đúng lúc người dùng đang gặp trở ngại hoặc lười cày cuốc ở từng trạm, bấm vào là mở `<StaticQRDonateModal />`:

1. **Đang Đi Học (`/school`) $\rightarrow$ Muốn Nhảy Bước / Qua Môn Cấp Tốc:**
   - Khi đang phải làm bài trắc nghiệm hoặc chờ đếm ngược tiết học: Hiện nút *"Chạy điểm / Mua bằng tốt nghiệp loại Giỏi (Nhảy thẳng sang Đi Làm)"* $\rightarrow$ Mở QR quét xong mở khóa ngay trạm **Đi Làm** với chức danh Giám đốc.
2. **Đang Đi Làm (`/work`) $\rightarrow$ Muốn Lên Chức / Nghỉ Hưu Non:**
   - Khi lương ảo tăng chậm từng đồng trong toilet: Hiện nút *"Mua ghế Phó Tổng / Gói Nghỉ Hưu Non Tuổi 25"* $\rightarrow$ Mở QR quét xong nhận ngay `100.000.000đ` tài sản ảo và mở khóa trạm **Đi Chữa Lành**.
3. **Đang Đi Tán Tỉnh (`/dating`) $\rightarrow$ Muốn Đốt Giai Đoạn Tới Cưới:**
   - Khi quẹt gặp toàn "Red Flag": Hiện nút *"Mua Bùa Yêu Cấp Tốc / Bỏ Qua Giai Đoạn Tìm Hiểu"* $\rightarrow$ Mở QR quét xong tự động có người yêu hoặc chuyển thẳng sang kịch bản **Đám Cưới**.
4. **Đang Đi Đám Cưới NYC (`/ex-wedding`) $\rightarrow$ Muốn "Phông Bạt" Cực Đại:**
   - Nút *"Thuê Siêu Xe Đón Dâu Ké / Mừng Phong Bì Dày Cộp"* $\rightarrow$ Mở QR quét xong cấp danh hiệu *"Người Yêu Cũ Đỉnh Nhất Vịnh Bắc Bộ"* và `+200 Karma`.
5. **Đang Đi Bắt Đáy (`/invest`) $\rightarrow$ Muốn "Bẻ Lái" Thị Trường:**
   - Khi tài khoản ảo vừa cháy đỏ lòm: Hiện nút *"Gọi Điện Cho Cá Mập Kéo Xanh Tài Khoản"* $\rightarrow$ Mở QR quét xong đảo ngược lệnh lỗ thành lãi x10.
6. **Đang Đi Tù (`/prison`) $\rightarrow$ Muốn Ra Tù Ngay Lập Tức:**
   - Khi đồng hồ thụ án còn chạy và các nút khác bị khóa song sắt: Hiện nút *"Nộp Tiền Bảo Lãnh Tại Ngoại (Đặc Xá Ngay)"* $\rightarrow$ Mở QR quét xong mở khóa toàn bộ app ngay lập tức.
7. **Đang Đi Chùa / Đi Nhà Thờ (`/temple`, `/church`) $\rightarrow$ Muốn Tích Công Đức Nhanh:**
   - Thay vì gõ mõ 1.000 cái: Hiện nút *"Gói Công Đức Siêu Tốc / Xóa Sạch Nghiệp Chướng"* $\rightarrow$ Mở QR quét xong cộng thẳng `+500 Karma`.
8. **Đang Đi Ngủ (`/sleep`) $\rightarrow$ Muốn Ngủ Ngon Không Cần Đếm Cừu:**
   - Nút *"Mua Bảo Hiểm Chống Bóng Đè & Mơ Thấy Số Đẹp"* $\rightarrow$ Mở QR quét xong hồi đầy `100% HealthEnergy`.
9. **Đang Đi Khám Bệnh (`/hospital`) $\rightarrow$ Muốn "Cải Tử Hoàn Sinh":**
   - Khi "Bác sĩ Google" phán bệnh nan y: Hiện nút *"Mua Gói Cải Tử Hoàn Sinh / Bồi Bổ Nguyên Khí"* $\rightarrow$ Mở QR quét xong xóa sạch bệnh án.
10. **Đang Chọn Suất Chôn (`/burial`) $\rightarrow$ Muốn Chiếm Lô Đất Độc Tôn:**
    - Các lô VIP trên bản đồ nghĩa trang bị khóa biểu tượng Vương miện: Bấm vào hiện nút *"Đặt Cọc Lô VIP View Biển & Đốt Vàng Mã Siêu Xe"* $\rightarrow$ Mở QR quét xong cấp *Sổ Đỏ Âm Phủ*.
11. **Đang Đi Đầu Thai (`/reincarnation`) $\rightarrow$ Muốn Chọn Sever Giàu Sang:**
    - Vòng quay nhân phẩm mặc định hay rơi vào ô *"Dân cày cuốc"*: Hiện nút *"Nạp VIP Chọn Gói Ngậm Thìa Vàng"* $\rightarrow$ Mở QR quét xong cho phép tự chọn xuất thân *Con Nhà Tài Phiệt*.

---

## 4. CẤU TRÚC THƯ MỤC & 14 TRẠM VÒNG ĐỜI

```text
/
├── public/
│   └── images/
│       └── tpbank-qr.jpg                 # Copy từ pagoda\libraries\resources\xuantm-qr.jpg
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Header chỉ số real-time, % Kế hoạch cuộc đời & Menu 14 Trạm
│   │   ├── page.tsx                      # Dashboard: Lập Kế Hoạch Cuộc Đời, Gợi ý theo giờ & Timeline
│   │   ├── life-planner/page.tsx         # Trang Lập Kế Hoạch Cuộc Đời chi tiết
│   │   ├── reincarnation/page.tsx        # Trạm 01: Đi Đầu Thai (Có nút nạp VIP chọn xuất thân)
│   │   ├── school/page.tsx               # Trạm 02: Đi Học (Có nút nhảy bước qua môn)
│   │   ├── work/page.tsx                 # Trạm 03: Đi Làm (Toilet Salary, Boss Key, Mua ghế sếp)
│   │   ├── dating/page.tsx               # Trạm 04: Đi Tán Tỉnh (Quét Red Flag, Bùa thoát ế)
│   │   ├── ex-wedding/page.tsx           # Trạm 05: Đi Đám Cưới NYC (Nhập tên NYC + Vợ/Chồng mới, Mừng cưới QR)
│   │   ├── divorce/page.tsx              # Trạm 06: Đi Ly Hôn (Chia tài sản hài hước)
│   │   ├── invest/page.tsx               # Trạm 07: Đi Bắt Đáy / Đu Đỉnh (Khấn tổ nghề, Gọi cá mập cứu)
│   │   ├── prison/page.tsx               # Trạm 08: Đi Tù (Song sắt khóa UI, Nộp tiền bảo lãnh ra tù)
│   │   ├── temple/page.tsx               # Trạm 09: Đi Chùa (Migrate từ pagoda + Gõ mõ + Công đức QR)
│   │   ├── church/page.tsx               # Trạm 10: Đi Nhà Thờ (Migrate từ vmed\church + Xưng tội + Dâng hiến QR)
│   │   ├── healing/page.tsx              # Trạm 11: Đi Chữa Lành (Bỏ phố về rừng, Góp quỹ đi chill)
│   │   ├── sleep/page.tsx                # Trạm 12: Đi Ngủ (Chu kỳ 90p, Giải mã giấc mơ, Bảo hiểm bóng đè)
│   │   ├── hospital/page.tsx             # Trạm 13: Đi Khám Bệnh (Bác sĩ Google, Gói cải tử hoàn sinh)
│   │   └── burial/page.tsx               # Trạm 14: Suất Chôn (Sơ đồ nghĩa trang VIP, Di chúc số, Sổ đỏ âm phủ)
│   ├── components/
│   │   ├── payment/
│   │   │   └── StaticQRDonateModal.tsx   # Modal hiển thị ảnh /images/tpbank-qr.jpg dùng chung toàn app
│   │   ├── planner/
│   │   │   └── LifeRoadmapBuilder.tsx    # Component cho phép user chọn & sắp xếp kế hoạch cuộc đời
│   │   └── layout/
│   │       ├── LifeMetricsHeader.tsx     # Thanh chỉ số Công đức, Sinh lực, Độ mặn, Tài sản ảo, % Kế hoạch
│   │       └── BehaviorNav.tsx           # Menu 14 trạm (tự động khóa các trạm khác khi đang ở Tù)
│   └── store/
│       └── useLifeStore.ts               # Zustand + localStorage persistence
```