'use strict';
/*
 * Penyimpanan progres di browser.
 * Kunci 'ruangNalar-v1' dan bentuk history/seen/miss/first/session versi awal dipertahankan.
 * Versi ini hanya menambah: marks, notes, settings, learn, cards, srs, serta hints/checked/ai/id pada sesi.
 * Riwayat menunjuk soal lewat posisinya di BANK: soal baru HARUS ditambahkan di akhir bank.js.
 */
const K = 'ruangNalar-v1', K_DAMAGED = 'ruangNalar-rusak-', K_BEFORE_IMPORT = 'ruangNalar-sebelum-impor';
let storageFailed = false, storeNotice = '';

const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const validId = i => Number.isInteger(i) && i >= 0 && i < BANK.length;
const validAnswer = a => typeof a === 'string' || (Number.isInteger(a) && a >= 0 && a < 5);
const emptyDb = () => ({ history: [], seen: {}, miss: {}, marks: {}, notes: {}, settings: {}, learn: { done: {}, pos: {}, known: {}, last: null }, cards: [], srs: {} });

/** Merapikan data dari penyimpanan atau berkas cadangan. `dropped` menghitung bagian yang tidak terbaca. */
function normalize(raw) {
  let dropped = 0;
  const map = (o, ok) => {
    const out = {};
    if (o == null) return out;
    if (!isObj(o)) { dropped++; return out; }
    for (const [k, v] of Object.entries(o)) if (validId(Number(k)) && ok(v)) out[k] = v; else dropped++;
    return out;
  };
  const level = v => Number.isInteger(v) && v >= 0 && v <= 3, any = () => true;
  const db = Object.assign(emptyDb(), raw);
  if (raw.history != null && !Array.isArray(raw.history)) dropped++;
  db.history = (Array.isArray(raw.history) ? raw.history : []).flatMap(h => {
    if (!isObj(h) || !Array.isArray(h.list) || !h.list.length || !h.list.every(validId)) { dropped++; return []; }
    const ans = map(h.ans, validAnswer), time = Number(h.time) || 0;
    return [{ ...h, mode: String(h.mode), ans, time, date: Number.isInteger(h.date) ? h.date : Math.floor((time + 7 * 3600000) / 86400000), score: Number(h.score) || 0, answered: Object.keys(ans).length, ...(h.hints ? { hints: map(h.hints, level) } : {}), ...(h.ai ? { ai: map(h.ai, any) } : {}) }];
  });
  db.seen = map(raw.seen, v => Number.isFinite(v));
  db.miss = map(raw.miss, any);
  db.marks = map(raw.marks, any);
  db.notes = map(raw.notes, v => typeof v === 'string');
  db.settings = isObj(raw.settings) ? raw.settings : {};
  // Progres belajar: kunci berupa id pelajaran atau id kartu, bukan posisi soal.
  const keyed = (o, key, ok) => {
    const out = {};
    if (o == null) return out;
    if (!isObj(o)) { dropped++; return out; }
    for (const [k, v] of Object.entries(o)) if (key.test(k) && ok(v)) out[k] = v; else dropped++;
    return out;
  };
  const slug = /^[a-z0-9-]{1,60}$/, l = isObj(raw.learn) ? raw.learn : {}, num = v => Number.isFinite(v) && v >= 0;
  if (raw.learn != null && !isObj(raw.learn)) dropped++;
  db.learn = { done: keyed(l.done, slug, num), pos: keyed(l.pos, slug, level), known: keyed(l.known, slug, num), last: typeof l.last === 'string' && slug.test(l.last) ? l.last : null };
  if (raw.cards != null && !Array.isArray(raw.cards)) dropped++;
  const ids = new Set();
  db.cards = (Array.isArray(raw.cards) ? raw.cards : []).flatMap(c => {
    if (!isObj(c) || typeof c.id !== 'string' || !/^[a-z0-9]{1,40}$/.test(c.id) || ids.has(c.id) || ![c.q, c.a, c.topic].every(x => typeof x === 'string' && x)) { dropped++; return []; }
    ids.add(c.id);
    return [{ id: c.id, topic: c.topic, q: c.q, a: c.a }];
  });
  db.srs = keyed(raw.srs, /^[fu]-[a-z0-9-]{1,60}$/, s => isObj(s) && ['ivl', 'due', 'reps', 'n', 'lapses', 'first', 'at'].every(k => num(s[k])) && s.ease >= 1.3 && s.ease <= 3);
  if (db.first != null && !Number.isInteger(db.first)) { delete db.first; dropped++; }
  const s = raw.session;
  db.session = null;
  if (s != null) {
    const ok = isObj(s) && Array.isArray(s.groups) && s.groups.length && s.groups.every(g => isObj(g) && Array.isArray(g.list) && g.list.length && g.list.every(validId))
      && s.groups[s.g] && Number.isInteger(s.pos) && s.pos >= 0 && s.pos < s.groups[s.g].list.length && (s.deadline == null || Number.isFinite(s.deadline));
    if (ok) db.session = { ...s, mode: String(s.mode), groups: s.groups.map(g => ({ ...g, label: String(g.label), mins: Number(g.mins) || 0 })), ans: map(s.ans, validAnswer), flags: map(s.flags, any), hints: map(s.hints, level), checked: map(s.checked, any), ...(s.ai ? { ai: map(s.ai, any) } : {}) };
    else dropped++;
  }
  return { db, dropped };
}

function load() {
  let text;
  try { text = localStorage.getItem(K); } catch { storageFailed = true; storeNotice = 'Penyimpanan browser tidak dapat dibuka. Progres hanya tersedia selama halaman terbuka.'; return emptyDb(); }
  if (text == null) return emptyDb();
  let result = { db: emptyDb(), dropped: 1 };
  try { const raw = JSON.parse(text); if (isObj(raw)) result = normalize(raw); } catch { /* ditangani sebagai data rusak di bawah */ }
  if (result.dropped) {
    try {
      localStorage.setItem(K_DAMAGED + Date.now(), text);
      localStorage.setItem(K, JSON.stringify(result.db));
      storeNotice = 'Sebagian data tersimpan tidak terbaca. Bagian yang utuh tetap dipakai, dan salinan aslinya bisa diunduh di halaman Cadangan data.';
    } catch {
      // Jangan pernah menimpa data asli bila salinannya gagal dibuat.
      storageFailed = true;
      storeNotice = 'Data tersimpan rusak dan tidak dapat disalin. Data asli tidak diubah, jadi progres baru hanya tersedia selama halaman terbuka.';
    }
  }
  return result.db;
}

let db = load();

function save() {
  if (storageFailed) return;
  try { localStorage.setItem(K, JSON.stringify(db)); } catch {
    storageFailed = true;
    alert('Penyimpanan browser penuh atau dinonaktifkan. Progres sesi ini hanya tersedia selama halaman terbuka. Unduh cadangan sebelum menutupnya.');
  }
}

/** Sesi yang tersimpan saat ini, untuk mengetahui apakah tab lain sudah menyelesaikannya. */
function storedSession() {
  try { return JSON.parse(localStorage.getItem(K))?.session ?? null; } catch { return null; }
}

const damagedKeys = () => { try { return Object.keys(localStorage).filter(k => k.startsWith(K_DAMAGED)); } catch { return []; } };

function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

// Penanda 'ruang-nalar' (nama lama) dipertahankan supaya cadangan lama dan baru tetap bisa saling dibaca.
const backupText = () => JSON.stringify({ app: 'ruang-nalar', version: 2, savedAt: new Date().toISOString(), data: db });

/** Membaca isi berkas cadangan. Melempar Error dengan pesan yang bisa ditampilkan. */
function parseBackup(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('Berkas ini bukan cadangan yang valid.'); }
  const data = isObj(raw) && raw.app === 'ruang-nalar' ? raw.data : raw;
  if (!isObj(data) || !Array.isArray(data.history)) throw new Error('Berkas ini tidak berisi progres UTBK Academy.');
  return normalize(data);
}

function replaceDb(next) {
  if (storageFailed) throw new Error('Penyimpanan browser tidak tersedia.');
  const before = JSON.stringify(db);
  try { localStorage.setItem(K_BEFORE_IMPORT, before); localStorage.setItem(K, JSON.stringify(next)); }
  catch { throw new Error('Ruang penyimpanan tidak cukup. Progres saat ini tidak diubah.'); }
  db = next;
}
