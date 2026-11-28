(() => {
  const C = window.WEDDING;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2200); };
  const copy = async (text, msg) => {
    try { await navigator.clipboard.writeText(text); } catch {
      const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    toast(msg);
  };

  /* ---------- text ---------- */
  const names = `${C.groom} & ${C.bride}`;
  const wd = new Date(C.weddingStart);
  $("#brand").textContent = `${C.groom[0]} & ${C.bride[0]}`;
  $("#heroImg").src = C.hero.image;
  $("#heroKicker").textContent = C.hero.kicker;
  $("#heroGroom").textContent = C.groom;
  $("#heroBride").textContent = C.bride;
  $("#heroTag").textContent = C.hero.tagline;
  $("#heroPlace").textContent = C.hero.placeText;
  $("#footNames").textContent = names;
  $("#footDate").textContent = `${C.hero.dateText} · ${C.city}`;
  $("#footFamily").textContent = C.familyLine;
  $("#scratchDateText").textContent = `${C.hero.dateText} · ${C.city}`;
  $$(".hero .reveal").forEach((el, i) => setTimeout(() => el.classList.add("in"), 200 + i * 180));

  /* ---------- header ---------- */
  const hdr = $("#siteHeader");
  const onScroll = () => hdr.classList.toggle("solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- music (auto-plays, no manual control) ---------- */
  const audio = $("#bgm");
  audio.src = C.music;
  audio.volume = 0.55;
  audio.loop = true;
  const play = () => audio.play().catch(() => {});
  play();
  if (audio.paused) {
    const tryPlay = () => { play(); if (!audio.paused) cleanup(); };
    const cleanup = () => ["pointerdown", "touchstart", "keydown", "scroll"].forEach(ev => document.removeEventListener(ev, tryPlay));
    ["pointerdown", "touchstart", "keydown", "scroll"].forEach(ev => document.addEventListener(ev, tryPlay, { passive: true }));
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden && !audio.paused) { audio.pause(); audio._resume = true; } else if (!document.hidden && audio._resume) { audio._resume = false; play(); } });

  /* ---------- countdown ---------- */
  const cd = $("#countdown");
  const tick = () => {
    const ms = wd - Date.now();
    if (ms <= 0) { cd.classList.add("done"); cd.textContent = Date.now() - wd < 864e5 ? "The celebrations have begun!" : "Happily married!"; return false; }
    const s = Math.floor(ms / 1000);
    $("#cdD").textContent = Math.floor(s / 86400);
    $("#cdH").textContent = String(Math.floor(s % 86400 / 3600)).padStart(2, "0");
    $("#cdM").textContent = String(Math.floor(s % 3600 / 60)).padStart(2, "0");
    $("#cdS").textContent = String(s % 60).padStart(2, "0");
    return true;
  };
  if (tick()) { const h = setInterval(() => { if (!tick()) clearInterval(h); }, 1000); }

  /* ---------- scratch-to-reveal countdown ---------- */
  const scratchCard = $("#scratchCard"), scratchCanvas = $("#scratchCanvas"), scratchBtn = $("#scratchReveal");
  if (scratchCard && scratchCanvas && scratchCanvas.getContext) {
    const sctx = scratchCanvas.getContext("2d");
    let revealed = false, scratching = false, lastPt = null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const paintCoating = () => {
      const w = scratchCanvas.clientWidth, h = scratchCanvas.clientHeight;
      if (!w || !h) return;
      scratchCanvas.width = Math.round(w * dpr);
      scratchCanvas.height = Math.round(h * dpr);
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.globalCompositeOperation = "source-over";
      const g = sctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#e7c97c"); g.addColorStop(.55, "#c9a04a"); g.addColorStop(1, "#8a6a2a");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, w, h);
      sctx.fillStyle = "rgba(67,16,26,.35)";
      for (let i = 0; i < 70; i++) sctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      sctx.fillStyle = "#43101a";
      sctx.font = `600 ${Math.max(13, Math.min(w, h) * .09)}px Cinzel, Georgia, serif`;
      sctx.textAlign = "center"; sctx.textBaseline = "middle";
      sctx.fillText("✦ Scratch to reveal ✦", w / 2, h / 2);
    };

    const revealAll = () => {
      if (revealed) return;
      revealed = true;
      scratchCanvas.classList.add("revealed");
      setTimeout(() => { scratchCanvas.hidden = true; }, 650);
      setTimeout(() => {
        $("#scratchDate").classList.add("gone");
        $("#countdown").classList.add("show");
      }, 3000);
    };

    const ptFromEvent = e => {
      const r = scratchCanvas.getBoundingClientRect();
      const p = e.touches ? e.touches[0] : e;
      return [p.clientX - r.left, p.clientY - r.top];
    };
    const erase = (x1, y1, x2, y2) => {
      sctx.globalCompositeOperation = "destination-out";
      sctx.lineCap = "round"; sctx.lineJoin = "round";
      sctx.lineWidth = Math.max(30, scratchCanvas.clientWidth * .09);
      sctx.beginPath(); sctx.moveTo(x1, y1); sctx.lineTo(x2, y2); sctx.stroke();
    };
    const checkProgress = () => {
      const sw = 36, sh = 20;
      const off = document.createElement("canvas"); off.width = sw; off.height = sh;
      const octx = off.getContext("2d");
      octx.drawImage(scratchCanvas, 0, 0, sw, sh);
      const data = octx.getImageData(0, 0, sw, sh).data;
      let clear = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] < 80) clear++;
      if (clear / (sw * sh) > .5) revealAll();
    };
    let rafPending = false;
    const onMove = e => {
      if (!scratching || revealed) return;
      e.preventDefault();
      const [x, y] = ptFromEvent(e);
      if (lastPt) erase(lastPt[0], lastPt[1], x, y); else erase(x, y, x, y);
      lastPt = [x, y];
      if (!rafPending) { rafPending = true; requestAnimationFrame(() => { rafPending = false; checkProgress(); }); }
    };
    const onDown = e => { if (revealed) return; scratching = true; lastPt = null; onMove(e); };
    const onUp = () => { scratching = false; lastPt = null; };

    scratchCanvas.addEventListener("pointerdown", e => { scratchCanvas.setPointerCapture?.(e.pointerId); onDown(e); });
    scratchCanvas.addEventListener("pointermove", onMove);
    scratchCanvas.addEventListener("pointerup", onUp);
    scratchCanvas.addEventListener("pointercancel", onUp);
    scratchCanvas.addEventListener("pointerleave", onUp);
    scratchBtn.addEventListener("click", revealAll);
    window.addEventListener("resize", () => { if (!revealed) paintCoating(); });
    paintCoating();
  }

  /* ---------- moving photo strip (auto-scrolls, but fully draggable/swipeable) ---------- */
  const trackEl = $("#stripTrack"), stripEl = $("#strip");
  const cards = C.slides.map(sl => `<figure><img src="${esc(sl.src)}" alt="${esc(sl.caption || "")}" loading="lazy"><figcaption>${esc(sl.caption || "")}</figcaption></figure>`).join("");
  let reps = Math.max(2, Math.ceil(8 / Math.max(1, C.slides.length)) * 2);
  if (reps % 2) reps++;
  trackEl.innerHTML = cards.repeat(reps);
  stripEl.scrollLeft = 1; // nudge so iOS Safari doesn't clip the mask at the exact edge

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let stripDragging = false, stripIsMouse = false, stripResumeAt = 0, stripLastX = 0;
  const stripSpeed = 0.45; // px per frame (~27px/s)
  const stripLoop = () => {
    const half = trackEl.scrollWidth / 2;
    if (!stripDragging && !reduceMotion && half > 0 && performance.now() > stripResumeAt) {
      stripEl.scrollLeft += stripSpeed;
      if (stripEl.scrollLeft >= half) stripEl.scrollLeft -= half;
    }
    requestAnimationFrame(stripLoop);
  };
  requestAnimationFrame(stripLoop);

  // Pause on any pointer down (touch or mouse); native scrolling handles the actual touch swipe,
  // we only add manual drag-to-scroll for mouse (browsers don't do that natively).
  stripEl.addEventListener("pointerdown", e => {
    stripDragging = true; stripIsMouse = e.pointerType === "mouse"; stripLastX = e.clientX;
    if (stripIsMouse) { stripEl.classList.add("dragging"); stripEl.setPointerCapture?.(e.pointerId); }
  });
  stripEl.addEventListener("pointermove", e => {
    if (!stripDragging || !stripIsMouse) return;
    const dx = e.clientX - stripLastX;
    stripEl.scrollLeft -= dx;
    stripLastX = e.clientX;
    const half = trackEl.scrollWidth / 2;
    if (half > 0) {
      if (stripEl.scrollLeft < 0) stripEl.scrollLeft += half;
      if (stripEl.scrollLeft >= half) stripEl.scrollLeft -= half;
    }
  });
  const stripEndDrag = () => {
    if (!stripDragging) return;
    stripDragging = false;
    stripEl.classList.remove("dragging");
    stripResumeAt = performance.now() + 1500;
  };
  stripEl.addEventListener("pointerup", stripEndDrag);
  stripEl.addEventListener("pointercancel", stripEndDrag);
  stripEl.addEventListener("pointerleave", stripEndDrag);

  /* ---------- events ---------- */
  const ICONS = {
    haldi: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 20h28c0 8-6 13-14 13S6 28 6 20z"/><path d="M10 20c2-3 5-4 10-4s8 1 10 4"/><circle cx="16" cy="12" r="2"/><circle cx="23" cy="9" r="2"/><path d="M14 33l-2 3M26 33l2 3"/></svg>',
    mehndi: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M13 35V19l-3-6c-1-2 2-3 3-1l3 5V7c0-2 3-2 3 0v9-11c0-2 3-2 3 0v11-8c0-2 3-2 3 0v13c2-2 3-4 5-4 1 0 2 1 1 2l-5 9c-1 4-4 8-9 8"/><circle cx="20" cy="25" r="3"/><path d="M20 20v2M20 28v2M15 25h2M23 25h2"/></svg>',
    kalash: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 18h16c3 3 4 7 2 11-2 4-6 6-10 6s-8-2-10-6c-2-4-1-8 2-11z"/><path d="M14 18c0-2 2-3 6-3s6 1 6 3"/><path d="M20 15c-3-2-7-1-9-4 3-1 6 0 9 2 3-2 6-3 9-2-2 3-6 2-9 4z"/><circle cx="20" cy="9" r="3"/><path d="M14 26h12"/></svg>',
    vivah: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 6c3 4 5 7 5 10a5 5 0 01-10 0c0-3 2-6 5-10z"/><path d="M20 13c1 2 2 3 2 4a2 2 0 01-4 0c0-1 1-2 2-4z"/><path d="M8 27h24M10 27l3 7h14l3-7"/><path d="M6 23l4 4M34 23l-4 4"/></svg>',
    doli: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 14h34"/><path d="M11 14c0-5 4-8 9-8s9 3 9 8"/><path d="M12 14v14h16V14"/><path d="M16 18h8v10h-8z"/><path d="M8 32h24"/><path d="M12 28l-2 4M28 28l2 4"/></svg>',
    sangeet: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M15 30V10l16-3v19"/><circle cx="11" cy="30" r="4"/><circle cx="27" cy="26" r="4"/><path d="M15 15l16-3"/></svg>'
  };
  const fmtDate = d => new Date(d + "T12:00:00+05:30").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const fmtTime = t => { const [h, m] = t.split(":").map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
  const calLink = ev => {
    const v = C.venues[ev.venue];
    const d = ev.date.replace(/-/g, "");
    let dates;
    if (ev.time) {
      const e = (ev.end || ev.time).replace(":", "");
      dates = `${d}T${ev.time.replace(":", "")}00/${d}T${e}00`;
    } else {
      const nx = new Date(ev.date + "T00:00:00Z"); nx.setUTCDate(nx.getUTCDate() + 1);
      dates = `${d}/${nx.toISOString().slice(0, 10).replace(/-/g, "")}`;
    }
    const p = new URLSearchParams({ action: "TEMPLATE", text: `${ev.name} · ${names} Wedding`, dates, ctz: "Asia/Kolkata",
      details: `${ev.note}\nDress code: ${ev.dress}\n${location.href.split("#")[0]}`, location: v ? `${v.name}, ${v.address}` : C.city });
    return "https://calendar.google.com/calendar/render?" + p.toString();
  };
  /* ---------- events: colour-wash scroll ---------- */
  const WASH = { sangeet: "#5E1D35", haldi: "#B8770F", mehndi: "#2E5A23", kalash: "#8E4425", vivah: "#7A1F2B", doli: "#8E3A55" };
  const rgb = h => { const n = parseInt(h.replace("#", ""), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const washSec = $("#events"), layersEl = $("#washLayers"), photosEl = $("#washPhotos"), tintEl = $("#washTint"), wdots = $("#washDots");
  const N = C.events.length;
  washSec.style.setProperty("--n", N);
  const cols = C.events.map(ev => rgb(ev.wash || WASH[ev.icon] || "#7A1F2B"));
  C.events.forEach((ev, i) => {
    const v = C.venues[ev.venue];
    const when = [fmtDate(ev.date), ev.time ? fmtTime(ev.time) + (ev.name === "Shubh Vivah" ? " · Baraat 7:00 PM" : "") : "Time to be announced", v ? v.name : "Venue to be announced"].join(" · ");
    layersEl.insertAdjacentHTML("beforeend", `
      <article class="wash-layer" aria-label="${esc(ev.name)}">
        <p class="wash-name">${esc(ev.name)}</p>
        <h3 class="wash-slogan">${esc(ev.slogan || ev.name)}</h3>
        <p class="wash-meta">${esc(when)}</p>
        <p class="wash-note">${esc(ev.note)}</p>
        <div class="wash-dress"><b>Dress code</b><span>${esc(ev.dress)}</span><span class="sw">${ev.swatches.map(c => `<i style="background:${esc(c)}"></i>`).join("")}</span></div>
        <div class="wash-actions"><a class="btn btn-light small-btn" target="_blank" rel="noopener" href="${calLink(ev)}">Add to calendar</a>${v && v.mapQuery ? `<a class="btn btn-light small-btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(v.mapQuery)}">Directions</a>` : ""}</div>
      </article>`);
    photosEl.insertAdjacentHTML("beforeend", `<div class="wash-photo"${ev.photo ? ` style="background-image:url('${esc(ev.photo)}')"` : ""}></div>`);
    wdots.insertAdjacentHTML("beforeend", "<span></span>");
  });
  const wl = $$(".wash-layer", layersEl), wp = $$(".wash-photo", photosEl), wdd = $$("span", wdots), hint = $("#washHint");
  const sm = x => { x = Math.min(Math.max(x, 0), 1); return x * x * (3 - 2 * x); };
  const renderWash = p => {
    const i = Math.min(Math.floor(p), N - 1), f = p - i, j = Math.min(i + 1, N - 1), k = sm((f - .2) / .6);
    const c = cols[i].map((v, n) => Math.round(v + (cols[j][n] - v) * k));
    tintEl.style.background = `rgba(${c.join(",")},.84)`;
    const cur = Math.round(p);
    wl.forEach((el, n) => {
      const d = p - n, o = Math.max(0, 1 - Math.abs(d) * 1.75);
      el.style.opacity = o.toFixed(3);
      el.style.transform = `translateY(${(-d * 22).toFixed(2)}vh) scale(${(1 - Math.abs(d) * .1).toFixed(3)})`;
      el.style.visibility = o > 0 ? "visible" : "hidden";
      el.classList.toggle("active", n === cur);
    });
    wp.forEach((el, n) => {
      const d = p - n;
      el.style.opacity = Math.max(0, 1 - Math.abs(d) * 1.4).toFixed(3);
      el.style.transform = `scale(${(1.1 - Math.min(Math.abs(d), 1) * .05 - Math.max(0, d) * .02).toFixed(3)}) translateY(${(-d * 4).toFixed(2)}vh)`;
    });
    wdd.forEach((d, n) => d.classList.toggle("on", n === cur));
    hint.style.opacity = p < .15 ? 1 : 0;
  };
  const reduceWash = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceWash) {
    washSec.classList.add("static");
    wl.forEach((el, n) => { el.style.background = `rgb(${cols[n].join(",")})`; el.classList.add("active"); });
  } else {
    let washTicking = false;
    const onWash = () => {
      washTicking = false;
      const r = washSec.getBoundingClientRect(), span = washSec.offsetHeight - window.innerHeight;
      const prog = Math.min(Math.max(-r.top / Math.max(span, 1), 0), 1);
      renderWash(prog * (N - 1));
    };
    window.addEventListener("scroll", () => { if (!washTicking) { washTicking = true; requestAnimationFrame(onWash); } }, { passive: true });
    window.addEventListener("resize", onWash);
    onWash();
  }

  /* ---------- venue ---------- */
  const pv = C.venues.palace;
  $("#venueName").textContent = pv.name;
  $("#venueAddr").textContent = pv.address;
  $("#venueWhen").textContent = "Shubh Vivah · Friday 11 December · 6:30 PM onwards";
  $("#dirBtn").href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(pv.mapQuery)}`;
  $("#copyAddr").addEventListener("click", () => copy(`${pv.name}, ${pv.address}`, "Address copied"));

  /* ---------- hashtags ---------- */
  const tags = $("#tags");
  C.hashtags.forEach(h => {
    const b = document.createElement("button");
    b.className = "tag"; b.textContent = h;
    b.addEventListener("click", () => copy(h, `${h} copied`));
    tags.appendChild(b);
  });

  /* ---------- nav + reveal ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
  $$(".fade-up").forEach(el => io.observe(el));
  const navLinks = $$("#topnav a");
  const so = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  ["moments", "events", "updates", "venue", "album", "wishes", "chat"].forEach(id => { const el = document.getElementById(id); if (el) so.observe(el); });

  /* ---------- album ---------- */
  const API = (C.albumScriptUrl || "").trim();
  const gallery = $("#gallery"), moreBtn = $("#moreBtn");
  const MAX = 30 * 1024 * 1024;
  let files = [], shown = 0;
  if (C.albumFolderUrl) { $("#folderBtn").href = C.albumFolderUrl; $("#folderBtn").hidden = false; }
  if (C.uploadCode) $("#codeField").hidden = false;
  try { $("#upName").value = localStorage.getItem("wedName") || ""; } catch {}

  const thumb = (id, w) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w}`;
  const renderMore = () => {
    const next = files.slice(shown, shown + 24);
    next.forEach((f, k) => {
      const i = shown + k;
      const isVid = (f.mime || "").startsWith("video/");
      gallery.insertAdjacentHTML("beforeend", `<button class="g" data-i="${i}" aria-label="Open photo ${i + 1}"><img src="${thumb(f.id, 500)}" alt="" loading="lazy" onerror="this.style.opacity=0">${isVid ? '<span class="play">▶</span>' : ""}${f.by ? `<span class="by">${esc(f.by)}</span>` : ""}</button>`);
    });
    shown += next.length;
    moreBtn.hidden = shown >= files.length;
  };
  const loadGallery = async () => {
    if (!API) { gallery.innerHTML = '<p class="gallery-empty">Guest photos will appear here.</p>'; return; }
    try {
      const r = await fetch(`${API}?action=list&t=${Date.now()}`);
      const j = await r.json();
      files = j.files || [];
      gallery.innerHTML = ""; shown = 0;
      $("#galleryCount").textContent = files.length ? `(${files.length})` : "";
      if (!files.length) gallery.innerHTML = '<p class="gallery-empty">Be the first to add a photo!</p>';
      else renderMore();
    } catch (e) {
      gallery.innerHTML = '<p class="gallery-empty">Couldn’t load the album right now. Please try again later.</p>';
    }
  };
  moreBtn.addEventListener("click", renderMore);

  const shrink = async file => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 8 * 1024 * 1024) return file;
    try {
      const bmp = await createImageBitmap(file);
      const s = Math.min(1, 3200 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
      cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
      const blob = await new Promise(res => cv.toBlob(res, "image/jpeg", 0.9));
      return blob ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file;
    } catch { return file; }
  };
  const toB64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(f); });

  const queue = $("#queue");
  const uploadOne = async file => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${esc(file.name)}</span><span class="st muted">Preparing…</span><span class="bar"><i></i></span>`;
    queue.prepend(li);
    const st = $(".st", li), bar = $(".bar i", li);
    const fail = m => { st.textContent = m; st.className = "st err"; bar.style.width = "100%"; bar.style.background = "#a3222f"; return false; };
    if (!/^(image|video)\//.test(file.type) && !/\.(heic|heif)$/i.test(file.name)) return fail("Only photos and videos");
    const f = await shrink(file);
    if (f.size > MAX) return fail("Too large (max 30 MB)");
    bar.style.width = "15%";
    const data = await toB64(f);
    st.textContent = "Uploading…"; bar.style.width = "35%";
    let p = 35; const fake = setInterval(() => { p = Math.min(92, p + (92 - p) * 0.08); bar.style.width = p + "%"; }, 400);
    try {
      const by = $("#upName").value.trim();
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "upload", name: f.name, type: f.type || "image/heic", data, by, code: $("#upCode").value.trim() }) });
      const j = await r.json();
      clearInterval(fake);
      if (!j.ok) return fail(j.error || "Upload failed");
      bar.style.width = "100%"; st.textContent = "Added ✓"; st.className = "st ok";
      return true;
    } catch (e) { clearInterval(fake); return fail("Network error, try again"); }
  };
  const handle = async list => {
    if (!API) { toast("The album opens soon"); return; }
    const arr = [...list];
    if (!arr.length) return;
    try { localStorage.setItem("wedName", $("#upName").value.trim()); } catch {}
    let ok = 0, i = 0;
    const worker = async () => { while (i < arr.length) { const f = arr[i++]; if (await uploadOne(f)) ok++; } };
    await Promise.all([worker(), worker()]);
    if (ok) { toast(`${ok} added to the album. Thank you!`); loadGallery(); }
  };
  if (!API) { $("#albumOff").hidden = false; $("#drop").style.opacity = .55; }
  $("#fileInput").addEventListener("change", e => { handle(e.target.files); e.target.value = ""; });
  const drop = $("#drop");
  ["dragenter", "dragover"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => handle(e.dataTransfer.files));

  /* lightbox */
  const lb = $("#lightbox"), stage = $("#lbStage");
  let li = 0;
  const show = i => {
    li = (i + files.length) % files.length;
    const f = files[li];
    stage.innerHTML = (f.mime || "").startsWith("video/")
      ? `<iframe src="https://drive.google.com/file/d/${encodeURIComponent(f.id)}/preview" allow="autoplay" allowfullscreen></iframe>`
      : `<img src="${thumb(f.id, 2000)}" alt="">`;
    $("#lbCap").textContent = `${f.by ? "Shared by " + f.by + " · " : ""}${li + 1} / ${files.length}`;
    lb.hidden = false;
  };
  gallery.addEventListener("click", e => { const b = e.target.closest(".g"); if (b) show(+b.dataset.i); });
  $("#lbClose").addEventListener("click", () => { lb.hidden = true; stage.innerHTML = ""; });
  $("#lbPrev").addEventListener("click", () => show(li - 1));
  $("#lbNext").addEventListener("click", () => show(li + 1));
  document.addEventListener("keydown", e => {
    if (lb.hidden) return;
    if (e.key === "Escape") { lb.hidden = true; stage.innerHTML = ""; }
    if (e.key === "ArrowLeft") show(li - 1);
    if (e.key === "ArrowRight") show(li + 1);
  });
  loadGallery();

  /* ---------- wishes wall ---------- */
  const wishForm = $("#wishForm"), wishNameEl = $("#wishName"), wishMsgEl = $("#wishMsg"), wishWall = $("#wishesWall"), wishSubmitBtn = $("#wishSubmit"), wishMoreBtn = $("#wishesMore");
  let wishes = [], wishShown = 0;
  const wishCard = w => `
    <article class="wish-card">
      <p class="wish-msg">${esc(w.message)}</p>
      <p class="wish-by">— ${esc(w.name || "A well-wisher")}</p>
    </article>`;
  const renderWishesMore = () => {
    const next = wishes.slice(wishShown, wishShown + 12);
    wishWall.insertAdjacentHTML("beforeend", next.map(wishCard).join(""));
    wishShown += next.length;
    wishMoreBtn.hidden = wishShown >= wishes.length;
  };
  const loadWishes = async () => {
    if (!API) { wishWall.innerHTML = '<p class="wishes-empty">Wishes will open soon. Check back on the wedding days!</p>'; return; }
    try {
      const r = await fetch(`${API}?action=wishes&t=${Date.now()}`);
      const j = await r.json();
      if (!j.ok) { wishWall.innerHTML = '<p class="wishes-empty">Wishes will open soon. Check back on the wedding days!</p>'; return; }
      wishes = j.wishes || []; wishShown = 0; wishWall.innerHTML = "";
      if (!wishes.length) wishWall.innerHTML = '<p class="wishes-empty">Be the first to leave a blessing for the couple!</p>';
      else renderWishesMore();
    } catch (e) {
      wishWall.innerHTML = '<p class="wishes-empty">Couldn’t load wishes right now. Please try again later.</p>';
    }
  };
  wishMoreBtn.addEventListener("click", renderWishesMore);
  if (wishForm) {
    try { wishNameEl.value = localStorage.getItem("wedName") || ""; } catch {}
    wishForm.addEventListener("submit", async e => {
      e.preventDefault();
      const message = wishMsgEl.value.trim();
      if (!message) return;
      if (!API) { toast("Wishes open soon"); return; }
      wishSubmitBtn.disabled = true; wishSubmitBtn.textContent = "Sending…";
      try {
        const by = wishNameEl.value.trim();
        try { localStorage.setItem("wedName", by); } catch {}
        const codeEl = $("#upCode");
        const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "wish", name: by, message, code: codeEl ? codeEl.value.trim() : "" }) });
        const j = await r.json();
        if (!j.ok) toast(j.error || "Could not send, try again");
        else { toast("Thank you for your wishes!"); wishMsgEl.value = ""; loadWishes(); }
      } catch (e) { toast("Network error, try again"); }
      wishSubmitBtn.disabled = false; wishSubmitBtn.textContent = "Send your wishes";
    });
    loadWishes();
  }
})();
