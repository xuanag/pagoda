// Copies the two original apps into public/legacy/ so the /temple and /church stations can run them:
//   sourcecodes/            (Chánh Điện Online, this repo)        → public/legacy/temple/
//   ../church/sourcecodes/  (Thánh Đường Online, sibling folder)  → public/legacy/church/
// Only the static page and its assets are copied (no server, admin page, docs or deploy files).
// The copies run browser-only: scripts/legacy-browser-only.js is injected so they never call a chat server
// and keep the chat history in the visitor's localStorage.
// The copies are committed, so CI builds do not need the church folder. Run after changing either app:
//   npm run sync:legacy
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCES = [
  { name: "temple", from: path.join(root, "sourcecodes") },
  { name: "church", from: path.resolve(root, "..", "church", "sourcecodes") },
];

for (const { name, from } of SOURCES) {
  const index = path.join(from, "index.html");
  if (!fs.existsSync(index)) {
    console.warn(`! Bỏ qua ${name}: không thấy ${index}`);
    continue;
  }
  const to = path.join(root, "public", "legacy", name);
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(to, { recursive: true });
  // browser-only mode (no chat server): block the socket before the page runs, then load the shim after it
  let html = fs.readFileSync(index, "utf8");
  html = html.replace(/<script src="assets\/site-config\.js"><\/script>/, (m) => `<script>window.WebSocket=function(){throw new Error("browser-only")};</script>\n${m}`);
  html = html.replace(/<\/body>/i, `<script src="../browser-only.js" data-app="${name}"></script>\n</body>`);
  fs.writeFileSync(path.join(to, "index.html"), html);
  if (fs.existsSync(path.join(from, "assets"))) fs.cpSync(path.join(from, "assets"), path.join(to, "assets"), { recursive: true });
  if (fs.existsSync(path.join(from, "LICENSE"))) fs.copyFileSync(path.join(from, "LICENSE"), path.join(to, "LICENSE.txt"));
  console.log(`✓ ${name}: ${path.relative(root, from)} → ${path.relative(root, to)}`);
}
fs.copyFileSync(path.join(root, "scripts", "legacy-browser-only.js"), path.join(root, "public", "legacy", "browser-only.js"));
console.log("✓ public/legacy/browser-only.js (không máy chủ, trò chuyện lưu trên trình duyệt)");
