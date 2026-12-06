/* Browser-only mode for the original Chánh Điện / Thánh Đường pages on static hosting (GitHub Pages).
 * Injected by scripts/sync-legacy.mjs right after each page's main script; the original source is untouched.
 * - never tries to reach a chat server (no WebSocket, no "Đang kết nối…")
 * - keeps the chat box (your messages, offerings, the virtual crowd's lines) in this browser's localStorage,
 *   so it is still there after a reload. Nothing leaves the device.
 * Relies on the pages' global functions: net, setNet, netConnect, feedAdd. */
(function () {
  if (typeof net === "undefined" || typeof feedAdd !== "function") return;
  var KEY = "chat-history-" + (document.currentScript && document.currentScript.dataset.app || "legacy");
  var MAX = 120, SHOW = 20;

  // inside a station (iframe): a shorter, narrower chat box so it never covers the hall's buttons
  if (window.top !== window.self) {
    var st = document.createElement("style");
    st.textContent = "#feed{max-height:min(22%,160px)!important;width:min(56%,300px)!important}";
    document.head.appendChild(st);
  }

  // 1. no server: stop the connection attempt the page made on load and any later reconnect
  try { if (net.ws) { net.ws.onclose = null; net.ws.onmessage = null; net.ws.close(); } } catch {}
  clearTimeout(net.timer); net.ws = null; net.fails = 99;
  netConnect = function () { setNet("offline"); };
  var baseSetNet = setNet;
  setNet = function (state) {
    baseSetNet(state);
    if (state === "offline") {
      var s = document.getElementById("gateStatus");
      if (s) s.textContent = "Chế độ trên trình duyệt: không cần máy chủ, trò chuyện lưu ngay trên máy bạn.";
      var c = document.getElementById("countChip");
      if (c) c.title = "Chế độ trên trình duyệt";
    }
  };
  setNet("offline");

  // 2. chat history in localStorage
  function load() { try { var a = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } }
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX))); } catch {} }
  var history = load();
  var baseFeedAdd = feedAdd;
  if (history.length) {
    var recent = history.slice(-SHOW);
    baseFeedAdd({ text: "Trò chuyện đã lưu trên máy này (" + recent.length + " tin gần nhất):", cls: "note" });
    recent.forEach(function (m) { baseFeedAdd({ name: m.name || "", text: String(m.text || ""), cls: String(m.cls || "") }); });
  }
  feedAdd = function (m) {
    baseFeedAdd(m);
    if (!m || (m.cls || "").indexOf("note") >= 0) return;   // status notes are not worth keeping
    history.push({ name: String(m.name || "").slice(0, 40), text: String(m.text || "").slice(0, 300), cls: String(m.cls || ""), ts: Date.now() });
    save(history);
  };
})();
