'use strict';
/*
 * Gambar soal: grafik batang, grafik garis, diagram lingkaran, tabel, bangun, dan bidang koordinat.
 * Datanya berada di BANK[i].fig, lalu digambar sebagai SVG atau tabel HTML. Tidak ada berkas gambar.
 *   { t: 'bar' | 'line', title, unit, x: [label], s: [{ n: nama deret, v: [angka] }] }
 *   { t: 'pie', title, parts: [[nama, persen]] }        { t: 'table', title, head: [], rows: [[]] }
 *   { t: 'draw', title, alt, w, h, el: [] }              ukuran dalam piksel, sumbu y ke bawah
 *   { t: 'plane', title, alt, x: [min, maks], y: [min, maks], step: [x, y], u: [piksel per satuan x, y], xl, yl, el: [] }
 * Unsur el: ['p', [x, y, …], gaya] bidang, ['s', [x, y, …], gaya] garis, ['c', x, y, r, gaya] lingkaran, ['t', x, y, teks, posisi] tulisan.
 */
const FIG_COLORS = ['#0a7f5a', '#d08a1d', '#4a74c9', '#c2553f', '#8a63b8']; // urutan tetap, lolos uji buta warna
const figEsc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const figNum = n => n.toLocaleString('id-ID');
const svgText = (x, y, text, anchor = 'middle', cl = '') => '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '"' + (cl ? ' class="' + cl + '"' : '') + '>' + figEsc(text) + '</text>';
const svgBox = (w, h, label, body) => '<svg viewBox="0 0 ' + w + ' ' + h + '" style="max-width:' + Math.round(w * 1.35) + 'px" role="img" aria-label="' + figEsc(label) + '">' + body + '</svg>';
const legend = list => '<ul class="keys">' + list.map((n, i) => '<li><i style="background:' + FIG_COLORS[i] + '"></i>' + figEsc(n) + '</li>').join('') + '</ul>';
const figTable = (head, rows) => '<div class="scroll"><table><thead><tr>' + head.map(h => '<th scope="col">' + figEsc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map((c, j) => j ? '<td>' + figEsc(typeof c === 'number' ? figNum(c) : c) + '</td>' : '<th scope="row">' + figEsc(c) + '</th>').join('') + '</tr>').join('') + '</tbody></table></div>';

/** Batas atas sumbu yang bulat, dengan empat atau lima garis bantu. */
function axisSteps(max) {
  const raw = max / 4, unit = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * unit).find(k => k >= raw);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}
function chart(f) {
  const W = 360, H = 230, left = 38, top = 22, bottom = 200, ticks = axisSteps(Math.max(...f.s.flatMap(s => s.v))), end = ticks.at(-1);
  const y = v => bottom - v / end * (bottom - top), slot = (W - left - 6) / f.x.length, cx = i => left + slot * (i + .5);
  let out = ticks.map(t => '<line class="' + (t ? 'grid-line' : 'base') + '" x1="' + left + '" x2="' + (W - 6) + '" y1="' + y(t) + '" y2="' + y(t) + '"/>' + svgText(left - 6, y(t) + 4, figNum(t), 'end', 'soft')).join('') + f.x.map((x, i) => svgText(cx(i), bottom + 18, x, 'middle', 'soft')).join('');
  if (f.t === 'bar') {
    const bw = Math.min(30, (slot - 10) / f.s.length - 2);
    f.s.forEach((s, k) => s.v.forEach((v, i) => {
      const x = cx(i) + (k - f.s.length / 2) * (bw + 2) + 1, h = bottom - y(v), r = Math.min(4, h);
      out += '<path fill="' + FIG_COLORS[k] + '" d="M' + x + ' ' + bottom + 'v' + -(h - r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'v' + (h - r) + 'z"/>' + svgText(x + bw / 2, y(v) - 5, figNum(v));
    }));
  } else {
    f.s.forEach((s, k) => { out += '<polyline class="stroke" stroke="' + FIG_COLORS[k] + '" points="' + s.v.map((v, i) => cx(i) + ',' + y(v)).join(' ') + '"/>'; });
    f.s.forEach((s, k) => s.v.forEach((v, i) => {
      const other = f.s.length > 1 ? f.s[1 - k].v[i] : -1, below = v < other || (v === other && k);
      out += '<circle class="ring" cx="' + cx(i) + '" cy="' + y(v) + '" r="4.5" fill="' + FIG_COLORS[k] + '"/>' + (below && y(v) > bottom - 20 ? svgText(cx(i) - 9, y(v) + 4, figNum(v), 'end', 'halo') : svgText(cx(i), y(v) + (below ? 18 : -10), figNum(v), 'middle', 'halo'));
    }));
  }
  return (f.unit ? '<p class="unit">' + figEsc(f.unit) + '</p>' : '') + svgBox(W, H, f.title + '. Angkanya tersedia dalam tabel di bawah grafik.', out) + (f.s.length > 1 ? legend(f.s.map(s => s.n)) : '')
    + '<details class="data"><summary>' + (f.en ? 'Show as table' : 'Lihat sebagai tabel') + '</summary>' + figTable([f.xl || '', ...f.s.map(s => s.n)], f.x.map((x, i) => [x, ...f.s.map(s => s.v[i])])) + '</details>';
}
function pie(f) {
  const R = 84, C = 100;
  let at = 0;
  const point = (share, r) => { const a = share / 100 * 2 * Math.PI - Math.PI / 2; return [(C + r * Math.cos(a)).toFixed(2), (C + r * Math.sin(a)).toFixed(2)]; };
  const body = f.parts.map(([, v], i) => { const a = point(at, R), b = point(at + v, R); at += v; return '<path class="slice" fill="' + FIG_COLORS[i] + '" d="M' + C + ' ' + C + 'L' + a + 'A' + R + ' ' + R + ' 0 ' + (v > 50 ? 1 : 0) + ' 1 ' + b + 'Z"/>'; }).join('');
  return '<div class="pie">' + svgBox(200, 200, f.title + ': ' + f.parts.map(([n, v]) => n + ' ' + v + '%').join(', '), body) + '<ul class="keys">' + f.parts.map(([n, v], i) => '<li><i style="background:' + FIG_COLORS[i] + '"></i>' + figEsc(n) + ' <b>' + v + '%</b></li>').join('') + '</ul></div>';
}
/** Gaya unsur: f isi tipis, d putus-putus, k garis tebal, g isi pekat, 0–4 isi warna deret, e tanpa isi. */
function shapes(el, X = x => x, Y = y => y) {
  const pts = a => a.reduce((out, v, i) => out + (i % 2 ? ',' + Y(v) : (i ? ' ' : '') + X(v)), '');
  return el.map(([kind, a, b, c, d]) => kind === 'p' ? '<polygon class="s-' + (b || 'e') + '" points="' + pts(a) + '"/>'
    : kind === 's' ? '<polyline class="line s-' + (b || 'e') + '" points="' + pts(a) + '"/>'
    : kind === 'c' ? '<circle class="s-' + (d ?? 'e') + '" cx="' + X(a) + '" cy="' + Y(b) + '" r="' + c + '"/>'
    : svgText(X(a), Y(b), c, d || 'middle', 'halo')).join('');
}
function plane(f) {
  const [x0, x1] = f.x, [y0, y1] = f.y, [u, v] = f.u, [sx, sy] = f.step || [1, 1], L = 40, T = 24, W = L + (x1 - x0) * u + 34, H = T + (y1 - y0) * v + 34;
  const X = x => L + (x - x0) * u, Y = y => T + (y1 - y) * v;
  let out = '';
  for (let x = x0; x <= x1; x += sx) out += '<line class="grid-line" x1="' + X(x) + '" x2="' + X(x) + '" y1="' + Y(y0) + '" y2="' + Y(y1) + '"/>' + svgText(X(x), Y(y0) + 17, figNum(x), 'middle', 'soft');
  for (let y = y0; y <= y1; y += sy) out += '<line class="grid-line" x1="' + X(x0) + '" x2="' + X(x1) + '" y1="' + Y(y) + '" y2="' + Y(y) + '"/>' + (y === y0 ? '' : svgText(X(x0) - 7, Y(y) + 4, figNum(y), 'end', 'soft'));
  out += '<polyline class="axis-line" points="' + X(x0) + ',' + (T - 8) + ' ' + X(x0) + ',' + Y(y0) + ' ' + (X(x1) + 10) + ',' + Y(y0) + '"/>' + svgText(X(x0), T - 12, f.yl || 'y') + svgText(X(x1) + 14, Y(y0) + 4, f.xl || 'x', 'start');
  return svgBox(W, H, f.alt, out + shapes(f.el, X, Y));
}
function figure(f) {
  if (!f) return '';
  const body = f.t === 'table' ? figTable(f.head, f.rows) : f.t === 'pie' ? pie(f) : f.t === 'draw' ? svgBox(f.w, f.h, f.alt, shapes(f.el)) : f.t === 'plane' ? plane(f) : chart(f);
  return '<figure class="fig"' + (f.en ? ' lang="en"' : '') + '><figcaption>' + figEsc(f.title) + '</figcaption>' + body + '</figure>';
}