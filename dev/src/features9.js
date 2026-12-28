/* PAO v2.2 — séance créée à partir de la carte des muscles */
'use strict';

/* vrais blocs Tabata : 8 × 20/10 par exercice, pause entre les blocs */
wodTotal = (base => c => c.block ? (c.trounds / c.block) * c.block * (c.work + c.rest) + (c.trounds / c.block - 1) * c.brk : base(c))(wodTotal);
wodState = (base => now => {
  const w = WOD, c = w.cfg; if (!c.block) return base(now);
  const el = (now - w.t0 - w.paused) / 1000, tot = wodTotal(c), cyc = c.work + c.rest, B = c.block * cyc;
  if (el < 0) return { phase: 'Prêt', left: Math.ceil(-el), pre: true };
  if (el >= tot) return { done: true, el: tot };
  const b = Math.floor(el / (B + c.brk)), x = el - b * (B + c.brk), n = c.trounds / c.block;
  if (x >= B) return { phase: 'Pause', left: Math.ceil(B + c.brk - x), rest: true, round: b * c.block + c.block - 1, el };
  const r = Math.floor(x / cyc), y = x - r * cyc, round = b * c.block + r;
  return y < c.work ? { phase: `Bloc ${b + 1}/${n} · effort ${r + 1}/${c.block}`, left: Math.ceil(c.work - y), work: true, round, el } : { phase: 'Récup', left: Math.ceil(cyc - y), rest: true, round, el };
})(wodState);

const MG_FMT = { classique: 'Classique', emom: 'EMOM', amrap: 'AMRAP', tabata: 'Tabata', circuit: 'Circuit', fortime: 'For Time' };
const MG_GOAL = { hypertrophie: 'Hypertrophie', force: 'Force', endurance: 'Endurance musculaire' };
/* doses des séances classiques : zones usuelles de l’ACSM (force lourde et peu de reps, hypertrophie large plage, endurance reps hautes) */
const MG_DOSE = {
  hypertrophie: { comp: [3, 8, 12, 8, 120], iso: [3, 12, 15, 8.5, 60] },
  force: { comp: [4, 4, 6, 8, 180], iso: [3, 8, 10, 8, 90] },
  endurance: { comp: [3, 15, 20, 7, 60], iso: [2, 15, 20, 7.5, 45] },
};
const GRP = { haut: ['pec', 'dos', 'epa', 'bic', 'tri'], bas: ['quad', 'isch', 'fess', 'mol'] };
const mgCareful = p => (p.info.public || 'standard') !== 'standard';
const mgLevel = p => p.program ? p.program.level : +p.info.level || 2;
function mgFresh(p) { const fat = recoveryState(p), ws = weekStartISO(todayISO()), vol = loggedVolume(p.sessions || [], ws, addDaysISO(ws, 6)); return Object.keys(MUSCLES).map(m => ({ m, fat: fat[m], vol: vol[m] })).sort((a, b) => a.fat - b.fat || a.vol - b.vol); }
function mgInit() {
  const p = P(), own = equipSet(p), g = p.program && p.program.goal;
  return { sel: [], dur: 45, fmt: 'classique', goal: ['force', 'puissance'].includes(g) ? 'force' : g === 'endurance' ? 'endurance' : 'hypertrophie', ss: false, seed: 0, items: null,
    eq: EXP_EQ.filter(([k]) => expHas(k, own)).map(x => x[0]) };
}
/* choix du meilleur exercice pour un muscle : cible directe, familles variées, et on épargne les muscles non choisis encore fatigués */
function mgScore(e, m, c) {
  let s = e.m[0] === m ? 6 : 4;
  e.m.forEach(x => { if (x === m) return; s += c.sel.includes(x) ? (c.cover[x] ? 0.3 : 2) : c.fat[x] >= 0.65 ? -7 : c.fat[x] >= 0.35 ? -3 : -0.5; });
  e.s.forEach(x => { if (!c.sel.includes(x)) s += c.fat[x] >= 0.65 ? -1.5 : c.fat[x] >= 0.35 ? -0.5 : 0; });
  s += c.cover[m] ? (e.t === 'iso' ? 1.5 : 0) : (e.t === 'comp' ? 2 : 0);
  if (c.pat[e.p]) s -= 3 * c.pat[e.p];
  if ((c.p.e1rm || {})[e.id]) s += 1;
  if (e.load === 'poids' && e.t === 'comp') s -= 0.6;
  if (c.goal === 'force' && c.fmt === 'classique' && e.load === 'barre') s += 1.5;
  if (c.careful) s += e.senior ? 3 : -1;
  if (e.id === 'tibial') s -= 2;
  if (c.seed) { let h = c.seed * 7919; for (const ch of e.id) h = (h * 31 + ch.charCodeAt(0)) % 9973; s += h / 9973 * 5; }
  return s;
}
function mgPick(m, c) {
  const all = Object.values(EX).filter(e => !e.hidden && !['course_pied', 'marche_rapide', 'atr_tenue'].includes(e.id) && vAuto(P(), e.id) && !(c.fmt === 'classique' ? NOSTR : ['plyo', 'power', 'bal']).includes(e.t) && c.ok(e));
  const direct = all.filter(e => e.m.includes(m)), l = (direct.length ? direct : all.filter(e => e.s.includes(m))).filter(e => !c.used.has(e.id)); // sans exercice direct : travail en muscle secondaire
  return l.map(e => [mgScore(e, m, c), e]).sort((a, b) => b[0] - a[0]).map(x => x[1])[0] || null;
}
function mgDose(e, o, careful, lvl, few) {
  const t = MG_DOSE[o.goal][e.t === 'comp' ? 'comp' : 'iso'];
  let [sets, a, b, rpe, rest] = t;
  if (e.t === 'cond' && COND[e.id]) { const cd = COND[e.id], z = cd.m || cd.s || cd.r; return { ex: e.id, role: 'cond', sets: lvl === 1 || careful ? 3 : 4, rMin: z[0], rMax: z[1], rpe: null, rest: 90, ss: false }; }
  if (e.t === 'core') { sets = 3; a = 8; b = 12; rpe = 7; rest = 60; }
  if (e.timed) { a = 20; b = 40; rpe = null; }
  if (lvl === 1) sets = Math.max(2, sets - 1);
  if (few) sets = 2;
  if (careful) { sets = Math.min(3, sets); if (rpe) rpe = Math.min(7, rpe); rest = Math.max(90, rest); if (!e.timed && a < 8) { a = 8; b = 10; } }
  rest = restFor(e.id, e.t === 'comp' ? 'sec' : e.t === 'core' ? 'core' : 'acc', rest, P(), true);
  return { ex: e.id, role: e.t === 'comp' ? 'sec' : e.t === 'core' ? 'core' : 'acc', sets, rMin: a, rMax: b, rpe, rest, ss: false };
}
const mgWork = it => { const e = EX[it.ex], cd = e.t === 'cond' && COND[e.id]; if (cd) return it.rMax * (cd.m ? cd.spu : cd.r ? 3 : 1); return (e.timed ? it.rMax : it.rMax * 3.5 + 10) * (e.uni ? 1.8 : 1); };
function mgMinutes(items) {
  let s = items.some(it => EX[it.ex].t === 'comp') ? 300 : 180;
  toBlocks(items).forEach(b => { const n = Math.max(...b.map(x => x.sets)); s += n * (b.reduce((a, x) => a + mgWork(x), 0) + Math.max(...b.map(x => x.rest))); });
  return Math.round(s / 60);
}
/* superséries : deux exercices sans muscle principal commun, jamais deux barres */
function mgPair(items) {
  const out = [], rest = items.slice(); rest.forEach(x => x.ss = false);
  while (rest.length) { const a = rest.shift(), i = rest.findIndex(b => !EX[a.ex].m.some(m => EX[b.ex].m.includes(m)) && !(EX[a.ex].load === 'barre' && EX[b.ex].load === 'barre')); out.push(a); if (i >= 0) { a.ss = true; out.push(rest.splice(i, 1)[0]); } }
  items.splice(0, items.length, ...out);
}
function mgBuild(o) {
  const p = P(), careful = mgCareful(p), lvl = mgLevel(p), fat = recoveryState(p), classic = o.fmt === 'classique', eq = classic ? equipSet(p) : expressEquipSet(p, o.eq);
  const order = o.sel.slice().sort((a, b) => fat[a] - fat[b]);
  const mk = () => ({ p, sel: o.sel, goal: o.goal, fmt: o.fmt, seed: o.seed, careful, fat, used: new Set(), cover: {}, pat: {}, ok: e => e.lvl <= lvl && (classic ? eqOK(e, eq) : expressOK(e.id, eq, lvl)) });
  const take = (c, e, m0) => { c.used.add(e.id); c.pat[e.p] = (c.pat[e.p] || 0) + 1; e.m.forEach(m => c.cover[m] = (c.cover[m] || 0) + 1); if (m0 && !e.m.includes(m0)) c.cover[m0] = 1; };
  const none = order.filter(m => !mgPick(m, mk()));
  const todo = order.filter(m => !none.includes(m));
  if (!classic) {
    const n = o.fmt === 'tabata' ? { 10: 2, 15: 3, 20: 4, 30: 6 }[o.dur] : Math.max({ 10: 3, 15: 4, 20: 4, 30: 5 }[o.dur], Math.min(6, todo.length)), c = mk(), items = [];
    for (let r = 0; r < 6 && items.length < n; r++) for (const m of todo) { if (items.length >= n) break; if (r === 0 && c.cover[m]) continue; const e = mgPick(m, c); if (e) { take(c, e, m); items.push({ ex: e.id, role: ['core', 'cond'].includes(e.t) ? e.t : e.t === 'comp' ? 'sec' : 'acc', from: e.id }); } }
    return { items, none, miss: todo.filter(m => !c.cover[m]), min: o.dur };
  }
  const run = (few, ss) => {
    const c = mk(), items = [], sets = {}, cap = careful ? 8 : 10;
    for (let r = 0, add = true; r < 5 && add; r++) { add = false; for (const m of todo) {
      if (r === 0 && c.cover[m]) continue;
      const e = mgPick(m, c); if (!e) continue;
      const it = mgDose(e, o, careful, lvl, few); if (r && e.m.some(x => (sets[x] || 0) + it.sets > cap)) continue;
      const t = items.concat(it).map(x => ({ ...x })); if (ss) mgPair(t);
      if (items.length && mgMinutes(t) > o.dur + 2) continue;
      items.push(it); take(c, e, m); e.m.forEach(x => sets[x] = (sets[x] || 0) + it.sets); add = true;
    } }
    const rk = it => ({ comp: 0, iso: 1, core: 2 }[EX[it.ex].t] || 0); items.sort((a, b) => rk(a) - rk(b)); if (ss) mgPair(items);
    return { items, none, miss: todo.filter(m => !c.cover[m]), min: mgMinutes(items), few, ss };
  };
  let best = null; for (const [few, ss] of [[false, o.ss], [true, o.ss], [true, true]]) { const r = run(few, ss); if (!best || r.miss.length < best.miss.length) best = r; if (!r.miss.length) break; }
  return best;
}
function mgPlan() { const o = UI.mg; if (!o.items && o.sel.length) { const r = mgBuild(o); o.items = r.items; o.info = r; } return o; }
const mgList = l => l.map(m => MUSCLES[m].toLowerCase()).join(', ');
function mgNotes(o, p) {
  const fat = recoveryState(p), rd = readyIn(p), n = [], red = o.sel.filter(m => fat[m] >= 0.65); let I = o.info || {};
  if (red.length) n.push(['warn', `Encore fatigué : ${red.map(m => `${MUSCLES[m].toLowerCase()} (≈ ${hTxt(rd[m] || 1)})`).join(', ')}. Tu peux le faire quand même, ou choisir un muscle plus frais.`]);
  const also = [...new Set(o.items.flatMap(it => [...EX[it.ex].m, ...EX[it.ex].s]))].filter(m => !o.sel.includes(m) && fat[m] >= 0.65);
  if (also.length) n.push(['info', `Cette séance sollicite aussi, sans les cibler : ${mgList(also)}, encore en rouge.`]);
  if ((I.none || []).length) n.push(['warn', `Aucun exercice possible avec ce matériel pour : ${mgList(I.none)}.`]);
  const ind = o.sel.filter(m => !o.items.some(it => EX[it.ex].m.includes(m)) && o.items.some(it => EX[it.ex].s.includes(m)));
  if (ind.length) n.push(['info', `Travaillé seulement en muscle secondaire : ${mgList(ind)}. ${(I.miss || []).some(m => ind.includes(m)) ? 'Allonge la durée' : 'Ajoute du matériel'} pour un exercice direct.`]);
  I = { ...I, miss: (I.miss || []).filter(m => !ind.includes(m)) };
  if ((I.miss || []).length) n.push(['warn', `Pas assez de temps pour : ${mgList(I.miss)}. Allonge la durée ou choisis moins de muscles.`]);
  if (o.fmt === 'classique') {
    const min = mgMinutes(o.items);
    if (I.few) n.push(['info', `J’ai réduit à 2 séries par exercice${I.ss && !o.ss ? ' et mis des superséries' : ''} pour tout faire tenir.`]);
    if (min < o.dur - 8) n.push(['info', `${min} min suffisent : j’ai limité à ${mgCareful(p) ? 8 : 10} séries environ par muscle. Ajoute un muscle pour remplir le temps.`]);
  }
  return n.map(([k, t]) => `<div class="alert ${k}"><span class="ic">${k === 'warn' ? '!' : 'i'}</span><div>${t}</div></div>`).join('');
}
function mgMap(o, p) {
  const fat = recoveryState(p), col = Object.fromEntries(Object.keys(MUSCLES).map(m => [m, lvlOf(REC_L, fat[m])[2]]));
  return muscleMap(col).replace(/<g data-a="mpt" data-v="(\w+)"([\s\S]*?)<\/g>/g, (all, m) => { const on = o.sel.includes(m); return all.replace('data-a="mpt"', `data-a="mgTog"${o.sel.length && !on ? ' opacity=".35"' : ''}`).replace(/stroke="var\(--bg\)" stroke-width="1"/g, on ? 'stroke="var(--tx)" stroke-width="2.5"' : 'stroke="var(--bg)" stroke-width="1"'); });
}
function toolMuscles() {
  const p = P(), o = UI.mg = UI.mg && UI.mg.pid === p.id ? UI.mg : Object.assign(mgInit(), { pid: p.id }); mgPlan();
  const fat = recoveryState(p), own = equipSet(p), classic = o.fmt === 'classique', careful = mgCareful(p);
  const b = (k, v, l, on) => `<button class="btn sm ${on ? 'primary' : ''}" data-a="mgSet" data-k="${k}" data-v="${v}">${l}</button>`;
  const durs = classic ? [20, 30, 45, 60, 75] : [10, 15, 20, 30];
  let plan = '';
  if (!o.sel.length) plan = '<div class="card empty">Touche un ou plusieurs muscles pour voir ta séance.</div>';
  else if (!o.items.length) plan = '<div class="card empty">Aucun exercice possible avec ce matériel. Choisis d’autres muscles ou un autre format.</div>';
  else {
    let x = null, rows;
    if (classic) { const BL = blockLabels(o.items); rows = o.items.map((it, i) => ({ h: blockBadge(BL[i]), d: `${it.sets} × ${it.rMin}-${it.rMax}${condM(it.ex, it.role) ? ' m' : EX[it.ex].timed ? ' s' : ''}${it.rpe ? ' · RPE ' + fmt(it.rpe) : ''}<br><span class="tiny">repos ${restTxt(it.rest)}</span>` })); }
    else { x = mgWod(o); rows = x.items.map((it, i) => { const t = expressItemText(it); return { h: o.fmt === 'emom' ? `<span class="chip acc" style="margin-right:6px">min ${i + 1}</span>` : o.fmt === 'tabata' ? `<span class="chip acc" style="margin-right:6px">bloc ${i + 1}</span>` : '', d: esc(t.dose + t.kg).replace(/^ · /, '') }; }); }
    const min = classic ? mgMinutes(o.items) : o.fmt === 'tabata' ? o.items.length * 5 - 1 : o.dur;
    plan = `${mgNotes(o, p)}<div class="card hl"><div class="row between"><div><h2>${esc(mgName(o))}</h2><div class="tiny dim">${MG_FMT[o.fmt]} · ≈ ${min} min${classic ? ', échauffement compris' : ''}</div></div><button class="btn sm" data-a="mgNew">↻ Autre</button></div>${x ? `<p class="small muted" style="margin:6px 0">${esc(x.desc)}</p>` : ''}
      ${o.items.map((it, i) => `<div style="border-top:1px solid var(--line);padding:10px 0"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><div>${rows[i].h}<b data-a="exInfo" data-v="${it.ex}">${esc(EX[it.ex].n)}</b><div class="tiny dim">${EX[it.ex].m.map(m => MUSCLES[m]).join(', ')}${EX[it.ex].uni ? ' · par côté' : ''}</div></div><div class="small muted" style="text-align:right;flex:none">${rows[i].d}</div></div><div class="row" style="margin-top:6px"><button class="btn sm" data-a="mgRep" data-v="${i}">Remplacer</button><button class="btn sm ghost" data-a="mgDel" data-v="${i}" ${o.items.length > 1 ? '' : 'disabled'}>Retirer</button></div></div>`).join('')}
      <button class="btn block" data-a="mgAdd">+ Ajouter un exercice</button><button class="btn primary block" style="margin-top:8px" data-a="mgGo">${classic ? 'Démarrer la séance' : 'Lancer le chrono (décompte 10 s)'}</button>${classic ? '<button class="btn ghost block" data-a="mgKeep">Garder dans « Mes séances »</button><button class="btn ghost block" data-a="seaSend" data-v="m">📲 Envoyer à un coaché</button>' : ''}<p class="tiny dim">Séance en plus : elle ne fait pas avancer ton programme, mais compte dans la fatigue et l’historique.</p></div>`;
  }
  return `<div class="card"><h2>Séance par muscles</h2><p class="small muted">Touche les muscles à travailler. La couleur montre leur fatigue.</p><div id="mgMap">${mgMap(o, p)}</div>
      <div class="mgl">${REC_L.slice().reverse().map(x => `<span><i class="sw" style="background:${x[2]}"></i> ${x[1]}</span>`).join('')}</div>
      <div class="row" style="gap:6px">${Object.entries(MUSCLES).map(([m, l]) => `<button class="btn sm ${o.sel.includes(m) ? 'primary' : ''}" data-a="mgTog" data-v="${m}"><i class="sw" style="background:${lvlOf(REC_L, fat[m])[2]}"></i>${l}</button>`).join('')}</div>
      <div class="field" style="margin-top:12px"><span>Raccourcis</span><div class="row" style="gap:6px"><button class="btn sm" data-a="mgQuick" data-v="frais">✨ Les plus frais</button><button class="btn sm" data-a="mgQuick" data-v="haut">Haut</button><button class="btn sm" data-a="mgQuick" data-v="bas">Bas</button><button class="btn sm ghost" data-a="mgQuick" data-v="">Effacer</button></div></div></div>
    <div class="card"><div class="field"><span>Format</span><div class="row" style="gap:6px">${Object.entries(MG_FMT).filter(([k]) => !(careful && k === 'tabata')).map(([k, l]) => b('fmt', k, l, o.fmt === k)).join('')}</div></div>
      <div class="field"><span>Durée</span><div class="row" style="gap:6px">${durs.map(d => b('dur', d, d + ' min', o.dur === d)).join('')}</div></div>
      ${classic ? `<div class="field"><span>Objectif</span><div class="row" style="gap:6px">${Object.entries(MG_GOAL).map(([k, l]) => b('goal', k, l, o.goal === k)).join('')}</div></div><label class="chk"><input type="checkbox" data-mgss="1" ${o.ss ? 'checked' : ''}> Superséries (plus d’exercices dans le même temps)</label>` : `<div class="field"><span>Matériel sous la main</span><div class="row" style="gap:6px">${EXP_EQ.filter(([k]) => expHas(k, own)).map(([k, l]) => b('eq', k, l, o.eq.includes(k))).join('')}</div></div>`}</div>
    ${plan}`;
}
function mgName(o) { const s = o.sel, all = (g, x) => g.length === x.length && g.every(m => x.includes(m)); return all(GRP.haut, s) ? 'Haut du corps' : all(GRP.bas, s) ? 'Bas du corps' : s.length > 5 ? 'Corps entier' : s.map((m, i) => i ? MUSCLES[m].toLowerCase() : MUSCLES[m]).join(', '); }
function mgWod(o) {
  const p = P(), items = o.items.map(it => ({ ex: it.ex, role: it.role, from: it.ex }));
  const { cfg, desc, rpe } = expressDose(items, { fmtK: o.fmt, d: o.dur, goal: o.goal, phase: null, careful: mgCareful(p) });
  return { ti: -1, free: true, name: mgName(o), goal: o.goal, fmt: o.fmt, dur: o.fmt === 'tabata' ? items.length * 5 - 1 : o.dur, cfg, items, desc, rpe };
}
function mgItem(id) { const o = UI.mg, p = P(); return mgDose(EX[id], o, mgCareful(p), mgLevel(p), !!(o.info && o.info.few)); }
function mgRender(keep) { const y = scrollY; if (!keep) UI.mg.items = null; render(); scrollTo(0, y); }
const mgFilter = e => !['plyo', 'power', 'bal'].includes(e.t) && (UI.mg.fmt === 'classique' || expressOK(e.id, expressEquipSet(P(), UI.mg.eq), mgLevel(P())));
Object.assign(A, {
  mgOpen: () => { closeModal(); A.tool({ dataset: { v: 'muscles' } }); },
  mgTog: el => { const s = UI.mg.sel, m = el.dataset.v, i = s.indexOf(m); if (i >= 0) s.splice(i, 1); else s.push(m); UI.mg.seed = 0; mgRender(); },
  mgQuick: el => { const v = el.dataset.v; UI.mg.sel = v === 'frais' ? mgFresh(P()).filter(x => x.fat < 0.35 && x.m !== 'tronc').slice(0, 4).map(x => x.m) : v ? GRP[v].slice() : []; UI.mg.seed = 0; if (v === 'frais' && !UI.mg.sel.length) toast('Aucun muscle assez récupéré : mobilité ou repos aujourd’hui'); mgRender(); },
  mgSet: el => {
    const o = UI.mg, k = el.dataset.k, v = el.dataset.v;
    if (k === 'eq') { const i = o.eq.indexOf(v); if (i >= 0) { if (o.eq.length > 1) o.eq.splice(i, 1); } else o.eq.push(v); }
    else o[k] = k === 'dur' ? +v : v;
    if (k === 'fmt') { if (v !== 'classique' && ![10, 15, 20, 30].includes(o.dur)) o.dur = 20; if (v === 'classique' && ![20, 30, 45, 60, 75].includes(o.dur)) o.dur = 20; }
    mgRender();
  },
  mgNew: () => { UI.mg.seed++; mgRender(); },
  mgDel: el => { removeAt(UI.mg.items, +el.dataset.v); mgRender(true); },
  mgRep: el => { const i = +el.dataset.v, l = UI.mg.items, tgt = EX[l[i].ex].m; exPicker('Remplacer ' + EX[l[i].ex].n, id => { if (l.some((x, j) => j !== i && x.ex === id)) { toast('Déjà dans cette séance'); return; } const ss = l[i].ss; l[i] = Object.assign(mgItem(id), { ss }); mgRender(true); }, mgFilter); const m = UI.mg.sel.find(x => tgt.includes(x)) || tgt[0], btn = document.querySelector(`#pkMus [data-v="${m}"]`); if (btn) A.pkMus(btn); },
  mgAdd: () => exPicker('Ajouter un exercice', id => { const l = UI.mg.items; if (l.some(x => x.ex === id)) { toast('Déjà dans cette séance'); return; } if (UI.mg.fmt === 'tabata' && l.length >= 6) { toast('6 blocs maximum'); return; } l.push(mgItem(id)); mgRender(true); }, mgFilter),
  mgGo: () => {
    const o = UI.mg, p = P();
    if (DB.draft) { toast('Une séance est déjà en cours'); UI.sessionOpen = true; render(); return; }
    if (o.fmt !== 'classique') { wodOpen(mgWod(o)); return; }
    DB.draft = { id: uid(), d: todayISO(), start: Date.now(), pausedTotal: 0, pausedAt: null, week: '—', ti: -1, name: mgName(o), custom: true, light: false, fromNext: false, exercises: [], notes: '' };
    const { pr, wk } = sessCtx();
    DB.draft.exercises = o.items.map(it => makeSessionEx(pr, wk, -1, { ex: it.ex, role: it.role, fixed: csFixed(it), ss: it.ss }, p, false));
    UI.mg = null; UI.sessionOpen = true; save(); render(); scrollTo(0, 0); wakeOn(); toast('Chrono lancé — bonne séance !');
  },
  mgKeep: () => { const o = UI.mg; DB.customSessions.push({ id: uid(), name: `${mgName(o)} ${o.dur} min`, notes: '', items: o.items.map(it => ({ ...it })) }); save(); toast('Ajoutée à « Mes séances »'); },
});
document.addEventListener('change', e => { if (e.target.dataset.mgss && UI.mg) { UI.mg.ss = e.target.checked; setTimeout(mgRender, 0); } });
