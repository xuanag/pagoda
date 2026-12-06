import {
  Baby, GraduationCap, Briefcase, Heart, PartyPopper, HeartCrack, TrendingUp, Grid3x3,
  Flower2, Church, TreePine, Moon, Stethoscope, Landmark, type LucideIcon,
} from "lucide-react";

export const STATION_IDS = [
  "reincarnation", "school", "work", "dating", "ex-wedding", "divorce", "invest",
  "prison", "temple", "church", "healing", "sleep", "hospital", "burial",
] as const;
export type StationId = (typeof STATION_IDS)[number];

export interface Station {
  id: StationId;
  no: number;
  name: string;      // "Đi Đầu Thai"
  short: string;     // label in the nav
  tagline: string;
  icon: LucideIcon;
  href: string;
}

export const STATIONS: Station[] = [
  { id: "reincarnation", no: 1, name: "Đi Đầu Thai", short: "Đầu Thai", tagline: "Quay vòng nhân phẩm, chọn sever xuất thân.", icon: Baby, href: "/reincarnation/" },
  { id: "school", no: 2, name: "Đi Học", short: "Đi Học", tagline: "Trắc nghiệm sống còn, đếm ngược từng tiết.", icon: GraduationCap, href: "/school/" },
  { id: "work", no: 3, name: "Đi Làm", short: "Đi Làm", tagline: "Lương toilet, phím Boss Key, mơ ghế sếp.", icon: Briefcase, href: "/work/" },
  { id: "dating", no: 4, name: "Đi Tán Tỉnh", short: "Tán Tỉnh", tagline: "Quẹt hồ sơ, soi Red Flag, tìm nửa kia.", icon: Heart, href: "/dating/" },
  { id: "ex-wedding", no: 5, name: "Đi Đám Cưới NYC", short: "Cưới NYC", tagline: "Người yêu cũ lên xe hoa, bạn lên… phong bì.", icon: PartyPopper, href: "/ex-wedding/" },
  { id: "divorce", no: 6, name: "Đi Ly Hôn", short: "Ly Hôn", tagline: "Chia tài sản: nhà, xe, và quyền nuôi con mèo.", icon: HeartCrack, href: "/divorce/" },
  { id: "invest", no: 7, name: "Đi Bắt Đáy", short: "Bắt Đáy", tagline: "Đu đỉnh, bắt dao rơi, khấn tổ nghề.", icon: TrendingUp, href: "/invest/" },
  { id: "prison", no: 8, name: "Đi Tù", short: "Đi Tù", tagline: "Song sắt khóa cả app. Đếm ngày trên tường.", icon: Grid3x3, href: "/prison/" },
  { id: "temple", no: 9, name: "Đi Chùa", short: "Đi Chùa", tagline: "Gõ mõ tích công đức, vào chánh điện an tọa.", icon: Flower2, href: "/temple/" },
  { id: "church", no: 10, name: "Đi Nhà Thờ", short: "Nhà Thờ", tagline: "Xưng tội, cầu nguyện, vào thánh đường.", icon: Church, href: "/church/" },
  { id: "healing", no: 11, name: "Đi Chữa Lành", short: "Chữa Lành", tagline: "Bỏ phố về rừng, nghe mưa, thở chậm.", icon: TreePine, href: "/healing/" },
  { id: "sleep", no: 12, name: "Đi Ngủ", short: "Đi Ngủ", tagline: "Chu kỳ 90 phút, đếm cừu, giải mã giấc mơ.", icon: Moon, href: "/sleep/" },
  { id: "hospital", no: 13, name: "Đi Khám Bệnh", short: "Khám Bệnh", tagline: "Bác sĩ Google phán, bạn hoảng.", icon: Stethoscope, href: "/hospital/" },
  { id: "burial", no: 14, name: "Suất Chôn", short: "Suất Chôn", tagline: "Chọn lô đất, viết di chúc số, khép lại kiếp này.", icon: Landmark, href: "/burial/" },
];

export const stationById = (id: StationId) => STATIONS.find((s) => s.id === id)!;

export const PRESETS: { id: string; name: string; desc: string; route: StationId[] }[] = [
  {
    id: "con-nha-nguoi-ta",
    name: "Con Nhà Người Ta",
    desc: "Học giỏi → Làm sếp → Cưới vợ giàu → Nghĩa trang 5 sao.",
    route: ["reincarnation", "school", "work", "dating", "burial"],
  },
  {
    id: "chien-than-bat-on",
    name: "Chiến Thần Bất Ổn",
    desc: "Trốn học → Đu đỉnh → Đi tù → Đi chùa sám hối → Hỏa táng.",
    route: ["reincarnation", "school", "invest", "prison", "temple", "burial"],
  },
  {
    id: "toc-do-anh-sang",
    name: "Tốc Độ Ánh Sáng",
    desc: "Đầu thai xong nhảy thẳng tới Suất Chôn.",
    route: ["reincarnation", "burial"],
  },
];
