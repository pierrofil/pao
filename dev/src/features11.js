/* PAO v2.4 — mode vacances / semaine allégée */
'use strict';

/* Une période : { id, from, to, eq: null (tout mon matériel) ou liste, weekdays, cardio, mobility, dur, mode: 'pause' | 'cont' } */
let VAC_OFF = false;
const noVac = f => (...a) => { const o = VAC_OFF; VAC_OFF = true; try { return f(...a); } finally { VAC_OFF = o; } };
const vacOn = (p, d) => (p.vacs || []).find(v => v.from <= d && d <= v.to) || null;
const vacNow = p => vacOn(p, todayISO());
/* matériel disponible pendant la période ; null = matériel habituel (engine.js s’en sert dans equipSet) */
function vacEq(profile) { if (VAC_OFF || profile._full || !profile.vacs) return null; const v = vacNow(profile); return v ? v.eq : null; }
generateProgram = noVac(generateProgram); // un programme créé pendant les vacances garde le matériel habituel
printProgram = noVac(printProgram); viewSuivi = noVac(viewSuivi); // l’historique ne dépend pas du lieu
viewProg = (base => { const off = noVac(base); return () => { const v = vacNow(P()); return (v ? off : base)(); }; })(viewProg);

/* ================= Objectifs de la semaine, jour par jour ================= */
const wkRow = (w, k) => (w ? k === 'weekdays' ? w.weekdays : k === 'mobility' ? w.mobility : (w.cardio || {})[k] : null) || [];
const regPlan = p => p.program || p.week || null;
/* plan d’une semaine : jours de vacances d’un côté, jours habituels de l’autre */
function planFor(p, ws) {
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => vacOn(p, addDaysISO(ws, i))), reg = regPlan(p);
  if (!days.some(Boolean)) return reg;
  const g = k => days.map((v, i) => wkRow(v || reg, k).includes(i) ? i : -1).filter(i => i >= 0);
  return { weekdays: g('weekdays'), cardio: { course: g('course'), natation: g('natation'), velo: g('velo'), hyrox: g('hyrox') }, mobility: g('mobility'), vac: true };
}
weekPeek = p => planFor(p, weekStartISO(todayISO()));
weeklyGoal = (base => (p, start) => {
  const w = start ? planFor(p, start) : null; if (w && w.vac) return w.weekdays.length;
  const r = regPlan(p), cur = r && r.weekdays && r.weekdays.length ? r.weekdays.length : 2, past = (p.goalLog || []).find(g => start && start < g.until);
  return past ? past.goal : cur;
})(weeklyGoal);
/* une semaine sans muscu prévue ne casse pas la série et ne l’augmente pas */
streakInfo = p => {
  const ws = weekStartISO(todayISO()), goal = weeklyGoal(p, ws), cnt = a => (p.sessions || []).filter(s => s.d >= a && s.d <= addDaysISO(a, 6)).length, cur = cnt(ws);
  let n = goal && cur >= goal ? 1 : 0, w = addDaysISO(ws, -7);
  for (let g = 0; g < 520; g++, w = addDaysISO(w, -7)) { const o = weeklyGoal(p, w), c = cnt(w); if (o === 0 && c === 0) continue; if (c < Math.max(1, o)) break; n++; }
  return { n, cur, goal };
};

/* ================= Accueil ================= */
const VAC_SEL = ['quad', 'fess', 'isch', 'pec', 'dos', 'epa', 'tronc'];
const eqName = k => ({ halteres: 'haltères', kb: 'kettlebell', elastiques: 'élastiques', trx: 'TRX', swiss: 'Swiss ball', rower: 'rameur', traction: 'barre de traction', banc: 'banc', box: 'box / step' }[k] || k);
const vacEqTxt = v => v.eq == null ? 'tout mon matériel' : v.eq.length ? 'poids du corps + ' + v.eq.map(eqName).join(', ') : 'poids du corps';
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
function vacBanner(p) {
  const td = todayISO(), v = vacNow(p), pr = p.program;
  if (v) {
    const done = p.sessions.filter(s => s.d >= v.from && s.d <= v.to).length, plan = planFor(p, weekStartISO(td)), dow = (new Date().getDay() + 6) % 7, today = wkRow(plan, 'weekdays').includes(dow);
    return `<div class="card hl"><div class="row between"><div><h2>🏖 Mode vacances</h2><div class="tiny dim">jusqu’au ${fdate(v.to)} · ${esc(vacEqTxt(v))}</div></div><button class="btn sm" data-a="vacEdit" data-v="${v.id}">Modifier</button></div>
      ${v.mode === 'pause' ? `<p class="small muted">${pr ? `Ton programme est en pause à la semaine ${Math.min(pr.progress.week, pr.weeks)} : tu le reprendras là où tu l’as laissé.` : 'Séances courtes pour garder la forme.'} ${today ? '<b>Une séance est prévue aujourd’hui.</b>' : ''}${done ? ` Déjà ${done} séance${done > 1 ? 's' : ''} depuis le ${fdate(v.from)}.` : ''}</p>
      ${DB.draft ? '' : `<button class="btn primary block" data-a="vacGo">Ma séance de vacances · ${v.dur} min</button>${pr && pr.progress.week <= pr.weeks ? `<button class="btn ghost block" data-a="startSession" data-v="${pr.progress.idx}">Faire quand même « ${esc(pr.templates[pr.progress.idx].name)} »</button>` : ''}`}` : '<p class="small muted">Ton programme continue : les exercices impossibles sont remplacés selon ton matériel.</p>'}
      <button class="btn block" style="margin-top:8px" data-a="vacStop" data-v="${v.id}">Arrêter le mode vacances</button></div>`;
  }
  let h = '';
  const next = (p.vacs || []).filter(x => x.from > td).sort((a, b) => a.from.localeCompare(b.from))[0];
  if (next && dayDiff(td, next.from) <= 14) h += `<div class="alert info"><span class="ic">🏖</span><div>Vacances du ${fdate(next.from)} au ${fdate(next.to)} (${esc(vacEqTxt(next))}). <a href="#" data-a="vacEdit" data-v="${next.id}">Modifier</a></div></div>`;
  const last = (p.vacs || []).filter(x => x.to < td).sort((a, b) => b.to.localeCompare(a.to))[0];
  if (last && !last.seen && pr && pr.progress.week <= pr.weeks && !DB.draft && dayDiff(last.to, td) <= 10 && dayDiff(last.from, last.to) >= 4 && !p.sessions.some(s => s.d > last.to)) h += `<div class="alert info"><span class="ic">👋</span><div>Bon retour ! Pour reprendre en douceur, commence par une version allégée ; l’appli réajuste tes charges avec ton RPE.<div class="row" style="margin-top:8px"><button class="btn sm primary" data-a="startLight" data-v="${pr.progress.idx}">Reprise allégée</button><button class="btn sm" data-a="vacSeen" data-v="${last.id}">Pas besoin</button></div></div></div>`;
  return h;
}
nextSessionCard = (base => p => { const v = vacNow(p); return v && v.mode === 'pause' ? '' : base(p); })(nextSessionCard);

/* ================= Réglage ================= */
function vacOpen(v) {
  const p = P(), td = todayISO(), r = regPlan(p), c = k => wkRow(r, k).slice();
  UI.vac = v ? JSON.parse(JSON.stringify(v)) : { id: null, from: td, to: addDaysISO(td, 6), eq: [], weekdays: c('weekdays').slice(0, 2), cardio: { course: c('course'), natation: c('natation'), velo: c('velo'), hyrox: [] }, mobility: c('mobility'), dur: 20, mode: 'pause' };
  if (!UI.vac.weekdays.length && !v) UI.vac.weekdays = [1, 4];
  vacModal();
}
function vacModal() {
  const x = UI.vac, own = P().equip, sh = document.querySelector('#modal .sheet'), y = UI.vacShown && sh ? sh.scrollTop : 0;
  const rows = [['weekdays', 'Muscu / renforcement'], ['course', 'Course'], ['natation', 'Natation'], ['velo', 'Vélo'], ['mobility', 'Mobilité']];
  const seg = (k, l) => `<div class="seg">${l.map(([v, t]) => `<button class="${String(x[k]) === String(v) ? 'on' : ''}" data-a="vacSet" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
  openModal(`<h2>${x.id ? 'Modifier la période' : 'Mode vacances ou semaine allégée'}</h2><p class="small muted">Pour les périodes avec moins de matériel ou moins de temps.</p>
    <div class="grid2"><label class="field"><span>Du</span><input type="date" data-vac="from" value="${x.from}"></label><label class="field"><span>Au (inclus)</span><input type="date" data-vac="to" value="${x.to}"></label></div>
    <div class="field"><span>Matériel sur place</span><div class="row" style="gap:6px"><button class="btn sm ${x.eq && !x.eq.length ? 'primary' : ''}" data-a="vacEqSet" data-v="">Poids du corps seul</button>${['elastiques', 'halteres', 'kb', 'trx', 'traction', 'banc', 'box', 'swiss', 'rower'].map(k => `<button class="btn sm ${x.eq && x.eq.includes(k) ? 'primary' : ''}" data-a="vacEqSet" data-v="${k}">${eqName(k)}</button>`).join('')}<button class="btn sm ${x.eq == null ? 'primary' : ''}" data-a="vacEqSet" data-v="*">Tout mon matériel</button></div></div>
    <div class="field"><span>Durée d’une séance de muscu</span>${seg('dur', [10, 15, 20, 30, 45].map(d => [d, d + ' min']))}</div>
    ${rows.map(([k, l]) => { const a = wkRow(x, k); return `<div class="field"><span><b>${l}</b> : ${a.length ? a.length + ' par semaine' : 'aucune'}</span><div class="days7">${DAYS.map((d, i) => `<button class="wkd ${a.includes(i) ? 'on' : ''}" data-a="vacDay" data-k="${k}" data-v="${i}">${d}</button>`).join('')}</div></div>`; }).join('')}
    ${P().program ? `<div class="field"><span>Mon programme</span><div class="opts">${[['pause', 'En pause (recommandé)', 'Séances courtes pour tout le corps, puis reprise là où j’en étais'], ['cont', 'Il continue', 'Mes séances prévues, avec les exercices impossibles remplacés']].map(([v, l, d]) => `<button class="opt ${x.mode === v ? 'on' : ''}" data-a="vacSet" data-k="mode" data-v="${v}"><b>${l}</b><small>${d}</small></button>`).join('')}</div></div>` : ''}
    <p class="tiny dim">Rassure-toi : chez les adultes jeunes, une séance de force par semaine suffit à garder sa force et son muscle plusieurs semaines si l’effort reste intense ; après 60 ans, vise plutôt 2 séances (Spiering 2021).</p>
    <button class="btn primary block" data-a="vacSave">Enregistrer</button>${x.id ? '<button class="btn danger block" style="margin-top:8px" data-a="vacDel">Supprimer cette période</button>' : ''}<button class="btn ghost block" data-a="closeModal">Annuler</button>
    ${!x.id && (P().vacs || []).some(v => v.to >= todayISO()) ? `<h3 style="margin-top:12px">Périodes prévues</h3><div class="list">${P().vacs.filter(v => v.to >= todayISO()).map(v => `<div class="it"><span class="small">${fdate(v.from)} – ${fdate(v.to)}</span><button class="btn sm" data-a="vacEdit" data-v="${v.id}">Modifier</button></div>`).join('')}</div>` : ''}`);
  UI.vacShown = true; document.querySelector('#modal .sheet').scrollTop = y;
}
{ const c0 = closeModal; closeModal = function () { UI.vacShown = false; return c0.apply(this, arguments); }; }
Object.assign(A, {
  vacNew: () => vacOpen(null),
  vacEdit: el => vacOpen(P().vacs.find(v => v.id === el.dataset.v)),
  vacSet: el => { const k = el.dataset.k; UI.vac[k] = k === 'dur' ? +el.dataset.v : el.dataset.v; vacModal(); },
  vacEqSet: el => { const x = UI.vac, v = el.dataset.v; if (v === '*') x.eq = null; else if (!v) x.eq = []; else { x.eq = x.eq || []; const i = x.eq.indexOf(v); if (i >= 0) x.eq.splice(i, 1); else x.eq.push(v); } vacModal(); },
  vacDay: el => { const x = UI.vac, k = el.dataset.k, i = +el.dataset.v, a = k === 'weekdays' || k === 'mobility' ? x[k] : x.cardio[k], n = a.indexOf(i); if (n >= 0) a.splice(n, 1); else a.push(i); a.sort((q, w) => q - w); vacModal(); },
  vacSave: () => {
    const x = UI.vac, p = P(); p.vacs = p.vacs || [];
    if (!x.from || !x.to || x.to < x.from) { toast('La date de fin est avant le début'); return; }
    if (p.vacs.some(v => v.id !== x.id && v.from <= x.to && x.from <= v.to)) { toast('Ces dates chevauchent une autre période'); return; }
    p.vacs = p.vacs.filter(v => v.id !== x.id); if (!x.id) x.id = uid(); p.vacs.push(x); UI.vac = null; UI.mg = null; save(); closeModal(); UI.tab = 'home'; UI.tool = null; render(); scrollTo(0, 0); toast(x.from > todayISO() ? 'Période prévue' : 'Mode vacances activé');
  },
  vacDel: () => { const p = P(), id = UI.vac.id; confirmBox('Supprimer cette période ? Tes séances restent dans l’historique.', () => { p.vacs = p.vacs.filter(v => v.id !== id); UI.mg = null; save(); render(); }, 'Supprimer'); },
  vacStop: el => { const p = P(), v = p.vacs.find(x => x.id === el.dataset.v), y = addDaysISO(todayISO(), -1); if (v.from > y) p.vacs = p.vacs.filter(x => x !== v); else v.to = y; UI.mg = null; save(); render(); toast('Retour à l’entraînement normal'); },
  vacSeen: el => { P().vacs.find(x => x.id === el.dataset.v).seen = true; save(); render(); },
  vacGo: () => {
    const p = P(), v = vacNow(p); if (!v) return;
    const fat = recoveryState(p), fresh = VAC_SEL.filter(m => fat[m] < RED), fmtK = v.dur < 30 ? 'circuit' : 'classique';
    UI.mg = Object.assign(mgInit(), { pid: p.id, sel: (fresh.length >= 3 ? fresh : VAC_SEL).slice(), dur: v.dur, fmt: fmtK, ss: fmtK === 'classique', seed: p.sessions.filter(s => s.d >= v.from).length });
    A.tool({ dataset: { v: 'muscles' } });
  },
});
document.addEventListener('change', e => { const k = e.target.dataset.vac; if (k && UI.vac && e.target.value) { UI.vac[k] = e.target.value; if (k === 'from' && UI.vac.to < UI.vac.from) UI.vac.to = addDaysISO(UI.vac.from, 6); setTimeout(vacModal, 0); } });
