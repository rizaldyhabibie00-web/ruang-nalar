'use strict';
/*
 * Tingkat soal adaptif dan pencapaian.
 * Keduanya dihitung ulang dari db.history, db.learn, dan db.srs; hanya pilihan aktif/nonaktif
 * yang disimpan (db.settings.adaptive). Riwayat lama otomatis ikut dihitung.
 */
const WINDOW = 8, UP = 6, DOWN = 3; // naik bila >= 6 dari 8 benar, turun bila <= 3 dari 8 benar
const REPEAT_DAYS = 14; // soal yang sama baru menjadi bukti lagi setelah jeda ini
const SIM_MIN = 80; // jawaban minimum agar sebuah simulasi dihitung untuk pencapaian

const LEVEL = BANK.map((_, i) => hintsFor(i).level);
const TOP = {}; // tingkat tertinggi yang punya soal, per subtes
BANK.forEach((v, i) => { TOP[v.sub] = Math.max(TOP[v.sub] || 1, LEVEL[i]); });

/* ---------- Pencapaian ---------- */
const AWARDS = [
  { id: 'rangkaian', group: 'Konsistensi', title: 'Hari beruntun', text: 'hari berlatih berturut-turut', steps: [3, 7, 14, 30, 60] },
  { id: 'target', group: 'Konsistensi', title: 'Target harian', text: 'hari dengan target bertahap tercapai', steps: [1, 7, 30] },
  { id: 'subtes', group: 'Konsistensi', title: 'Tujuh subtes', text: 'subtes dengan sedikitnya 10 jawaban', steps: [7] },
  { id: 'benar', group: 'Kemajuan', title: 'Benar mandiri', text: 'soal berbeda dijawab benar tanpa bantuan besar', steps: [50, 250, 750, 1500] },
  { id: 'pulih', group: 'Kemajuan', title: 'Belajar dari kesalahan', text: 'soal yang dulu keliru kini dikuasai', steps: [5, 25, 100] },
  { id: 'naik', group: 'Kemajuan', title: 'Naik tingkat', text: 'subtes mencapai tingkat Menengah', steps: [1, 4, 7] },
  { id: 'lanjut', group: 'Kemajuan', title: 'Tingkat Lanjut', text: 'subtes mencapai tingkat Lanjut', steps: [1, Object.values(TOP).filter(l => l === 3).length] },
  { id: 'rekor', group: 'Kemajuan', title: 'Rekor simulasi', text: 'kali melampaui hasil simulasi terbaikmu', steps: [1, 3, 5] },
  { id: 'simulasi', group: 'Penjelajahan', title: 'Simulasi tuntas', text: 'simulasi dengan sedikitnya ' + SIM_MIN + ' jawaban', steps: [1, 3, 6] },
  { id: 'pelajaran', group: 'Penjelajahan', title: 'Pelajaran selesai', text: 'pelajaran ditandai selesai', steps: [1, 10, LESSONS.length] },
  { id: 'kartu', group: 'Penjelajahan', title: 'Kartu hafalan', text: 'kartu dipelajari', steps: [10, 30, 65] },
];

/**
 * Memutar ulang seluruh riwayat menurut waktu.
 * levels[sub] = { level, top, up, down }: up dan down berisi bukti (true/false) sejak tingkat terakhir berubah.
 * values[id] = nilai pencapaian, earned = [{ id, step, time, i }], changes = [{ sub, from, to, i }]; i = posisi di db.history.
 */
function journey() {
  const levels = Object.fromEntries(Object.keys(names).map(k => [k, { level: 1, top: TOP[k], up: [], down: [] }]));
  const values = Object.fromEntries(AWARDS.map(a => [a.id, 0])), earned = [], changes = [];
  const reach = (id, value, time, i) => {
    for (const step of AWARDS.find(a => a.id === id).steps) if (values[id] < step && value >= step) earned.push({ id, step, time, i });
    values[id] = Math.max(values[id], value);
  };
  const lastTry = {}, right = new Set(), wrong = {}, mastered = new Set(), perSub = {}, perDay = {}, reached = { 2: new Set(), 3: new Set() };
  let lastDay = null, run = 0, best = null, sims = 0, records = 0, goals = 0;
  const order = db.history.map((h, i) => ({ h, i })).sort((a, b) => a.h.time - b.h.time || a.i - b.i);
  for (const { h, i } of order) {
    let answered = 0, score = 0;
    const moved = new Set(); // paling banyak satu perubahan tingkat per subtes dalam satu sesi
    for (const id of h.list) {
      const a = h.ans[id], sub = BANK[id].sub, ok = isCorrect(BANK[id], a), helped = assisted(h, id);
      if (a == null && h.mode !== 'Simulasi') continue;
      // Penguasaan: aturan yang sama dengan halaman Kesalahan
      if (!ok) wrong[id] = 0;
      else if (id in wrong && !helped && ++wrong[id] >= MASTERY) mastered.add(id);
      if (a == null) continue;
      answered++; perSub[sub] = (perSub[sub] || 0) + 1;
      if (ok) { score++; if (!helped) right.add(id); }
      const fresh = lastTry[id] == null || h.date - lastTry[id] >= REPEAT_DAYS;
      lastTry[id] = h.date;
      if (!fresh || (ok && helped) || moved.has(sub)) continue; // ingatan jangka pendek dan bantuan besar bukan bukti kemampuan
      const s = levels[sub];
      if (LEVEL[id] >= s.level) s.up = [...s.up, ok].slice(-WINDOW);
      if (LEVEL[id] <= s.level) s.down = [...s.down, ok].slice(-WINDOW);
      const count = x => x.filter(Boolean).length, from = s.level;
      if (s.level < s.top && s.up.length === WINDOW && count(s.up) >= UP) s.level++;
      else if (s.level > 1 && s.down.length === WINDOW && count(s.down) <= DOWN) s.level--;
      if (s.level !== from) { moved.add(sub); s.up = []; s.down = []; changes.push({ sub, from, to: s.level, i }); reached[s.level]?.add(sub); }
    }
    if (answered) {
      if (lastDay == null || h.date > lastDay) { run = lastDay === h.date - 1 ? run + 1 : 1; lastDay = h.date; }
      reach('rangkaian', run, h.time, i);
    }
    if (h.mode === 'Harian') {
      const goal = plan(Math.max(1, h.date - (db.first ?? h.date) + 1)), before = perDay[h.date] || 0;
      perDay[h.date] = before + answered;
      if (before < goal && perDay[h.date] >= goal) reach('target', ++goals, h.time, i);
    }
    if (h.mode === 'Simulasi' && answered >= SIM_MIN) {
      reach('simulasi', ++sims, h.time, i);
      if (best != null && score > best) reach('rekor', ++records, h.time, i);
      best = Math.max(best ?? 0, score);
    }
    reach('subtes', Object.values(perSub).filter(n => n >= 10).length, h.time, i);
    reach('benar', right.size, h.time, i);
    reach('pulih', mastered.size, h.time, i);
    reach('naik', reached[2].size, h.time, i);
    reach('lanjut', reached[3].size, h.time, i);
  }
  LESSONS.map(l => db.learn.done[l.id]).filter(Boolean).sort((a, b) => a - b).forEach((time, n) => reach('pelajaran', n + 1, time));
  deck().map(c => db.srs[c.id]).filter(Boolean).map(s => s.first * 86400000).sort((a, b) => a - b).forEach((time, n) => reach('kartu', n + 1, time));
  return { levels, values, earned, changes };
}

const awardName = e => { const a = AWARDS.find(x => x.id === e.id); return a.title + ': ' + fmt(e.step) + ' ' + a.text; };
/** Menjalankan perubahan pelajaran atau kartu, lalu memberi tahu bila ada pencapaian baru. */
function withAwards(change) {
  const before = journey().earned.length;
  change();
  const now = journey().earned;
  if (now.length > before) say('Pencapaian baru. ' + awardName(now.at(-1)) + '.');
}

/* ---------- Memilih soal sesuai tingkat ---------- */
const adaptive = () => db.settings.adaptive !== false;
/** Pembagian n soal: sekitar 60% pada tingkat siswa, sisanya dibagi antara satu tingkat di atas dan di bawah. */
function levelMix(n, level, top) {
  const rest = n - Math.ceil(n * .6), above = level < top ? level > 1 ? Math.ceil(rest / 2) : rest : 0, below = level > 1 ? rest - above : 0;
  return { [level]: n - above - below, ...(above ? { [level + 1]: above } : {}), ...(below ? { [level - 1]: below } : {}) };
}
/** Soal yang paling jarang muncul selalu didahulukan; tingkat menentukan pilihan di antara soal itu. Hasil urut dari yang termudah. */
function pickLevel(pool, n, { level, top }) {
  const taken = [];
  let left = pool.slice();
  while (taken.length < n && left.length) {
    const least = Math.min(...left.map(i => db.seen[i] || 0)), tier = left.filter(i => (db.seen[i] || 0) === least), need = n - taken.length;
    let chosen = tier;
    if (tier.length > need) {
      chosen = Object.entries(levelMix(need, level, top)).flatMap(([l, k]) => pick(tier.filter(i => LEVEL[i] === Number(l)), k));
      const has = new Set(chosen), rest = tier.filter(i => !has.has(i));
      // Persediaan satu tingkat habis: isi dari tingkat yang paling dekat
      for (const gap of [0, 1, 2]) if (chosen.length < need) chosen.push(...pick(rest.filter(i => Math.abs(LEVEL[i] - level) === gap), need - chosen.length));
    }
    taken.push(...chosen);
    const has = new Set(chosen);
    left = left.filter(i => !has.has(i));
  }
  return taken.sort((a, b) => LEVEL[a] - LEVEL[b]);
}
function setAdaptive(on) { db.settings.adaptive = on; save(); const y = window.scrollY; render(); window.scrollTo(0, y); document.getElementById('adaptif')?.focus({ preventScroll: true }); }
const adaptiveBox = () => '<label class="check"><input type="checkbox" id="adaptif" ' + (adaptive() ? 'checked' : '') + ' onchange="setAdaptive(this.checked)"> Sesuaikan tingkat soal dengan hasilku</label>';

function levelSection(levels) {
  const count = x => x.filter(Boolean).length;
  return '<section class="section"><h2>Tingkat latihan</h2>' + adaptiveBox()
    + '<p class="mut">' + (adaptive() ? 'Latihan harian dan latihan per subtes mengutamakan tingkat ini, dengan sebagian soal satu tingkat di atas dan di bawahnya.' : 'Penyesuaian dimatikan. Soal diambil dari semua tingkat, tetapi tingkatmu tetap dihitung.') + ' Simulasi tidak terpengaruh.</p><div class="rows">'
    + Object.keys(names).map(k => {
      const s = levels[k];
      return '<div class="row"><div><b>' + names[k] + '</b><p class="mut">' + (s.level === s.top ? 'Tingkat tertinggi yang tersedia di subtes ini' : s.up.length ? count(s.up) + ' benar dari ' + s.up.length + ' jawaban terakhir yang dinilai untuk naik' : 'Belum ada jawaban baru yang dinilai') + '</p></div><span class="tag">' + LEVELS[s.level] + '</span></div>';
    }).join('')
    + '</div><details class="data after"><summary>Cara tingkat dihitung</summary><p>Setiap subtes mulai dari Dasar. Tingkat naik bila sedikitnya ' + UP + ' dari ' + WINDOW + ' jawaban terakhir pada tingkat itu atau yang lebih sulit benar. Tingkat turun bila paling banyak ' + DOWN + ' dari ' + WINDOW + ' jawaban terakhir pada tingkat itu atau yang lebih mudah benar. Dalam satu sesi, tingkat sebuah subtes berubah paling banyak satu kali.</p><p>Jawaban benar dengan petunjuk kedua atau ketiga tidak dihitung. Soal yang sama baru dihitung lagi setelah ' + REPEAT_DAYS + ' hari. Tingkat soal adalah perkiraan per konsep, bukan data statistik ujian.</p></details></section>';
}

/* ---------- Halaman Pencapaian ---------- */
const progressTabs = here => '<div class="tabs" role="navigation" aria-label="Bagian Progres">' + [['progres', 'Ringkasan'], ['pencapaian', 'Pencapaian']].map(([r, t]) => '<a href="#' + r + '"' + (r === here ? ' aria-current="page"' : '') + '>' + t + '</a>').join('') + '</div>';
function awardsPage() {
  const { values, earned } = journey(), total = AWARDS.reduce((n, a) => n + a.steps.length, 0);
  const date = t => new Date(t).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' });
  app.innerHTML = '<h1>Pencapaian</h1>' + progressTabs('pencapaian') + '<p class="mut">' + earned.length + ' dari ' + total + ' pencapaian diraih. Semuanya dihitung dari latihanmu di browser ini.</p>'
    + [...new Set(AWARDS.map(a => a.group))].map(g => '<section class="section"><h2>' + g + '</h2><div class="cards awards">' + AWARDS.filter(a => a.group === g).map(a => {
      const mine = earned.filter(e => e.id === a.id), next = a.steps.find(s => !mine.some(e => e.step === s)), last = mine.at(-1), v = values[a.id];
      return '<div class="card tile' + (mine.length ? ' got' : '') + '"><h3>' + a.title + '</h3><p>' + (next ? fmt(v) + ' dari ' + fmt(next) : fmt(v)) + ' ' + a.text + '</p>'
        + '<span class="meter" aria-hidden="true"><span style="width:' + (next ? Math.min(100, v / next * 100) : 100) + '%"></span></span>'
        + '<ul class="marks" aria-label="Tahap ' + a.title + '">' + a.steps.map(s => { const on = mine.some(e => e.step === s); return '<li class="' + (on ? 'on' : '') + '">' + (on ? '✓ ' : '') + fmt(s) + '<span class="sr">' + (on ? ' diraih' : ' belum diraih') + '</span></li>'; }).join('') + '</ul>'
        + '<p class="mut">' + (last ? (next ? 'Terakhir diraih ' : 'Semua tahap diraih ') + date(last.time) : 'Belum diraih') + '</p></div>';
    }).join('') + '</div></section>').join('');
}

/** Kenaikan tingkat dan pencapaian dari satu sesi, untuk halaman hasil. */
function sessionNews(i) {
  const { earned, changes } = journey(), mine = earned.filter(e => e.i === i);
  const net = changes.filter(c => c.i === i);
  if (!mine.length && !net.length) return '';
  return '<section class="section"><h2>Dari sesi ini</h2><div class="rows">'
    + net.map(c => '<div class="row"><div><b>' + names[c.sub] + '</b><p class="mut">' + (c.to > c.from ? 'Tingkat latihan naik' : 'Tingkat latihan turun agar dasarnya lebih kuat dulu') + '</p></div><span class="tag">' + LEVELS[c.from] + ' → ' + LEVELS[c.to] + '</span></div>').join('')
    + mine.map(e => '<div class="row"><div><b>Pencapaian baru</b><p class="mut">' + awardName(e) + '</p></div><a href="#pencapaian">Lihat pencapaian</a></div>').join('') + '</div></section>';
}
