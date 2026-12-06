"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { W, H, person, nameTag, bubble, lookFor, PLAYER_LOOKS, type Ctx, type Look } from "./draw";
import { useLifeStore } from "@/store/useLifeStore";
import { pick } from "@/lib/utils";

export interface Spot { x: number; y: number; s: number; pose: "stand" | "sit" | "lie"; flip?: boolean }

export interface SceneConfig {
  /** static background, painted once into an offscreen canvas */
  paint: (ctx: Ctx) => void;
  /** moving parts behind the people (screens, fire, weather…) */
  animate?: (ctx: Ctx, t: number, vars: Record<string, unknown>) => void;
  /** drawn on top of everyone (bars, rain, vignette…) */
  overlay?: (ctx: Ctx, t: number, vars: Record<string, unknown>) => void;
  /** furniture drawn right behind / in front of whoever sits on a spot (chair back, desk, blanket) */
  seatBack?: (ctx: Ctx, sp: Spot, t: number) => void;
  seatFront?: (ctx: Ctx, sp: Spot, t: number, phase: number) => void;
  spots: Spot[];
  player: Spot;
  places?: Record<string, Spot>;
  entry: { x: number; y: number };
  crowd: { fill: number; outfit?: string; stripes?: boolean; gown?: boolean; tie?: boolean; ghost?: boolean; typing?: boolean };
  specials?: { name: string; spot: Spot; look?: Partial<Look>; patrol?: [number, number]; tie?: boolean; gown?: boolean }[];
  lines: string[];
  emotes: string[];
  /** people of the scene follow the scene's dress code (prison stripes, hospital gowns) including the player */
  playerDress?: boolean;
}

export interface SceneHandle {
  /** float emoji up from the player (default), a random visitor, or a point */
  emit: (emoji: string, o?: { at?: "player" | "random" | { x: number; y: number }; count?: number }) => void;
  say: (text: string, who?: "player" | "random") => void;
  log: (text: string) => void;
  /** walk the player to a named place, or back to their seat with null */
  move: (place: string | null) => void;
}

const NAMES = ["Minh Anh", "Gia Huy", "Thảo Vy", "Đức Thịnh", "Ngọc Hân", "Quốc Bảo", "Khánh Linh", "Hoàng Nam", "Bảo Trâm", "Tuấn Kiệt", "Mai Chi", "Phúc An", "Hải Yến", "Trung Kiên", "Thu Trang", "Văn Toàn", "Diễm My", "Nhật Minh", "Lan Anh", "Quang Huy", "Thanh Tâm", "Kim Ngân", "Đăng Khoa", "Hồng Nhung"];

interface Actor {
  name: string; look: Look; x: number; y: number; s: number; pose: Spot["pose"] | "walk"; flip: boolean; phase: number;
  spot: number; state: "arrive" | "sit" | "leave"; bubble: { text: string; until: number } | null;
}
interface Particle { e: string; x: number; y: number; vx: number; vy: number; t: number; life: number; size: number }

export function Scene({ config, vars = {}, label, ref, children }: { config: SceneConfig; vars?: Record<string, unknown>; label: string; ref?: Ref<SceneHandle>; children?: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const varsRef = useRef(vars);
  const [feed, setFeed] = useState<{ id: number; who: string; text: string; me?: boolean }[]>([]);
  const [count, setCount] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [seen, setSeen] = useState(0);
  const playerName = useLifeStore((s) => s.name) || "Bạn";
  const lookIdx = useLifeStore((s) => s.look);
  const sim = useRef<{ actors: Actor[]; parts: Particle[]; player: { x: number; y: number; s: number; pose: Spot["pose"] | "walk"; target: Spot; bubble: { text: string; until: number } | null; flip: boolean }; feedId: number } | null>(null);
  const meRef = useRef({ name: playerName, look: PLAYER_LOOKS[lookIdx % PLAYER_LOOKS.length] });

  useEffect(() => { varsRef.current = vars; }, [vars]);
  useEffect(() => { meRef.current = { name: playerName, look: PLAYER_LOOKS[lookIdx % PLAYER_LOOKS.length] }; }, [playerName, lookIdx]);

  const pushFeed = (who: string, text: string, me = false) => {
    const s = sim.current; if (!s) return;
    const id = ++s.feedId;
    setFeed((f) => [...f.slice(-11), { id, who, text, me }]);
  };

  useImperativeHandle(ref, () => ({
    emit: (e, o = {}) => {
      const s = sim.current; if (!s) return;
      let x = s.player.x, y = s.player.y - 130 * s.player.s;
      if (o.at === "random" && s.actors.length) { const a = pick(s.actors); x = a.x; y = a.y - 130 * a.s; }
      else if (o.at && typeof o.at === "object") { x = o.at.x; y = o.at.y; }
      for (let i = 0; i < (o.count ?? 6); i++) s.parts.push({ e, x: x + (Math.random() - 0.5) * 40, y, vx: (Math.random() - 0.5) * 120, vy: -(90 + Math.random() * 120), t: -i * 0.06, life: 1.6 + Math.random() * 0.6, size: 26 + Math.random() * 12 });
    },
    say: (text, who = "player") => {
      const s = sim.current; if (!s) return;
      const until = performance.now() + 4500;
      if (who === "random" && s.actors.length) { const a = pick(s.actors.filter((x) => x.state === "sit")) ?? s.actors[0]; a.bubble = { text, until }; pushFeed(a.name, text); }
      else { s.player.bubble = { text, until }; pushFeed(meRef.current.name, text, true); }
    },
    log: (text) => pushFeed(meRef.current.name, text, true),
    move: (place) => {
      const s = sim.current; if (!s) return;
      s.player.target = place && config.places?.[place] ? config.places[place] : config.player;
    },
  }), [config]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    // the static background is painted at the screen's real resolution (phones scale the scene ~3x)
    const bg = document.createElement("canvas");
    let bgScale = 0;
    const paintBg = (scale: number) => {
      bgScale = scale; bg.width = Math.round(W * scale); bg.height = Math.round(H * scale);
      const b = bg.getContext("2d")!; b.setTransform(scale, 0, 0, scale, 0, 0); config.paint(b);
    };

    const mk = (i: number, arriving: boolean): Actor => {
      const sp = config.spots[i], name = pick(NAMES);
      return { name, look: lookFor(name, config.crowd.outfit), x: arriving ? config.entry.x : sp.x, y: arriving ? config.entry.y : sp.y, s: sp.s, pose: arriving ? "walk" : sp.pose, flip: !!sp.flip, phase: Math.random() * 6.28, spot: i, state: arriving ? "arrive" : "sit", bubble: null };
    };
    const order = config.spots.map((_, i) => i).sort(() => Math.random() - 0.5);
    const start = Math.round(config.spots.length * config.crowd.fill);
    sim.current = {
      actors: order.slice(0, start).map((i) => mk(i, false)),
      parts: [],
      player: { ...config.player, target: config.player, bubble: null, flip: !!config.player.flip },
      feedId: 0,
    };
    setCount(start);

    let raf = 0, last = performance.now(), nextChat = last + 2500, nextFlow = last + 7000;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const s = sim.current!; const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
      const dpr = Math.min(devicePixelRatio || 1, 2), cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
      // fill the frame: tall frames (phones) show the middle of the scene at full height,
      // wide frames show the full width and trim the ceiling
      let k: number, ox = 0, oy = 0;
      if (cw / ch < W / H) { k = ch / H; ox = (W - cw / k) / 2; } else { k = cw / W; oy = H - ch / k; }
      ctx.setTransform(k * dpr, 0, 0, k * dpr, -ox * k * dpr, -oy * k * dpr);
      const vx0 = ox, vx1 = ox + cw / k;   // visible part of the scene, for speech bubbles
      const want = Math.min(3, Math.max(1, k * dpr));
      if (Math.abs(want - bgScale) > 0.25) paintBg(want);

      ctx.drawImage(bg, 0, 0, W, H);
      config.animate?.(ctx, t, varsRef.current);

      // crowd life: someone chats, someone comes or goes
      if (now > nextChat && s.actors.length) {
        nextChat = now + 3000 + Math.random() * 3500;
        const a = pick(s.actors.filter((x) => x.state === "sit")) ?? null;
        if (a) {
          if (Math.random() < 0.6) { const text = pick(config.lines); a.bubble = { text, until: now + 4200 }; pushFeed(a.name, text); }
          else { const e = pick(config.emotes); for (let i = 0; i < 3; i++) s.parts.push({ e, x: a.x, y: a.y - 130 * a.s, vx: (Math.random() - 0.5) * 60, vy: -(60 + Math.random() * 60), t: -i * 0.1, life: 1.4, size: 22 }); }
        }
      }
      if (now > nextFlow) {
        nextFlow = now + 6000 + Math.random() * 6000;
        const taken = new Set(s.actors.map((a) => a.spot));
        const free = config.spots.map((_, i) => i).filter((i) => !taken.has(i));
        if (free.length && (Math.random() < 0.55 || s.actors.length < 3)) { s.actors.push(mk(pick(free), true)); }
        else if (s.actors.length > 3) { const a = pick(s.actors.filter((x) => x.state === "sit")); if (a) { a.state = "leave"; a.pose = "walk"; } }
        setCount(s.actors.filter((a) => a.state !== "leave").length);
      }

      // movement
      const walk = (o: { x: number; y: number; flip: boolean }, tx: number, ty: number, sp: number) => {
        const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
        if (d < sp * dt) { o.x = tx; o.y = ty; return true; }
        o.x += (dx / d) * sp * dt; o.y += (dy / d) * sp * dt; if (Math.abs(dx) > 2) o.flip = dx < 0; return false;
      };
      for (let i = s.actors.length - 1; i >= 0; i--) {
        const a = s.actors[i];
        if (a.state === "arrive") { const sp = config.spots[a.spot]; a.s = 0.5 + (a.y / H) * 0.55; if (walk(a, sp.x, sp.y, 170)) { a.state = "sit"; a.pose = sp.pose; a.s = sp.s; a.flip = !!sp.flip; } }
        else if (a.state === "leave") { a.s = 0.5 + (a.y / H) * 0.55; if (walk(a, config.entry.x, config.entry.y, 170)) s.actors.splice(i, 1); }
      }
      const p = s.player, tg = p.target;
      if (Math.hypot(tg.x - p.x, tg.y - p.y) > 1) { p.pose = "walk"; p.s = tg.s; walk(p, tg.x, tg.y, 200); }
      else { p.pose = tg.pose; p.flip = !!tg.flip; }

      // draw people back to front, with their furniture
      type D = { y: number; draw: () => void };
      const list: D[] = [];
      const seated = (sp: Spot | undefined, x: number, y: number) => !!sp && Math.abs(sp.x - x) < 1 && Math.abs(sp.y - y) < 1;
      const tags: (() => void)[] = [];
      const cr = config.crowd;
      for (const a of s.actors) {
        const sp = config.spots[a.spot], sit = a.state === "sit" && seated(sp, a.x, a.y);
        list.push({ y: a.y, draw: () => {
          if (sit) config.seatBack?.(ctx, sp, t);
          person(ctx, a.x, a.y, a.s, a.look, { pose: a.pose === "walk" ? "walk" : a.pose, t, phase: a.phase, flip: a.flip, stripes: cr.stripes, gown: cr.gown, tie: cr.tie, ghost: cr.ghost, typing: cr.typing && sit });
          if (sit) config.seatFront?.(ctx, sp, t, a.phase);
          const top = a.y - (a.pose === "lie" ? 95 : 140) * a.s;
          tags.push(() => { if (a.bubble && now < a.bubble.until) bubble(ctx, a.x, top - 22, a.bubble.text, vx0, vx1); else a.bubble = null; });
        } });
      }
      for (const sp of config.specials ?? []) {
        const look = { ...lookFor(sp.name), ...sp.look };
        const x = sp.patrol ? sp.patrol[0] + (Math.sin(t * 0.35) * 0.5 + 0.5) * (sp.patrol[1] - sp.patrol[0]) : sp.spot.x;
        const flip = sp.patrol ? Math.cos(t * 0.35) < 0 : !!sp.spot.flip;
        list.push({ y: sp.spot.y, draw: () => {
          person(ctx, x, sp.spot.y, sp.spot.s, look, { pose: sp.patrol ? "walk" : sp.spot.pose, t: sp.patrol ? t * 0.5 : t, phase: 1, flip, tie: sp.tie, gown: sp.gown });
          tags.push(() => nameTag(ctx, x, sp.spot.y - 150 * sp.spot.s, sp.spot.s, sp.name, false));
        } });
      }
      const me = meRef.current, mySeat = seated(config.player, p.x, p.y);
      list.push({ y: p.y + 0.5, draw: () => {
        const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 70 * p.s);
        glow.addColorStop(0, `rgba(251,191,36,${0.55 + Math.sin(t * 3) * 0.15})`); glow.addColorStop(1, "rgba(251,191,36,0)");
        ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(p.x, p.y, 70 * p.s, 22 * p.s, 0, 0, 7); ctx.fill();
        if (mySeat) config.seatBack?.(ctx, config.player, t);
        person(ctx, p.x, p.y, p.s, me.look, { pose: p.pose, t, phase: 0.7, flip: p.flip, stripes: config.playerDress && cr.stripes, gown: config.playerDress && cr.gown, typing: cr.typing && mySeat });
        if (mySeat) config.seatFront?.(ctx, config.player, t, 0.7);
        const top = p.y - (p.pose === "lie" ? 95 : 140) * p.s;
        tags.push(() => { nameTag(ctx, p.x, top, p.s, me.name, true); if (p.bubble && now < p.bubble.until) bubble(ctx, p.x, top - 20, p.bubble.text, vx0, vx1); else p.bubble = null; });
      } });
      list.sort((a, b) => a.y - b.y).forEach((d) => d.draw());

      config.overlay?.(ctx, t, varsRef.current);
      const vg = ctx.createRadialGradient(W / 2, H * 0.62, H * 0.35, W / 2, H * 0.62, H * 0.95);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.42)");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      tags.forEach((f) => f());

      // particles
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (let i = s.parts.length - 1; i >= 0; i--) {
        const q = s.parts[i]; q.t += dt; if (q.t < 0) continue; if (q.t > q.life) { s.parts.splice(i, 1); continue; }
        q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 60 * dt;
        ctx.globalAlpha = Math.max(0, Math.min(1, (q.life - q.t) * 1.5));
        ctx.font = `${q.size}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
        ctx.fillText(q.e, q.x, q.y);
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [config]);

  return (
    <div className="relative mb-4 h-[68dvh] min-h-[460px] overflow-hidden rounded-3xl border border-stone-800 bg-black shadow-2xl shadow-black/40 sm:h-auto sm:min-h-0 sm:aspect-[8/5] sm:max-h-[80dvh] sm:w-full">
      <canvas ref={canvasRef} role="img" aria-label={label} className="absolute inset-0 block h-full w-full" />
      {/* chat stays out of the way: a small button with an unread count; what people say also shows as bubbles in the scene */}
      <div className="absolute left-2 top-2 z-30 flex items-center gap-1.5">
        <span className="pointer-events-none rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-stone-100 backdrop-blur">👥 {count}<span className="hidden sm:inline"> người ảo</span> <span className="text-stone-400">+ bạn</span></span>
        <button type="button" aria-label="Trò chuyện" aria-expanded={chatOpen} onClick={() => { setChatOpen((o) => !o); setSeen(feed.at(-1)?.id ?? 0); }}
          className="relative rounded-full border border-white/20 bg-black/60 px-2.5 py-1 text-xs font-semibold text-stone-100 backdrop-blur hover:border-amber-300">
          💬<span className="hidden sm:inline"> Trò chuyện</span>
          {!chatOpen && feed.some((f) => f.id > seen) && <span className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">{feed.filter((f) => f.id > seen).length}</span>}
        </button>
      </div>
      {chatOpen && (
        <div className="absolute left-2 top-10 z-30 flex max-h-[45%] w-[min(80%,340px)] flex-col gap-1 overflow-y-auto rounded-2xl border border-white/15 bg-black/80 p-2 backdrop-blur-md" aria-live="polite">
          {feed.length === 0 && <div className="p-1 text-xs text-stone-400">Chưa ai nói gì…</div>}
          {feed.map((f) => (
            <div key={f.id} className={`rounded-xl px-2.5 py-1 text-xs ${f.me ? "bg-amber-500/85 text-stone-950" : "bg-white/8 text-stone-100"}`}>
              <b className={f.me ? "" : "text-amber-300"}>{f.who}</b> {f.text}
            </div>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
