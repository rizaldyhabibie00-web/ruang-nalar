'use strict';
const names = { PU: 'Penalaran Umum', PPU: 'Pengetahuan dan Pemahaman Umum', PBM: 'Pemahaman Bacaan dan Menulis', PK: 'Pengetahuan Kuantitatif', LBI: 'Literasi Ilmu Pengetahuan', LBE: 'Literasi Bahasa Inggris', PM: 'Penalaran Matematika' };
const sections = [['PU', 10, 10, 'Induktif'], ['PU', 10, 10, 'Deduktif'], ['PU', 10, 10, 'Kuantitatif'], ['PPU', 20, 15], ['PBM', 20, 25], ['PK', 20, 20], ['LBI', 30, 42.5], ['LBE', 20, 20], ['PM', 20, 42.5]];
const READING = ['PPU', 'PBM', 'LBI', 'LBE']; // subtes yang soalnya berkelompok per bacaan
const SOURCES = { ai: 'Dibuat AI', official: 'Resmi', previous: 'Tahun sebelumnya', third: 'Pihak ketiga' };
const EXAM_DAY = Date.UTC(2027, 3, 20) / 86400000; // 20 April 2027, jadwal SNPMB
const MASTERY = 2; // jawaban benar mandiri berturut-turut sebelum soal keluar dari daftar kesalahan
const PAGE = 40;

const app = document.querySelector('#app'), statusBox = document.querySelector('#status');
const fmt = n => n.toLocaleString('id-ID');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const js = v => esc(JSON.stringify(v)); // nilai aman untuk dipakai di dalam atribut onclick
const button = (label, fn, cl = '', attrs = '') => '<button type="button" class="' + cl + '" onclick="' + fn + '" ' + attrs + '>' + label + '</button>';
const sourceOf = item => SOURCES[item.source] || SOURCES.ai;
const levelOf = id => hintsFor(id).level;

let sayTimer;
function say(text, sticky) {
  clearTimeout(sayTimer);
  statusBox.textContent = text;
  if (text && !sticky) sayTimer = setTimeout(() => { statusBox.textContent = ''; }, 6000);
}

/* ---------- Hari dan target ---------- */
const today = () => Math.floor((Date.now() + 7 * 3600000) / 86400000), day = () => db.first == null ? 1 : Math.max(1, today() - db.first + 1);
/** Target bertahap menurut hari ke-d. */
function plan(d) { return d <= 30 ? 30 : d <= 44 ? 40 : d <= 58 ? 55 : d <= 72 ? 70 : d <= 86 ? 85 : 100; }
const DAILY_MIN = 5, DAILY_MAX = 200, COUNTS = [10, 20, 30, 50, 75, 100];
/** Pilihan jumlah soal harian: angka, atau 'bertahap' untuk rencana 30 sampai 100. Tanpa pilihan: 100. */
const dailyChoice = () => { const d = db.settings.daily; return d === 'bertahap' || (Number.isInteger(d) && d >= DAILY_MIN && d <= DAILY_MAX) ? d : 100; };
const target = d => dailyChoice() === 'bertahap' ? plan(d) : dailyChoice();
/** Jumlah soal untuk latihan selain latihan harian dan simulasi. */
const practiceCount = () => COUNTS.includes(db.settings.count) ? db.settings.count : 10;
const countSelect = () => '<label>Jumlah soal<select id="f-n" onchange="setCount(this.value)">' + COUNTS.map(n => '<option' + (n === practiceCount() ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>';
function setCount(n) { db.settings.count = Number(n); save(); }
function done() { return db.history.filter(h => h.date === today() && h.mode === 'Harian').reduce((n, h) => n + h.answered, 0); }

/* ---------- Memilih soal ---------- */
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const ids = BANK.map((_, i) => i);
/** Mengambil n soal, mendahulukan yang paling jarang muncul dan meratakan konsep. */
function pick(pool, n) {
  const groups = new Map();
  for (const i of shuffle(pool.slice()).sort((a, b) => (db.seen[a] || 0) - (db.seen[b] || 0))) {
    const k = BANK[i].concept;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(i);
  }
  const taken = [];
  while (taken.length < n && groups.size) {
    const level = Math.min(...[...groups.values()].map(g => db.seen[g[0]] || 0));
    for (const [k, g] of groups) {
      if ((db.seen[g[0]] || 0) > level) continue;
      taken.push(g.shift());
      if (!g.length) groups.delete(k);
      if (taken.length === n) break;
    }
  }
  return taken;
}
/** Seperti pick, tetapi mengambil bacaan utuh beserta soalnya supaya beban membaca simulasi wajar. Soal yang paling jarang muncul tetap didahulukan. */
function pickPassages(pool, n) {
  const taken = [], left = new Set(pool);
  while (taken.length < n && left.size) {
    const level = Math.min(...[...left].map(i => db.seen[i] || 0)), groups = new Map();
    for (const i of left) if ((db.seen[i] || 0) === level) { const k = BANK[i].passage || i; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); }
    for (const g of shuffle([...groups.values()])) for (const i of g) if (taken.length < n) { taken.push(i); left.delete(i); }
  }
  return taken;
}
function arrange(list) {
  const order = new Map();
  list.forEach(i => { const k = BANK[i].passage || i; if (!order.has(k)) order.set(k, []); order.get(k).push(i); });
  return [...order.values()].flat();
}

/* ---------- Menilai jawaban ---------- */
/** Membaca angka gaya Indonesia: "1.073", "Rp1.073", "2,5", "−4", dan "3/4". NaN bila bukan angka. */
function parseNumber(text) {
  const s = String(text).trim().replace(/^rp\.?\s*/i, '').replace(/\s+/g, '').replace(/−/g, '-');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  if (/^-?\d+\/\d+$/.test(s)) { const [a, b] = s.split('/').map(Number); return b ? a / b : NaN; }
  return /^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(s) ? Number(s.replace(',', '.')) : NaN;
}
function isCorrect(v, a) {
  if (a == null) return false;
  if (!v.numeric) return a === v.key;
  return Math.abs(parseNumber(a) - Number(v.opts[v.key])) < 1e-9;
}
const TF = { B: 'Benar', S: 'Salah', '-': 'belum dipilih' };
/** Jawaban benar/salah disimpan sebagai teks per pernyataan, misalnya "BSB". Tanda "-" berarti belum dipilih. */
const tfText = a => String(a).split('').map((x, i) => (i + 1) + ' ' + (TF[x] || x)).join(', ');
const filled = (id, a) => a != null && !(BANK[id].tf && String(a).includes('-'));
function answerText(v, a) { return a == null ? 'Kosong' : v.tf ? tfText(a) : v.numeric ? String(a) : v.opts[a]; }
const keyText = v => v.tf ? tfText(v.key) : v.opts[v.key];
const stimulus = v => (v.passage ? '<div class="pass"' + (v.sub === 'LBE' ? ' lang="en"' : '') + '>' + esc(v.passage) + '</div>' : '') + figure(v.fig);
const scoreOf = h => h.list.filter(id => isCorrect(BANK[id], h.ans[id])).length;
/** Petunjuk kedua dan ketiga, serta bertanya ke AI sebelum memeriksa jawaban, dihitung sebagai bantuan besar. */
const assisted = (h, id) => (h.hints?.[id] || 0) >= 2 || !!h.ai?.[id];

/** Semua percobaan per soal, dihitung dari riwayat. Soal kosong di luar simulasi tidak dihitung. */
function attempts() {
  const log = new Map();
  for (const h of db.history) for (const id of h.list) {
    const a = h.ans[id];
    if (a == null && h.mode !== 'Simulasi') continue;
    if (!log.has(id)) log.set(id, []);
    log.get(id).push({ a, ok: isCorrect(BANK[id], a), helped: assisted(h, id), time: h.time });
  }
  return log;
}
/** Jawaban benar mandiri sejak kekeliruan terakhir. Jawaban benar dengan bantuan tidak menambah hitungan. */
function streakOf(list = []) {
  let n = 0;
  for (let i = list.length - 1; i >= 0 && list[i].ok; i--) if (!list[i].helped) n++;
  return n;
}

/* ---------- Beranda ---------- */
function home() {
  const goal = target(day()), choice = dailyChoice(), count = done(), s = db.session, left = EXAM_DAY - today();
  const active = s?.mode === 'Harian' ? Object.entries(s.ans).filter(([id, a]) => filled(id, a)).length : 0, next = nextLesson(), cards = cardStats();
  app.innerHTML = '<section class="hero"><div><span class="eyebrow">Latihan mandiri · UTBK 2027</span><h1>Ruang latihanmu.</h1><p>Target hari ' + day() + ' adalah <strong>' + goal + ' soal</strong> dari tujuh subtes.</p>'
    + (left > 0 ? '<p>' + left + ' hari menuju UTBK, 20–29 April 2027.</p>' : '')
    + button(s ? 'Lanjutkan sesi' : count >= goal ? 'Lihat hasil hari ini' : 'Mulai latihan harian', s ? 'resume()' : count >= goal ? "location.hash='riwayat'" : "start('Harian')", 'primary') + ' ' + button('Atur jumlah soal', "document.getElementById('jumlah-harian').scrollIntoView({block:'start'});document.getElementById('jumlah').focus({preventScroll:true})")
    + '</div><div class="art" aria-hidden="true">' + Array.from({ length: 15 }, (_, i) => '<i style="transform:translate(-50%,-50%) rotate(' + i * 12 + 'deg) scaleX(.42)"></i>').join('') + '</div></section>'
    + '<section class="section"><h2>Meja belajar</h2><div class="cards four"><div class="card"><span class="tag">HARIAN</span><h3>Target hari ini</h3><div class="num">' + count + ' / ' + goal + '</div>'
    + '<p class="mut">' + (active ? active + ' jawaban lagi tersimpan di sesi yang sedang berjalan.' : 'Jawaban dalam sesi harian yang telah diselesaikan.') + '</p></div>'
    + '<div class="card"><span class="tag">PELAJARAN</span><h3>' + (next ? esc(next.title) : 'Semua pelajaran selesai') + '</h3><p>' + lessonsDone() + ' dari ' + LESSONS.length + ' pelajaran selesai.<br>' + (cards.waiting ? cards.waiting + ' kartu hafalan perlu diulang. <a href="#kartu">Ulang kartu</a>' : '<a href="#kartu">Buka kartu hafalan</a>') + '</p>' + button(next ? db.learn.pos[next.id] != null ? 'Lanjutkan pelajaran' : 'Mulai pelajaran' : 'Buka pelajaran', "location.hash='belajar" + (next ? '-' + next.id : '') + "'") + '</div>'
    + '<div class="card"><span class="tag">SIMULASI</span><h3>Tryout penuh</h3><p>160 soal · 195 menit<br>Timer terpisah untuk setiap bagian.</p>' + button('Lihat simulasi', "location.hash='simulasi'") + '</div>'
    + '<div class="card"><span class="tag">ULANGI SOAL</span><h3>Latih soal yang keliru</h3><p>' + Object.keys(db.miss).length + ' soal perlu ditinjau kembali.</p>' + button('Buka kesalahan', "location.hash='kesalahan'") + '</div></div></section>'
    + '<section class="section"><h2 id="jumlah-harian">Jumlah soal harian</h2><div class="box"><div class="counts" role="group" aria-label="Jumlah soal per hari">' + [20, 30, 50, 75, 100].map(n => button(n + ' soal', 'setDaily(' + n + ')', choice === n ? 'here' : '', 'aria-pressed="' + (choice === n) + '"')).join('') + button('Bertahap 30–100', "setDaily('bertahap')", choice === 'bertahap' ? 'here' : '', 'aria-pressed="' + (choice === 'bertahap') + '"') + '</div>'
    + '<form class="counts" onsubmit="event.preventDefault();setDaily(this.elements.jumlah.value)"><label>Jumlah lain (' + DAILY_MIN + '–' + DAILY_MAX + ')<input type="number" id="jumlah" name="jumlah" class="field" min="' + DAILY_MIN + '" max="' + DAILY_MAX + '" step="1" required inputmode="numeric" value="' + goal + '"></label><button type="submit">Simpan jumlah</button></form>' + adaptiveBox() + '</div>'
    + (choice !== 'bertahap' ? '' : '<div class="rows after">' + [['1–30', 30], ['31–44', 40], ['45–58', 55], ['59–72', 70], ['73–86', 85], ['87 dan seterusnya', 100]].map(([a, b]) => '<div class="row"><b>Hari ' + a + '</b><span>' + b + ' soal / hari</span></div>').join('') + '</div>')
    + '<p class="mut after">Dihitung sejak latihan harian pertama, mengikuti tanggal Jakarta. Riwayat tersimpan di browser ini.</p></section>';
}
function setDaily(value) {
  const n = value === 'bertahap' ? value : Number(value);
  if (n !== 'bertahap' && !(Number.isInteger(n) && n >= DAILY_MIN && n <= DAILY_MAX)) { say('Tulis angka bulat dari ' + DAILY_MIN + ' sampai ' + DAILY_MAX + '.'); return; }
  const y = window.scrollY;
  db.settings.daily = n; save(); home(); window.scrollTo(0, y);
  (document.querySelector('.counts .here') || document.getElementById('jumlah')).focus({ preventScroll: true });
  say('Target hari ini ' + target(day()) + ' soal.' + (db.session?.mode === 'Harian' ? ' Sesi harian yang sedang berjalan tidak berubah; jumlah baru berlaku setelah sesi itu selesai.' : ''));
}

/* ---------- Bank soal ---------- */
const filter = { level: '', status: '', format: '' };
const FORMATS = { '': ['Semua bentuk', () => true], mc: ['Pilihan ganda', v => !v.numeric && !v.tf], tf: ['Benar atau salah', v => v.tf], num: ['Isian angka', v => v.numeric], chart: ['Grafik dan tabel', v => ['bar', 'line', 'pie', 'table'].includes(v.fig?.t)], image: ['Gambar', v => ['draw', 'plane'].includes(v.fig?.t)] };
const STATUSES = { '': 'Semua soal', new: 'Belum pernah dikerjakan', miss: 'Pernah keliru', mark: 'Ditandai' };
function filtered(pool) {
  return pool.filter(i => FORMATS[filter.format][1](BANK[i]) && (!filter.level || levelOf(i) === Number(filter.level))
    && (filter.status !== 'new' || !db.seen[i]) && (filter.status !== 'miss' || db.miss[i]) && (filter.status !== 'mark' || db.marks[i]));
}
const select = (id, label, key, options) => '<label>' + label + '<select id="' + id + '" onchange="filter.' + key + '=this.value;countPools()">' + options.map(([v, t]) => '<option value="' + v + '"' + (String(filter[key]) === String(v) ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>';
function poolFor(k) {
  const concept = document.getElementById('topic-' + k)?.value;
  return filtered(ids.filter(i => BANK[i].sub === k && (!concept || BANK[i].concept === concept)));
}
function countPools() {
  for (const k of Object.keys(names)) {
    const n = poolFor(k).length;
    document.getElementById('count-' + k).textContent = n ? fmt(n) + ' butir termasuk variasi angka' : 'Tidak ada soal untuk saringan ini';
    document.getElementById('go-' + k).disabled = !n;
  }
}
function bank() {
  const { levels } = journey();
  app.innerHTML = '<h1>Bank soal</h1><p class="mut">Semua soal saat ini adalah latihan orisinal yang dibuat dengan AI, bukan soal resmi UTBK. Beberapa konsep hitungan memiliki variasi angka.</p>'
    + '<div class="filters">' + select('f-level', 'Tingkat', 'level', [['', adaptive() ? 'Sesuai tingkatmu' : 'Semua tingkat'], ...Object.entries(LEVELS)]) + select('f-format', 'Bentuk soal', 'format', Object.entries(FORMATS).map(([k, f]) => [k, f[0]])) + select('f-status', 'Status', 'status', Object.entries(STATUSES)) + countSelect() + '</div>'
    + '<p class="mut small">Tingkat adalah perkiraan per konsep, bukan data statistik ujian. ' + (adaptive() ? 'Tanpa saringan tingkat, soal menyesuaikan tingkatmu di tiap subtes.' : 'Penyesuaian tingkat sedang dimatikan.') + ' <a href="#progres">Lihat tingkat latihan</a></p><div class="rows">'
    + Object.keys(names).map(k => '<div class="row"><div><span class="tag">' + k + '</span> <b>' + names[k] + '</b> <span class="mut small lv">Tingkatmu: ' + LEVELS[levels[k].level] + '</span><p class="mut" id="count-' + k + '"></p><select aria-label="Pilih konsep ' + names[k] + '" id="topic-' + k + '" onchange="countPools()"><option value="">Semua konsep</option>' + [...new Set(BANK.filter(v => v.sub === k).map(v => v.concept))].sort().map(c => '<option>' + esc(c) + '</option>').join('') + '</select></div>' + button('Latih', "start('Subtes','" + k + "')", '', 'id="go-' + k + '" aria-label="Latih ' + names[k] + '"') + '</div>').join('')
    + '</div><div class="section"><a href="https://docs.google.com/document/d/1Y50bhqktxfG3Eun02dueJMGh9K9jquHsV8anqYvoNvM/edit" target="_blank" rel="noopener">Buka koleksi latihan tambahan dan jadwal 30 hari</a></div>';
  countPools();
}

/* ---------- Simulasi ---------- */
function simulation() {
  app.innerHTML = '<h1>Simulasi UTBK</h1><p class="mut">160 soal · Pilihan ganda, benar atau salah, dan isian angka · 195 menit · 7 subtes</p><div class="box"><p>Kerjakan seluruh bagian secara berurutan. Kamu bisa berpindah nomor dan menandai soal ragu-ragu dalam bagian yang sedang aktif. Saat waktu habis, simulasi beralih otomatis. Waktu tetap berjalan saat tab ditutup.</p><div class="rows">'
    + sections.map(([k, n, m, p]) => '<div class="row"><b>' + names[k] + (p ? ' · ' + p : '') + '</b><span>' + n + ' soal · ' + String(m).replace('.', ',') + ' menit</span></div>').join('')
    + '</div><div class="actions">' + button('Mulai simulasi penuh', "start('Simulasi')", 'primary') + '</div></div><p class="mut">Pembahasan dibuka setelah seluruh sesi selesai. Nilai ditampilkan sebagai jumlah benar, bukan skor UTBK. Soal benar atau salah dihitung benar bila ketiga pernyataannya tepat. Pembagian menit per bagian memakai susunan 2026 karena rincian 2027 per subtes belum ditemukan di laman resmi. <a href="https://snpmb.id/utbk-snbt/informasi-umum" target="_blank" rel="noopener">Informasi UTBK-SNBT di SNPMB</a></p>';
}

/* ---------- Sesi latihan ---------- */
/** mode 'Subtes' memakai k = kode subtes; 'Topik' juga memakai concept; 'Pelajaran' dan 'Konsep' memakai k = id-nya. */
function start(mode, k, concept) {
  if (db.session) { if (confirm('Ada sesi aktif. Lanjutkan sesi tersebut?')) resume(); return; }
  let groups = [];
  if (mode === 'Simulasi') {
    groups = sections.map(([sub, n, min, p]) => ({ label: names[sub] + (p ? ' · ' + p : ''), mins: min, list: arrange((READING.includes(sub) ? pickPassages : pick)(ids.filter(i => BANK[i].sub === sub && (!p || BANK[i].part === p)), n)) }));
  } else {
    let list, label = mode;
    if (mode === 'Harian') {
      if (db.first == null) db.first = today();
      const n = target(day()) - done();
      if (n <= 0) { location.hash = 'riwayat'; return; }
      const subs = Object.keys(names), offset = (day() - 1) % 7;
      const levels = adaptive() && journey().levels;
      const per = subs.map((sub, j) => { const pool = ids.filter(i => BANK[i].sub === sub), k = Math.floor(n / 7) + ((j - offset + 7) % 7 < n % 7 ? 1 : 0); return levels ? pickLevel(pool, k, levels[sub]) : pick(pool, k); });
      list = [];
      while (per.some(a => a.length)) per.forEach(a => { if (a.length) list.push(a.shift()); });
    } else if (mode === 'Ulang kaji') list = pick(Object.keys(db.miss).map(Number), practiceCount());
    else if (mode === 'Tersimpan') list = pick(Object.keys(db.marks).map(Number), practiceCount());
    else if (mode === 'Topik') { list = pick(ids.filter(i => BANK[i].sub === k && BANK[i].concept === concept), practiceCount()); label = names[k] + ' · ' + concept; }
    else if (mode === 'Pelajaran') { const l = lessonById.get(k); list = pick(ids.filter(i => BANK[i].sub === l.sub && l.concepts.includes(BANK[i].concept)), practiceCount()); label = l.title; }
    else if (mode === 'Konsep') { const c = conceptById.get(k); list = pick(conceptPool(c), practiceCount()); label = c.name; }
    else {
      const pool = poolFor(k), n = practiceCount();
      list = adaptive() && !filter.level && ['', 'new'].includes(filter.status) ? pickLevel(pool, n, journey().levels[k]) : pick(pool, n); label = names[k];
    }
    if (!list.length) { say('Belum ada soal yang cocok untuk latihan ini.'); return; }
    groups = [{ label, mins: 0, list }];
  }
  db.session = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), mode, groups, g: 0, pos: 0, ans: {}, flags: {}, hints: {}, checked: {}, deadline: groups[0].mins ? Date.now() + groups[0].mins * 60000 : null };
  save(); resume();
}
function resume() { if (location.hash === '#sesi') render(); else location.hash = 'sesi'; }

function tick() {
  const s = db.session;
  if (!s?.deadline) return;
  let changed = false;
  while (s.deadline <= Date.now()) {
    if (s.g === s.groups.length - 1) { finish(false); return; }
    s.g++; s.pos = 0; s.deadline += s.groups[s.g].mins * 60000; changed = true;
  }
  if (changed) { save(); if (location.hash === '#sesi') { exam(); say('Waktu bagian sebelumnya habis. Sekarang: ' + s.groups[s.g].label); } }
  const node = document.getElementById('time');
  if (node) { const t = Math.max(0, Math.ceil((s.deadline - Date.now()) / 1000)); node.textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
}

const current = () => { const s = db.session; return s.groups[s.g].list[s.pos]; };
const locked = s => { if (s.deadline && Date.now() >= s.deadline) { tick(); return true; } return !!s.checked?.[current()]; };

function hintBox(s, id) {
  const used = s.hints?.[id] || 0, steps = hintsFor(id).steps, item = BANK[id];
  if (s.mode === 'Simulasi') return '';
  const text = n => steps[n] || (item.numeric || item.tf ? 'Tulis langkahmu, lalu periksa satuan dan pembulatan yang diminta.' : 'Dua pilihan yang salah sudah disingkirkan.');
  return '<div class="hints"><div class="split"><b>Petunjuk</b><span class="mut small">' + used + ' dari 3 dibuka</span></div>' + (used || s.checked?.[id] ? '' : '<p class="mut small">Buka satu per satu bila buntu. Petunjuk 1 tidak dihitung sebagai bantuan besar.</p>') + Array.from({ length: used }, (_, n) => '<p><b>' + (n + 1) + '.</b> ' + esc(text(n)) + '</p>').join('') + (used ? '<p class="small">' + conceptLink(item.sub, item.concept) + '</p>' : '')
    + (used < 3 && !s.checked?.[id] ? button(used ? 'Buka petunjuk ' + (used + 1) : 'Beri petunjuk', 'hint()', '', 'id="hint"') : '')
    + (used >= 2 ? '<p class="mut small">Soal ini dicatat sebagai latihan dengan bantuan.</p>' : '') + '</div>';
}

function exam(focus) {
  const s = db.session;
  if (!s) { location.hash = 'riwayat'; return; }
  const g = s.groups[s.g], id = current(), item = BANK[id], a = s.ans[id], sim = s.mode === 'Simulasi', checked = !sim && !!s.checked?.[id], last = s.g === s.groups.length - 1, right = isCorrect(item, a);
  const cut = !sim && s.hints?.[id] === 3 && !hintsFor(id).steps[2] && !item.numeric && !item.tf ? eliminated(id) : [];
  const statement = (text, j) => '<li><p id="st-' + j + '"' + (item.sub === 'LBE' ? ' lang="en"' : '') + '>' + esc(text) + '</p><div class="pair" role="group" aria-labelledby="st-' + j + '">' + ['B', 'S'].map(x => {
    const mine = a?.[j] === x, key = checked && item.key[j] === x;
    return '<button type="button" id="tf-' + j + '-' + x + '" class="' + (key ? 'right' : checked && mine ? 'wrong' : checked ? 'off' : mine ? 'selected' : '') + '" aria-pressed="' + mine + '" ' + (checked ? 'disabled' : '') + ' onclick="answerTf(' + j + ",'" + x + "')\">" + (key ? '✓ ' : checked && mine ? '× ' : '') + TF[x] + '</button>';
  }).join('') + '</div></li>';
  const choice = (v, j) => {
    const state = checked && j === item.key ? 'right' : checked && a === j ? 'wrong' : a === j ? 'selected' : cut.includes(j) ? 'cut' : '';
    const note = checked && j === item.key ? 'Jawaban benar' : checked && a === j ? 'Jawabanmu' : cut.includes(j) && !checked ? 'Disingkirkan' : '';
    return '<button type="button" id="opt-' + j + '" class="choice ' + state + '" aria-pressed="' + (a === j) + '" ' + (checked || cut.includes(j) ? 'disabled' : '') + ' onclick="answer(' + j + ')"><b>' + String.fromCharCode(65 + j) + '</b><span>' + esc(v) + '</span>' + (note ? '<em>' + note + '</em>' : '') + '</button>';
  };
  app.innerHTML = '<div class="exhead"><div><span class="eyebrow">' + esc(s.mode) + '</span><h2>' + esc(g.label) + '</h2></div>' + (s.deadline ? '<span class="clock" id="time"></span>' : '<span class="tag">Tanpa timer</span>') + '</div>'
    + '<div class="exam"><div class="box"><div class="split"><span class="tag">' + item.sub + ' · Soal ' + (s.pos + 1) + ' / ' + g.list.length + '</span>' + (sim ? '' : '<span class="mut small">' + LEVELS[levelOf(id)] + ' · ' + sourceOf(item) + '</span>') + '</div>'
    + stimulus(item)
    + '<h3 class="q" id="soal" tabindex="-1">' + esc(item.q) + '</h3>'
    + (item.numeric ? '<label>Jawaban angka<input id="angka" inputmode="text" autocomplete="off" value="' + esc(a ?? '') + '" ' + (checked ? 'disabled' : '') + ' oninput="numberAnswer(this.value)" placeholder="Masukkan angka"></label>' : item.tf ? '<ol class="tf">' + item.tf.map(statement).join('') + '</ol>' : item.opts.map(choice).join(''))
    + (checked ? '<div class="verdict ' + (right ? 'ok' : 'no') + '" id="verdict" tabindex="-1"><b>' + (right ? 'Benar.' : 'Belum tepat. Kunci: ' + esc(keyText(item))) + '</b><p>' + esc(item.why) + '</p></div>' : '')
    + hintBox(s, id)
    + '<div class="actions">' + (s.pos ? button('Sebelumnya', 'move(-1)') : '')
    + (sim || checked ? '' : button('Periksa jawaban', 'check()', '', 'id="check" ' + (filled(id, a) ? '' : 'disabled')))
    + button(s.flags[id] ? 'Ditandai ragu-ragu' : 'Ragu-ragu', 'flag()', '', 'id="flag" aria-pressed="' + !!s.flags[id] + '"')
    + markButton(id)
    + (s.pos + 1 < g.list.length ? button('Berikutnya', 'move(1)', 'primary') : button(last ? 'Selesaikan sesi' : 'Akhiri bagian', 'advance()', 'primary')) + '</div>' + (sim ? '' : askBox(id, true)) + '</div>'
    + '<aside class="box"><h3>Navigasi soal</h3><p class="legend">' + (sim ? 'Hijau terjawab · Kuning ragu-ragu' : 'Hijau terjawab · Kuning ragu-ragu · ✓ benar · × keliru') + '</p><div class="grid">'
    + g.list.map((x, j) => {
      const seen = !sim && s.checked?.[x], ok = seen && isCorrect(BANK[x], s.ans[x]);
      const full = filled(x, s.ans[x]), state = (full ? 'terjawab' : s.ans[x] != null ? 'belum lengkap' : 'kosong') + (s.flags[x] ? ', ragu-ragu' : '') + (seen ? ok ? ', benar' : ', keliru' : '');
      return button((j + 1) + (seen ? '<sup>' + (ok ? '✓' : '×') + '</sup>' : ''), 'jump(' + j + ')', (full ? 'answered ' : '') + (s.flags[x] ? 'marked ' : '') + (s.pos === j ? 'here' : ''), 'aria-label="Soal ' + (j + 1) + ', ' + state + '"' + (s.pos === j ? ' aria-current="true"' : ''));
    }).join('')
    + '</div><div class="actions">' + button(last ? 'Selesaikan sesi' : 'Akhiri bagian', 'advance()') + '</div></aside></div>';
  if (s.deadline && s.deadline > Date.now()) tick();
  if (focus) document.getElementById(focus)?.focus({ preventScroll: focus !== 'verdict' });
}
function jump(j) { if (!db.session) return; db.session.pos = j; save(); exam('soal'); window.scrollTo(0, 0); }
function move(d) { jump(db.session.pos + d); }
function answer(j) { const s = db.session; if (!s || locked(s)) return; s.ans[current()] = j; save(); exam('opt-' + j); }
function answerTf(j, x) {
  const s = db.session;
  if (!s || locked(s)) return;
  const a = [...String(s.ans[current()] ?? '-'.repeat(BANK[current()].tf.length))];
  a[j] = x; s.ans[current()] = a.join(''); save(); exam('tf-' + j + '-' + x);
}
function numberAnswer(value) {
  const s = db.session;
  if (!s || locked(s)) return;
  const id = current(), text = value.trim();
  if (text) s.ans[id] = text; else delete s.ans[id];
  document.querySelector('.grid .here')?.classList.toggle('answered', !!text);
  const c = document.getElementById('check');
  if (c) c.disabled = !text;
  save();
}
function flag() { const s = db.session; if (!s) return; const id = current(); s.flags[id] = !s.flags[id]; save(); exam('flag'); }
function hint() {
  const s = db.session;
  if (!s || s.mode === 'Simulasi' || locked(s)) return;
  const id = current();
  s.hints ??= {};
  s.hints[id] = Math.min(3, (s.hints[id] || 0) + 1);
  if (s.hints[id] === 3 && !BANK[id].numeric && !BANK[id].tf && !hintsFor(id).steps[2] && eliminated(id).includes(s.ans[id])) delete s.ans[id];
  save(); exam(s.hints[id] < 3 ? 'hint' : 'soal');
}
function check() {
  const s = db.session;
  if (!s || s.mode === 'Simulasi' || locked(s)) return;
  const id = current(), a = s.ans[id];
  if (!filled(id, a)) return;
  if (BANK[id].numeric && Number.isNaN(parseNumber(a))) { say('Tulis jawaban dalam bentuk angka, misalnya 1.250 atau 2,5.'); return; }
  s.checked ??= {};
  s.checked[id] = true;
  save(); exam('verdict');
}
function advance() {
  const s = db.session;
  if (!s) return;
  const blank = s.groups[s.g].list.filter(i => !filled(i, s.ans[i])).length;
  if (!confirm('Akhiri bagian ini? ' + blank + ' soal kosong. Jawaban bagian ini akan dikunci.')) return;
  if (db.session !== s) return; // waktu bisa habis selama dialog terbuka
  if (s.g === s.groups.length - 1) { finish(true); return; }
  s.g++; s.pos = 0; s.deadline = Date.now() + s.groups[s.g].mins * 60000;
  save(); exam('soal'); window.scrollTo(0, 0);
}
function finish(open) {
  const s = db.session;
  if (!s) return;
  if (!storageFailed) {
    const stored = storedSession();
    if (!stored || stored.id !== s.id) { db = load(); render(); return; } // tab lain sudah menyelesaikan sesi ini
  }
  const list = s.groups.flatMap(g => g.list), log = attempts(), sim = s.mode === 'Simulasi', used = Object.fromEntries(Object.entries(s.hints || {}).filter(([, n]) => n > 0));
  let score = 0;
  for (const i of list) if (!filled(i, s.ans[i])) delete s.ans[i]; // pernyataan yang belum lengkap dihitung kosong
  for (const i of list) {
    const ok = isCorrect(BANK[i], s.ans[i]);
    if (s.ans[i] == null && !sim) continue; // soal latihan yang belum dikerjakan bukan kesalahan
    db.seen[i] = (db.seen[i] || 0) + 1;
    if (!ok) { db.miss[i] = true; continue; }
    score++;
    if (db.miss[i] && streakOf([...(log.get(i) || []), { ok, helped: assisted(s, i) }]) >= MASTERY) delete db.miss[i];
  }
  db.history.push({ mode: s.mode, date: today(), time: Date.now(), list, ans: s.ans, score, answered: Object.keys(s.ans).length, ...(Object.keys(used).length ? { hints: used } : {}), ...(Object.keys(s.ai || {}).length ? { ai: s.ai } : {}) });
  db.session = null; save();
  if (open || location.hash === '#sesi') location.hash = 'hasil-' + (db.history.length - 1);
}

/* ---------- Penanda dan catatan ---------- */
const markLabel = id => db.marks[id] ? 'Tersimpan' : 'Simpan soal';
const markButton = id => button(markLabel(id), 'toggleMark(' + id + ',this)', '', 'aria-pressed="' + !!db.marks[id] + '"');
function toggleMark(id, node) {
  if (db.marks[id]) delete db.marks[id]; else db.marks[id] = Date.now();
  save();
  node.textContent = markLabel(id); node.setAttribute('aria-pressed', !!db.marks[id]);
  say(db.marks[id] ? 'Soal disimpan.' : 'Soal dihapus dari simpanan.');
}
function setNote(id, text) { if (text.trim()) db.notes[id] = text; else delete db.notes[id]; save(); }

/** Kartu pembahasan yang dipakai di hasil, kesalahan, dan simpanan. */
function review(id, summary, lines) {
  const v = BANK[id];
  return '<details><summary>' + summary + '</summary><p class="mut small">' + names[v.sub] + ' · ' + esc(v.concept) + ' · ' + LEVELS[levelOf(id)] + ' · ' + sourceOf(v) + '</p><p class="small">' + [conceptLink(v.sub, v.concept), lessonLink(v.sub, v.concept)].filter(Boolean).join(' · ') + '</p>'
    + stimulus(v) + '<p><b>' + esc(v.q) + '</b></p>' + (v.tf ? '<ol>' + v.tf.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>' : '') + '<p>' + lines.map(l => l + '<br>').join('') + 'Kunci: <b>' + esc(keyText(v)) + '</b></p><p>' + esc(v.why) + '</p>'
    + '<details class="data"><summary>Lihat petunjuk soal ini</summary><ol>' + hintsFor(id).steps.filter(Boolean).map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></details>'
    + askBox(id, false)
    + '<label class="note">Catatan pribadi<textarea rows="2" oninput="setNote(' + id + ',this.value)">' + esc(db.notes[id] || '') + '</textarea></label><div class="actions">' + markButton(id) + '</div></details>';
}

/* ---------- Kesalahan ---------- */
const view = { sub: '', shown: PAGE };
/** Ringkasan per topik dari seluruh jawaban yang tercatat. Soal yang dibiarkan kosong tidak dihitung. */
function topicStats() {
  const stats = new Map();
  for (const [id, all] of attempts()) {
    const list = all.filter(x => x.a != null);
    if (!list.length) continue;
    const { sub, concept } = BANK[id], key = sub + '|' + concept;
    if (!stats.has(key)) stats.set(key, { sub, concept, tries: [] });
    stats.get(key).tries.push(...list);
  }
  return [...stats.values()].map(t => {
    t.tries.sort((a, b) => a.time - b.time);
    const rate = a => a.filter(x => x.ok).length / a.length, half = Math.floor(t.tries.length / 2);
    return { ...t, n: t.tries.length, wrong: t.tries.filter(x => !x.ok).length, rate: rate(t.tries), change: t.tries.length >= 6 ? rate(t.tries.slice(half)) - rate(t.tries.slice(0, half)) : null };
  });
}
const percent = r => Math.round(r * 100) + '%';
const trendText = c => c == null ? '' : c > .05 ? ' · membaik' : c < -.05 ? ' · menurun' : ' · stabil';
/** Baris topik dengan tombol latihan, dipakai di Kesalahan dan Progres. */
const topicRow = t => '<div class="row"><div><b>' + esc(t.concept) + '</b><p class="mut">' + names[t.sub] + ' · ' + percent(t.rate) + ' benar dari ' + t.n + ' jawaban' + trendText(t.change) + '</p><p class="small">' + lessonLink(t.sub, t.concept) + '</p></div>' + button('Latih', "start('Topik','" + t.sub + "'," + js(t.concept) + ')', '', 'aria-label="Latih ' + esc(t.concept) + '"') + '</div>';
function mistakes() {
  const log = attempts(), all = Object.keys(db.miss).map(Number), list = all.filter(i => !view.sub || BANK[i].sub === view.sub);
  const weak = topicStats().filter(t => t.wrong >= 2).sort((a, b) => a.rate - b.rate || b.wrong - a.wrong).slice(0, 8);
  app.innerHTML = '<h1>Kesalahan</h1><p class="mut">Soal keluar dari daftar setelah dijawab benar ' + MASTERY + ' kali berturut-turut tanpa petunjuk kedua atau ketiga.</p>'
    + (all.length ? '<div class="filters">' + countSelect() + '</div>' + button('Ulangi soal yang belum dikuasai', "start('Ulang kaji')", 'primary') : '')
    + '<section class="section"><h2>Topik yang berulang keliru</h2><div class="rows">' + (weak.length ? weak.map(topicRow).join('') : '<div class="row">Belum ada topik dengan dua kekeliruan atau lebih.</div>') + '</div></section>'
    + '<section class="section"><h2>Daftar soal</h2>' + (all.length ? '<label class="inline">Subtes <select onchange="view.sub=this.value;view.shown=PAGE;mistakes()"><option value="">Semua (' + all.length + ')</option>' + Object.keys(names).map(k => '<option value="' + k + '"' + (view.sub === k ? ' selected' : '') + '>' + names[k] + ' (' + all.filter(i => BANK[i].sub === k).length + ')</option>').join('') + '</select></label>' : '')
    + (list.length ? list.slice(0, view.shown).map(id => {
      const tries = log.get(id) || [], before = tries.filter(t => !t.ok).map(t => esc(answerText(BANK[id], t.a)));
      return review(id, esc(BANK[id].concept) + ' · ' + streakOf(tries) + '/' + MASTERY + ' benar mandiri', [tries.length + ' kali dikerjakan, ' + before.length + ' kali keliru', 'Jawaban keliru: ' + ([...new Set(before)].slice(-5).join(' / ') || 'tidak tercatat')]);
    }).join('') : '<p class="mut">' + (all.length ? 'Tidak ada soal keliru di subtes ini.' : 'Belum ada soal yang perlu diulang.') + '</p>')
    + (list.length > view.shown ? button('Tampilkan lebih banyak (' + (list.length - view.shown) + ' lagi)', 'view.shown+=PAGE;mistakes()') : '') + '</section>';
}

/* ---------- Simpanan ---------- */
function saved() {
  const list = [...new Set([...Object.keys(db.marks), ...Object.keys(db.notes)].map(Number))].sort((a, b) => a - b);
  app.innerHTML = '<h1>Simpanan</h1><p class="mut">Soal yang kamu simpan dan soal yang memiliki catatan.</p>' + (Object.keys(db.marks).length ? '<div class="filters">' + countSelect() + '</div>' + button('Latih soal tersimpan', "start('Tersimpan')", 'primary') : '')
    + (list.length ? Object.keys(names).map(k => {
      const mine = list.filter(i => BANK[i].sub === k);
      return mine.length ? '<section class="section"><h2>' + names[k] + '</h2>' + mine.map(id => review(id, esc(BANK[id].concept) + (db.notes[id] ? ' · ada catatan' : ''), [])).join('') + '</section>' : '';
    }).join('') : '<div class="section rows"><div class="row">Belum ada soal tersimpan. Pilih “Simpan soal” saat latihan atau di pembahasan.</div></div>');
}

/* ---------- Riwayat dan hasil ---------- */
function history() {
  app.innerHTML = '<h1>Riwayat latihan</h1><p class="mut">Hasil dan pembahasan tersimpan di browser ini. <a href="#data">Unduh cadangan</a></p>'
    + '<div class="section rows">' + (db.history.length ? db.history.map((h, i) => '<div class="row"><div><b>' + esc(h.mode) + '</b><p>' + new Date(h.time).toLocaleDateString('id-ID') + ' · ' + scoreOf(h) + ' benar dari ' + h.list.length + '</p></div><a href="#hasil-' + i + '">Pembahasan</a></div>').reverse().join('') : '<div class="row">Belum ada sesi selesai.</div>') + '</div>';
}
function result(i) {
  const h = db.history[i];
  if (!h) { history(); return; }
  const ok = id => isCorrect(BANK[id], h.ans[id]), helped = h.list.filter(id => ok(id) && assisted(h, id)).length, topics = {};
  h.list.filter(id => !ok(id) && (h.ans[id] != null || h.mode === 'Simulasi')).forEach(id => { const k = BANK[id].sub + ' · ' + BANK[id].concept; topics[k] = (topics[k] || 0) + 1; });
  const worst = Object.entries(topics).sort((a, b) => b[1] - a[1]).slice(0, 5);
  app.innerHTML = '<span class="eyebrow">Hasil ' + esc(h.mode) + '</span><h1>' + scoreOf(h) + ' / ' + h.list.length + ' benar</h1><p>' + h.answered + ' terjawab · ' + (h.list.length - h.answered) + ' kosong' + (helped ? ' · ' + helped + ' benar dengan bantuan petunjuk' : '') + '</p><div class="rows">'
    + Object.entries(names).map(([k, name]) => { const list = h.list.filter(id => BANK[id].sub === k); return list.length ? '<div class="row"><span>' + name + '</span><b>' + list.filter(ok).length + ' / ' + list.length + '</b></div>' : ''; }).join('') + '</div>'
    + sessionNews(i)
    + (worst.length ? '<section class="section"><h2>Topik untuk ditinjau</h2><div class="rows">' + worst.map(([k, n]) => '<div class="row"><span>' + esc(k) + '</span><b>' + n + ' belum benar</b></div>').join('') + '</div></section>' : '')
    + '<section class="section"><h2>Pembahasan konsep</h2><label class="check"><input type="checkbox" onchange="document.getElementById(\'reviews\').classList.toggle(\'only-wrong\',this.checked)"> Hanya yang belum benar</label><div id="reviews">'
    + h.list.map((id, j) => '<div class="' + (ok(id) ? 'was-right' : '') + '">' + review(id, (j + 1) + '. ' + esc(BANK[id].concept) + ' · ' + (ok(id) ? 'Benar' : h.ans[id] == null ? 'Kosong' : 'Keliru'), ['Jawabanmu: ' + esc(answerText(BANK[id], h.ans[id])), ...(h.hints?.[id] ? ['Petunjuk dipakai: ' + h.hints[id]] : []), ...(h.ai?.[id] ? ['Dibantu AI sebelum diperiksa'] : [])]) + '</div>').join('') + '</div></section>';
}

/* ---------- Cadangan data ---------- */
function dataPage() {
  let undo = false;
  try { undo = localStorage.getItem(K_BEFORE_IMPORT) != null; } catch { /* tombol tidak ditampilkan */ }
  app.innerHTML = '<h1>Cadangan data</h1><p class="mut">Progres hanya ada di browser ini. Unduh cadangan secara berkala, terutama sebelum membersihkan browser atau pindah perangkat.</p><div class="cards two"><div class="card"><h3>Unduh cadangan</h3><p>' + db.history.length + ' sesi, ' + Object.keys(db.miss).length + ' soal keliru, ' + Object.keys(db.marks).length + ' soal tersimpan, dan ' + Object.keys(db.notes).length + ' catatan.</p>' + button('Unduh cadangan', "download('utbk-academy-'+new Date().toISOString().slice(0,10)+'.json',backupText())", 'primary') + '</div>'
    + '<div class="card"><h3>Pulihkan cadangan</h3><p>Isi berkas akan menggantikan progres di browser ini. Progres saat ini disimpan agar bisa dikembalikan.</p><label class="file">Pilih berkas cadangan<input type="file" accept="application/json,.json" onchange="importFile(this)"></label>' + (undo ? button('Kembalikan progres sebelum pemulihan', 'undoImport()') : '') + '</div></div>'
    + (damagedKeys().length ? '<section class="section"><h2>Salinan data yang rusak</h2><p class="mut">Isi asli sebelum diperbaiki. Unduh bila ingin mencoba menyelamatkannya.</p>' + damagedKeys().map(k => button('Unduh salinan ' + new Date(Number(k.slice(K_DAMAGED.length))).toLocaleString('id-ID'), "download('data-rusak.json',localStorage.getItem(" + js(k) + '))')).join(' ') + '</section>' : '');
}
async function importFile(input) {
  const file = input.files[0];
  if (!file) return;
  try {
    const next = parseBackup(await file.text());
    if (confirm('Pulihkan ' + next.db.history.length + ' sesi dari cadangan? Progres saat ini (' + db.history.length + ' sesi) akan digantikan.' + (next.dropped ? ' ' + next.dropped + ' bagian berkas tidak terbaca dan dilewati.' : ''))) {
      replaceDb(next.db); render(); say('Cadangan dipulihkan.');
    }
  } catch (e) { say(e.message, true); }
  input.value = '';
}
function undoImport() {
  if (!confirm('Kembalikan progres sebelum pemulihan terakhir?')) return;
  try { replaceDb(parseBackup(localStorage.getItem(K_BEFORE_IMPORT)).db); render(); say('Progres sebelumnya dikembalikan.'); } catch (e) { say(e.message, true); }
}

/* ---------- Rute ---------- */
const routes = { beranda: home, konsep: () => concepts(), belajar: learn, rumus: formulas, kartu: cardsPage, bank, simulasi: simulation, progres: progress, pencapaian: awardsPage, kesalahan: mistakes, simpanan: saved, riwayat: history, data: dataPage };
function render() {
  const route = location.hash.slice(1) || 'beranda', section = route.startsWith('hasil-') ? 'riwayat' : route.startsWith('konsep-') ? 'konsep' : /^(belajar-|rumus$|kartu$)/.test(route) ? 'belajar' : route === 'pencapaian' ? 'progres' : route;
  document.querySelectorAll('nav a').forEach(a => { const on = a.hash === '#' + section; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (route === 'sesi') { tick(); if (db.session) exam(); else if (location.hash === '#sesi') history(); }
  else if (route.startsWith('hasil-')) result(Number(route.slice(6)));
  else if (route.startsWith('belajar-')) lesson(route.slice(8));
  else if (route.startsWith('konsep-')) concepts(route.slice(7));
  else (routes[route] || home)();
  if (db.session && route !== 'sesi' && route !== 'beranda') app.insertAdjacentHTML('afterbegin', '<p class="notice"><a href="#sesi">Lanjutkan sesi aktif</a></p>');
  if (conceptById.has(route.slice(7)) && route.startsWith('konsep-')) document.getElementById('k-' + route.slice(7)).scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);
// Tab lain mengubah progres: pakai data terbaru agar tidak saling menimpa.
window.addEventListener('storage', e => { if (e.key === K && !storageFailed) { db = load(); render(); } });
setInterval(tick, 500);
render();
if (storeNotice) say(storeNotice, true);
