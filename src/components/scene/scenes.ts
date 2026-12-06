// The 12 drawn scenes (Đi Chùa and Đi Nhà Thờ run the original 2.5D halls instead).
// Keep the player and the important props inside x 160..800: phones only show that middle band.
import type { SceneConfig, Spot } from "./Scene";
import {
  W, H, room, depth, windowPane, door, sign, plant, desk, chairBack, roundTable, bed, blanket, tree, bars, grave, rr, vgrad, type Ctx,
} from "./draw";

const spot = (x: number, y: number, horizon: number, pose: Spot["pose"], flip = false, k = 1): Spot => ({ x, y, s: depth(y, horizon) * k, pose, flip });
const grid = (ys: number[], xs: number[][], horizon: number, pose: Spot["pose"], k = 1) =>
  ys.flatMap((y, r) => xs[r].map((x) => spot(x, y, horizon, pose, x > W / 2, k)));

function stars(ctx: Ctx, n: number, seed = 1, maxY = 260) {
  let h = seed * 9973;
  const r = () => ((h = (h * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = "rgba(255,255,255,.8)";
  for (let i = 0; i < n; i++) { ctx.globalAlpha = 0.3 + r() * 0.7; ctx.fillRect(r() * W, r() * maxY, 2, 2); }
  ctx.globalAlpha = 1;
}
function cloud(ctx: Ctx, x: number, y: number, s: number, c = "rgba(255,255,255,.9)") {
  ctx.fillStyle = c;
  for (const [dx, dy, r] of [[0, 0, 30], [32, -12, 34], [66, 0, 28], [30, 10, 30]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill(); }
}
function rain(ctx: Ctx, t: number, color = "rgba(186,230,253,.45)") {
  ctx.strokeStyle = color; ctx.lineWidth = 1.5;
  for (let i = 0; i < 110; i++) {
    const x = (i * 97 + t * 260) % (W + 100) - 50, y = (i * 53 + t * 900) % H;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 18); ctx.stroke();
  }
}

/* 01 · Cổng Luân Hồi --------------------------------------------------------------- */
const RE_H = 330;
export const REINCARNATION: SceneConfig = {
  paint(ctx) {
    ctx.fillStyle = vgrad(ctx, 0, H, [[0, "#1e1b4b"], [0.55, "#4c1d95"], [1, "#831843"]]); ctx.fillRect(0, 0, W, H);
    stars(ctx, 120, 3, 300);
    // gate
    ctx.fillStyle = "#713f12"; rr(ctx, 330, 90, 40, 250, 6); ctx.fill(); rr(ctx, 590, 90, 40, 250, 6); ctx.fill();
    ctx.fillStyle = "#b45309"; rr(ctx, 300, 70, 360, 34, 8); ctx.fill(); rr(ctx, 320, 120, 320, 18, 6); ctx.fill();
    ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.moveTo(290, 72); ctx.quadraticCurveTo(480, 30, 670, 72); ctx.lineTo(670, 80); ctx.quadraticCurveTo(480, 44, 290, 80); ctx.fill();
    sign(ctx, 480, 100, "CỔNG ĐẦU THAI · LẤY SỐ THỨ TỰ", 15, "rgba(69,26,3,.9)");
    // cloud floor
    ctx.fillStyle = vgrad(ctx, RE_H, H, [[0, "#e9d5ff"], [1, "#a78bfa"]]); ctx.fillRect(0, RE_H, W, H - RE_H);
    for (let i = 0; i < 14; i++) cloud(ctx, i * 75 - 30, RE_H + 8 + (i % 3) * 6, 0.9, "rgba(255,255,255,.75)");
    // path to the gate
    ctx.fillStyle = "rgba(251,191,36,.25)"; ctx.beginPath(); ctx.moveTo(430, RE_H); ctx.lineTo(530, RE_H); ctx.lineTo(700, H); ctx.lineTo(260, H); ctx.fill();
    // judge desk
    ctx.fillStyle = "#7c2d12"; rr(ctx, 120, 300, 150, 60, 8); ctx.fill(); ctx.fillStyle = "#fbbf24"; ctx.fillRect(120, 300, 150, 8);
    sign(ctx, 195, 335, "SỔ NHÂN QUẢ", 12, "rgba(0,0,0,.5)");
  },
  animate(ctx, t) {
    // swirling portal inside the gate
    ctx.save(); ctx.translate(480, 230);
    for (let i = 0; i < 5; i++) {
      ctx.rotate(t * 0.4 + i);
      ctx.strokeStyle = `rgba(${200 + i * 10},${150 + i * 15},255,${0.5 - i * 0.07})`; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(0, 0, 90 - i * 14, 100 - i * 16, 0, 0, 4.5); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.sin(t * 3) * 0.1})`; ctx.beginPath(); ctx.arc(480, 230, 30, 0, 7); ctx.fill();
  },
  spots: [
    ...[[470, 360], [455, 395], [490, 430], [440, 470], [520, 505]].map(([x, y]) => spot(x, y, RE_H, "stand")),
    ...[[640, 420], [700, 470], [760, 520], [300, 420], [250, 480], [820, 400]].map(([x, y]) => spot(x, y, RE_H, "stand", x > 480)),
  ],
  player: spot(470, 555, RE_H, "stand"),
  entry: { x: 960, y: 600 },
  crowd: { fill: 0.75, ghost: true },
  specials: [{ name: "Phán Quan", spot: spot(195, 300, RE_H, "stand", false, 0.95), look: { outfit: "#991b1b", hair: "#111", style: 2 } }],
  lines: ["Kiếp này cho con làm con nhà giàu 🙏", "Xếp hàng 300 năm rồi đó", "Ai chen hàng vậy?", "Nghe nói sever tài phiệt hết slot rồi", "Lần này nhớ chọn cha mẹ kỹ", "Kiếp trước tôi làm việc thiện nhiều lắm"],
  emotes: ["👶", "✨", "🙏", "🍀"],
};

/* 02 · Lớp học ------------------------------------------------------------------------ */
const SC_H = 300;
export const SCHOOL: SceneConfig = {
  paint(ctx) {
    room(ctx, { horizon: SC_H, wall: ["#fef3c7", "#fde68a"], floor: ["#b45309", "#78350f"] });
    ctx.fillStyle = "#3f2a1d"; rr(ctx, 280, 60, 400, 190, 8); ctx.fill();
    ctx.fillStyle = "#14532d"; ctx.fillRect(292, 72, 376, 166);
    windowPane(ctx, 40, 80, 150, 140, ["#7dd3fc", "#e0f2fe"]); windowPane(ctx, 770, 80, 150, 140, ["#7dd3fc", "#e0f2fe"]);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(720, 40, 22, 0, 7); ctx.fill(); ctx.strokeStyle = "#111"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(720, 40); ctx.lineTo(720, 26); ctx.moveTo(720, 40); ctx.lineTo(730, 44); ctx.stroke();
    ctx.fillStyle = "#78350f"; rr(ctx, 200, 262, 120, 40, 6); ctx.fill();
    sign(ctx, 480, 30, "LỚP 12A · TIÊN HỌC LỄ, HẬU HỌC VĂN", 14, "rgba(127,29,29,.9)");
  },
  animate(ctx, t, v) {
    ctx.fillStyle = "rgba(255,255,255,.88)"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `600 26px "Be Vietnam Pro", sans-serif`; ctx.fillText(String(v.board ?? "Kiểm tra 15 phút"), 480, 130);
    ctx.font = `500 18px "Be Vietnam Pro", sans-serif`; ctx.fillText(String(v.sub ?? "Cấm quay cóp · Cấm nhìn bài bạn"), 480, 175);
    if (Math.sin(t * 2) > 0.9) { ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fillRect(300, 200, 120, 3); }
  },
  seatBack: (ctx, sp) => chairBack(ctx, sp.x, sp.y - 2, sp.s, "#92400e"),
  seatFront: (ctx, sp) => desk(ctx, sp.x, sp.y + 22 * sp.s, sp.s * 0.75, "#d6a26a"),
  spots: grid([360, 430, 510], [[260, 380, 580, 700], [210, 360, 600, 750], [160, 330, 630, 800]], SC_H, "sit"),
  player: spot(480, 520, SC_H, "sit"),
  entry: { x: 20, y: 600 },
  crowd: { fill: 0.85 },
  specials: [{ name: "Cô giáo", spot: spot(240, 300, SC_H, "stand", false, 1.05), look: { outfit: "#be185d", style: 1 } }],
  lines: ["Cô ơi em đau bụng ạ", "Ê cho chép bài với", "Hết giờ chưa vậy?", "Câu 3 chọn C hả?", "Mai kiểm tra 1 tiết đó", "Ra chơi đi căng tin không?"],
  emotes: ["✏️", "📚", "😴", "❓"],
};

/* 03 · Văn phòng ---------------------------------------------------------------------- */
const WK_H = 290;
export const WORK: SceneConfig = {
  paint(ctx) {
    room(ctx, { horizon: WK_H, wall: ["#cbd5e1", "#94a3b8"], floor: ["#475569", "#334155"], tiles: true, lines: "rgba(255,255,255,.06)" });
    for (const x of [60, 250, 440]) {
      windowPane(ctx, x, 50, 150, 170, ["#0ea5e9", "#bae6fd"], "#1e293b");
      ctx.fillStyle = "rgba(30,41,59,.55)"; for (let i = 0; i < 6; i++) ctx.fillRect(x + i * 25, 120 + (i % 3) * 25, 20, 100 - (i % 3) * 25);
    }
    door(ctx, 760, 120, 90, 170, "#e2e8f0", "🚽 TOILET");
    plant(ctx, 690, 290, 0.9);
    sign(ctx, 330, 252, "CÔNG TY TNHH DEADLINE", 14, "rgba(15,23,42,.85)", "#93c5fd");
  },
  animate(ctx, t) {
    ctx.fillStyle = `rgba(250,204,21,${0.5 + Math.sin(t * 4) * 0.5})`; ctx.beginPath(); ctx.arc(842, 112, 5, 0, 7); ctx.fill();
  },
  seatBack: (ctx, sp) => chairBack(ctx, sp.x, sp.y - 2, sp.s, "#1e293b"),
  seatFront: (ctx, sp, t, ph) => desk(ctx, sp.x, sp.y + 24 * sp.s, sp.s * 0.85, "#e7e5e4", true, Math.sin(t * 0.5 + ph) > 0.6 ? "#22c55e" : "#38bdf8"),
  spots: grid([360, 450, 540], [[180, 330, 630, 780], [140, 320, 640, 820], [110, 300, 660, 850]], WK_H, "sit"),
  player: spot(480, 470, WK_H, "sit"),
  places: { toilet: spot(805, 300, WK_H, "stand", true) },
  entry: { x: 805, y: 300 },
  crowd: { fill: 0.85, typing: true, tie: true },
  specials: [{ name: "Sếp", spot: spot(400, 312, WK_H, "stand", false, 1.05), patrol: [180, 620], tie: true, look: { outfit: "#111827", style: 0 } }],
  lines: ["Sếp đi rồi, xả hơi thôi", "Deadline là hôm qua đó", "Ai order trà sữa không?", "Họp tiếp 5 phút nữa nha", "Lương về chưa mọi người?", "File final_v7_thật_sự_final"],
  emotes: ["☕", "💻", "📧", "😮‍💨"],
};

/* 04 · Quán cà phê ------------------------------------------------------------------- */
const DT_H = 290;
const tablesDT = [[260, 380], [700, 380], [180, 500], [780, 500], [480, 420]];
export const DATING: SceneConfig = {
  paint(ctx) {
    room(ctx, { horizon: DT_H, wall: ["#7c2d12", "#9a3412"], floor: ["#a16207", "#713f12"] });
    ctx.fillStyle = "#451a03"; rr(ctx, 300, 170, 360, 120, 10); ctx.fill();
    ctx.fillStyle = "#78350f"; ctx.fillRect(300, 170, 360, 14);
    sign(ctx, 480, 110, "☕ QUÁN CÀ PHÊ TÌM NỬA KIA", 18, "rgba(28,25,23,.9)", "#fda4af");
    windowPane(ctx, 50, 70, 180, 160, ["#fb923c", "#fde68a"]); windowPane(ctx, 730, 70, 180, 160, ["#fb923c", "#fde68a"]);
    for (const [x, y] of tablesDT) roundTable(ctx, x, y, depth(y, DT_H) * 0.75, "#fff7ed");
  },
  animate(ctx, t) {
    for (let i = 0; i < 18; i++) {
      const x = 40 + i * 50, y = 30 + Math.sin(i * 0.9) * 12;
      ctx.fillStyle = `rgba(253,224,71,${0.45 + 0.4 * Math.sin(t * 3 + i)})`; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < 18; i++) ctx.lineTo(40 + i * 50, 30 + Math.sin(i * 0.9) * 12); ctx.stroke();
  },
  seatBack: (ctx, sp) => chairBack(ctx, sp.x, sp.y - 2, sp.s, "#7f1d1d"),
  spots: tablesDT.filter((_, i) => i !== 4).flatMap(([x, y]) => [spot(x - 60, y + 8, DT_H, "sit"), spot(x + 60, y + 8, DT_H, "sit", true)]),
  player: spot(420, 440, DT_H, "sit"),
  entry: { x: 960, y: 560 },
  crowd: { fill: 0.8 },
  specials: [{ name: "Barista", spot: spot(480, 290, DT_H, "stand", false, 0.95), look: { outfit: "#166534" } }],
  lines: ["Anh có hay đi cà phê không?", "Em thích mèo hay chó?", "Cho em xin info nha", "Hôm nay trời đẹp ghê", "Ủa sao ngoài đời khác ảnh vậy?", "Mình đi xem phim không?"],
  emotes: ["❤️", "🥰", "☕", "🌹", "🚩"],
};

/* 05 · Tiệc cưới -------------------------------------------------------------------- */
const WD_H = 280;
const tablesWD = [[220, 390], [740, 390], [160, 520], [800, 520], [480, 560]];
export const EX_WEDDING: SceneConfig = {
  paint(ctx) {
    room(ctx, { horizon: WD_H, wall: ["#fce7f3", "#fbcfe8"], floor: ["#f5d0fe", "#c084fc"], tiles: true, lines: "rgba(255,255,255,.25)" });
    ctx.fillStyle = "#9d174d"; rr(ctx, 290, 230, 380, 60, 6); ctx.fill();
    ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(480, 150, 110, Math.PI, 0); ctx.lineTo(590, 230); ctx.lineTo(370, 230); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fce7f3"; ctx.beginPath(); ctx.arc(480, 156, 96, Math.PI, 0); ctx.lineTo(576, 230); ctx.lineTo(384, 230); ctx.closePath(); ctx.fill();
    for (const x of [60, 820]) { ctx.fillStyle = "#f472b6"; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + 40, 60 + k * 40, 22, 0, 7); ctx.fill(); } }
    for (const [x, y] of tablesWD) roundTable(ctx, x, y, depth(y, WD_H) * 0.8, "#fff1f2");
  },
  animate(ctx, t, v) {
    sign(ctx, 480, 70, `LỄ THÀNH HÔN · ${String(v.couple ?? "Cô dâu ❤ Chú rể")}`, 18, "rgba(131,24,67,.92)", "#fde68a");
    for (let i = 0; i < 12; i++) {
      const x = (i * 83 + t * 30) % W, y = (i * 47 + t * 50) % 280;
      ctx.fillStyle = ["#f472b6", "#fde68a", "#fff"][i % 3]; ctx.fillRect(x, y, 6, 6);
    }
  },
  seatBack: (ctx, sp) => chairBack(ctx, sp.x, sp.y - 2, sp.s, "#be185d"),
  spots: tablesWD.filter((_, i) => i !== 4).flatMap(([x, y]) => [spot(x - 70, y + 6, WD_H, "sit"), spot(x + 70, y + 6, WD_H, "sit", true), spot(x, y - 18, WD_H, "sit")]),
  player: spot(410, 565, WD_H, "sit"),
  entry: { x: 0, y: 600 },
  crowd: { fill: 0.85 },
  specials: [
    { name: "Cô dâu", spot: spot(445, 262, WD_H, "stand", false, 1.0), look: { outfit: "#f8fafc", style: 1 } },
    { name: "Chú rể", spot: spot(515, 262, WD_H, "stand", true, 1.0), look: { outfit: "#111827", style: 0 }, tie: true },
  ],
  lines: ["Cô dâu đẹp quá trời", "Ủa đây là người yêu cũ của ai vậy?", "Một hai ba dzô!", "Mừng bao nhiêu là vừa nhỉ?", "Món gà ngon ghê", "Nhạc đám cưới hay quá"],
  emotes: ["🥂", "🎉", "💐", "🧧"],
};

/* 06 · Tòa án ----------------------------------------------------------------------- */
const DV_H = 300;
export const DIVORCE: SceneConfig = {
  paint(ctx) {
    room(ctx, { horizon: DV_H, wall: ["#57351f", "#3b2414"], floor: ["#78350f", "#451a03"] });
    for (let i = 0; i < 8; i++) { ctx.fillStyle = "rgba(0,0,0,.15)"; ctx.fillRect(i * 120 + 10, 0, 6, DV_H); }
    ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(480, 70, 40, 0, 7); ctx.fill(); ctx.fillStyle = "#92400e"; ctx.font = "40px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("⚖", 480, 72);
    ctx.fillStyle = "#292524"; rr(ctx, 330, 210, 300, 100, 8); ctx.fill(); ctx.fillStyle = "#57534e"; ctx.fillRect(330, 210, 300, 10);
    sign(ctx, 480, 255, "TÒA ÁN NHÂN DÂN · HÔN NHÂN GIA ĐÌNH", 13, "rgba(0,0,0,.6)");
    for (const x of [170, 790]) { ctx.fillStyle = "#713f12"; rr(ctx, x - 90, 360, 180, 40, 6); ctx.fill(); }
    for (const y of [470, 540]) { ctx.fillStyle = "#5b3b25"; rr(ctx, 60, y - 30, 840, 22, 6); ctx.fill(); }
  },
  seatBack: undefined,
  spots: [
    ...[100, 200, 300, 660, 760, 860].map((x) => spot(x, 470, DV_H, "sit", x > 480)),
    ...[140, 260, 380, 580, 700, 820].map((x) => spot(x, 545, DV_H, "sit", x > 480)),
    spot(760, 360, DV_H, "stand", true),
  ],
  player: spot(220, 365, DV_H, "stand"),
  entry: { x: 960, y: 600 },
  crowd: { fill: 0.75 },
  specials: [{ name: "Thẩm phán", spot: spot(480, 220, DV_H, "stand", false, 1.0), look: { outfit: "#111", style: 0 } }],
  lines: ["Con mèo phải về với tôi!", "Phản đối!", "Nồi cơm điện là mẹ tôi mua", "Trật tự trong phòng xử!", "Chia đôi luôn cái Wi-Fi", "Netflix là tài khoản của tôi"],
  emotes: ["⚖️", "😤", "🐈", "🏠"],
};

/* 07 · Sàn chứng khoán ------------------------------------------------------------- */
const IV_H = 290;
export const INVEST: SceneConfig = {
  paint(ctx) {
    room(ctx, { horizon: IV_H, wall: ["#0f172a", "#1e293b"], floor: ["#1e293b", "#0f172a"], tiles: true, lines: "rgba(56,189,248,.08)" });
    ctx.fillStyle = "#020617"; rr(ctx, 170, 30, 620, 230, 10); ctx.fill();
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 4; ctx.strokeRect(170, 30, 620, 230);
  },
  animate(ctx, t, v) {
    const data = (v.prices as number[] | undefined) ?? [];
    ctx.strokeStyle = "rgba(51,65,85,.6)"; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(180, 40 + i * 40); ctx.lineTo(780, 40 + i * 40); ctx.stroke(); }
    if (data.length > 1) {
      const min = Math.min(...data), max = Math.max(...data), span = max - min || 1, up = data[data.length - 1] >= data[0];
      ctx.strokeStyle = up ? "#34d399" : "#f43f5e"; ctx.lineWidth = 3; ctx.beginPath();
      data.forEach((p, i) => { const x = 185 + (i / (data.length - 1)) * 590, y = 220 - ((p - min) / span) * 160; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.stroke();
      sign(ctx, 260, 58, `ẢO ${data[data.length - 1].toFixed(2)}`, 15, "rgba(2,6,23,.9)", up ? "#34d399" : "#f43f5e");
    }
    // ticker
    ctx.fillStyle = "#020617"; ctx.fillRect(0, 262, W, 26);
    ctx.font = `700 15px "Be Vietnam Pro", sans-serif`; ctx.textBaseline = "middle"; ctx.textAlign = "left";
    const tape = "ẢO ▲2.1%   BÁNH ▼0.8%   TRÀSỮA ▲5.2%   GÀ ▼3.3%   CÁMẬP ▲9.9%   ĐỈNH ▼6.6%   ĐÁY ▲1.1%   ";
    const off = -(t * 80) % 900;
    for (let k = 0; k < 3; k++) { ctx.fillStyle = "#fbbf24"; ctx.fillText(tape, off + k * 900, 275); }
  },
  seatBack: (ctx, sp) => chairBack(ctx, sp.x, sp.y - 2, sp.s, "#111827"),
  seatFront: (ctx, sp, t, ph) => desk(ctx, sp.x, sp.y + 24 * sp.s, sp.s * 0.85, "#334155", true, Math.sin(t * 1.3 + ph) > 0 ? "#16a34a" : "#dc2626"),
  spots: grid([380, 470, 555], [[170, 320, 640, 790], [130, 300, 660, 830], [100, 290, 670, 860]], IV_H, "sit"),
  player: spot(480, 480, IV_H, "sit"),
  entry: { x: 960, y: 600 },
  crowd: { fill: 0.9, typing: true },
  lines: ["Bắt đáy thôi anh em!", "Đu đỉnh rồi 😭", "Về bờ chưa mọi người?", "Tín hiệu đẹp đấy", "Cắt lỗ hay gồng tiếp?", "Hôm nay cá mập đi đâu rồi"],
  emotes: ["📈", "📉", "💸", "🚀", "😱"],
};

/* 08 · Trại giam ------------------------------------------------------------------- */
const PR_H = 320;
export const PRISON: SceneConfig = {
  paint(ctx) {
    room(ctx, { horizon: PR_H, wall: ["#57534e", "#44403c"], floor: ["#78716c", "#57534e"], tiles: true });
    for (let i = 0; i < 4; i++) {
      const x = 40 + i * 225;
      ctx.fillStyle = "#292524"; ctx.fillRect(x, 60, 200, PR_H - 60);
      ctx.fillStyle = "#3f3a36"; rr(ctx, x + 20, 250, 110, 26, 4); ctx.fill();
      sign(ctx, x + 100, 44, `PHÒNG ${String(i + 11)}`, 12, "rgba(0,0,0,.6)");
    }
    windowPane(ctx, 430, 80, 100, 50, ["#94a3b8", "#cbd5e1"], "#1c1917");
  },
  overlay(ctx, t, v) {
    for (let i = 0; i < 4; i++) bars(ctx, 40 + i * 225, 60, 200, PR_H - 58, 7);
    if (v.jailed) { ctx.fillStyle = "rgba(0,0,0,.15)"; ctx.fillRect(0, 0, W, H); bars(ctx, 0, 0, W, H, 14); }
  },
  spots: [
    ...[100, 300, 560, 780].map((x, i) => spot(x, 300, PR_H, i % 2 ? "sit" : "stand", i > 1, 0.95)),
    ...[180, 360, 640, 840].map((x, i) => spot(x, 312, PR_H, i % 2 ? "stand" : "sit", i > 1, 0.95)),
  ],
  player: spot(480, 470, PR_H, "stand"),
  entry: { x: 480, y: 330 },
  crowd: { fill: 0.75, stripes: true },
  playerDress: true,
  specials: [{ name: "Quản giáo", spot: spot(480, 400, PR_H, "stand", false, 1.0), patrol: [180, 780], look: { outfit: "#365314" } }],
  lines: ["Anh vào vì tội gì vậy?", "Còn 300 ngày nữa thôi", "Cơm hôm nay có trứng", "Ra tù làm lại cuộc đời", "Nhớ nhà quá", "Học nghề may cũng vui"],
  emotes: ["⛓️", "🍚", "📅", "😔"],
};

/* 11 · Rừng chữa lành -------------------------------------------------------------- */
const HL_H = 330;
export const HEALING: SceneConfig = {
  paint(ctx) {
    ctx.fillStyle = vgrad(ctx, 0, HL_H, [[0, "#1e3a8a"], [0.6, "#7c3aed"], [1, "#f97316"]]); ctx.fillRect(0, 0, W, HL_H);
    stars(ctx, 60, 7, 160);
    ctx.fillStyle = "#312e81"; ctx.beginPath(); ctx.moveTo(0, HL_H); ctx.lineTo(180, 150); ctx.lineTo(360, HL_H); ctx.moveTo(260, HL_H); ctx.lineTo(520, 120); ctx.lineTo(780, HL_H); ctx.moveTo(640, HL_H); ctx.lineTo(840, 170); ctx.lineTo(W, HL_H); ctx.fill();
    ctx.fillStyle = vgrad(ctx, HL_H, H, [[0, "#14532d"], [1, "#052e16"]]); ctx.fillRect(0, HL_H, W, H - HL_H);
    for (const [x, y, s] of [[40, 360, 1.1], [130, 340, 0.9], [860, 350, 1.1], [930, 380, 1.2], [760, 335, 0.8], [210, 335, 0.7]]) tree(ctx, x, y, s, true);
    for (const [x, c] of [[250, "#f59e0b"], [710, "#0ea5e9"]] as const) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - 60, 400); ctx.lineTo(x, 320); ctx.lineTo(x + 60, 400); ctx.fill(); ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.moveTo(x - 12, 400); ctx.lineTo(x, 360); ctx.lineTo(x + 12, 400); ctx.fill(); }
    ctx.fillStyle = "#57534e"; ctx.beginPath(); ctx.ellipse(480, 470, 50, 14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#78350f"; rr(ctx, 450, 452, 60, 12, 4); ctx.fill();
  },
  animate(ctx, t) {
    for (let i = 0; i < 7; i++) {
      const k = (t * 1.6 + i * 0.37) % 1;
      ctx.fillStyle = `rgba(${255},${120 + i * 15},0,${0.85 - k * 0.8})`;
      ctx.beginPath(); ctx.ellipse(480 + Math.sin(t * 5 + i) * 10 * k, 455 - k * 70, 16 * (1 - k) + 4, 22 * (1 - k) + 4, 0, 0, 7); ctx.fill();
    }
    const g = ctx.createRadialGradient(480, 450, 10, 480, 450, 220); g.addColorStop(0, "rgba(251,146,60,.28)"); g.addColorStop(1, "rgba(251,146,60,0)"); ctx.fillStyle = g; ctx.fillRect(260, 230, 440, 370);
    for (let i = 0; i < 14; i++) { ctx.fillStyle = `rgba(253,224,71,${0.5 + 0.5 * Math.sin(t * 2 + i * 1.7)})`; ctx.beginPath(); ctx.arc((i * 131 + Math.sin(t * 0.6 + i) * 30) % W, 340 + ((i * 67) % 180) + Math.cos(t + i) * 10, 2.5, 0, 7); ctx.fill(); }
  },
  overlay(ctx, t, v) { if (v.rain) { ctx.fillStyle = "rgba(15,23,42,.25)"; ctx.fillRect(0, 0, W, H); rain(ctx, t); } },
  spots: [[340, 460], [620, 460], [380, 530], [580, 530], [300, 400], [660, 400], [200, 470], [760, 480]].map(([x, y]) => spot(x, y, HL_H, "sit", x > 480)),
  player: spot(480, 545, HL_H, "sit"),
  entry: { x: 0, y: 560 },
  crowd: { fill: 0.75 },
  lines: ["Không khí trong lành ghê", "Tắt điện thoại đi mọi người", "Nghe tiếng suối không?", "Chữa lành xong mai lại đi làm 😮‍💨", "Ai nướng khoai không?", "Hít thở sâu nào"],
  emotes: ["🌿", "🔥", "🍠", "✨"],
};

/* 12 · Phòng ngủ ------------------------------------------------------------------- */
const SL_H = 280;
const beds = [[230, 360], [730, 360], [170, 470], [790, 470], [480, 560], [480, 400]];
export const SLEEP: SceneConfig = {
  paint(ctx) {
    room(ctx, { horizon: SL_H, wall: ["#1e1b4b", "#312e81"], floor: ["#3730a3", "#1e1b4b"], lines: "rgba(255,255,255,.05)" });
    windowPane(ctx, 400, 50, 160, 150, ["#0b1026", "#1e3a8a"], "#0f0d2a");
    ctx.fillStyle = "#fef9c3"; ctx.beginPath(); ctx.arc(510, 95, 24, 0, 7); ctx.fill(); ctx.fillStyle = "#0b1026"; ctx.beginPath(); ctx.arc(520, 88, 22, 0, 7); ctx.fill();
    ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(120, 120, 8, 0, 7); ctx.fill();
    sign(ctx, 160, 60, "PHÒNG NGỦ TẬP THỂ · GIỮ YÊN LẶNG", 12, "rgba(0,0,0,.5)", "#c7d2fe");
  },
  animate(ctx, t) {
    stars(ctx, 0);
    ctx.fillStyle = `rgba(254,240,138,${0.05 + 0.04 * Math.sin(t)})`; ctx.fillRect(0, 0, W, H);
  },
  seatBack: (ctx, sp) => bed(ctx, sp.x + 20 * sp.s, sp.y, sp.s * 0.9),
  seatFront: (ctx, sp, t, ph) => blanket(ctx, sp.x + 20 * sp.s, sp.y, sp.s * 0.9, ["#6366f1", "#ec4899", "#14b8a6", "#f59e0b"][Math.floor(ph * 10) % 4], t, ph),
  spots: beds.map(([x, y]) => ({ x: x - 50 * depth(y, SL_H) * 0.9, y, s: depth(y, SL_H), pose: "lie" as const })),
  player: { x: 480 - 50 * depth(560, SL_H) * 0.9, y: 560, s: depth(560, SL_H), pose: "lie" },
  entry: { x: 960, y: 600 },
  crowd: { fill: 0.8 },
  lines: ["Zzz…", "Ai ngáy to vậy trời", "Mai 6 giờ dậy rồi…", "Mơ thấy rụng răng 😱", "Đếm tới con cừu thứ 1000 rồi", "Tắt đèn giùm cái"],
  emotes: ["💤", "😴", "🌙", "🐑"],
};

/* 13 · Bệnh viện ------------------------------------------------------------------- */
const HP_H = 290;
export const HOSPITAL: SceneConfig = {
  paint(ctx) {
    room(ctx, { horizon: HP_H, wall: ["#ccfbf1", "#99f6e4"], floor: ["#e2e8f0", "#94a3b8"], tiles: true, lines: "rgba(15,23,42,.08)" });
    ctx.fillStyle = "#0f766e"; rr(ctx, 360, 40, 240, 90, 10); ctx.fill();
    ctx.fillStyle = "#ef4444"; ctx.fillRect(110, 60, 16, 50); ctx.fillRect(93, 77, 50, 16);
    door(ctx, 760, 110, 100, 180, "#f8fafc", "PHÒNG KHÁM 1");
    ctx.fillStyle = "#f1f5f9"; rr(ctx, 150, 220, 180, 70, 8); ctx.fill(); ctx.fillStyle = "#0d9488"; ctx.fillRect(150, 220, 180, 10);
    sign(ctx, 240, 255, "TIẾP NHẬN", 13, "rgba(15,118,110,.9)", "#fff");
    for (const y of [400, 480, 560]) { ctx.fillStyle = "#0d9488"; rr(ctx, 120, y - 40, 720, 14, 6); ctx.fill(); }
  },
  animate(ctx, t, v) {
    ctx.fillStyle = "#042f2e"; ctx.fillRect(372, 52, 216, 66);
    ctx.fillStyle = Math.sin(t * 4) > -0.6 ? "#fde047" : "#a16207"; ctx.font = `800 30px "Be Vietnam Pro", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(`MỜI SỐ ${String(v.number ?? 27)}`, 480, 86);
  },
  spots: [400, 480, 560].flatMap((y) => [170, 290, 410, 550, 670, 790].map((x) => spot(x, y, HP_H, "sit", x > 480))),
  player: spot(480, 575, HP_H, "sit"),
  entry: { x: 810, y: 295 },
  crowd: { fill: 0.6 },
  specials: [{ name: "Y tá", spot: spot(240, 290, HP_H, "stand", false, 1.0), gown: true, look: { style: 2 } }],
  lines: ["Bao giờ tới lượt tôi?", "Hắt xì!", "Bác sĩ Google bảo tôi còn 3 ngày", "Cho tôi xin số khám", "Uống nước ấm là khỏi", "Chờ 3 tiếng rồi đó"],
  emotes: ["🤧", "🤒", "💊", "🩺"],
};

/* 14 · Nghĩa trang view biển ------------------------------------------------------- */
const BR_H = 300;
const gravesBR = [[200, 360], [330, 360], [630, 360], [760, 360], [150, 450], [300, 450], [660, 450], [810, 450], [240, 545], [720, 545]];
export const BURIAL: SceneConfig = {
  paint(ctx) {
    ctx.fillStyle = vgrad(ctx, 0, BR_H, [[0, "#312e81"], [0.6, "#c026d3"], [1, "#fb923c"]]); ctx.fillRect(0, 0, W, BR_H);
    ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(480, 220, 46, 0, 7); ctx.fill();
    ctx.fillStyle = vgrad(ctx, 210, BR_H, [[0, "#1d4ed8"], [1, "#1e3a8a"]]); ctx.fillRect(0, 222, W, BR_H - 222);
    ctx.fillStyle = vgrad(ctx, BR_H, H, [[0, "#4d7c0f"], [1, "#1a2e05"]]); ctx.beginPath(); ctx.moveTo(0, BR_H + 10); ctx.quadraticCurveTo(480, BR_H - 30, W, BR_H + 10); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    ctx.fillStyle = "rgba(253,230,138,.25)"; ctx.beginPath(); ctx.moveTo(440, BR_H); ctx.lineTo(520, BR_H); ctx.lineTo(600, H); ctx.lineTo(360, H); ctx.fill();
    for (const [x, y] of gravesBR) grave(ctx, x, y, depth(y, BR_H) * 0.9, y === 360);
    tree(ctx, 60, 380, 1.2, true); tree(ctx, 905, 400, 1.3, true);
    sign(ctx, 480, 160, "NGHĨA TRANG VIEW BIỂN · AN NGHỈ 5 SAO", 15, "rgba(30,27,75,.85)");
  },
  animate(ctx, t) {
    for (const [x, y] of gravesBR) {
      for (let k = 0; k < 3; k++) {
        const a = (t * 0.4 + k * 0.33 + x * 0.001) % 1, s = depth(y, BR_H) * 0.9;
        ctx.fillStyle = `rgba(226,232,240,${0.35 * (1 - a)})`; ctx.beginPath(); ctx.arc(x + 30 * s + Math.sin(a * 6 + x) * 6, y - 20 * s - a * 50, 3 + a * 6, 0, 7); ctx.fill();
      }
    }
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const y = 235 + i * 11, off = (t * 20 * (i + 1)) % 120; ctx.beginPath(); for (let x = -120 + off; x < W; x += 120) { ctx.moveTo(x, y); ctx.lineTo(x + 40, y); } ctx.stroke(); }
  },
  spots: gravesBR.map(([x, y]) => spot(x + 60 * depth(y, BR_H), y + 14, BR_H, "stand", x > 480)),
  player: spot(480, 520, BR_H, "stand"),
  entry: { x: 480, y: 600 },
  crowd: { fill: 0.6 },
  lines: ["Ông ơi, cháu thăm ông đây", "Lô này view đẹp ghê", "Thắp nén nhang cho ấm", "Kiếp sau mình lại gặp nhau", "Gió biển mát quá", "Cỏ mọc cao rồi, phải dọn thôi"],
  emotes: ["🕯️", "🙏", "🌼", "💨"],
};

export const SCENE_W = W;
