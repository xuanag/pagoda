// Canvas drawing kit for the 2.5D station scenes. Everything is drawn with code (no image files).
// Scene space is W x H; the floor recedes towards HORIZON, people scale with depth.

export const W = 960, H = 600;
export type Ctx = CanvasRenderingContext2D;

export interface Look { skin: string; hair: string; style: 0 | 1 | 2 | 3; outfit: string; pants: string }

const SKINS = ["#f1c9a5", "#e8b48f", "#d39b72", "#b97b52", "#f6d7bd"];
const HAIRS = ["#1c1410", "#2b1d16", "#4a2f1f", "#6b4428", "#111111", "#7a5230"];
const OUTFITS = ["#2563eb", "#dc2626", "#16a34a", "#9333ea", "#ea580c", "#0891b2", "#db2777", "#ca8a04", "#475569", "#f8fafc"];
const PANTS = ["#1e293b", "#334155", "#3f2a1d", "#1f2937", "#475569"];

/** Same name, same look: the crowd stays recognisable between visits. */
export function lookFor(seed: string, outfit?: string): Look {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r = (n: number) => { h = Math.imul(h ^ (h >>> 13), 1274126177); return Math.abs(h) % n; };
  return { skin: SKINS[r(SKINS.length)], hair: HAIRS[r(HAIRS.length)], style: r(4) as Look["style"], outfit: outfit ?? OUTFITS[r(OUTFITS.length)], pants: PANTS[r(PANTS.length)] };
}

/** The visitor's own avatar presets (picked at the Đầu Thai station). */
export const PLAYER_LOOKS: Look[] = [
  { skin: "#f1c9a5", hair: "#1c1410", style: 0, outfit: "#f59e0b", pants: "#1e293b" },
  { skin: "#f6d7bd", hair: "#2b1d16", style: 1, outfit: "#ec4899", pants: "#334155" },
  { skin: "#d39b72", hair: "#111111", style: 3, outfit: "#22c55e", pants: "#1f2937" },
  { skin: "#e8b48f", hair: "#4a2f1f", style: 2, outfit: "#8b5cf6", pants: "#3f2a1d" },
];

export function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

export function vgrad(ctx: Ctx, y0: number, y1: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

/** Back wall + perspective floor. */
export function room(ctx: Ctx, o: { horizon: number; wall: [string, string]; floor: [string, string]; lines?: string; tiles?: boolean }) {
  ctx.fillStyle = vgrad(ctx, 0, o.horizon, [[0, o.wall[0]], [1, o.wall[1]]]);
  ctx.fillRect(0, 0, W, o.horizon);
  ctx.fillStyle = vgrad(ctx, o.horizon, H, [[0, o.floor[0]], [1, o.floor[1]]]);
  ctx.fillRect(0, o.horizon, W, H - o.horizon);
  // skirting
  ctx.fillStyle = "rgba(0,0,0,.25)";
  ctx.fillRect(0, o.horizon - 6, W, 6);
  ctx.strokeStyle = o.lines ?? "rgba(0,0,0,.18)";
  ctx.lineWidth = 1.5;
  const vx = W / 2, vy = o.horizon - 260;
  for (let i = -12; i <= 12; i++) {
    const xb = W / 2 + i * 90;
    const t = (o.horizon - vy) / (H - vy);
    ctx.beginPath(); ctx.moveTo(vx + (xb - vx) * t, o.horizon); ctx.lineTo(xb, H); ctx.stroke();
  }
  if (o.tiles) {
    for (let k = 1; k < 9; k++) {
      const y = o.horizon + (H - o.horizon) * Math.pow(k / 9, 1.6);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
  }
}

/** Depth scale for a point on the floor. */
export const depth = (y: number, horizon: number, near = 1.05, far = 0.55) => far + ((y - horizon) / (H - horizon)) * (near - far);

export function windowPane(ctx: Ctx, x: number, y: number, w: number, h: number, sky: [string, string], frame = "#3b2a1e") {
  ctx.fillStyle = frame; rr(ctx, x - 6, y - 6, w + 12, h + 12, 6); ctx.fill();
  ctx.fillStyle = vgrad(ctx, y, y + h, [[0, sky[0]], [1, sky[1]]]); ctx.fillRect(x, y, w, h);
  ctx.fillStyle = frame; ctx.fillRect(x + w / 2 - 3, y, 6, h); ctx.fillRect(x, y + h / 2 - 3, w, 6);
  ctx.fillStyle = "rgba(255,255,255,.12)";
  ctx.beginPath(); ctx.moveTo(x + 8, y + h - 8); ctx.lineTo(x + w * 0.4, y + 8); ctx.lineTo(x + w * 0.55, y + 8); ctx.lineTo(x + 20, y + h - 8); ctx.fill();
}

export function door(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, label?: string) {
  ctx.fillStyle = "rgba(0,0,0,.35)"; rr(ctx, x - 5, y - 5, w + 10, h + 5, 6); ctx.fill();
  ctx.fillStyle = color; rr(ctx, x, y, w, h, 4); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 2; ctx.strokeRect(x + 10, y + 12, w - 20, h * 0.38); ctx.strokeRect(x + 10, y + h * 0.5 + 4, w - 20, h * 0.42);
  ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(x + w - 14, y + h * 0.52, 4, 0, 7); ctx.fill();
  if (label) sign(ctx, x + w / 2, y - 18, label, 14);
}

export function sign(ctx: Ctx, x: number, y: number, text: string, size = 16, bg = "rgba(15,10,8,.85)", fg = "#fde68a") {
  ctx.font = `700 ${size}px "Be Vietnam Pro", system-ui, sans-serif`;
  const w = ctx.measureText(text).width + size * 1.2, h = size * 1.7;
  ctx.fillStyle = bg; rr(ctx, x - w / 2, y - h / 2, w, h, h / 2.6); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, x, y + 1);
}

export function plant(ctx: Ctx, x: number, y: number, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "#7c4a2d"; rr(ctx, -16, -30, 32, 30, 5); ctx.fill();
  ctx.fillStyle = "#15803d";
  for (const [dx, dy, r] of [[-12, -46, 14], [10, -50, 15], [0, -64, 15], [-4, -40, 12]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); }
  ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.beginPath(); ctx.arc(-2, -66, 7, 0, 7); ctx.fill();
  ctx.restore();
}

export function desk(ctx: Ctx, x: number, y: number, s: number, top = "#b08158", monitor = false, screen = "#38bdf8") {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(0, 6, 70, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#5b3b25"; ctx.fillRect(-58, -40, 8, 44); ctx.fillRect(50, -40, 8, 44);
  ctx.fillStyle = top; rr(ctx, -66, -52, 132, 16, 4); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(-66, -38, 132, 4);
  if (monitor) {
    ctx.fillStyle = "#111827"; rr(ctx, -30, -100, 60, 40, 4); ctx.fill();
    ctx.fillStyle = screen; ctx.fillRect(-26, -96, 52, 32);
    ctx.fillStyle = "#111827"; ctx.fillRect(-4, -60, 8, 8);
  }
  ctx.restore();
}

export function chairBack(ctx: Ctx, x: number, y: number, s: number, color = "#7c2d12") {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = color; rr(ctx, -24, -64, 48, 40, 8); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(-20, -24, 40, 6);
  ctx.restore();
}

export function roundTable(ctx: Ctx, x: number, y: number, s: number, cloth = "#fef3c7") {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(0, 10, 70, 14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = cloth; ctx.beginPath(); ctx.ellipse(0, -30, 66, 20, 0, 0, 7); ctx.fill();
  ctx.fillRect(-66, -30, 132, 30);
  ctx.beginPath(); ctx.ellipse(0, 0, 66, 12, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.08)"; ctx.fillRect(-66, -20, 132, 22);
  ctx.restore();
}

export function bed(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(0, 8, 96, 14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#6b4226"; rr(ctx, -92, -70, 16, 76, 4); ctx.fill(); rr(ctx, 76, -46, 16, 52, 4); ctx.fill();
  ctx.fillStyle = "#e5e7eb"; rr(ctx, -80, -44, 160, 30, 6); ctx.fill();
  ctx.fillStyle = "#f8fafc"; rr(ctx, -78, -58, 46, 20, 8); ctx.fill();
  ctx.restore();
}
export function blanket(ctx: Ctx, x: number, y: number, s: number, color: string, t: number, phase: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const breathe = Math.sin(t * 1.4 + phase) * 1.5;
  ctx.fillStyle = color; rr(ctx, -40, -50 - breathe, 120, 38 + breathe, 10); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(-40, -44 - breathe, 120, 4);
  ctx.restore();
}

export function tree(ctx: Ctx, x: number, y: number, s: number, dark = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "#4a2f1f"; ctx.fillRect(-7, -40, 14, 42);
  const c = dark ? ["#14532d", "#166534", "#15803d"] : ["#166534", "#15803d", "#22c55e"];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = c[i];
    ctx.beginPath(); ctx.moveTo(-50 + i * 10, -30 - i * 34); ctx.lineTo(0, -100 - i * 34); ctx.lineTo(50 - i * 10, -30 - i * 34); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function bars(ctx: Ctx, x: number, y: number, w: number, h: number, n: number) {
  ctx.fillStyle = "#57534e"; ctx.fillRect(x, y, w, 10); ctx.fillRect(x, y + h - 10, w, 10);
  for (let i = 0; i <= n; i++) {
    const bx = x + (w / n) * i - 4;
    ctx.fillStyle = vgrad(ctx, y, y + h, [[0, "#a8a29e"], [0.5, "#57534e"], [1, "#a8a29e"]]);
    rr(ctx, bx, y, 8, h, 4); ctx.fill();
  }
}

export function grave(ctx: Ctx, x: number, y: number, s: number, vip = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(0, 4, 40, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = vip ? "#d4d4d8" : "#a8a29e"; rr(ctx, -34, -14, 68, 18, 4); ctx.fill();
  ctx.fillStyle = vip ? "#e7e5e4" : "#78716c";
  ctx.beginPath(); ctx.moveTo(-22, -12); ctx.lineTo(-22, -54); ctx.arc(0, -54, 22, Math.PI, 0); ctx.lineTo(22, -12); ctx.closePath(); ctx.fill();
  if (vip) { ctx.fillStyle = "#facc15"; ctx.font = "16px serif"; ctx.textAlign = "center"; ctx.fillText("♛", 0, -48); }
  ctx.restore();
}

/** A chibi person; (x, y) is the point between the feet. */
export function person(
  ctx: Ctx, x: number, y: number, s: number, look: Look,
  o: { pose: "stand" | "sit" | "walk" | "lie"; t: number; phase: number; flip?: boolean; alpha?: number; typing?: boolean; stripes?: boolean; gown?: boolean; tie?: boolean; ghost?: boolean },
) {
  const { t, phase } = o;
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s);
  const sit = o.pose === "sit", walk = o.pose === "walk", lie = o.pose === "lie";
  const breathe = Math.sin(t * 2 + phase) * 1.2;
  const bob = walk ? Math.abs(Math.sin(t * 9 + phase)) * 4 : 0;

  if (!lie && !o.ghost) { ctx.fillStyle = "rgba(0,0,0,.32)"; ctx.beginPath(); ctx.ellipse(0, 2, 28, 7, 0, 0, 7); ctx.fill(); }
  // dark outline after each body part, so people stand out from the background
  const ol = () => { if (o.ghost) return; ctx.strokeStyle = "rgba(20,12,8,.7)"; ctx.lineWidth = 2.6; ctx.stroke(); };

  const hip = sit ? -30 : -40, shoulder = sit ? -74 : -86, headY = (sit ? -94 : -106) - bob + breathe * 0.5;
  if (!lie) {
    // legs
    ctx.fillStyle = o.stripes ? "#e7e5e4" : o.gown ? "#bae6fd" : look.pants;
    if (o.ghost) {
      ctx.fillStyle = "rgba(226,232,240,.55)";
      ctx.beginPath(); ctx.moveTo(-18, hip); ctx.quadraticCurveTo(-10, 0, 0, -6 + Math.sin(t * 3 + phase) * 3); ctx.quadraticCurveTo(10, 0, 18, hip); ctx.fill();
    } else if (sit) {
      rr(ctx, -17, hip, 14, 28, 6); ctx.fill(); ol(); rr(ctx, 3, hip, 14, 28, 6); ctx.fill(); ol();
    } else {
      const sw = walk ? Math.sin(t * 9 + phase) * 6 : 0;
      rr(ctx, -15, hip - bob, 12, 40 + sw * 0.4, 6); ctx.fill(); ol(); rr(ctx, 3, hip - bob, 12, 40 - sw * 0.4, 6); ctx.fill(); ol();
      ctx.fillStyle = "#1c1917"; rr(ctx, -17, -6 + sw * 0.4, 15, 7, 3); ctx.fill(); rr(ctx, 2, -6 - sw * 0.4, 15, 7, 3); ctx.fill();
    }
    // torso
    ctx.fillStyle = o.ghost ? "rgba(241,245,249,.75)" : o.gown ? "#7dd3fc" : look.outfit;
    rr(ctx, -20, shoulder - bob + breathe, 40, hip - shoulder + 6 - breathe, 12); ctx.fill(); ol();
    if (o.stripes) {
      ctx.fillStyle = "#1c1917";
      for (let k = 0; k < 4; k++) ctx.fillRect(-20, shoulder - bob + breathe + 6 + k * 11, 40, 5);
    }
    if (o.tie) { ctx.fillStyle = "#b91c1c"; ctx.beginPath(); ctx.moveTo(-4, shoulder - bob + 4); ctx.lineTo(4, shoulder - bob + 4); ctx.lineTo(2, shoulder - bob + 28); ctx.lineTo(0, shoulder - bob + 32); ctx.lineTo(-2, shoulder - bob + 28); ctx.fill(); }
    // arms
    ctx.fillStyle = o.ghost ? "rgba(241,245,249,.7)" : o.gown ? "#7dd3fc" : look.outfit;
    if (o.typing) {
      const k = Math.sin(t * 16 + phase) * 2;
      rr(ctx, -28, shoulder - bob + 6, 11, 26, 5); ctx.fill(); rr(ctx, 17, shoulder - bob + 6, 11, 26, 5); ctx.fill();
      ctx.fillStyle = look.skin; ctx.beginPath(); ctx.arc(-14, shoulder + 30 + k, 6, 0, 7); ctx.arc(14, shoulder + 30 - k, 6, 0, 7); ctx.fill();
    } else {
      const sw = walk ? Math.sin(t * 9 + phase) * 0.35 : 0;
      ctx.save(); ctx.translate(-22, shoulder - bob + 6); ctx.rotate(0.15 + sw); rr(ctx, -6, 0, 11, 32, 5); ctx.fill(); ctx.fillStyle = look.skin; ctx.beginPath(); ctx.arc(0, 34, 5.5, 0, 7); ctx.fill(); ctx.restore();
      ctx.fillStyle = o.ghost ? "rgba(241,245,249,.7)" : o.gown ? "#7dd3fc" : look.outfit;
      ctx.save(); ctx.translate(22, shoulder - bob + 6); ctx.rotate(-0.15 - sw); rr(ctx, -5, 0, 11, 32, 5); ctx.fill(); ctx.fillStyle = look.skin; ctx.beginPath(); ctx.arc(0, 34, 5.5, 0, 7); ctx.fill(); ctx.restore();
    }
  }
  // head
  const hy = lie ? -48 : headY;   // lying: head on the pillow
  ctx.fillStyle = o.ghost ? "rgba(248,250,252,.85)" : look.skin;
  ctx.beginPath(); ctx.arc(0, hy, 20, 0, 7); ctx.fill(); ol();
  // hair
  ctx.fillStyle = look.hair;
  ctx.beginPath(); ctx.arc(0, hy - 3, 21, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill();
  if (look.style === 1) { rr(ctx, -22, hy - 8, 9, 30, 4); ctx.fill(); rr(ctx, 13, hy - 8, 9, 30, 4); ctx.fill(); }
  if (look.style === 2) { ctx.beginPath(); ctx.arc(0, hy - 24, 9, 0, 7); ctx.fill(); }
  if (look.style === 3) { for (const dx of [-12, -2, 8]) { ctx.beginPath(); ctx.moveTo(dx - 6, hy - 16); ctx.lineTo(dx, hy - 30); ctx.lineTo(dx + 6, hy - 16); ctx.fill(); } }
  // face
  const asleep = lie, blink = ((t + phase) % 4.2) < 0.13;
  ctx.strokeStyle = "#1c1917"; ctx.fillStyle = "#1c1917"; ctx.lineWidth = 2;
  if (asleep || blink) {
    ctx.beginPath(); ctx.moveTo(-10, hy + 2); ctx.lineTo(-4, hy + 2); ctx.moveTo(4, hy + 2); ctx.lineTo(10, hy + 2); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(-7, hy + 1, 2.6, 0, 7); ctx.arc(7, hy + 1, 2.6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "rgba(244,114,182,.35)"; ctx.beginPath(); ctx.arc(-12, hy + 8, 4, 0, 7); ctx.arc(12, hy + 8, 4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(0, hy + 8, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
}

export function nameTag(ctx: Ctx, x: number, y: number, s: number, text: string, me: boolean) {
  const size = Math.round(11 + 6 * s);
  ctx.font = `700 ${size}px "Be Vietnam Pro", system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 14, h = size + 9;
  ctx.fillStyle = me ? "rgba(217,119,6,.95)" : "rgba(12,10,9,.7)";
  rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  if (me) { ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.fillStyle = me ? "#1c1917" : "#f5f5f4"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, x, y + 1);
}

/** Speech bubble kept inside [minX, maxX]: the part of the scene that is actually on screen. */
export function bubble(ctx: Ctx, x: number, y: number, text: string, minX = 0, maxX = W) {
  ctx.font = `500 15px "Be Vietnam Pro", system-ui, sans-serif`;
  let t = text;
  const room = Math.min(260, maxX - minX - 32);
  while (ctx.measureText(t).width > room && t.length > 4) t = t.slice(0, -2);
  if (t !== text) t = t.trimEnd() + "…";
  const w = ctx.measureText(t).width + 20, h = 30, bx = Math.max(minX + 6, Math.min(maxX - 6 - w, x - w / 2));
  ctx.fillStyle = "rgba(255,251,235,.96)"; rr(ctx, bx, y - h, w, h, 12); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 7, y - 1); ctx.lineTo(x + 7, y - 1); ctx.lineTo(x, y + 8); ctx.fill();
  ctx.fillStyle = "#292524"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, bx + w / 2, y - h / 2 + 1);
}
