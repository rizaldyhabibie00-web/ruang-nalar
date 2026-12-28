'use strict';
/*
 * Halaman Belajar: pelajaran, rumus, dan kartu hafalan. Isinya ada di lessons.js.
 * Disimpan di db.learn { done, pos, last }, db.cards [{ id, topic, q, a }], dan db.srs { idKartu: jadwal }.
 */
const NEW_PER_DAY = 10, MATURE = 21; // hari
const STEPS = ['Penjelasan', 'Contoh', 'Ringkasan', 'Cek pemahaman'];
const OWN_TOPIC = 'Lainnya';

const lessonById = new Map(LESSONS.map(l => [l.id, l]));
const lessonOf = new Map(LESSONS.flatMap(l => l.concepts.map(c => [l.sub + '|' + c, l])));
const lessonLink = (sub, concept) => { const l = lessonOf.get(sub + '|' + concept); return l ? '<a href="#belajar-' + l.id + '">Pelajari: ' + esc(l.title) + '</a>' : ''; };
const lessonsDone = () => LESSONS.filter(l => db.learn.done[l.id]).length;
/** Pelajaran terakhir bila belum selesai, atau pelajaran berikutnya yang belum selesai. */
function nextLesson() {
  const last = LESSONS.findIndex(l => l.id === db.learn.last), open = l => !db.learn.done[l.id];
  return LESSONS.slice(Math.max(0, last)).find(open) || LESSONS.find(open) || null;
}

const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
/** Mengubah baris teks pelajaran menjadi HTML. */
function blocks(lines) {
  let out = '', list = false;
  for (const line of lines) {
    const item = line.startsWith('- ');
    if (item !== list) { out += item ? '<ul>' : '</ul>'; list = item; }
    out += item ? '<li>' + rich(line.slice(2)) + '</li>' : line.startsWith('## ') ? '<h3>' + rich(line.slice(3)) + '</h3>'
      : line.startsWith('>en ') ? '<div class="pass" lang="en">' + rich(line.slice(4)) + '</div>' : line.startsWith('> ') ? '<div class="pass">' + rich(line.slice(2)) + '</div>' : '<p>' + rich(line) + '</p>';
  }
  return out + (list ? '</ul>' : '');
}
const learnTabs = here => '<div class="tabs" role="navigation" aria-label="Bagian Belajar">' + [['belajar', 'Pelajaran'], ['rumus', 'Rumus dan cara cepat'], ['kartu', 'Kartu hafalan']].map(([r, t]) => '<a href="#' + r + '"' + (r === here ? ' aria-current="page"' : '') + '>' + t + '</a>').join('') + '</div>';

/* ---------- Pelajaran ---------- */
function learn() {
  const next = nextLesson(), started = next && db.learn.pos[next.id] != null;
  app.innerHTML = '<h1>Belajar</h1>' + learnTabs('belajar') + '<p class="mut">' + lessonsDone() + ' dari ' + LESSONS.length + ' pelajaran selesai. Urutannya dari dasar ke lanjut di setiap subtes.</p>'
    + (next ? '<div class="box resume"><div><span class="eyebrow">' + (started ? 'Lanjutkan' : 'Berikutnya') + '</span><h2>' + esc(next.title) + '</h2><p class="mut">' + names[next.sub] + (started ? ' · bagian ' + STEPS[db.learn.pos[next.id]] : '') + '</p></div>' + button(started ? 'Lanjutkan pelajaran' : 'Mulai pelajaran', "location.hash='belajar-" + next.id + "'", 'primary') + '</div>' : '<div class="box"><p>Semua pelajaran sudah selesai. Kamu bisa membukanya lagi kapan saja.</p></div>')
    + Object.keys(names).map(k => {
      const mine = LESSONS.filter(l => l.sub === k);
      return '<section class="section"><div class="split"><h2>' + names[k] + '</h2><span class="mut">' + mine.filter(l => db.learn.done[l.id]).length + ' / ' + mine.length + ' selesai</span></div><div class="rows">'
        + mine.map(l => '<div class="row"><div><a href="#belajar-' + l.id + '"><b>' + esc(l.title) + '</b></a><p class="mut">' + LEVELS[l.level] + '</p></div><span class="mut">' + (db.learn.done[l.id] ? '✓ Selesai' : db.learn.pos[l.id] != null ? 'Sedang dipelajari' : '') + '</span></div>').join('') + '</div></section>';
    }).join('')
    + '<p class="mut small after">Pelajaran ini disusun dengan AI berdasarkan topik di bank soal, bukan materi resmi SNPMB.</p>';
}

let quizPick = null; // { id, j }: jawaban cek pemahaman selama halaman terbuka
function lesson(id, focus) {
  const l = lessonById.get(id);
  if (!l) { learn(); return; }
  if (db.learn.last !== id || db.learn.pos[id] == null) { db.learn.last = id; db.learn.pos[id] ??= 0; save(); }
  const step = db.learn.pos[id], isDone = !!db.learn.done[id], after = LESSONS[LESSONS.indexOf(l) + 1];
  const n = BANK.filter(v => v.sub === l.sub && l.concepts.includes(v.concept)).length;
  const example = (e, i) => '<div class="example"><h3>Contoh ' + (i + 1) + '</h3>' + blocks(e.q.split('\n')) + '<details><summary>Lihat langkah penyelesaian</summary><ol>' + e.steps.map(s => '<li>' + rich(s) + '</li>').join('') + '</ol><p><b>Jawaban:</b> ' + rich(e.a) + '</p></details></div>';
  const quiz = () => {
    const z = l.quiz, j = quizPick?.id === id ? quizPick.j : null;
    return '<h3 class="q"' + (z.en ? ' lang="en"' : '') + '>' + esc(z.q) + '</h3>' + z.opts.map((o, i) => '<button type="button" class="choice ' + (j == null ? '' : i === z.key ? 'right' : i === j ? 'wrong' : '') + '" ' + (j == null ? '' : 'disabled') + ' onclick="pickQuiz(' + js(id) + ',' + i + ')"><b>' + String.fromCharCode(65 + i) + '</b><span' + (z.en ? ' lang="en"' : '') + '>' + esc(o) + '</span>' + (j != null && i === z.key ? '<em>Jawaban benar</em>' : i === j ? '<em>Jawabanmu</em>' : '') + '</button>').join('')
      + (j == null ? '' : '<div class="verdict ' + (j === z.key ? 'ok' : 'no') + '" id="verdict" tabindex="-1"><b>' + (j === z.key ? 'Benar.' : 'Belum tepat.') + '</b><p>' + esc(z.why) + '</p></div>' + (j === z.key ? '' : button('Coba lagi', 'retryQuiz(' + js(id) + ')')))
      + '<p class="mut small after">Cek ini tidak memengaruhi akurasi atau target harian.</p>';
  };
  app.innerHTML = '<p><a href="#belajar">Semua pelajaran</a></p><span class="eyebrow">' + names[l.sub] + ' · ' + LEVELS[l.level] + '</span><h1>' + esc(l.title) + '</h1>'
    + '<div class="steps" role="group" aria-label="Bagian pelajaran">' + STEPS.map((s, i) => button((i + 1) + '. ' + s, 'lessonStep(' + js(id) + ',' + i + ')', i === step ? 'here' : '', i === step ? 'aria-current="step"' : '')).join('') + '</div>'
    + '<article class="box lesson" id="isi" tabindex="-1"><h2>' + STEPS[step] + '</h2>'
    + [() => blocks(l.body), () => l.examples.map(example).join(''), () => blocks(l.summary.map(s => '- ' + s)), quiz][step]()
    + '<div class="actions">' + (step ? button('Sebelumnya', 'lessonStep(' + js(id) + ',' + (step - 1) + ')') : '')
    + (step < 3 ? button('Berikutnya: ' + STEPS[step + 1], 'lessonStep(' + js(id) + ',' + (step + 1) + ')', 'primary') : button(isDone ? '✓ Selesai (batalkan)' : 'Tandai selesai', 'toggleLesson(' + js(id) + ')', isDone ? '' : 'primary', 'id="tandai" aria-pressed="' + isDone + '"')) + '</div></article>'
    + '<div class="box after-lesson"><h3>Latihan untuk pelajaran ini</h3><p class="mut">' + fmt(n) + ' butir di bank soal memakai konsep dari pelajaran ini, termasuk variasi angka.</p><div class="actions">' + button('Latih ' + Math.min(n, practiceCount()) + ' soal', "start('Pelajaran'," + js(id) + ')') + (after ? '<a class="btn" href="#belajar-' + after.id + '">Pelajaran berikutnya</a>' : '') + '</div></div>';
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
}
function lessonStep(id, step) { db.learn.pos[id] = step; db.learn.last = id; save(); lesson(id, 'isi'); window.scrollTo(0, 0); }
function pickQuiz(id, j) { quizPick = { id, j }; lesson(id, 'verdict'); }
function retryQuiz(id) { quizPick = null; lesson(id, 'isi'); }
function toggleLesson(id) {
  withAwards(() => {
    if (db.learn.done[id]) delete db.learn.done[id]; else db.learn.done[id] = Date.now();
    say(db.learn.done[id] ? 'Pelajaran selesai. ' + lessonsDone() + ' dari ' + LESSONS.length + '.' : 'Tanda selesai dibatalkan.');
  });
  save(); lesson(id, 'tandai');
}

/* ---------- Konsep ---------- */
const conceptById = new Map(CONCEPTS.map(c => [c.id, c]));
const conceptOf = new Map(CONCEPTS.slice().reverse().flatMap(c => c.bank.map(b => [c.sub + '|' + b, c]))); // konsep pertama yang memuat topik itu
const conceptLink = (sub, topic) => { const c = conceptOf.get(sub + '|' + topic); return c ? '<a href="#konsep-' + c.id + '">Buka konsep: ' + esc(c.name) + '</a>' : ''; };
const conceptPool = c => ids.filter(i => BANK[i].sub === c.sub && c.bank.includes(BANK[i].concept));
const knownIn = list => list.filter(c => db.learn.known[c.id]).length;
const conceptView = { text: '' };
function conceptCard(c, open) {
  const known = !!db.learn.known[c.id], en = c.sub === 'LBE', n = c.bank.length && conceptPool(c).length;
  const lessons = [...new Set(c.bank.map(b => lessonOf.get(c.sub + '|' + b)))].slice(0, 2);
  return '<details class="concept" id="k-' + c.id + '"' + (open ? ' open' : '') + '><summary>' + esc(c.name) + '<span class="mut small" id="kt-' + c.id + '">' + (known ? '✓ Dikuasai' : '') + '</span></summary><p>' + esc(c.idea) + '</p>'
    + (c.rule ? '<div class="formula">' + esc(c.rule) + '</div>' : '')
    + '<p><b>Contoh.</b> ' + esc(c.example) + '</p><p><b>Hati-hati.</b> ' + esc(c.care) + '</p>'
    + (lessons.length ? '<p class="small">' + lessons.map(l => '<a href="#belajar-' + l.id + '">Pelajari: ' + esc(l.title) + '</a>').join(' · ') + '</p>' : '')
    + '<div class="actions">' + (n ? button('Latih ' + Math.min(n, practiceCount()) + ' soal', "start('Konsep'," + js(c.id) + ')', '', 'aria-label="Latih soal ' + esc(c.name) + '"') : '<span class="mut small">Belum ada soal khusus untuk konsep ini di bank soal.</span>')
    + button(known ? '✓ Dikuasai (batalkan)' : 'Tandai dikuasai', 'toggleKnown(' + js(c.id) + ',this)', '', 'aria-pressed="' + known + '"') + '</div></details>';
}
/** where: kosong untuk semua subtes, kode subtes, atau id konsep yang langsung dibuka. */
function concepts(where = '') {
  const target = conceptById.get(where), sub = target ? target.sub : names[where] ? where : '';
  if (target || !sub) conceptView.text = '';
  const tab = (k, t) => '<a href="#konsep' + (k ? '-' + k : '') + '"' + (k === sub ? ' aria-current="page"' : '') + (k ? ' title="' + names[k] + '"' : '') + '>' + t + '</a>';
  app.innerHTML = '<h1>Konsep</h1><p class="mut">' + CONCEPTS.length + ' konsep dasar, rumus, dan pola soal dari tujuh subtes. ' + '<span id="kuasai">' + knownIn(CONCEPTS) + '</span> sudah kamu tandai dikuasai.</p>'
    + '<div class="tabs" role="navigation" aria-label="Subtes">' + tab('', 'Semua') + Object.keys(names).map(k => tab(k, k)).join('') + '</div>'
    + '<div class="filters"><label>Cari konsep' + (sub ? ' di ' + names[sub] : '') + '<input type="search" id="cari-konsep" class="field" value="' + esc(conceptView.text) + '" placeholder="Misalnya: silogisme, koma, peluang" oninput="conceptView.text=this.value;showConcepts(\'' + sub + '\')"></label></div><div id="daftar-konsep"></div>'
    + '<p class="mut small after">SNPMB menetapkan nama subtes, tetapi kami tidak menemukan daftar konsep rinci yang resmi. Daftar ini disusun dengan AI dan mencakup semua topik di bank soal serta materi dasar yang umum dipelajari untuk UTBK. <a href="#rumus">Buka lembar rumus dan cara cepat</a></p>';
  showConcepts(sub, target?.id);
  if (target) { const node = document.getElementById('k-' + target.id); node.scrollIntoView({ block: 'start' }); node.querySelector('summary').focus({ preventScroll: true }); }
}
function showConcepts(sub, open) {
  const words = conceptView.text.toLowerCase().split(/\s+/).filter(Boolean), box = document.getElementById('daftar-konsep');
  if (!sub && !words.length) {
    box.innerHTML = '<div class="cards">' + Object.keys(names).map(k => { const mine = CONCEPTS.filter(c => c.sub === k); return '<div class="card"><span class="tag">' + k + '</span><h3>' + names[k] + '</h3><p class="mut">' + [...new Set(mine.map(c => c.chapter))].join(', ') + '</p><p class="small">' + knownIn(mine) + ' dari ' + mine.length + ' konsep dikuasai</p><a class="btn" href="#konsep-' + k + '" aria-label="Buka konsep ' + names[k] + '">Buka konsep</a></div>'; }).join('') + '</div>';
    return;
  }
  const list = CONCEPTS.filter(c => (!sub || c.sub === sub) && words.every(w => [c.name, c.chapter, c.idea, c.rule, c.example, c.care, ...c.bank].join(' ').toLowerCase().includes(w)));
  box.innerHTML = '<p class="mut" role="status">' + (list.length ? list.length + ' konsep. Pilih nama konsep untuk membukanya.' : 'Tidak ada yang cocok. Coba kata yang lebih pendek.') + '</p>'
    + [...new Set(list.map(c => c.sub + '|' + c.chapter))].map(key => { const mine = list.filter(c => c.sub + '|' + c.chapter === key); return '<section class="section"><h2>' + mine[0].chapter + '</h2>' + (sub ? '' : '<p class="mut">' + names[mine[0].sub] + '</p>') + mine.map(c => conceptCard(c, c.id === open)).join('') + '</section>'; }).join('');
}
function toggleKnown(id, node) {
  if (db.learn.known[id]) delete db.learn.known[id]; else db.learn.known[id] = Date.now();
  save();
  const on = !!db.learn.known[id];
  node.textContent = on ? '✓ Dikuasai (batalkan)' : 'Tandai dikuasai'; node.setAttribute('aria-pressed', on);
  document.getElementById('kt-' + id).textContent = on ? '✓ Dikuasai' : '';
  document.getElementById('kuasai').textContent = knownIn(CONCEPTS);
}

/* ---------- Rumus ---------- */
const TOPICS = [...new Set(FORMULAS.map(f => f.topic))];
const topicOptions = (list, chosen, all) => (all ? '<option value="">' + all + '</option>' : '') + list.map(t => '<option' + (t === chosen ? ' selected' : '') + '>' + esc(t) + '</option>').join('');
const lookup = { text: '', topic: '' };
function findFormulas() {
  const words = lookup.text.toLowerCase().split(/\s+/).filter(Boolean);
  return FORMULAS.filter(f => (!lookup.topic || f.topic === lookup.topic) && words.every(w => (f.topic + ' ' + f.name + ' ' + f.text + ' ' + f.note).toLowerCase().includes(w)));
}
function formulas() {
  app.innerHTML = '<h1>Rumus dan cara cepat</h1>' + learnTabs('rumus') + '<div class="filters"><label>Cari<input type="search" id="cari" class="field" value="' + esc(lookup.text) + '" placeholder="Misalnya: diskon, peluang, koma" oninput="lookup.text=this.value;showFormulas()"></label><label>Topik<select onchange="lookup.topic=this.value;showFormulas()">' + topicOptions(TOPICS, lookup.topic, 'Semua topik') + '</select></label></div><div id="hasil-cari"></div>';
  showFormulas();
}
function showFormulas() {
  const list = findFormulas();
  document.getElementById('hasil-cari').innerHTML = '<p class="mut" role="status">' + (list.length ? list.length + ' catatan. Semuanya juga tersedia sebagai kartu hafalan.' : 'Tidak ada yang cocok. Coba kata yang lebih pendek.') + '</p>'
    + TOPICS.map(t => { const mine = list.filter(f => f.topic === t); return mine.length ? '<section class="section"><h2>' + t + '</h2><div class="sheet">' + mine.map(f => '<div class="card"><h3>' + esc(f.name) + '</h3><div class="formula">' + esc(f.text) + '</div><p class="mut">' + esc(f.note) + '</p></div>').join('') + '</div></section>' : ''; }).join('');
}

/* ---------- Kartu hafalan ---------- */
/**
 * Jadwal berikutnya. grade: 0 lupa, 1 sulit, 2 ingat, 3 mudah.
 * Jarak bertambah menurut faktor ease; kartu yang lupa kembali ke awal dan muncul lagi hari ini.
 */
function schedule(old, grade, now, time) {
  const s = { ivl: 0, ease: 2.5, reps: 0, n: 0, lapses: 0, first: now, ...old };
  const hard = s.reps ? Math.max(s.ivl + 1, Math.round(s.ivl * 1.2)) : 1, good = s.reps ? Math.max(hard + 1, Math.round(s.ivl * s.ease)) : 2, easy = s.reps ? Math.max(good + 1, Math.round(s.ivl * s.ease * 1.3)) : 4;
  const ivl = Math.min(365, [0, hard, good, easy][grade]);
  return { ...s, ivl, due: now + ivl, ease: Math.min(3, Math.max(1.3, Math.round((s.ease + [-.2, -.15, 0, .15][grade]) * 100) / 100)), reps: grade ? s.reps + 1 : 0, n: s.n + 1, lapses: s.lapses + (grade ? 0 : 1), at: time };
}
const deck = () => FORMULAS.map(f => ({ id: 'f-' + f.id, topic: f.topic, q: f.ask, a: f.text, note: f.note })).concat(db.cards.map(c => ({ id: 'u-' + c.id, topic: c.topic, q: c.q, a: c.a, own: c.id })));
const study = { topic: '', open: false, edit: null };
/** Urutan hari ini: ulasan jatuh tempo, kartu baru (dibatasi), lalu kartu yang tadi lupa. */
function cardQueue(topic = '') {
  const now = today(), all = deck(), cards = all.filter(c => !topic || c.topic === topic), at = c => db.srs[c.id].at;
  const quota = Math.max(0, NEW_PER_DAY - all.filter(c => db.srs[c.id]?.first === now).length);
  const due = cards.filter(c => db.srs[c.id] && db.srs[c.id].due <= now).sort((a, b) => at(a) - at(b)), again = c => db.srs[c.id].reps === 0 && Math.floor((at(c) + 7 * 3600000) / 86400000) === now;
  return { due: due.filter(c => !again(c)), fresh: cards.filter(c => !db.srs[c.id]).sort((a, b) => !!b.own - !!a.own).slice(0, quota), again: due.filter(again) };
}
function cardStats() {
  const seen = deck().map(c => db.srs[c.id]).filter(Boolean), n = seen.reduce((s, x) => s + x.n, 0), q = cardQueue();
  return { total: deck().length, seen: seen.length, mature: seen.filter(s => s.ivl >= MATURE).length, reviews: n, recalled: n - seen.reduce((s, x) => s + x.lapses, 0), waiting: q.due.length + q.again.length, fresh: q.fresh.length };
}
const inDays = n => n === 0 ? 'hari ini' : n === 1 ? 'besok' : n + ' hari lagi';

function cardsPage(focus) {
  const q = cardQueue(study.topic), queue = [...q.due, ...q.fresh, ...q.again], card = queue[0], st = cardStats(), topics = [...new Set(deck().map(c => c.topic))];
  if (study.topic && !topics.includes(study.topic)) { study.topic = ''; cardsPage(focus); return; }
  const grades = card && ['Lupa', 'Sulit', 'Ingat', 'Mudah'].map((t, g) => button('<b>' + t + '</b><small>' + inDays(schedule(db.srs[card.id], g, today(), 0).ivl) + '</small>', 'gradeCard(' + js(card.id) + ',' + g + ')', g === 2 ? 'primary' : '')).join('');
  const upcoming = deck().map(c => db.srs[c.id]).filter(s => s && s.due > today()).sort((a, b) => a.due - b.due)[0];
  const editing = db.cards.find(c => c.id === study.edit);
  app.innerHTML = '<h1>Kartu hafalan</h1>' + learnTabs('kartu') + '<div class="filters"><label>Topik<select onchange="study.topic=this.value;study.open=false;cardsPage()">' + topicOptions(topics, study.topic, 'Semua topik') + '</select></label></div>'
    + (card ? '<div class="box flash" id="kartu" tabindex="-1"><div class="split"><span class="tag">' + esc(card.topic) + '</span><span class="mut small">' + q.due.length + ' ulasan · ' + q.fresh.length + ' baru · ' + q.again.length + ' diulang</span></div><p class="front">' + esc(card.q) + '</p>'
      + (study.open ? '<div class="back"><div class="formula">' + esc(card.a) + '</div>' + (card.note ? '<p class="mut">' + esc(card.note) + '</p>' : '') + '</div><p class="mut small">Seberapa mudah kamu mengingatnya?</p><div class="grades">' + grades + '</div>' : '<div class="actions">' + button('Tampilkan jawaban', 'study.open=true;cardsPage(\'kartu\')', 'primary') + '</div>') + '</div>'
      : '<div class="box flash" id="kartu" tabindex="-1"><h2>Selesai untuk hari ini</h2><p>' + (upcoming ? 'Ulasan berikutnya ' + inDays(upcoming.due - today()) + '.' : 'Belum ada ulasan yang dijadwalkan.') + ' Kartu baru dibatasi ' + NEW_PER_DAY + ' per hari agar ulasan tidak menumpuk.</p></div>')
    + '<section class="section"><h2>Kemajuan</h2><div class="rows">' + [['Kartu yang sudah dipelajari', st.seen + ' / ' + st.total], ['Ingatan kuat, jarak ulang ' + MATURE + ' hari atau lebih', st.mature], ['Ulasan yang diingat', st.reviews ? st.recalled + ' dari ' + st.reviews + ' (' + percent(st.recalled / st.reviews) + ')' : 'Belum ada']].map(([a, b]) => '<div class="row"><span>' + a + '</span><b>' + b + '</b></div>').join('') + '</div></section>'
    + '<section class="section"><h2>' + (editing ? 'Ubah kartu' : 'Buat kartu') + '</h2><form class="box card-form" onsubmit="event.preventDefault();saveCard(this)"><label>Topik<select name="topic">' + topicOptions([...TOPICS, OWN_TOPIC], editing?.topic || OWN_TOPIC) + '</select></label><label>Pertanyaan<textarea name="q" rows="2" maxlength="500" required>' + esc(editing?.q || '') + '</textarea></label><label>Jawaban<textarea name="a" rows="3" maxlength="1000" required>' + esc(editing?.a || '') + '</textarea></label><div class="actions"><button type="submit" class="primary">' + (editing ? 'Simpan perubahan' : 'Tambah kartu') + '</button>' + (editing ? button('Batal', 'study.edit=null;cardsPage()') : '') + '</div></form></section>'
    + (db.cards.length ? '<section class="section"><h2>Kartu buatanmu</h2>' + db.cards.map(c => '<details><summary>' + esc(c.q) + '</summary><p class="mut small">' + esc(c.topic) + (db.srs['u-' + c.id] ? ' · ulasan ' + inDays(Math.max(0, db.srs['u-' + c.id].due - today())) : ' · belum dipelajari') + '</p><p class="lines">' + esc(c.a) + '</p><div class="actions">' + button('Ubah', 'editCard(' + js(c.id) + ')') + button('Hapus', 'deleteCard(' + js(c.id) + ')') + '</div></details>').join('') + '</section>' : '');
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
}
function gradeCard(id, grade) {
  withAwards(() => { db.srs[id] = schedule(db.srs[id], grade, today(), Date.now()); });
  study.open = false; save(); cardsPage('kartu');
}
function saveCard(form) {
  const q = form.elements.q.value.trim(), a = form.elements.a.value.trim(), topic = form.elements.topic.value;
  if (!q || !a) { say('Isi pertanyaan dan jawaban kartu.'); return; }
  const old = db.cards.find(c => c.id === study.edit);
  if (old) Object.assign(old, { q, a, topic }); else db.cards.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), topic, q, a });
  study.edit = null; study.open = false; save(); cardsPage();
  say(old ? 'Kartu diperbarui.' : 'Kartu ditambahkan dan akan muncul sebagai kartu baru.');
}
function editCard(id) { study.edit = id; cardsPage(); document.querySelector('.card-form textarea').focus(); }
function deleteCard(id) {
  if (!confirm('Hapus kartu ini beserta jadwal ulasannya?')) return;
  db.cards = db.cards.filter(c => c.id !== id); delete db.srs['u-' + id];
  if (study.edit === id) study.edit = null;
  study.open = false; save(); cardsPage(); say('Kartu dihapus.');
}
