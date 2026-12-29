import { ALTS, FOODS, MEALS, QUICK, SLOTS, WORKOUTS, allEx } from './data.js';
import { drawing } from './draw.js';
import * as L from './logic.js';

const KEY = 'coach', $ = (q, el = document) => el.querySelector(q);
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (x, d = 1) => Number(x).toLocaleString('nl-BE', { maximumFractionDigits: d });
const parse = (x) => { const v = parseFloat(String(x).replace(',', '.')); return Number.isFinite(v) ? v : null; };
const DAYS = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'];
const nice = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('nl-BE', { ...o, timeZone: 'UTC' }).format(new Date(L.dayNum(d) * 864e5));
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const TYPES = { K: 'Kracht', L1: 'Korte loop', L2: 'Duurloop', R: 'Rust' };

let S, corrupt = false;
try { S = { ...L.newState(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { S = L.newState(); corrupt = true; localStorage.setItem(`${KEY}-kapot`, localStorage.getItem(KEY)); }
let foodSlot = null, talk = null, talkDone = null, tab = 'vandaag', today = L.iso(), viewDay = today, timerEnd = 0, busy = false;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('Opslaan mislukt. Maak een back-up via Meer.'); } };
let toastT; const toast = (t) => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 3500); };

const ICON = {
  vandaag: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  eten: '<path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 1-3 4-3 7 0 2 1 3 3 3v8"/>',
  training: '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>',
  voortgang: '<path d="M4 19h16M5 15l4-5 4 3 6-8"/>',
  meer: '<path d="M4 7h16M4 12h16M4 17h16"/>',
};

// ---------- startscherm ----------
function setup(p = {}) {
  const f = (n, l, v, a = '') => `<label>${l}<input name="${n}" inputmode="decimal" required value="${esc(v ?? '')}" ${a}></label>`;
  return `<h1>${S.profile ? 'Profiel' : 'Je coach instellen'}</h1><p class="mut">Je gegevens blijven op deze telefoon.</p>
  <form data-form="profile"><div class="two">
  ${f('age', 'Leeftijd', p.age)}<label>Geslacht<select name="sex"><option value="m">Man</option><option value="v" ${p.sex === 'v' ? 'selected' : ''}>Vrouw</option></select></label>
  ${f('height', 'Lengte (cm)', p.height)}${S.profile ? '' : f('weight', 'Gewicht (kg)', '')}
  ${f('goalWeight', 'Streefgewicht (kg)', p.goalWeight)}<label>Streefdatum<input type="date" name="goalDate" required min="${L.addDays(today, 28)}" value="${esc(p.goalDate || `${+today.slice(0, 4) + (today.slice(5) > '06-30' ? 1 : 0)}-12-31`)}"></label>
  </div><h2>Lopen</h2><div class="two">${f('baseRun', 'Afstand die nu vlot lukt (km)', p.baseRun)}${f('pace', 'Rustig tempo (min/km)', p.pace ? L.fmtPace(p.pace) : '', 'placeholder="6:00"').replace('inputmode="decimal"', 'inputmode="text"')}
  ${f('maxRun', 'Langste loop in het schema (km)', p.maxRun ?? 10)}</div>
  <h2>Jouw week</h2><div class="two">${DAYS.map((d, i) => `<label>${d}<select name="d${i}">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${(p.week?.[i] || L.TEMPLATE[i]) === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`).join('')}</div>
  <button class="pri full">${S.profile ? 'Bewaren' : 'Start'}</button>${S.profile ? '<button type="button" class="full" data-act="render">Annuleren</button>' : `<button type="button" class="full" data-act="restore">Back-up terugzetten</button>`}</form>`;
}

// ---------- vandaag ----------
function trainingCard(d, detail = false) {
  const t = L.typeFor(S, d);
  if (t === 'R') return `<div class="card"><h3>Rustdag</h3><p class="mut">Je spieren groeien nu. Een wandeling mag, eet wel gewoon volgens plan.</p>${runsDone(d)}${detail ? '' : '<button class="link" data-act="tab" data-v="training">Toch trainen?</button>'}</div>`;
  if (t === 'K') {
    const p = L.strengthPlan(S, d, today), done = S.sessions[d]?.done;
    return `<div class="card"><div class="row"><h3>${p.name}</h3><span class="mut">${done ? '✓ Klaar' : `ongeveer ${p.short ? 35 : 55} min`}</span></div>${p.deload ? '<p class="mut">Rustweek: lichter en minder sets.</p>' : ''}${p.short ? '<p class="mut">Korte versie, zoals afgesproken in je weekgesprek.</p>' : ''}
    <p class="mut">${p.ex.map((e) => e.name.replace(/ \(.*/, '')).join(' · ')}</p>${runsDone(d)}${detail ? '' : `<button class="${done ? '' : 'pri '}full" data-act="tab" data-v="training">${done ? 'Bekijk training' : 'Start training'}</button>`}</div>`;
  }
  const r = L.runPlan(S, d, t), done = L.runOn(S, d).length;
  return `<div class="card"><div class="row"><h3>${r.title}</h3><span class="mut">${done ? '✓ Klaar' : `${num(r.km)} km`}</span></div><p>${r.pace}</p><p class="mut">${r.text}</p>${runsDone(d)}${done || d > today ? '' : `<button class="full" data-act="toggle" data-v="runform">Zelf invoeren</button>${runForm(d, r.km)}`}</div>`;
}
const runsDone = (d) => L.runOn(S, d).map((r) => `<p>✓ ${num(r.km, 2)} km in ${num(r.min, 0)} min, ${L.fmtPace(r.min / r.km)} per km${r.hr ? `, hartslag ${num(r.hr, 0)}` : ''}</p>`).join('');
const runForm = (d, km) => `<form id="runform" data-form="run" data-d="${d}" hidden><div class="two"><label>Afstand (km)<input name="km" inputmode="decimal" required value="${num(km)}"></label><label>Tijd (min)<input name="min" inputmode="decimal" required></label></div><button class="pri full">Loop bewaren</button></form>`;

const shortText = (m) => (m.short >= 150 ? `<p class="mut">Je komt vandaag nog ongeveer ${num(m.short, 0)} kcal tekort. ${m.short > 450 ? 'Neem een extra broodje met pindakaas en een groot glas volle melk.' : 'Neem een glas volle melk en een handvol noten.'}</p>` : '');
function missCard() {
  const miss = L.missed(S, today), sig = miss.map((m) => m.d).join();
  if (!miss.length || S.missedAsked === sig) return '';
  const r = L.reschedule(S, today); if (!r) return '';
  const names = miss.map((m) => `${m.t === 'K' ? 'krachttraining' : TYPES[m.t].toLowerCase()} van ${nice(m.d, { weekday: 'long' })}`).join(' en ');
  return `<div class="card warn"><h3>Training gemist</h3><p>Je miste je ${names}. Dit past nog in deze week:</p><ul>${r.days.filter((x) => x.t !== 'R').map((x) => `<li>${cap(nice(x.d, { weekday: 'long' }))}: ${TYPES[x.t].toLowerCase()}</li>`).join('') || '<li>Niets meer. Maandag start je gewoon opnieuw.</li>'}</ul>${r.dropped.length ? `<p>${cap(r.dropped.map((t) => (t === 'K' ? 'krachttraining' : TYPES[t].toLowerCase())).join(' en '))} ${r.dropped.length > 1 ? 'vallen' : 'valt'} weg. Dat is geen probleem: zo houd je genoeg rust.</p>` : ''}<div class="row wrap"><button class="pri" data-act="shift">Week aanpassen</button><button data-act="noshift" data-v="${sig}">Zo laten</button></div></div>`;
}
const talkCard = () => (L.checkinWeek(S, today) ? '<div class="card"><h3>Weekgesprek</h3><p>Vier korte vragen, dan stem ik volgende week op je af.</p><button class="pri full" data-act="tab" data-v="gesprek">Start gesprek</button></div>' : '');
const backupCard = () => (L.backupDue(S, today) ? '<div class="card"><h3>Tijd voor een back-up</h3><p class="mut">Zo ben je je gegevens nooit kwijt. Kies bijvoorbeeld “Bewaar in Bestanden”.</p><button class="full" data-act="backup">Back-up maken</button></div>' : '');
const Q = [
  ['honger', 'Hoe ging het eten?', [['vol', 'Ik zat te vol'], ['goed', 'Goed'], ['honger', 'Ik had nog honger']]],
  ['energie', 'Hoeveel energie had je?', [['laag', 'Weinig'], ['goed', 'Genoeg'], ['hoog', 'Veel']]],
  ['pijn', 'Hoeveel spierpijn had je?', [['weinig', 'Weinig'], ['normaal', 'Normaal'], ['veel', 'Veel, het hinderde me']]],
  ['motivatie', 'Hoe was je motivatie?', [['laag', 'Laag'], ['goed', 'Goed'], ['hoog', 'Hoog']]],
];
function vTalk() {
  if (talkDone) return `<h1>Dit doen we volgende week</h1><div class="card">${talkDone.map((x) => `<p>${x}</p>`).join('')}</div><p class="mut">Bij scherpe of aanhoudende pijn: stop met die oefening en ga langs bij een arts of kinesitherapeut.</p><button class="pri full" data-act="tab" data-v="vandaag">Klaar</button>`;
  const w = L.checkinWeek(S, today); if (!w) { tab = 'vandaag'; return vToday(); }
  const k = L.week(S, w), km = k.runs.reduce((t, r) => t + r.km, 0); talk ||= {};
  return `<h1>Weekgesprek</h1><div class="card"><p>Je deed deze week ${k.strength} krachttraining${k.strength === 1 ? '' : 'en'} en liep ${num(km)} km${k.sleep ? `. Je sliep gemiddeld ${L.hm(k.sleep)}` : ''}.</p></div>
  ${Q.map(([id, q, o]) => `<fieldset class="card"><legend>${q}</legend>${o.map(([v, l]) => `<label class="shop"><input type="radio" name="${id}" value="${v}" data-talk="${id}" ${talk[id] === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>`).join('')}
  <button class="pri full" data-act="talkend">Bekijk mijn advies</button>`;
}

function vToday() {
  const t = L.targets(S, today), r = L.readiness(S, today), x = S.sleep[today], a = L.adjustment(S, today), menu = L.dayMenu(S, today, today);
  const next = menu.meals.find((m) => !m.log), kcal = menu.eaten[0], goalKcal = Math.max(menu.target.kcal, 1);
  const w = S.weights.find((y) => y.d === today), lastW = Math.max(L.dayNum(S.profile.start), ...S.weights.map((y) => L.dayNum(y.d)));
  const head = { low: 'Doe het vandaag rustiger', mid: 'Bijna uitgerust', good: 'Goed hersteld', unknown: 'Nog geen slaapgegevens' }[r.level];
  return `<h1>${cap(nice(today))}</h1><p class="mut">Week ${L.trainingWeek(S, today)} van je schema</p>
  ${corrupt ? '<div class="card warn"><h3>Je gegevens konden niet gelezen worden</h3><p>Zet je laatste back-up terug via Meer.</p></div>' : ''}
  ${a ? `<div class="card warn"><h3>Pas je calorieën aan</h3><p>${a.why} Je verandert nu ${num(a.t, 2)} kg per week, je doel is ${num(a.goal, 2)} kg.</p><div class="row wrap"><button class="pri" data-act="adjust" data-v="${a.delta}">${a.delta > 0 ? '+' : '−'}150 kcal per dag</button><button data-act="adjust" data-v="0">Zo laten</button></div></div>` : ''}
  ${missCard()}${talkCard()}${backupCard()}
  <h2>Herstel</h2><div class="card ${r.level === 'low' ? 'warn' : ''}"><div class="row"><h3>${head}</h3>${x ? `<span class="mut">${L.hm(x.h)}</span>` : ''}</div>
  ${r.reasons.length ? `<p class="mut">${cap(r.reasons.join(', '))}.</p>` : ''}${r.level === 'low' ? '<p>Je training is al lichter gemaakt.</p>' : ''}
  ${x ? `<p class="mut">${[x.score && `score ${x.score}`, x.hrv && `HRV ${num(x.hrv, 0)} ms`, x.rhr && `rusthartslag ${num(x.rhr, 0)}`].filter(Boolean).join(' · ')}</p>` : `<form data-form="sleep" class="row"><input name="h" inputmode="decimal" required placeholder="Uren geslapen" aria-label="Uren geslapen"><button>Bewaar</button></form>`}</div>
  <h2>Training</h2>${trainingCard(today)}
  <h2>Eten</h2><div class="card"><div class="row"><h3>${num(kcal, 0)} van ${num(goalKcal, 0)} kcal</h3><span class="mut">${num(menu.eaten[1], 0)} van ${menu.target.protein} g eiwit</span></div><div class="bar"><i style="width:${Math.min(100, 100 * kcal / goalKcal)}%"></i></div>
  ${next ? `<div class="row" style="margin-top:14px"><div><span class="mut">Volgende: ${next.label.toLowerCase()}</span><h3>${next.meal.name}</h3></div><button class="check" aria-pressed="false" aria-label="${next.meal.name} gegeten" data-act="eat" data-v="${next.id}" data-d="${today}">✓</button></div>` : '<p>Alles is ingevuld voor vandaag.</p>'}${shortText(menu)}<button class="full" data-act="tab" data-v="eten">Volledig menu</button></div>
  <h2>Gewicht</h2><div class="card"><p class="mut">${w ? `Vandaag ${num(w.kg)} kg.` : L.dayNum(today) - lastW >= 3 ? 'Het is enkele dagen geleden. Weeg je ’s morgens, voor het ontbijt.' : 'Weeg je 3 à 4 keer per week ’s morgens, voor het ontbijt.'}</p>
  <form data-form="weight" class="row"><input name="kg" inputmode="decimal" required placeholder="${num(t.weight)} kg" aria-label="Gewicht in kg"><button>Bewaar</button></form></div>`;
}

// ---------- eten ----------
function foodForm(slot) {
  return `<form data-form="food" data-slot="${slot}" class="sub"><label>Wat at je?<select name="q">${QUICK.map((q, i) => `<option value="${i}">${q[0]} (±${q[1]} kcal)</option>`).join('')}<option value="x">Zelf calorieën ingeven</option></select></label>
  <label>Portie<select name="p"><option value="0.75">Klein</option><option value="1" selected>Gewoon</option><option value="1.3">Groot</option></select></label>
  <div data-own hidden class="two"><label>Calorieën<input name="kcal" inputmode="numeric"></label><label>Eiwit (g)<input name="prot" inputmode="numeric"></label></div>
  <div class="row wrap"><button class="pri">Bewaren</button><button type="button" data-act="foodform" data-v="">Annuleren</button></div></form>`;
}
function mealRow(x) {
  const l = x.log;
  if (l && l.t !== 'eaten') return `<div class="meal done"><div><span class="mut">${x.label}${l.n ? ` · ${num(l.n[0], 0)} kcal` : ''}</span><h3>${l.t === 'skip' ? 'Overgeslagen' : esc(l.name)}</h3></div><button class="link" data-act="unlog" data-v="${x.id}">Herstel</button></div>`;
  const name = l?.name || x.meal.name;
  return `<div class="meal ${l ? 'done' : ''}"><div><span class="mut">${x.label} · ${S.reminders?.times[x.id] || x.time} · ${num(x.n[0], 0)} kcal · ${x.meal.min || '<1'} min</span><h3>${name}</h3><ul>${Object.entries(x.items).map(([k, g]) => `<li>${L.portion(k, g)}</li>`).join('')}</ul>${l ? '' : `<p class="mut">${x.meal.how}</p>
  ${foodSlot === x.id ? foodForm(x.id) : `<details><summary>Aanpassen</summary><div class="acts"><button data-act="swap" data-v="${x.id}">Ander gerecht</button>${viewDay > today ? '' : `<button data-act="foodform" data-v="${x.id}">Ik at iets anders</button><button data-act="skip" data-v="${x.id}">Overslaan</button>`}<button data-act="dislike" data-v="${x.id}">Lust ik niet</button></div></details>`}`}</div>
  ${viewDay > today ? '' : `<button class="check" aria-pressed="${!!l}" aria-label="${esc(name)} gegeten" data-act="eat" data-v="${x.id}" data-d="${viewDay}">✓</button>`}</div>`;
}
function vFood() {
  const m = L.dayMenu(S, viewDay, today), changed = m.extra.length || m.meals.some((x) => x.log && x.log.t !== 'eaten');
  return `<h1>Eten</h1><div class="row"><button data-act="day" data-v="-1" aria-label="Vorige dag" ${viewDay <= L.addDays(today, -7) ? 'disabled' : ''}>‹</button><b>${viewDay === today ? 'Vandaag' : cap(nice(viewDay, { weekday: 'long', day: 'numeric', month: 'short' }))}</b><button data-act="day" data-v="1" aria-label="Volgende dag" ${viewDay >= L.addDays(today, 13) ? 'disabled' : ''}>›</button></div>
  <div class="card stats"><div><b>${num(m.total[0], 0)}</b><span>kcal (doel ${num(m.target.kcal, 0)})</span></div><div><b>${num(m.total[1], 0)} g</b><span>eiwit (min. ${m.target.protein})</span></div><div><b>${num(m.total[2], 0)} g</b><span>koolhydraten</span></div></div>
  ${changed && viewDay === today ? `<div class="card soft"><p>De porties van je volgende maaltijden zijn aangepast.</p>${shortText(m)}</div>` : ''}
  <div class="card">${m.meals.map(mealRow).join('')}${m.extra.map((x, i) => `<div class="meal done"><div><span class="mut">Extra · ${num(x.n[0], 0)} kcal</span><h3>${esc(x.name)}</h3></div><button class="link" data-act="delextra" data-v="${i}">Wis</button></div>`).join('')}</div>
  ${viewDay > today ? '' : foodSlot === 'extra' ? `<div class="card">${foodForm('extra')}</div>` : '<button class="full" data-act="foodform" data-v="extra">Iets extra gegeten</button>'}
  <button class="pri full" data-act="tab" data-v="winkel">Boodschappenlijst</button>
  <p class="mut">Elk avondgerecht staat normaal twee dagen na elkaar: kook dubbel en bewaar de rest gekoeld. Voedingswaarden zijn schattingen.</p>`;
}
function vShop() {
  if (!S.shop.from || S.shop.from < L.addDays(today, -6)) { S.shop = { from: today, done: {} }; save(); }
  const t = L.shopping(S, S.shop.from, today), g = {};
  for (const [k, v] of Object.entries(t)) (g[FOODS[k].group] ||= []).push([k, v]);
  return `<button class="link" data-act="tab" data-v="eten">‹ Eten</button><h1>Boodschappen</h1><p class="mut">Voor 7 dagen, vanaf ${nice(S.shop.from)}.</p>
  ${Object.entries(g).sort().map(([n, l]) => `<h2>${n}</h2><div class="card">${l.map(([k, v]) => `<label class="shop"><input type="checkbox" data-shop="${k}" ${S.shop.done[k] ? 'checked' : ''}><span>${L.portion(k, FOODS[k].unit ? v : Math.ceil(v / 50) * 50)}</span></label>`).join('')}</div>`).join('')}
  <button class="full" data-act="newshop">Nieuwe lijst vanaf vandaag</button>`;
}

// ---------- training ----------
function vTraining() {
  const t = L.typeFor(S, today), mon = L.monday(today), days = Array.from({ length: 7 }, (_, i) => L.addDays(mon, i));
  let body = trainingCard(today, true);
  if (t === 'K') {
    const p = L.strengthPlan(S, today, today), ses = S.sessions[today];
    body += p.ex.map((e) => {
      const saved = ses?.sets[e.id] || [], n = Math.max(e.sets, saved.length);
      return `<div class="card"><h3>${e.name}</h3>${drawing(e)}<p>${e.sets} × ${e.lo}–${e.hi}${e.unit ? ' seconden' : ''}${e.kg !== null ? ` met ${num(e.kg)} kg` : ''}</p><p class="mut">${e.tip}</p>
      ${Array.from({ length: n }, (_, i) => { const v = saved[i] || {}; return `<div class="set ${e.unit || e.bw ? 's' : ''}" data-ex="${e.id}" data-i="${i}"><span class="mut">${i + 1}</span>${e.unit || e.bw ? '' : `<input name="kg" inputmode="decimal" placeholder="kg" aria-label="Kilo’s set ${i + 1}" value="${v.kg ?? saved[i - 1]?.kg ?? e.kg ?? ''}">`}<input name="reps" inputmode="numeric" placeholder="${e.unit ? 'seconden' : 'keer'}" aria-label="${e.unit ? 'Seconden' : 'Herhalingen'} set ${i + 1}" value="${v.reps ?? ''}"><button class="check" data-act="set" aria-pressed="${!!v.reps}" aria-label="Set ${i + 1} klaar">✓</button></div>`; }).join('')}
      <details><summary>Uitvoering</summary><p>${e.cue}</p><p><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.name} uitleg techniek`)}" target="_blank" rel="noopener">Zoek een video</a></p></details><details><summary>Oefening wisselen</summary><p class="mut">Toestel bezet? Kies “Vandaag”. Voelt een oefening niet goed? Kies “Voortaan”.</p>${[WORKOUTS[p.w].ex.find((x) => x.id === e.base), ...ALTS[e.base]].filter((x) => x.id !== e.id).map((x) => `<div class="alt"><span>${x.name}</span><button data-act="exswap" data-v="${x.id}" data-b="${e.base}">Vandaag</button><button data-act="exswap" data-v="${x.id}" data-b="${e.base}" data-always="1">Voortaan</button></div>`).join('')}</details></div>`;
    }).join('') + `<button class="pri full" data-act="finish">${ses?.done ? 'Wijzigingen bewaren' : 'Training afronden'}</button>`;
  }
  return `<h1>Training</h1>${t === 'K' ? '<p class="mut">Warm 5 minuten op en doe per oefening eerst een lichte set. Rust 90 seconden tussen sets.</p>' : ''}${body}
  <label>Vandaag liever iets anders?<select data-override>${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
  <h2>Deze week</h2><div class="card">${days.map((d, i) => { const y = L.typeFor(S, d), ok = y === 'K' ? S.sessions[d]?.done : y !== 'R' && L.runOn(S, d).length; return `<div class="day ${d === today ? 'now' : ''}"><b>${DAYS[i]}</b><span>${y === 'K' ? WORKOUTS[L.workoutFor(S, d, today)].name : y === 'R' ? 'Rust' : `${L.runPlan(S, d, y).title}, ${num(L.runPlan(S, d, y).km)} km`}</span><span style="flex:0">${ok ? '✓' : ''}</span></div>`; }).join('')}</div>`;
}

// ---------- voortgang ----------
let pts = [];
function chart() {
  const p = S.profile, list = [...S.weights].sort((a, b) => (a.d < b.d ? -1 : 1));
  const W = 340, H = 190, l = 30, r = 10, t = 12, b = 24, x0 = L.dayNum(list[0].d), xs = list.map((w) => L.dayNum(w.d)), x1 = Math.max(xs.at(-1), x0 + 28);
  const y0w = list[0].kg, goal = (n) => y0w + (p.goalWeight - y0w) * Math.min(1, (n - x0) / Math.max(1, L.dayNum(p.goalDate) - x0));
  const v = [...list.map((w) => w.kg), goal(x1)], lo = Math.floor(Math.min(...v) - 0.5), hi = Math.ceil(Math.max(...v) + 0.5);
  const X = (n) => l + (W - l - r) * (n - x0) / (x1 - x0), Y = (k) => t + (H - t - b) * (1 - (k - lo) / (hi - lo)), step = Math.max(1, Math.ceil((hi - lo) / 4));
  pts = list.map((w, i) => ({ x: X(xs[i]), y: Y(w.kg), ...w }));
  const grid = []; for (let k = lo; k <= hi; k += step) grid.push(`<line x1="${l}" x2="${W - r}" y1="${Y(k)}" y2="${Y(k)}" stroke="var(--grid)"/><text x="${l - 6}" y="${Y(k) + 4}" text-anchor="end">${k}</text>`);
  const f = (n) => nice(new Date(n * 864e5).toISOString().slice(0, 10), { day: 'numeric', month: 'short' });
  return `<p class="mut" id="tip">Gewicht in kg. Stippellijn: je doel.</p><svg class="chart" id="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gewicht in kg tegenover je doel">${grid.join('')}
  <text x="${l}" y="${H - 5}">${f(x0)}</text><text x="${W - r}" y="${H - 5}" text-anchor="end">${f(x1)}</text>
  <line x1="${X(x0)}" y1="${Y(y0w)}" x2="${X(x1)}" y2="${Y(goal(x1))}" stroke="var(--mut)" stroke-width="1.5" stroke-dasharray="4 4"/>
  <polyline points="${pts.map((q) => `${q.x},${q.y}`).join(' ')}" fill="none" stroke="var(--series)" stroke-width="2" stroke-linejoin="round"/>
  <circle id="dot" cx="${pts.at(-1).x}" cy="${pts.at(-1).y}" r="4.5" fill="var(--series)" stroke="var(--card)" stroke-width="2"/></svg>
  <details><summary>Alle metingen</summary><table><tr><th>Datum</th><th>Gewicht</th><th></th></tr>${[...list].reverse().map((w) => `<tr><td>${nice(w.d, { day: 'numeric', month: 'short', year: 'numeric' })}</td><td>${num(w.kg)} kg</td><td><button class="link" data-act="delw" data-v="${w.d}">Wis</button></td></tr>`).join('')}</table></details>`;
}
function goals() {
  const f = L.forecast(S, today), last = f.marks.at(-1), long = { day: 'numeric', month: 'long', year: 'numeric' };
  const txt = last.hit ? `Je hebt ${num(last.kg)} kg bereikt. Knap gedaan.` : last.eta ? `In dit tempo weeg je ${num(last.kg)} kg op ${nice(last.eta, long)}.` : f.rate === null ? 'Weeg je twee weken lang minstens 3 keer per week, dan verschijnt hier je voorspelling.' : 'Je gewicht stijgt nu niet snel genoeg voor een voorspelling.';
  return `<h2>Mijlpalen</h2><div class="card"><p>${txt}</p><table><tr><th>Doel</th><th>Datum</th></tr>${f.marks.map((m) => `<tr><td>${num(m.kg)} kg</td><td>${m.hit ? `✓ ${nice(m.hit, long)}` : m.eta ? `rond ${nice(m.eta, long)}` : '–'}</td></tr>`).join('')}</table></div>`;
}
function vProgress() {
  const t = L.targets(S, today), tr = L.trend(S.weights, today, 'kg'), w = L.week(S, today), prev = L.week(S, L.addDays(today, -7)), wa = [...S.waists].sort((a, b) => (a.d < b.d ? -1 : 1));
  const lifts = allEx().filter((e) => !e.unit && !e.bw).map((e) => { const h = Object.keys(S.sessions).sort().filter((d) => S.sessions[d].done).map((d) => Math.max(0, ...(S.sessions[d].sets[e.id] || []).filter((s) => s.reps).map((s) => s.kg || 0))).filter(Boolean); return h.length ? { n: e.name, a: h[0], b: Math.max(...h) } : null; }).filter(Boolean);
  const km = (x) => num(x.runs.reduce((s, r) => s + r.km, 0));
  return `<h1>Voortgang</h1><div class="card stats"><div><b>${num(t.weight)} kg</b><span>gemiddelde 7 dagen</span></div><div><b>${num(Math.max(0, S.profile.goalWeight - t.weight))} kg</b><span>te gaan</span></div><div><b>${tr === null ? '–' : `${tr > 0 ? '+' : ''}${num(tr, 2)}`}</b><span>kg per week, doel ${num(t.rate, 2)}</span></div></div>
  <div class="card">${chart()}</div>
  ${goals()}
  <h2>Weekoverzicht</h2><div class="card"><table><tr><th></th><th>Deze week</th><th>Vorige week</th></tr><tr><td>Kracht</td><td>${w.strength} van ${w.strengthPlan}</td><td>${prev.strength}</td></tr><tr><td>Lopen</td><td>${w.runs.length} van ${w.runPlan}, ${km(w)} km</td><td>${prev.runs.length}, ${km(prev)} km</td></tr><tr><td>Slaap per nacht</td><td>${w.sleep ? L.hm(w.sleep) : '–'}</td><td>${prev.sleep ? L.hm(prev.sleep) : '–'}</td></tr></table></div>
  <h2>Buikomtrek</h2><div class="card"><p class="mut">${wa.length ? `Laatste: ${num(wa.at(-1).cm)} cm${wa.length > 1 ? `, ${num(wa.at(-1).cm - wa[0].cm)} cm verschil met de start` : ''}.` : 'Meet elke twee weken ter hoogte van je navel. Zo zie je of je vooral spieren of vet bijkomt.'}</p><form data-form="waist" class="row"><input name="cm" inputmode="decimal" required placeholder="cm" aria-label="Buikomtrek in cm"><button>Bewaar</button></form></div>
  <h2>Kracht</h2><div class="card">${lifts.length ? `<table><tr><th>Oefening</th><th>Start</th><th>Beste</th></tr>${lifts.map((x) => `<tr><td>${x.n}</td><td>${num(x.a)} kg</td><td>${num(x.b)} kg</td></tr>`).join('')}</table>` : '<p class="mut">Verschijnt na je eerste krachttraining.</p>'}</div>
  <h2>Loopjes</h2><div class="card">${S.runs.length ? `<table><tr><th>Datum</th><th>Afstand</th><th>Tempo</th><th></th></tr>${[...S.runs].reverse().slice(0, 12).map((r) => `<tr><td>${nice(r.d, { day: 'numeric', month: 'short' })}</td><td>${num(r.km, 2)} km</td><td>${L.fmtPace(r.min / r.km)}</td><td>${r.src === 'garmin' ? 'Garmin' : `<button class="link" data-act="delrun" data-v="${esc(r.id)}">Wis</button>`}</td></tr>`).join('')}</table>` : '<p class="mut">Nog geen loopjes.</p>'}</div>`;
}

// ---------- meer ----------
function vMore() {
  const y = S.sync, url = y.url || L.defaultUrl(location);
  return `<h1>Meer</h1><h2>Garmin</h2><div class="card">${y.key ? `<h3>${y.status === 'ok' ? 'Verbonden' : 'Nog niet verbonden'}</h3><p class="mut">${y.at ? `Garmin-gegevens van ${esc(new Date(y.at).toLocaleString('nl-BE', { dateStyle: 'medium', timeStyle: 'short' }))}. ` : ''}${y.status && y.status !== 'ok' ? esc(y.status) : ''}</p><button class="pri full" data-act="sync">Nu ophalen</button><button class="full" data-act="copykey">Kopieer sleutel</button>
  <details><summary>Instellingen</summary><form data-form="sync"><label>Adres van de gegevens<input name="url" value="${esc(url)}" autocapitalize="off"></label><label>Sleutel<input name="key" value="${esc(y.key)}" autocapitalize="off" autocomplete="off"></label><button class="full">Bewaren</button></form></details>`
    : '<p>Slaap en loopjes komen automatisch binnen zodra de koppeling is ingesteld. Maak eerst een sleutel: daarmee worden je gegevens versleuteld, zodat alleen deze app ze kan lezen.</p><button class="pri full" data-act="makekey">Maak sleutel</button>'}</div>
  <h2>Herinneringen</h2><div class="card"><p class="mut">Je krijgt meldingen via de Agenda van je iPhone, ook als deze app dicht is.</p><button class="full" data-act="tab" data-v="herinner">Herinneringen instellen</button></div>
  ${S.dislikes.length ? `<h2>Gerechten die je niet lust</h2><div class="card">${S.dislikes.map((n) => `<div class="row"><span>${esc(n)}</span><button class="link" data-act="like" data-v="${esc(n)}">Terugzetten</button></div>`).join('')}</div>` : ''}
  <h2>Back-up</h2><div class="card"><p class="mut">Doe dit maandelijks. Verwijder je de app, dan zijn je gegevens weg. In de back-up zit ook je Garmin-sleutel, dus deel hem niet.</p><button class="full" data-act="backup">Back-up maken</button><button class="full" data-act="restore">Back-up terugzetten</button></div>
  <h2>Profiel</h2><div class="card"><p class="mut">Verbruik ongeveer ${num(L.targets(S, today).maintenance, 0)} kcal, doel ${num(L.targets(S, today).kcal, 0)} kcal per dag${S.kcalAdj ? ` (${S.kcalAdj > 0 ? '+' : ''}${S.kcalAdj} bijgestuurd)` : ''}.</p><button class="full" data-act="profile">Profiel en week aanpassen</button></div>
  <p class="mut">Deze app vervangt geen arts. Stop bij scherpe pijn, duizeligheid of pijn op de borst en vraag medisch advies.</p>`;
}

function vRemind() {
  const r = S.reminders || L.defaultReminders(), c = (n, l) => `<label class="shop"><input type="checkbox" name="${n}" ${r[n] ? 'checked' : ''}><span>${l}</span></label>`, t = (n, l) => `<label>${l}<input type="time" name="t_${n}" required value="${r.times[n]}"></label>`;
  return `<button class="link" data-act="tab" data-v="meer">‹ Meer</button><h1>Herinneringen</h1><form data-form="remind"><div class="card">${c('meals', 'Maaltijden')}<div class="two">${SLOTS.map((x) => t(x.id, x.id === 'snack1' ? 'Tussendoor (voormiddag)' : x.id === 'snack2' ? 'Tussendoor (namiddag)' : x.label)).join('')}</div></div>
  <div class="card">${c('training', 'Trainingen')}<div class="two">${t('training', 'Uur')}</div></div><div class="card">${c('weigh', 'Wegen op maandag, woensdag en vrijdag')}<div class="two">${t('weigh', 'Uur')}</div></div><div class="card">${c('checkin', 'Weekgesprek op zondag en maandelijkse back-up')}<div class="two">${t('checkin', 'Uur')}</div></div>
  <button class="pri full">Zet in mijn agenda</button></form>
  <div class="card"><h3>Zo werkt het</h3><ol><li>Tik op de knop en kies Agenda. Staat die er niet bij? Kies “Bewaar in Bestanden” en open het bestand daar.</li><li>Voeg alles toe aan een nieuwe agenda met de naam Coach.</li></ol><p class="mut">Iets wijzigen? Verwijder eerst de agenda Coach en voeg daarna alles opnieuw toe. Verschoven trainingen staan alleen in deze app.</p></div>`;
}

// ---------- tekenen en acties ----------
const VIEWS = { vandaag: vToday, eten: vFood, winkel: vShop, training: vTraining, voortgang: vProgress, meer: vMore, gesprek: vTalk, herinner: vRemind };
const PARENT = { winkel: 'eten', gesprek: 'vandaag', herinner: 'meer' };
function render(top = false) {
  if (!S.profile) { $('#app').innerHTML = setup(); $('#tabs').hidden = true; return; }
  $('#app').innerHTML = VIEWS[tab]();
  $('#tabs').hidden = false;
  $('#tabs').innerHTML = Object.entries(ICON).map(([k, i]) => `<button data-act="tab" data-v="${k}" ${k === (PARENT[tab] || tab) ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>${cap(k)}</button>`).join('');
  if (top) scrollTo(0, 0);
}
function readSets() {
  const w = L.workoutFor(S, today, today), sets = {};
  if (!$('.set')) return;
  document.querySelectorAll('.set').forEach((r) => {
    const id = r.dataset.ex, reps = parse($('[name=reps]', r).value), k = $('[name=kg]', r);
    (sets[id] ||= []).push({ kg: k ? parse(k.value) : null, reps: reps > 0 ? Math.round(reps) : null });
  });
  S.sessions[today] = { w, done: S.sessions[today]?.done || false, sets: { ...S.sessions[today]?.sets, ...sets } }; save();
}
async function sync(manual) {
  const url = S.sync.url || L.defaultUrl(location);
  if (!S.sync.key || busy) return;
  if (!url) { if (manual) { S.sync.status = 'Het adres van de gegevens ontbreekt.'; save(); render(); } return; }
  busy = true;
  try {
    const r = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
    if (r.status === 404) throw new Error('De eerste synchronisatie op GitHub is nog niet gelukt.');
    if (!r.ok) throw new Error(`Ophalen mislukte (${r.status}).`);
    const text = await r.text();
    let data; try { data = await L.decrypt(text, S.sync.key); } catch { throw new Error('De sleutel past niet bij de gegevens. Controleer COACH_KEY op GitHub.'); }
    const n = L.mergeGarmin(S, data); S.sync.at = data.at || S.sync.at; S.sync.status = data.error || 'ok';
    if (manual || n) toast(n ? `${n} ${n === 1 ? 'loopje' : 'loopjes'} toegevoegd` : data.error ? 'Garmin meldt een probleem' : 'Alles is bijgewerkt');
  } catch (e) {
    if (manual || navigator.onLine) S.sync.status = e instanceof TypeError ? 'Geen verbinding.' : e.message;
    if (manual) toast('Ophalen lukte niet');
  }
  busy = false; save();
  // Niet hertekenen terwijl je iets invult.
  if (!['INPUT', 'SELECT'].includes(document.activeElement?.tagName) && !['training', 'gesprek', 'herinner'].includes(tab) && !foodSlot) render();
}
const day = (d) => (S.meals[d] ||= { swaps: {}, log: {}, extra: [] });
async function shareFile(file) {
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch { return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}
const upsert = (list, d, o) => { const i = list.findIndex((x) => x.d === d); if (i >= 0) list[i] = { d, ...o }; else list.push({ d, ...o }); };

const ACT = {
  tab: (v) => { if (tab === 'gesprek') { talk = null; talkDone = null; } tab = v; foodSlot = null; viewDay = today; render(true); },
  render: () => render(true),
  profile: () => { $('#app').innerHTML = setup(S.profile); scrollTo(0, 0); },
  toggle: (v) => { const e = $(`#${v}`); e.hidden = !e.hidden; },
  day: (v) => { foodSlot = null; viewDay = L.addDays(viewDay, +v); render(); },
  eat: (v, b) => {
    const d = b.dataset.d, log = day(d).log;
    if (log[v]) delete log[v]; else { const m = L.dayMenu(S, d, today).meals.find((x) => x.id === v); log[v] = { t: 'eaten', name: m.meal.name, items: m.items, n: m.n }; }
    save(); render();
  },
  swap: (v) => { day(viewDay).swaps[v] = L.nextMeal(S, viewDay, v); save(); render(); },
  skip: (v) => { day(viewDay).log[v] = { t: 'skip' }; save(); toast('De rest van je dag is aangepast'); render(); },
  unlog: (v) => { delete day(viewDay).log[v]; save(); render(); },
  delextra: (v) => { day(viewDay).extra.splice(+v, 1); save(); render(); },
  foodform: (v) => { foodSlot = v || null; render(); },
  dislike: (v) => { if (L.allowed(S, v).length <= 2) { toast('Houd minstens twee gerechten over per maaltijd'); return; } const n = MEALS[v][L.mealIndex(S, viewDay, v)].name; S.dislikes.push(n); save(); toast('Komt niet meer terug. Terugzetten kan via Meer.'); render(); },
  like: (v) => { S.dislikes = S.dislikes.filter((x) => x !== v); save(); render(); },
  shift: () => { const r = L.reschedule(S, today); if (r) L.applyReschedule(S, r); save(); toast('Je week is aangepast'); render(true); },
  noshift: (v) => { S.missedAsked = v; save(); render(); },
  talkend: () => { const w = L.checkinWeek(S, today); if (Q.some(([id]) => !talk?.[id])) { toast('Beantwoord eerst alle vier de vragen'); return; } talkDone = L.applyCheckin(S, w, talk, today).say; save(); render(true); },
  exswap: (v, b) => { const base = b.dataset.b; readSets(); if (b.dataset.always) { S.exSwap[base] = v; delete S.exToday[today]?.[base]; } else (S.exToday[today] ||= {})[base] = v; save(); toast('Oefening gewisseld'); render(); },
  newshop: () => { S.shop = {}; render(true); },
  adjust: (v) => { S.kcalAdj = Math.max(-600, Math.min(900, S.kcalAdj + +v)); S.lastAdj = today; save(); toast(+v ? 'Je menu is aangepast' : 'We kijken over twee weken opnieuw'); render(); },
  set: (_, b) => {
    const r = b.closest('.set'), reps = $('[name=reps]', r), on = b.getAttribute('aria-pressed') === 'true';
    if (!on && !parse(reps.value)) { reps.focus(); toast('Vul eerst in hoeveel je er deed'); return; }
    if (on) reps.value = '';
    b.setAttribute('aria-pressed', !on); readSets();
    if (!on) { timerEnd = Date.now() + 90e3; tick(); }
  },
  finish: () => {
    readSets(); const s = S.sessions[today];
    if (!Object.values(s.sets).flat().some((x) => x.reps)) { toast('Vul minstens één set in'); return; }
    s.done = true; timerEnd = 0; tick(); save(); toast('Training bewaard'); tab = 'vandaag'; render(true);
  },
  stoptimer: () => { timerEnd = 0; tick(); },
  delw: (v) => { if (S.weights.length < 2) return toast('Bewaar minstens één meting'); if (confirm('Deze meting wissen?')) { S.weights = S.weights.filter((w) => w.d !== v); save(); render(); } },
  delrun: (v) => { if (confirm('Dit loopje wissen?')) { S.runs = S.runs.filter((r) => String(r.id) !== v); save(); render(); } },
  sync: () => sync(true),
  makekey: () => { S.sync.key = L.newKey(); save(); render(); },
  copykey: () => navigator.clipboard.writeText(S.sync.key).then(() => toast('Sleutel gekopieerd'), () => toast('Kopiëren lukte niet, open Instellingen')),
  backup: async () => { if (await shareFile(new File([JSON.stringify(S)], `coach-${today}.json`, { type: 'application/json' }))) { S.lastBackup = today; save(); render(); } },
  restore: () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => {
      try { const d = JSON.parse(await i.files[0].text()); if (d.v !== 1 || !d.profile || !Array.isArray(d.weights) || !d.weights.length) throw 0; if (S.profile && !confirm('Dit vervangt alles wat nu in de app staat. Doorgaan?')) return; S = { ...L.newState(), ...d }; corrupt = false; save(); tab = 'vandaag'; render(true); toast('Back-up teruggezet'); } catch { toast('Dit is geen geldige back-up'); }
    };
    i.click();
  },
};
const range = (v, a, b, t) => { if (v === null || v < a || v > b) { toast(t); return false; } return true; };
const FORM = {
  food: (f, el) => {
    const slot = el.dataset.slot, own = f.get('q') === 'x', q = own ? null : QUICK[+f.get('q')], k = own ? parse(f.get('kcal')) : q[1], pr = own ? parse(f.get('prot')) || 0 : q[2], x = own ? 1 : +f.get('p');
    if (!range(k, 10, 4000, 'Controleer de calorieën') || !range(pr, 0, 300, 'Controleer het eiwit')) return;
    const fat = k * 0.35 / 9, e = { t: 'other', name: own ? 'Eigen maaltijd' : q[0], n: [k, pr, Math.max(0, (k * 0.65 - pr * 4) / 4), fat].map((y) => Math.round(y * x)) };
    if (slot === 'extra') day(viewDay).extra.push(e); else day(viewDay).log[slot] = e;
    foodSlot = null; save(); toast('Bewaard'); render();
  },
  remind: (f) => {
    const r = { times: {} }; for (const n of ['meals', 'training', 'weigh', 'checkin']) r[n] = f.has(n);
    for (const n of Object.keys(L.defaultReminders().times)) r.times[n] = f.get(`t_${n}`);
    if (!r.meals && !r.training && !r.weigh && !r.checkin) { toast('Kies minstens één herinnering'); return; }
    S.reminders = r; save(); shareFile(new File([L.calendar(S, r, today)], 'coach.ics', { type: 'text/calendar' }));
  },
  profile: (f) => {
    const g = (n) => parse(f.get(n)), pt = String(f.get('pace')).trim().split(/[:.,]/), pace = +pt[0] + (pt[1] ? +pt[1].padEnd(2, '0') / 60 : 0);
    const p = { ...S.profile, age: g('age'), sex: f.get('sex'), height: g('height'), goalWeight: g('goalWeight'), goalDate: f.get('goalDate'), baseRun: g('baseRun'), maxRun: g('maxRun'), pace, week: DAYS.map((_, i) => f.get(`d${i}`)) };
    if (!S.profile) { p.weight = g('weight'); p.start = today; if (!range(p.weight, 35, 250, 'Controleer je gewicht')) return; }
    if (!(range(p.age, 18, 90, 'Deze app is voor volwassenen: controleer je leeftijd') && range(p.height, 130, 230, 'Controleer je lengte') && range(p.goalWeight, 35, 250, 'Controleer je streefgewicht') && range(p.baseRun, 1, 42, 'Controleer je loopafstand') && range(p.maxRun, p.baseRun, 42, 'De langste loop moet minstens je huidige afstand zijn') && range(Number.isFinite(pace) ? pace : null, 3, 12, 'Schrijf je tempo als 6:00'))) return;
    const bmi = p.goalWeight / (p.height / 100) ** 2; if (!range(bmi, 18.5, 30, 'Dit streefgewicht is niet gezond voor je lengte')) return;
    if (!S.profile) upsert(S.weights, today, { kg: p.weight });
    S.profile = p; save(); navigator.storage?.persist?.(); tab = 'vandaag'; render(true);
  },
  weight: (f) => { const kg = parse(f.get('kg')), c = L.currentWeight(S); if (!range(kg, 35, 250, 'Controleer je gewicht')) return; if (Math.abs(kg - c) > 4 && !confirm(`${num(kg)} kg wijkt sterk af van je laatste gewicht. Klopt dat?`)) return; upsert(S.weights, today, { kg }); save(); toast('Gewicht bewaard'); render(); },
  waist: (f) => { const cm = parse(f.get('cm')); if (!range(cm, 45, 200, 'Controleer je buikomtrek')) return; upsert(S.waists, today, { cm }); save(); toast('Buikomtrek bewaard'); render(); },
  sleep: (f) => { const v = String(f.get('h')).trim(), m = v.match(/^(\d+):(\d+)$/), h = m ? +m[1] + m[2] / 60 : parse(v); if (!range(h, 1, 16, 'Vul het aantal uren in, bv. 7,5')) return; S.sleep[today] = { h, src: 'zelf' }; save(); render(); },
  run: (f, el) => { const km = parse(f.get('km')), min = parse(f.get('min')); if (!range(km, 0.5, 60, 'Controleer de afstand') || !range(min / km, 2.5, 15, 'Controleer de tijd')) return; S.runs.push({ id: `m${Date.now()}`, d: el.dataset.d, km, min, src: 'zelf' }); S.runs.sort((a, b) => (a.d < b.d ? -1 : 1)); save(); toast('Loop bewaard'); render(); },
  sync: (f) => { S.sync.url = f.get('url').trim(); S.sync.key = f.get('key').trim(); save(); document.activeElement?.blur(); sync(true); },
};
let tickT;
function tick() {
  clearTimeout(tickT); const e = $('#timer'), left = Math.ceil((timerEnd - Date.now()) / 1000);
  if (!timerEnd || left < -20) { e.hidden = true; return; }
  if (e.hidden || !$('b', e)) e.innerHTML = '<span>Rust</span><b></b><button data-act="stoptimer">Sluit</button>';
  $('b', e).textContent = left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Volgende set';
  e.hidden = false; tickT = setTimeout(tick, 500);
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act](b.dataset.v, b); });
document.addEventListener('submit', (e) => { const f = e.target.closest('[data-form]'); if (f) { e.preventDefault(); FORM[f.dataset.form](new FormData(f), f); } });
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.shop) { S.shop.done[t.dataset.shop] = t.checked; save(); }
  if (t.dataset.talk) (talk ||= {})[t.dataset.talk] = t.value;
  if (t.name === 'q' && t.closest('[data-form=food]')) { const f = t.closest('form'), own = t.value === 'x'; $('[data-own]', f).hidden = !own; f.elements.p.closest('label').hidden = own; }
  if ('override' in t.dataset) { S.overrides[today] = t.value; save(); t.blur(); render(true); }
  if (t.closest('.set')) { const r = t.closest('.set'); if (t.name === 'reps' && !parse(t.value)) $('.check', r).setAttribute('aria-pressed', false); readSets(); }
});
const hover = (e) => {
  const c = e.target.closest?.('#chart'); if (!c || !pts.length) return;
  const b = c.getBoundingClientRect(), x = (e.clientX - b.left) * 340 / b.width, q = pts.reduce((a, p) => (Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a));
  $('#dot').setAttribute('cx', q.x); $('#dot').setAttribute('cy', q.y); $('#tip').textContent = `${nice(q.d, { day: 'numeric', month: 'long' })}: ${num(q.kg)} kg`;
};
document.addEventListener('pointermove', hover); document.addEventListener('pointerdown', hover);
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; const n = L.iso(); if (n !== today) { today = n; viewDay = n; render(true); } sync(); });

render(); sync();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
