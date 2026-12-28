'use strict';
/*
 * Halaman Progres. Semua angka dihitung dari db.history setiap kali halaman dibuka;
 * tidak ada statistik yang disimpan terpisah.
 * Akurasi = benar / dijawab. Soal kosong tidak ikut dihitung dan ditampilkan sendiri.
 */
const MIN_TRIES = 3; // jawaban minimum sebelum sebuah topik dinilai lemah
const CHART_DAYS = 14, CHART_SIMS = 10;

function progressStats() {
  const now = today(), days = new Map(), subs = {}, concepts = new Set();
  const total = { n: 0, ok: 0, helped: 0, blank: 0 };
  for (const h of db.history) for (const id of h.list) {
    const a = h.ans[id], { sub, concept } = BANK[id];
    if (a == null) { if (h.mode === 'Simulasi') total.blank++; continue; }
    const ok = isCorrect(BANK[id], a) ? 1 : 0;
    if (!days.has(h.date)) days.set(h.date, { n: 0, ok: 0 });
    subs[sub] ??= { n: 0, ok: 0 };
    for (const x of [total, days.get(h.date), subs[sub]]) { x.n++; x.ok += ok; }
    if (ok && assisted(h, id)) total.helped++;
    concepts.add(sub + '|' + concept);
  }
  const span = (from, to) => {
    const sum = { n: 0, ok: 0 };
    for (let d = from; d <= to; d++) { const x = days.get(d); if (x) { sum.n += x.n; sum.ok += x.ok; } }
    return sum;
  };
  return {
    total, days, subs, concepts: concepts.size, ...streaks([...days.keys()], now),
    week: span(now - 6, now), weekBefore: span(now - 13, now - 7),
    sims: db.history.map((h, i) => ({ h, i })).filter(x => x.h.mode === 'Simulasi').sort((a, b) => a.h.time - b.h.time),
  };
}

/** Hari beruntun saat ini dan terpanjang. Belum berlatih hari ini tidak memutus rangkaian kemarin. */
function streaks(dates, now) {
  const set = new Set(dates);
  let streak = 0, longest = 0, run = 0, last = null;
  for (let d = set.has(now) ? now : now - 1; set.has(d); d--) streak++;
  for (const d of [...set].sort((a, b) => a - b)) { run = d - 1 === last ? run + 1 : 1; last = d; longest = Math.max(longest, run); }
  return { streak, longest };
}

const dayText = (d, options = { day: 'numeric', month: 'short' }) => new Date(d * 86400000).toLocaleDateString('id-ID', { timeZone: 'UTC', ...options });

/** Diagram kolom dengan tabel pendamping. items: { value, label, name, detail, show } */
function columns(items, max, summary, heads) {
  return '<div class="chart" role="img" aria-label="' + esc(summary) + '"><div class="axis"><span>' + fmt(max) + '</span><span>' + fmt(max / 2) + '</span><span>0</span></div><div class="plot">'
    + items.map(x => '<div class="col" data-tip="' + esc(x.name + ': ' + x.detail) + '"><div class="track">' + (x.value ? '<i style="height:' + x.value / max * 100 + '%">' + (x.show ? '<b>' + fmt(x.value) + '</b>' : '') + '</i>' : '') + '</div><span>' + esc(x.label) + '</span></div>').join('')
    + '</div></div><details class="data"><summary>Lihat sebagai tabel</summary><table><thead><tr>' + heads.map(h => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' + items.map(x => '<tr><td>' + esc(x.name) + '</td><td>' + esc(x.detail) + '</td></tr>').join('') + '</tbody></table></details>';
}
/** Batas atas sumbu: bilangan genap yang mudah dibaca dan tidak kurang dari n. */
function niceMax(n) {
  const base = 10 ** Math.floor(Math.log10(Math.max(n, 10)));
  return [1, 2, 4, 6, 8, 10].map(k => k * base).find(v => v >= n);
}

function dayChart(days) {
  const now = today(), list = Array.from({ length: CHART_DAYS }, (_, i) => now - CHART_DAYS + 1 + i), get = d => days.get(d) || { n: 0, ok: 0 };
  const peak = Math.max(...list.map(d => get(d).n)), active = list.filter(d => get(d).n).length, peakDay = list.findLast(d => get(d).n === peak);
  return '<p class="mut">' + dayText(list[0]) + ' sampai ' + dayText(now) + ' · berlatih ' + active + ' dari ' + CHART_DAYS + ' hari</p>'
    + (peak ? columns(list.map(d => { const x = get(d); return { value: x.n, label: dayText(d, { day: 'numeric' }), name: dayText(d), detail: x.n ? x.n + ' soal, ' + percent(x.ok / x.n) + ' benar' : 'tidak ada latihan', show: d === peakDay || d === now }; }), niceMax(peak), 'Soal dijawab per hari selama ' + CHART_DAYS + ' hari, paling banyak ' + peak + ' soal pada ' + dayText(peakDay), ['Tanggal', 'Hasil'])
      : '<p>Belum ada latihan dalam ' + CHART_DAYS + ' hari terakhir.</p>');
}

function simSection(sims) {
  if (!sims.length) return '<p>Belum ada simulasi yang selesai.</p>' + button('Lihat simulasi', "location.hash='simulasi'");
  const rows = sims.map(({ h, i }, j) => ({ i, name: 'Simulasi ' + (j + 1), date: dayText(h.date, { day: 'numeric', month: 'short', year: 'numeric' }), score: scoreOf(h), size: h.list.length, blank: h.list.length - h.answered }));
  const best = Math.max(...rows.map(r => r.score)), last = rows.at(-1), shown = rows.slice(-CHART_SIMS);
  return '<p class="mut">Terakhir ' + last.score + ' benar · terbaik ' + best + ' benar</p>'
    + (rows.length > 1 ? columns(shown.map(r => ({ value: r.score, label: r.name.slice(9), name: r.name + ', ' + r.date, detail: r.score + ' dari ' + r.size + ' benar', show: true })), Math.max(...shown.map(r => r.size)), 'Jumlah benar pada ' + shown.length + ' simulasi terakhir, dari ' + shown[0].score + ' menjadi ' + last.score, ['Simulasi', 'Hasil']) : '')
    + '<div class="rows">' + rows.slice().reverse().map(r => '<div class="row"><div><b>' + r.name + ' · ' + r.score + ' / ' + r.size + ' benar</b><p class="mut">' + r.date + ' · ' + r.blank + ' kosong</p></div><a href="#hasil-' + r.i + '" aria-label="Pembahasan ' + r.name + '">Pembahasan</a></div>').join('') + '</div>'
    + '<p class="mut small after">Angka ini jumlah jawaban benar, bukan skor UTBK. Soal dapat berulang antarsimulasi, jadi kenaikan nilai bisa sebagian berasal dari soal yang sudah pernah kamu lihat.</p>';
}

function progress() {
  const p = progressStats(), { total, week, weekBefore } = p;
  const intro = '<h1>Progres</h1>' + progressTabs('progres') + '<p class="mut">Dihitung dari sesi yang sudah diselesaikan di browser ini.</p>';
  const cards = cardStats();
  if (!db.history.length && !lessonsDone() && !cards.reviews) {
    app.innerHTML = intro + '<div class="section box"><h2>Belum ada hasil</h2><p>Selesaikan satu sesi latihan untuk melihat akurasi, hari beruntun, dan topik yang perlu diperkuat.</p>' + button(db.session ? 'Lanjutkan sesi' : 'Mulai latihan harian', db.session ? 'resume()' : "start('Harian')", 'primary') + '</div>';
    return;
  }
  const goal = target(day()), count = done(), practisedToday = p.days.has(today());
  const weak = topicStats().filter(t => t.n >= MIN_TRIES && t.rate < 1).sort((a, b) => a.rate - b.rate || b.wrong - a.wrong).slice(0, 5);
  const allConcepts = new Set(BANK.map(v => v.sub + '|' + v.concept)).size;
  const tile = (label, value, ...notes) => '<div class="card tile"><h2>' + label + '</h2><div class="num">' + value + '</div>' + notes.filter(Boolean).map(n => '<p class="mut">' + n + '</p>').join('') + '</div>';
  app.innerHTML = intro + '<div class="cards tiles section">'
    + tile('Soal dijawab', fmt(total.n), fmt(total.ok) + ' benar · ' + fmt(total.n - total.ok) + ' keliru', total.blank && fmt(total.blank) + ' soal simulasi dibiarkan kosong')
    + tile('Akurasi', total.n ? percent(total.ok / total.n) : '–', week.n ? '7 hari terakhir ' + percent(week.ok / week.n) + (weekBefore.n ? ', 7 hari sebelumnya ' + percent(weekBefore.ok / weekBefore.n) : '') : 'Belum ada latihan dalam 7 hari terakhir', total.helped && fmt(total.helped) + ' jawaban benar memakai bantuan petunjuk')
    + tile('Hari beruntun', p.streak, 'Terpanjang ' + p.longest + ' hari', p.streak && !practisedToday && 'Selesaikan satu sesi hari ini untuk melanjutkannya')
    + tile('Target hari ini', count + ' / ' + goal, '<span class="meter" aria-hidden="true"><span style="width:' + Math.min(100, count / goal * 100) + '%"></span></span>', count >= goal ? 'Target tercapai' : (goal - count) + ' soal harian lagi')
    + tile('Pelajaran selesai', lessonsDone() + ' / ' + LESSONS.length, '<span class="meter" aria-hidden="true"><span style="width:' + lessonsDone() / LESSONS.length * 100 + '%"></span></span>', '<a href="#belajar">Buka pelajaran</a>')
    + tile('Kartu dipelajari', cards.seen + ' / ' + cards.total, cards.waiting ? cards.waiting + ' perlu diulang hari ini' : 'Tidak ada ulasan yang menunggu', '<a href="#kartu">Buka kartu hafalan</a>')
    + '</div><section class="section"><h2>Soal dijawab per hari</h2><div class="box">' + dayChart(p.days) + '</div></section>'
    + '<section class="section"><h2>Akurasi per subtes</h2><div class="rows">' + Object.keys(names).map(k => {
      const x = p.subs[k];
      return '<div class="row subtest"><b>' + names[k] + '</b>' + (x ? '<span class="meter" aria-hidden="true"><span style="width:' + x.ok / x.n * 100 + '%"></span></span><span><b>' + percent(x.ok / x.n) + '</b> <span class="mut">' + x.ok + ' dari ' + x.n + '</span></span>' : '<span class="mut">Belum ada jawaban</span>') + '</div>';
    }).join('') + '</div><p class="mut small after">Kamu sudah mencoba ' + p.concepts + ' dari ' + allConcepts + ' konsep di bank soal.</p></section>'
    + levelSection(journey().levels)
    + '<section class="section"><h2>Topik terlemah</h2><div class="rows">' + (weak.length ? weak.map(topicRow).join('') : '<div class="row">Belum ada topik lemah yang bisa dinilai. Sebuah topik dinilai setelah ' + MIN_TRIES + ' jawaban.</div>') + '</div><p class="after"><a href="#kesalahan">Tinjau soal yang keliru</a></p></section>'
    + '<section class="section"><h2>Riwayat simulasi</h2><div class="box">' + simSection(p.sims) + '</div></section>';
}

/* ---------- Keterangan saat menyentuh atau mengarahkan kursor ke diagram ---------- */
{
  const tip = document.createElement('div');
  tip.id = 'tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true');
  document.body.append(tip);
  const hide = () => { tip.hidden = true; };
  document.addEventListener('pointerover', e => {
    const col = e.target.closest?.('[data-tip]');
    if (!col) { hide(); return; }
    tip.textContent = col.dataset.tip; tip.hidden = false;
    const c = col.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, c.left + c.width / 2 - w / 2)) + 'px';
    tip.style.top = Math.max(8, c.top - tip.offsetHeight - 6) + 'px';
  });
  window.addEventListener('scroll', hide, { passive: true });
  window.addEventListener('hashchange', hide);
}
