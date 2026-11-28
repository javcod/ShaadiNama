(() => {
  const C = window.WEDDING || {};
  const API = (C.albumScriptUrl || "").trim();
  const APP_ID = (C.onesignalAppId || "").trim();
  const ADMIN = (C.adminName || "Prabhuji").trim();
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 3000); };
  const base = location.pathname.replace(/[^/]*$/, "");
  const siteUrl = new URL("./#events", location.href).href;
  const AUD = { all: "Sabko", bride: "Sirf Ladkiwale", groom: "Sirf Ladkewale", friends: "Sirf Dost", test: "Sirf test device" };
  const audOptions = sel => Object.entries(AUD).map(([k, v]) => `<option value="${k}"${k === sel ? " selected" : ""}>${v}</option>`).join("");
  let PIN = sessionStorage.getItem("ss_pin") || "";
  let feed = { overrides: {}, banner: null, pinned: null, messages: [] };
  let notified = {};

  function times(ev) {
    if (!ev.date || !ev.time) return null;
    const start = new Date(`${ev.date}T${ev.time}:00+05:30`).getTime();
    let end = ev.end ? new Date(`${ev.date}T${ev.end}:00+05:30`).getTime() : start + 3 * 3600000;
    if (end <= start) end += 86400000;
    return { start, end };
  }
  function autoState(ev, now = Date.now()) {
    const t = times(ev);
    if (!t) return "upcoming";
    return now >= t.end ? "done" : now >= t.start ? "live" : "upcoming";
  }
  const label = { live: "🔴 LIVE", done: "✓ Sampann", upcoming: "Aane wala" };
  const fmt = ms => new Date(ms).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

  async function admin(op, data = {}) {
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "admin", op, pin: PIN, ...data }) });
    const j = await r.json();
    if (!j.ok && /PIN/.test(j.error || "") && !$("#app").hidden) { toast(j.error); setTimeout(logout, 1500); }
    return j;
  }
  function pushResult(p) {
    if (!p) return;
    if (p.ok) toast("✅ Notification chala gaya");
    else toast("⚠️ Notification: " + (p.error || "failed"));
  }

  /* ---------- login ---------- */
  $("#login").addEventListener("submit", async e => {
    e.preventDefault();
    if (!API) { $("#loginMsg").textContent = "config.js mein albumScriptUrl set nahi hai."; return; }
    PIN = $("#pin").value.trim();
    $("#loginMsg").textContent = "Check ho raha hai...";
    try {
      const j = await admin("login");
      if (!j.ok) { $("#loginMsg").textContent = j.error || "Galat PIN"; PIN = ""; return; }
      sessionStorage.setItem("ss_pin", PIN);
      start(j);
    } catch (err) { $("#loginMsg").textContent = "Network error"; }
  });
  function logout() { sessionStorage.removeItem("ss_pin"); PIN = ""; location.reload(); }
  $("#logout").addEventListener("click", logout);

  async function start(info) {
    $("#login").hidden = true;
    $("#app").hidden = false;
    notified = info.notified || {};
    $("#autoNotify").checked = !!info.autoNotify;
    $("#setupStatus").innerHTML = `Push keys (server): ${info.pushReady ? '<b class="ok">✓ ready</b>' : '<b class="bad">✗ missing</b>'} · OneSignal App ID (config.js): ${APP_ID ? '<b class="ok">✓</b>' : '<b class="bad">✗</b>'}`;
    $("#cAud").innerHTML = audOptions("all");
    renderEvents();
    const evs = (C.events || []).map(ev => { const t = times(ev) || {}; return { name: ev.name, start: t.start || 0, end: t.end || 0, title: ev.notifyTitle || `${ev.name} LIVE hai`, message: ev.notify || `{name}, ${ev.name} shuru ho gaya hai! Jaldi aao 🎉` }; });
    admin("syncEvents", { events: evs, url: siteUrl }).catch(() => {});
    poll();
    setInterval(() => { if (!document.hidden) poll(); }, 8000);
    loadOneSignal();
  }

  /* ---------- events ---------- */
  function renderEvents() {
    const box = $("#events");
    box.innerHTML = (C.events || []).map((ev, i) => {
      const t = times(ev);
      return `<div class="cr-ev" data-i="${i}">
        <div class="cr-ev-top"><div><b>${esc(ev.name)}</b><small>${t ? fmt(t.start) : "Time TBA"}</small></div><span class="cr-status" data-now></span></div>
        <div class="cr-row">
          <button class="cr-btn" data-state="auto" type="button">Auto</button>
          <button class="cr-btn" data-state="upcoming" type="button">Abhi nahi</button>
          <button class="cr-btn live" data-state="live" type="button">🔴 LIVE</button>
          <button class="cr-btn" data-state="done" type="button">✓ Done</button>
        </div>
        <details><summary>Notification message</summary>
          <label class="cr-check"><input type="checkbox" data-notify checked> LIVE dabane par notification bhejo</label>
          <input data-title maxlength="80" value="${esc(ev.notifyTitle || ev.name + " LIVE hai")}">
          <textarea data-msg maxlength="300">${esc(ev.notify || `{name}, ${ev.name} shuru ho gaya hai! Jaldi aao 🎉`)}</textarea>
          <select data-aud>${audOptions("all")}</select>
        </details>
      </div>`;
    }).join("");
    box.querySelectorAll(".cr-ev").forEach(card => {
      const ev = C.events[+card.dataset.i];
      card.querySelectorAll("[data-state]").forEach(b => b.addEventListener("click", async () => {
        const state = b.dataset.state;
        const notify = state === "live" && $("[data-notify]", card).checked;
        const aud = $("[data-aud]", card).value;
        if (notify && !confirm(`${ev.name} LIVE + ${AUD[aud]} ko notification.${notified[ev.name] ? "\n\n(Is rasam ka notification pehle bhi ja chuka hai.)" : ""}\n\nPakka bhejein?`)) return;
        b.disabled = true;
        try {
          const j = await admin("setStatus", { event: ev.name, state, notify, title: $("[data-title]", card).value, message: $("[data-msg]", card).value, audience: aud, url: siteUrl });
          if (!j.ok) toast(j.error || "Failed");
          else {
            feed.overrides = j.overrides || {};
            if (notify) { notified[ev.name] = Date.now(); pushResult(j.push); } else toast(`${ev.name}: ${state === "auto" ? "Auto mode" : label[state]}`);
            paintEvents();
          }
        } catch (err) { toast("Network error"); }
        b.disabled = false;
      }));
    });
    paintEvents();
  }
  function paintEvents() {
    document.querySelectorAll(".cr-ev").forEach(card => {
      const ev = C.events[+card.dataset.i];
      const o = feed.overrides[ev.name];
      const st = o || autoState(ev);
      card.classList.toggle("is-live", st === "live");
      $("[data-now]", card).innerHTML = `${label[st]} <small>(${o ? "manual" : "auto"})</small>`;
      card.querySelectorAll("[data-state]").forEach(b => b.classList.toggle("sel", (o || "auto") === b.dataset.state));
    });
  }
  setInterval(paintEvents, 30000);

  /* ---------- custom push ---------- */
  $("#cSend").addEventListener("click", async () => {
    const message = $("#cMsg").value.trim();
    if (!message) { toast("Message likho"); return; }
    const aud = $("#cAud").value;
    if (!confirm(`${AUD[aud]} ko notification bhejein?\n\n${message}`)) return;
    try { const j = await admin("notify", { title: $("#cTitle").value, message, audience: aud, url: siteUrl }); if (!j.ok) toast(j.error); else { pushResult(j.push); if (j.push && j.push.ok) $("#cMsg").value = ""; } }
    catch (err) { toast("Network error"); }
  });
  $("#testPush").addEventListener("click", async () => {
    try { const j = await admin("notify", { title: "Test 🔔", message: "{name}, Control Room se test notification. Sab theek hai!", audience: "test", url: siteUrl }); if (!j.ok) toast(j.error); else pushResult(j.push); }
    catch (err) { toast("Network error"); }
  });
  $("#autoNotify").addEventListener("change", async e => {
    const j = await admin("autoNotify", { on: e.target.checked }).catch(() => null);
    toast(j && j.ok ? (e.target.checked ? "Auto-notify ON" : "Auto-notify OFF") : "Failed");
  });

  /* ---------- banner ---------- */
  $("#bSet").addEventListener("click", async () => {
    const text = $("#bText").value.trim();
    if (!text) { toast("Banner text likho"); return; }
    const j = await admin("banner", { text }).catch(() => null);
    if (j && j.ok) { toast("Banner lag gaya"); $("#bText").value = ""; poll(); } else toast("Failed");
  });
  $("#bClear").addEventListener("click", async () => { const j = await admin("banner", { text: "" }).catch(() => null); if (j && j.ok) { toast("Banner hata diya"); poll(); } });

  /* ---------- chat moderation ---------- */
  $("#sSend").addEventListener("click", async () => {
    const text = $("#sText").value.trim();
    if (!text) return;
    const j = await admin("say", { text, pin2: $("#sPin").checked }).catch(() => null);
    if (j && j.ok) { $("#sText").value = ""; $("#sPin").checked = false; toast("Chat mein bhej diya"); poll(); } else toast((j && j.error) || "Failed");
  });
  $("#msgs").addEventListener("click", async e => {
    const b = e.target.closest("button[data-op]");
    if (!b) return;
    const id = b.dataset.id, op = b.dataset.op;
    if (op === "deleteMsg" && !confirm("Yeh message delete karein?")) return;
    const j = await admin(op, { id }).catch(() => null);
    if (j && j.ok) { toast(op === "deleteMsg" ? "Delete ho gaya" : id ? "Pin ho gaya" : "Unpin ho gaya"); poll(); } else toast((j && j.error) || "Failed");
  });

  async function poll() {
    try {
      const r = await fetch(`${API}?action=feed&t=${Date.now()}`);
      const j = await r.json();
      if (!j.ok) return;
      feed = j;
      paintEvents();
      $("#bNow").textContent = j.banner ? `Abhi laga hai: "${j.banner.text}"` : "Koi banner nahi.";
      const p = j.pinned;
      $("#pinNow").innerHTML = p ? `📌 Pinned: <b>${esc(p.name)}:</b> ${esc(p.text)} <button class="cr-btn" data-op="pinMsg" data-id="" type="button">Unpin</button>` : "";
      const msgs = (j.messages || []).slice().sort((a, b) => b.ts - a.ts);
      $("#msgs").innerHTML = msgs.length ? msgs.map(m => `<div class="cr-msg${m.admin ? " admin" : ""}"><div><small>${esc(m.name)} · ${new Date(m.ts).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}</small><p>${esc(m.text)}</p></div><div class="cr-row"><button class="cr-btn" data-op="pinMsg" data-id="${esc(m.id)}" type="button">📌</button><button class="cr-btn danger" data-op="deleteMsg" data-id="${esc(m.id)}" type="button">🗑</button></div></div>`).join("") : '<p class="muted">Abhi koi message nahi.</p>';
    } catch (err) {}
  }
  $("#pinNow").addEventListener("click", async e => {
    const b = e.target.closest("button[data-op]");
    if (!b) return;
    const j = await admin("pinMsg", { id: "" }).catch(() => null);
    if (j && j.ok) { toast("Unpin ho gaya"); poll(); }
  });

  /* ---------- this phone as test device ---------- */
  let OS = null;
  function loadOneSignal() {
    if (!APP_ID) return;
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async OneSignal => {
      try {
        await OneSignal.init({ appId: APP_ID, serviceWorkerPath: base.slice(1) + "push/onesignal/OneSignalSDKWorker.js", serviceWorkerParam: { scope: base + "push/onesignal/" }, allowLocalhostAsSecureOrigin: location.hostname === "localhost" });
        OS = OneSignal;
      } catch (e) {}
    });
    const s = document.createElement("script");
    s.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
    s.defer = true;
    document.head.appendChild(s);
  }
  $("#testDevice").addEventListener("click", async () => {
    if (!APP_ID) { toast("config.js mein onesignalAppId daalo"); return; }
    if (!OS) { toast("Ek second, dobara tap karo"); return; }
    try {
      if (!OS.Notifications.permission) await OS.Notifications.requestPermission();
      if (!OS.Notifications.permission) { toast("Permission nahi mili"); return; }
      if (!OS.User.PushSubscription.optedIn) await OS.User.PushSubscription.optIn();
      await OS.User.addTags({ admin: "1", name: ADMIN });
      toast("✅ Yeh phone test device ban gaya");
    } catch (e) { toast("Failed: " + e.message); }
  });

  if (PIN && API) admin("login").then(j => { if (j.ok) start(j); }).catch(() => {});
})();
