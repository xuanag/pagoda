import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { STATION_IDS, stationById, type StationId } from "@/lib/stations";
import { clamp } from "@/lib/utils";

export const STORE_KEY = "human-lifecycle-universe-v2";

export interface LogEntry { ts: number; text: string }

export interface LifeData {
  name: string;
  origin: string | null;        // xuất thân từ vòng quay đầu thai
  jobTitle: string;
  partner: string | null;
  karma: number;                // Công đức / Bình an (chung cho Đi Chùa và Đi Nhà Thờ)
  energy: number;               // Sinh lực 0..100
  salt: number;                 // Độ mặn 0..100
  money: number;                // Tài sản ảo (VNĐ ảo)
  roadmap: StationId[];         // Bản đồ kế hoạch kiếp này
  completed: StationId[];
  perks: string[];              // đặc quyền đã mở khóa
  titles: string[];
  items: string[];
  jailUntil: number | null;
  timeline: LogEntry[];
  donations: number;            // số lần người dùng xác nhận đã chuyển khoản
  legacy: { temple: number; church: number };   // điểm đã đồng bộ từ chánh điện / thánh đường gốc
  lives: number;                // kiếp thứ mấy
  look: number;                 // kiểu hình nhân của người chơi trong các cảnh
}

export interface StatDelta { karma?: number; energy?: number; salt?: number; money?: number }

interface LifeActions {
  addStats: (d: StatDelta, note?: string) => void;
  setProfile: (p: Partial<Pick<LifeData, "name" | "origin" | "jobTitle" | "partner" | "look">>) => void;
  setRoadmap: (r: StationId[]) => void;
  complete: (id: StationId) => void;
  grantPerk: (perk: string) => void;
  addTitle: (t: string) => void;
  addItem: (i: string) => void;
  jail: (ms: number, reason: string) => void;
  release: (reason: string) => void;
  log: (text: string) => void;
  recordDonation: (label: string) => void;
  syncLegacy: (key: "temple" | "church", points: number) => void;
  newLife: () => void;
  importSave: (raw: unknown) => boolean;
  resetAll: () => void;
}

export type LifeStore = LifeData & LifeActions;

export const INITIAL: LifeData = {
  name: "",
  origin: null,
  jobTitle: "Thực tập sinh",
  partner: null,
  karma: 0,
  energy: 80,
  salt: 10,
  money: 0,
  roadmap: [],
  completed: [],
  perks: [],
  titles: [],
  items: [],
  jailUntil: null,
  timeline: [],
  donations: 0,
  legacy: { temple: 0, church: 0 },
  lives: 1,
  look: 0,
};

const MAX_LOG = 60;
const SERVER_STORAGE = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const isStation = (v: unknown): v is StationId => typeof v === "string" && (STATION_IDS as readonly string[]).includes(v);
const uniq = <T,>(a: T[]) => [...new Set(a)];
const strList = (v: unknown, max = 200) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((s) => s.slice(0, 120)).slice(0, max) : []);
const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);

/** Keeps only fields we know, with the right types: savefiles come from users' disks. */
export function sanitize(raw: unknown): LifeData | null {
  if (!raw || typeof raw !== "object") return null;
  const r = (raw as { state?: unknown }).state ?? raw;   // accept both the persisted envelope and a bare state
  if (!r || typeof r !== "object") return null;
  const o = r as Record<string, unknown>;
  const legacy = (o.legacy && typeof o.legacy === "object" ? o.legacy : {}) as Record<string, unknown>;
  const timeline = Array.isArray(o.timeline)
    ? o.timeline
        .filter((e): e is LogEntry => !!e && typeof e === "object" && typeof (e as LogEntry).text === "string")
        .map((e) => ({ ts: num(e.ts, 0), text: e.text.slice(0, 200) }))
        .slice(0, MAX_LOG)
    : [];
  return {
    name: typeof o.name === "string" ? o.name.slice(0, 40) : "",
    origin: typeof o.origin === "string" ? o.origin.slice(0, 60) : null,
    jobTitle: typeof o.jobTitle === "string" ? o.jobTitle.slice(0, 60) : INITIAL.jobTitle,
    partner: typeof o.partner === "string" ? o.partner.slice(0, 60) : null,
    karma: Math.max(0, num(o.karma, 0)),
    energy: clamp(num(o.energy, INITIAL.energy), 0, 100),
    salt: clamp(num(o.salt, INITIAL.salt), 0, 100),
    money: num(o.money, 0),
    roadmap: Array.isArray(o.roadmap) ? o.roadmap.filter(isStation).slice(0, 30) : [],
    completed: Array.isArray(o.completed) ? uniq(o.completed.filter(isStation)) : [],
    perks: uniq(strList(o.perks)),
    titles: uniq(strList(o.titles)),
    items: strList(o.items),
    jailUntil: typeof o.jailUntil === "number" ? o.jailUntil : null,
    timeline,
    donations: Math.max(0, num(o.donations, 0)),
    legacy: { temple: Math.max(0, num(legacy.temple, 0)), church: Math.max(0, num(legacy.church, 0)) },
    lives: Math.max(1, Math.floor(num(o.lives, 1))),
    look: Math.max(0, Math.min(3, Math.floor(num(o.look, 0)))),
  };
}

export const useLifeStore = create<LifeStore>()(
  persist(
    (set, get) => {
      const push = (text: string) => [{ ts: Date.now(), text }, ...get().timeline].slice(0, MAX_LOG);
      return {
        ...INITIAL,
        addStats: (d, note) =>
          set((s) => ({
            karma: Math.max(0, s.karma + (d.karma ?? 0)),
            energy: clamp(s.energy + (d.energy ?? 0), 0, 100),
            salt: clamp(s.salt + (d.salt ?? 0), 0, 100),
            money: s.money + (d.money ?? 0),
            ...(note ? { timeline: push(note) } : {}),
          })),
        setProfile: (p) => set(p),
        setRoadmap: (r) => set({ roadmap: r.filter(isStation), timeline: push(`Lập kế hoạch kiếp này: ${r.length} trạm`) }),
        complete: (id) => {
          if (get().completed.includes(id)) return;
          set((s) => ({ completed: [...s.completed, id], timeline: push(`Hoàn thành trạm ${stationById(id).name}`) }));
        },
        grantPerk: (perk) => set((s) => ({ perks: uniq([...s.perks, perk]) })),
        addTitle: (t) => set((s) => ({ titles: uniq([...s.titles, t]), timeline: push(`Nhận danh hiệu: ${t}`) })),
        addItem: (i) => set((s) => ({ items: [...s.items, i], timeline: push(`Nhận vật phẩm: ${i}`) })),
        jail: (ms, reason) => set({ jailUntil: Date.now() + ms, timeline: push(`Vào tù: ${reason}`) }),
        release: (reason) => set({ jailUntil: null, timeline: push(`Ra tù: ${reason}`) }),
        log: (text) => set({ timeline: push(text) }),
        recordDonation: (label) => set((s) => ({ donations: s.donations + 1, timeline: push(`Đường tắt: ${label}`) })),
        syncLegacy: (key, points) => {
          const prev = get().legacy[key];
          if (points === prev) return;
          // points can go down when the visitor clears that page's storage: just re-base, never take merit away
          const gain = Math.max(0, points - prev);
          set((s) => ({
            legacy: { ...s.legacy, [key]: points },
            karma: s.karma + gain,
            ...(gain ? { timeline: push(`+${gain} công đức từ ${key === "temple" ? "Chánh điện" : "Thánh đường"}`) } : {}),
          }));
        },
        newLife: () =>
          set((s) => ({
            ...INITIAL,
            name: s.name,
            roadmap: s.roadmap,
            karma: Math.floor(s.karma * 0.1),     // một chút phước đức theo sang kiếp sau
            donations: s.donations,
            legacy: s.legacy,
            lives: s.lives + 1,
            timeline: [{ ts: Date.now(), text: `Đầu thai kiếp thứ ${s.lives + 1}, mang theo ${Math.floor(s.karma * 0.1)} công đức` }],
          })),
        importSave: (raw) => {
          const data = sanitize(raw);
          if (!data) return false;
          set({ ...data, timeline: [{ ts: Date.now(), text: "Nạp Life Savefile" }, ...data.timeline].slice(0, MAX_LOG) });
          return true;
        },
        resetAll: () => set({ ...INITIAL, timeline: [{ ts: Date.now(), text: "Bắt đầu lại từ đầu" }] }),
      };
    },
    {
      name: STORE_KEY,
      version: 2,
      // no-op on the server: static prerender has no visitor storage (and Node's own localStorage only warns)
      storage: createJSONStorage(() => (typeof window === "undefined" ? SERVER_STORAGE : window.localStorage)),
      partialize: (s) => {
        const data: Partial<LifeStore> = {};
        for (const k of Object.keys(INITIAL) as (keyof LifeData)[]) (data as Record<string, unknown>)[k] = s[k];
        return data as LifeData;
      },
      merge: (persisted, current) => ({ ...current, ...(sanitize(persisted) ?? {}) }),
    },
  ),
);

/** Share of the roadmap already completed, 0..1. */
export const planProgress = (s: Pick<LifeData, "roadmap" | "completed">) =>
  s.roadmap.length ? s.roadmap.filter((id) => s.completed.includes(id)).length / s.roadmap.length : 0;

export const hasPerk = (s: Pick<LifeData, "perks">, p: string) => s.perks.includes(p);
