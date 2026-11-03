// Chánh Điện Online — web server
// Serves the public site (index.html, admin.html, /assets) and runs the shared hall over one WebSocket (/ws):
// who is seated, chat, symbolic offerings and life release (phóng sanh), and moderation for the admin page.
//
//   cd server && npm install && npm start        → http://localhost:8080   (admin: /admin.html)
//
// Configuration is read from environment variables, see .env.example and docs/HUONG-DAN-ADMIN.md.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');                     // site root: index.html, admin.html, assets/

/* ----------------------------------------------------------------- config */
const env = process.env;
const int = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : d; };
const PORT = int(env.PORT, 8080);
const HOST = env.HOST || '127.0.0.1';                            // behind a reverse proxy by default
const TRUST_PROXY = env.TRUST_PROXY === '1';                    // read the client IP from X-Forwarded-For
const CLIENT_IP_HEADER = String(env.CLIENT_IP_HEADER || '').toLowerCase();   // or from a single header the platform sets (Fly.io: fly-client-ip)
const ADMIN_TOKEN = env.ADMIN_TOKEN || '';
const ALLOWED_ORIGINS = new Set(String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim().toLowerCase().replace(/\/+$/, '')).filter(Boolean));
const MAX_CLIENTS = int(env.MAX_CLIENTS, 1000);
const MAX_PER_IP = int(env.MAX_PER_IP, 8);
const CHAT_LOG = env.CHAT_LOG || '';                            // optional JSON-lines audit log of chat + admin actions
const HISTORY_MAX = 80;

const adminEnabled = ADMIN_TOKEN.length >= 16;
const sha = s => crypto.createHash('sha256').update(String(s ?? '')).digest();
const tokenOk = t => adminEnabled && crypto.timingSafeEqual(sha(t), sha(ADMIN_TOKEN));

function log(s){ console.log(`[${new Date().toISOString()}] ${s}`); }
function audit(o){ if (CHAT_LOG) fs.appendFile(CHAT_LOG, JSON.stringify({ ts: new Date().toISOString(), ...o }) + '\n', () => {}); }

/* ------------------------------------------------------------ text rules */
// Control characters and bidi overrides are dropped; everything is rendered as text on the client anyway.
function clean(s, max){
  const t = String(s ?? '').normalize('NFC').replace(/[\p{Cc}​‪-‮⁦-⁩﻿]/gu, ' ').replace(/\s+/g, ' ').trim();
  return [...t].slice(0, max).join('');
}
const WORDS_FILE = path.join(__dirname, 'blocked-words.txt');
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let blockedRe = null;
function loadWords(){
  try {
    const words = fs.readFileSync(WORDS_FILE, 'utf8').split(/\r?\n/).map(s => s.trim().toLowerCase().normalize('NFC')).filter(s => s && !s.startsWith('#'));
    blockedRe = words.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.map(escRe).join('|')})(?![\\p{L}\\p{N}])`, 'giu') : null;
    log(`Đã nạp ${words.length} từ cấm`);
  } catch { blockedRe = null; }
}
loadWords();
fs.watchFile(WORDS_FILE, { interval: 5000 }, loadWords);
const mask = s => blockedRe ? s.replace(blockedRe, m => '*'.repeat([...m].length)) : s;
const hasBlocked = s => { if (!blockedRe) return false; blockedRe.lastIndex = 0; return blockedRe.test(s); };

/* ----------------------------------------------------------------- state */
const users = new Map();      // id → { id, name, skin, coins, joinedAt, ip }
const history = [];           // recent chat: { mid, id, name, text, ts, ip, sys? }
const mutes = new Map();      // ip → until (ms): cannot chat
const bans = new Map();       // ip → until (ms): cannot connect
const authFails = new Map();  // ip → { n, until }
const perIp = new Map();      // ip → open sockets
const room = { slowMode: 0, locked: false };
const SKINS = new Set(['man', 'woman', 'granny']);
const GIFTS = { petal: 1, incense: 5, lotus: 20, bell: 99 };
const RELEASES = { bird: 9, fish: 9, turtle: 3 };               // phóng sanh: species → creatures released per action
const RELEASE_COINS = 10;
const MAX_COINS = 999_999;                                      // merit is kept on the visitor's device and reported on hello
const startedAt = Date.now();
let seq = 0, released = 0;                                      // released: creatures set free in the hall since start

const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v || 0)));
const until = (map, ip) => { const u = map.get(ip); if (!u) return 0; if (u <= Date.now()) { map.delete(ip); return 0; } return u; };
const pub = u => ({ id: u.id, name: u.name, skin: u.skin, coins: u.coins });
const pubMsg = h => ({ mid: h.mid, id: h.id, name: h.name, text: h.text, ts: h.ts, ...(h.sys ? { sys: true } : {}) });
function pushHistory(h){ history.push(h); if (history.length > HISTORY_MAX) history.shift(); }

// token bucket: `cap` actions at once, refilling `perSec` per second
const bucket = (cap, perSec) => ({ cap, perSec, n: cap, at: Date.now() });
function take(b){ const now = Date.now(); b.n = Math.min(b.cap, b.n + (now - b.at) / 1000 * b.perSec); b.at = now; if (b.n < 1) return false; b.n -= 1; return true; }

/* ------------------------------------------------------------- messaging */
function send(ws, msg){ if (ws.readyState === 1) ws.send(JSON.stringify(msg)); }
function broadcast(msg, except){ const s = JSON.stringify(msg); for (const c of wss.clients) if (c !== except && c.readyState === 1) c.send(s); }
function toAdmins(msg){ const s = JSON.stringify(msg); for (const c of wss.clients) if (c.admin && c.readyState === 1) c.send(s); }
const err = (ws, code, msg, extra = {}) => send(ws, { t: 'err', code, msg, ...extra });

let countTimer = null, admTimer = null;
function countSoon(){ clearTimeout(countTimer); countTimer = setTimeout(() => broadcast({ t: 'count', online: users.size }), 800); }
function adminSoon(){ clearTimeout(admTimer); admTimer = setTimeout(() => toAdmins(adminState()), 250); }
function adminState(){
  const now = Date.now(), active = map => [...map].filter(([, u]) => u > now).map(([ip, u]) => ({ ip, until: u }));
  return { t: 'adm:state', room, startedAt, viewers: wss.clients.size, released,
    users: [...users.values()].map(u => ({ ...pub(u), ip: u.ip, joinedAt: u.joinedAt, muted: until(mutes, u.ip) })),
    history, mutes: active(mutes), bans: active(bans) };
}

/* ------------------------------------------------------------ hall events */
function hello(ws, m){
  const name = clean(m.name, 20);
  if (!name) return err(ws, 'name', 'Xin nhập pháp danh.');
  if (hasBlocked(name)) return err(ws, 'name', 'Pháp danh có từ không phù hợp, xin chọn tên khác.');
  if (ws.user) leave(ws);
  const u = { id: crypto.randomBytes(6).toString('hex'), name, skin: SKINS.has(m.skin) ? m.skin : 'man', coins: clamp(m.coins, 0, MAX_COINS), joinedAt: Date.now(), ip: ws.ip };
  users.set(u.id, u); ws.user = u;
  send(ws, { t: 'welcome', id: u.id, users: [...users.values()].map(pub), history: history.map(pubMsg), room, released });
  broadcast({ t: 'join', u: pub(u) }, ws);
  log(`+ ${name} (${ws.ip}) · ${users.size} người`);
  countSoon(); adminSoon();
}

function leave(ws){
  const u = ws.user; if (!u) return;
  ws.user = null; users.delete(u.id);
  broadcast({ t: 'leave', id: u.id });
  countSoon(); adminSoon();
}

function chat(ws, m){
  const u = ws.user; if (!u) return err(ws, 'seat', 'Xin vào chánh điện trước khi trò chuyện.');
  const now = Date.now(), mu = until(mutes, ws.ip);
  if (mu) return err(ws, 'muted', 'Bạn đang bị tạm khóa trò chuyện.', { until: mu });
  if (room.locked) return err(ws, 'locked', 'Ban quản trị đang tạm khóa trò chuyện.');
  const text = clean(m.text, 200); if (!text) return;
  if (room.slowMode && now - (ws.lastChat || 0) < room.slowMode * 1000) return err(ws, 'slow', `Chế độ chậm: mỗi ${room.slowMode} giây một tin.`);
  if (text === ws.lastText && now - ws.lastChat < 15000) return err(ws, 'dup', 'Tin nhắn này bạn vừa gửi rồi.');
  if (!take(ws.rl.chat)) return err(ws, 'rate', 'Bạn gửi hơi nhanh, xin chậm lại một chút.');
  ws.lastText = text; ws.lastChat = now;
  const msg = { mid: ++seq, id: u.id, name: u.name, text: mask(text), ts: now };
  pushHistory({ ...msg, ip: ws.ip });
  broadcast({ t: 'chat', ...msg });
  toAdmins({ t: 'adm:chat', ...msg, ip: ws.ip });
  audit({ type: 'chat', ip: ws.ip, id: u.id, name: u.name, text });
}

function gift(ws, m){
  const u = ws.user, coins = GIFTS[m.kind]; if (!u || !coins) return;
  if (!take(ws.rl.gift)) return err(ws, 'rate', 'Xin chờ giây lát trước khi dâng tiếp.');
  const text = until(mutes, ws.ip) || room.locked ? '' : mask(clean(m.text, 80));
  u.coins = Math.min(MAX_COINS, u.coins + coins);
  broadcast({ t: 'gift', id: u.id, name: u.name, kind: m.kind, coins, total: u.coins, text });
  adminSoon();
}

// phóng sanh (symbolic life release): shares the offering rate limit, adds merit and a hall-wide counter
function release(ws, m){
  const u = ws.user, count = Object.hasOwn(RELEASES, m.kind) ? RELEASES[m.kind] : 0; if (!u || !count) return;
  if (!take(ws.rl.gift)) return err(ws, 'rate', 'Xin chờ giây lát trước khi phóng sanh tiếp.');
  const text = until(mutes, ws.ip) || room.locked ? '' : mask(clean(m.text, 80));
  u.coins = Math.min(MAX_COINS, u.coins + RELEASE_COINS); released += count;
  broadcast({ t: 'release', id: u.id, name: u.name, kind: m.kind, count, coins: RELEASE_COINS, total: u.coins, released, text });
  audit({ type: 'release', ip: ws.ip, id: u.id, name: u.name, kind: m.kind, count });
  adminSoon();
}

/* ------------------------------------------------------------------ admin */
function auth(ws, m){
  const f = authFails.get(ws.ip);
  if (f && f.until > Date.now()) return send(ws, { t: 'adm:auth', ok: false, msg: 'Nhập sai quá nhiều lần, xin thử lại sau 15 phút.' });
  if (!adminEnabled) return send(ws, { t: 'adm:auth', ok: false, msg: 'Máy chủ chưa bật quản trị: cần đặt ADMIN_TOKEN (ít nhất 16 ký tự).' });
  if (!tokenOk(m.token)){
    const n = (f?.n || 0) + 1;
    authFails.set(ws.ip, n >= 5 ? { n: 0, until: Date.now() + 15 * 60_000 } : { n, until: 0 });
    log(`! Sai mã quản trị từ ${ws.ip}`); audit({ type: 'admin-fail', ip: ws.ip });
    return send(ws, { t: 'adm:auth', ok: false, msg: 'Mã quản trị không đúng.' });
  }
  authFails.delete(ws.ip); ws.admin = true;
  log(`Quản trị đăng nhập từ ${ws.ip}`); audit({ type: 'admin-login', ip: ws.ip });
  send(ws, { t: 'adm:auth', ok: true }); send(ws, adminState());
}

function admin(ws, m){
  const by = ws.ip;
  switch (m.cmd){
    case 'del': {
      const mid = +m.mid, i = history.findIndex(h => h.mid === mid);
      if (i >= 0) history.splice(i, 1);
      broadcast({ t: 'del', mid }); audit({ type: 'admin', by, cmd: 'del', mid });
      break;
    }
    case 'mute': case 'ban': {
      const ip = users.get(String(m.id))?.ip || (typeof m.ip === 'string' ? m.ip.slice(0, 64) : '');
      if (!ip) return;
      const minutes = clamp(m.minutes, 1, 10080), u = Date.now() + minutes * 60_000;
      (m.cmd === 'mute' ? mutes : bans).set(ip, u);
      for (const c of wss.clients){
        if (c.ip !== ip || c.admin) continue;
        if (m.cmd === 'ban') c.close(4003, 'banned'); else err(c, 'muted', 'Bạn đã bị ban quản trị tạm khóa trò chuyện.', { until: u });
      }
      if (m.purge) for (let i = history.length - 1; i >= 0; i--) if (history[i].ip === ip){ broadcast({ t: 'del', mid: history[i].mid }); history.splice(i, 1); }
      log(`Quản trị ${m.cmd === 'mute' ? 'khóa chat' : 'chặn'} ${ip} trong ${minutes} phút`);
      audit({ type: 'admin', by, cmd: m.cmd, ip, minutes, purge: !!m.purge });
      break;
    }
    case 'unblock': { const ip = String(m.ip || ''); mutes.delete(ip); bans.delete(ip); audit({ type: 'admin', by, cmd: 'unblock', ip }); break; }
    case 'announce': {
      const text = clean(m.text, 300); if (!text) return;
      const msg = { mid: ++seq, id: '', name: 'Ban quản trị', text, ts: Date.now(), sys: true };
      pushHistory(msg); broadcast({ t: 'announce', ...msg }); audit({ type: 'admin', by, cmd: 'announce', text });
      break;
    }
    case 'clear': history.length = 0; broadcast({ t: 'clear' }); audit({ type: 'admin', by, cmd: 'clear' }); break;
    case 'room':
      room.slowMode = clamp(m.slowMode, 0, 600); room.locked = !!m.locked;
      broadcast({ t: 'room', room }); audit({ type: 'admin', by, cmd: 'room', ...room });
      break;
    default: return;
  }
  adminSoon();
}

function onMessage(ws, raw){
  if (!take(ws.rl.msg)){ if (++ws.flood > 40) ws.close(4008, 'flood'); return; }
  let m; try { m = JSON.parse(raw); } catch { return; }
  if (!m || typeof m !== 'object') return;
  switch (m.t){
    case 'hello': return hello(ws, m);
    case 'bye': return leave(ws);
    case 'chat': return chat(ws, m);
    case 'gift': return gift(ws, m);
    case 'release': return release(ws, m);
    case 'auth': return auth(ws, m);
    case 'adm': if (ws.admin) admin(ws, m); return;
  }
}

/* ----------------------------------------------------------------- http */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8' };
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; media-src 'self'; connect-src 'self' ws: wss:; frame-ancestors 'self'; base-uri 'none'; form-action 'self'",
};
// Only these are public. Everything else (server/, live/, docs/, dot-files) is 404.
const PUBLIC_FILES = new Set(['/index.html', '/admin.html']);
function resolveStatic(p){
  if (p === '/') p = '/index.html';
  if (p.includes('\0') || p.split('/').some(seg => seg.startsWith('.'))) return null;
  if (!PUBLIC_FILES.has(p) && !p.startsWith('/assets/')) return null;
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT + path.sep)) return null;
  return file;
}
function serveFile(req, res, file, st, p){
  const headers = { ...SECURITY_HEADERS, 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Last-Modified': st.mtime.toUTCString(), 'Accept-Ranges': 'bytes',
    'Cache-Control': p.startsWith('/assets/') ? 'public, max-age=604800' : 'no-cache' };
  const ims = Date.parse(req.headers['if-modified-since'] || '');
  if (!req.headers.range && ims && Math.floor(st.mtimeMs / 1000) <= Math.floor(ims / 1000)){ res.writeHead(304, headers).end(); return; }
  // Range support: iOS Safari will not play <audio> from a server that ignores Range.
  let start = 0, end = st.size - 1, code = 200;
  if (req.headers.range){
    const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (r && !(r[1] === '' && r[2] === '')){
      if (r[1] === '') start = Math.max(0, st.size - +r[2]);
      else { start = +r[1]; if (r[2] !== '') end = Math.min(+r[2], st.size - 1); }
    }
    if (!r || start > end || start >= st.size){ res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }).end(); return; }
    code = 206; headers['Content-Range'] = `bytes ${start}-${end}/${st.size}`;
  }
  headers['Content-Length'] = Math.max(0, end - start + 1);
  res.writeHead(code, headers);
  if (req.method === 'HEAD' || st.size === 0){ res.end(); return; }
  fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
}
const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD'){ res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (p === '/healthz'){
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      .end(JSON.stringify({ ok: true, online: users.size, viewers: wss.clients.size, uptime: Math.round(process.uptime()) }));
    return;
  }
  const file = resolveStatic(p);
  const notFound = () => res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' }).end('Không tìm thấy');
  if (!file) return notFound();
  fs.stat(file, (e, st) => { if (e || !st.isFile()) return notFound(); serveFile(req, res, file, st, p); });
});

/* ------------------------------------------------------------- websocket */
function clientIp(req){
  if (TRUST_PROXY && CLIENT_IP_HEADER){
    const h = String(req.headers[CLIENT_IP_HEADER] || '').trim();
    if (h) return h.slice(0, 64);
  }
  if (TRUST_PROXY){
    // the right-most entry is the one our own proxy appended; anything to its left is client-supplied
    const xff = String(req.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
    if (xff.length) return xff[xff.length - 1].replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/, '$1');
  }
  return String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
}
// Blocks other websites from opening a socket in a visitor's browser. Behind a proxy that rewrites Host, set ALLOWED_ORIGINS.
function originOk(req){
  const o = req.headers.origin;
  if (!o) return true;                                          // non-browser client: Origin can be forged anyway
  try {
    const u = new URL(o);
    if (ALLOWED_ORIGINS.size) return ALLOWED_ORIGINS.has(u.origin.toLowerCase());
    return u.host.toLowerCase() === String(req.headers.host || '').toLowerCase();
  } catch { return false; }
}
const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
server.on('upgrade', (req, socket, head) => {
  const reject = (code, text) => { socket.write(`HTTP/1.1 ${code} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); socket.destroy(); };
  let p; try { p = new URL(req.url, 'http://x').pathname; } catch { return reject(400, 'Bad Request'); }
  if (p !== '/ws') return reject(404, 'Not Found');
  if (!originOk(req)) return reject(403, 'Forbidden');
  const ip = clientIp(req);
  if (until(bans, ip)) return reject(403, 'Forbidden');
  if (wss.clients.size >= MAX_CLIENTS) return reject(503, 'Service Unavailable');
  if ((perIp.get(ip) || 0) >= MAX_PER_IP) return reject(429, 'Too Many Requests');
  wss.handleUpgrade(req, socket, head, ws => { ws.ip = ip; wss.emit('connection', ws, req); });
});
wss.on('connection', ws => {
  ws.isAlive = true; ws.flood = 0; ws.user = null; ws.admin = false;
  ws.rl = { msg: bucket(20, 5), chat: bucket(5, 0.4), gift: bucket(3, 0.34) };
  perIp.set(ws.ip, (perIp.get(ws.ip) || 0) + 1);
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (data, isBinary) => { if (!isBinary) onMessage(ws, data.toString()); });
  ws.on('close', () => {
    leave(ws);
    const n = (perIp.get(ws.ip) || 1) - 1; if (n > 0) perIp.set(ws.ip, n); else perIp.delete(ws.ip);
    adminSoon();
  });
  ws.on('error', () => {});
  send(ws, { t: 'hi', online: users.size, room, released });
  adminSoon();
});
// drop sockets that stopped answering (phone went to sleep, network changed)
setInterval(() => { for (const ws of wss.clients){ if (!ws.isAlive){ ws.terminate(); continue; } ws.isAlive = false; try { ws.ping(); } catch {} } }, 30_000);
setInterval(() => { for (const map of [mutes, bans]) for (const ip of map.keys()) until(map, ip); for (const [ip, f] of authFails) if (!f.n && f.until < Date.now()) authFails.delete(ip); }, 10 * 60_000);

/* --------------------------------------------------------------- startup */
server.on('error', e => {
  if (e.code === 'EADDRINUSE') log(`Cổng ${PORT} đang bị chương trình khác dùng. Đổi PORT hoặc dừng chương trình đó.`);
  else if (e.code === 'EACCES') log(`Không có quyền mở cổng ${PORT} trên ${HOST}. Dùng cổng > 1024 hoặc kiểm tra tường lửa / quyền.`);
  else log('Lỗi máy chủ: ' + e.message);
  process.exit(1);
});
server.listen(PORT, HOST, () => {
  log(`Chánh Điện Online chạy tại http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  if (!adminEnabled) log(ADMIN_TOKEN ? 'ADMIN_TOKEN quá ngắn (cần ≥ 16 ký tự): trang quản trị bị tắt.' : 'Chưa đặt ADMIN_TOKEN: trang quản trị bị tắt.');
  if (TRUST_PROXY) log(`TRUST_PROXY=1: lấy IP người dùng từ ${CLIENT_IP_HEADER || 'x-forwarded-for'}.`);
  if (ALLOWED_ORIGINS.size) log(`ALLOWED_ORIGINS: ${[...ALLOWED_ORIGINS].join(', ')}`);
});
function shutdown(){
  log('Đang dừng máy chủ…');
  for (const c of wss.clients) c.close(1012, 'restart');
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
