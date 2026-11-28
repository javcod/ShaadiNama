(() => {
  const L = window.SSLive;
  const box = document.getElementById("chat");
  if (!L || !box) return;
  const $ = (s, r = document) => r.querySelector(s);
  const { esc, toast, store, guest, cid, SIDES, fmtTime, fmtDay, API } = L;
  const adminName = (L.C.adminName || "Prabhuji").trim();

  const list = $("#chatList"), form = $("#chatForm"), text = $("#chatText"), count = $("#chatCount");
  const who = $("#chatWho"), whoName = $("#chatName"), whoSide = $("#chatSide"), me = $("#chatMe"), newPill = $("#chatNew"), pin = $("#chatPin");
  const msgs = new Map();
  let mine = new Set(store.get("ss_mine", []));
  let firstPaint = true;

  whoSide.innerHTML = '<option value="">Kis taraf se? (optional)</option>' + Object.entries(SIDES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  function paintWho() {
    const g = guest.get();
    if (g.name) {
      who.hidden = true;
      me.hidden = false;
      $("b", me).textContent = g.name + (g.side ? ` · ${SIDES[g.side]}` : "");
    } else {
      who.hidden = false;
      me.hidden = true;
      whoName.value = "";
      whoSide.value = "";
    }
  }
  paintWho();
  document.addEventListener("ss:guest", paintWho);
  $("#chatChange").addEventListener("click", () => {
    const g = guest.get();
    who.hidden = false; me.hidden = true;
    whoName.value = g.name; whoSide.value = g.side;
    whoName.focus();
  });

  const nearBottom = () => list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  function bubble(m) {
    const own = mine.has(m.id);
    const side = m.side && SIDES[m.side] ? `<span class="cm-side">${SIDES[m.side]}</span>` : "";
    const tag = m.admin ? '<span class="cm-tag">Control Room</span>' : "";
    return `<div class="cm${own ? " own" : ""}${m.admin ? " admin" : ""}" data-id="${esc(m.id)}" data-ts="${m.ts}">
      <p class="cm-head"><b>${esc(m.name)}</b>${tag}${side}</p>
      <p class="cm-text">${esc(m.text)}</p>
      <time>${fmtTime(m.ts)}</time></div>`;
  }
  function paint() {
    const stick = firstPaint || nearBottom();
    const arr = Array.from(msgs.values()).sort((a, b) => a.ts - b.ts);
    if (!arr.length) {
      list.innerHTML = `<p class="chat-empty">Abhi koi message nahi. Pehla message aap likho! 👋</p>`;
    } else {
      let day = "", html = "";
      arr.forEach(m => {
        const d = fmtDay(m.ts);
        if (d !== day) { day = d; html += `<p class="cm-day"><span>${esc(d)}</span></p>`; }
        html += bubble(m);
      });
      const prevTop = list.scrollTop;
      list.innerHTML = html;
      if (!stick) list.scrollTop = prevTop;
    }
    if (stick) { list.scrollTop = list.scrollHeight; newPill.hidden = true; }
    else if (!firstPaint) newPill.hidden = false;
    firstPaint = false;
    paintPin();
  }
  function paintPin() {
    const p = L.feed.pinned;
    if (p && p.text) { pin.innerHTML = `<span>📌</span><p><b>${esc(p.name || adminName)}:</b> ${esc(p.text)}</p>`; pin.hidden = false; }
    else pin.hidden = true;
  }

  L.onFeed(j => {
    let changed = false;
    (j.messages || []).forEach(m => { if (!msgs.has(m.id)) { msgs.set(m.id, m); changed = true; } });
    (j.deleted || []).forEach(id => { if (msgs.delete(id)) changed = true; });
    while (msgs.size > 150) { const oldest = Array.from(msgs.values()).sort((a, b) => a.ts - b.ts)[0]; msgs.delete(oldest.id); }
    if (changed || firstPaint) paint(); else paintPin();
  });

  list.addEventListener("scroll", () => { if (nearBottom()) newPill.hidden = true; });
  newPill.addEventListener("click", () => { list.scrollTop = list.scrollHeight; newPill.hidden = true; });

  const io = new IntersectionObserver(es => es.forEach(e => { L.setFast(e.isIntersecting); document.body.classList.toggle("in-chat", e.isIntersecting); }), { threshold: 0.35 });
  io.observe(box);

  const grow = () => { text.style.height = "auto"; text.style.height = Math.min(text.scrollHeight, 140) + "px"; count.textContent = `${text.value.length}/300`; };
  text.addEventListener("input", grow);
  text.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); form.requestSubmit(); } });
  box.querySelectorAll(".chat-chips button").forEach(b => b.addEventListener("click", () => { text.value = b.dataset.text || b.textContent; grow(); text.focus(); }));

  let sending = false;
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (sending) return;
    if (!who.hidden) {
      const n = whoName.value.trim();
      if (!n) { toast("Pehle apna naam likho"); whoName.focus(); return; }
      guest.set({ name: n, side: whoSide.value });
      paintWho();
    }
    const msg = text.value.trim();
    if (!msg) { text.focus(); return; }
    if (!API) { toast("Chat jaldi shuru hogi"); return; }
    const g = guest.get();
    sending = true;
    form.classList.add("sending");
    try {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "chat", name: g.name, side: g.side, text: msg, cid }) });
      const j = await r.json();
      if (!j.ok) toast(j.error || "Message nahi gaya");
      else {
        mine.add(j.id);
        store.set("ss_mine", Array.from(mine).slice(-200));
        msgs.set(j.id, { id: j.id, ts: Date.now(), name: g.name, side: g.side, text: msg, admin: false });
        text.value = ""; grow();
        firstPaint = true; paint();
        L.refresh();
      }
    } catch (err) { toast("Network error, dobara try karo"); }
    sending = false;
    form.classList.remove("sending");
  });

  if (!API) list.innerHTML = `<p class="chat-empty">Chat shaadi ke dino mein khulegi.</p>`;
})();
