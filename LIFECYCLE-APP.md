# Vòng Đời 14 Trạm (Human Lifecycle Super-App)

Ứng dụng web tĩnh (Next.js 16, App Router, TypeScript, Tailwind CSS 4) gom **Đi Chùa** (Chánh Điện Online, thư mục `sourcecodes/`) và **Đi Nhà Thờ** (Thánh Đường Online, `../church`) vào một hệ sinh thái 14 trạm vòng đời. Đặc tả gốc: [project_specification_human_lifecycle_behavioral_super_app.md](project_specification_human_lifecycle_behavioral_super_app.md).

Không có máy chủ, không có cơ sở dữ liệu: `npm run build` xuất toàn bộ site ra `out/`, đăng lên bất kỳ hosting tĩnh nào.

## Chạy và build

Cần Node.js 20 trở lên.

```bash
npm install
npm run dev          # http://localhost:3000
npm run lint         # ESLint
npm run typecheck    # sinh kiểu route rồi chạy tsc
npm run build        # xuất site tĩnh ra out/
```

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `src/app/` | Trang chủ (dashboard), `/life-planner` và 14 trạm: `reincarnation`, `school`, `work`, `dating`, `ex-wedding`, `divorce`, `invest`, `prison`, `temple`, `church`, `healing`, `sleep`, `hospital`, `burial` |
| `src/store/useLifeStore.ts` | Zustand + `persist`, lưu ở `localStorage` khóa `human-lifecycle-universe-v2`. Công đức (karma), sinh lực, độ mặn, tài sản ảo, kế hoạch, danh hiệu, vật phẩm, án tù, dòng thời gian |
| `src/components/payment/StaticQRDonateModal.tsx` | Modal QR tĩnh dùng chung, ảnh `public/images/tpbank-qr.jpg` |
| `src/components/payment/FastTrackButton.tsx` | Nút "Đường Tắt Nhân Phẩm" mở modal QR |
| `src/components/layout/` | `LifeMetricsHeader` (chỉ số + % kế hoạch), `BehaviorNav` (menu 14 trạm, khóa khi ở tù), `StationShell` (khung chung của trạm), `JailGuard` |
| `src/components/planner/LifeRoadmapBuilder.tsx` | Lập Bản Đồ Kế Hoạch Kiếp Này, 3 gói kịch bản có sẵn |
| `src/lib/sound.ts` | Âm thanh tổng hợp bằng Web Audio API: mõ, chuông, mưa, gió, tiền xu |
| `public/legacy/temple`, `public/legacy/church` | Bản sao trang gốc Chánh Điện Online và Thánh Đường Online, chạy trong iframe ở trạm Đi Chùa và Đi Nhà Thờ |

### Đi Chùa và Đi Nhà Thờ

Hai trạm này có phần mới viết bằng React (gõ mõ, thỉnh chuông, xưng tội, cầu nguyện, nút công đức QR) và **chạy nguyên bản trang gốc** trong iframe: chánh điện 2.5D, rút quẻ, số chiều nay, lần hạt Mân Côi… Trang gốc cùng origin nên điểm của nó (`congduc` và `hoathieng` trong `localStorage`) được đọc định kỳ và cộng vào công đức chung.

Trên hosting tĩnh không có máy chủ trò chuyện, nên trang gốc chạy ở chế độ ngoại tuyến. Muốn trò chuyện chung, vẫn dùng bản Fly.io hiện có (`Dockerfile`, `fly.toml`, không bị ảnh hưởng).

Sau khi sửa trang gốc, chép lại bản sao:

```bash
npm run sync:legacy   # sourcecodes/ → public/legacy/temple, ../church/sourcecodes → public/legacy/church
```

### Thanh toán (QR tĩnh)

- Chỉ dùng một ảnh QR VietQR tĩnh: TPBank · `01955638201` · `TRAN MINH XUAN`. Không có API thanh toán.
- Nút **"Tôi đã quét mã & Chuyển khoản xong"** mở khóa ngay, app **không kiểm tra giao dịch**. Modal ghi rõ đây là ủng hộ tự nguyện, mọi thứ trong app là ảo và không hoàn lại.
- Đổi ảnh QR: thay `public/images/tpbank-qr.jpg`. Đổi thông tin tài khoản: hằng số `BANK` trong `StaticQRDonateModal.tsx`.

## Phát hành

| Nơi | Cách làm |
|---|---|
| **Vercel** | Import repo. `vercel.json` đã cấu hình: build `npm run build`, thư mục `out`. |
| **Cloudflare Pages** | Build command `npm run build`, output directory `out`, biến môi trường `NODE_VERSION=22`. |
| **GitHub Pages** | `.github/workflows/deploy.yml`. Bật một lần: Settings → Pages → Source: *GitHub Actions*, rồi thêm biến repo `DEPLOY_PAGES = true` (Settings → Secrets and variables → Actions → Variables). Workflow tự đặt `NEXT_PUBLIC_BASE_PATH=/<tên-repo>`. |

Site ở đường dẫn con (ví dụ `/pagoda`) thì build với `NEXT_PUBLIC_BASE_PATH=/pagoda`. Mọi liên kết, ảnh QR và iframe đều tự thêm tiền tố.

## Lưu ý

- Mọi tiền, điểm, danh hiệu, vật phẩm là ảo, chỉ để vui. Các trạm Bắt Đáy, Khám Bệnh, Đi Học có ghi chú "không phải lời khuyên đầu tư / tư vấn y tế / bằng giả là vi phạm pháp luật".
- Dữ liệu chỉ nằm trên trình duyệt người dùng. Xuất/nhập **Life Savefile (.json)** ở trang chủ để chuyển máy.
