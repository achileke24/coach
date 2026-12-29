import { ALTS, FOODS, LIQUID, MEALS, SLOTS, WORKOUTS } from './data.js';

// ---------- datums (altijd lokale kalenderdagen, 'JJJJ-MM-DD') ----------
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayNum = (s) => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
export const addDays = (s, n) => new Date((dayNum(s) + n) * 864e5).toISOString().slice(0, 10);
export const weekday = (s) => (dayNum(s) + 3) % 7; // 0 = maandag
export const monday = (s) => addDays(s, -weekday(s));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const byDate = (a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0);

export const newState = () => ({
  v: 1, profile: null, weights: [], waists: [], sessions: {}, runs: [], sleep: {}, meals: {},
  overrides: {}, kcalAdj: 0, lastAdj: null, shop: {}, dislikes: [], exSwap: {}, exToday: {},
  checkins: {}, mods: {}, missedAsked: '', lastBackup: null, reminders: null, sync: { key: '', url: '', at: null, status: null },
});

// ---------- gewicht ----------
export const currentWeight = (s) => {
  const w = [...s.weights].sort(byDate).slice(-1)[0];
  if (!w) return s.profile.weight;
  return mean(s.weights.filter((x) => dayNum(x.d) > dayNum(w.d) - 7).map((x) => x.kg));
};
// Helling in kg per week via lineaire regressie over de laatste 21 dagen.
export function trend(list, today, val, days = 21, minN = 5, minSpan = 13) {
  const p = list.filter((x) => dayNum(x.d) > dayNum(today) - days && x.d <= today).sort(byDate);
  if (p.length < minN || dayNum(p.at(-1).d) - dayNum(p[0].d) < minSpan) return null;
  const xs = p.map((x) => dayNum(x.d)), ys = p.map((x) => x[val]), mx = mean(xs), my = mean(ys);
  return 7 * xs.reduce((t, x, i) => t + (x - mx) * (ys[i] - my), 0) / xs.reduce((t, x) => t + (x - mx) ** 2, 0);
}
export function goalRate(s, today) {
  const p = s.profile, left = p.goalWeight - currentWeight(s);
  if (left <= 0) return 0;
  return clamp(left / Math.max(1, (dayNum(p.goalDate) - dayNum(today)) / 7), 0.1, 0.35);
}
export const modFor = (s, d) => s.mods[monday(d)] || {};
export function targets(s, today, d = today) {
  const p = s.profile, w = currentWeight(s);
  const bmr = 10 * w + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161);
  const maintenance = bmr * 1.55;
  const rate = goalRate(s, today);
  const kcal = Math.round((maintenance + rate * 1100 + s.kcalAdj + (modFor(s, d).kcal || 0)) / 50) * 50; // ±7700 kcal per kg
  return { kcal, protein: Math.round(w * 2), maintenance: Math.round(maintenance), rate, weight: w };
}
// Voorstel om bij te sturen, hoogstens om de 14 dagen.
export function adjustment(s, today) {
  if (s.lastAdj && dayNum(today) - dayNum(s.lastAdj) < 14) return null;
  const t = trend(s.weights, today, 'kg'), goal = goalRate(s, today);
  if (t === null) return null;
  const waist = trend(s.waists, today, 'cm', 42, 3, 21);
  if (waist !== null && waist * 4 > 1.5 && t > 0) return { delta: -150, t, goal, why: 'Je buikomtrek groeit sneller dan gewenst, dus je bouwt waarschijnlijk te veel vet op.' };
  if (t < goal - 0.1) return { delta: 150, t, goal, why: 'Je komt trager aan dan nodig voor je doel.' };
  if (t > goal + 0.15) return { delta: -150, t, goal, why: 'Je komt sneller aan dan nodig. Dat levert vooral extra vet op.' };
  return null;
}

// ---------- herstel ----------
export function readiness(s, d) {
  const x = s.sleep[d];
  if (!x || !x.h) return { level: 'unknown', reasons: [] };
  const prev = Object.entries(s.sleep).filter(([k]) => dayNum(k) < dayNum(d) && dayNum(k) >= dayNum(d) - 14).map(([, v]) => v);
  const reasons = []; let pts = 0;
  if (x.h < 6) { pts += 2; reasons.push(`maar ${hm(x.h)} geslapen`); } else if (x.h < 7) { pts += 1; reasons.push(`${hm(x.h)} geslapen, mik op 8 u`); }
  if (x.score && x.score < 50) { pts += 1; reasons.push(`lage slaapscore (${x.score})`); }
  const hrv = prev.map((v) => v.hrv).filter(Boolean), rhr = prev.map((v) => v.rhr).filter(Boolean);
  if (x.hrv && hrv.length >= 7 && x.hrv < mean(hrv) * 0.8) { pts += 1; reasons.push('hartslagvariabiliteit duidelijk onder je gemiddelde'); }
  if (x.rhr && rhr.length >= 7 && x.rhr > mean(rhr) + 7) { pts += 1; reasons.push('rusthartslag duidelijk hoger dan normaal'); }
  return { level: pts >= 2 ? 'low' : pts === 1 ? 'mid' : 'good', reasons };
}
export const hm = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} u ${String(m % 60).padStart(2, '0')}`; };

// ---------- training ----------
export const TEMPLATE = ['K', 'L1', 'K', 'R', 'K', 'L2', 'R']; // maandag t/m zondag
export const typeFor = (s, d) => s.overrides[d] || s.profile.week?.[weekday(d)] || TEMPLATE[weekday(d)];
export const trainingWeek = (s, d) => Math.max(1, Math.floor((dayNum(monday(d)) - dayNum(monday(s.profile.start))) / 7) + 1);
export function workoutFor(s, d, today) {
  if (s.sessions[d]) return s.sessions[d].w;
  const done = Object.keys(s.sessions).filter((k) => k < d && s.sessions[k].done).sort();
  let next = done.length && s.sessions[done.at(-1)].w === 'A' ? 'B' : 'A';
  for (let k = today; k < d; k = addDays(k, 1)) if (typeFor(s, k) === 'K' && !s.sessions[k]?.done) next = next === 'A' ? 'B' : 'A';
  return next;
}
export const resolveEx = (s, e, d) => {
  const id = s.exToday[d]?.[e.id] ?? s.exSwap[e.id];
  return { ...(ALTS[e.id]?.find((x) => x.id === id) || e), base: e.id };
};
export function strengthPlan(s, d, today) {
  const w = workoutFor(s, d, today), deload = trainingWeek(s, d) % 8 === 0, m = modFor(s, d), tired = readiness(s, d).level === 'low' || !!m.light;
  const list = WORKOUTS[w].ex.slice(0, m.short ? 4 : undefined).map((e) => resolveEx(s, e, d));
  return { w, name: WORKOUTS[w].name, deload, tired, short: !!m.short, ex: list.map((e) => ({ ...e, sets: deload || tired ? 2 : 3, ...suggest(s, e, d, deload, tired) })) };
}
function history(s, id, before) {
  return Object.keys(s.sessions).filter((k) => k < before && s.sessions[k].done && s.sessions[k].sets[id]?.some((x) => x.reps)).sort()
    .map((k) => ({ d: k, sets: s.sessions[k].sets[id].filter((x) => x.reps) }));
}
// Dubbele progressie: eerst meer herhalingen, dan meer gewicht.
export function suggest(s, e, d, deload = false, tired = false) {
  const h = history(s, e.id, d), last = h.at(-1);
  if (!last) return { kg: null, last: null, tip: e.bw ? 'Eerste keer: stop als je nog 2 à 3 nette herhalingen over hebt.' : e.unit ? `Mik op ${e.lo} seconden.` : 'Eerste keer: kies een gewicht waarmee je na de laatste herhaling nog 3 herhalingen over hebt.' };
  if (e.unit) return { kg: null, last, tip: `Vorige keer ${last.sets.map((x) => x.reps).join(' / ')} s. Probeer 5 s langer, tot maximaal ${e.hi} s.` };
  if (e.bw) return { kg: null, last, tip: last.sets.every((x) => x.reps >= e.hi) ? `Alle sets haalden ${e.hi} herhalingen. Doe ze nu trager: drie tellen zakken.` : `Vorige keer ${last.sets.map((x) => x.reps).join(' / ')}. Probeer één herhaling meer per set.` };
  const kg = Math.max(...last.sets.map((x) => x.kg || 0)), top = last.sets.filter((x) => (x.kg || 0) === kg);
  if (deload) return { kg: round(kg * 0.9, e.inc), last, tip: 'Rustweek: lichter en minder sets.' };
  if (tired) return { kg, last, tip: 'Weinig hersteld: zelfde gewicht en één set minder.' };
  if (last.sets.length >= 2 && top.length === last.sets.length && top.every((x) => x.reps >= e.hi)) return { kg: kg + e.inc, last, tip: `Alle sets haalden ${e.hi} herhalingen, dus ${String(e.inc).replace('.', ',')} kg erbij.` };
  const fail = (x) => x && x.sets.some((y) => y.reps < e.lo);
  if (fail(last) && fail(h.at(-2))) return { kg: Math.max(e.inc, round(kg * 0.9, e.inc)), last, tip: `Twee keer onder ${e.lo} herhalingen: 10% lichter en opnieuw opbouwen.` };
  return { kg, last, tip: 'Zelfde gewicht, probeer één herhaling meer per set.' };
}
const round = (x, step) => Math.round(x / step) * step;

// ---------- lopen ----------
export const fmtPace = (p) => { const t = Math.round(p * 60); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
export function runPlan(s, d, type) {
  const p = s.profile, wk = trainingWeek(s, d), deload = wk % 4 === 0;
  const recent = s.runs.filter((r) => dayNum(r.d) < dayNum(d) && dayNum(r.d) >= dayNum(d) - 28).map((r) => r.km);
  const easy = `${fmtPace(p.pace)}–${fmtPace(p.pace + 0.5)} per km`, hr = Math.round((220 - p.age) * 0.75);
  const low = readiness(s, d).level === 'low' || !!modFor(s, d).light;
  const talk = `Rustig tempo: je kunt nog in volzinnen praten. Richtwaarde: hartslag onder ongeveer ${hr}.`;
  if (type === 'L2') {
    const longest = Math.min(p.maxRun, Math.max(p.baseRun, ...recent));
    let km = recent.length ? Math.min(p.maxRun, longest + 0.5) : p.baseRun;
    if (deload) km = longest * 0.75;
    if (low) km = Math.min(km, longest) * 0.8;
    km = Math.round(km * 2) / 2;
    return { km, title: deload ? 'Korte duurloop (rustweek)' : 'Rustige duurloop', pace: easy, text: talk };
  }
  const km = Math.round((low || deload ? p.baseRun * 0.8 : p.baseRun) * 2) / 2;
  if (wk > 4 && !deload && !low) return { km, title: 'Loop met versnellingen', pace: easy, text: `Loop 10 minuten rustig in. Doe dan ${Math.min(8, 4 + Math.floor((wk - 5) / 4))} keer 1 minuut vlot met telkens 2 minuten rustig ertussen. Loop rustig uit.` };
  return { km, title: 'Rustige loop', pace: easy, text: talk };
}
export const runOn = (s, d) => s.runs.filter((r) => r.d === d);

// ---------- voeding ----------
const sum = (items) => Object.entries(items).reduce((t, [k, g]) => t.map((x, i) => x + FOODS[k].n[i] * g / 100), [0, 0, 0, 0]);
export const allowed = (s, slot) => { const l = MEALS[slot].map((m, i) => i).filter((i) => !s.dislikes.includes(MEALS[slot][i].name)); return l.length ? l : MEALS[slot].map((_, i) => i); };
export function mealIndex(s, d, slot) {
  const list = allowed(s, slot), o = s.meals[d]?.swaps?.[slot];
  if (o !== undefined && list.includes(o)) return o;
  if (modFor(s, d).liquid && LIQUID[slot]) { const i = MEALS[slot].findIndex((m) => m.name === LIQUID[slot]); if (list.includes(i)) return i; }
  return list[(slot === 'diner' ? Math.floor(dayNum(d) / 2) : dayNum(d) + SLOTS.findIndex((x) => x.id === slot)) % list.length];
}
export function nextMeal(s, d, slot) { const l = allowed(s, slot); return l[(l.indexOf(mealIndex(s, d, slot)) + 1) % l.length]; }
const VEG = ['sla', 'tomaat', 'wok', 'broccoli', 'spinazie', 'bessen'];
// Porties zo schalen dat `base` samen `kcal` levert, met factor tussen lo en hi.
function solve(base, kcal, lo = 0.3, hi = 3) {
  let f = clamp(1, lo, hi), fu = f, out = [], n = 0; // fu: factor voor hele stuks, na enkele rondes vastgezet
  for (let i = 0; i < 25; i++) {
    if (i < 4) fu = f;
    out = base.map((b) => {
      const items = Object.fromEntries(Object.entries(b.meal.items).map(([k, g]) => {
        const u = FOODS[k].unit;
        return [k, VEG.includes(k) ? g : u ? Math.max(1, Math.round(g * fu / u)) * u : Math.max(5, Math.round(g * f / 5) * 5)];
      }));
      return { ...b, items, n: sum(items) };
    });
    n = out.reduce((t, m) => t + m.n[0], 0);
    if (!n || Math.abs(n - kcal) < 40) break;
    f = clamp(f * (1 + (i < 4 ? 0.8 : 1.2) * (kcal / n - 1)), lo, hi);
  }
  return { out, f };
}
// log[slot] = { t: 'eaten'|'other'|'skip', name, items, n }. Wat vastligt telt mee; open maaltijden vangen het verschil op.
export function dayMenu(s, d, today) {
  const t = targets(s, today < d ? today : d, d), log = s.meals[d]?.log || {}, extra = s.meals[d]?.extra || [];
  const base = SLOTS.map((sl) => ({ ...sl, meal: MEALS[sl.id][mealIndex(s, d, sl.id)] }));
  const normal = solve(base, t.kcal), fixed = SLOTS.map((x) => log[x.id]?.n).concat(extra.map((x) => x.n)).filter(Boolean);
  let open = normal.out;
  if (fixed.length || Object.keys(log).length) {
    const left = t.kcal - fixed.reduce((a, n) => a + n[0], 0);
    open = solve(base.filter((b) => !log[b.id]), left, normal.f * 0.6, normal.f * 1.35).out;
  }
  const meals = base.map((b) => (log[b.id] ? { ...b, log: log[b.id], items: log[b.id].items || {}, n: log[b.id].n || [0, 0, 0, 0] } : open.find((o) => o.id === b.id)));
  const add = (a, n) => a.map((x, j) => x + n[j]);
  const total = [...meals.map((m) => m.n), ...extra.map((x) => x.n)].reduce(add, [0, 0, 0, 0]);
  const eaten = fixed.reduce(add, [0, 0, 0, 0]);
  return { meals, extra, total, eaten, target: t, short: Math.round((t.kcal - total[0]) / 50) * 50 };
}
export const portion = (k, g) => {
  const x = FOODS[k];
  if (!x.unit) return `${g} ${['melk', 'choco'].includes(k) ? 'ml' : 'g'} ${x.name}`;
  const n = Math.round(g / x.unit), [one, many] = PIECES[k];
  return `${n} ${n === 1 ? one : many}`;
};
const PIECES = { ei: ['ei', 'eieren'], brood: ['snee volkorenbrood', 'sneden volkorenbrood'], wrap: ['volkoren wrap', 'volkoren wraps'], banaan: ['banaan', 'bananen'], appel: ['appel', 'appels'] };
export function shopping(s, from, today, days = 7) {
  const t = {};
  for (let i = 0; i < days; i++) for (const m of dayMenu({ ...s, meals: Object.fromEntries(Object.entries(s.meals).map(([k, v]) => [k, { swaps: v.swaps }])) }, addDays(from, i), today).meals) for (const [k, g] of Object.entries(m.items)) t[k] = (t[k] || 0) + g;
  return t;
}

// ---------- Garmin ----------
export function mergeGarmin(s, data) {
  for (const [d, x] of Object.entries(data.sleep || {})) s.sleep[d] = { ...x, src: 'garmin' };
  let added = 0;
  for (const r of data.runs || []) {
    const i = s.runs.findIndex((x) => x.id === r.id);
    if (i >= 0) { s.runs[i] = { ...r, src: 'garmin' }; continue; }
    // Een zelf ingevoerde loop van dezelfde dag en ongeveer dezelfde afstand vervangen.
    s.runs = s.runs.filter((x) => !(x.src !== 'garmin' && x.d === r.d && Math.abs(x.km - r.km) <= Math.max(0.5, r.km * 0.1)));
    s.runs.push({ ...r, src: 'garmin' }); added++;
  }
  s.runs.sort(byDate);
  return added;
}
const b64 = (t) => Uint8Array.from(atob(t.trim().replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export async function decrypt(text, key) {
  const raw = b64(text), k = await crypto.subtle.importKey('raw', b64(key), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, k, raw.slice(12))));
}
export const newKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_');
export function defaultUrl(loc) {
  const m = loc.hostname.match(/^(.+)\.github\.io$/), repo = loc.pathname.split('/')[1];
  return m && repo ? `https://raw.githubusercontent.com/${m[1]}/${repo}/data/garmin.enc` : '';
}

// ---------- weekoverzicht ----------
export function week(s, d) {
  const from = monday(d), to = addDays(from, 6), inW = (x) => x >= from && x <= to;
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const sl = days.map((x) => s.sleep[x]?.h).filter(Boolean);
  return {
    strength: days.filter((x) => s.sessions[x]?.done).length, strengthPlan: days.filter((x) => typeFor(s, x) === 'K').length,
    runs: s.runs.filter((r) => inW(r.d)), runPlan: days.filter((x) => typeFor(s, x)[0] === 'L').length,
    sleep: sl.length ? mean(sl) : null,
  };
}

// ---------- gemiste trainingen ----------
const doneOn = (s, d, t) => (t === 'K' ? !!s.sessions[d]?.done : runOn(s, d).length > 0);
export function missed(s, today) {
  const out = [];
  for (let d = monday(today); d < today; d = addDays(d, 1)) { const t = typeFor(s, d); if (d >= s.profile.start && t !== 'R' && !doneOn(s, d, t)) out.push({ d, t }); }
  // Loopjes of krachttrainingen op een andere dag tellen als ingehaald.
  for (let d = monday(today); d < today; d = addDays(d, 1)) {
    const t = typeFor(s, d);
    if (t[0] !== 'L' && runOn(s, d).length) { const i = out.findIndex((x) => x.t[0] === 'L'); if (i >= 0) out.splice(i, 1); }
    if (t !== 'K' && s.sessions[d]?.done) { const i = out.findIndex((x) => x.t === 'K'); if (i >= 0) out.splice(i, 1); }
  }
  return out;
}
// Beste verdeling voor de rest van de week: nooit twee dagen na elkaar kracht, zo weinig mogelijk wijzigen.
export function reschedule(s, today) {
  const miss = missed(s, today), days = [], base = s.profile.week || TEMPLATE;
  for (let d = today; monday(d) === monday(today); d = addDays(d, 1)) days.push(d);
  const orig = days.map((d) => typeFor(s, d)), locked = days.map((d, i) => orig[i] !== 'R' && doneOn(s, d, orig[i]));
  const todo = { K: 0, L1: 0, L2: 0 }; miss.forEach((m) => { todo[m.t]++; }); orig.forEach((t, i) => { if (t !== 'R' && !locked[i]) todo[t]++; });
  const before = s.sessions[addDays(today, -1)]?.done, after = typeFor(s, addDays(days.at(-1), 1)) === 'K';
  let max = base.filter((t) => t !== 'R').length;
  for (let d = monday(today); d < today; d = addDays(d, 1)) if (s.sessions[d]?.done || runOn(s, d).length) max--;
  let best = null;
  const go = (i, plan, left, score) => {
    if (i === days.length) {
      const n = plan.filter((t) => t !== 'R').length;
      if (n > max || (after && plan.at(-1) === 'K')) return;
      let row = 0; for (const t of plan) { row = t === 'R' ? 0 : row + 1; if (row > 3) score -= 3; } // liever een rustdag dan vier trainingsdagen na elkaar
      if (!best || score > best.score) best = { score, plan, left };
      return;
    }
    for (const t of locked[i] ? [orig[i]] : ['K', 'L1', 'L2', 'R']) {
      if (t === 'K' && (i ? plan[i - 1] === 'K' : before)) continue;
      if (t !== 'R' && !locked[i] && !left[t]) continue;
      go(i + 1, [...plan, t], t === 'R' || locked[i] ? left : { ...left, [t]: left[t] - 1 }, score + { K: 100, L2: 45, L1: 40, R: 0 }[t] - (t !== orig[i] ? 1 : 0));
    }
  };
  go(0, [], todo, 0);
  if (!best) return null;
  return { missed: miss, days: days.map((d, i) => ({ d, t: best.plan[i], changed: best.plan[i] !== orig[i] })), dropped: Object.entries(best.left).flatMap(([t, n]) => Array(n).fill(t)) };
}
export function applyReschedule(s, r) { r.missed.forEach((m) => { s.overrides[m.d] = 'R'; }); r.days.forEach((x) => { if (x.changed) s.overrides[x.d] = x.t; }); }

// ---------- weekgesprek ----------
// Van zondag tot en met dinsdag, voor de week die net (bijna) voorbij is.
export function checkinWeek(s, today) {
  const wd = weekday(today), w = wd === 6 ? monday(today) : wd <= 1 ? addDays(monday(today), -7) : null;
  return w && !s.checkins[w] && addDays(w, 6) >= addDays(s.profile.start, 3) ? w : null;
}
export function coach(s, w, a, today) {
  const mod = {}, say = [], t = trend(s.weights, today, 'kg'), fast = t !== null && t > goalRate(s, today) + 0.15;
  if (a.honger === 'vol') { mod.liquid = true; say.push('Eten gaat moeilijk, dus je krijgt een drinkontbijt en een melkshake. Drinken vult minder dan kauwen.'); }
  if (a.honger === 'honger') {
    if (fast) say.push('Je hebt honger, maar je komt al snel genoeg aan. De calorieën blijven gelijk; neem extra groenten.');
    else { mod.kcal = 100; say.push('Je hebt nog honger, dus je krijgt 100 kcal per dag extra.'); }
  }
  if (a.energie === 'laag' || a.pijn === 'veel') { mod.light = true; say.push(`${a.energie === 'laag' ? 'Je energie is laag' : 'Je hebt veel spierpijn'}: volgende week één set minder per oefening en kortere loopjes.`); }
  if (a.motivatie === 'laag') { mod.short = true; say.push('Weinig zin? Dan houden we het kort: alleen de vier belangrijkste oefeningen.'); }
  if (!say.length) say.push('Alles loopt goed. We bouwen gewoon verder op volgens plan.');
  const k = week(s, w), sleep = k.sleep;
  if (sleep && sleep < 7) say.push(`Je sliep gemiddeld ${hm(sleep)}. Ga een half uur vroeger slapen: dat helpt je spieren het meest.`);
  return { mod, say };
}
export function applyCheckin(s, w, a, today) { const r = coach(s, w, a, today); s.checkins[w] = { ...a, say: r.say, at: today }; s.mods[addDays(w, 7)] = r.mod; return r; }

// ---------- voorspelling ----------
export function forecast(s, today) {
  const p = s.profile, w = currentWeight(s), t = trend(s.weights, today, 'kg'), list = [...s.weights].sort(byDate), start = list[0].kg;
  const marks = []; for (let k = Math.ceil((start + 1) / 5) * 5; k < p.goalWeight; k += 5) marks.push(k); marks.push(p.goalWeight);
  const when = (kg) => { if (t === null || t < 0.05) return null; const days = Math.round((kg - w) / t * 7); return days > 1100 ? null : addDays(today, Math.max(0, days)); };
  return { rate: t, marks: marks.map((kg) => { const hit = list.find((x) => mean(list.filter((y) => y.d <= x.d && dayNum(y.d) > dayNum(x.d) - 7).map((y) => y.kg)) >= kg); return { kg, hit: hit?.d || null, eta: hit ? null : when(kg) }; }) };
}
export const backupDue = (s, today) => dayNum(today) - dayNum(s.lastBackup || s.profile.start) >= 30;

// ---------- agenda ----------
// Zonder tijdzone: de iPhone gebruikt altijd de lokale tijd.
export function calendar(s, r, today) {
  const BY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'], week = s.profile.week || TEMPLATE, until = `${s.profile.goalDate.replace(/-/g, '')}T235959`;
  const ev = [], esc = (x) => x.replace(/([,;\\])/g, '\\$1');
  const add = (id, title, time, rule, days, min) => {
    let d = addDays(today, 1); while (days && !days.includes(weekday(d))) d = addDays(d, 1);
    if (rule.includes('MONTHLY')) d = monthNext(today);
    const st = d.replace(/-/g, '') + `T${time.replace(':', '')}00`;
    ev.push('BEGIN:VEVENT', `UID:${id}@coach`, `DTSTAMP:${today.replace(/-/g, '')}T000000Z`, `DTSTART:${st}`, `DURATION:PT${min}M`, `RRULE:${rule}${days ? `;BYDAY=${days.map((x) => BY[x]).join(',')}` : ''};UNTIL=${until}`, `SUMMARY:${esc(title)}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  };
  if (r.meals) SLOTS.forEach((x) => add(`eten-${x.id}`, `Eten: ${x.label.toLowerCase()}`, r.times[x.id], 'FREQ=DAILY', null, 15));
  if (r.training) for (const [t, n, m] of [['K', 'Krachttraining', 60], ['L1', 'Korte loop', 40], ['L2', 'Duurloop', 60]]) { const dd = week.flatMap((x, i) => (x === t ? [i] : [])); if (dd.length) add(`training-${t}`, n, r.times.training, 'FREQ=WEEKLY', dd, m); }
  if (r.weigh) add('wegen', 'Wegen voor het ontbijt', r.times.weigh, 'FREQ=WEEKLY', [0, 2, 4], 5);
  if (r.checkin) add('gesprek', 'Weekgesprek met je coach', r.times.checkin, 'FREQ=WEEKLY', [6], 5);
  if (r.checkin) add('backup', 'Back-up van je coach-app maken', r.times.checkin, 'FREQ=MONTHLY', null, 5);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Coach//NL', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Coach', ...ev, 'END:VCALENDAR', ''].join('\r\n');
}
const monthNext = (d) => { const [y, m] = d.split('-').map(Number); return `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`; };
export const defaultReminders = () => ({ meals: true, training: true, weigh: true, checkin: true, times: { ...Object.fromEntries(SLOTS.map((x) => [x.id, x.time])), training: '18:00', weigh: '07:45', checkin: '20:00' } });
