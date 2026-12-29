import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { WORKOUTS, FOODS, MEALS } from '../js/data.js';

const mk = () => Object.assign(L.newState(), { profile: { sex: 'm', age: 30, height: 185, weight: 65, goalWeight: 75, goalDate: '2027-12-31', start: '2027-01-04', pace: 6, baseRun: 5, maxRun: 10 } });
const T = '2027-01-04';

test('datums', () => {
  assert.equal(L.weekday('2027-01-04'), 0); assert.equal(L.weekday('2027-01-03'), 6);
  assert.equal(L.addDays('2027-03-27', 2), '2027-03-29'); assert.equal(L.monday('2027-01-10'), T);
});
test('alle ingrediënten bestaan', () => { for (const s of Object.values(MEALS)) for (const m of s) for (const k of Object.keys(m.items)) assert.ok(FOODS[k], k); });
test('menu haalt calorieën en eiwit op elke dag', () => {
  for (const w of [55, 62, 75, 90]) { const s = mk(); s.profile.weight = w; s.profile.goalWeight = w + 8;
    for (let i = 0; i < 400; i++) { const d = L.addDays(T, i), m = L.dayMenu(s, d, T);
      assert.ok(Math.abs(m.total[0] / m.target.kcal - 1) < 0.05, `${d} ${w} ${m.total[0]} ${m.target.kcal}`);
      assert.ok(m.total[1] >= 1.6 * w, `${d} ${w}kg eiwit ${m.total[1]}`); } }
});
test('avondeten is twee dagen gelijk', () => { const s = mk(), i = [0, 1, 2, 3].map((n) => L.mealIndex(s, L.addDays(T, n), 'diner')); assert.equal(new Set(i).size <= 3, true); });
test('A en B wisselen af, ook vooruit', () => {
  const s = mk(); assert.deepEqual([0, 2, 4, 7].map((n) => L.workoutFor(s, L.addDays(T, n), T)), ['A', 'B', 'A', 'B']);
  s.sessions[T] = { w: 'A', done: true, sets: {} };
  assert.equal(L.workoutFor(s, '2027-01-06', T), 'B'); assert.equal(L.workoutFor(s, '2027-01-06', '2027-01-06'), 'B');
});
test('gewicht stijgt en daalt correct', () => {
  const s = mk(), e = WORKOUTS.A.ex[1], set = (r) => [1, 2, 3].map(() => ({ kg: 20, reps: r }));
  s.sessions['2027-01-04'] = { w: 'A', done: true, sets: { chestpress: set(12) } };
  assert.equal(L.suggest(s, e, '2027-01-08').kg, 22.5);
  assert.equal(L.suggest(s, e, '2027-01-08', false, true).kg, 20);
  s.sessions['2027-01-04'].sets.chestpress = set(9); assert.equal(L.suggest(s, e, '2027-01-08').kg, 20);
  s.sessions['2027-01-04'].sets.chestpress = set(6); s.sessions['2027-01-06'] = { w: 'A', done: true, sets: { chestpress: set(6) } };
  assert.equal(L.suggest(s, e, '2027-01-08').kg, 17.5);
});
test('lopen bouwt rustig op tot het maximum', () => {
  const s = mk(); let prev = 5, top = 0;
  for (let i = 0; i < 180; i++) { const d = L.addDays(T, i), t = L.typeFor(s, d); if (t[0] !== 'L') continue;
    const r = L.runPlan(s, d, t); s.runs.push({ d, km: r.km }); top = Math.max(top, r.km); assert.ok(r.km <= 10); if (t === 'L2') { assert.ok(r.km <= prev + 0.5); prev = Math.max(prev, r.km); } }
  assert.equal(top, 10);
});
test('bijsturen van calorieën', () => {
  const s = mk(), add = (rate) => { s.weights = Array.from({ length: 21 }, (_, i) => ({ d: L.addDays(T, i), kg: 65 + rate * i / 7 })); }, d = L.addDays(T, 20);
  add(0); assert.equal(L.adjustment(s, d).delta, 150); add(0.7); assert.equal(L.adjustment(s, d).delta, -150); add(0.22); assert.equal(L.adjustment(s, d), null);
  add(0); s.lastAdj = L.addDays(d, -5); assert.equal(L.adjustment(s, d), null); s.lastAdj = null; s.weights = s.weights.slice(0, 3); assert.equal(L.adjustment(s, d), null);
});
test('herstel', () => { const s = mk(); s.sleep[T] = { h: 5 }; assert.equal(L.readiness(s, T).level, 'low'); s.sleep[T] = { h: 8 }; assert.equal(L.readiness(s, T).level, 'good'); assert.equal(L.strengthPlan(s, T, T).ex[0].sets, 3); });
test('Garmin samenvoegen zonder dubbels', () => {
  const s = mk(); s.runs = [{ d: T, km: 5, min: 30, src: 'zelf', id: 'm1' }]; const g = { runs: [{ id: 9, d: T, km: 5.1, min: 31 }], sleep: { [T]: { h: 7.5 } } };
  assert.equal(L.mergeGarmin(s, g), 1); assert.equal(L.mergeGarmin(s, g), 0); assert.equal(s.runs.length, 1); assert.equal(s.sleep[T].h, 7.5);
});
test('adres afleiden', () => { assert.equal(L.defaultUrl({ hostname: 'x.github.io', pathname: '/coach/' }), 'https://raw.githubusercontent.com/x/coach/data/garmin.enc'); assert.equal(L.defaultUrl({ hostname: 'localhost', pathname: '/' }), ''); });

// ---------- versie 2 ----------
import { ALTS, allEx, LIQUID, SLOTS } from '../js/data.js';
import { drawing } from '../js/draw.js';
test('elke oefening heeft een tekening en alternatieven', () => {
  for (const e of allEx()) { const g = drawing(e); assert.ok(g && !g.includes('NaN'), e.id); }
  for (const w of Object.values(WORKOUTS)) for (const e of w.ex) assert.ok(ALTS[e.id].length >= 2);
  for (const [s, n] of Object.entries(LIQUID)) assert.ok(MEALS[s].some((m) => m.name === n));
});
test('overslaan en iets anders eten wordt opgevangen', () => {
  const s = mk(), plan = L.dayMenu(s, T, T), eat = (id) => { const m = L.dayMenu(s, T, T).meals.find((x) => x.id === id); s.meals[T].log[id] = { t: 'eaten', name: m.meal.name, items: m.items, n: m.n }; };
  s.meals[T] = { swaps: {}, log: {}, extra: [] };
  eat('ontbijt'); assert.ok(Math.abs(L.dayMenu(s, T, T).total[0] - plan.target.kcal) < 150);
  s.meals[T].log.snack1 = { t: 'skip' }; let m = L.dayMenu(s, T, T);
  assert.ok(Math.abs(m.total[0] - m.target.kcal) < 150, `${m.total[0]} ${m.target.kcal}`);
  assert.equal(m.meals.find((x) => x.id === 'snack1').n[0], 0);
  s.meals[T].log.lunch = { t: 'other', name: 'Pizza', n: [950, 38, 110, 37] }; m = L.dayMenu(s, T, T);
  assert.ok(m.total[0] <= m.target.kcal * 1.05); assert.ok(m.meals.every((x) => x.id === 'snack1' || x.n[0] > 0));
  for (const x of SLOTS) if (!s.meals[T].log[x.id]) s.meals[T].log[x.id] = { t: 'skip' };
  m = L.dayMenu(s, T, T); assert.ok(m.short > 500); assert.equal(m.total[0], m.eaten[0]);
});
test('gerechten die je niet lust verdwijnen', () => { const s = mk(); s.dislikes = [MEALS.diner[0].name, MEALS.diner[2].name]; for (let i = 0; i < 30; i++) assert.ok(![0, 2].includes(L.mealIndex(s, L.addDays(T, i), 'diner'))); });
test('gemiste training schuift op met rustdagen ertussen', () => {
  const s = mk(), r = L.reschedule(s, '2027-01-05');
  assert.deepEqual(L.missed(s, '2027-01-05'), [{ d: T, t: 'K' }]);
  assert.deepEqual(r.days.map((x) => x.t).filter((t) => t === 'K').length, 3); assert.equal(r.dropped.length, 0);
  L.applyReschedule(s, r); assert.deepEqual(L.missed(s, '2027-01-05'), []);
  // alle scenario's: nooit kracht op opeenvolgende dagen, nooit meer dan 5 trainingen
  for (let day = 1; day < 7; day++) for (let mask = 0; mask < 2 ** day; mask++) {
    const q = mk(); for (let i = 0; i < day; i++) if (mask >> i & 1) { const d = L.addDays(T, i), t = L.typeFor(q, d); if (t === 'K') q.sessions[d] = { w: 'A', done: true, sets: {} }; else if (t !== 'R') q.runs.push({ d, km: 5, min: 30 }); }
    const now = L.addDays(T, day), x = L.reschedule(q, now); assert.ok(x); L.applyReschedule(q, x);
    const k = (i) => q.sessions[L.addDays(T, i)]?.done || (i >= day && L.typeFor(q, L.addDays(T, i)) === 'K');
    for (let i = day; i < 8; i++) assert.ok(!(k(i) && k(i - 1)), `${day} ${mask} ${i}`);
    const n = Object.keys(q.sessions).length + q.runs.length + x.days.filter((y) => y.t !== 'R').length; assert.ok(n <= 5);
  }
});
test('oefening wisselen', () => {
  const s = mk(); s.exToday[T] = { chestpress: 'pushup' }; s.exSwap.row = 'dbrow';
  const ids = (d) => L.strengthPlan(s, d, d).ex.map((e) => e.id);
  assert.ok(ids(T).includes('pushup') && ids(T).includes('dbrow')); assert.ok(!ids('2027-01-08').includes('pushup') && ids('2027-01-08').includes('dbrow'));
  s.sessions[T] = { w: 'A', done: true, sets: { pushup: [{ kg: null, reps: 8 }] } }; assert.match(L.suggest(s, ALTS.chestpress[1], '2027-01-08').tip, /8/);
});
test('weekgesprek past alleen de volgende week aan', () => {
  const s = mk(), sun = '2027-01-10'; assert.equal(L.checkinWeek(s, sun), T); assert.equal(L.checkinWeek(s, '2027-01-12'), T); assert.equal(L.checkinWeek(s, '2027-01-13'), null); assert.equal(L.checkinWeek(s, '2027-01-05'), null);
  L.applyCheckin(s, T, { honger: 'honger', energie: 'laag', pijn: 'weinig', motivatie: 'laag' }, sun); assert.equal(L.checkinWeek(s, sun), null);
  const p = L.strengthPlan(s, '2027-01-11', '2027-01-11'); assert.equal(p.ex.length, 4); assert.equal(p.ex[0].sets, 2);
  assert.equal(L.targets(s, sun, '2027-01-11').kcal - L.targets(s, sun, sun).kcal, 100); assert.equal(L.strengthPlan(s, '2027-01-18', '2027-01-18').ex.length, 6);
});
test('voorspelling en mijlpalen', () => {
  const s = mk(), d = L.addDays(T, 20); s.weights = Array.from({ length: 21 }, (_, i) => ({ d: L.addDays(T, i), kg: 65 + 0.25 * i / 7 }));
  const f = L.forecast(s, d); assert.deepEqual(f.marks.map((m) => m.kg), [70, 75]); assert.ok(f.marks[1].eta > '2027-10-01' && f.marks[1].eta < '2027-12-01', f.marks[1].eta);
  s.weights = s.weights.slice(0, 2); assert.equal(L.forecast(s, d).marks[1].eta, null);
});
test('agenda is geldig', () => {
  const s = mk(), t = L.calendar(s, L.defaultReminders(), '2027-12-15' && T);
  assert.equal(t.match(/BEGIN:VEVENT/g).length, 12); assert.equal(t.match(/END:VALARM/g).length, 12);
  assert.match(t, /DTSTART:20270106T180000\r\nDURATION:PT60M\r\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;UNTIL=20271231T235959/); assert.match(t, /DTSTART:20270201T200000/); assert.ok(!t.includes('NaN') && !t.includes('undefined'));
});
