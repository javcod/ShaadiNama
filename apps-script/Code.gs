/**
 * Wedding photo album + wishes wall backend (Google Apps Script).
 * Deploy: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 */
const FOLDER_ID = '1nrUSpvbTU05Zx7bah58QsW9uAYqmVMRe';
const WISHES_SHEET_ID = '1bAjU1yr19ecFpVg-Dgwx1CgotaNw_HZx6iBc-ih3pVQ'; // a blank Google Sheet to store guest wishes
const UPLOAD_CODE = '';               // optional: set a code and put the same in js/config.js
const MAX_BYTES = 30 * 1024 * 1024;   // 30 MB per file
const MAX_PER_HOUR = 300;             // simple flood guard for photo uploads
const MAX_WISH_LEN = 400;             // characters per wish
const MAX_WISHES_PER_HOUR = 200;      // simple flood guard for wishes
const MAX_SONG_LEN = 120;             // characters per song request
const MAX_SONGS_PER_HOUR = 300;       // simple flood guard for song requests
const ALLOWED = /^(image\/|video\/)/;

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'list';
  if (action === 'list') return listPhotos_();
  if (action === 'wishes') return listWishes_();
  if (action === 'feed') return feed_(e.parameter);
  return json_({ ok: false, error: 'Unknown action' });
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Bad request' }); }
  if (body.action === 'upload') return handleUpload_(body);
  if (body.action === 'wish') return handleWish_(body);
  if (body.action === 'chat') return handleChat_(body);
  if (body.action === 'admin') return handleAdmin_(body);
  return json_({ ok: false, error: 'Unknown action' });
}

/* ---------- photo album ---------- */

function listPhotos_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('list');
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  const it = DriveApp.getFolderById(FOLDER_ID).getFiles();
  const files = [];
  while (it.hasNext()) {
    const f = it.next();
    const mime = f.getMimeType();
    if (!ALLOWED.test(mime) && !/\.(heic|heif)$/i.test(f.getName())) continue;
    files.push({ id: f.getId(), name: f.getName(), mime: mime, by: f.getDescription() || '', created: f.getDateCreated().getTime() });
  }
  files.sort((a, b) => b.created - a.created);
  const out = JSON.stringify({ ok: true, files: files });
  if (out.length < 90000) cache.put('list', out, 20);
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

function handleUpload_(body) {
  try {
    if (UPLOAD_CODE && String(body.code || '').trim() !== UPLOAD_CODE) return json_({ ok: false, error: 'Wrong album code' });
    const type = String(body.type || '');
    const name = String(body.name || 'photo').replace(/[^\w.\- ()]/g, '_').slice(0, 120);
    if (!ALLOWED.test(type) && !/\.(heic|heif)$/i.test(name)) return json_({ ok: false, error: 'Only photos and videos' });
    const bytes = Utilities.base64Decode(String(body.data || ''));
    if (!bytes.length) return json_({ ok: false, error: 'Empty file' });
    if (bytes.length > MAX_BYTES) return json_({ ok: false, error: 'Too large (max 30 MB)' });

    const props = PropertiesService.getScriptProperties();
    const hourKey = 'h' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMddHH');
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    const n = Number(props.getProperty(hourKey) || 0);
    if (n >= MAX_PER_HOUR) { lock.releaseLock(); return json_({ ok: false, error: 'Album is busy, please try again in a while' }); }
    props.setProperty(hourKey, String(n + 1));
    lock.releaseLock();

    const by = String(body.by || '').replace(/[<>]/g, '').slice(0, 60);
    const stamp = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd-HHmmss');
    const blob = Utilities.newBlob(bytes, type || 'application/octet-stream', stamp + (by ? ' - ' + by : '') + ' - ' + name);
    const file = DriveApp.getFolderById(FOLDER_ID).createFile(blob);
    if (by) file.setDescription(by);
    CacheService.getScriptCache().remove('list');
    return json_({ ok: true, id: file.getId() });
  } catch (err) {
    return json_({ ok: false, error: 'Upload failed, please try again' });
  }
}

/* ---------- wishes wall ---------- */

function getWishesSheet_() {
  const ss = SpreadsheetApp.openById(WISHES_SHEET_ID);
  let sheet = ss.getSheetByName('Wishes');
  if (!sheet) {
    sheet = ss.insertSheet('Wishes');
    sheet.appendRow(['Timestamp', 'Name', 'Message']);
  }
  return sheet;
}

function listWishes_() {
  try {
    const cache = CacheService.getScriptCache();
    const hit = cache.get('wishes');
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    const sheet = getWishesSheet_();
    const last = sheet.getLastRow();
    const rows = last > 1 ? sheet.getRange(2, 1, last - 1, 3).getValues() : [];
    const wishes = rows
      .filter(r => r[2])
      .map(r => ({ created: new Date(r[0]).getTime(), name: String(r[1] || 'A well-wisher'), message: String(r[2]) }))
      .sort((a, b) => b.created - a.created)
      .slice(0, 200);
    const out = JSON.stringify({ ok: true, wishes: wishes });
    if (out.length < 90000) cache.put('wishes', out, 20);
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return json_({ ok: false, error: 'Wishes are not set up yet' });
  }
}

function handleWish_(body) {
  try {
    if (UPLOAD_CODE && String(body.code || '').trim() !== UPLOAD_CODE) return json_({ ok: false, error: 'Wrong album code' });
    const name = String(body.name || '').replace(/[<>]/g, '').trim().slice(0, 60) || 'A well-wisher';
    const message = String(body.message || '').replace(/[<>]/g, '').trim().slice(0, MAX_WISH_LEN);
    if (!message) return json_({ ok: false, error: 'Please write a message' });

    const props = PropertiesService.getScriptProperties();
    const hourKey = 'wh' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMddHH');
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    const n = Number(props.getProperty(hourKey) || 0);
    if (n >= MAX_WISHES_PER_HOUR) { lock.releaseLock(); return json_({ ok: false, error: 'Too many wishes right now, please try again shortly' }); }
    props.setProperty(hourKey, String(n + 1));
    lock.releaseLock();

    getWishesSheet_().appendRow([new Date(), name, message]);
    CacheService.getScriptCache().remove('wishes');
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'Could not post your wish, please try again' });
  }
}

/** Run once from the editor to authorise access and check the folder/sheet IDs. */
function setupCheck() {
  const folder = DriveApp.getFolderById(FOLDER_ID);
  Logger.log('Folder OK: ' + folder.getName() + ' | sharing: ' + folder.getSharingAccess());
  const sheet = getWishesSheet_();
  Logger.log('Wishes sheet OK: ' + sheet.getParent().getName());
  Logger.log('Chat sheet OK: ' + getChatSheet_().getName());
  const p = PropertiesService.getScriptProperties();
  Logger.log('ADMIN_PIN set: ' + !!p.getProperty('ADMIN_PIN'));
  Logger.log('ONESIGNAL_APP_ID set: ' + !!p.getProperty('ONESIGNAL_APP_ID'));
  Logger.log('ONESIGNAL_REST_KEY set: ' + !!p.getProperty('ONESIGNAL_REST_KEY'));
}

/** Run once from the editor to switch on scheduled auto-notifications (checks every 5 minutes). */
function setupAutoNotify() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'autoNotifyTick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('autoNotifyTick').timeBased().everyMinutes(5).create();
  Logger.log('Auto-notify trigger installed. Turn it on/off from the Control Room.');
}


/* ---------- live status, family chat, control room ---------- */

const MAX_CHAT_LEN = 300;
const CHAT_KEEP = 120;
const MAX_CHATS_PER_HOUR = 600;
const ADMIN_NAME = 'Prabhuji';
const SIDES = { bride: "Ladkiwale", groom: "Ladkewale", friends: "Dost" };

function props_() { return PropertiesService.getScriptProperties(); }
function getJson_(key, dflt) { try { return JSON.parse(props_().getProperty(key)) || dflt; } catch (e) { return dflt; } }
function setJson_(key, val) { props_().setProperty(key, JSON.stringify(val)); CacheService.getScriptCache().remove('feed'); }
function clean_(v, n) { return String(v || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }

function getChatSheet_() {
  const ss = SpreadsheetApp.openById(WISHES_SHEET_ID);
  let sheet = ss.getSheetByName('Chat');
  if (!sheet) {
    sheet = ss.insertSheet('Chat');
    sheet.appendRow(['Id', 'Timestamp', 'Name', 'Side', 'Message', 'Role', 'Deleted']);
  }
  return sheet;
}

function buildFeed_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('feed');
  if (hit) return JSON.parse(hit);
  const sheet = getChatSheet_();
  const last = sheet.getLastRow();
  const start = Math.max(2, last - CHAT_KEEP + 1);
  const rows = last >= 2 ? sheet.getRange(start, 1, last - start + 1, 7).getValues() : [];
  const messages = [], deleted = [];
  rows.forEach(r => {
    if (!r[0]) return;
    if (r[6]) { deleted.push(String(r[0])); return; }
    messages.push({ id: String(r[0]), ts: new Date(r[1]).getTime(), name: String(r[2]), side: String(r[3] || ''), text: String(r[4]), admin: r[5] === 'admin' });
  });
  const feed = {
    overrides: getJson_('OVERRIDES', {}),
    banner: getJson_('BANNER', null),
    pinned: getJson_('PINNED', null),
    messages: messages,
    deleted: deleted
  };
  const str = JSON.stringify(feed);
  if (str.length < 95000) cache.put('feed', str, 4);
  return feed;
}

function feed_(p) {
  try {
    const since = Number((p && p.since) || 0);
    const f = buildFeed_();
    const msgs = since ? f.messages.filter(m => m.ts > since) : f.messages;
    return json_({ ok: true, now: Date.now(), overrides: f.overrides, banner: f.banner, pinned: f.pinned, messages: msgs, deleted: f.deleted });
  } catch (err) {
    return json_({ ok: false, error: 'Feed not ready' });
  }
}

function rate_(key, limit, seconds) {
  const cache = CacheService.getScriptCache();
  const n = Number(cache.get(key) || 0);
  if (n >= limit) return false;
  cache.put(key, String(n + 1), seconds);
  return true;
}

function appendChat_(name, side, text, role) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  getChatSheet_().appendRow([id, new Date(), name, side, text, role, '']);
  lock.releaseLock();
  CacheService.getScriptCache().remove('feed');
  return id;
}

function handleChat_(body) {
  try {
    const name = clean_(body.name, 40);
    const text = clean_(body.text, MAX_CHAT_LEN);
    const side = SIDES[body.side] ? body.side : '';
    const cid = clean_(body.cid, 40) || 'anon';
    if (!name) return json_({ ok: false, error: 'Pehle apna naam likho' });
    if (!text) return json_({ ok: false, error: 'Kuch toh likho' });
    if (/^prabhu/i.test(name) || /control room/i.test(name)) return json_({ ok: false, error: 'Yeh naam reserved hai, koi aur naam likho' });
    if (!rate_('c3_' + cid, 1, 3)) return json_({ ok: false, error: 'Thoda ruk ke bhejo' });
    if (!rate_('c10_' + cid, 25, 600)) return json_({ ok: false, error: 'Bahut messages ho gaye, thodi der baad try karo' });
    if (!rate_('chour_' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMddHH'), MAX_CHATS_PER_HOUR, 3600)) return json_({ ok: false, error: 'Chat abhi busy hai, thodi der baad try karo' });
    const id = appendChat_(name, side, text, 'guest');
    return json_({ ok: true, id: id });
  } catch (err) {
    return json_({ ok: false, error: 'Message nahi gaya, dobara try karo' });
  }
}

function checkPin_(pin) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pinfails') || 0);
  if (fails >= 8) return 'locked';
  const real = props_().getProperty('ADMIN_PIN');
  if (real && String(pin || '') === real) return 'ok';
  cache.put('pinfails', String(fails + 1), 900);
  return 'bad';
}

function handleAdmin_(body) {
  const auth = checkPin_(body.pin);
  if (auth === 'locked') return json_({ ok: false, error: 'Bahut galat PIN. 15 minute baad try karo.' });
  if (auth !== 'ok') return json_({ ok: false, error: 'Galat PIN' });
  try {
    const op = body.op;
    if (op === 'login') {
      return json_({ ok: true, autoNotify: props_().getProperty('AUTO_NOTIFY') === '1', notified: getJson_('NOTIFIED', {}), pushReady: !!(props_().getProperty('ONESIGNAL_APP_ID') && props_().getProperty('ONESIGNAL_REST_KEY')) });
    }
    if (op === 'syncEvents') {
      const evs = (body.events || []).slice(0, 20).map(ev => ({ name: clean_(ev.name, 60), start: Number(ev.start) || 0, end: Number(ev.end) || 0, title: clean_(ev.title, 80), message: clean_(ev.message, 300) }));
      props_().setProperty('EVENTS', JSON.stringify(evs));
      if (body.url && /^https:\/\//.test(body.url)) props_().setProperty('SITE_URL', String(body.url).slice(0, 300));
      return json_({ ok: true });
    }
    if (op === 'setStatus') {
      const name = clean_(body.event, 60);
      const state = body.state;
      const o = getJson_('OVERRIDES', {});
      if (state === 'auto') delete o[name];
      else if (['live', 'done', 'upcoming'].indexOf(state) >= 0) o[name] = state;
      else return json_({ ok: false, error: 'Bad state' });
      setJson_('OVERRIDES', o);
      let push = null;
      if (state === 'live' && body.notify) {
        push = sendPush_(body.title, body.message, body.audience, body.url);
        const n = getJson_('NOTIFIED', {}); n[name] = Date.now(); props_().setProperty('NOTIFIED', JSON.stringify(n));
      }
      return json_({ ok: true, overrides: o, push: push });
    }
    if (op === 'notify') {
      return json_({ ok: true, push: sendPush_(body.title, body.message, body.audience, body.url) });
    }
    if (op === 'banner') {
      const text = clean_(body.text, 200);
      setJson_('BANNER', text ? { text: text, ts: Date.now() } : null);
      return json_({ ok: true });
    }
    if (op === 'say') {
      const text = clean_(body.text, MAX_CHAT_LEN);
      if (!text) return json_({ ok: false, error: 'Empty' });
      const id = appendChat_(ADMIN_NAME, '', text, 'admin');
      if (body.pin2) setJson_('PINNED', { id: id, name: ADMIN_NAME, text: text, ts: Date.now() });
      return json_({ ok: true, id: id });
    }
    if (op === 'deleteMsg') {
      const id = String(body.id || '');
      const sheet = getChatSheet_();
      const last = sheet.getLastRow();
      if (last < 2) return json_({ ok: false, error: 'Not found' });
      const ids = sheet.getRange(2, 1, last - 1, 1).getValues();
      for (let i = ids.length - 1; i >= 0; i--) {
        if (String(ids[i][0]) === id) {
          sheet.getRange(i + 2, 7).setValue('yes');
          const pin = getJson_('PINNED', null);
          if (pin && pin.id === id) setJson_('PINNED', null);
          CacheService.getScriptCache().remove('feed');
          return json_({ ok: true });
        }
      }
      return json_({ ok: false, error: 'Not found' });
    }
    if (op === 'pinMsg') {
      if (!body.id) { setJson_('PINNED', null); return json_({ ok: true }); }
      const m = buildFeed_().messages.filter(x => x.id === String(body.id))[0];
      if (!m) return json_({ ok: false, error: 'Not found' });
      setJson_('PINNED', { id: m.id, name: m.name, text: m.text, ts: Date.now() });
      return json_({ ok: true });
    }
    if (op === 'autoNotify') {
      props_().setProperty('AUTO_NOTIFY', body.on ? '1' : '0');
      return json_({ ok: true, autoNotify: !!body.on });
    }
    if (op === 'resetNotified') {
      props_().setProperty('NOTIFIED', '{}');
      return json_({ ok: true });
    }
    return json_({ ok: false, error: 'Unknown op' });
  } catch (err) {
    return json_({ ok: false, error: 'Server error: ' + err.message });
  }
}

function personalise_(s) {
  return String(s || '').replace(/\{name\}/g, '{{ name | default: "Guest" }}');
}

function sendPush_(title, message, audience, url) {
  const appId = props_().getProperty('ONESIGNAL_APP_ID');
  const key = props_().getProperty('ONESIGNAL_REST_KEY');
  if (!appId || !key) return { ok: false, error: 'OneSignal keys Script Properties mein set nahi hain' };
  const text = clean_(message, 300);
  if (!text) return { ok: false, error: 'Message khaali hai' };
  const link = (url && /^https:\/\//.test(url)) ? url : (props_().getProperty('SITE_URL') || '');
  const payload = {
    app_id: appId,
    target_channel: 'push',
    headings: { en: personalise_(clean_(title, 80) || 'Sarvesh & Shivangi') },
    contents: { en: personalise_(text) }
  };
  if (link) payload.url = link;
  const tagMap = { bride: 'bride', groom: 'groom', friends: 'friends' };
  if (tagMap[audience]) payload.filters = [{ field: 'tag', key: 'side', relation: '=', value: tagMap[audience] }];
  else if (audience === 'test') payload.filters = [{ field: 'tag', key: 'admin', relation: '=', value: '1' }];
  else payload.included_segments = ['Total Subscriptions'];

  const call = p => UrlFetchApp.fetch('https://api.onesignal.com/notifications?c=push', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Key ' + key }, payload: JSON.stringify(p)
  });
  let res = call(payload);
  let out = {};
  try { out = JSON.parse(res.getContentText()); } catch (e) {}
  if (payload.included_segments && (res.getResponseCode() >= 400 || out.errors)) {
    payload.included_segments = ['Subscribed Users'];
    res = call(payload);
    try { out = JSON.parse(res.getContentText()); } catch (e) { out = {}; }
  }
  const ok = res.getResponseCode() < 300 && !!out.id;
  return { ok: ok, id: out.id || '', code: res.getResponseCode(), error: ok ? '' : (out.errors ? JSON.stringify(out.errors).slice(0, 200) : (res.getResponseCode() < 300 ? 'Koi subscriber match nahi hua' : 'Push failed')) };
}

function autoNotifyTick() {
  if (props_().getProperty('AUTO_NOTIFY') !== '1') return;
  const evs = getJson_('EVENTS', []);
  const o = getJson_('OVERRIDES', {});
  const notified = getJson_('NOTIFIED', {});
  const now = Date.now();
  evs.forEach(ev => {
    if (!ev.start || notified[ev.name]) return;
    if (o[ev.name] === 'upcoming' || o[ev.name] === 'done') return;
    if (now >= ev.start && now < ev.start + 30 * 60000) {
      const r = sendPush_(ev.title, ev.message, 'all', '');
      if (r.ok) { notified[ev.name] = now; props_().setProperty('NOTIFIED', JSON.stringify(notified)); }
    }
  });
}
