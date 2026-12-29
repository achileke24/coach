// Eenvoudige tekeningen: per oefening een begin- en eindhouding.
// Een houding legt schouder (s), heup (h), voet (f) en hand (w) vast; knie en elleboog volgen uit de vaste lengte van armen en benen.
const T = 21, A = 14; // lengte van dij/onderbeen en boven-/onderarm
const mid = (a, b, len, side) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = Math.sqrt(Math.max(0, len * len - d * d / 4));
  return [(a[0] + b[0]) / 2 - side * h * dy / d, (a[1] + b[1]) / 2 + side * h * dx / d];
};
const pt = (p) => p.map((x) => Math.round(x * 10) / 10).join(',');
const line = (ps, c = 'b') => `<polyline class="${c}" points="${ps.map(pt).join(' ')}"/>`;
const dot = (p, r, c) => `<circle class="${c}" cx="${p[0]}" cy="${p[1]}" r="${r}"/>`;
const db = (p) => dot(p, 4.5, 'w'), bar = (p) => dot(p, 3, 'w'), box = (x, y, w, h) => `<rect class="q" x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>`;
const floor = line([[4, 95], [96, 95]], 'q');
// kb/eb: naar welke kant knie en elleboog buigen
function body({ s, h, f, w, kb = -1, eb = 1, head, f2, kb2, w2, eb2, toe = [6, 0] }) {
  const l = Math.hypot(s[0] - h[0], s[1] - h[1]), hd = head || [s[0] + (s[0] - h[0]) / l * 11, s[1] + (s[1] - h[1]) / l * 11];
  const leg = (q, k) => line([h, mid(h, q, T, k), q, [q[0] + toe[0], q[1] + toe[1]]]);
  return dot(hd, 6, 'b') + line([s, h]) + leg(f, kb) + (f2 ? leg(f2, kb2 ?? kb) : '') + (w ? line([s, mid(s, w, A, eb), w]) : '') + (w2 ? line([s, mid(s, w2, A, eb2 ?? eb), w2]) : '');
}
const seat = box(30, 68, 26, 4) + line([[43, 72], [43, 95]], 'q');
const D = {
  legpress: [0, 1].map((i) => { const f = i ? [78, 38] : [63, 50]; return line([[14, 48], [36, 80], [52, 80]], 'q') + line([[f[0] - 4, f[1] - 13], [f[0] + 9, f[1] + 11]], 'p') + body({ s: [23, 52], h: [40, 75], f, w: [45, 72], eb: -1, kb: 1, toe: [-3, -5] }); }),
  squat: [0, 1].map((i) => { const s = i ? [54, 43] : [50, 22], h = i ? [37, 70] : [49, 52], w = [s[0] + 11, s[1] + 4]; return floor + body({ s, h, f: [50, 94], w, eb: 1 }) + db([w[0] + 3, w[1] + 2]); }),
  smith: [0, 1].map((i) => { const s = i ? [45, 43] : [45, 22], h = i ? [36, 71] : [48, 52]; return floor + line([[42, 6], [42, 95]], 'q') + body({ s, h, f: [54, 94], w: [42, s[1] - 1], eb: 1 }) + bar([42, s[1] - 1]); }),
  boxsquat: [0, 1].map((i) => { const s = i ? [54, 43] : [50, 22], h = i ? [36, 70] : [49, 52], w = [s[0] + 11, s[1] + 4]; return floor + box(18, 75, 24, 20) + body({ s, h, f: [52, 94], w, eb: 1 }) + db([w[0] + 3, w[1] + 2]); }),
  split: [0, 1].map((i) => { const y = i ? 18 : 0, s = [50, 25 + y], h = [50, 55 + y]; return floor + body({ s, h, f: [68, 94], f2: [30, 92], kb2: -1, w: [51, 52 + y] }) + db([51, 54 + y]); }),
  stepup: [0, 1].map((i) => { const s = i ? [60, 19] : [44, 25], h = i ? [60, 46] : [42, 52]; return floor + box(50, 84, 34, 11) + body({ s, h, f: i ? [60, 83] : [62, 83], f2: i ? [48, 81] : [36, 94], w: [s[0], s[1] + 27] }) + db([s[0], s[1] + 29]); }),
  chestpress: [0, 1].map((i) => { const w = i ? [69, 45] : [50, 46]; return floor + seat + line([[32, 32], [32, 68]], 'q') + body({ s: [38, 40], h: [38, 66], f: [60, 94], w, eb: 1 }) + line([[w[0], 36], [w[0], 55]], 'p'); }),
  bench: [0, 1].map((i) => { const w = i ? [34, 34] : [38, 47]; return floor + box(18, 67, 46, 5) + line([[26, 72], [26, 95]], 'q') + line([[56, 72], [56, 95]], 'q') + body({ s: [34, 62], h: [62, 64], f: [80, 94], w, eb: 1, head: [23, 61] }) + db(w); }),
  incline: [0, 1].map((i) => { const w = i ? [40, 23] : [46, 45]; return floor + line([[24, 40], [46, 74], [60, 74]], 'q') + line([[48, 74], [48, 95]], 'q') + body({ s: [36, 50], h: [50, 72], f: [72, 94], w, eb: 1, head: [30, 40] }) + db(w); }),
  pushup: [0, 1].map((i) => { const s = i ? [30, 84] : [30, 66], h = i ? [54.5, 87] : [56.7, 76.1]; return floor + body({ s, h, f: [96, 91], w: [30, 94], eb: -1, toe: [0, 3], head: [s[0] - 10, s[1] - 3] }); }),
  row: [0, 1].map((i) => { const w = i ? [46, 56] : [63, 52]; return floor + box(22, 72, 30, 4) + line([[36, 76], [36, 95]], 'q') + line([w, [94, 56]], 'q') + body({ s: [38, 40], h: [36, 70], f: [72, 80], w, eb: 1, toe: [2, -6] }) + bar(w); }),
  dbrow: [0, 1].map((i) => { const w = i ? [46, 60] : [58, 72]; return floor + box(62, 66, 32, 5) + line([[78, 71], [78, 95]], 'q') + body({ s: [58, 45], h: [30, 54], f: [32, 94], w, eb: 1, w2: [72, 65], eb2: 1 }) + db(w); }),
  legcurl: [0, 1].map((i) => { const f = i ? [50, 82] : [76, 62]; return seat + line([[30, 32], [30, 68]], 'q') + body({ s: [36, 38], h: [36, 65], f, w: [48, 62], eb: 1, kb: -1, toe: i ? [-3, 5] : [2, -6] }) + bar(i ? [46, 84] : [74, 67]); }),
  lyingcurl: [0, 1].map((i) => { const f = i ? [70, 44] : [94, 62]; return floor + box(16, 66, 58, 5) + line([[28, 71], [28, 95]], 'q') + line([[64, 71], [64, 95]], 'q') + body({ s: [26, 62], h: [53, 62], f, w: [22, 80], eb: 1, kb: 1, toe: i ? [-3, -5] : [3, 5], head: [15, 60] }) + bar(i ? [66, 42] : [92, 57]); }),
  bridge: [0, 1].map((i) => { const h = i ? [47, 77] : [50, 90]; return floor + body({ s: [25, 90], h, f: [72, 94], w: [53, 92], eb: 1, head: [14, 89] }); }),
  lateral: [0, 1].map((i) => { const w = (k) => (i ? [50 + k * 33, 31] : [50 + k * 11, 56]); return floor + dot([50, 15], 6, 'b') + line([[50, 27], [50, 54]]) + line([[43, 94], [47, 74], [50, 54], [53, 74], [57, 94]]) + [-1, 1].map((k) => line([[50 + k * 6, 29], [50 + k * (i ? 20 : 11), i ? 31 : 43], w(k)]) + db(w(k))).join('') + line([[44, 29], [56, 29]]); }),
  ohp: [0, 1].map((i) => { const w = i ? [43, 13] : [48, 34]; return floor + seat + line([[32, 32], [32, 68]], 'q') + body({ s: [38, 40], h: [38, 66], f: [60, 94], w, eb: 1, head: [38, 28] }) + line([[w[0] - 5, w[1]], [w[0] + 7, w[1]]], 'p'); }),
  plank: [0, 1].map(() => floor + body({ s: [30, 78], h: [56.8, 83.1], f: [98, 91], toe: [0, 3], head: [19, 76] }) + line([[30, 78], [30, 93], [17, 93]])),
  kneeplank: [0, 1].map(() => floor + dot([21, 73], 6, 'b') + line([[31, 77], [60, 84], [79, 93], [96, 88]]) + line([[31, 77], [31, 93], [18, 93]])),
  deadbug: [0, 1].map((i) => floor + body({ s: [32, 89], h: [60, 90], head: [21, 88], f: i ? [93, 78] : [80, 68], kb: i ? -1 : 1, f2: [81, 69], kb2: 1, toe: [2, -5], w: i ? [6, 78] : [32, 61], w2: [34, 61] })),
  pulldown: [0, 1].map((i) => { const w = i ? [50, 41] : [49, 14]; return floor + seat + line([w, [50, 3]], 'q') + body({ s: [40, 40], h: [42, 66], f: [62, 94], w, eb: i ? 1 : 1, head: [39, 28] }) + line([[w[0] - 8, w[1]], [w[0] + 8, w[1]]], 'p'); }),
  straightarm: [0, 1].map((i) => { const w = i ? [55, 54] : [76, 19]; return floor + line([[88, 8], [88, 95]], 'q') + line([w, [88, 10]], 'q') + body({ s: [50, 26], h: [43, 53], f: [46, 94], w, eb: 1 }) + bar(w); }),
  rdl: [0, 1].map((i) => { const s = i ? [62, 40] : [48, 24], h = i ? [36, 54] : [47, 52.3], w = i ? [60, 67] : [52, 51]; return floor + body({ s, h, f: [47, 94], w }) + db(w); }),
  backext: [0, 1].map((i) => { const s = i ? [64, 27] : [72, 72], h = [46, 50]; return line([[40, 95], [40, 58], [52, 58]], 'q') + line([[8, 95], [60, 95]], 'q') + body({ s, h, f: [17, 80], toe: [4, 5], w: i ? [57, 37] : [63, 66], eb: i ? 1 : 1 }); }),
  curl: [0, 1].map((i) => { const w = i ? [60, 34] : [54, 50]; return floor + body({ s: [48, 24], h: [48, 52.3], f: [48, 94], w, eb: 1 }) + db(w); }),
  pushdown: [0, 1].map((i) => { const w = i ? [56, 50] : [60, 34]; return floor + line([[82, 8], [82, 95]], 'q') + line([w, [82, 10]], 'q') + body({ s: [48, 24], h: [47, 52.3], f: [47, 94], w, eb: 1 }) + bar(w); }),
  ohtri: [0, 1].map((i) => { const w = i ? [43, 13] : [30, 31]; return floor + seat + body({ s: [42, 40], h: [42, 66], f: [62, 94], w, eb: 1, head: [47, 29] }) + db(w); }),
};
D.goblet = D.squat;
export const drawing = (e) => {
  const d = D[e.draw || e.id]; if (!d) return '';
  const still = e.unit === 's';
  return `<div class="fig">${(still ? d.slice(0, 1) : d).map((x, i) => `<figure><svg viewBox="0 0 100 100" role="img" aria-label="${e.name}: ${still ? 'houding' : i ? 'einde' : 'begin'}">${x}</svg><figcaption>${still ? 'Houd deze positie vast' : i ? 'Einde' : 'Begin'}</figcaption></figure>`).join('')}</div>`;
};
export const drawn = Object.keys(D);
