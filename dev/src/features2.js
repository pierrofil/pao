/* PAO v1.4 — mode express, carte des muscles, série, calendrier, récupération, schémas, échauffement, coachés, salles */
'use strict';

/* ================= Mode express « Pas le temps ? » ================= */
const EXP_EQ = [['poids', 'Poids du corps'], ['halteres', 'Haltères / kettlebell'], ['elastiques', 'Élastiques'], ['trx', 'TRX'], ['swiss', 'Swiss ball'], ['cardio', 'Traîneau, ergos, cordes']];
const CARDIO_EQ = ['sled', 'skierg', 'rower', 'ropes', 'sandbag'];
const expHas = (k, own) => k === 'poids' || (k === 'halteres' ? own.has('halteres') || own.has('kb') : k === 'cardio' ? CARDIO_EQ.some(x => own.has(x)) : own.has(k));
const FMT_L = k => EXP_FMT[k] || (k === 'tabata' ? 'Tabata' : k);
const EXP_FMT = { auto: 'Auto', emom: 'EMOM', amrap: 'AMRAP', fortime: 'For Time', circuit: 'Circuit' };
function expressEquipSet(p, allowed) {
  const own = equipSet(p), set = new Set();
  if (allowed.includes('halteres')) { if (own.has('halteres')) set.add('halteres'); if (own.has('kb')) set.add('kb'); }
  if (allowed.includes('elastiques') && own.has('elastiques')) set.add('elastiques');
  if (allowed.includes('trx') && own.has('trx')) set.add('trx');
  if (allowed.includes('swiss') && own.has('swiss')) set.add('swiss');
  if (allowed.includes('cardio')) CARDIO_EQ.forEach(k => { if (own.has(k)) set.add(k); });
  ['banc', 'box', 'traction', 'medball'].forEach(k => { if (own.has(k)) set.add(k); }); // petit matériel sans réglage
  return set;
}
function expressOK(id, eqs, level) {
  const ex = EX[id]; if (!ex || ex.hidden || ex.lvl > level) return false;
  if (ex.load === 'barre' || ex.load === 'machine') return false;
  return !ex.eq.length || ex.eq.some(o => o.every(k => eqs.has(k)));
}
function expressSwap(id, eqs, level, used, careful) {
  if (expressOK(id, eqs, level) && !used.has(id)) return id;
  const ex = EX[id];
  const pool = [...(ex.alt || []), ...Object.values(EX).filter(x => x.p === ex.p).map(x => x.id)].filter(x => !used.has(x) && vAuto(P(), x) && expressOK(x, eqs, level));
  const score = x => (EX[x].uni === ex.uni ? 2 : 0) + (EX[x].t === ex.t ? 2 : 0) + (careful && EX[x].senior ? 1 : 0) + (EX[x].load !== 'poids' && eqs.has('halteres') ? 0.5 : 0);
  pool.sort((a, b) => score(b) - score(a));
  return pool[0] || null;
}
function autoFormat(goal, phase, careful) {
  if (careful || goal === 'sante') return 'circuit';
  if (goal === 'endurance') return 'fortime';
  if (goal === 'hypertrophie' || goal === 'recompo') return phase === 'hypf' ? 'emom' : 'amrap';
  return 'emom'; // force, puissance, sport : densité de travail, reps basses, qualité gardée
}
/* Génère un format court qui garde les mêmes familles de mouvements et l’intention de la séance */
function buildExpress(ti, opts) {
  const p = P(), pr = p.program, wk = pr.plan[Math.min(pr.progress.week, pr.weeks) - 1], t = pr.templates[ti];
  const careful = pr.public !== 'standard';
  const eqs = expressEquipSet(p, opts.eq);
  const fmtK = opts.format === 'auto' ? autoFormat(pr.goal, wk.phase, careful) : opts.format;
  const nEx = { 10: 3, 15: 4, 20: 4, 30: 5 }[opts.dur] || 4;
  const prio = { plyo: 0, main: 1, main2: 2, sec: 3, power: 4, core: 5, acc: 6, bal: 7 };
  let slots = weekSlots(pr, wk, ti, p).filter(sl => fmtK === 'emom' || fmtK === 'amrap' ? true : sl.role !== 'plyo');
  slots = slots.slice().sort((a, b) => prio[a.role] - prio[b.role]);
  const used = new Set(), items = [];
  for (const sl of slots) {
    if (items.length >= nEx) break;
    const id = expressSwap(sl.ex, eqs, pr.level, used, careful);
    if (!id) continue;
    used.add(id); items.push({ ex: id, role: sl.role, from: sl.ex });
  }
  items.forEach(it => { it.ex = vSub(p, it.ex); });
  const { cfg, desc, rpe } = expressDose(items, { fmtK, d: opts.dur, goal: pr.goal, phase: wk.phase, careful });
  return { ti, name: t.name, goal: pr.goal, fmt: fmtK, dur: opts.dur, cfg, items, desc, rpe };
}
/* dose selon l’objectif et le format (express et séances par muscles) */
function expressDose(items, { fmtK, d, goal, phase, careful }) {
  const p = P(), pr = { goal }, wk = { phase };
  const strengthy = ['force', 'puissance', 'sport'].includes(pr.goal) || ['hypf', 'force', 'fv', 'pic'].includes(wk.phase);
  const repsFor = (it) => {
    const ex = EX[it.ex];
    if (ex.timed) return { reps: fmtK === 'circuit' ? null : (careful ? 20 : 30), unit: 's' };
    if (fmtK === 'tabata') return { reps: null, unit: 'reps' };
    if (ex.t === 'plyo') return { reps: 5, unit: 'contacts' };
    if (fmtK === 'circuit') return { reps: null, unit: 'reps' };
    let r = fmtK === 'emom' ? (strengthy ? 5 : 8) : fmtK === 'amrap' ? (strengthy ? 6 : 10) : (pr.goal === 'endurance' ? 15 : 10);
    if (careful) r = Math.max(r, 8);
    if (ex.load === 'poids' && ex.t === 'comp' && !ex.uni) r = Math.round(r * 1.5); // poids du corps : plus de reps
    return { reps: r, unit: 'reps' };
  };
  const rpe = { emom: 7, amrap: 7.5, fortime: 6.5, circuit: careful ? 5.5 : 6.5, tabata: 8 }[fmtK];
  items.forEach(it => {
    Object.assign(it, repsFor(it));
    const ex = EX[it.ex];
    if (isLoadable(ex, p) && it.reps && it.unit === 'reps') {
      const one = currentE1(p, it.ex);
      if (one) it.kg = roundLoad(loadFor(one, it.reps, rpe), ex, p);
    }
    if (ex.uni && it.unit === 'reps' && it.reps) it.side = true;
  });
  let cfg, desc;
  if (fmtK === 'tabata') { items.forEach(it => { it.reps = null; it.kg = null; it.side = false; }); cfg = { mode: 'tabata', work: 20, rest: 10, trounds: 8 * items.length, block: 8, brk: 60 }; desc = `${items.length} bloc${items.length > 1 ? 's' : ''} Tabata de 4 min : 8 × (20 s d’effort / 10 s de récup) sur un même exercice, 1 min de pause entre les blocs. Charge légère, technique propre.`; }
  else if (fmtK === 'emom') { cfg = { mode: 'emom', interval: 60, rounds: d }; desc = `EMOM ${d} min : chaque minute, un exercice à tour de rôle, le reste de la minute en récup.`; }
  else if (fmtK === 'amrap') { cfg = { mode: 'amrap', minutes: d }; desc = `AMRAP ${d} min : enchaîne la liste en boucle, le plus de tours possible, technique propre (RPE ≈ ${fmt(rpe)}).`; }
  else if (fmtK === 'fortime') { const rounds = Math.max(2, Math.round(d / 5)); cfg = { mode: 'fortime', cap: d, targetRounds: rounds }; desc = `For Time : ${rounds} tours le plus vite possible, limite ${d} min.`; }
  else { const work = careful ? 30 : 40, rest = careful ? 30 : 20; const tr = Math.max(items.length, Math.floor(d * 60 / (work + rest))); cfg = { mode: 'tabata', work, rest, trounds: tr }; desc = `Circuit ${work} s d’effort / ${rest} s de récup, ${Math.floor(tr / items.length)} tours de ${items.length} exercices.`; }
  return { cfg, desc, rpe };
}
function expressItemText(it) {
  const ex = EX[it.ex], p = P();
  const dose = it.unit === 's' ? `${it.reps} s` : it.unit === 'contacts' ? `${it.reps} sauts` : it.reps ? `${it.reps}${it.side ? '/côté' : ''}` : '';
  const kg = it.kg ? ' · ' + loadInfo(ex, p).fmt(it.kg) : (isLoadable(ex, p) ? WOD && WOD.express && WOD.express.fmt === 'tabata' || UI.tool === 'muscles' && UI.mg && UI.mg.fmt === 'tabata' ? ' · charge légère' : ' · charge modérée' : '');
  return { name: ex.n, dose, kg };
}
function expressModal(ti) {
  const p = P();
  const own = equipSet(p);
  const avail = EXP_EQ.filter(([k]) => expHas(k, own)).map(x => x[0]);
  UI.exp = UI.exp && UI.exp.ti === ti ? UI.exp : { ti, dur: 20, format: 'auto', eq: avail.slice() };
  renderExpressModal();
}
function renderExpressModal() {
  const o = UI.exp, p = P(), own = equipSet(p);
  const x = UI.expPlan = buildExpress(o.ti, o);
  const chip = (field, v, l, on) => `<button class="btn sm ${on ? 'primary' : ''}" data-a="expSet" data-k="${field}" data-v="${v}">${l}</button>`;
  openModal(`<h2>Pas le temps aujourd’hui ?</h2><p class="small muted">Version courte de « ${esc(x.name)} » : mêmes familles de mouvements, même objectif, sans rack ni barre à charger.</p>
    <div class="field"><span>Durée</span><div class="row">${[10, 15, 20, 30].map(d => chip('dur', d, d + ' min', o.dur === d)).join('')}</div></div>
    <div class="field"><span>Format</span><div class="row">${Object.entries(EXP_FMT).map(([k, l]) => chip('format', k, l + (k === 'auto' ? ' (' + EXP_FMT[x.fmt] + ')' : ''), o.format === k)).join('')}</div></div>
    <div class="field"><span>Matériel sous la main</span><div class="row">${EXP_EQ.map(([k, l]) => { const has = expHas(k, own); return has ? chip('eq', k, l, o.eq.includes(k)) : ''; }).join('')}</div></div>
    <div class="card" style="margin:10px 0"><b>${EXP_FMT[x.fmt]} · ${x.dur} min</b><p class="small muted" style="margin:4px 0 8px">${esc(x.desc)}</p>
      ${x.items.map((it, i) => { const t = expressItemText(it); return `<div class="exline" data-a="expSwap" data-v="${i}"><div><div class="nm">${x.fmt === 'emom' ? `<span class="chip acc" style="margin-right:6px">min ${i + 1}</span>` : ''}${esc(t.name)}</div><div class="tiny dim">${it.from !== it.ex ? 'remplace ' + esc(EX[it.from].n) + ' · ' : ''}touche pour changer</div></div><div class="rx">${esc(t.dose)}${esc(t.kg)}</div></div>`; }).join('') || '<div class="empty">Aucun exercice possible avec ce matériel</div>'}
    </div>
    <p class="tiny dim">Un format court garde l’essentiel : à volume égal, les superséries et circuits réduisent fortement la durée (Iversen 2021), et le muscle progresse sur une large plage de charges si les séries sont proches de l’échec (Schoenfeld 2021 ; ACSM 2026).</p>
    <button class="btn primary block" data-a="expGo" ${x.items.length ? '' : 'disabled'}>Lancer le chrono (décompte 10 s)</button>`);
}
function expressPanel(st) {
  const x = WOD.express, n = x.items.length;
  if (x.fmt === 'emom' || x.fmt === 'circuit' || x.fmt === 'tabata') {
    const r = st.pre ? 0 : (st.round || 0), at = q => x.items[(x.fmt === 'tabata' ? Math.floor(q / 8) : q) % n], cur = at(r), nxt = at(r + 1);
    const t = expressItemText(cur), tn = expressItemText(nxt);
    const resting = st.rest;
    if (resting && x.fmt === 'tabata' && r + 1 >= n * 8) return `<div class="excur resting"><div class="exn">Dernière récup</div></div>`;
    return `<div class="excur ${resting ? 'resting' : ''}"><div class="tiny dim">${st.pre ? 'Premier exercice' : resting ? 'Prochain exercice' : 'Maintenant'}</div><div class="exn">${esc(resting ? tn.name : t.name)}</div><div class="exd">${esc(resting ? tn.dose : t.dose || 'max de reps propres')}${esc(resting ? (tn.dose ? tn.kg : tn.kg.replace(/^ · /, '')) : t.kg)}</div>
      ${!resting && !st.pre ? `<div class="tiny dim" style="margin-top:6px">Ensuite : ${esc(tn.name)}</div>` : ''}</div>`;
  }
  return `<div class="exlist">${x.fmt === 'fortime' ? `<div class="tiny dim">Objectif : ${x.cfg.targetRounds} tours</div>` : ''}${x.items.map(it => { const t = expressItemText(it); return `<div class="exlrow"><span>${esc(t.name)}</span><b>${esc(t.dose)}${esc(t.kg)}</b></div>`; }).join('')}</div>`;
}
function expressFinish() {
  const x = WOD.express, el = WOD.endEl || 0, laps = WOD.laps.length;
  const p = P(), pr = p.program;
  // séries réalisées par exercice
  let doneMin = Math.round(el / 60);
  const sets = x.items.map((it, i) => {
    if (x.fmt === 'emom') return Math.floor(doneMin / x.items.length) + (i < doneMin % x.items.length ? 1 : 0);
    if (x.fmt === 'circuit') { const rounds = Math.floor(Math.min(el, x.cfg.trounds * (x.cfg.work + x.cfg.rest)) / (x.cfg.work + x.cfg.rest)); return Math.floor(rounds / x.items.length) + (i < rounds % x.items.length ? 1 : 0); }
    if (x.fmt === 'tabata') return Math.min(8, Math.max(0, Math.floor((el - i * 300) / 30))) / 4; // 8 tours de 20 s ≈ 2 séries (choix de l’appli)
    return laps;
  }).map(Math.round);
  UI.expDone = { x, sets, min: Math.max(1, Math.round(el / 60)), laps, counts: true, srpe: null };
  clearInterval(WOD.iv); WOD = null; $('#wod').classList.remove('open'); if (!DB.draft) wakeOff();
  const isNext = pr && x.ti === pr.progress.idx;
  openModal(`<h2>${x.free ? 'Séance' : 'Express'} ${x.free ? 'terminée' : 'terminé'} 💪</h2><p class="muted">${FMT_L(x.fmt)} ${x.dur} min${x.fmt === 'amrap' || x.fmt === 'fortime' ? ` · ${laps} tours` : ''}</p>
    <div class="list">${x.items.map((it, i) => { const t = expressItemText(it); return `<div class="it"><span>${esc(t.name)}</span><span>${x.fmt === 'tabata' ? sets[i] * 4 + ' tours de 20 s' : `${sets[i]} × ${esc(t.dose || '—')}`}</span></div>`; }).join('')}</div>
    <label class="field"><span>Durée (min)</span><input inputmode="numeric" data-f="expMin" value="${UI.expDone.min}"></label>
    <div class="field"><span>RPE de la séance (0-10)</span><div class="scale s11">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<button data-a="expRPE" data-v="${i}">${i}</button>`).join('')}</div><span class="tiny dim" id="expRPEl"></span></div>
    ${isNext ? `<label class="chk"><input type="checkbox" id="expCounts" checked> Compte comme la séance prévue (le programme avance)</label>` : ''}
    <button class="btn primary block" data-a="expSave">Enregistrer</button>`);
}

/* ================= Carte des muscles (volume de la semaine / récupération) ================= */
/* Récupération : modèle simplifié. L’ACSM recommande ≥ 48 h avant de retravailler le même groupe ;
   on compte 48 h après une séance modérée et 72 h après un gros volume (≥ 6 séries effectives) — choix de conception. */
function recoveryState(p) {
  const now = Date.now(), fat = {}; Object.keys(MUSCLES).forEach(k => fat[k] = 0);
  (p.sessions || []).forEach(s => {
    const t = s.end || new Date(s.d + 'T18:00').getTime(); const h = (now - t) / 36e5;
    if (h < 0 || h > 96) return;
    const load = {}; Object.keys(MUSCLES).forEach(k => load[k] = 0);
    s.exercises.forEach(e => { const ex = EX[e.ex]; if (!ex) return; const done = e.sets.filter(x => x.type !== 'warm' && x.done); const n = done.length; if (!n) return;
      const rp = done.reduce((a, x) => a + (x.rpe || 7.5), 0) / n; const f = rp >= 8.5 ? 1.2 : rp <= 6 ? 0.8 : 1;
      ex.m.forEach(m => load[m] += n * f); ex.s.forEach(m => load[m] += n * 0.5 * f); });
    Object.keys(load).forEach(m => { if (!load[m]) return; const T = load[m] >= 6 ? 72 : 48; fat[m] += Math.min(1, load[m] / 8) * Math.max(0, 1 - h / T); });
  });
  Object.keys(fat).forEach(m => fat[m] = Math.min(1, fat[m]));
  return fat;
}
function muscleMap(values, mode) {
  // values : 0..1 (intensité). Teinte unique, du clair au foncé (une seule couleur pour une grandeur).
  const col = v => { if (!(v > 0.02)) return 'var(--s3)'; const hue = mode === 'rec' ? '231,102,36' : '51,140,237'; return `rgba(${hue},${(0.25 + 0.75 * Math.min(1, v)).toFixed(2)})`; };
  const R = (m, shape) => `<g data-a="mpt" data-v="${m}" style="cursor:pointer">${shape.replace(/FILL/g, col(values[m]))}</g>`;
  const body = (ox) => `<g transform="translate(${ox},0)" fill="var(--s2)" stroke="var(--line)"><circle cx="50" cy="16" r="10"/><rect x="45" y="25" width="10" height="8" rx="3"/><path d="M28 36 Q50 30 72 36 L68 104 Q50 110 32 104 Z"/><rect x="14" y="40" width="12" height="62" rx="6"/><rect x="74" y="40" width="12" height="62" rx="6"/><rect x="33" y="104" width="15" height="92" rx="7"/><rect x="52" y="104" width="15" height="92" rx="7"/></g>`;
  const front = `${body(0)}<g>
    ${R('epa', '<ellipse cx="30" cy="42" rx="8" ry="7" fill="FILL"/><ellipse cx="70" cy="42" rx="8" ry="7" fill="FILL"/>')}
    ${R('pec', '<ellipse cx="41" cy="53" rx="10" ry="8" fill="FILL"/><ellipse cx="59" cy="53" rx="10" ry="8" fill="FILL"/>')}
    ${R('bic', '<ellipse cx="20" cy="62" rx="5" ry="11" fill="FILL"/><ellipse cx="80" cy="62" rx="5" ry="11" fill="FILL"/>')}
    ${R('tronc', '<rect x="42" y="64" width="16" height="36" rx="5" fill="FILL"/>')}
    ${R('quad', '<ellipse cx="40.5" cy="134" rx="7" ry="24" fill="FILL"/><ellipse cx="59.5" cy="134" rx="7" ry="24" fill="FILL"/>')}
    ${R('mol', '<ellipse cx="40.5" cy="178" rx="5" ry="13" fill="FILL"/><ellipse cx="59.5" cy="178" rx="5" ry="13" fill="FILL"/>')}</g>`;
  const back = `${body(110)}<g transform="translate(110,0)">
    ${R('epa', '<ellipse cx="30" cy="42" rx="8" ry="7" fill="FILL"/><ellipse cx="70" cy="42" rx="8" ry="7" fill="FILL"/>')}
    ${R('dos', '<ellipse cx="50" cy="40" rx="11" ry="5" fill="FILL"/><path d="M36 48 Q50 52 64 48 L60 86 Q50 92 40 86 Z" fill="FILL"/>')}
    ${R('tri', '<ellipse cx="20" cy="62" rx="5" ry="11" fill="FILL"/><ellipse cx="80" cy="62" rx="5" ry="11" fill="FILL"/>')}
    ${R('tronc', '<rect x="45" y="88" width="10" height="14" rx="3" fill="FILL"/>')}
    ${R('fess', '<ellipse cx="42" cy="114" rx="9" ry="9" fill="FILL"/><ellipse cx="58" cy="114" rx="9" ry="9" fill="FILL"/>')}
    ${R('isch', '<ellipse cx="40.5" cy="144" rx="6.5" ry="19" fill="FILL"/><ellipse cx="59.5" cy="144" rx="6.5" ry="19" fill="FILL"/>')}
    ${R('mol', '<ellipse cx="40.5" cy="178" rx="6" ry="14" fill="FILL"/><ellipse cx="59.5" cy="178" rx="6" ry="14" fill="FILL"/>')}</g>`;
  return `<svg class="chart" viewBox="0 0 210 212" role="img" aria-label="Carte des muscles">${front}${back}<text x="50" y="209" text-anchor="middle">Face</text><text x="160" y="209" text-anchor="middle">Dos</text></svg>`;
}
function suiviMuscles() {
  const p = P(), mode = UI.mapMode || 'vol';
  const ws = weekStartISO(todayISO());
  const vol = loggedVolume(p.sessions || [], ws, addDaysISO(ws, 6));
  const fat = recoveryState(p);
  const vals = {}; Object.keys(MUSCLES).forEach(m => vals[m] = mode === 'vol' ? vol[m] / 15 : fat[m]);
  UI.mapVals = { vol, fat };
  return `<div class="card"><div class="seg"><button class="${mode === 'vol' ? 'on' : ''}" data-a="mapMode" data-v="vol">Volume de la semaine</button><button class="${mode === 'rec' ? 'on' : ''}" data-a="mapMode" data-v="rec">Récupération</button></div>
    <div style="max-width:360px;margin:10px auto 0">${muscleMap(vals, mode)}</div>
    <div class="tiny muted" id="cap-map" style="text-align:center;min-height:18px">Touche un muscle</div>
    <div class="legend" style="justify-content:center"><span><i style="background:var(--s3)"></i>${mode === 'vol' ? 'rien cette semaine' : 'récupéré'}</span><span><i style="background:${mode === 'vol' ? 'rgba(51,140,237,.6)' : 'rgba(231,102,36,.6)'}"></i>${mode === 'vol' ? '~8 séries' : 'en récupération'}</span><span><i style="background:${mode === 'vol' ? 'rgba(51,140,237,1)' : 'rgba(231,102,36,1)'}"></i>${mode === 'vol' ? '15 séries et +' : 'fatigué'}</span></div>
    <p class="tiny dim">${mode === 'vol' ? 'Séries effectives depuis lundi (1 par muscle principal, 0,5 par secondaire). Repère hypertrophie : au moins 10 séries par muscle et par semaine (ACSM 2026).' : 'Estimation simplifiée : l’ACSM recommande au moins 48 h avant de retravailler le même groupe musculaire ; PAO compte 48 h après une séance modérée et 72 h après un gros volume. Ce n’est pas une mesure : écoute aussi tes sensations et ton check-in.'}</p>
    <details class="data"><summary>Voir les données</summary><table class="t"><tr><th>Muscle</th><th>Séries semaine</th><th>Fatigue estimée</th></tr>${Object.entries(MUSCLES).map(([k, l]) => `<tr><td>${l}</td><td>${fmt(vol[k])}</td><td>${Math.round(fat[k] * 100)} %</td></tr>`).join('')}</table></details></div>`;
}

/* ================= Série de semaines et calendrier ================= */
function weeklyGoal(p) { return p.program && p.program.weekdays && p.program.weekdays.length ? p.program.weekdays.length : 2; }
function streakInfo(p) {
  const goal = weeklyGoal(p), ws = weekStartISO(todayISO());
  const countWeek = start => (p.sessions || []).filter(s => s.d >= start && s.d <= addDaysISO(start, 6)).length;
  const cur = countWeek(ws);
  let n = cur >= goal ? 1 : 0, w = addDaysISO(ws, -7), guard = 0;
  while (countWeek(w) >= goal && guard++ < 520) { n++; w = addDaysISO(w, -7); }
  return { n, cur, goal };
}
function suiviCal() {
  const p = P();
  const base = UI.calMonth || todayISO().slice(0, 7);
  const [y, m] = base.split('-').map(Number);
  const first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate();
  const off = (first.getDay() + 6) % 7;
  const pad = n => String(n).padStart(2, '0');
  let cells = '';
  for (let i = 0; i < off; i++) cells += '<div></div>';
  for (let d = 1; d <= days; d++) {
    const iso = `${y}-${pad(m)}-${pad(d)}`;
    const mu = (p.sessions || []).filter(s => s.d === iso), ca = (p.cardio || []).filter(c => c.d === iso);
    const dots = [...mu.map(s => `<i style="background:${s.express ? 'var(--c6)' : 'var(--c1)'}"></i>`), ...ca.map(c => `<i style="background:${(CARDIO[c.type] || CARDIO.autre).col}"></i>`)].join('');
    cells += `<button class="cday ${iso === todayISO() ? 'today' : ''} ${mu.length + ca.length ? 'has' : ''}" data-a="calDay" data-v="${iso}"><span>${d}</span><div>${dots}</div></button>`;
  }
  const st = streakInfo(p);
  const label = first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return `<div class="card"><div class="row between"><div><div class="hero-n" style="font-size:1.6rem">🔥 ${st.n} semaine${st.n > 1 ? 's' : ''}</div><div class="tiny dim">d’affilée avec au moins ${st.goal} séance${st.goal > 1 ? 's' : ''} de muscu · cette semaine : ${st.cur}/${st.goal}</div></div></div></div>
    <div class="card"><div class="row between"><button class="btn sm ghost" data-a="calNav" data-v="-1" aria-label="Mois précédent">‹</button><b style="text-transform:capitalize">${label}</b><button class="btn sm ghost" data-a="calNav" data-v="1" aria-label="Mois suivant">›</button></div>
    <div class="calg">${DAYS.map(d => `<div class="tiny dim" style="text-align:center">${d}</div>`).join('')}${cells}</div>
    <div class="legend"><span><i style="background:var(--c1)"></i>Muscu</span><span><i style="background:var(--c6)"></i>Express / WOD</span><span><i style="background:var(--c2)"></i>Course</span><span><i style="background:var(--c3)"></i>Natation</span><span><i style="background:var(--c4)"></i>Vélo</span><span><i style="background:var(--c5)"></i>Mobilité</span></div>
    <div id="calInfo" class="small muted" style="margin-top:8px"></div></div>`;
}

/* ================= Schémas animés (famille de mouvement, vue de profil) ================= */
const POSE = {
  squat: [{ h: [60, 18], s: [60, 30], e: [52, 36], w: [56, 27], hp: [60, 60], k: [62, 80], a: [60, 100], bar: 1 }, { h: [47, 40], s: [50, 50], e: [44, 55], w: [48, 47], hp: [37, 72], k: [64, 74], a: [60, 100], bar: 1 }],
  lunge: [{ h: [60, 18], s: [60, 30], e: [60, 46], w: [60, 60], hp: [60, 60], k: [64, 80], a: [62, 100], k2: [58, 80], a2: [56, 100] }, { h: [60, 32], s: [60, 44], e: [60, 60], w: [60, 74], hp: [60, 72], k: [80, 74], a: [80, 100], k2: [52, 96], a2: [36, 99] }],
  hinge: [{ h: [60, 18], s: [60, 30], e: [60, 46], w: [60, 62], hp: [60, 60], k: [61, 80], a: [60, 100], bar: 1 }, { h: [90, 44], s: [82, 46], e: [82, 62], w: [80, 78], hp: [56, 58], k: [62, 80], a: [60, 100], bar: 1 }],
  bridge: [{ h: [18, 88], s: [30, 90], e: [42, 94], w: [54, 96], hp: [56, 96], k: [74, 80], a: [84, 100] }, { h: [18, 88], s: [30, 88], e: [42, 82], w: [54, 76], hp: [56, 76], k: [74, 74], a: [84, 100] }],
  bench: [{ h: [24, 74], s: [34, 76], e: [36, 88], w: [36, 70], hp: [70, 78], k: [86, 82], a: [90, 100], bar: 1, bench: 1 }, { h: [24, 74], s: [34, 76], e: [36, 62], w: [36, 48], hp: [70, 78], k: [86, 82], a: [90, 100], bar: 1, bench: 1 }],
  pushup: [{ h: [20, 64], s: [28, 68], e: [28, 82], w: [28, 96], hp: [62, 78], k: [80, 86], a: [98, 94] }, { h: [20, 82], s: [28, 86], e: [40, 88], w: [28, 96], hp: [62, 90], k: [80, 93], a: [98, 96] }],
  press: [{ h: [60, 22], s: [60, 34], e: [70, 38], w: [64, 28], hp: [60, 64], k: [60, 82], a: [60, 100], bar: 1 }, { h: [60, 22], s: [60, 34], e: [62, 20], w: [61, 6], hp: [60, 64], k: [60, 82], a: [60, 100], bar: 1 }],
  pullup: [{ h: [63, 30], s: [60, 34], e: [60, 20], w: [60, 6], hp: [60, 64], k: [60, 84], a: [58, 100], pbar: 1 }, { h: [63, 12], s: [60, 18], e: [48, 16], w: [60, 6], hp: [60, 48], k: [60, 68], a: [58, 84], pbar: 1 }],
  row: [{ h: [86, 40], s: [78, 44], e: [78, 60], w: [78, 76], hp: [56, 56], k: [62, 78], a: [60, 100], bar: 1 }, { h: [86, 40], s: [78, 44], e: [64, 48], w: [72, 60], hp: [56, 56], k: [62, 78], a: [60, 100], bar: 1 }],
  curl: [{ h: [60, 18], s: [60, 30], e: [62, 48], w: [62, 64], hp: [60, 60], k: [60, 80], a: [60, 100], bar: 1 }, { h: [60, 18], s: [60, 30], e: [62, 48], w: [72, 34], hp: [60, 60], k: [60, 80], a: [60, 100], bar: 1 }],
  plank: [{ h: [20, 74], s: [28, 78], e: [28, 92], w: [40, 94], hp: [62, 82], k: [80, 88], a: [98, 92] }, { h: [20, 74], s: [28, 78], e: [28, 92], w: [40, 94], hp: [62, 80], k: [80, 87], a: [98, 92] }],
  jump: [{ h: [54, 36], s: [56, 46], e: [46, 56], w: [36, 62], hp: [44, 66], k: [64, 76], a: [60, 100] }, { h: [60, 8], s: [60, 18], e: [64, 8], w: [66, 0], hp: [60, 48], k: [62, 68], a: [60, 88] }],
  calf: [{ h: [60, 18], s: [60, 30], e: [60, 46], w: [60, 62], hp: [60, 60], k: [60, 80], a: [60, 100] }, { h: [60, 12], s: [60, 24], e: [60, 40], w: [60, 56], hp: [60, 54], k: [60, 74], a: [61, 94] }],
};
function schemaFor(ex) {
  const id = ex.id, p = ex.p;
  if (['hip_thrust', 'hip_thrust_uni', 'pont_fessier', 'pont_uni', 'pont_swiss'].includes(id)) return 'bridge';
  if (['pompes_genoux', 'pompes_hautes', 'pompes_neg', 'pompes_declinees', 'pompes_swiss', 'pompes', 'pompes_inclinees', 'pompes_expl'].includes(id)) return 'pushup';
  if (['planche_genoux', 'planche_lat_genoux', 'planche_swiss', 'pot_swiss', 'planche', 'planche_lat', 'copenhague'].includes(id)) return 'plank';
  if (id === 'pogo') return 'calf';
  if (id === 'swing') return 'hinge';
  if (id === 'push_press') return 'press';
  return { squat: 'squat', uni_jambe: 'lunge', hinge: 'hinge', mollets: id === 'tibial' ? null : 'calf', push_h: id === 'dips' ? null : 'bench', push_v: id === 'pike' ? null : 'press', pull_v: id === 'pullover' ? null : 'pullup', pull_h: 'row', biceps: 'curl', plyo: 'jump', power: ['hang_clean', 'power_clean', 'jump_squat', 'assis_debout_rapide'].includes(id) ? 'jump' : null }[p] || null;
}
const SCHEMA_L = { squat: 'squat', lunge: 'fente / unilatéral', hinge: 'charnière de hanche', bridge: 'pont / hip thrust', bench: 'développé', pushup: 'pompe', press: 'développé vertical', pullup: 'traction', row: 'rowing', curl: 'flexion du coude', plank: 'gainage', jump: 'saut / triple extension', calf: 'extension de cheville' };
let SCHEMA_RAF = null;
function schemaSVG(kind) {
  return `<div class="schema"><svg viewBox="-5 -8 130 112" id="schemaSvg" data-k="${kind}" aria-label="Schéma animé"><line x1="-5" y1="100.5" x2="125" y2="100.5" stroke="var(--line)" stroke-width="1.5"/><g id="schemaG"></g></svg><div class="tiny dim">Schéma type du mouvement (famille : ${SCHEMA_L[kind]})</div></div>`;
}
function schemaStart() {
  cancelAnimationFrame(SCHEMA_RAF);
  const svg = document.getElementById('schemaSvg'); if (!svg) return;
  const [A, B] = POSE[svg.dataset.k];
  const t0 = performance.now();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw = now => {
    const g = document.getElementById('schemaG'); if (!g) return;
    const ph = reduce ? 1 : ((now - t0) / 2600) % 1;
    const u = 0.5 - 0.5 * Math.cos(ph * 2 * Math.PI);
    const L = k => A[k] && B[k] ? [A[k][0] + (B[k][0] - A[k][0]) * u, A[k][1] + (B[k][1] - A[k][1]) * u] : null;
    const J = {}; ['h', 's', 'e', 'w', 'hp', 'k', 'a', 'k2', 'a2'].forEach(k => J[k] = L(k));
    const ln = (a, b, c) => a && b ? `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c || 'var(--tx)'}" stroke-width="4" stroke-linecap="round"/>` : '';
    const toe = J.a ? [J.a[0] + 9, Math.min(100, J.a[1] + (A.a[1] === B.a[1] ? 0 : 0) + (svg.dataset.k === 'calf' ? 6 * (1 - u) * 0 + (100 - J.a[1]) : 0))] : null;
    let h = '';
    if (A.bench) h += `<rect x="20" y="80" width="62" height="6" rx="2" fill="var(--s3)"/><rect x="28" y="86" width="4" height="14" fill="var(--s3)"/><rect x="72" y="86" width="4" height="14" fill="var(--s3)"/>`;
    if (A.pbar) h += `<line x1="40" y1="6" x2="80" y2="6" stroke="var(--tx3)" stroke-width="3"/>`;
    h += ln(J.hp, J.k2, 'var(--tx3)') + ln(J.k2, J.a2, 'var(--tx3)');
    h += ln(J.s, J.hp) + ln(J.hp, J.k) + ln(J.k, J.a) + (toe ? ln(J.a, [J.a[0] + 9, svg.dataset.k === 'calf' ? 100 : J.a[1]]) : '');
    h += ln(J.s, J.e, 'var(--acc)') + ln(J.e, J.w, 'var(--acc)');
    h += `<circle cx="${J.h[0]}" cy="${J.h[1]}" r="6.5" fill="var(--tx)"/>`;
    if (A.bar) h += `<circle cx="${J.w[0]}" cy="${J.w[1]}" r="5" fill="none" stroke="var(--c4)" stroke-width="3"/>`;
    g.innerHTML = h;
    if (!reduce) SCHEMA_RAF = requestAnimationFrame(draw);
  };
  SCHEMA_RAF = requestAnimationFrame(draw);
}
new MutationObserver(() => { if (document.getElementById('schemaSvg')) { if (!schemaStart._on) { schemaStart._on = true; schemaStart(); } } else { schemaStart._on = false; cancelAnimationFrame(SCHEMA_RAF); } }).observe(document.documentElement, { childList: true, subtree: true });

/* ================= Réglages d’échauffement ================= */
function warmCfg() { const w = DB.settings.warm || (DB.settings.warm = { steps: [[40, 5], [60, 3], [80, 2]], bar: true, heavy: true, roles: ['main'] }); return w; }
function warmCard() {
  const w = warmCfg();
  return `<div class="card"><h3>Échauffement automatique</h3><p class="tiny dim">Séries de montée avant les exercices choisis, en % de la charge de travail (pratique de terrain, comme le calculateur d’échauffement de Hevy).</p>
    ${w.steps.map((st, i) => `<div class="grid3" style="align-items:end"><label class="field"><span>% de la charge</span><input inputmode="numeric" data-warm="${i}" data-k="0" value="${st[0]}"></label><label class="field"><span>Reps</span><input inputmode="numeric" data-warm="${i}" data-k="1" value="${st[1]}"></label><button class="btn sm ghost" style="margin-bottom:10px" data-a="warmDel" data-v="${i}">✕</button></div>`).join('')}
    <button class="btn sm" data-a="warmAdd">+ Palier</button>
    <label class="chk"><input type="checkbox" data-wf="bar" ${w.bar !== false ? 'checked' : ''}> Série à la barre à vide (barre seulement)</label>
    <label class="chk"><input type="checkbox" data-wf="heavy" ${w.heavy !== false ? 'checked' : ''}> Palier à 90 % × 1 avant les séries très lourdes</label>
    <div class="field"><span>Pour quels exercices</span><div class="row">${[['main', 'Principaux'], ['main2', 'Principaux unilatéraux'], ['sec', 'Secondaires']].map(([k, l]) => `<label class="chip" style="cursor:pointer"><input type="checkbox" data-wr="${k}" ${w.roles.includes(k) ? 'checked' : ''} style="accent-color:var(--acc)"> ${l}</label>`).join('')}</div></div></div>`;
}

/* ================= Tableau de bord des coachés ================= */
function coachDash() {
  const profs = Object.values(DB.profiles);
  const ws = weekStartISO(todayISO());
  const rows = profs.map(x => {
    const ss = x.sessions || [];
    const last = ss.length ? ss[ss.length - 1].d : null;
    const days = last ? Math.round((new Date(todayISO() + 'T12:00') - new Date(last + 'T12:00')) / 864e5) : null;
    const goal = weeklyGoal(x, ws), week = ss.filter(s => s.d >= ws).length;
    const startISO = [x.program && x.program.createdAt, ss[0] && ss[0].d, x.created].filter(Boolean).sort()[0] || todayISO();
    const nW = Math.max(1, Math.min(4, Math.floor((new Date(ws + 'T12:00') - new Date(weekStartISO(startISO) + 'T12:00')) / 6048e5) + 1));
    const from4 = addDaysISO(ws, -7 * (nW - 1)), done4 = ss.filter(s => s.d >= from4).length;
    // semaine en cours : on ne compte que les jours déjà passés pour ne pas pénaliser
    const dow = (new Date().getDay() + 6) % 7 + 1, plannedNow = Array.from({ length: nW - 1 }, (_, i) => weeklyGoal(x, addDaysISO(ws, -7 * (i + 1)))).reduce((a, b) => a + b, 0) + (goal ? Math.max(1, Math.round(goal * dow / 7)) : 0);
    const adh = !plannedNow ? 100 : Math.min(100, Math.round(done4 / plannedNow * 100));
    const w = (x.wellness || []).slice(-1)[0];
    const alerts = [];
    if (vacNow(x)) alerts.push(['acc', 'en vacances']); else if (days === null) alerts.push(['warn', 'aucune séance']); else if (days >= 7) alerts.push(['warn', `${days} j sans séance`]);
    if (w && w.pain > 5 && w.d >= addDaysISO(todayISO(), -7)) alerts.push(['bad', `douleur ${w.pain}/10${w.zone ? ' ' + w.zone : ''}`]);
    if (w && w.d >= addDaysISO(todayISO(), -3) && hooperFlag(x.wellness, w).flag) alerts.push(['warn', 'récup moins bonne']);
    if (x.program && x.program.progress.week > x.program.weeks) alerts.push(['acc', 'programme terminé']);
    return { x, last, week, goal, adh, alerts, score: alerts.filter(a => a[0] === 'bad').length * 10 + alerts.length };
  }).sort((a, b) => b.score - a.score);
  return `<div class="card"><div class="row between"><h2>Mes coachés</h2><button class="btn sm primary" data-a="addProfile">+ Ajouter</button></div>
    <div class="list">${rows.map(r => `<div class="it" style="align-items:flex-start"><div style="flex:1"><b>${esc(r.x.name)}</b>${r.x.id === DB.active ? ' <span class="chip acc">actif</span>' : ''}
      <div class="tiny dim">${r.x.program ? esc(GOALS[r.x.program.goal].label) + ' · sem. ' + Math.min(r.x.program.progress.week, r.x.program.weeks) + '/' + r.x.program.weeks : 'Pas de programme'} · dernière séance : ${r.last ? fdate(r.last) : '—'}</div>
      <div class="row" style="margin-top:5px"><span class="chip">${r.week}/${r.goal} cette semaine</span><span class="chip ${r.adh >= 80 ? 'ok' : r.adh >= 50 ? 'warn' : 'bad'}">assiduité ${r.adh} %</span>${r.alerts.map(a => `<span class="chip ${a[0]}">${esc(a[1])}</span>`).join('')}</div></div>
      ${r.x.id === DB.active ? '' : `<button class="btn sm" data-a="switchProfile" data-v="${r.x.id}">Ouvrir</button>`}</div>`).join('')}</div>
    <p class="tiny dim">Les coachés qui utilisent PAO sur leur propre téléphone t’envoient leur profil (« Envoyer ce profil ») pour que tu voies leurs séances ici.</p></div>`;
}

/* ================= Profils de salle ================= */
function gymsInit() {
  if (!DB.gyms) {
    const p = P();
    DB.gyms = [{ id: uid(), name: 'Ma salle', equip: p.equip.slice(), plates: JSON.parse(JSON.stringify(p.plates)) }, { id: uid(), name: 'Maison', equip: EQUIP_PRESETS.maison.items.slice(), plates: { bar: 20, list: [10, 5, 2.5, 1.25], db: 2, machine: 5 } }, { id: uid(), name: 'Poids du corps', equip: [], plates: { bar: 20, list: [1.25], db: 2, machine: 5 } }];
    Object.values(DB.profiles).forEach(x => { if (!x.gymId) x.gymId = DB.gyms[0].id; });
  }
}
function currentGym(p) { return (DB.gyms || []).find(g => g.id === p.gymId) || null; }
function gymsCard() {
  const p = P(), g = UI.gymEdit;
  if (g) return `<div class="card"><h3>${g.isNew ? 'Nouvelle salle' : 'Modifier la salle'}</h3><label class="field"><span>Nom</span><input data-gym="name" value="${esc(g.name)}" placeholder="FeelGood, club de tri, maison…"></label>
    ${EQUIP.map(([k, l]) => `<label class="chk"><input type="checkbox" data-gymeq="${k}" ${g.equip.includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}
    <div class="grid3"><label class="field"><span>Barre (kg)</span><input inputmode="decimal" data-gym="bar" value="${g.plates.bar}"></label><label class="field"><span>Pas haltères</span><input inputmode="decimal" data-gym="db" value="${g.plates.db}"></label><label class="field"><span>Pas machines</span><input inputmode="decimal" data-gym="machine" value="${g.plates.machine}"></label></div><label class="field"><span>Mes wall balls (kg)</span><input data-balls="wb" data-w="g" value="${ballList(g, 'wb').join(' ; ')}"></label><label class="field"><span>Mes médecine-balls (kg)</span><input data-balls="med" data-w="g" value="${ballList(g, 'med').join(' ; ')}"></label>
    <div class="row"><button class="btn ghost" data-a="gymCancel">Annuler</button><button class="btn primary" style="flex:1" data-a="gymSave">Enregistrer</button></div>${g.isNew ? '' : `<button class="btn danger block" style="margin-top:8px" data-a="gymDel" data-v="${g.id}">Supprimer</button>`}</div>`;
  return `<div class="card"><div class="row between"><h3>Mes salles</h3><button class="btn sm" data-a="gymNew">+ Salle</button></div>
    <p class="tiny dim">Choisis où tu t’entraînes aujourd’hui : le matériel change et les exercices impossibles sont remplacés automatiquement dans tes séances.</p>
    <div class="list">${DB.gyms.map(x => `<div class="it"><div><b>${esc(x.name)}</b>${x.id === p.gymId ? ' <span class="chip acc">active</span>' : ''}<div class="tiny dim">${x.equip.length ? x.equip.length + ' types de matériel' : 'poids du corps'}</div></div><div class="row">${x.id === p.gymId ? '' : `<button class="btn sm primary" data-a="gymUse" data-v="${x.id}">Utiliser</button>`}<button class="btn sm ghost" data-a="gymEdit" data-v="${x.id}">Modifier</button></div></div>`).join('')}</div></div>`;
}
function useGym(id) {
  const g = DB.gyms.find(x => x.id === id); if (!g) return;
  const p = P(); p.gymId = id; p.equip = g.equip.slice(); p.plates = JSON.parse(JSON.stringify(g.plates));
  if (!p.plates.list || !p.plates.list.length) p.plates.list = [25, 20, 15, 10, 5, 2.5, 1.25];
  save();
}

/* ================= Actions ================= */
Object.assign(A, {
  express: el => expressModal(+el.dataset.v),
  expSet: el => { UI.expForced = null; const o = UI.exp, k = el.dataset.k, v = el.dataset.v; if (k === 'dur') o.dur = +v; else if (k === 'format') o.format = v; else { const i = o.eq.indexOf(v); if (i >= 0) { if (o.eq.length > 1) o.eq.splice(i, 1); } else o.eq.push(v); } renderExpressModal(); },
  expSwap: el => {
    const x = UI.expForced || UI.expPlan, i = +el.dataset.v, it = x.items[i], p = P();
    const eqs = expressEquipSet(p, UI.exp.eq), used = new Set(x.items.map(y => y.ex));
    const ex = EX[it.ex];
    const pool = [...new Set([...(EX[it.from].alt || []), ...ex.alt, ...Object.values(EX).filter(y => y.p === ex.p).map(y => y.id)])].filter(id => !used.has(id) && expressOK(id, eqs, p.program.level));
    if (!pool.length) { toast('Pas d’autre exercice possible avec ce matériel'); return; }
    const nid = pool[0], nex = EX[nid];
    it.ex = nid; it.side = nex.uni && it.unit === 'reps';
    if (nex.timed && it.unit === 'reps') { it.unit = 's'; it.reps = 30; } else if (!nex.timed && it.unit === 's') { it.unit = 'reps'; it.reps = 10; }
    it.kg = null; if (isLoadable(nex, p) && it.unit === 'reps' && it.reps) { const one = currentE1(p, nid); if (one) it.kg = roundLoad(loadFor(one, it.reps, x.rpe), nex, p); }
    UI.expForced = x; renderExpressForced();
  },
  expGo: () => { const x = UI.expForced || UI.expPlan; UI.expForced = null; closeModal(); wodOpen(x); },
  expRPE: el => { UI.expDone.srpe = +el.dataset.v; document.querySelectorAll('[data-a="expRPE"]').forEach(b => b.classList.toggle('on', b === el)); $('#expRPEl').textContent = FOSTER[UI.expDone.srpe]; },
  expSave: () => {
    const d = UI.expDone, x = d.x, p = P(), pr = p.program;
    if (d.srpe == null) { toast('Indique le RPE de la séance'); return; }
    const counts = $('#expCounts') ? $('#expCounts').checked : false;
    const s = { id: uid(), d: todayISO(), start: Date.now() - d.min * 60000, end: Date.now(), name: `${x.name} — ${x.free ? '' : 'express '}${FMT_L(x.fmt)} ${x.dur} min`, express: { fmt: x.fmt, dur: x.dur, laps: d.laps }, ti: x.ti, week: pr ? pr.progress.week : '—', fromNext: counts, min: d.min, srpe: d.srpe, notes: x.desc,
      exercises: x.items.map((it, i) => ({ ex: it.ex, role: it.role, presc: {}, sets: Array.from({ length: d.sets[i] }, () => ({ type: 'work', kg: it.kg || null, reps: it.reps, rpe: null, done: true })) })) };
    p.sessions.push(s); sortSessions(p);
    if (pr && counts) advanceProg(pr);
    save(); closeModal(); render(); toast('Séance enregistrée');
  },
  mapMode: el => { UI.mapMode = el.dataset.v; render(); },
  mpt: el => { const m = el.dataset.v, v = UI.mapVals; const c = $('#cap-map'); if (c) c.textContent = `${MUSCLES[m]} : ${fmt(v.vol[m])} séries cette semaine · fatigue estimée ${Math.round(v.fat[m] * 100)} %`; },
  calNav: el => { const base = UI.calMonth || todayISO().slice(0, 7); const [y, m] = base.split('-').map(Number); const d = new Date(y, m - 1 + (+el.dataset.v), 1); UI.calMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; render(); },
  calDay: el => { const iso = el.dataset.v, p = P(); const mu = (p.sessions || []).filter(s => s.d === iso), ca = (p.cardio || []).filter(c => c.d === iso); $('#calInfo').innerHTML = `<b>${esc(fdateL(iso))}</b><br>` + ([...mu.map(s => `${esc(s.name)} · ${s.min || '?'} min`), ...ca.map(c => `${esc((CARDIO[c.type] || CARDIO.autre).l)} · ${c.min} min`)].join('<br>') || 'Repos'); },
  warmAdd: () => { warmCfg().steps.push([90, 1]); save(); render(); },
  warmDel: el => { const w = warmCfg(); w.steps.splice(+el.dataset.v, 1); save(); render(); },
  gymNew: () => { UI.gymEdit = { isNew: true, id: uid(), name: '', equip: P().equip.slice(), plates: JSON.parse(JSON.stringify(P().plates)) }; render(); },
  gymEdit: el => { UI.gymEdit = JSON.parse(JSON.stringify(DB.gyms.find(g => g.id === el.dataset.v))); render(); },
  gymCancel: () => { UI.gymEdit = null; render(); },
  gymSave: () => {
    const g = UI.gymEdit; if (!g.name.trim()) { toast('Donne un nom à la salle'); return; }
    const isNew = g.isNew; delete g.isNew; g.name = g.name.trim();
    if (isNew) DB.gyms.push(g); else DB.gyms[DB.gyms.findIndex(x => x.id === g.id)] = g;
    if (P().gymId === g.id) useGym(g.id);
    UI.gymEdit = null; save(); render(); toast('Salle enregistrée');
  },
  gymDel: el => { if (DB.gyms.length < 2) { toast('Garde au moins une salle'); return; } confirmBox('Supprimer cette salle ?', () => { DB.gyms = DB.gyms.filter(g => g.id !== el.dataset.v); Object.values(DB.profiles).forEach(x => { if (x.gymId === el.dataset.v) x.gymId = DB.gyms[0].id; }); UI.gymEdit = null; save(); render(); }, 'Supprimer'); },
  gymUse: el => { useGym(el.dataset.v); closeModal(); render(); toast(`Salle : ${currentGym(P()).name}`); },
  gymPick: () => openModal(`<h2>Où t’entraînes-tu aujourd’hui ?</h2><div class="opts">${DB.gyms.map(g => `<button class="opt ${g.id === P().gymId ? 'on' : ''}" data-a="gymUse" data-v="${g.id}"><b>${esc(g.name)}</b><small>${g.equip.length ? g.equip.map(k => (EQUIP.find(e => e[0] === k) || [k, k])[1].split(' (')[0]).slice(0, 4).join(', ') + (g.equip.length > 4 ? '…' : '') : 'Poids du corps'}</small></button>`).join('')}</div><p class="tiny dim">Gère tes salles dans Profil.</p>`),
  setKind: el => { const [ei, si] = el.dataset.v.split('.').map(Number); const st = DB.draft.exercises[ei].sets[si]; if (st.done) return; const order = ['', 'D', 'RP', 'F']; st.kind = order[(order.indexOf(st.kind || '') + 1) % order.length]; if (!st.kind) delete st.kind; save(); renderSession(); toast({ D: 'Série dégressive (drop set)', RP: 'Rest-pause', F: 'Série jusqu’à l’échec', undefined: 'Série normale' }[st.kind]); },
});
function renderExpressForced() {
  // réaffiche la modale avec la liste modifiée à la main
  const o = UI.exp, p = P(), own = equipSet(p), x = UI.expForced;
  const chip = (field, v, l, on) => `<button class="btn sm ${on ? 'primary' : ''}" data-a="expSet" data-k="${field}" data-v="${v}">${l}</button>`;
  openModal(`<h2>Pas le temps aujourd’hui ?</h2><p class="small muted">Version courte de « ${esc(x.name)} ».</p>
    <div class="field"><span>Durée</span><div class="row">${[10, 15, 20, 30].map(d => chip('dur', d, d + ' min', o.dur === d)).join('')}</div></div>
    <div class="field"><span>Format</span><div class="row">${Object.entries(EXP_FMT).map(([k, l]) => chip('format', k, l + (k === 'auto' ? ' (' + FMT_L(x.fmt) + ')' : ''), o.format === k)).join('')}</div></div>
    <div class="field"><span>Matériel sous la main</span><div class="row">${EXP_EQ.map(([k, l]) => { const has = expHas(k, own); return has ? chip('eq', k, l, o.eq.includes(k)) : ''; }).join('')}</div></div>
    <div class="card" style="margin:10px 0"><b>${FMT_L(x.fmt)} · ${x.dur} min</b><p class="small muted" style="margin:4px 0 8px">${esc(x.desc)}</p>
      ${x.items.map((it, i) => { const t = expressItemText(it); return `<div class="exline" data-a="expSwap" data-v="${i}"><div><div class="nm">${x.fmt === 'emom' ? `<span class="chip acc" style="margin-right:6px">min ${i + 1}</span>` : ''}${esc(t.name)}</div><div class="tiny dim">touche pour changer</div></div><div class="rx">${esc(t.dose)}${esc(t.kg)}</div></div>`; }).join('')}</div>
    <button class="btn primary block" data-a="expGo">Lancer le chrono (décompte 10 s)</button>`);
}

/* Champs */
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.exnote) { const p = P(); p.exNotes = p.exNotes || {}; const v = el.value.trim(); if (v) p.exNotes[el.dataset.exnote] = v; else delete p.exNotes[el.dataset.exnote]; save(); }
  if (el.dataset.warm != null) { const w = warmCfg(); const v = parseInt(el.value, 10); if (v > 0) { w.steps[+el.dataset.warm][+el.dataset.k] = v; save(); } }
  if (el.dataset.wf) { warmCfg()[el.dataset.wf] = el.checked; save(); }
  if (el.dataset.wr) { const w = warmCfg(); w.roles = w.roles.filter(r => r !== el.dataset.wr); if (el.checked) w.roles.push(el.dataset.wr); if (!w.roles.length) w.roles = ['main']; save(); }
  if (el.dataset.gym && UI.gymEdit) { const k = el.dataset.gym; if (k === 'name') UI.gymEdit.name = el.value; else { const v = num(el.value); if (v) UI.gymEdit.plates[k] = v; } }
  if (el.dataset.gymeq && UI.gymEdit) { const k = el.dataset.gymeq, g = UI.gymEdit; g.equip = g.equip.filter(x => x !== k); if (el.checked) g.equip.push(k); }
  if (el.dataset.f === 'expMin' && UI.expDone) UI.expDone.min = num(el.value) || UI.expDone.min;
});
