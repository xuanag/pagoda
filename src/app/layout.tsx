import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { LifeMetricsHeader } from "@/components/layout/LifeMetricsHeader";
import { BehaviorNav } from "@/components/layout/BehaviorNav";
import { StaticQRDonateModal } from "@/components/payment/StaticQRDonateModal";
import { Toast } from "@/components/layout/Toast";
import { JailGuard } from "@/components/layout/JailGuard";

const font = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Vòng Đời 14 Trạm",
  description: "Hệ sinh thái vòng đời con người 14 trạm: từ Đầu Thai, Đi Học, Đi Làm… tới Đi Chùa, Đi Nhà Thờ và Suất Chôn. Lập kế hoạch cuộc đời, chơi vui, dữ liệu lưu trên máy bạn.",
};

export const viewport: Viewport = {
  themeColor: "#0c0a09",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${font.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <LifeMetricsHeader />
        <BehaviorNav />
        {children}
        <footer className="mx-auto w-full max-w-6xl px-4 pb-8 pt-4 text-center text-xs text-stone-500">
          Mọi tiền, điểm, danh hiệu, vật phẩm trong app đều là ảo, chỉ để vui. Dữ liệu chỉ lưu trên trình duyệt của bạn.
        </footer>
        <StaticQRDonateModal />
        <Toast />
        <JailGuard />
      </body>
    </html>
  );
}
