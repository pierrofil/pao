/* PAO v3.20 — la barre se charge dans l’ordre : on ajoute des disques d’une série à l’autre, on n’en enlève pas pour en remettre d’autres */
'use strict';

/* Une « pile » = les disques d’un côté, du plus près au plus loin des mains, du plus lourd au plus léger (comme en compétition : IPF 2026, le plus lourd à l’intérieur).
   On ne peut enlever que ce qui est au bout. Tout ce qui n’est pas cette règle (coûts, seuils) est un choix de l’appli. */
const isBar = (ex, p) => !!ex && ex.id !== 'landmine' /* un seul bout chargé */ && ex.load === 'barre' && loadType(ex, p) === 'barre';
const barKg = p => (p.plates && p.plates.bar) || 20;
const pileKg = (S, p) => Math.round((barKg(p) + 2 * S.reduce((a, b) => a + b, 0)) * 100) / 100;
const sameKg = (a, b) => Math.abs(a - b) < 0.01;
const PILES = new Map(), plList = p => [...new Set((p.plates && p.plates.list && p.plates.list.length ? p.plates.list : [25, 20, 15, 10, 5, 2.5, 1.25]))].sort((a, b) => b - a);
/* toutes les piles qui font exactement ce poids par côté, avec `max` disques au plus */
function pileSearch(side, list, max) {
  const U = list.map(x => Math.round(x * 100)), out = [], go = (i, left, S) => {
    if (!left) { out.push(S); return; } if (i >= U.length || S.length >= max || U[i] * (max - S.length) < left || out.length > 3000) return;
    for (let n = Math.min(Math.floor(left / U[i]), max - S.length); n >= 0; n--) go(i + 1, left - n * U[i], n ? S.concat(Array(n).fill(list[i])) : S);
  };
  go(0, Math.round(side * 100), []); return out;
}
/* le calcul d’avant prenait toujours le plus gros disque possible : avec des 1,25 et des 0,5, il disait « impossible » pour 23 kg (1 + 0,5 par côté) */
platesFor = (base => function (target, profile) {
  const r = base(target, profile); if (r.ok || target < barKg(profile)) return r;
  const o = pileSearch((target - barKg(profile)) / 2, plList(profile), r.side.length + 3); return o.length ? { ok: true, side: o.reduce((a, b) => (b.length < a.length ? b : a)), rest: 0 } : r;
})(platesFor);
/* toutes les façons de charger ce poids, avec 2 disques de plus au maximum que la plus courte ; poids impossible : au plus près en dessous */
function piles(kg, p) {
  const g = platesFor(kg, p); if (!g.side.length) return [[]]; const list = plList(p), key = pileKg(g.side, p) + '|' + barKg(p) + '|' + list; if (PILES.has(key)) return PILES.get(key);
  const out = pileSearch(g.side.reduce((a, b) => a + b, 0), list, g.side.length + 2); if (!out.length) out.push(g.side); if (PILES.size > 400) PILES.clear(); PILES.set(key, out); return out;
}
const pileCost = S => S.length * 0.25 + S.reduce((a, x, i) => a + (i > 1 && S[i - 2] === x ? (x <= 2.5 ? 2 : 1) : 0), 0); // peu de disques, et pas plus de 2 pareils par côté si possible
const keepN = (A1, B1) => { let k = 0; while (k < A1.length && k < B1.length && A1[k] === B1[k]) k++; return k; };
const moveCost = (A1, B1) => { const k = keepN(A1, B1); return (A1.length - k) * 3 + (B1.length - k); }; // enlever coûte bien plus qu’ajouter
/* suite de poids → suite de piles la moins fatigante à charger, en partant de ce qui est déjà sur la barre */
function pilePath(loads, from, p) {
  let L = [{ S: from || [], c: 0, up: null }];
  loads.forEach(kg => { L = piles(kg, p).map(S => { let b = null; for (const o of L) { const c = o.c + moveCost(o.S, S) + pileCost(S); if (!b || c < b.c - 1e-9) b = { S, c, up: o }; } return b; }); });
  let b = L.reduce((x, y) => (y.c < x.c - 1e-9 ? y : x)); const out = []; while (b.up) { out.unshift(b.S); b = b.up; } return out;
}

/* ================= Échauffement : les paliers sont des étapes du chargement ================= */
/* Pour la charge de travail, on choisit les disques dont les étapes tombent au plus près des paliers réglés (40, 60, 80 %).
   Le palier du haut compte le plus : 6 reps à 80 % de la charge de travail préparent mieux que 40 % seul (Ribeiro 2020). Deux paliers sur la même étape n’en font qu’un. */
function barWarm(kg, p, T, withBar, floor) {
  const bar = barKg(p), top = Math.max(...T.map(t => t[0])), lim = Math.min(0.96, top + 0.1); let best = null;
  for (const S of piles(kg, p)) {
    const R = []; let s = 0; S.slice(0, -1).forEach(x => { s += x; const w = bar + 2 * s; if (w / kg <= lim + 1e-9) R.push(w); }); const W = [...new Set(R)], G = new Map(); let c = S.length * 0.8 + pileCost(S) - S.length * 0.25 + (floor && S[0] < 20 && (kg - bar) / 2 >= 20 ? 2 : 0);
    T.forEach(([t, r]) => { const o = (withBar ? [bar] : []).concat(W); let w = null; o.forEach(x => { if (w === null || Math.abs(x / kg - t) < Math.abs(w / kg - t) - 1e-9) w = x; }); const d = w === null ? 1 : Math.abs(w / kg - t); c += Math.min(1, (d / 0.12) ** 2) * (t >= 0.75 || t === top ? 3 : 1); if (w !== null && w !== bar) { const g = G.get(w); if (!g || d < g.d) G.set(w, { r: g && w / kg <= 0.7 ? Math.max(g.r, r) : r, d }); else if (w / kg <= 0.7) g.r = Math.max(g.r, r); } });
    const Q = [bar, ...[...G.keys()].sort((a, b) => a - b), kg]; Q.forEach((w, i) => { if (i) c += Math.max(0, (w - Q[i - 1]) / kg - 0.4) * 5; }); if (G.size === 1) G.forEach(g => { g.r = Math.max(3, g.r); }); // pas de saut de plus de 40 % d’un coup si on peut l’éviter
    if (!best || c < best.c - 1e-9) best = { c, S, w: [...G].sort((a, b) => a[0] - b[0]).map(([w, g]) => ({ kg: w, reps: g.r })) };
  }
  return best;
}
const barGrow = () => !(DB.settings.warm && DB.settings.warm.grow === false);
warmupSets = (base => function (kg, ex, profile, presc) {
  const o = base(kg, ex, profile, presc); if (!o.length || !isBar(ex, profile) || !barGrow()) return o;
  const bar = barKg(profile), wb = o[0].kg === bar, cfg = DB.settings.warm, T = (cfg && cfg.steps && cfg.steps.length ? cfg.steps.map(([a, r]) => [a / 100, r]) : [[0.4, 5], [0.6, 3], [0.8, 2]]).filter(t => t[0] > 0 && t[0] < 1);
  if ((!cfg || cfg.heavy !== false) && presc && presc.rpe >= 8.5 && presc.rTarget <= 5 && !T.some(t => t[0] >= 0.9)) T.push([0.9, 1]); if (!T.length) return o;
  const b = barWarm(kg, profile, T, wb, ex.id === 'sdt' || ex.id === 'sdt_sumo'); return (wb ? [o[0]] : []).concat(b.w);
})(warmupSets);

/* ================= Pendant la séance ================= */
/* e.onBar : ce qui est sur la barre après la dernière série validée (le temps de la séance seulement) */
function barAt(e, si, kg, p) {
  const v = [kg || num((e.sets[si] || {}).kg)]; if (!(v[0] > 0)) return null;
  if ((e.sets[si] || {}).type === 'warm') for (let k = si + 1; k < e.sets.length; k++) { const x = e.sets[k]; if (x.done || !(num(x.kg) > 0)) continue; v.push(num(x.kg)); if (x.type !== 'warm') break; }
  return pilePath(v, e.onBar || [], p)[0];
}
setDone = (base => function (ei, si) { const e = DB.draft.exercises[ei], x = e.sets[si], p = P(); if (x && !x.done && isBar(EX[e.ex], p) && num(x.kg) > 0) e.onBar = barAt(e, si, 0, p); base(ei, si); })(setDone);
/* charge suivante, après une série notée : à charge proche, on choisit celle qui touche le moins aux disques ; petit écart = on garde la barre */
function barNext(e, x, next, p) {
  const ex = EX[e.ex], ps = e.presc; if (!isBar(ex, p) || !barGrow()) return next; const bar = barKg(p), on = e.onBar || [];
  const raw = x.rpe && ps.rpe ? loadFor(e1rm(x.kg, x.reps, x.rpe) / tempoFactor(x.tempo), ps.rTarget, ps.rpe) * tempoFactor(e.tempo) : next, st = stepFor('barre', p), at = pileKg(on, p); if (!(raw > 0)) return next;
  const C = new Set([next]); for (let w = bar; w <= raw * 1.035 + 1e-9; w += st) if (w >= raw * 0.93) C.add(Math.round(w * 100) / 100); if (sameKg(at, x.kg) && at >= raw * 0.93 && at <= raw * 1.035 + 1e-9) C.add(at);
  let best = null; C.forEach(w => { if (w < bar) return; const d = (w - raw) / raw / 0.03, S = pilePath([w], on, p)[0], c = moveCostEven(on, S) + d * d * (d > 0 ? 2.5 : 1); if (!best || c < best.c - 1e-9) best = { w, c }; }); return best ? best.w : next;
}
const moveCostEven = (A1, B1) => { const k = keepN(A1, B1); return (A1.length - k) * 1.5 + (B1.length - k) * 0.4; }; // en séance : ajouter ne gêne presque pas
/* série dégressive : on enlève des disques au bout, sans rien remettre, si ça tombe entre −12 et −35 % */
function barDrop(kg, e, ex, p) {
  const to = roundLoad(kg * 0.8, ex, p); if (!isBar(ex, p) || !barGrow()) return to; const S = e.onBar && sameKg(pileKg(e.onBar, p), kg) ? e.onBar : pilePath([kg], [], p)[0];
  const o = S.map((_, i) => pileKg(S.slice(0, i), p)).filter(w => w / kg >= 0.65 && w / kg <= 0.88); return o.length ? o.reduce((a, b) => Math.abs(b - kg * 0.8) < Math.abs(a - kg * 0.8) ? b : a) : to;
}

/* ================= Ce qu’on lit : quoi ajouter, quoi enlever ================= */
const plTxt = l => [...new Set(l)].map(x => { const n = l.filter(y => y === x).length; return (n > 1 ? n + ' × ' : '') + fmt(x); }).join(' + ');
function moveTxt(A1, B1) {
  const k = keepN(A1, B1), out = A1.slice(k), add = B1.slice(k); if (!A1.length) return ''; if (!out.length && !add.length) return '✓ Même barre, rien à changer';
  return !out.length ? `+ Ajoute ${plTxt(add)} de chaque côté` : !add.length ? `− Enlève ${plTxt(out)} de chaque côté` : `Enlève ${plTxt(out)}, puis mets ${plTxt(add)} de chaque côté`;
}
/* ligne sous la série : même texte qu’avant, avec les disques dans l’ordre de chargement et ce qui change */
function barLine(ei, si, kg) {
  const e = DB.draft && DB.draft.exercises[ei], x = e && e.sets[si], p = P(), ex = e && EX[e.ex]; if (!x || !(kg > 0) || !isBar(ex, p)) return '';
  const S = kg < barKg(p) ? null : barAt(e, si, kg, p), h = platesLine(ex, kg, p, S); return S && e.onBar ? `${moveTxt(e.onBar, S) ? `<b class="plm">${moveTxt(e.onBar, S)}</b>` : ''}${h}` : h;
}
/* toute la montée d’un exercice, série par série (menu ⋯ → Disques) */
function barLadder(ei) {
  const e = DB.draft.exercises[ei], p = P(), L = e.sets.map((x, i) => ({ x, i })).filter(o => num(o.x.kg) > 0), f = { ...e, onBar: null }, rows = []; let prev = null;
  L.forEach(({ x, i }) => { const S = barAt(f, i, 0, p), t = x.type === 'warm' ? 'Échauffement' : x.type === 'work' ? 'Travail' : 'Dégressive', last = rows[rows.length - 1]; f.onBar = S; if (last && last.t === t && last.kg === x.kg) { last.n++; prev = S; return; } rows.push({ t, kg: x.kg, r: x.reps, n: 1, S, m: moveTxt(prev || [], S) || (S.length ? `Mets ${plTxt(S)} de chaque côté` : 'Barre seule') }); prev = S; });
  openModal(`<h2>Disques : ${esc(EX[e.ex].n)}</h2><p class="small muted">Barre de ${fmt(barKg(p))} kg. Le plus lourd contre la butée, les petits au bout.</p><div class="list">${rows.map(r => `<div class="it"><span><b>${fmt(r.kg)} kg</b> <span class="small muted">${r.n > 1 ? r.n + ' × ' : '× '}${r.r || '?'} · ${r.t}</span><br><span class="small">${r.m}</span></span></div>`).join('')}</div><button class="btn block" data-a="closeModal">OK</button>`);
}
A.platesFor = (base => function (el) { if (el.dataset.e != null && DB.draft) barLadder(+el.dataset.e); else base.call(A, el); })(A.platesFor);
FIND.push({ i: '🏋️', t: 'Échauffement : ajouter des disques sans en enlever', s: 'Montée logique sur la barre', go: ['tool', { v: 'plates' }], w: 'barre disques echauffement palier montee charge progression' });
