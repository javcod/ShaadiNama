(() => {
  const C = window.WEDDING || {};
  const API = (C.albumScriptUrl || "").trim();
  const APP_ID = (C.onesignalAppId || "").trim();
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = msg => { const t = $("#toast"); if (!t) return; t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2600); };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const SIDES = { bride: "Ladkiwale", groom: "Ladkewale", friends: "Dost" };
  const base = location.pathname.replace(/[^/]*$/, "");

  const guest = {
    get() { return store.get("ss_guest", { name: "", side: "" }); },
    set(g) { store.set("ss_guest", { name: (g.name || "").trim().slice(0, 40), side: SIDES[g.side] ? g.side : "" }); }
  };
  let cid = store.get("ss_cid", "");
  if (!cid) { cid = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set("ss_cid", cid); }

  /* ---------- event timing ---------- */
  function times(ev) {
    if (!ev.date || !ev.time) return null;
    const start = new Date(`${ev.date}T${ev.time}:00+05:30`).getTime();
    let end = ev.end ? new Date(`${ev.date}T${ev.end}:00+05:30`).getTime() : start + 3 * 3600000;
    if (end <= start) end += 86400000;
    return { start, end };
  }
  let feed = { overrides: {}, banner: null, pinned: null };
  function stateOf(ev, now = Date.now()) {
    const o = feed.overrides && feed.overrides[ev.name];
    if (o) return o;
    const t = times(ev);
    if (!t) return "upcoming";
    if (now >= t.end) return "done";
    if (now >= t.start) return "live";
    return "upcoming";
  }
  const fmtTime = ms => new Date(ms).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  const fmtDay = ms => new Date(ms).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const venueName = ev => (C.venues && C.venues[ev.venue] && C.venues[ev.venue].name) || "";

  /* ---------- feed polling (shared with chat) ---------- */
  const subs = [];
  let since = 0, timer = 0, fast = false, busy = false;
  async function refresh() {
    if (!API || busy) return;
    busy = true;
    try {
      const r = await fetch(`${API}?action=feed&since=${since}&t=${Date.now()}`);
      const j = await r.json();
      if (j.ok) {
        feed = { overrides: j.overrides || {}, banner: j.banner, pinned: j.pinned };
        (j.messages || []).forEach(m => { if (m.ts > since) since = m.ts; });
        subs.forEach(fn => { try { fn(j); } catch (e) {} });
        renderLive();
      }
    } catch (e) {}
    busy = false;
  }
  function schedule() {
    clearTimeout(timer);
    if (document.hidden) return;
    timer = setTimeout(async () => { await refresh(); schedule(); }, fast ? 9000 : 30000);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { refresh(); renderLive(); } schedule(); });

  /* ---------- live UI ---------- */
  const dock = document.createElement("div");
  dock.className = "live-dock";
  dock.innerHTML = '<div class="live-banner" id="liveBanner" hidden></div><a class="live-pill" id="livePill" href="#events" hidden></a>';
  document.body.appendChild(dock);

  function renderLive() {
    const evs = C.events || [];
    const now = Date.now();
    const live = [];
    evs.forEach(ev => {
      const st = stateOf(ev, now);
      if (st === "live") live.push(ev);
      const t = times(ev);
      const soon = st === "upcoming" && t && t.start - now < 3600000 && t.start > now;
      const layer = $$(".wash-layer").find(l => l.getAttribute("aria-label") === ev.name);
      if (layer) {
        let b = $(".ss-badge", layer);
        if (!b) { b = document.createElement("span"); const n = $(".wash-name", layer); (n || layer).insertAdjacentElement(n ? "beforebegin" : "afterbegin", b); }
        b.className = "ss-badge " + (st === "live" ? "is-live" : st === "done" ? "is-done" : soon ? "is-soon" : "is-hidden");
        b.textContent = st === "live" ? "● LIVE ABHI" : st === "done" ? "✓ Sampann" : soon ? "⏳ Jaldi shuru" : "";
      }
    });
    const pill = $("#livePill");
    if (live.length) {
      const ev = live[0];
      pill.innerHTML = `<span class="dot"></span><b>LIVE</b> ${esc(ev.name)} chal rahi hai${venueName(ev) ? ` · ${esc(venueName(ev))}` : ""}<span class="go">Dekho ›</span>`;
      pill.hidden = false;
    } else pill.hidden = true;
    document.title = (live.length ? "🔴 " : "") + document.title.replace(/^🔴 /, "");

    const bn = $("#liveBanner");
    const b = feed.banner;
    if (b && b.text && store.get("ss_banner_x", 0) !== b.ts) {
      bn.innerHTML = `<span class="lb-ico">📢</span><p>${esc(b.text)}</p><button aria-label="Band karo">×</button>`;
      bn.hidden = false;
      $("button", bn).onclick = () => { store.set("ss_banner_x", b.ts); bn.hidden = true; };
    } else bn.hidden = true;

    const list = $("#liveList");
    if (list) {
      list.innerHTML = evs.map(ev => {
        const st = stateOf(ev, now), t = times(ev);
        const when = t ? `${fmtDay(t.start)} · ${fmtTime(t.start)}` : "Samay jaldi batayenge";
        const chip = st === "live" ? '<span class="chip live">● LIVE</span>' : st === "done" ? '<span class="chip done">Sampann</span>' : '<span class="chip">Aane wala</span>';
        return `<li class="${st}"><div><b>${esc(ev.name)}</b><small>${esc(when)}${venueName(ev) ? " · " + esc(venueName(ev)) : ""}</small></div>${chip}</li>`;
      }).join("");
    }
  }
  setInterval(renderLive, 30000);

  /* ---------- PWA: service worker + install ---------- */
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});

  let deferredPrompt = null;
  const installBtn = $("#installBtn");
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredPrompt = e; if (installBtn) installBtn.hidden = false; });
  window.addEventListener("appinstalled", () => { if (installBtn) installBtn.hidden = true; toast("App install ho gaya! 🎉"); });
  if (installBtn) {
    if (isIOS && !standalone) installBtn.hidden = false;
    installBtn.addEventListener("click", async () => {
      if (deferredPrompt) { deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; installBtn.hidden = true; }
      else if (isIOS) iosGuide();
      else toast("Browser menu (⋮) mein 'Install app' ya 'Add to Home screen' dabao");
    });
  }

  function iosGuide() {
    let m = $("#iosGuide");
    if (!m) {
      m = document.createElement("div");
      m.id = "iosGuide";
      m.className = "ios-guide";
      m.innerHTML = `<div class="ios-card" role="dialog" aria-modal="true" aria-label="iPhone par app install karein">
        <button class="ios-x" aria-label="Band karo">×</button>
        <h3>iPhone par notifications ke liye</h3>
        <p>Apple sirf Home Screen app par notifications deta hai. 4 aasaan steps:</p>
        <ol>
          <li>Yeh page <b>Safari</b> mein kholo</li>
          <li>Neeche <b>Share</b> button <span class="ios-share">⬆︎</span> dabao</li>
          <li><b>Add to Home Screen</b> chuno, phir <b>Add</b></li>
          <li>Home Screen par naya app kholo aur <b>🔔 Updates chalu karo</b> dabao</li>
        </ol>
        <p class="muted small">iOS 16.4 ya usse naya chahiye.</p>
      </div>`;
      document.body.appendChild(m);
      m.addEventListener("click", e => { if (e.target === m || e.target.classList.contains("ios-x")) m.hidden = true; });
    }
    m.hidden = false;
  }

  /* ---------- push via OneSignal ---------- */
  let osReady = null;
  if (APP_ID) {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    osReady = new Promise(resolve => {
      window.OneSignalDeferred.push(async OneSignal => {
        try {
          await OneSignal.init({
            appId: APP_ID,
            serviceWorkerPath: base.slice(1) + "push/onesignal/OneSignalSDKWorker.js",
            serviceWorkerParam: { scope: base + "push/onesignal/" },
            allowLocalhostAsSecureOrigin: location.hostname === "localhost"
          });
          resolve(OneSignal);
        } catch (e) { resolve(null); }
      });
    });
    const s = document.createElement("script");
    s.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
    s.defer = true;
    document.head.appendChild(s);
  }
  let OS = null;
  if (osReady) osReady.then(o => { OS = o; paintPush(); });

  const pushForm = $("#pushForm"), pushMsg = $("#pushMsg");
  function sideRadios(container, name, value) {
    container.innerHTML = Object.entries(SIDES).map(([k, v]) => `<label><input type="radio" name="${name}" value="${k}"${value === k ? " checked" : ""}><span>${v}</span></label>`).join("");
  }
  function subscribed() { return !!(OS && OS.Notifications.permission && OS.User.PushSubscription.optedIn); }
  function paintPush() {
    if (!pushForm) return;
    const g = guest.get();
    if (!$("#pushName").value) $("#pushName").value = g.name;
    if (!$("#pushSide").children.length) sideRadios($("#pushSide"), "pushSide", g.side);
    const btn = $("#pushBtn");
    if (subscribed()) {
      pushForm.classList.add("on");
      btn.textContent = "✓ Updates chalu hain · naam update karo";
      pushMsg.textContent = `${g.name || "Aap"}, jaise hi koi rasam shuru hogi, aapko notification milega.`;
    } else if (isIOS && !standalone) {
      btn.textContent = "📲 Pehle app install karo";
      pushMsg.textContent = "iPhone par notifications ke liye site ko Home Screen par add karna zaroori hai.";
    } else if ("Notification" in window && Notification.permission === "denied") {
      btn.textContent = "🔔 Updates chalu karo";
      pushMsg.textContent = "Notifications block hain. Browser settings mein is site ke liye Notifications 'Allow' karo.";
    }
  }
  if (pushForm) {
    paintPush();
    pushForm.addEventListener("submit", async e => {
      e.preventDefault();
      const name = $("#pushName").value.trim();
      const side = ($("input[name=pushSide]:checked", pushForm) || {}).value || "";
      if (!name) { toast("Apna naam likho"); $("#pushName").focus(); return; }
      guest.set({ name, side });
      document.dispatchEvent(new CustomEvent("ss:guest"));
      if (isIOS && !standalone) { iosGuide(); return; }
      if (!("Notification" in window) || !("PushManager" in window)) { pushMsg.textContent = "Is browser mein notifications support nahi hain. Chrome (Android) ya iPhone par Home Screen app use karo."; return; }
      if (!APP_ID) { toast("Naam save ho gaya! Notifications jaldi shuru honge."); return; }
      if (!OS) { toast("Ek second... dobara tap karo"); return; }
      try {
        if (!OS.Notifications.permission) await OS.Notifications.requestPermission();
        if (!OS.Notifications.permission) { paintPush(); if (Notification.permission !== "denied") pushMsg.textContent = "Permission nahi mili. Dobara try karo aur 'Allow' dabao."; return; }
        if (!OS.User.PushSubscription.optedIn) await OS.User.PushSubscription.optIn();
        await OS.User.addTags({ name, side: side || "none" });
        toast(`Ho gaya ${name}! Ab har rasam ki khabar milegi 🔔`);
      } catch (err) { pushMsg.textContent = "Kuch gadbad hui, thodi der baad try karo."; }
      paintPush();
    });
  }

  window.SSLive = { C, API, esc, toast, store, guest, cid, SIDES, fmtTime, fmtDay, refresh, onFeed: fn => subs.push(fn), setFast(v) { const was = fast; fast = !!v; if (fast && !was) { refresh(); schedule(); } }, get feed() { return feed; } };

  renderLive();
  refresh().then(schedule);
})();
