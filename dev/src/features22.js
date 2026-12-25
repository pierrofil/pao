/* PAO v3.7 et v3.8 — tractions et pompes : partir du vrai nombre, petites séries et négatives ; « Mes coachés » : dernière séance, prochaine séance et douleur d’un coup d’œil */
'use strict';

/* ================= Nombre maximal de reps connu ================= */
/* p.maxR = { tractions: { n, d }, pompes: … }, rempli par le test de niveau */
function maxRep(p, id) { const m = (p.maxR || {})[id]; if (!m || !(m.n > 0)) return null; const b = (p.best || {})[id]; return { n: Math.max(m.n, b && b.d >= m.d && b.reps || 0), d: m.d }; }
function setMaxRep(p, id, n) {
  (p.maxR = p.maxR || {})[id] = { n, d: todayISO() };
  /* poids connu et 12 reps au plus : même calcul que Outils → Tests de départ */
  const w = bwCoef(EX[id]) * bwKg(p), v = w && n <= 12 ? Math.round(e1rm(w, n, 10) * 10) / 10 : 0; if (v && v !== currentE1(p, id)) pushE1(p, id, v, 'test');
}
const gentle = (p, pr) => [(pr || p.program || {}).public, (p.info || {}).public].some(x => x === 'sante' || x === 'senior');
/* max du moment : dernier test, ou dernières séances sans aide (reps + réserve) ; +1 après 2 séances réussies de suite */
function curMax(p, id) {
  const m = maxRep(p, id); if (!m) return null; const L = [];
  for (let i = (p.sessions || []).length - 1; i >= 0 && L.length < 2; i--) {
    const s = p.sessions[i], e = s.express || s.d < m.d ? null : (s.exercises || []).find(x => x.ex === id && (x.bwMode || 'pdc') === 'pdc'), l = e ? e.sets.filter(x => x.type === 'work' && x.done && x.reps > 0) : [];
    if (l.length) L.push({ n: Math.max(...l.map(x => Math.floor(x.reps + (x.rpe ? 10 - x.rpe : 0)))), ok: l.every(x => x.trep && x.reps >= x.trep) });
  }
  return L.length ? L[0].n + (L.length === 2 && L[0].ok && L[1].ok ? 1 : 0) : m.n;
}

/* ---------- Tractions loin des reps prévues : petites séries, puis négatives ---------- */
/* Il reste moins de la moitié des reps prévues : 2 séries de plus, à la moitié du max. Sport santé et seniors : version assistée, moins intense. */
prescribe = (base => function (prog, wk, ti, slot, profile, light) {
  const p = base(prog, wk, ti, slot, profile, light); if (slot.ex !== 'tractions' || slot.fixed || !p.rpe || p.unit || gentle(profile, prog) || ((profile.bwMode || {}).tractions || 'pdc') !== 'pdc') return p;
  const n = curMax(profile, 'tractions'); if (!n || n - Math.ceil(10 - p.rpe) >= p.rMin / 2) return p;
  const pick = o => ({ rMin: o.rMin, rMax: o.rMax, rTarget: o.rTarget, rpe: o.rpe }), r = Math.ceil(n / 2), was = pick(p);
  Object.assign(p, { rMin: r, rMax: r, rTarget: r, rpe: clamp(10 - (n - r), 6, 9) }); if (p.rest === p.rest0) p.rest = p.rest0 = Math.max(90, p.rest);
  p.small = { n, was, now: pick(p) }; const more = !wk.deload && !light; if (more) p.sets = Math.min(6, p.sets + 2); p.neg = more; p.note = `Petites séries : ton max est de ${n}${more ? '. Puis des négatives' : ''}`;
  return p;
})(prescribe);
/* première fois au poids du corps : max moins la réserve du RPE visé ; sous la zone prévue, moitié du max au moins (choix de l’appli) */
const firstReps = (p, m, ps) => { const r = Math.max(1, m.n - Math.ceil(10 - ps.rpe)); return r < ps.rMin && !gentle(p) ? Math.max(r, Math.ceil(m.n / 2)) : Math.min(r, 30); };
bwFill = (base => function (e, p) {
  const ps = e.presc, ex = EX[e.ex], sm = ps.small, pdc = (e.bwMode || (isBW(ex) ? bwModeOf(p, ex) : '')) === 'pdc', todo = f => e.sets.forEach(x => { if (x.type === 'work' && !x.done) f(x); });
  if (sm) { Object.assign(ps, pdc ? sm.now : sm.was); todo(x => { if (!x.rpeSet) x.rpe = ps.rpe; }); }
  base(e, p);
  if (sm) { ps.note = pdc ? `Tu en fais ${sm.n} d’affilée : petites séries de ${ps.rTarget}, sans aller à l’échec.` : ''; if (pdc) { todo(x => { x.reps = x.trep = ps.rTarget; }); e.bwOver = false; } return; }
  const m = maxRep(p, e.ex); if (!m || e.fixed || !ps.rpe || ps.unit || !isBW(ex) || !pdc || lastBW(p, e.ex, 'pdc', DB.draft && DB.draft.id)) return;
  const n = firstReps(p, m, ps); todo(x => { x.reps = x.trep = n; }); e.bwOver = n > ps.rMax + 1;
  ps.note = `Tu en fais ${m.n} d’affilée : séries de ${n} pour garder de la marge.${n < ps.rMin / 2 && /^pompes/.test(e.ex) ? ' Pour en faire plus, touche « − Plus facile ».' : n < ps.rMin ? ' Ajoute une rep quand c’est facile.' : ''}`;
})(bwFill);
makeSessionEx = (base => function (pr, wk, ti, sl, p, light) {
  const e = base(pr, wk, ti, sl, p, light), ps = e.presc, m = maxRep(p, e.ex);
  if (!m || e.fixed || !ps.rpe || ps.unit || !isBW(EX[e.ex])) return e;
  if (ps.small) { bwFill(e, p); return e; }
  const last = lastBW(p, e.ex, 'pdc'), r = last ? (e.sets.find(x => x.type === 'work') || {}).reps || 1 : Math.max(1, m.n - Math.ceil(10 - ps.rpe));
  if (gentle(p, pr) && canAssist(EX[e.ex]) && !(p.bwMode || {})[e.ex] && r < ps.rMin / 2 && eqOK(EX.tractions_assist, equipSet(p))) { e.bwMode = 'assist'; ps.note = `Tu en fais ${m.n} d’affilée : commence avec un élastique ou une machine. Sans aide : touche « Poids du corps ».`; bwFill(e, p); }
  else if (!last && e.bwMode === 'pdc') bwFill(e, p); // remet la consigne du vrai nombre
  return e;
})(makeSessionEx);
/* le programme est construit sans compter ces séries en plus (sinon l’ajustement à la durée enlèverait les tractions), puis la durée affichée est recalculée avec */
const NEG = { sets: 2, rMin: 3, rMax: 3, rest: 120 };
generateProgram = (base => function (profile, o) {
  if (!profile.maxR) return base(profile, o); const m = profile.maxR; let pr; profile.maxR = null; try { pr = base(profile, o); } finally { profile.maxR = m; }
  const wks = repWeeks(pr);
  pr.templates.forEach((t, ti) => { const L = wks.map(w => weekSlots(pr, w, ti, profile).some(sl => prescribe(pr, w, ti, sl, profile).small) ? templateMinutes(pr, ti, profile, w) + NEG.sets * (0.5 + NEG.rest / 60) + 1.5 : 0); t.estMin = Math.max(t.estMin, Math.round(Math.max(...L))); });
  return pr;
})(generateProgram);
/* négatives ajoutées après les tractions, à la fin de leur supersérie s’il y en a une */
buildSession = (base => function (ti, light) {
  const s = base(ti, light), i = s.exercises.findIndex(e => e.presc.neg); if (i < 0 || s.exercises.some(e => e.ex === 'tractions_neg')) return s;
  const p = P(), pr = p.program, wk = pr.plan[Math.min(pr.progress.week, pr.weeks) - 1], e = makeSessionEx(pr, wk, ti, { ex: 'tractions_neg', role: 'acc', fixed: { ...NEG } }, p, false);
  e.presc.note = 'Monte avec une box ou un saut, descends en 5 s. Arrête la série si tu ne contrôles plus la descente.'; s.exercises.splice(groupOf(s.exercises, i)[1] + 1, 0, e); return s;
})(buildSession);

/* ================= Mes coachés ================= */
const relDay = d => { const n = dayDiff(todayISO(), d); return n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n === -1 ? 'hier' : new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }); };
/* prochaine séance de muscu : jour prévu et nom, ou seulement le nom si aucun jour n’est fixé */
function nextOf(p) {
  const pr = p.program; if (!pr || pr.progress.week > pr.weeks) return null;
  const n = upNames(p), d = Object.keys(n).filter(x => x >= todayISO()).sort()[0]; if (d) return { d, n: n[d] };
  const t = pr.templates[pr.progress.idx]; return t ? { d: null, n: t.name } : null;
}
function coachRow(r) {
  const x = r.x, w = (x.wellness || []).slice(-1)[0], ls = (x.sessions || []).slice(-1)[0], nx = nextOf(x), old = x.syncAt ? dayDiff(new Date(x.syncAt - new Date(x.syncAt).getTimezoneOffset() * 6e4).toISOString().slice(0, 10), todayISO()) : 0;
  const pain = w && w.pain > 0 && w.d >= addDaysISO(todayISO(), -7) ? `<div class="cl"><span>Douleur</span><b style="color:var(--${w.pain > 5 ? 'bad' : w.pain > 2 ? 'warn' : 'tx2'})">${fmt(num(w.pain))}/10${w.zone ? ' ' + esc(w.zone) : ''}<small> · ${relDay(w.d)}</small></b></div>` : '';
  const chips = [r.goal ? `<span class="chip ${r.week >= r.goal ? 'ok' : ''}">${r.week}/${r.goal} cette semaine</span>` : '', x.program ? `<span class="chip ${r.adh >= 80 ? 'ok' : r.adh >= 50 ? 'warn' : 'bad'}">assiduité ${r.adh} %</span>` : '', ...r.alerts.filter(a => a[2] !== 'pain' && !['aucune séance', 'programme terminé'].includes(a[1])).map(a => `<span class="chip ${a[0]}">${esc(a[1])}</span>`), old >= 7 ? `<span class="chip warn">dernier envoi il y a ${old} j</span>` : ''];
  return `<div class="corow"><div class="row between" style="flex-wrap:nowrap"><span style="min-width:0"><b>${esc(x.name)}</b>${x.program ? `<span class="tiny dim" style="display:block">${esc(GOALS[x.program.goal].label)} · sem. ${Math.min(x.program.progress.week, x.program.weeks)}/${x.program.weeks}</span>` : ''}</span>${x.id === DB.active ? '<span class="chip acc">actif</span>' : `<button class="btn sm" data-a="switchProfile" data-v="${x.id}" aria-label="Ouvrir ${esc(x.name)}">Ouvrir</button>`}</div>
    <div class="cl"><span>Dernière</span><b>${ls ? `${relDay(ls.d)}<small> · ${esc(ls.name || 'Séance')}${ls.srpe ? ` · RPE ${fmt(num(ls.srpe))}` : ''}</small>` : 'aucune'}</b></div>
    <div class="cl"><span>Prochaine</span><b>${nx ? `${nx.d ? relDay(nx.d) : 'jour libre'}<small> · ${esc(nx.n)}</small>` : x.program ? 'programme terminé' : 'pas de programme'}</b></div>${pain}
    <div class="row" style="gap:6px;margin-top:8px">${chips.join('')}</div></div>`;
}
const coachList = () => `<div class="colist">${coachRows().map(coachRow).join('')}</div>`;
/* bouton du haut : le tableau dès qu’il y a plusieurs profils, sans passer par l’onglet Profil */
A.pchip = (base => function (el) {
  if (Object.keys(DB.profiles).length < 2) return base.call(A, el);
  openModal(`<h2>Mes coachés</h2><p class="tiny dim">Ceux à regarder en premier sont en haut.</p>${coachList()}<button class="btn block" style="margin-top:12px" data-a="addProfile">+ Nouveau profil / coaché</button><button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Fermer</button>`);
})(A.pchip);
/* séances prévues déplacées par le coaché : sans elles, le jour affiché chez le coach serait faux */
syncPayload = (base => function (p, o) { const d = base(p, o); d.moves = (p.moves || []).filter(m => m.to >= addDaysISO(todayISO(), -7)); return d; })(syncPayload);
syncMerge = (base => function (p, d) { if (Array.isArray(d.moves)) p.moves = d.moves.filter(m => m && isDay(m.from) && isDay(m.to) && WK_ROWS.some(([k]) => k === m.k)).slice(-200).map(m => ({ k: m.k, from: m.from, to: m.to })); return base(p, d); })(syncMerge);
FIND.push({ i: '👥', t: 'Mes coachés', s: 'Dernière séance, prochaine, douleur', go: ['pchip', {}], w: 'coach profil changer suivi assiduite' });
