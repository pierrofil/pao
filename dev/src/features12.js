/* PAO v2.5 — nouveau matériel (traîneau, SkiErg, rameur, cordes, Swiss ball) et prépa HYROX */
'use strict';

/* Une fois : les salles de musculation déjà enregistrées reçoivent le nouveau matériel (à décocher dans Profil si besoin) */
function eqUpgrade() {
  if (DB.eqV) return; DB.eqV = 1;
  const up = a => { if (a && ['barre', 'machines', 'poulie'].every(k => a.includes(k))) ['sled', 'skierg', 'rower', 'ropes', 'swiss'].forEach(k => { if (!a.includes(k)) a.push(k); }); };
  Object.values(DB.profiles).forEach(p => up(p.equip)); (DB.gyms || []).forEach(g => up(g.equip));
}

/* ================= Données HYROX (charges saison 2026/27, traîneau compris) ================= */
const HYX_CAT = {
  fo: { l: 'Femmes Open', push: 102, pull: 78, kb: 16, bag: 10, ball: 4, h: '2,70 m' },
  mo: { l: 'Hommes Open', push: 152, pull: 103, kb: 24, bag: 20, ball: 6, h: '3 m' },
  fp: { l: 'Femmes Pro', push: 152, pull: 103, kb: 24, bag: 20, ball: 6, h: '2,70 m' },
  mp: { l: 'Hommes Pro', push: 202, pull: 153, kb: 32, bag: 30, ball: 9, h: '3 m' },
};
/* Stations dans l’ordre de course. sub : équivalents de l’appli si le matériel manque. spu : secondes par unité, pour l’estimation. */
const HYX_ST = [
  { k: 'ski', n: 'SkiErg', ex: 'ski_erg', eq: ['skierg'], q: 1000, u: 'm', spu: 0.29, sub: [['rower', 'Rameur', 'rameur', 1000, 'm', 0.28], ['ropes', 'Battle ropes, vagues simultanées', 'cordes_double', 180, 's', 1], ['', 'Burpees avec saut en longueur', 'burpee_saut', 50, 'm', 4]] },
  { k: 'push', n: 'Sled push', ex: 'sled_push', eq: ['sled'], q: 50, u: 'm', spu: 2.6, w: 'push', sub: [['box', 'Passages de box', 'step_over_box', 50, 'reps', 3], ['', 'Fentes marchées', 'fente_marchee', 50, 'm', 2.6]] },
  { k: 'pull', n: 'Sled pull', ex: 'sled_pull', eq: ['sled'], q: 50, u: 'm', spu: 3.1, w: 'pull', sub: [['poulie', 'Tirage horizontal à la poulie', 'tirage_horiz', 50, 'reps', 3], ['elastiques', 'Rowing à l’élastique', 'rowing_elast', 60, 'reps', 2.5], ['', 'Superman (Y-T-W au sol)', 'ytw', 30, 'reps', 5]] },
  { k: 'bbj', n: 'Burpees avec saut en longueur', ex: 'burpee_saut', eq: [], q: 80, u: 'm', spu: 4, sub: [] },
  { k: 'row', n: 'Rameur', ex: 'rameur', eq: ['rower'], q: 1000, u: 'm', spu: 0.28, sub: [['skierg', 'SkiErg', 'ski_erg', 1000, 'm', 0.29], ['ropes', 'Battle ropes, vagues alternées', 'cordes_alt', 180, 's', 1], ['', 'Squats poids du corps', 'squat_pdc', 100, 'reps', 2.2]] },
  { k: 'farm', n: 'Farmers carry', ex: 'farmer', eq: ['kb', 'halteres'], q: 200, u: 'm', spu: 0.8, w: 'kb', sub: [['', 'Planche', 'planche', 90, 's', 1]] },
  { k: 'lunge', n: 'Fentes sandbag', ex: 'fente_sac', eq: ['sandbag'], q: 100, u: 'm', spu: 3, w: 'bag', sub: [['barre', 'Fentes marchées, disque sur le dos', 'fente_disque', 100, 'm', 3, 1], ['', 'Fentes marchées', 'fente_marchee', 100, 'm', 2.6]] },
  { k: 'wall', n: 'Wall balls', ex: 'wall_ball', eq: ['medball'], q: 100, u: 'reps', spu: 3.6, w: 'ball', sub: [['halteres', 'Thrusters haltères légers', 'thruster', 70, 'reps', 3.5], ['kb', 'Thrusters kettlebells légers', 'thruster', 70, 'reps', 3.5], ['', 'Squats poids du corps', 'squat_pdc', 100, 'reps', 2.2]] },
];
const HYX_KG = { sled_push: 'push', sled_pull: 'pull', fente_sac: 'bag', fente_disque: 'bag', farmer: 'kb', wall_ball: 'ball' };
const RUN_S = 0.38; // ≈ 6 min 20 au km, pour l’estimation
const tms = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const hyxRound = (q, u) => q >= 400 ? Math.round(q / 50) * 50 : Math.max(5, Math.round(q / 5) * 5);
function hyxStation(i, c, p) {
  const s = HYX_ST[i], own = equipSet(p), W = HYX_CAT[c.cat], f = c.pct / 100 * (c.duo ? 0.5 : 1);
  if (!s.eq.length || s.eq.some(k => own.has(k))) {
    const kg = s.w ? W[s.w] : null, two = s.w === 'kb';
    return { k: s.k, n: s.n, ex: s.ex, q: hyxRound(s.q * f), u: s.u, kg, w: kg ? (two ? `2 × ${kg} kg` : `${kg} kg`) + (s.k === 'wall' ? `, cible ${W.h}` : ['push', 'pull'].includes(s.k) ? ', traîneau compris' : '') : '', est: s.q * f * s.spu };
  }
  const b = s.sub.find(x => !x[0] || own.has(x[0])), kg = b[6] ? W.bag : null;
  return { k: s.k, n: b[1], ex: b[2], q: hyxRound(b[3] * f), u: b[4], kg, w: kg ? kg + ' kg' : '', est: b[3] * f * b[5], sub: s.n };
}
function hyxSteps(c, p) { const l = []; c.st.forEach(i => { if (c.run) l.push({ k: 'run', n: vSub(p, 'course_pied') === 'course_pied' ? 'Course' : EX[vSub(p, 'course_pied')].n, q: c.run, u: 'm', est: c.run * RUN_S }); l.push(lvStation(hyxStation(i, c, p), p)); }); return l; }
const hyxQ = s => `${s.q} ${s.u}${s.w ? ' · ' + s.w : ''}`;
const hyxMin = l => Math.max(1, Math.round(l.reduce((a, s) => a + s.est, 0) / 60));
const ALL8 = [0, 1, 2, 3, 4, 5, 6, 7];

/* ================= Programme : charges des stations, affûtage, séance de la semaine ================= */
/* 70 % de la charge de course au premier tiers, 85 % au deuxième, 100 % ensuite (choix de l’appli) */
function condLoad(prog, wk, slot, profile, p) {
  const ex = EX[slot.ex], c = prog.hyx && HYX_CAT[prog.hyx.cat]; if (slot.role === 'cond') p.tempo = '';
  if (!isLoadable(ex, profile)) { if (slot.role === 'cond' && !p.unit) p.note = ''; return; }
  const ss = profile.sessions || []; let last = null;
  for (let i = ss.length - 1; i >= 0 && !last; i--) { const e = ss[i].exercises.find(x => x.ex === ex.id && x.presc && !!x.presc.unit === !!p.unit); const d = e && e.sets.filter(x => x.done && x.type === 'work' && x.kg > 0); if (d && d.length) last = { kg: d[d.length - 1].kg, miss: d.some(x => x.rpe >= 9.5) }; }
  if (c && HYX_KG[ex.id]) {
    const race = c[HYX_KG[ex.id]], t = wk.w / prog.weeks, f = (t <= 1 / 3 ? 0.7 : t <= 2 / 3 ? 0.85 : 1) * (prog.public === 'standard' ? 1 : 0.7);
    p.kg = f === 1 && ex.load !== 'medball' ? race : roundLoad(race * f, ex, profile) || race; if (last && last.miss && last.kg < p.kg) p.kg = last.kg;
    p.note = ex.id === 'wall_ball' ? `Ballon de course : ${race} kg, cible à ${c.h}` : `Charge de course : ${race} kg${ex.id === 'farmer' ? ' par main' : ''}`;
  } else if (last) p.kg = last.kg;
  else if (ex.id === 'wall_ball') { p.kg = nearestBall(profile.info && profile.info.sex === 'F' ? 4 : 6, ex, profile); p.note = 'Départ proposé : change-le, l’appli reprendra ton ballon la prochaine fois'; }
  else if (!p.kg && !p.note) p.note = 'Commence léger, note ta charge : l’appli la reprendra la prochaine fois';
}
/* date de course connue : 2 dernières semaines à volume réduit, intensité gardée (Bosquet 2007) */
buildPlan = (base => prog => {
  const plan = base(prog); if (!(prog.hyx && prog.hyx.race) || plan.length < 4) return plan;
  const n = plan.length; [[n - 2, 'Affûtage'], [n - 1, 'Semaine de course']].forEach(([i, l]) => Object.assign(plan[i], { deload: true, taper: true, label: l })); return plan;
})(buildPlan);
/* séance HYROX de la semaine (contenu : choix de l’appli) */
function hyxWeek(pr, w, p) {
  const W = pr.weeks, wk = pr.plan[w - 1], c = pr.hyx, lv = pr.level, soft = pr.public !== 'standard', t = W > 1 ? (w - 1) / (W - 1) : 1, base = { cat: c.cat, duo: c.duo };
  const from = n => Array.from({ length: n }, (_, i) => ((wk.deload && !wk.taper ? w : (w - 1) >> 1) * n + i) % 8).sort((a, b) => a - b);
  let o;
  if (wk.taper) o = w === W ? { n: 'Activation avant la course', d: 'Court et vif, à faire 3 à 5 jours avant la course.', st: from(3), run: 300, pct: 25 } : { n: 'Affûtage', d: 'Deux fois moins long que d’habitude, à l’allure de course.', st: from(4), run: 600, pct: 50 };
  else if (wk.deload) o = { n: 'Technique, semaine légère', d: 'Mouvements propres, sans chercher le chrono.', st: from(3), run: 400, pct: 25 };
  else if (!soft && W >= 8 && w === (c.race ? W - 2 : W)) o = { n: 'Répétition générale', d: 'Toute la course, stations à 75 %. Teste ton allure, ta tenue et ton ravitaillement.', st: ALL8, run: lv === 1 ? 600 : 1000, pct: lv === 1 ? 50 : 75 };
  else if (w % 2) { const n = Math.round(3 + 2 * t + (lv === 3 ? 1 : 0)); o = { n: 'Courir sous fatigue', d: 'Le but : repartir tout de suite à ton allure de course après chaque station.', st: from(Math.min(n, 6)), run: Math.round((500 + 500 * t) * (lv === 1 ? 0.8 : 1) / 100) * 100, pct: 50 }; }
  else o = { n: 'Les 8 stations', d: 'Courses courtes, stations de plus en plus longues.', st: ALL8, run: 200, pct: Math.round((25 + 50 * t) / 25) * 25 };
  if (soft) o = { ...o, st: o.st.slice(0, 4), run: Math.min(o.run, 400), pct: Math.min(o.pct, 50) };
  return { ...base, ...o, wk: w };
}
function hyxRunTip(pr, w) {
  const wk = pr.plan[w - 1], t = pr.weeks > 1 ? (w - 1) / (pr.weeks - 1) : 1, lv = pr.level;
  if (wk.taper || wk.deload) return 'Course à pied : 20 à 30 min faciles, plus 4 accélérations de 20 s.';
  const iv = w % 2 ? `${3 + Math.round(2 * t) + (lv > 2 ? 1 : 0)} × 1000 m à ton allure de course, 90 s de récup` : `${(lv === 1 ? 5 : 6) + Math.round(3 * t)} × 400 m plus vite que l’allure de course, 75 s de récup`;
  return `Course à pied : 1 fractionné (${iv}) et 1 ou 2 sorties faciles de ${30 + Math.round(25 * t)} min où tu peux parler.`;
}
function hyxList(steps) { return steps.map(s => `<div class="exline hx" ${s.ex ? `data-a="exInfo" data-v="${s.ex}"` : ''}><div><div class="nm">${s.k === 'run' ? '🏃 ' : ''}${esc(s.n)}</div>${s.sub ? `<div class="tiny" style="color:var(--c4)">à la place de : ${esc(s.sub)} ${s.lvl ? '(ton niveau)' : '(matériel absent)'}</div>` : ''}</div><div class="rx">${esc(hyxQ(s))}</div></div>`).join(''); }
function hyxWeekCard(p, w, home) {
  const pr = p.program, c = hyxWeek(pr, w, p), l = hyxSteps(c, p), ws = weekStartISO(todayISO()), done = home && (p.cardio || []).some(x => x.type === 'hyrox' && x.d >= ws);
  const dd = pr.hyx.race ? dayDiff(todayISO(), pr.hyx.race) : null;
  return `<div class="card"><div class="row between"><div><div class="tiny dim">Séance HYROX de la semaine${home ? '' : ' ' + w}</div><h3 style="margin:0">🏁 ${esc(c.n)}</h3></div>${done ? '<span class="chip ok">Faite ✓</span>' : home && dd != null && dd >= 0 ? `<span class="chip acc">J−${dd}</span>` : ''}</div>
    <p class="small muted" style="margin:6px 0">${esc(c.d)} ${c.st.length} tours : ${c.run} m de course + 1 station à ${c.pct} %${c.duo ? ', en duo' : ''}. ≈ ${hyxMin(l)} min.</p>
    <details class="data"><summary>Voir le détail</summary>${hyxList(l)}</details>
    ${home ? `<button class="btn ${done ? '' : 'primary'} block" style="margin-top:8px" data-a="hyxGo" data-v="week">${done ? 'La refaire' : 'Lancer la séance HYROX'}</button>` : ''}
    <p class="tiny dim" style="margin:8px 0 0">${esc(hyxRunTip(pr, w))}</p></div>`;
}
function hyxCard(p) {
  if (DB.hyx && DB.hyx.pid === p.id) return `<div class="card hl"><h2>🏁 HYROX en cours</h2><p class="small muted">${esc(DB.hyx.cfg.n)} · étape ${DB.hyx.i + 1}/${DB.hyx.steps.length}</p><button class="btn primary block" data-a="hyxResume">Reprendre</button></div>`;
  const pr = p.program, v = vacNow(p); if (!pr || !pr.hyx || pr.progress.week > pr.weeks || (v && v.mode === 'pause')) return '';
  return hyxWeekCard(p, pr.progress.week, true);
}
function hyxWiz(w) {
  const h = w.hyx = w.hyx || { cat: 'mo', duo: false, race: '' }, n = h.race ? hyxWeeksTo(h.race) : null;
  return `<div class="card"><h3>Ta course HYROX</h3>${hyxCatPick(h, 'hyxWizSet')}
    <label class="field"><span>Date de la course (facultatif)</span><input type="date" data-hyxrace="1" min="${todayISO()}" value="${h.race || ''}"></label>
    ${n ? `<p class="small muted">${n < 4 ? 'Moins de 4 semaines : le programme en fera 4, la fin sera après ta course. Vise surtout la récupération.' : n > 16 ? `Il reste ${n} semaines. Le programme en couvre 16 : fais d’abord un cycle hypertrophie ou force, ou commence maintenant et refais un cycle ensuite.` : `Programme réglé sur ${n} semaines, avec 2 semaines d’affûtage à la fin.`}</p>` : ''}
    <p class="tiny dim">2 à 3 séances de muscu, 1 séance HYROX et 2 à 3 courses par semaine. Sur une course simulée, la course à pied prend environ 60 % du temps (Brandt 2025) : ne la sacrifie pas pour la muscu. PAO n’est pas affiliée à HYROX.</p></div>`;
}
const hyxWeeksTo = d => Math.floor(dayDiff(weekStartISO(todayISO()), weekStartISO(d)) / 7) + 1;
function hyxCatPick(h, act) { return `<div class="field"><span>Catégorie</span><div class="row" style="gap:6px">${Object.entries(HYX_CAT).map(([k, c]) => `<button class="btn sm ${h.cat === k ? 'primary' : ''}" data-a="${act}" data-k="cat" data-v="${k}">${c.l}</button>`).join('')}</div></div><div class="field"><span>Format</span><div class="row" style="gap:6px">${[['', 'Solo'], ['1', 'Duo (tu fais la moitié des stations)']].map(([v, l]) => `<button class="btn sm ${!!h.duo === !!v ? 'primary' : ''}" data-a="${act}" data-k="duo" data-v="${v}">${l}</button>`).join('')}</div></div>`; }

/* ================= Outil HYROX ================= */
const HYX_PRE = { full: ['Course complète', 1000, 100, ALL8], half: ['Demi-course', 500, 50, ALL8], mini: ['Mini, 4 stations', 400, 50, [0, 1, 5, 7]] };
function toolHyrox() {
  const p = P(), pr = p.program, h0 = (pr && pr.hyx) || p.hyxCfg || {};
  const c = UI.hyx || (UI.hyx = { cat: h0.cat || (p.info.sex === 'F' ? 'fo' : 'mo'), duo: !!h0.duo, n: 'Demi-course', st: ALL8.slice(), run: 500, pct: 50, pre: 'half' });
  const l = hyxSteps(c, p), W = HYX_CAT[c.cat], subs = l.some(s => s.sub && !s.lvl), b = (k, v, t, on) => `<button class="btn sm ${on ? 'primary' : ''}" data-a="hyxSet" data-k="${k}" data-v="${v}">${t}</button>`;
  const log = (p.cardio || []).filter(x => x.type === 'hyrox' && x.hyx).sort((x, y) => (y.end || 0) - (x.end || 0) || y.d.localeCompare(x.d));
  return `<div class="card"><h2>🏁 HYROX</h2><p class="small muted">8 tours : 1 km de course puis 1 station. Lance une simulation, touche le bouton à la fin de chaque étape, et PAO garde tous tes temps.</p>
      <div class="field"><span>Séance</span><div class="row" style="gap:6px">${pr && pr.hyx && pr.progress.week <= pr.weeks ? b('pre', 'week', 'Celle de ma semaine', c.pre === 'week') : ''}${Object.entries(HYX_PRE).map(([k, x]) => b('pre', k, x[0], c.pre === k)).join('')}</div></div>
      ${hyxCatPick(c, 'hyxSet')}
      <div class="field"><span>Course avant chaque station</span><div class="row" style="gap:6px">${[0, 200, 400, 500, 800, 1000].map(m => b('run', m, m ? m + ' m' : 'Sans', c.run === m)).join('')}</div></div>
      <div class="field"><span>Longueur des stations</span><div class="row" style="gap:6px">${[25, 50, 75, 100].map(x => b('pct', x, x + ' %', c.pct === x)).join('')}</div></div>
      <div class="field"><span>Stations</span><div class="row" style="gap:6px">${HYX_ST.map((s, i) => b('st', i, `${i + 1}. ${s.n}`, c.st.includes(i))).join('')}</div></div></div>
    <div class="card hl"><div class="row between"><h2>${esc(c.n)}</h2><span class="tiny dim">≈ ${hyxMin(l)} min</span></div>${subs ? '<p class="tiny dim">Matériel absent de ta salle active : PAO propose un équivalent, choisi pour l’appli.</p>' : ''}${hyxList(l)}
      <button class="btn primary block" style="margin-top:10px" data-a="hyxGo">Lancer (décompte 10 s)</button></div>
    <div class="card"><h3>Charges officielles : ${W.l}</h3><table class="t">${[['Sled push, 50 m', W.push + ' kg'], ['Sled pull, 50 m', W.pull + ' kg'], ['Farmers carry, 200 m', `2 × ${W.kb} kg`], ['Fentes sandbag, 100 m', W.bag + ' kg'], ['Wall balls, 100 reps', `${W.ball} kg, cible ${W.h}`], ['SkiErg et rameur', '1000 m chacun'], ['Burpees avec saut', '80 m']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><p class="tiny dim">Saison 2026/27, traîneau compris. En duo mixte, prends les charges Hommes Open. Vérifie le règlement officiel avant ta course. La glisse du sol change beaucoup la difficulté du traîneau.</p></div>
    ${log.length ? `<div class="card"><h3>Mes simulations</h3><div class="list">${log.slice(0, 30).map(x => { const r = hyxSum(x); return `<div class="it" data-a="hyxView" data-v="${x.id}" style="cursor:pointer"><div><b>${esc(x.hyx.n)}</b><div class="tiny dim">${fdateL(x.d)} · course ${tms(r.run)} · stations ${tms(r.st)}</div></div><b>${tms(r.run + r.st)}</b></div>`; }).join('')}</div></div>` : ''}`;
}
const hyxSum = x => x.hyx.steps.reduce((a, s) => { a[s.k === 'run' ? 'run' : 'st'] += s.t; return a; }, { run: 0, st: 0 });
function hyxDetail(x, p) {
  const r = hyxSum(x), tot = r.run + r.st, before = (p.cardio || []).filter(y => y.type === 'hyrox' && y.hyx && y.id !== x.id && (y.end || 0) < (x.end || 0));
  const best = s => { const l = before.flatMap(y => y.hyx.steps.filter(z => z.k === s.k && z.n === s.n && z.q === s.q && z.kg === s.kg).map(z => z.t)); return l.length ? Math.min(...l) : null; };
  const runs = x.hyx.steps.filter(s => s.k === 'run'), pace = s => s.t / s.q * 1000, drift = runs.length > 2 ? Math.round((pace(runs[runs.length - 1]) / pace(runs[0]) - 1) * 100) : null;
  return `<div class="row between"><div><div class="tiny dim">Temps total</div><span class="hero-n" style="font-size:2rem">${tms(tot)}</span></div><div class="small muted" style="text-align:right">Course ${tms(r.run)} (${tot ? Math.round(r.run / tot * 100) : 0} %)<br>Stations ${tms(r.st)}</div></div>
    ${drift != null ? `<p class="small muted">Dernière course ${drift > 0 ? drift + ' % plus lente' : drift < 0 ? -drift + ' % plus rapide' : 'à la même allure'} que la première.</p>` : ''}
    <table class="t"><tr><th>Étape</th><th>Temps</th><th></th></tr>${x.hyx.steps.map(s => { const b = best(s), d = b == null ? null : Math.round(s.t - b); return `<tr><td>${esc(s.n)}<div class="tiny dim">${esc(hyxQ(s))}</div></td><td>${tms(s.t)}${s.k === 'run' ? `<div class="tiny dim">${tms(pace(s))}/km</div>` : ''}</td><td>${d == null ? '' : `<span class="chip ${d < 0 ? 'ok' : ''}">${d < 0 ? '−' + tms(-d) : '+' + tms(d)}</span>`}</td></tr>`; }).join('')}</table>${before.length ? '<p class="tiny dim">Écart avec ton meilleur temps sur la même étape (même distance, même charge).</p>' : ''}<p class="tiny dim">Le temps de transition compte dans l’étape qui suit.</p>`;
}

/* ================= Chrono de simulation ================= */
const hyxEl = () => (((DB.hyx.pausedAt || Date.now()) - DB.hyx.t0 - DB.hyx.paused) / 1000);
let HYX_IV = null;
function hyxStart(c) {
  const p = P();
  if (DB.draft) { toast('Une séance est déjà en cours : termine-la d’abord'); return; }
  if (DB.hyx) { hyxOpen(); return; }
  if (!c.st.length) { toast('Choisis au moins une station'); return; }
  p.hyxCfg = { cat: c.cat, duo: c.duo };
  DB.hyx = { pid: p.id, cfg: JSON.parse(JSON.stringify(c)), steps: hyxSteps(c, p), i: 0, laps: [], t0: Date.now() + 10000, paused: 0, pausedAt: null }; save(); tone(1, 0.01); hyxOpen();
}
function hyxOpen() { $('#wod').classList.add('open'); hyxDraw(); clearInterval(HYX_IV); HYX_IV = setInterval(hyxTick, 250); wakeOn(); }
function hyxHide() { clearInterval(HYX_IV); $('#wod').classList.remove('open'); $('#wod').innerHTML = ''; wakeOff(); }
function hyxDraw() {
  const H = DB.hyx, s = H.steps[H.i], nx = H.steps[H.i + 1], run = s.k === 'run', pre = hyxEl() < 0;
  $('#wod').innerHTML = `<div class="wodin ${pre ? 'pre' : run ? 'rest' : 'work'}"><div class="row between"><b>${esc(H.cfg.n)}</b><span class="row" style="gap:6px"><button class="btn sm ghost" data-a="hyxMin">↓ Réduire</button><button class="btn sm ghost" data-a="hyxQuit">✕</button></span></div>
    <div class="pline" style="margin:12px 0"><i style="width:${H.i / H.steps.length * 100}%"></i></div>
    <div class="tiny dim">Étape ${H.i + 1}/${H.steps.length}</div><div class="wphase">${run ? '🏃 ' : ''}${esc(s.n)}</div><div style="font-size:1.35rem;font-weight:700">${esc(hyxQ(s))}</div>
    <div class="wbig" id="hyxLap"></div><div class="muted">Total <b id="hyxTot" style="font-variant-numeric:tabular-nums"></b></div>
    <button class="btn primary block" style="margin-top:20px;padding:22px;font-size:1.2rem" data-a="hyxNext" ${pre || H.pausedAt ? 'disabled' : ''}>${nx ? 'Étape terminée' : 'Arrivée !'}</button>
    <div class="small muted" style="margin-top:12px">${nx ? `Ensuite : <b>${esc(nx.n)}</b>, ${esc(hyxQ(nx))}` : 'Dernière étape'}</div>
    <div class="row" style="justify-content:center;margin-top:16px"><button class="btn sm" data-a="hyxPause">${H.pausedAt ? '▶ Reprendre' : '⏸ Pause'}</button>${H.i ? '<button class="btn sm" data-a="hyxBack">↶ Annuler la dernière</button>' : ''}</div>
    ${H.laps.length ? `<div class="list" style="margin-top:16px;text-align:left">${H.laps.map((t, i) => [t, H.steps[i]]).reverse().map(([t, x]) => `<div class="it"><span class="small">${esc(x.n)} <span class="dim">${x.q} ${x.u}</span></span><b>${tms(t)}</b></div>`).join('')}</div>` : ''}</div>`;
  H._pre = pre; hyxTick();
}
function hyxTick() {
  const H = DB.hyx, a = $('#hyxLap'); if (!H || !a) { clearInterval(HYX_IV); return; }
  const el = hyxEl(), sum = H.laps.reduce((x, y) => x + y, 0);
  if (el < 0) { const n = Math.ceil(-el); if (n !== H._n && n <= 3) tone(660, 0.12); H._n = n; a.textContent = n; $('#hyxTot').textContent = '0:00'; return; }
  if (H._pre) { tone(990, 0.5); hyxDraw(); return; }
  a.textContent = tms(Math.floor(el - sum)); $('#hyxTot').textContent = tms(Math.floor(el));
}
function hyxEnd() {
  const H = DB.hyx; if (!H.pausedAt) { H.pausedAt = Date.now(); save(); }
  clearInterval(HYX_IV); $('#wod').classList.remove('open'); UI.hyxRPE = null;
  const x = hyxEntry(null);
  openModal(`<h2>${H.laps.length === H.steps.length ? 'Terminé, bravo ! 🏁' : 'Simulation arrêtée'}</h2>${hyxDetail(x, P())}
    <div class="field"><span>RPE de la séance (0-10)</span><div class="scale s11">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<button data-a="hyxRPE" data-v="${i}">${i}</button>`).join('')}</div><span class="tiny dim" id="hyxRPEl"></span></div>
    <button class="btn primary block" data-a="hyxSave">Enregistrer</button><button class="btn ghost block" data-a="hyxDrop">Ne pas enregistrer</button>`);
}
function hyxEntry(rpe) {
  const H = DB.hyx, st = H.steps.slice(0, H.laps.length).map((s, i) => ({ k: s.k, n: s.n, q: s.q, u: s.u, kg: s.kg || null, w: s.w || '', t: Math.round(H.laps[i]) })), tot = st.reduce((a, s) => a + s.t, 0), km = st.filter(s => s.k === 'run').reduce((a, s) => a + s.q, 0) / 1000;
  return { id: uid(), type: 'hyrox', d: todayISO(), min: Math.max(1, Math.round(tot / 60)), dist: km || null, dplus: null, rpe, note: `${H.cfg.n} : ${tms(tot)}`, end: Date.now(), hyx: { n: H.cfg.n, cat: H.cfg.cat, duo: H.cfg.duo, wk: H.cfg.wk || null, steps: st } };
}
Object.assign(A, {
  hyxWizSet: el => { const k = el.dataset.k; UI.wiz.hyx[k] = k === 'duo' ? !!el.dataset.v : el.dataset.v; render(); },
  hyxSet: el => {
    const c = UI.hyx, k = el.dataset.k, v = el.dataset.v, p = P(), y = scrollY;
    if (k === 'pre') { if (v === 'week') UI.hyx = { ...hyxWeek(p.program, p.program.progress.week, p), pre: 'week' }; else { const x = HYX_PRE[v]; Object.assign(c, { n: x[0], run: x[1], pct: x[2], st: x[3].slice(), pre: v, wk: null }); } }
    else if (k === 'duo') c.duo = !!v; else if (k === 'cat') c.cat = v;
    else { if (k === 'st') { const s = c.st = c.st.slice(), i = s.indexOf(+v); if (i >= 0) s.splice(i, 1); else s.push(+v); s.sort((a, b) => a - b); } else c[k] = +v; c.n = 'Séance perso'; c.pre = null; c.wk = null; }
    render(); scrollTo(0, y);
  },
  hyxGo: el => { const p = P(); hyxStart(el.dataset.v === 'week' ? hyxWeek(p.program, p.program.progress.week, p) : UI.hyx); },
  hyxResume: () => hyxOpen(),
  hyxMin: () => { hyxHide(); render(); },
  hyxNext: () => { const H = DB.hyx, el = hyxEl(); if (el < 0 || H.pausedAt) return; const t = el - H.laps.reduce((a, b) => a + b, 0); if (t < 2) return; H.laps.push(t); tone(990, 0.3); if (DB.settings.vibrate && navigator.vibrate) navigator.vibrate(200); if (H.laps.length === H.steps.length) { hyxEnd(); return; } H.i++; save(); hyxDraw(); $('#wod').scrollTop = 0; },
  hyxBack: () => { const H = DB.hyx; if (!H.laps.length) return; H.laps.pop(); H.i--; save(); hyxDraw(); },
  hyxPause: () => { const H = DB.hyx; if (H.pausedAt) { H.paused += Date.now() - H.pausedAt; H.pausedAt = null; } else H.pausedAt = Date.now(); save(); hyxDraw(); },
  hyxQuit: () => { const H = DB.hyx; if (H.laps.length) { hyxEnd(); return; } DB.hyx = null; save(); hyxHide(); render(); },
  hyxRPE: el => { UI.hyxRPE = +el.dataset.v; document.querySelectorAll('[data-a="hyxRPE"]').forEach(b => b.classList.toggle('on', b === el)); $('#hyxRPEl').textContent = FOSTER[UI.hyxRPE]; },
  hyxSave: () => { if (UI.hyxRPE == null) { toast('Choisis ton RPE'); return; } const p = DB.profiles[DB.hyx.pid] || P(); p.cardio = p.cardio || []; p.cardio.push(hyxEntry(UI.hyxRPE)); DB.hyx = null; save(); hyxHide(); closeModal(); render(); toast('Simulation enregistrée'); },
  hyxDrop: () => { DB.hyx = null; save(); hyxHide(); closeModal(); render(); },
  hyxView: el => { const p = P(), x = p.cardio.find(y => y.id === el.dataset.v); openModal(`<h2>${esc(x.hyx.n)}</h2><p class="tiny dim">${fdateL(x.d)} · ${HYX_CAT[x.hyx.cat].l}${x.hyx.duo ? ' · duo' : ''} · RPE ${x.rpe}</p>${hyxDetail(x, p)}<div class="row" style="margin-top:12px"><button class="btn danger" data-a="delCardio" data-v="${x.id}">Supprimer</button><button class="btn primary" style="flex:1" data-a="closeModal">OK</button></div>`); },
});
A.editCardio = (base => el => { const c = P().cardio.find(x => x.id === el.dataset.v); if (c && c.hyx) A.hyxView(el); else base(el); })(A.editCardio);
document.addEventListener('change', e => { if (e.target.dataset.hyxrace && UI.wiz) { const h = UI.wiz.hyx, v = e.target.value; h.race = v && v >= todayISO() ? v : ''; if (h.race) UI.wiz.weeks = clamp(hyxWeeksTo(h.race), 4, 16); const y = scrollY; setTimeout(() => { render(); scrollTo(0, y); }, 0); } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && DB && DB.hyx && $('#wod').classList.contains('open')) wakeOn(); });

/* ================= Choix du ballon ================= */
function ballBar(e, ei) {
  const ex = EX[e.ex]; if (!ex || ex.load !== 'medball') return '';
  const next = e.sets.find(x => !x.done) || e.sets[e.sets.length - 1];
  return `<div class="row" style="gap:6px;margin:8px 12px"><span class="tiny dim">Ballon</span>${ballsFor(ex, P()).map(k => `<button class="btn sm ${next && next.kg === k ? 'primary' : ''}" data-a="ballSet" data-v="${ei}" data-kg="${k}">${fmtN(k)}</button>`).join('')}</div>`;
}
A.ballSet = el => { DB.draft.exercises[+el.dataset.v].sets.forEach(x => { if (!x.done) x.kg = +el.dataset.kg; }); save(); renderSession(); };
document.addEventListener('change', e => {
  const k = e.target.dataset.balls; if (!k) return;
  const l = [...new Set((e.target.value.match(/\d+(\.\d+)?/g) || []).map(Number).filter(x => x > 0 && x <= 100))].sort((a, b) => a - b);
  const o = e.target.dataset.w === 'g' ? UI.gymEdit : P(); if (!l.length) { toast('Écris au moins un poids, par exemple 3 ; 4 ; 6'); e.target.value = ballList(o, k).join(' ; '); return; }
  o.plates[k] = l; e.target.value = l.join(' ; '); if (o !== UI.gymEdit) save(); toast('Ballons enregistrés');
});
