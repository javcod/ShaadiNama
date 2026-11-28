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
    if (!standalone && (isIOS || /android/i.test(navigator.userAgent))) installBtn.hidden = false;
    installBtn.addEventListener("click", async () => {
      if (deferredPrompt) {
        const p = deferredPrompt;
        deferredPrompt = null;
        p.prompt();
        const r = await p.userChoice.catch(() => ({}));
        if (r.outcome === "accepted") { installBtn.hidden = true; toast("Install ho raha hai... Home Screen check karo 📲"); }
        else toast("Install nahi hua. Dobara try karne ke liye Chrome menu (⋮) > 'Install app' dabao");
      } else if (isIOS) iosGuide();
      else toast("Chrome menu (⋮) mein 'Install app' ya 'Add to Home screen' dabao");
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
            safari_web_id: "web.onesignal.auto.4b99c5db-a7c9-461a-8333-facb0838095d",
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
  if (osReady) osReady.then(o => { OS = o; if (OS && OS.Notifications.permission) { const g = guest.get(); if (g.name) OS.User.addTags({ name: g.name, side: g.side || "none" }).catch(() => {}); } });

  /* ---------- first-open gate: name + notifications ---------- */
  const html = document.documentElement;
  const gate = $("#gate");
  const inApp = /FBAN|FBAV|Instagram|Line\/|Snapchat|; wv\)/i.test(navigator.userAgent);
  const pushSupport = () => {
    if (isIOS && !standalone) return "ios-install";
    if (inApp) return "inapp";
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) return "unsupported";
    return "ok";
  };
  function sideRadios(container, name, value) {
    container.innerHTML = Object.entries(SIDES).map(([k, v]) => `<label><input type="radio" name="${name}" value="${k}"${value === k ? " checked" : ""}><span>${v}</span></label>`).join("");
  }
  function step(name) {
    $$(".gate-step", gate).forEach(el => { el.hidden = el.dataset.step !== name; });
    html.classList.add("gate-on");
  }
  function closeGate(remember = true) {
    if (remember) store.set("ss_onboarded", 1);
    html.classList.remove("gate-on");
    const g = guest.get();
    if (g.name) toast(`Swagat hai ${g.name}! 💛`);
  }
  async function waitOS(ms) {
    const t0 = Date.now();
    while (!OS && Date.now() - t0 < ms) await new Promise(r => setTimeout(r, 150));
    return OS;
  }
  let tries = 0;
  function pushHelp(kind) {
    const help = $("#gateHelp"), skip = $("#gateSkip"), btn = $("#gatePushBtn");
    help.hidden = false;
    if (kind === "denied") {
      help.innerHTML = `Notifications block ho gaye hain. Chalu karne ke liye:<ol><li>Address bar mein 🔒 lock icon dabao</li><li><b>Permissions</b> → <b>Notifications</b> → <b>Allow</b></li><li>Phir neeche button dabao</li></ol>`;
      btn.textContent = "🔄 Maine allow kar diya";
      btn.onclick = () => location.reload();
      skip.hidden = false;
    } else if (kind === "dismissed") {
      help.innerHTML = `Popup mein <b>Allow</b> dabana zaroori hai, tabhi rasmon ki khabar milegi.`;
      if (tries >= 2) skip.hidden = false;
    } else if (kind === "ios-install") {
      help.innerHTML = `iPhone par notifications sirf app se aate hain:<ol><li>Safari mein neeche <b>Share</b> <span class="ios-share">⬆︎</span> dabao</li><li><b>Add to Home Screen</b> → <b>Add</b></li><li>Home Screen se <b>ShaadiNama</b> kholo</li></ol>`;
      btn.hidden = true;
      skip.hidden = false;
      skip.textContent = "Abhi sirf website dekho";
    } else if (kind === "inapp") {
      help.innerHTML = `Yeh link app ke andar khula hai. Upar <b>⋮</b> dabao aur <b>Open in Chrome</b> (ya browser mein kholo) chuno.`;
      btn.hidden = true;
      skip.hidden = false;
      skip.textContent = "Abhi aise hi dekho";
    } else if (kind === "unsupported") {
      help.innerHTML = `Is browser mein notifications nahi chalte. Android par Chrome use karo.`;
      btn.hidden = true;
      skip.hidden = false;
      skip.textContent = "Site kholo →";
    } else if (kind === "error") {
      help.innerHTML = `Kuch gadbad hui. Internet check karke dobara try karo.`;
      skip.hidden = tries < 2;
    }
  }
  function afterPush() {
    if (deferredPrompt) { step("install"); $("#gateDoneText").textContent = `${guest.get().name}, ab har rasam ki khabar aapko milegi. App install kar lo, ek tap mein khulega.`; }
    else closeGate();
  }
  async function enablePush() {
    const btn = $("#gatePushBtn");
    tries++;
    if (!APP_ID) { closeGate(); return; }
    btn.disabled = true;
    const os = OS || await waitOS(4000);
    btn.disabled = false;
    if (!os) { pushHelp("error"); return; }
    try {
      if (!os.Notifications.permission) await os.Notifications.requestPermission();
      if (!os.Notifications.permission) { pushHelp(Notification.permission === "denied" ? "denied" : "dismissed"); return; }
      if (!os.User.PushSubscription.optedIn) await os.User.PushSubscription.optIn();
      const g = guest.get();
      await os.User.addTags({ name: g.name, side: g.side || "none" });
      afterPush();
    } catch (e) { pushHelp("error"); }
  }
  function showPushStep() {
    step("push");
    const sup = pushSupport();
    $("#gatePushText").textContent = `${guest.get().name}, jaise hi Haldi, Mehndi ya Shubh Vivah shuru hoga, aapke phone par turant khabar aayegi.`;
    if (sup !== "ok") { pushHelp(sup); return; }
    if ("Notification" in window && Notification.permission === "denied") pushHelp("denied");
  }
  if (gate) {
    const g0 = guest.get();
    $("#gateName").value = g0.name;
    sideRadios($("#gateSide"), "gateSide", g0.side);
    $("form[data-step=name]", gate).addEventListener("submit", e => {
      e.preventDefault();
      const name = $("#gateName").value.trim();
      if (name.length < 2) { toast("Apna naam likho"); $("#gateName").focus(); return; }
      if (/^prabhu/i.test(name) || /control room/i.test(name)) { toast("Yeh naam reserved hai, koi aur naam likho"); return; }
      guest.set({ name, side: ($("input[name=gateSide]:checked", gate) || {}).value || "" });
      document.dispatchEvent(new CustomEvent("ss:guest"));
      showPushStep();
    });
    $("#gatePushBtn").addEventListener("click", () => { if (!$("#gatePushBtn").onclick) enablePush(); });
    $("#gateSkip").addEventListener("click", () => {
      if (pushSupport() === "ios-install") { try { sessionStorage.setItem("ss_skip", "1"); } catch (e) {} closeGate(false); }
      else closeGate();
    });
    $("#gateEnter").addEventListener("click", () => closeGate());
    $("#gateInstall").addEventListener("click", async () => {
      if (deferredPrompt) { const p = deferredPrompt; deferredPrompt = null; p.prompt(); await p.userChoice.catch(() => {}); }
      closeGate();
    });

    const g = guest.get();
    const sup = pushSupport();
    const skippedNow = (() => { try { return sessionStorage.getItem("ss_skip") === "1"; } catch (e) { return false; } })();
    const granted = "Notification" in window && Notification.permission === "granted";
    if (!g.name) step("name");
    else if (sup === "ios-install" && !store.get("ss_onboarded", 0) && !skippedNow) showPushStep();
    else if (sup === "ok" && !granted && Notification.permission !== "denied" && APP_ID) showPushStep();
    else if (!store.get("ss_onboarded", 0)) closeGate();
    else html.classList.remove("gate-on");
  }

  window.SSLive = { C, API, esc, toast, store, guest, cid, SIDES, fmtTime, fmtDay, refresh, onFeed: fn => subs.push(fn), setFast(v) { const was = fast; fast = !!v; if (fast && !was) { refresh(); schedule(); } }, get feed() { return feed; } };

  renderLive();
  refresh().then(schedule);
})();
