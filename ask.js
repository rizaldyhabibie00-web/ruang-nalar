'use strict';
/*
 * Tanya AI: menyalin satu soal lengkap, lalu membuka ChatGPT atau Claude di tab baru untuk ditempel.
 * Gratis dan tanpa server. Situs ini sendiri tidak mengirim apa pun ke layanan AI.
 */
const ASK_SITES = { chatgpt: ['ChatGPT', 'https://chatgpt.com/'], claude: ['Claude', 'https://claude.ai/new'] };
const askDraft = {};

/** Teks yang disalin. Sebelum jawaban diperiksa, kunci dan pembahasan tidak disertakan. */
function askText(id, live) {
  const v = BANK[id], s = live ? db.session : null, open = !!s && !s.checked?.[id], letter = n => String.fromCharCode(65 + n) + '. ';
  const a = s ? s.ans[id] : attempts().get(id)?.at(-1)?.a, own = (askDraft[id] || '').trim();
  return [
    'Kamu tutor UTBK-SNBT. Bantu saya memahami soal latihan di bawah ini dalam bahasa Indonesia yang mudah dipahami.',
    'Subtes: ' + names[v.sub] + ' | Topik: ' + v.concept,
    v.passage && 'Bacaan:\n' + v.passage,
    v.fig && 'Data gambar (di situs tampil sebagai grafik, tabel, atau bangun):\n' + JSON.stringify(v.fig),
    'Pertanyaan: ' + v.q,
    v.tf ? 'Pernyataan (Benar atau Salah):\n' + v.tf.map((x, i) => (i + 1) + '. ' + x).join('\n') : v.numeric ? 'Jawabannya berupa angka.' : 'Pilihan:\n' + v.opts.map((x, i) => letter(i) + x).join('\n'),
    a != null && a !== '' && 'Jawaban saya: ' + (Number.isInteger(a) && !v.numeric && !v.tf ? letter(a) : '') + answerText(v, a),
    !open && 'Kunci menurut situs latihan: ' + (v.tf || v.numeric ? '' : letter(v.key)) + keyText(v) + '\nPembahasan menurut situs latihan: ' + v.why,
    (own ? 'Pertanyaan saya: ' + own : open ? 'Beri saya petunjuk langkah demi langkah.' : 'Jelaskan langkah demi langkah, termasuk mengapa jawaban saya tepat atau keliru.')
      + (open ? '\nSaya belum memeriksa jawaban, jadi jangan sebutkan jawabannya kecuali saya memintanya.' : '\nKerjakan sendiri dulu. Bila hasilmu berbeda dari kunci, katakan terus terang.'),
  ].filter(Boolean).join('\n\n');
}
/** live: soal yang sedang dikerjakan. Selain itu soal dianggap sudah diperiksa. */
const askBox = (id, live) => '<details class="data ask"><summary>Tanya AI tentang soal ini</summary>'
  + '<label class="note">Pertanyaanmu (boleh dikosongkan)<textarea rows="2" maxlength="1000" placeholder="Misalnya: kenapa bukan B?" oninput="askDraft[' + id + ']=this.value">' + esc(askDraft[id] || '') + '</textarea></label>'
  + '<div class="actions">' + Object.entries(ASK_SITES).map(([k, [name]]) => button('Salin dan buka ' + name, 'askAi(' + id + ',' + !!live + ',this,' + js(k) + ')')).join('') + button('Salin saja', 'askAi(' + id + ',' + !!live + ',this)') + '</div>'
  + '<p class="mut small">Soal disalin otomatis. Di tab yang terbuka, tempel lalu kirim. Gratis dengan akunmu sendiri, sesuai batas pemakaian dan batas usia layanannya. Jawaban AI bisa keliru.' + (live && !db.session?.checked?.[id] ? ' Bertanya sebelum memeriksa jawaban dicatat sebagai latihan dengan bantuan.' : '') + '</p><div class="manual"></div></details>';

/** Penyalinan langsung (sinkron) supaya tab baru tidak diblokir browser. */
function copyNow(text) {
  const area = document.createElement('textarea'), focus = document.activeElement;
  area.value = text; area.readOnly = true; area.style.cssText = 'position:fixed;top:0;opacity:0';
  document.body.append(area); area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* dicoba cara lain oleh pemanggil */ }
  area.remove(); focus?.focus?.({ preventScroll: true });
  return ok;
}
async function askAi(id, live, node, site) {
  const s = db.session;
  if (live && (!s || s.mode === 'Simulasi' || current() !== id)) return;
  const text = askText(id, live), [name, url] = ASK_SITES[site] || [], box = node.closest('.ask');
  let ok = copyNow(text);
  if (ok && url) window.open(url, '_blank', 'noopener');
  if (!ok) { try { await navigator.clipboard.writeText(text); ok = true; } catch { /* teks ditampilkan di bawah */ } }
  // Tab baru bisa diblokir browser tanpa pemberitahuan, jadi tautannya selalu tersedia.
  box.querySelector('.manual').innerHTML = url ? '<p class="small">Tab tidak terbuka? <a href="' + url + '" target="_blank" rel="noopener">Buka ' + name + '</a></p>' : '';
  if (live && !s.checked?.[id]) { (s.ai ??= {})[id] = true; save(); }
  if (ok) { say(url ? 'Soal disalin. Tempel di ' + name + ', lalu kirim.' : 'Soal disalin.'); return; }
  box.querySelector('.manual').insertAdjacentHTML('beforeend', '<label class="note">Browser menolak menyalin otomatis. Salin teks ini sendiri:<textarea rows="6" readonly onfocus="this.select()">' + esc(text) + '</textarea></label>');
  say('Belum tersalin. Salin teksnya secara manual.');
}
