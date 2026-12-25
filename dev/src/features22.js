/* PAO v3.7 — tractions : partir du vrai nombre ; « Mes coachés » : dernière séance, prochaine séance et douleur d’un coup d’œil */
'use strict';

/* ================= Nombre maximal de reps connu ================= */
/* p.maxR = { tractions: { n, d } }, rempli par le test de niveau */
function maxRep(p, id) { const m = (p.maxR || {})[id]; if (!m || !(m.n > 0)) return null; const b = (p.best || {})[id]; return { n: Math.max(m.n, b && b.d >= m.d && b.reps || 0), d: m.d }; }
function setMaxRep(p, id, n) {
  (p.maxR = p.maxR || {})[id] = { n, d: todayISO() };
  /* poids connu et 12 reps au plus : même calcul que Outils → Tests de départ */
  const w = bwCoef(EX[id]) * bwKg(p), v = w && n <= 12 ? Math.round(e1rm(w, n, 10) * 10) / 10 : 0; if (v && v !== currentE1(p, id)) pushE1(p, id, v, 'test');
}
/* Choix de l’appli : première fois sans aide = max moins la réserve du RPE visé ; sous la zone prévue, moitié du max au moins (sauf sport santé et seniors) */
const firstReps = (p, m, ps) => { const r = Math.max(1, m.n - Math.ceil(10 - ps.rpe)); return r < ps.rMin && ![(p.program || {}).public, p.info.public].some(x => x === 'sante' || x === 'senior') ? Math.max(r, Math.ceil(m.n / 2)) : Math.min(r, 30); };
bwFill = (base => function (e, p) {
  base(e, p); const ps = e.presc, m = maxRep(p, e.ex); if (!m || e.fixed || !ps.rpe || ps.unit || !isBW(EX[e.ex]) || e.bwMode !== 'pdc' || lastBW(p, e.ex, 'pdc', DB.draft && DB.draft.id)) return;
  const n = firstReps(p, m, ps); e.sets.forEach(x => { if (x.type === 'work' && !x.done) x.reps = x.trep = n; }); e.bwOver = n > ps.rMax + 1;
  ps.note = `Tu en fais ${m.n} d’affilée : séries de ${n} pour garder de la marge.${n < ps.rMin ? ' Ajoute une rep quand c’est facile.' : ''}`;
})(bwFill);
/* il reste moins de la moitié des reps prévues : on propose l’aide, si le matériel est là et si la personne n’a pas déjà choisi son mode */
makeSessionEx = (base => function (pr, wk, ti, sl, p, light) {
  const e = base(pr, wk, ti, sl, p, light), ps = e.presc, m = maxRep(p, e.ex);
  if (!m || e.fixed || !ps.rpe || ps.unit || !isBW(EX[e.ex])) return e;
  const last = lastBW(p, e.ex, 'pdc'), r = last ? (e.sets.find(x => x.type === 'work') || {}).reps || 1 : Math.max(1, m.n - Math.ceil(10 - ps.rpe));
  if (canAssist(EX[e.ex]) && !(p.bwMode || {})[e.ex] && r < ps.rMin / 2 && eqOK(EX.tractions_assist, equipSet(p))) { e.bwMode = 'assist'; ps.note = `Tu en fais ${m.n} d’affilée : commence avec un élastique ou une machine. Sans aide : touche « Poids du corps ».`; bwFill(e, p); }
  else if (!last && e.bwMode === 'pdc') bwFill(e, p); // remet la consigne du vrai nombre
  return e;
})(makeSessionEx);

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
