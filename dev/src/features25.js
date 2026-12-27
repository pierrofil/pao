/* PAO v3.11 — mode « Vélo et course » : objectifs datés, disponibilités, semaine placée toute seule, idées de séances */
'use strict';

/* p.endu = { on, goals: [{ id, t, d, … }], b0, r0 (km/semaine au départ), lb0, lr0 (plus longue sortie), vb, vr (km/h), d0 (début),
     fx: [{ id, k, d, min, hard, n }] séances fixes, av: [7 × minutes de sport possibles], alt: { jour: parité } une semaine sur deux,
     ht: home trainer, pl: jour préféré du long vélo, ov: { 'date|k': { v, ht, bike, skip } }, ez: { lundi: 1 } semaine allégée, hist: { lundi: { b, r, n } } }
   Rien n’est modifié dans le programme de muscu : couper le mode rend la semaine d’avant. */
Object.assign(SOURCES, {
  rust2011: 'Rüst CA, Knechtle B, Knechtle P, Rosemann T, Lepers R (2011). Personal best times in an Olympic distance triathlon and in a marathon predict Ironman race time in recreational male triathletes. Open Access J Sports Med 2:121-129.',
  lalonde2020: 'Lalonde F et al. (2020). Preparation for an Half-Ironman Triathlon amongst Amateur Athletes: Finishing Rate and Physiological Adaptation. Int J Exerc Sci 13(6):766-777.',
  frandsen2025: 'Schuster Brandt Frandsen J et al. (2025). How much running is too much? Identifying high-risk running sessions in a 5200-person cohort study. Br J Sports Med 59(17):1203-1210.',
  fokkema2020: 'Fokkema T et al. (2020). Training for a (half-)marathon: training volume and longest endurance run related to performance and running injuries. Scand J Med Sci Sports 30.',
  wang2023: 'Wang Z, Wang YT, Gao W, Zhong Y (2023). Effects of tapering on performance in endurance athletes: a systematic review and meta-analysis. PLoS One 18(5):e0282838.',
  munoz2014: 'Muñoz I et al. (2014). Training-intensity distribution during an Ironman season: relationship with competition performance. Int J Sports Physiol Perform 9(2):332-339.',
});

const EN_T = {
  t24: { i: '🌙', l: 'T24 : triathlon de 24 h', s: '4 h de natation, 12 h de vélo, 8 h de course' },
  stage: { i: '⛰️', l: 'Stage ou voyage à vélo', s: 'Plusieurs jours de suite' },
  cyclo: { i: '🚴', l: 'Cyclosportive', s: 'Une grande sortie' },
  course: { i: '🏃', l: 'Course à pied ou trail', s: 'Du 5 km à l’ultra' },
  tri: { i: '🏊', l: 'Triathlon', s: 'S, M, L ou XXL' },
};
const TRI_F = { S: [20, 5, 60, 18], M: [40, 10, 90, 25], L: [90, 21.1, 130, 35], XXL: [180, 42.2, 195, 45] }; // vélo et course de l’épreuve, puis km par semaine visés
const T24_L = { n: 'T24 Luxembourg', d: '2027-05-29', velo: 15, vdp: 190, cap: 4.5, cdp: 48 };
const EN_PH = {
  base: 'On installe le rythme : beaucoup de facile, régulièrement.', constr: 'Les sorties s’allongent petit à petit.', spec: 'Les semaines les plus proches de ton objectif.',
  light: 'Une semaine sur quatre est plus légère : on récupère, et ça compte autant.', affut: 'On réduit les kilomètres, on garde les allures. Côté muscu : charges habituelles, moitié moins de séries.', jour: 'Dors, mange, prépare ton matériel. Pas de VMA cette semaine, juste de quoi garder les jambes éveillées.',
  recup: 'Peu, et facile. J’ai retiré les séances intenses : elles peuvent attendre une semaine.', reprise: 'On reprend doucement.', etape: 'Une épreuve d’étape avant ton grand objectif.', forme: 'Rouler et courir régulièrement, sans date en tête.', forme2: 'Semaine plus légère, pour récupérer.',
};

/* ================= Outils ================= */
const enOn = p => { const e = p && p.endu; return e && e.on && Array.isArray(e.av) ? e : null; };
const enMan = (p, k) => !!enOn(p) && ['course', 'velo', 'natation'].includes(k);
const wkIdx = ws => Math.floor((Date.parse(ws + 'T12:00:00Z') / 864e5 + 3) / 7);
const wkDiff = (a, b) => Math.round(dayDiff(a, b) / 7);
const enAv = (e, ws, i) => { const a = (e.alt || {})[i]; return a != null && Math.abs(wkIdx(ws)) % 2 !== a ? 0 : num(e.av[i]) || 0; };
const hm = m => { m = Math.round(m); return m < 60 ? `${m}\u00a0min` : `${Math.floor(m / 60)}\u00a0h${m % 60 ? '\u00a0' + String(m % 60).padStart(2, '0') : ''}`; };
const r5 = m => Math.max(5, Math.round(m / 5) * 5);
const kmR = v => v >= 20 ? Math.round(v) : Math.round(v * 2) / 2;
const kmF = v => kmR(v).toLocaleString('fr-FR');
const goalEnd = g => g.t === 't24' ? addDaysISO(g.d, 1) : g.t === 'stage' ? addDaysISO(g.d, Math.max(1, num(g.days) || 1) - 1) : g.d;
const goalsOf = e => (e.goals || []).filter(g => EN_T[g.t] && isDay(g.d)).sort((a, b) => a.d.localeCompare(b.d));
const goalName = g => g.n || (g.t === 'tri' ? `Triathlon ${g.f || 'M'}` : g.t === 'course' && num(g.km) ? `Course de ${fmt(num(g.km))} km` : g.t === 'cyclo' && num(g.km) ? `Cyclo de ${fmt(num(g.km))} km` : EN_T[g.t].l.split(' :')[0]);
/* temps d’une sortie : au-delà de 10 m de D+ par km (déjà compris dans la vitesse habituelle), 1 h de plus pour 900 m. Estimation de l’appli. */
const enUp = (km, dpk) => Math.max(0, km * (dpk - 10)) / 900 * 60;
const enDpk = (n, k) => (n.dpk || 0) * (n.dpk > 14 ? (k === 'spec' ? .75 : .5) : 1);
const enBig = g => g.t === 't24' || g.t === 'stage' || (g.t === 'tri' && ['L', 'XXL'].includes(g.f)) || (g.t === 'course' && num(g.km) >= 35) || (g.t === 'cyclo' && num(g.km) >= 150);
const enTaper = g => g.t === 't24' || (g.t === 'tri' && ['L', 'XXL'].includes(g.f)) || (g.t === 'course' && num(g.km) >= 35) ? 2 : 1;
/* distance d’une activité ; estimée avec la vitesse du profil quand elle n’est pas notée (home trainer, tapis) */
const enKm = (c, e) => num(c.dist) || (num(c.min) || 0) / 60 * (c.type === 'velo' ? num(e.vb) || 23 : num(e.vr) || 9.5);
function enSum(p, e, a, b) {
  const r = { b: 0, r: 0, lb: 0, lr: 0, n: 0, min: 0, nr: 0 };
  (p.cardio || []).forEach(c => { if (c.d < a || c.d > b || !['velo', 'course', 'natation'].includes(c.type)) return; r.n++; r.min += num(c.min) || 0; if (c.type === 'natation') return; const k = enKm(c, e); if (c.type === 'velo') { r.b += k; r.lb = Math.max(r.lb, k); } else { r.r += k; r.lr = Math.max(r.lr, k); r.nr++; } });
  return r;
}
/* ce que disent les activités déjà notées ou importées */
function enScan(p) {
  const td = todayISO(), a = addDaysISO(td, -27), C = (p.cardio || []).filter(c => c.type === 'velo' || c.type === 'course'), L = C.filter(c => c.d >= a); if (L.length < 2) return null;
  const first = L.map(c => c.d).sort()[0], older = C.some(c => c.d < a), wk = older ? 4 : Math.max(1, Math.min(4, Math.ceil((dayDiff(first, td) + 1) / 7)));
  const med = t => { const v = C.filter(c => c.type === t && num(c.dist) > 1 && num(c.min) > 9 && c.d >= addDaysISO(td, -90)).map(c => c.dist / c.min * 60).sort((x, y) => x - y); return v.length ? Math.round(v[Math.floor(v.length / 2)] * 2) / 2 : null; };
  const vb = med('velo'), vr = med('course'), s = enSum(p, { vb: vb || 23, vr: vr || 9.5 }, a, td);
  return { n: L.length, wk, b: Math.round(s.b / wk), r: Math.round(s.r / wk), lb: Math.round(s.lb), lr: Math.round(s.lr), vb, vr };
}

/* ================= Ce que demande l’épreuve, par personne ================= */
/* b, r : km d’une grosse semaine ; hb, hr : 1 = garder au moins, 0 = ne pas dépasser (entretien) ; lb, lr : plus longue sortie visée */
function enNeed(e, g) {
  const vb = num(e.vb) || 23, vr = num(e.vr) || 9.5, km = num(g.km) || 0, dp = num(g.dp) || 0;
  if (g.t === 't24') { const n = Math.max(1, num(g.team) || 1), kb = 12 / n * vb, kr = 8 / n * vr; return { b: Math.min(250, kb), r: Math.min(65, kr), ub: 1, ur: 1, lb: Math.min(130, Math.max(60, kb * .75)), lr: Math.min(vr * 2.5, Math.max(10, kr * .6)), kb, kr, dpk: 12 }; }
  if (g.t === 'stage') return { b: km * 2.2, r: 20, ub: 1, ur: 0, lb: km, lr: 12, kb: km, dpk: km ? dp / km : 0, two: 1 };
  if (g.t === 'cyclo') return { b: Math.max(40, km * 1.4), r: 20, ub: 1, ur: 0, lb: km * .85, lr: 12, kb: km, dpk: km ? dp / km : 0 };
  if (g.t === 'course') return { b: 40, r: km <= 12 ? 25 : km <= 25 ? 33 : km <= 45 ? 48 : 58, ub: 0, ur: 1, lb: 40, lr: km <= 12 ? 12 : km <= 25 ? 21 : 32, kr: km };
  if (g.t === 'tri') { const f = TRI_F[g.f] || TRI_F.M; return { b: f[2], r: f[3], ub: 1, ur: 1, lb: Math.min(f[0] * 1.1, 130), lr: Math.min(28, Math.max(9, f[1] * 1.1)), kb: f[0], kr: f[1] }; }
  return { b: num(e.fb) || 40, r: num(e.fr) || 20, ub: 1, ur: 1, lb: (num(e.fb) || 40) * .6, lr: (num(e.fr) || 20) * .45 };
}

/* ================= Phases et kilomètres, semaine par semaine ================= */
function enPhase(G, ws, i0) {
  const at = G.filter(g => weekStartISO(g.d) <= ws && goalEnd(g) >= ws)[0], nx = G.filter(g => weekStartISO(g.d) > ws), W = g => weekStartISO(g.d), solo = g => g.t === 't24' || g.t === 'stage';
  if (at) return nx[0] && !solo(at) && wkDiff(ws, W(nx[0])) <= 5 ? { k: 'etape', l: 'Étape', f: .6, g: at } : { k: 'jour', l: 'Semaine de l’épreuve', f: .2, g: at };
  let g = nx[0]; if (g && nx[1] && !solo(g) && wkDiff(W(g), W(nx[1])) <= 5) g = nx[1]; // une petite épreuve juste avant une grande : on garde le cap sur la grande
  const pv = G.filter(x => goalEnd(x) < ws).sort((a, b) => goalEnd(b).localeCompare(goalEnd(a)))[0], s = pv ? wkDiff(weekStartISO(goalEnd(pv)), ws) : 99, w = g ? wkDiff(ws, W(g)) : 99, t = g ? enTaper(g) : 0;
  if (s === 1) return { k: 'recup', l: 'Récupération', f: enBig(pv) ? .3 : .6, g: g || pv, w };
  if (g && w <= t) return { k: 'affut', l: 'Affûtage', f: t === 2 && w === 2 ? .7 : .5, g, w };
  if (s === 2 && enBig(pv)) return { k: 'reprise', l: 'Reprise', f: .6, g: g || pv, w };
  if (!g) { if (G.length) return null; const n = (i0 % 4 + 4) % 4 === 3; return { k: n ? 'forme2' : 'forme', l: n ? 'Semaine légère' : 'En forme', f: n ? .65 : 1, up: !n, left: 6 }; }
  const k = w - t; if (k % 4 === 0) return { k: 'light', l: 'Semaine légère', f: .65, g, w };
  return { k: k <= 4 ? 'spec' : k <= 11 ? 'constr' : 'base', l: k <= 4 ? 'Spécifique' : k <= 11 ? 'Construction' : 'Base', f: 1, up: 1, g, w, left: k - Math.floor(k / 4) };
}
let EN_C = {};
const enCache = p => { const k = p.id + todayISO(); if (EN_C.k !== k) EN_C = { k, w: {} }; return EN_C; };
save = (base => function () { EN_C = {}; return base.apply(this, arguments); })(save);
render = (base => function () { EN_C = {}; return base.apply(this, arguments); })(render);
function enSim(p) {
  const e = enOn(p), C = enCache(p); if (C.sim) return C.sim;
  const G = goalsOf(e), w0 = weekStartISO(e.d0 || todayISO()), cw = weekStartISO(todayISO()), last = G.map(goalEnd).sort().pop(), end = last ? addDaysISO(weekStartISO(last), 14) : addDaysISO(cw > w0 ? cw : w0, 77), R = {};
  let b = num(e.b0) || 0, r = num(e.r0) || 0, lb = num(e.lb0) || b * .6, lr = num(e.lr0) || r * .4;
  const lim = (x, a, c) => Math.max(x * a, x + c);
  C.w = {};
  for (let ws = w0, i = 0; ws <= end && i < 160; ws = addDaysISO(ws, 7), i++) {
    const b1 = b, r1 = r;
    const ph = enPhase(G, ws, i); if (!ph) break; const n = enNeed(e, ph.g || {}); let adj = 0;
    if (ws === cw && i > 0) { // le plan repart de ce qui a vraiment été fait
      let tb = 0, tr = 0; for (let j = 1; j <= 4; j++) { const a = addDaysISO(ws, -7 * j), s = enSum(p, e, a, addDaysISO(a, 6)); tb = Math.max(tb, s.b); tr = Math.max(tr, s.r); }
      const m = enSum(p, e, addDaysISO(ws, -30), addDaysISO(ws, -1)), fix = (x, t) => t < x * .85 ? Math.max(t, x * .4) : Math.max(x, Math.min(t, x * 1.3));
      if (i > 1 || tb > b * .85) { const o = b; b = fix(b, tb); if (b < o * .85) adj |= 1; } if (i > 1 || tr > r * .85) { const o = r; r = fix(r, tr); if (r < o * .85) adj |= 2; }
      if (m.nr) lr = m.lr; else if (i > 1) lr = Math.max(4, lr * .6); if (m.lb) lb = m.lb; else if (i > 1) lb = Math.max(15, lb * .6);
    }
    if (ph.up) { // montée régulière vers la grosse semaine, jamais plus de 10 % d’un coup (ou un petit plancher)
      const go = (x, P, up, a, c, mn) => { if (P <= x) return up ? x : Math.max(P, x * .85); return Math.min(P, i === 0 ? Math.max(x, Math.min(P, mn)) : Math.min(x + (P - x) / ph.left, lim(x, a, c))); };
      b = go(b, n.b, n.ub, 1.1, 8, 15); r = go(r, n.r, n.ur, 1.1, 2.5, 6);
    }
    const ez = (e.ez || {})[ws] ? .6 : 1, f = ph.f * ez, cr = Math.max(lr * 1.1, 4), cb = Math.max(lb * 1.25, lb + 12);
    const Lr = Math.min(n.lr, cr, Math.max(r * .45, 4)) * (f < 1 ? Math.max(f, .4) : 1), Lb = Math.min(n.lb, cb, Math.max(b * .6, 15)) * (f < 1 ? Math.max(f, .4) : 1);
    R[ws] = { ws, i, ph, b: b * f, r: r * f, Lr, Lb, n, adj, ez: ez < 1, cr };
    /* la semaine suivante part de ce qui a pu être placé, pas de la théorie */
    const Z = C.w[ws] = enBuild(p, e, R[ws]), lon = k => Math.max(0, ...Z.s.filter(x => x.k === k && x.kind !== 'fixe').map(x => x.km));
    if (ph.up && ez === 1) { lr = Math.max(lr, lon('course')); lb = Math.max(lb, lon('velo')); if (i > 0 && Z.b < b * .85) b = Math.max(Math.min(b, b1), Math.min(b, Z.b * 1.1)); if (i > 0 && Z.r < r * .85) r = Math.max(Math.min(r, r1), Math.min(r, Z.r * 1.1)); }
    if (ph.k === 'recup') { b *= .85; r *= .8; }
  }
  return C.sim = R;
}

/* ================= Placement dans la semaine ================= */
const planBase0 = planBase;
const enMuMin = p => (p.program && num(p.program.duration)) || 45;
/* séances déjà posées ce jour-là : muscu et séances fixes */
function enBusy(p, e, ws, i, mu, fx) { const f = fx.filter(x => x.d === i); return { mu: mu.includes(i), f, min: (mu.includes(i) ? enMuMin(p) : 0) + f.reduce((a, x) => a + x.min, 0), n: (mu.includes(i) ? 1 : 0) + f.length }; }
function enPlace(S, D, pl, near) { // S : séances triées par importance ; D : 7 jours { rem, n, mu, f, off }
  const vit = { velo: 1.1, course: 1 }, N = S.length, cur = [], isRun = i => D[i] && (cur.some(x => x.s.k === 'course' && x.d === i) || D[i].f.some(x => x.k === 'course')), hard = i => D[i] && D[i].f.some(x => x.hard); let best = null, bc = 1e9;
  const costOf = (s, d) => {
    const y = D[d], L = s.kind === 'long'; if (y.off || y.f.some(x => x.k === s.k) || cur.some(x => x.d === d && x.s.k === s.k)) return null;
    const here = cur.filter(x => x.d === d), used = here.reduce((a, x) => a + x.min, 0), rem = y.rem - used, min = Math.min(s.min, r5(rem - 2)), lo = Math.min(s.min, L ? 45 : 30); if (rem < lo || y.n + here.length >= 2) return null;
    let c = (s.min - min) * (L ? 1.3 : .8) * vit[s.k]; if (y.n + here.length) c += 12;
    if (here.some(x => x.s.kind !== 'court' && s.kind !== 'court')) c += 150;
    if (s.k === 'course') { [d - 1, d + 1].forEach(i => { if (hard(i)) c += L ? 40 : 11; else if (isRun(i)) c += L ? 14 : 11; }); if (y.mu) c += L ? 30 : 9; if (L && D[d - 1] && D[d - 1].mu) c += 8; if (L && !near && cur.some(x => x.s.k === 'velo' && x.s.kind === 'long' && Math.abs(x.d - d) === 1)) c += 14; }
    else { if (y.mu) c += L ? 25 : 5; if (L && hard(d + 1)) c += 10; if (L) c += pl != null ? (d === pl ? 0 : 90) : d === 5 ? 0 : d === 6 ? .5 : 20; if (s.kind === 'long2') c += cur.some(x => x.s.kind === 'long' && x.s.k === 'velo' && Math.abs(x.d - d) === 1) ? 0 : 45; if (s.kind === 'court') [d - 1, d + 1].forEach(i => { if (cur.some(x => x.s.k === 'velo' && x.d === i)) c += 4; }); }
    return { c, min };
  };
  const go = (i, c) => {
    if (c >= bc) return;
    if (i === N) { const busy = D.filter((y, d) => y.n || cur.some(x => x.d === d)).length, t = c + (busy >= 7 ? 60 : 0); if (t < bc) { bc = t; best = cur.map(x => ({ ...x })); } return; }
    const s = S[i]; for (let d = 0; d < 7; d++) { const r = costOf(s, d); if (r) { cur.push({ s, d, min: r.min }); go(i + 1, c + r.c); cur.pop(); } }
    go(i + 1, c + s.min * (s.kind === 'long' ? 1.6 : 1) + 25); // pas de place : on s’en passe
  };
  go(0, 0); return best || [];
}
/* la semaine telle que l’appli la propose : { ph, s: [{ k, kind, d, km, min, fx }], b, r, lost } */
const enWeek = (p, ws) => { if (!enOn(p)) return null; enSim(p); return enCache(p).w[ws] || null; };
function enBuild(p, e, row) {
  const ws = row.ws;
  const vb = num(e.vb) || 23, vr = num(e.vr) || 9.5, mu = wkRow(planBase0(p, ws), 'weekdays'), ev = goalsOf(e).filter(g => g.d <= addDaysISO(ws, 6) && goalEnd(g) >= ws);
  const day = i => addDaysISO(ws, i), off = i => !!vacOn(p, day(i)) || ev.some(g => g.d <= day(i) && goalEnd(g) >= day(i)) || (ev[0] && day(i) >= addDaysISO(ev[0].d, -1)) || day(i) < (e.d0 || '') || (row.ph.k === 'recup' && row.ph.f < .5 && i < 3);
  const soft = ['jour', 'recup'].includes(row.ph.k), fx = (e.fx || []).filter(x => !off(x.d) && !(soft && x.hard)).map(x => ({ k: x.k, d: x.d, min: num(x.min) || 60, hard: !!x.hard, n: x.n, id: x.id, km: x.k === 'natation' ? 0 : (num(x.min) || 60) / 60 * (x.k === 'velo' ? vb : vr) }));
  const D = [0, 1, 2, 3, 4, 5, 6].map(i => { const y = enBusy(p, e, ws, i, mu, fx); return { ...y, rem: enAv(e, ws, i) - y.min, off: off(i) }; });
  const sum = k => fx.filter(x => x.k === k).reduce((a, x) => a + x.km, 0), S = [], add = (k, kind, km) => { if (km > 0) S.push({ k, kind, km, min: Math.max(k === 'velo' ? 40 : 25, r5(km / (k === 'velo' ? vb : vr) * 60 + (kind !== 'court' && k === 'velo' ? enUp(km, enDpk(row.n, row.ph.k)) : 0))) }); };
  const xr = row.r - sum('course'), xb = row.b - sum('velo'), race = row.ph.k === 'jour';
  if (race) { add('velo', 'court', Math.min(20, vb * .75)); add('course', 'court', 5); }
  else {
    let Lb = Math.min(row.Lb, xb), rb = xb - Lb; const two = row.n.two && row.ph.k === 'spec' && rb > 25;
    if (Lb >= 8) add('velo', 'long', rb < 10 ? Math.min(xb, row.Lb * 1.15) : Lb); let Lr = Math.min(row.Lr, xr), rr = xr - Lr;
    if (Lr >= 3) add('course', row.ph.k === 'recup' || (row.r >= 9 && Lr < Math.min(6, row.cr * .6)) ? 'court' : 'long', rr < 3.5 ? Math.min(xr, row.cr) : Lr);
    if (two) { const x = Math.min(rb, Lb * .75); add('velo', 'long2', x); rb -= x; }
    const nb = rb < 10 ? 0 : rb <= 1.7 * vb ? 1 : rb <= 3.6 * vb ? 2 : 3, nr = rr < 3.5 ? 0 : rr <= 1.4 * vr ? 1 : 2, cs = [];
    for (let i = 0; i < nb; i++) cs.push(['velo', Math.min(rb / nb, 1.5 * vb)]); for (let i = 0; i < nr; i++) cs.push(['course', Math.min(rr / nr, 1.4 * vr)]);
    [cs.filter(x => x[0] === 'velo')[0], cs.filter(x => x[0] === 'course')[0], ...cs.filter(x => x[0] === 'velo').slice(1), ...cs.filter(x => x[0] === 'course').slice(1)].filter(Boolean).forEach(([k, x]) => add(k, 'court', x));
  }
  const pl = enPlace(S, D, e.pl == null || e.pl === '' ? null : +e.pl, row.ph.k === 'spec'), out = [...fx.map(x => ({ ...x, kind: 'fixe', fx: 1 })), ...pl.map(x => ({ k: x.s.k, kind: x.s.kind, d: x.d, min: x.min, km: x.s.km * Math.min(1, x.min / x.s.min) }))];
  /* deuxième jour de suite : toujours celui d’après la longue sortie ; sinon c’est une sortie normale */
  const l2 = out.find(x => x.kind === 'long2'), l1 = out.find(x => x.kind === 'long' && x.k === 'velo');
  if (l2 && !(l1 && Math.abs(l1.d - l2.d) === 1)) l2.kind = 'court'; else if (l2 && l2.d < l1.d) { l2.kind = 'long'; l1.kind = 'long2'; }
  /* choix de la personne : autre idée, home trainer, remplacer, sauter */
  const L = out.map(x => { const o = (e.ov || {})[`${day(x.d)}|${x.k}`]; if (!o) return x; if (o.skip) return null; const y = { ...x, v: o.v, ht: o.ht }; if (o.bike && x.k === 'course') { y.k0 = 'course'; y.k = 'velo'; y.kind = 'court'; y.fx = 0; y.km = x.min / 60 * vb; } return y; }).filter(Boolean)
    .filter((x, i, a) => !(x.k0 && a.some(z => z !== x && z.k === x.k && z.d === x.d))).sort((a, b) => a.d - b.d);
  const tot = k => L.filter(x => x.k === k).reduce((a, x) => a + x.km, 0), W = { ws, ph: row.ph, i: row.i, adj: row.adj, ez: row.ez, n: row.n, ev, s: L, b: tot('velo'), r: tot('course'), min: L.reduce((a, x) => a + x.min, 0), wb: row.b, wr: row.r };
  W.lost = race || (e.d0 || '') > ws ? 0 : Math.max(0, S.reduce((a, s) => a + s.min, 0) - pl.reduce((a, x) => a + x.min, 0)); return W;
}
/* la semaine habituelle est remplacée, jour par jour, par celle du mode ; les vacances gardent la main */
planBase = (base => function (p, ws) {
  const w = base(p, ws), W = enWeek(p, ws); if (!W) return w;
  const g = k => [...new Set([...wkRow(w, k).filter(i => vacOn(p, addDaysISO(ws, i))), ...W.s.filter(x => x.k === k).map(x => x.d)])].sort((a, b) => a - b);
  return { weekdays: wkRow(w, 'weekdays'), cardio: { course: g('course'), velo: g('velo'), natation: g('natation'), hyrox: wkRow(w, 'hyrox') }, mobility: wkRow(w, 'mobility'), vac: !!(w && w.vac) };
})(planBase);
planEnd = (base => function (p, k) { const a = base(p, k); if (!enMan(p, k)) return a; const l = Object.keys(enSim(p)).pop(); return l && addDaysISO(l, 6) > a ? addDaysISO(l, 6) : a; })(planEnd);
/* une séance prévue, retrouvée par son jour d’origine (elle a pu être déplacée) */
const enFind = (p, k, from) => { const W = enWeek(p, weekStartISO(from)); return W ? W.s.find(x => x.k === k && addDaysISO(W.ws, x.d) === from) || null : null; };

/* ================= Idées de séances ================= */
/* [id, titre, effort, pour qui, étapes(minutes, contexte)] ; pour qui : h = intense, t = T24, m = triathlon ou T24, s = stage */
const warm = m => Math.max(5, Math.min(15, r5(m * .22)));
const EN_V = {
  rc: [
    ['fart', 'Fartlek au décor', '4 à 6', '', m => [`${warm(m)} min tranquilles.`, `${m - 2 * warm(m)} min de jeu : choisis un repère (arbre, lampadaire, virage), accélère jusqu’à lui, puis trottine jusqu’à retrouver ton souffle. Vise ${Math.max(4, Math.min(12, Math.round((m - 2 * warm(m)) / 3)))} accélérations, jamais à fond.`, `${warm(m)} min tranquilles.`]],
    ['foot', 'Footing tranquille', '2 à 3', '', m => [`${m} min à une allure où tu peux parler en phrases complètes.`, 'À deux : c’est la séance idéale pour courir ensemble, au rythme du moins rapide.']],
    ['prog', 'Footing progressif', '3, puis 4, puis 5', '', m => { const t = r5(m / 3); return [`${t} min très faciles.`, `${t} min un peu plus vives.`, `${Math.max(5, m - 2 * t)} min soutenues, sans sprint. Tu dois finir en te disant que tu pouvais continuer.`]; }],
    ['deco', 'Nouveau parcours', '2 à 3', '', m => [`${m} min sur un chemin que tu ne connais pas.`, 'Ne regarde ni l’allure ni la montre : le but, c’est de découvrir.']],
    ['pyr', 'Fartlek pyramide', '5 à 6', '', m => [`${Math.max(10, r5((m - 18) / 2))} min tranquilles.`, 'Vite pendant 1, 2, 3, 2 puis 1 min. Après chaque bloc, trottine aussi longtemps (18 min en tout).', 'Le reste tranquille.']],
    ['ret', 'Retour plus rapide', '3, puis 5', '', m => [`Pars ${r5(m / 2)} min dans une direction, tranquille.`, 'Fais demi-tour et essaie de rentrer 1 à 2 min plus vite.']],
    ['cote', 'Côtes en souplesse', '5 à 6', '', m => [`${warm(m) + 5} min tranquilles jusqu’à une côte régulière.`, `${m >= 50 ? 8 : 6} montées de 30 s, foulée légère, sans sprinter. Redescends en marchant.`, 'Le reste tranquille.']],
    ['rel', 'Relais à deux', '4 à 5', 't', m => ['Comme au T24 : chacun court une boucle de 3 à 5 km pendant que l’autre récupère, puis on échange.', `Continue ainsi jusqu’à ${m} min de course chacun.`, 'Profite des pauses pour tester boisson et ravitaillement.']],
    ['ench', 'Footing après le vélo', '3 à 4', 'm', m => ['Pose le vélo et pars courir tout de suite, sans pause.', `${m} min. Les jambes sont lourdes au début, c’est normal : commence doucement.`]],
    ['nuit', 'Footing à la frontale', '2 à 3', 't', m => [`${m} min faciles, avant le jour ou à la nuit tombée.`, 'Au T24 Luxembourg, la course part à 4 h du matin. Autant connaître la sensation.', 'Frontale, gilet réfléchissant, parcours connu, téléphone.']],
    ['mona', 'Fartlek « Mona »', '7 à 8', 'h', m => ['10 min tranquilles.', '2 × 90 s, 4 × 60 s, 4 × 30 s puis 4 × 15 s vite. Entre chaque, trottine aussi longtemps. Total : 20 min.', '10 min tranquilles.', 'Séance intense : compte-la à la place d’une VMA, pas en plus.']],
  ],
  rl: [
    ['lg', 'Sortie longue', '3 à 4', '', (m, x) => [`${kmF(x.km)} km, environ ${hm(m)}, à une allure où tu peux parler.`, 'Emporte à boire et à manger, comme pour ton épreuve.']],
    ['lgv', 'Longue vallonnée', '3 à 5', '', (m, x) => [`${kmF(x.km)} km avec des côtes. Marche dans les plus raides, sans complexe.`, 'Garde le même effort en montée et en descente, pas la même vitesse.']],
    ['lgb', 'Longue en boucles', '3 à 4', 't', (m, x) => [`${Math.max(1, Math.round(x.km / 4.5))} boucles d’environ 4,5 km, comme au Luxembourg.`, 'Entre deux boucles : 2 à 3 min pour boire et manger.', 'Même allure sur la première et la dernière.']],
    ['lgf', 'Longue, fin plus vive', '3, puis 5', '', (m, x) => [`${kmF(x.km * .75)} km tranquilles.`, `${kmF(x.km * .25)} km plus vifs pour finir, sans sprinter.`]],
  ],
  bl: [
    ['vl', 'Sortie vélo', '3 à 4', '', (m, x) => [`${kmF(x.km)} km, environ ${hm(m)}. Roule normalement, à une allure où tu peux parler.`, x.dp ? `Dénivelé visé : environ ${x.dp} m.` : 'Choisis le parcours qui te plaît.', 'Mange et bois régulièrement, comme pour ton épreuve.']],
    ['vv', 'Sortie vallonnée', '3 à 5', '', (m, x) => [`${kmF(x.km)} km en cherchant les côtes.`, `Dénivelé visé : environ ${x.dp || Math.round(x.km * 14 / 50) * 50} m.`, 'Monte assis, en souplesse. Garde de la réserve pour la dernière côte.']],
    ['vb', 'Sortie en boucles', '3 à 4', 't', (m, x) => [`${Math.max(1, Math.round(x.km / 15))} boucles d’environ 15 km, comme au Luxembourg.`, 'À deux : roulez une boucle chacun votre tour, ou ensemble.', 'Chaque passage au départ sert à manger et à remplir les bidons.']],
    ['vd', 'Sortie découverte', '2 à 3', '', (m, x) => [`${kmF(x.km)} km vers un endroit où tu n’es jamais allé à vélo.`, 'Pause à mi-parcours obligatoire : café, point de vue, boulangerie.']],
    ['vn', 'Sortie du soir', '3', 't', (m, x) => [`${kmF(x.km)} km, en finissant à la nuit tombée.`, 'Au T24, une bonne partie du vélo se roule de nuit.', 'Feux avant et arrière fixes et gilet réfléchissant : ils sont obligatoires au T24.', 'Parcours connu, à deux si possible.']],
  ],
  b2: [['v2', 'Deuxième jour de suite', '3 à 4', '', (m, x) => [`${kmF(x.km)} km le lendemain de ta longue sortie.`, x.dp ? `Dénivelé visé : environ ${x.dp} m.` : 'Un parcours avec quelques côtes.', 'Le but : apprendre à repartir sur des jambes fatiguées, comme en stage. Commence très doucement.']]],
  bh: [
    ['htm', 'Home trainer en musique', '3, puis 5', '', m => [`${warm(m)} min faciles.`, `${m - 2 * warm(m)} min : une chanson tranquille, une chanson un peu plus forte, et ainsi de suite.`, `${warm(m)} min faciles.`]],
    ['htc', 'Faux col', '6', '', m => { const n = m >= 65 ? 3 : 2; return [`${warm(m)} min faciles.`, `${n} montées de 10 min : plus de résistance, assis. 5 min faciles entre deux.`, 'Le reste facile.']; }],
    ['hte', 'Un épisode en selle', '3', '', m => [`${m} min faciles devant une série ou un match.`, 'Règle du jeu : on ne descend pas avant le générique.']],
    ['htk', 'Jeu de cadence', '4 à 5', '', m => [`${warm(m)} min faciles.`, `${m >= 60 ? 8 : 6} fois 2 min en tournant les jambes plus vite, résistance légère. 2 min normales entre deux.`, 'Le reste facile.']],
    ['htp', 'Pyramide', '4, 5, 6, 5, 4', '', m => [`${warm(m)} min faciles.`, '5 blocs de 5 min, sans pause : effort 4, 5, 6, 5 puis 4 sur 10.', 'Le reste facile.']],
  ],
  bc: [
    ['vt', 'Sortie tranquille', '2 à 3', '', (m, x) => [`${hm(m)}, soit ${kmF(x.km)} km environ, sans forcer.`]],
    ['vc', 'Ta côte préférée', '5 à 6', '', m => [`${warm(m) + 5} min faciles.`, 'Monte 3 à 5 fois la même côte, assis, régulier. Récupère en descendant.', 'Le reste facile.']],
    ['vf', 'Fartlek à vélo', '4 à 6', '', m => [`${warm(m)} min faciles.`, 'Choisis un repère au loin (panneau, clocher, haut d’une bosse) et accélère jusqu’à lui. 8 à 10 fois, avec 2 à 3 min faciles entre deux.', 'Le reste facile. Respecte la route avant tout.']],
  ],
};
const enIndoor = (p, x, date) => x.k === 'velo' && x.kind === 'court' && !x.fx && (x.ht != null ? x.ht : !!(enOn(p) || {}).ht && ['11', '12', '01', '02', '03'].includes(date.slice(5, 7)));
const enSet = (p, x, date) => x.k === 'course' ? (x.kind === 'long' ? 'rl' : 'rc') : x.kind === 'long' ? 'bl' : x.kind === 'long2' ? 'b2' : enIndoor(p, x, date) ? 'bh' : 'bc';
/* tout ce qu’il faut pour afficher une séance */
function enInfo(p, x, date) {
  const e = enOn(p); if (x.fx) return { t: x.n || (x.k === 'natation' ? 'Natation' : x.k === 'velo' ? 'Vélo' : 'Course'), rpe: x.hard ? '7 à 9' : '', st: [x.hard ? 'Séance intense de ta semaine : l’appli garde les jours autour plus faciles.' : 'Séance que tu fais déjà : suis la consigne habituelle.'], set: null, L: [] };
  const W = enWeek(p, weekStartISO(date)) || { ph: { k: 'base' }, n: {}, i: 0 }, g = W.ph.g || {}, set = enSet(p, x, date), hardFx = (e.fx || []).some(f => f.hard), easy = !['base', 'constr', 'spec', 'forme'].includes(W.ph.k), late = ['constr', 'spec'].includes(W.ph.k), mo = +date.slice(5, 7);
  const okFor = v => { const f = v[3]; return !f || (f === 'h' ? !hardFx : f === 't' ? g.t === 't24' : f === 'm' ? g.t === 't24' || g.t === 'tri' : true); }, L = EN_V[set].filter(okFor);
  /* proposé d’office : rien d’intense, rien de nocturne avant le printemps, du simple les semaines légères */
  const auto = L.filter(v => v[3] !== 'h' && (['rel', 'ench', 'lgb', 'vb'].includes(v[0]) ? late : v[0] === 'nuit' ? W.ph.k === 'spec' : v[0] === 'vn' ? late && mo >= 4 && mo <= 9 : true)), simple = { rc: 'foot', rl: 'lg', bl: 'vd', bh: 'hte', bc: 'vt', b2: 'v2' }[set];
  const n = enWeek(p, weekStartISO(date)) ? W.s.filter(y => !y.fx && y.k === x.k && y.kind === x.kind && y.d < x.d).length : 0, v = L.find(y => y[0] === x.v) || (easy ? L.find(y => y[0] === simple) : null) || auto[(W.i + n * 2) % auto.length] || L[0];
  const y = { ...x, dp: x.k === 'velo' && x.kind !== 'court' && W.n.dpk ? Math.round(x.km * enDpk(W.n, W.ph.k) / 50) * 50 : 0 };
  return { t: v[1], id: v[0], rpe: v[2], st: v[4](x.min, y), set, L, hard: v[3] === 'h', dp: y.dp };
}
const enSub = x => x.k === 'natation' || x.fx ? hm(x.min) : `${kmF(x.km)} km · ${hm(x.min)}`;
const enIc = (p, x, date) => x.k === 'natation' ? '🏊' : x.k === 'course' ? '🏃' : enIndoor(p, x, date) ? '🏠' : '🚴';

/* ================= Accueil ================= */
HOME_B.endu = 'Vélo et course';
const enPct = (a, b) => b > 0 ? Math.min(100, Math.round(a / b * 100)) : 0;
const enBar = (l, a, b, col) => `<div style="flex:1;min-width:0"><div class="row between small" style="flex-wrap:nowrap"><span>${l}</span><span><b>${kmF(a)}</b><span class="muted"> / ${kmF(b)} km</span></span></div><div class="pbar"><i style="width:${enPct(a, b)}%;background:${col}"></i></div></div>`;
const enRow = (p, x, date, st) => { const f = enInfo(p, x, date); return `<button class="it enr ${st ? 'ok' : ''}" data-a="enSee" data-v="${x.from || date}|${x.k0 || x.k}"><span class="ico">${st ? '✅' : enIc(p, x, date)}</span><span style="flex:1;min-width:0"><b>${esc(f.t)}</b><span class="small muted">${enSub(x)}${st === false ? ' · pas faite' : ''}</span></span><span class="chev">›</span></button>`; };
/* prochaine épreuve */
const enNext = e => goalsOf(e).find(g => goalEnd(g) >= todayISO());
const enCount = g => { const n = dayDiff(todayISO(), g.d); return n > 0 ? `J-${n}` : 'C’est maintenant !'; };
/* un jour sans muscu où l’on roule ou court, cette carte passe en premier */
const enFirst = p => { if (!enOn(p) || DB.draft) return false; const td = todayISO(), L = planLeft(p, weekStartISO(td)).filter(x => x.d === td); return L.some(x => enMan(p, x.k)) && !L.some(x => x.k === 'weekdays'); };
function enHome(p) {
  const e = enOn(p); if (!e || hideHome('endu')) return ''; const td = todayISO(), ws = weekStartISO(td), W = enWeek(p, ws), g = enNext(e);
  const head = `<div class="row between" style="flex-wrap:nowrap"><h3 style="margin:0">${g ? `${EN_T[g.t].i} ${esc(goalName(g))}` : '🚴 Vélo et course'}</h3>${g ? `<span class="chip acc">${enCount(g)}</span>` : ''}</div>`;
  if (!W) return `<div class="card">${head}<p class="small muted">${ws < weekStartISO(e.d0) ? `Ton plan commence le ${fdate(e.d0)}.` : 'Tes épreuves sont passées, bravo ! Ajoute un nouvel objectif quand tu veux.'}</p><button class="btn block" data-a="enPlan">Mon plan</button></div>`;
  const D = enSum(p, e, ws, addDaysISO(ws, 6)), left = planLeft(p, ws).filter(x => enMan(p, x.k)).map(x => ({ ...x, s: enFind(p, x.k, x.from) })).filter(x => x.s), now = left.filter(x => x.d === td), nxt = left.filter(x => x.d > td).sort((a, b) => a.d.localeCompare(b.d))[0], evt = W.ev.find(x => x.d <= td && goalEnd(x) >= td);
  const wel = (p.wellness || []).slice(-1)[0], sore = wel && dayDiff(wel.d, td) <= 1 && num(wel.pain) > 2 && now.some(x => x.k === 'course');
  return `<div class="card">${head}<div class="small muted" style="margin:2px 0 8px">${esc(W.ph.l)}${W.ez ? ' · allégée' : ''} · ${esc(EN_PH[W.ph.k])}</div>
    ${evt ? `<p><b>C’est le grand jour. Régale-toi !</b></p>` : now.length ? `<div class="tiny dim">Aujourd’hui</div><div class="list">${now.map(x => enRow(p, { ...x.s, from: x.from }, x.d)).join('')}</div>` : nxt ? `<div class="tiny dim">${capF(new Date(nxt.d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long' }))}</div><div class="list">${enRow(p, { ...nxt.s, from: nxt.from }, nxt.d)}</div>` : `<p class="small">${W.s.length ? 'Tout est fait pour cette semaine 👏 Place au repos.' : 'Rien à rouler ni à courir cette semaine.'}</p>`}
    ${sore ? '<div class="tiny" style="color:var(--warn)">Tu as noté une douleur : si elle se réveille en courant, remplace par du vélo (bouton dans la séance).</div>' : ''}
    <div class="row" style="gap:14px;margin-top:10px;flex-wrap:nowrap">${W.b || D.b ? enBar('Vélo', D.b, W.b, 'var(--c4)') : ''}${W.r || D.r ? enBar('Course', D.r, W.r, 'var(--c2)') : ''}</div>
    <button class="btn block" style="margin-top:12px" data-a="enPlan">Mon plan</button></div>`;
}

/* ================= Fiche d’une séance ================= */
function enSheet(key) {
  const [from, k0] = key.split('|'), p = P(), W = enWeek(p, weekStartISO(from)), x = W && W.s.find(y => (y.k0 || y.k) === k0 && addDaysISO(W.ws, y.d) === from); if (!x) { closeModal(); return; }
  const it = planList(p, weekStartISO(from)).find(y => y.k === x.k && y.from === from), mv = (p.moves || []).find(m => m.k === x.k && m.from === from), d = it ? it.d : mv ? mv.to : from, f = enInfo(p, x, from), inn = enIndoor(p, x, from), td = todayISO(); UI.enK = { key, x, d, k0, from, t: f.t };
  const did = (p.cardio || []).some(c => c.d === d && c.type === x.k);
  openModal(`<div class="small muted">${esc(capF(fdateL(d)))}</div><h2 style="margin-top:2px">${enIc(p, x, from)} ${esc(f.t)}</h2>
    <div class="row" style="margin-bottom:8px">${x.fx || x.k === 'natation' ? '' : `<span class="chip acc">≈ ${kmF(x.km)} km</span>`}<span class="chip">${hm(x.min)}</span>${f.rpe ? `<span class="chip">Effort ${f.rpe} / 10</span>` : ''}${f.dp ? `<span class="chip">≈ ${f.dp} m D+</span>` : ''}</div>
    <ol class="ens">${f.st.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    ${did ? '<div class="alert info"><span class="ic">✓</span><div>Une activité est déjà notée ce jour-là.</div></div>' : ''}
    ${d <= td ? `<button class="btn primary block" data-a="enDone">C’est fait</button>` : ''}
    <div class="grid2" style="margin-top:8px">${f.L.length > 1 ? '<button class="btn" data-a="enAlt">🎲 Une autre idée</button>' : ''}${x.k === 'velo' && x.kind === 'court' && !x.fx && !x.k0 ? `<button class="btn" data-a="enHT">${inn ? '🌤 Plutôt dehors' : '🏠 Home trainer'}</button>` : ''}${it ? '<button class="btn" data-a="enMove">📅 Déplacer</button>' : ''}${x.k === 'velo' && x.kind === 'long' && !x.fx ? '<button class="btn" data-a="enRain">🌧 Mauvais temps</button>' : ''}${k0 === 'course' && (x.k0 || !W.s.some(y => y.k === 'velo' && y.d === x.d)) ? `<button class="btn" data-a="enBike">${x.k0 ? '🏃 Remettre la course' : '🚴 Remplacer par du vélo'}</button>` : ''}<button class="btn" data-a="enSkip">Pas cette fois</button></div>
    <p class="tiny dim" style="margin-top:10px">Effort 3 = tu peux parler en phrases complètes. Effort 6 = quelques mots seulement.</p><button class="btn ghost block" data-a="closeModal">Fermer</button>`);
}
const enOv = (key, o) => { const e = P().endu; e.ov = e.ov || {}; const lim = addDaysISO(todayISO(), -60); Object.keys(e.ov).forEach(k => { if (k.slice(0, 10) < lim) delete e.ov[k]; }); e.ov[key] = { ...(e.ov[key] || {}), ...o }; Object.keys(e.ov[key]).forEach(k => { if (e.ov[key][k] == null || e.ov[key][k] === false && k !== 'ht') delete e.ov[key][k]; }); if (!Object.keys(e.ov[key]).length) delete e.ov[key]; save(); render(); };

/* ================= Mon plan ================= */
const enWhy = (e, g) => {
  const n = enNeed(e, g), v = `à ${fmt(num(e.vb) || 23)} km/h`, c = `à ${fmt(num(e.vr) || 9.5)} km/h`;
  if (g.t === 't24') { const t = Math.max(1, num(g.team) || 1), lb = n.kb / T24_L.velo, lr = n.kr / T24_L.cap, lux = /luxembourg/i.test(g.n || ''); return `${t > 1 ? `À ${t}, en partageant : ` : ''}${hm(720 / t)} de vélo ${v}, soit environ <b>${kmF(n.kb)} km</b>${lux ? ` (${Math.round(lb)} boucles de 15 km, ${fmt(Math.round(lb * T24_L.vdp / 50) * 50)} m de D+)` : ''}, et ${hm(480 / t)} de course ${c}, soit environ <b>${kmF(n.kr)} km</b>${lux ? ` (${Math.round(lr)} boucles de 4,5 km)` : ''}${t > 1 ? ', chacun' : ''}. Barème : 1 km nagé = 15 points, 1 km couru = 4, 1 km à vélo = 1.`; }
  if (g.t === 'stage') return `${num(g.days) || 1} jours à ${fmt(num(g.km))} km et ${fmt(num(g.dp))} m de D+ : <b>${fmt((num(g.days) || 1) * (num(g.km) || 0))} km en tout</b>. À ton allure, compte environ ${hm(r5((num(g.km) || 0) / (num(e.vb) || 23) * 60 + enUp(num(g.km) || 0, n.dpk)))} de selle par jour (estimation). D’où des week-ends avec deux sorties de suite dans les dernières semaines.`;
  if (g.t === 'tri') return `Vélo ${n.kb} km, course ${fmt(n.kr)} km le jour J.`; return `${fmt(num(g.km) || 0)} km${num(g.dp) ? ` et ${fmt(num(g.dp))} m de D+` : ''} le jour J.`;
};
/* km par mois : fait jusqu’à hier, prévu ensuite */
function enMonths(p) {
  const e = enOn(p), M = {}, td = todayISO(), add = (d, k, v) => { const m = M[d.slice(0, 7)] = M[d.slice(0, 7)] || { velo: 0, course: 0 }; m[k] += v; }, from = (weekStartISO(e.d0) < td ? e.d0 : td).slice(0, 7) + '-01';
  (p.cardio || []).forEach(c => { if (c.d >= from && c.d < td && (c.type === 'velo' || c.type === 'course')) add(c.d, c.type, enKm(c, e)); });
  Object.keys(enSim(p)).forEach(ws => { if (addDaysISO(ws, 6) < td) return; enWeek(p, ws).s.forEach(x => { const d = addDaysISO(ws, x.d); if (d >= td && x.k !== 'natation') add(d, x.k, x.km); }); enWeek(p, ws).ev.forEach(g => { if (g.d < td || weekStartISO(g.d) !== ws) return; const n = enNeed(e, g); if (g.t === 'stage') for (let i = 0; i < (num(g.days) || 1); i++) add(addDaysISO(g.d, i), 'velo', num(g.km) || 0); else { add(g.d, 'velo', g.t === 'course' ? 0 : n.kb || 0); add(goalEnd(g), 'course', n.kr || 0); } }); });
  return Object.entries(M).sort((a, b) => a[0].localeCompare(b[0]));
}
function enChart(p, sel) {
  const e = enOn(p), S = enSim(p), cw = weekStartISO(todayISO()), K = [...new Set([...[4, 3, 2, 1].map(i => addDaysISO(cw, -7 * i)), ...Object.keys(S)])].filter(w => w >= addDaysISO(cw, -28)).sort();
  const V = K.map(ws => { const W = enWeek(p, ws), D = enSum(p, e, ws, addDaysISO(ws, 6)), h = (e.hist || {})[ws]; return { ws, W, pb: ws < cw ? (h ? h.b : 0) : W ? W.b : 0, pr: ws < cw ? (h ? h.r : 0) : W ? W.r : 0, db: ws <= cw ? D.b : 0, dr: ws <= cw ? D.r : 0 }; });
  const mb = Math.max(20, ...V.map(v => Math.max(v.pb, v.db))), mr = Math.max(8, ...V.map(v => Math.max(v.pr, v.dr))), bar = (a, d, m, c) => `<span class="enb" style="--c:${c}"><i style="height:${Math.round(a / m * 100)}%"></i><u style="height:${Math.round(d / m * 100)}%"></u></span>`;
  return `<div class="enl"><span><i style="background:var(--c4)"></i>Vélo, max ${kmF(mb)} km</span><span><i style="background:var(--c2)"></i>Course, max ${kmF(mr)} km</span></div>
    <div class="enc" role="group" aria-label="Kilomètres par semaine">${V.map(v => { const f = v.W && v.W.ev[0]; return `<button class="${v.ws === sel ? 'on' : ''} ${v.ws === cw ? 'cur' : ''}" data-a="enWk" data-v="${v.ws}" aria-label="Semaine du ${fdate(v.ws)} : vélo ${kmF(Math.max(v.pb, v.db))} km, course ${kmF(Math.max(v.pr, v.dr))} km${f ? ', ' + esc(goalName(f)) : ''}"><em>${f && weekStartISO(f.d) === v.ws ? '🏁' : ''}</em>${bar(v.pb, v.db, mb, 'var(--c4)')}${bar(v.pr, v.dr, mr, 'var(--c2)')}</button>`; }).join('')}</div>
    <div class="row between tiny dim"><span>${fdate(V[0].ws)}</span><span>clair = prévu · plein = fait</span><span>${fdate(V[V.length - 1].ws)}</span></div>`;
}
function enPlanModal(keep) {
  const p = P(), e = enOn(p); if (!e) { enOpen(); return; } const S = enSim(p), K = Object.keys(S), cw = weekStartISO(todayISO()), sel = UI.enW && (S[UI.enW] || UI.enW < cw) ? UI.enW : S[cw] ? cw : K.find(w => w >= cw) || K[K.length - 1], W = enWeek(p, sel), D = enSum(p, e, sel, addDaysISO(sel, 6)), sh = $('#modal .sheet'), y = keep && sh ? sh.scrollTop : 0; UI.enW = sel;
  const L = W ? planList(p, sel).filter(x => x.k !== 'mobility').map(x => ({ ...x, s: enMan(p, x.k) ? enFind(p, x.k, x.from) : null })) : [], left = sel === cw ? planLeft(p, sel) : null, ok = x => left && !left.some(z => z.k === x.k && z.d === x.d);
  const past = sel < cw, days = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDaysISO(sel, i), l = past ? doneOn(p, d).filter(x => x.k !== 'mobility') : L.filter(x => x.d === d), ev = W && W.ev.find(g => g.d <= d && goalEnd(g) >= d); return `<div class="end ${d === todayISO() ? 'td' : ''}"><div class="endd"><b>${DAYS[i]}</b><span class="tiny dim">${new Date(d + 'T12:00').getDate()}</span></div><div style="flex:1;min-width:0">${ev ? `<div class="it"><b>${EN_T[ev.t].i} ${esc(goalName(ev))}</b></div>` : ''}${l.map(x => past ? `<div class="it small"><span>${esc(x.n)}</span><span class="muted">${esc(x.sub)}</span></div>` : x.s ? enRow(p, { ...x.s, from: x.from }, x.from, ok(x) ? true : left && d < todayISO() ? false : null) : `<div class="it small"><span>${ok(x) ? '✅' : '🏋️'} ${x.k === 'weekdays' ? 'Muscu' : CARDIO[typeOfK(x.k)].l}</span></div>`).join('')}${!l.length && !ev ? '<div class="small dim" style="padding:8px 0">Repos</div>' : ''}</div></div>`; }).join('');
  const G = goalsOf(e), i = K.indexOf(sel), pr = K[i - 1] || (sel > addDaysISO(cw, -28) ? addDaysISO(sel, -7) : null), nx = K[i + 1] || (past ? addDaysISO(sel, 7) : null);
  openModal(`<div class="row between" style="flex-wrap:nowrap"><h2 style="margin:0">Mon plan</h2><button class="btn sm" data-a="enEdit">Réglages</button></div>
    ${G.map(g => `<div class="row between small" style="margin-top:6px;flex-wrap:nowrap"><span>${EN_T[g.t].i} <b>${esc(goalName(g))}</b></span><span class="muted">${fdate(g.d)} · ${goalEnd(g) < todayISO() ? 'passé' : enCount(g)}</span></div>`).join('')}
    <div style="margin-top:12px">${enChart(p, sel)}</div>
    <div class="row between" style="margin-top:14px;flex-wrap:nowrap"><button class="btn sm ghost" data-a="enWk" data-v="${pr || ''}" ${pr ? '' : 'disabled'} aria-label="Semaine précédente">‹</button><div style="text-align:center"><b>${sel === cw ? 'Cette semaine' : `Semaine du ${fdate(sel)}`}</b><div class="small muted">${W && !past ? `${esc(W.ph.l)}${W.ez ? ', allégée' : ''} · ${kmF(W.b)} km vélo · ${kmF(W.r)} km course · ${hm(W.min)}` : `${kmF(D.b)} km vélo · ${kmF(D.r)} km course`}</div></div><button class="btn sm ghost" data-a="enWk" data-v="${nx || ''}" ${nx ? '' : 'disabled'} aria-label="Semaine suivante">›</button></div>
    ${W && !past ? `<p class="small muted" style="margin:8px 0">${esc(EN_PH[W.ph.k])}</p>` : ''}
    ${W && sel === cw && W.adj ? `<div class="alert info"><span class="ic">i</span><div>Tu as ${W.adj === 1 ? 'roulé' : W.adj === 2 ? 'couru' : 'roulé et couru'} moins que prévu ces dernières semaines : le plan repart de ce que tu fais vraiment, sans rattrapage.</div></div>` : ''}
    ${W && !past && W.lost > 40 ? `<div class="alert info"><span class="ic">⏱</span><div>Il manque ${hm(r5(W.lost))} dans tes disponibilités pour tout placer. J’ai gardé les sorties les plus importantes.</div></div>` : ''}
    <div class="endays">${days}</div>
    ${W && !past && !['jour', 'recup'].includes(W.ph.k) ? `<button class="btn block" style="margin-top:8px" data-a="enEz" data-v="${sel}">${W.ez ? 'Revenir à la semaine normale' : '🪶 Alléger cette semaine'}</button>` : ''}
    <button class="btn block" style="margin-top:8px" data-a="enIcs">📅 Mettre 4 semaines dans mon agenda</button>
    <details class="data" style="margin-top:12px"><summary>Kilomètres par mois</summary><table class="ent"><tr><th></th><th>Vélo</th><th>Course</th></tr>${enMonths(p).map(([m, v]) => `<tr><td>${capF(new Date(m + '-15T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</td><td>${Math.round(v.velo)} km</td><td>${Math.round(v.course)} km</td></tr>`).join('')}</table><p class="tiny dim">Fait jusqu’à hier, prévu ensuite, épreuves comprises.</p></details>
    <details class="data"><summary>D’où viennent ces chiffres ?</summary><div class="small muted">${G.map(g => `<p><b>${esc(goalName(g))}</b> : ${enWhy(e, g)}</p>`).join('')}
      <p><b>Grosse semaine ≈ distance de l’épreuve.</b> 184 triathlètes amateurs qui ont terminé un Ironman (180 km de vélo, 42 km de course) s’entraînaient en moyenne sur 194 km de vélo et 45 km de course par semaine. L’appli applique ce rapport à ta part de l’épreuve.</p>
      <p><b>Sortie longue à pied : +10 % au maximum</b> par rapport à la plus longue des 30 derniers jours. Au-delà, les blessures augmentent dans une étude sur 5 205 coureurs. L’écart d’une semaine à l’autre n’y était pas lié.</p>
      <p><b>Surtout du facile.</b> Dans une préparation Ironman suivie sur 9 triathlètes, environ deux tiers du temps se passait à faible intensité.</p>
      <p><b>Affûtage :</b> réduire le volume de 41 à 60 % sur 3 semaines au plus, sans toucher à l’intensité.</p>
      <p><b>Choix de l’appli</b>, sans étude précise derrière : la semaine légère toutes les 4 semaines (l’étude de Lalonde en plaçait une sur trois), les +10 % par semaine au plus, la longueur et le dénivelé des sorties à vélo, l’objectif avant un stage et l’ordre des séances.</p></div>${['rust2011', 'frandsen2025', 'munoz2014', 'wang2023', 'bosquet2007', 'fokkema2020', 'lalonde2020', 'ronnestad2014'].map(k => `<div class="src">${esc(SOURCES[k])}</div>`).join('')}</details>
    <button class="btn block" style="margin-top:12px" data-a="enOff">Mettre le mode en pause</button><button class="btn ghost block" data-a="closeModal">Fermer</button>`);
  const box = $('#modal .enc .on'); if (box && !keep) box.scrollIntoView({ block: 'nearest', inline: 'center' }); if (y) $('#modal .sheet').scrollTop = y;
}

/* ================= Réglage en 5 étapes ================= */
const EN_ST = ['Tes objectifs', 'Où tu en es', 'Ce que tu fais déjà', 'Tes disponibilités', 'Ton plan'];
function enDraft(p) {
  if (p.endu && p.endu.av) return JSON.parse(JSON.stringify(p.endu));
  const s = enScan(p), w = regPlan(p), mu = wkRow(w, 'weekdays'), fx = [];
  [['natation', 60], ['course', 60], ['velo', 60]].forEach(([k, m]) => wkRow(w, k).forEach(d => { if (k === 'natation') fx.push({ id: uid(), k, d, min: m, n: 'Natation', hard: false }); }));
  const e = { on: false, goals: [], b0: s ? s.b : 30, r0: s ? s.r : 15, lb0: s ? s.lb : 30, lr0: s ? s.lr : 8, vb: (s && s.vb) || 23, vr: (s && s.vr) || 9.5, fx, av: [60, 60, 60, 60, 60, 180, 180], alt: {}, ht: false, pl: null, ov: {}, ez: {}, hist: {}, scan: s };
  mu.forEach(d => { e.av[d] = Math.max(e.av[d], enMuMin(p)); }); return e;
}
function enOpen(st) { const p = P(), k = UI.enKeep, e = enDraft(p); if (k && k.id === p.id) { e.goals = k.goals; st = 1; } UI.enKeep = null; UI.en = { st: st || 0, e }; enWiz(); }
const stepper = (k, v, d, t) => `<span class="stq"><button data-a="enStep" data-k="${k}" data-d="${-d}" aria-label="Moins">−</button><b>${t}</b><button data-a="enStep" data-k="${k}" data-d="${d}" aria-label="Plus">+</button></span>`;
const enIn = (k, v, l, u, a) => `<label class="field"><span>${l}</span><input inputmode="decimal" data-en="${k}" value="${v == null ? '' : esc(String(v).replace('.', ','))}" ${a || ''}>${u ? `<span class="tiny dim">${u}</span>` : ''}</label>`;
function enWiz(keep) {
  const U = UI.en, e = U.e, p = P(), sh = $('#modal .sheet'), y = keep && sh ? sh.scrollTop : 0; let h = '';
  if (U.st === 0) {
    h = `<p class="small muted">Ajoute une ou plusieurs épreuves : le plan les enchaîne. Sans épreuve, il t’aide juste à rouler et courir régulièrement.</p>
      ${(e.goals || []).map((g, i) => `<div class="card" style="margin:8px 0"><div class="row between" style="flex-wrap:nowrap"><b>${EN_T[g.t].i} ${EN_T[g.t].l}</b><button class="btn sm ghost" data-a="enGDel" data-v="${i}" aria-label="Retirer">✕</button></div>
        <label class="field"><span>Nom</span><input data-en="goals.${i}.n" value="${esc(g.n || '')}" placeholder="${esc(EN_T[g.t].l.split(' :')[0])}"></label>
        <div class="grid2"><label class="field"><span>${g.t === 'stage' ? 'Premier jour' : 'Date'}</span><input type="date" data-en="goals.${i}.d" value="${esc(g.d || '')}" min="${todayISO()}"></label>
        ${g.t === 't24' ? enIn(`goals.${i}.team`, g.team, 'Taille de l’équipe') : g.t === 'stage' ? enIn(`goals.${i}.days`, g.days, 'Nombre de jours') : g.t === 'tri' ? `<label class="field"><span>Format</span><select data-en="goals.${i}.f">${Object.entries(TRI_F).map(([k, f]) => `<option value="${k}" ${g.f === k ? 'selected' : ''}>${k} (${f[0]} et ${fmt(f[1])} km)</option>`).join('')}</select></label>` : enIn(`goals.${i}.km`, g.km, 'Distance (km)')}</div>
        ${g.t === 'stage' ? `<div class="grid2">${enIn(`goals.${i}.km`, g.km, 'Km par jour')}${enIn(`goals.${i}.dp`, g.dp, 'D+ par jour (m)')}</div>` : g.t === 'cyclo' || g.t === 'course' ? enIn(`goals.${i}.dp`, g.dp, 'Dénivelé D+ (m), facultatif') : ''}</div>`).join('')}
      <div class="opts" style="margin-top:8px">${T24_L.d >= todayISO() && !(e.goals || []).some(g => g.t === 't24') ? `<button class="opt" data-a="enGAdd" data-v="lux"><b>🏁 T24 Luxembourg, 29-30 mai 2027</b><small>Boucles de 700 m, 15 km et 4,5 km</small></button>` : ''}${Object.entries(EN_T).map(([k, t]) => `<button class="opt" data-a="enGAdd" data-v="${k}"><b>${t.i} ${t.l}</b><small>${t.s}</small></button>`).join('')}</div>
      ${(e.goals || []).length ? '' : `<div class="card" style="margin-top:10px"><h3>Sans épreuve</h3><div class="grid2">${enIn('fb', e.fb ?? 40, 'Vélo visé', 'km par semaine')}${enIn('fr', e.fr ?? 20, 'Course visée', 'km par semaine')}</div></div>`}`;
  } else if (U.st === 1) {
    const s = e.scan || enScan(p);
    h = `${s ? `<div class="alert info"><span class="ic">📊</span><div>J’ai lu tes ${s.n} activités des 4 dernières semaines. Corrige si ce n’est pas représentatif.</div></div>` : `<p class="small muted">Je n’ai pas assez d’activités pour calculer ces chiffres : corrige-les, une estimation suffit. Tu utilises Strava ? <a href="#" data-a="enStrava">Importe d’abord ton historique</a>, puis reviens.</p>`}
      <h3>Une semaine normale en ce moment</h3><div class="grid2">${enIn('b0', e.b0, 'Vélo', 'km par semaine')}${enIn('r0', e.r0, 'Course', 'km par semaine, club compris')}</div>
      <h3>Ta plus longue sortie du dernier mois</h3><div class="grid2">${enIn('lb0', e.lb0, 'Vélo', 'km')}${enIn('lr0', e.lr0, 'Course', 'km')}</div>
      <h3>Ta vitesse quand c’est tranquille</h3><div class="grid2">${enIn('vb', e.vb, 'Vélo', 'km/h')}${enIn('vr', e.vr, 'Course', `km/h${num(e.vr) ? ` (${Math.floor(60 / num(e.vr))} min ${String(Math.round(60 / num(e.vr) % 1 * 60) % 60).padStart(2, '0')} au km)` : ''}`)}</div>
      <label class="chk"><input type="checkbox" data-en="ht" ${e.ht ? 'checked' : ''}> J’ai un home trainer</label>`;
  } else if (U.st === 2) {
    const mu = wkRow(regPlan(p), 'weekdays');
    h = `<p class="small muted">Les séances que tu fais de toute façon : club, VMA, piscine… Le plan se construit autour.</p>
      <div class="card" style="margin:8px 0"><div class="row between"><span>🏋️ <b>Muscu</b> <span class="small muted">${mu.length ? mu.map(d => DAYS[d]).join(', ') + ` · ${enMuMin(p)} min` : 'aucun jour choisi'}</span></span></div><div class="tiny dim">Ces jours viennent de ton programme. Ils ne bougent pas.</div></div>
      ${(e.fx || []).map((f, i) => `<div class="card" style="margin:8px 0"><div class="row between" style="flex-wrap:nowrap"><b>${{ course: '🏃 Course', velo: '🚴 Vélo', natation: '🏊 Natation' }[f.k]}</b><button class="btn sm ghost" data-a="enFDel" data-v="${i}" aria-label="Retirer">✕</button></div>
        <label class="field"><span>Nom</span><input data-en="fx.${i}.n" value="${esc(f.n || '')}"></label><div class="days7">${DAYS.map((d, j) => `<button class="wkd ${f.d === j ? 'on' : ''}" data-a="enFDay" data-v="${i}" data-d="${j}">${d}</button>`).join('')}</div>
        <div class="row between" style="margin-top:8px"><span class="small">Durée</span>${stepper(`fx.${i}.min`, f.min, 15, hm(f.min))}</div>${f.k === 'natation' ? '' : `<label class="chk"><input type="checkbox" data-en="fx.${i}.hard" ${f.hard ? 'checked' : ''}> Séance intense (VMA, seuil, côtes)</label>`}</div>`).join('')}
      <div class="row" style="margin-top:10px"><button class="btn" data-a="enFAdd" data-v="vma">+ VMA au club</button><button class="btn" data-a="enFAdd" data-v="course">+ Course</button><button class="btn" data-a="enFAdd" data-v="velo">+ Vélo</button><button class="btn" data-a="enFAdd" data-v="natation">+ Natation</button></div>`;
  } else if (U.st === 3) {
    const mu = wkRow(regPlan(p), 'weekdays'), cw = weekStartISO(todayISO()), par = Math.abs(wkIdx(cw)) % 2;
    h = `<p class="small muted">Combien de temps de sport est possible chaque jour, <b>muscu et club compris</b> ? Mets 0 pour un jour de repos.</p>
      <div class="list">${DAYS.map((d, i) => { const l = [mu.includes(i) ? `muscu ${enMuMin(p)} min` : '', ...(e.fx || []).filter(f => f.d === i).map(f => `${esc(f.n || f.k)} ${hm(f.min)}`)].filter(Boolean), a = (e.alt || {})[i]; return `<div class="it" style="display:block"><div class="row between" style="flex-wrap:nowrap"><span><b>${['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'][i]}</b></span>${stepper(`av.${i}`, e.av[i], 15, e.av[i] ? hm(e.av[i]) : 'Repos')}</div><div class="row between" style="margin-top:4px;gap:6px"><span class="tiny dim">${l.join(' · ')}</span>${e.av[i] ? `<button class="chip" style="cursor:pointer" data-a="enAlt2" data-v="${i}">${a == null ? 'chaque semaine' : a === par ? '1 sur 2, dès cette semaine' : '1 sur 2, dès la prochaine'}</button>` : ''}</div></div>`; }).join('')}</div>
      <label class="field" style="margin-top:12px"><span>Jour de la longue sortie à vélo</span><select data-en="pl"><option value="">Choisis pour moi</option>${['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'].map((d, i) => `<option value="${i}" ${String(e.pl) === String(i) ? 'selected' : ''}>${d}</option>`).join('')}</select><span class="tiny dim">Vous vous préparez à deux ? Choisissez le même jour sur vos deux téléphones.</span></label>`;
  } else {
    h = enTry(e, q => {
      const S = enSim(q), K = Object.keys(S), cw = weekStartISO(todayISO()), a = K.find(w => w > cw && enWeek(q, w).ph.up) || K[0], W = enWeek(q, a), top = K.map(w => enWeek(q, w)).filter(Boolean).sort((x, y) => (y.b + y.r * 3) - (x.b + x.r * 3))[0], nt = top && top.n, gap = nt ? [top.b < nt.b * .85 && nt.ub ? `${kmF(top.b)} km de vélo pour ${kmF(nt.b)} conseillés` : '', top.r < nt.r * .85 && nt.ur ? `${kmF(top.r)} km de course pour ${kmF(nt.r)} conseillés` : ''].filter(Boolean) : []; if (!W) return '<p>Vérifie la date de ton objectif.</p>';
      const wk = X => `<div class="endays">${DAYS.map((d, i) => { const l = X.s.filter(x => x.d === i), mu = wkRow(planBase0(q, X.ws), 'weekdays').includes(i), ev = X.ev.find(g => g.d <= addDaysISO(X.ws, i) && goalEnd(g) >= addDaysISO(X.ws, i)); return `<div class="end"><div class="endd"><b>${d}</b></div><div style="flex:1" class="small">${[mu ? '🏋️ Muscu' : '', ...l.map(x => `${enIc(q, x, addDaysISO(X.ws, i))} ${esc(enInfo(q, x, addDaysISO(X.ws, i)).t)} · ${enSub(x)}`), ev ? '🏁 ' + esc(goalName(ev)) : ''].filter(Boolean).join('<br>') || '<span class="dim">Repos</span>'}</div></div>`; }).join('')}</div>`;
      return `<h3>Semaine du ${fdate(a)}</h3><p class="small muted" style="margin-top:0">${kmF(W.b)} km de vélo, ${kmF(W.r)} km de course, ${hm(W.min)} hors muscu</p>${wk(W)}
        ${top && top.ws !== a ? `<details class="data"><summary>Ta plus grosse semaine : ${fdate(top.ws)}, ${kmF(top.b)} km de vélo et ${kmF(top.r)} km de course</summary>${wk(top)}</details>` : ''}
        ${gap.length ? `<div class="alert info"><span class="ic">⏱</span><div>Avec ce temps libre et ton niveau de départ, ta plus grosse semaine atteint ${gap.join(' et ')}. Le plan garde les sorties les plus importantes. Pour t’en approcher, ajoute du temps à l’étape précédente, surtout le week-end.</div></div>` : ''}
        <p class="tiny dim">Le plan se recale chaque lundi sur ce que tu as vraiment fait. Si tu as une maladie, une blessure ou une longue interruption, demande un avis médical avant de monter en volume.</p>`;
    });
  }
  const n = EN_ST.length;
  openModal(`<div class="nvp"><i style="width:${Math.round((U.st + 1) / n * 100)}%"></i></div><h2>${EN_ST[U.st]}</h2>${h}<div class="row" style="margin-top:14px;flex-wrap:nowrap"><button class="btn" data-a="${U.st ? 'enBack' : 'closeModal'}">${U.st ? 'Retour' : 'Annuler'}</button><button class="btn primary" style="flex:1" data-a="${U.st === n - 1 ? 'enSave' : 'enFwd'}">${U.st === n - 1 ? (e.on ? 'Enregistrer' : 'Activer le mode') : 'Continuer'}</button></div>`);
  $('#modal .sheet').scrollTop = y;
}
/* aperçu : calcule sur une copie du profil, sans rien enregistrer */
function enTry(e, fn) { const p = P(), c = EN_C; EN_C = {}; try { return fn({ ...p, endu: { ...enFix(e), on: true } }); } finally { EN_C = c; } }
const enFix = e => { const f = JSON.parse(JSON.stringify(e)); ['b0', 'r0', 'lb0', 'lr0', 'vb', 'vr', 'fb', 'fr'].forEach(k => { f[k] = Math.max(0, num(f[k]) || 0); }); f.vb = Math.min(50, Math.max(8, f.vb || 23)); f.vr = Math.min(22, Math.max(4, f.vr || 9.5)); f.goals = goalsOf(f); f.d0 = f.d0 || todayISO(); f.pl = f.pl === '' ? null : f.pl; delete f.scan; return f; };
function enSaveCheck(e, st) {
  if (st === 0) { const g = (e.goals || []).find(x => !isDay(x.d) || goalEnd(x) < todayISO()); if (g) return `Indique une date à venir pour « ${goalName(g)} »`; if ((e.goals || []).some(x => ['stage', 'cyclo', 'course'].includes(x.t) && !(num(x.km) > 0))) return 'Indique la distance'; if ((e.goals || []).some(x => x.t === 'stage' && !(num(x.days) > 0))) return 'Indique le nombre de jours'; }
  if (st === 1 && (!(num(e.vb) > 0) || !(num(e.vr) > 0))) return 'Indique tes vitesses';
  if (st === 3 && !e.av.some(x => x > 0)) return 'Garde au moins un jour disponible'; return '';
}

/* ================= Agenda ================= */
function enIcs() {
  const p = P(), td = todayISO(), ev = [], stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', T = s => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  for (let i = 0; i < 4; i++) { const ws = addDaysISO(weekStartISO(td), 7 * i); planList(p, ws).forEach(x => { if (!enMan(p, x.k) || x.d < td) return; const s = enFind(p, x.k, x.from); if (!s) return; const f = enInfo(p, s, x.from); ev.push(['BEGIN:VEVENT', `UID:pao-${p.id}-${x.from}-${x.k}@pao`, 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + x.d.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + addDaysISO(x.d, 1).replace(/-/g, ''), `SUMMARY:${T(`${enIc(p, s, x.from)} ${f.t} (${enSub(s)})`)}`, `DESCRIPTION:${T(f.st.join('\n'))}`, 'TRANSP:TRANSPARENT', 'END:VEVENT'].join('\r\n')); }); }
  if (!ev.length) { toast('Rien de prévu sur 4 semaines'); return; } if (FRAMED) { toast('Téléchargement bloqué dans l’aperçu : utilise la version installée'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PAO//Progress Adapt Overcome//FR', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' })); a.download = `PAO-velo-course-${td}.ics`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast(`${ev.length} séances : ouvre le fichier pour les ajouter à ton agenda`);
}

/* ================= Actions ================= */
const enPath = (k, v) => { const a = k.split('.'), o = a.slice(0, -1).reduce((x, y) => x[y], UI.en.e); o[a[a.length - 1]] = v; };
const enGet = k => k.split('.').reduce((x, y) => x[y], UI.en.e);
Object.assign(A, {
  enGo: () => { const p = P(); if (enOn(p)) { UI.enW = null; enPlanModal(); } else if (p.endu && p.endu.av) enResume(); else enOpen(); },
  enPlan: () => { UI.enW = null; enPlanModal(); }, enWk: el => { if (el.dataset.v) { UI.enW = el.dataset.v; enPlanModal(1); } }, enEdit: () => enOpen(0), enNew: () => { delete P().endu; enOpen(0); },
  enOff: () => { const e = P().endu; e.on = false; save(); closeModal(); render(); toast('Mode vélo et course en pause : tes réglages sont gardés'); },
  enBackOn: () => { const p = P(), e = p.endu, cw = todayISO(); e.on = true; if (!goalsOf(e).some(g => goalEnd(g) >= cw) && goalsOf(e).length) { e.on = false; toast('Tes épreuves sont passées : ajoute un objectif'); enOpen(0); return; } const s = enScan(p); if (dayDiff(e.d0, cw) > 20 && s) Object.assign(e, { d0: cw, b0: s.b, r0: s.r, lb0: s.lb, lr0: s.lr }); save(); closeModal(); render(); toast('Mode vélo et course activé'); },
  enGAdd: el => { const e = UI.en.e, v = el.dataset.v; e.goals = e.goals || []; e.goals.push(v === 'lux' ? { id: uid(), t: 't24', n: T24_L.n, d: T24_L.d, team: 2 } : { id: uid(), t: v, d: '', ...(v === 't24' ? { team: 2 } : v === 'stage' ? { days: 5, km: 90, dp: 1500 } : v === 'tri' ? { f: 'M' } : {}) }); enWiz(); },
  enGDel: el => { UI.en.e.goals.splice(+el.dataset.v, 1); enWiz(1); }, enFDel: el => { UI.en.e.fx.splice(+el.dataset.v, 1); enWiz(1); },
  enFAdd: el => { const v = el.dataset.v, e = UI.en.e; e.fx = e.fx || []; const k = v === 'vma' ? 'course' : v, used = e.fx.filter(f => f.k === k).map(f => f.d), d = [2, 1, 3, 0, 4, 5, 6].find(i => !used.includes(i)); if (d == null) return; e.fx.push({ id: uid(), k, d, min: 60, hard: v === 'vma', n: { vma: 'VMA au club', course: 'Course du club', velo: 'Vélo du club', natation: 'Natation' }[v] }); enWiz(1); $('#modal .sheet').scrollTop = 1e5; },
  enFDay: el => { const L = UI.en.e.fx, f = L[+el.dataset.v], d = +el.dataset.d; if (L.some(x => x !== f && x.k === f.k && x.d === d)) { toast('Tu as déjà la même activité ce jour-là'); return; } f.d = d; enWiz(1); },
  enStep: el => { const k = el.dataset.k, lo = k.startsWith('fx') ? 15 : 0, d = +el.dataset.d; let v = Math.min(600, Math.max(lo, (num(enGet(k)) || 0) + d)); enPath(k, v); enWiz(1); },
  enAlt2: el => { const e = UI.en.e, i = +el.dataset.v, par = Math.abs(wkIdx(weekStartISO(todayISO()))) % 2; e.alt = e.alt || {}; if (e.alt[i] == null) e.alt[i] = par; else if (e.alt[i] === par) e.alt[i] = 1 - par; else delete e.alt[i]; enWiz(1); },
  enBack: () => { UI.en.st--; enWiz(); },
  enFwd: () => { const U = UI.en, w = enSaveCheck(U.e, U.st); if (w) { toast(w); return; } if (U.st === 2) { const mu = wkRow(regPlan(P()), 'weekdays'); U.e.av = U.e.av.map((a, i) => Math.max(a, (a || U.e.fx.some(f => f.d === i) || mu.includes(i)) ? (mu.includes(i) ? enMuMin(P()) : 0) + U.e.fx.filter(f => f.d === i).reduce((s, f) => s + (num(f.min) || 0), 0) : 0)); } U.st++; enWiz(); },
  enSave: () => { const p = P(), e = enFix(UI.en.e), o = p.endu || {}, same = ['b0', 'r0', 'lb0', 'lr0'].every(k => num(o[k]) === e[k]); if (!same || !o.d0) e.d0 = todayISO(); e.on = true; p.endu = e; UI.en = null; UI.enW = null; save(); closeModal(); UI.tab = 'home'; render(); scrollTo(0, 0); toast('Mode vélo et course activé'); },
  enStrava: () => { UI.enKeep = { id: P().id, goals: UI.en.e.goals || [] }; closeModal(); A.findProf ? A.findProf({ dataset: { v: 'save' } }) : A.tab({ dataset: { v: 'prof' } }); toast('Cherche « Importer depuis Strava », puis reviens ici'); },
  enSee: el => enSheet(el.dataset.v),
  enAlt: () => { const K = UI.enK, f = enInfo(P(), K.x, K.from), i = f.L.findIndex(v => v[0] === f.id), n = f.L[(i + 1) % f.L.length]; enOv(K.key, { v: n[0] }); enSheet(K.key); },
  enHT: () => { const K = UI.enK; enOv(K.key, { ht: !enIndoor(P(), K.x, K.from), v: null }); enSheet(K.key); },
  enBike: () => { const K = UI.enK; enOv(K.key, { bike: K.x.k0 ? null : 1, v: null }); enSheet(K.key); },
  enSkip: () => { const K = UI.enK, id = P().id; enOv(K.key, { skip: 1 }); closeModal(); undoBar(`${K.t} : retirée`, () => { if (P().id !== id) return; enOv(K.key, { skip: null }); }); },
  enRain: () => { const K = UI.enK, e = P().endu; openModal(`<h2>Mauvais temps ?</h2><div class="opts"><button class="opt" data-a="enMove"><b>📅 Déplacer la sortie</b><small>Le mieux, si un autre jour est libre</small></button>${e.ht ? `<button class="opt" data-a="enRainHT"><b>🏠 La faire sur home trainer</b><small>Raccourcie à ${hm(Math.min(120, K.x.min))} : deux heures suffisent en intérieur (choix de l’appli)</small></button>` : ''}<button class="opt" data-a="enSkip"><b>Pas cette fois</b></button></div><button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Annuler</button>`); },
  enRainHT: () => { const K = UI.enK; openModal(`<h2>🏠 Sortie longue sur home trainer</h2><ol class="ens"><li>20 min faciles.</li><li>Alterne 10 min tranquilles et 5 min un peu plus fortes, jusqu’à ${hm(Math.min(120, K.x.min) - 10)}.</li><li>10 min faciles pour finir.</li></ol><p class="small muted">Un ventilateur, deux bidons, un film. Descends de selle quelques minutes si besoin.</p>${K.d <= todayISO() ? `<button class="btn primary block" data-a="enDone" data-v="${Math.min(120, K.x.min)}">C’est fait</button>` : ''}<button class="btn ghost block" data-a="closeModal">Fermer</button>`); },
  enMove: () => { const K = UI.enK, p = P(), x = planOn(p, K.d).find(y => y.k === K.x.k && y.from === K.from) || { t: 'p', k: K.x.k, d: K.d, from: K.from, n: K.t, sub: '', col: CARDIO[K.x.k].col }; mvOpen([x], K.d); },
  enDone: el => { const K = UI.enK, m = +(el.dataset.v || K.x.min), d = K.d > todayISO() ? todayISO() : K.d, km = K.x.k === 'natation' || K.x.fx ? '' : kmR(K.x.km * m / K.x.min); A.logCardio({ dataset: { v: K.x.k } }); Object.assign(UI.cardio, { d, min: m, dist: String(km), note: K.t }); document.querySelectorAll('#modal [data-f=cd]').forEach(i => { const v = UI.cardio[i.dataset.k]; if (v != null) i.value = i.dataset.k === 'dist' ? String(v).replace('.', ',') : v; }); const h = $('#modal h2'); if (h) h.insertAdjacentHTML('afterend', '<p class="small muted">Prérempli avec le prévu : corrige avec tes vrais chiffres.</p>'); },
  enEz: el => { const e = P().endu, w = el.dataset.v; e.ez = e.ez || {}; if (e.ez[w]) delete e.ez[w]; else e.ez[w] = 1; save(); render(); enPlanModal(1); }, enIcs: () => enIcs(),
});
function enResume() { const e = P().endu, g = enNext(e); openModal(`<h2>Vélo et course</h2><p class="small muted">Le mode est en pause. Tes réglages sont gardés${g ? ` : ${esc(goalName(g))}, ${fdate(g.d)}` : ''}.</p><button class="btn primary block" data-a="enBackOn">Réactiver</button><button class="btn block" style="margin-top:8px" data-a="enEdit">Changer les réglages</button><button class="btn ghost block" data-a="closeModal">Fermer</button>`); }
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.en; if (!k || !UI.en) return; enPath(k, e.target.type === 'checkbox' ? e.target.checked : e.target.value); });

/* ================= Où ça apparaît ================= */
const enCard = p => { const e = p.endu, on = enOn(p), g = e && enNext(e); return `<div class="card"><h3>Vélo et course</h3><p class="small muted">Prépare une épreuve ou roule et cours régulièrement : l’appli place les séances autour de ta muscu, selon ton temps libre. Sans ce mode, tu notes simplement tes distances.</p><label class="chk"><input type="checkbox" data-entog="1" ${on ? 'checked' : ''}> Mode vélo et course ${on ? 'activé' : 'désactivé'}</label>${g ? `<div class="small" style="margin:4px 0 8px">${EN_T[g.t].i} ${esc(goalName(g))} · ${fdate(g.d)}</div>` : ''}${e && e.av ? `<div class="row"><button class="btn" data-a="${on ? 'enPlan' : 'enBackOn'}">${on ? 'Mon plan' : 'Réactiver'}</button><button class="btn" data-a="enEdit">Réglages</button></div>` : '<button class="btn primary block" data-a="enGo">Commencer</button>'}</div>`; };
tidyProf = (base => function (w) { const c = [...w.children].find(x => x.classList.contains('card') && /^Fiche de/.test(titleOf(x))); if (c) c.insertAdjacentHTML('afterend', enCard(P())); base(w); })(tidyProf);
PROF_G.splice(1, 0, ['endu', 'Vélo et course', 'Préparer une épreuve, activer ou couper le mode', /^Vélo et course/]);
document.addEventListener('change', e => { if (!e.target.dataset.entog) return; const p = P(); setTimeout(() => { if (enOn(p)) A.enOff(); else { render(); A.enGo(); } }, 0); });
TOOLS[0][1].push(['endu', '🚴', 'Vélo et course', 'Préparer une épreuve']);
A.tool = (base => function (el) { if (el.dataset.v === 'endu') A.enGo(); else base(el); })(A.tool);
FIND.push({ i: '🚴', t: 'Vélo et course', s: 'Préparer une épreuve, séances et disponibilités', go: ['enGo', {}], w: 'endurance triathlon t24 marathon trail cyclo stage home trainer fartlek plan disponibilite objectif velo course mode' });
/* calendrier : nom et détail de la séance prévue */
planOn = (base => function (p, d, names) { return base(p, d, names).map(x => { if (!enMan(p, x.k)) return x; const s = enFind(p, x.k, x.from); return s ? { ...x, n: enInfo(p, s, x.from).t, sub: `${CARDIO[x.k].l} · ${enSub(s)}${x.sub === 'prévue' ? '' : ` · ${x.sub}`}`, en: `${x.from}|${s.k0 || s.k}` } : x; }); })(planOn);
mvLine = (base => (x, btn) => base(x, x.en ? btn.replace('<button class="btn sm primary"', `<button class="btn sm ghost" data-a="enSee" data-v="${x.en}">Voir</button><button class="btn sm primary"`) : btn))(mvLine);
/* objectifs de la semaine : vélo, course et natation sont gérés ici */
wkRows = (base => p => base(p).filter(([k]) => !enMan(p, k)))(wkRows);
weekModal = (base => function () { base(); const p = P(), b = $('#modal [data-a=wkSave]'); if (enOn(p) && b) b.insertAdjacentHTML('beforebegin', '<div class="alert info"><span class="ic">🚴</span><div>Course, vélo et natation sont placés par le mode « Vélo et course ». <a href="#" data-a="enEdit">Changer ses réglages</a></div></div>'); })(weekModal);
/* garde le prévu de la semaine en cours : il sert au graphique et aux trophées une fois la semaine passée */
render = (base => function () {
  const r = base.apply(this, arguments), p = P(), e = p && enOn(p); if (!e) return r; const ws = weekStartISO(todayISO()), W = enWeek(p, ws); if (!W) return r;
  const v = { b: Math.round(W.b), r: Math.round(W.r * 10) / 10, n: W.s.length }, o = (e.hist = e.hist || {})[ws]; if (!o || o.b !== v.b || o.r !== v.r || o.n !== v.n) { e.hist[ws] = v; save(); } return r;
})(render);
const enKept = p => { const e = p.endu; if (!e || !e.hist) return 0; const cw = weekStartISO(todayISO()); return Object.keys(e.hist).filter(ws => { const h = e.hist[ws]; return ws < cw && h.n >= 2 && enSum(p, e, ws, addDaysISO(ws, 6)).n >= Math.ceil(h.n * .8); }).length; };
TRO.push(['endu', 'Prépa tenue', 'Semaines du mode vélo et course où tu as fait au moins 4 séances prévues sur 5. Les semaines légères comptent autant que les grosses.', p => enKept(p), v => `${v} semaine${v > 1 ? 's' : ''}`, [[1, '🧭', 'Première semaine tenue'], [4, '🚲', '4 semaines tenues'], [12, '🌙', '12 semaines tenues']]]);
