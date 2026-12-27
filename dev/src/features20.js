/* PAO v3.5 — déplacer une séance sur le calendrier : garder le doigt sur un jour et glisser, ou toucher le jour puis « Déplacer » */
'use strict';

/* Séance faite : sa date change, l’heure est gardée, les 1RM sont recalculés dans le nouvel ordre.
   Séance prévue : p.moves = [{ k: ligne de la semaine, from, to }], un déplacement pour cette fois ; le planning habituel ne change que si on le demande. */
const kOfType = t => t === 'mobilite' ? 'mobility' : t, typeOfK = k => k === 'mobility' ? 'mobilite' : k;
const capF = t => t.charAt(0).toUpperCase() + t.slice(1);
const dowI = iso => (new Date(iso + 'T12:00').getDay() + 6) % 7;
let planBase = planFor; // features25.js y ajoute le mode vélo et course
const planned0 = (p, k, d) => wkRow(planBase(p, weekStartISO(d)), k).includes(dowI(d));
/* un déplacement ne compte que si le jour d’origine est toujours prévu ; pour les semaines passées, on le garde tel quel */
const mvValid = (p, m) => m.from < weekStartISO(todayISO()) || planned0(p, m.k, m.from);
function planList(p, ws) {
  const base = planBase(p, ws), M = (p.moves || []).filter(m => mvValid(p, m)), end = addDaysISO(ws, 6), L = [];
  WK_ROWS.forEach(([k]) => {
    wkRow(base, k).forEach(i => { const d = addDaysISO(ws, i); if (!M.some(m => m.k === k && m.from === d)) L.push({ k, d, from: d }); });
    M.forEach(m => { if (m.k === k && m.to >= ws && m.to <= end && !L.some(x => x.k === k && x.d === m.to)) L.push({ k, d: m.to, from: m.from }); });
  });
  return L;
}
planFor = function (p, ws) {
  const end = addDaysISO(ws, 6), inW = d => d >= ws && d <= end, base = planBase(p, ws);
  if (!(p.moves || []).some(m => inW(m.from) || inW(m.to))) return base;
  const L = planList(p, ws), g = k => L.filter(x => x.k === k).map(x => dowI(x.d)).sort((a, b) => a - b);
  return { weekdays: g('weekdays'), cardio: { course: g('course'), natation: g('natation'), velo: g('velo'), hyrox: g('hyrox') }, mobility: g('mobility'), vac: !!(base && base.vac) };
};
/* objectif de muscu : une séance déplacée d’une semaine à l’autre compte dans la semaine d’arrivée */
weeklyGoal = (base => (p, start) => {
  const g = base(p, start), ws = start || weekStartISO(todayISO()), end = addDaysISO(ws, 6), pl = planBase(p, ws); if (!(p.moves || []).length || pl && pl.vac) return g;
  const inW = d => d >= ws && d <= end; let n = 0; p.moves.forEach(m => { if (m.k === 'weekdays' && mvValid(p, m)) n += (inW(m.to) ? 1 : 0) - (inW(m.from) ? 1 : 0); }); return Math.max(0, g + n);
})(weeklyGoal);

/* ================= Contenu d’un jour ================= */
let planEnd = p => { const pr = p.program, ws = weekStartISO(todayISO()), n = pr ? Math.max(0, pr.weeks - pr.progress.week) : p.week ? 4 : 0; return addDaysISO(ws, 7 * n + 6); };
const doneOn = (p, d) => [...(p.sessions || []).filter(s => s.d === d).map(s => ({ t: 's', id: s.id, k: 'weekdays', n: s.name, sub: `${s.min || '?'} min`, col: s.express ? 'var(--c6)' : 'var(--c1)' })), ...(p.cardio || []).filter(c => c.d === d).map(c => ({ t: 'c', id: c.id, k: kOfType(c.type), n: (CARDIO[c.type] || CARDIO.autre).l, sub: `${c.min} min${c.dist ? ` · ${fmt(c.dist)} km` : ''}`, col: (CARDIO[c.type] || CARDIO.autre).col }))];
/* prévu et pas fait. Une séance faite un autre jour de la semaine remplace d’abord la prévue manquée la plus proche. */
function planLeft(p, ws) {
  const td = todayISO(), L = planList(p, ws), out = [];
  WK_ROWS.forEach(([k]) => {
    const done = []; for (let i = 0; i < 7; i++) { const d = addDaysISO(ws, i); doneOn(p, d).forEach(x => { if (x.k === k) done.push(d); }); }
    let mine = L.filter(x => x.k === k).filter(x => { const i = done.indexOf(x.d); if (i < 0) return true; done.splice(i, 1); return false; });
    done.forEach(d => { const miss = mine.filter(x => x.d < td).sort((a, b) => Math.abs(dayDiff(a.d, d)) - Math.abs(dayDiff(b.d, d)))[0]; if (miss) mine = mine.filter(x => x !== miss); });
    out.push(...mine);
  });
  return out;
}
/* nom des séances de muscu à venir, dans l’ordre du programme */
function upNames(p) {
  const pr = p.program, r = {}; if (!pr || pr.progress.week > pr.weeks) return r;
  const seq = []; for (let w = pr.progress.week; w <= pr.weeks; w++) pr.templates.forEach((t, i) => { if (w > pr.progress.week || (i >= pr.progress.idx && !aheadOf(pr).includes(i))) seq.push(t.name); });
  const td = todayISO(), end = planEnd(p); let n = 0; for (let ws = weekStartISO(td), g = 0; ws <= end && n < seq.length && g++ < 60; ws = addDaysISO(ws, 7)) planLeft(p, ws).filter(x => x.k === 'weekdays' && x.d >= td).sort((a, b) => a.d.localeCompare(b.d)).forEach(x => { if (n < seq.length) r[x.d] = seq[n++]; });
  return r;
}
/* prévu : de cette semaine à la fin du programme ; rien n’est « manqué » avant la création du programme */
let planOn = (p, d, names) => d < weekStartISO(todayISO()) || (d < todayISO() && p.program && d < (p.program.createdAt || '')) ? [] : planLeft(p, weekStartISO(d)).filter(x => x.d === d && d <= planEnd(p, x.k)).map(x => ({ t: 'p', k: x.k, d: x.d, from: x.from, n: x.k === 'weekdays' ? (names || {})[d] || 'Muscu' : CARDIO[typeOfK(x.k)].l, sub: d < todayISO() ? 'prévue, pas faite' : x.from !== x.d ? `prévue, déplacée du ${fdate(x.from)}` : 'prévue', col: x.k === 'weekdays' ? 'var(--c1)' : CARDIO[typeOfK(x.k)].col }));
const itemsOn = (p, d, names) => [...doneOn(p, d), ...planOn(p, d, names)];
/* '' si le déplacement est possible, sinon la raison */
function mvWhy(p, x, to) {
  const td = todayISO(); if (x.t !== 'p') return to > td ? 'Une séance déjà faite ne peut pas aller dans le futur' : '';
  if (to < td) return 'Une séance prévue se place aujourd’hui ou plus tard';
  if (planList(p, weekStartISO(to)).some(y => y.k === x.k && y.d === to)) return `${x.k === 'weekdays' ? 'Une muscu est' : 'La même activité est'} déjà prévue ce jour-là`; return '';
}

/* ================= Déplacer ================= */
const shiftMs = (ms, a, b) => { if (!ms) return ms; const d = new Date(ms); d.setDate(d.getDate() + dayDiff(a, b)); return Math.min(d.getTime(), Date.now()); };
function mvDo(L, to) {
  const p = P(), pid = p.id, snap = { moves: JSON.stringify(p.moves || []), it: [] }, exs = []; let last = null;
  L.forEach(x => {
    if (x.t === 'p') { const M = p.moves = (p.moves || []).filter(m => !(m.k === x.k && m.from === x.from)); if (to !== x.from) M.push({ k: x.k, from: x.from, to }); last = x; return; }
    const o = (x.t === 's' ? p.sessions : p.cardio).find(y => y.id === x.id); if (!o) return;
    snap.it.push({ t: x.t, id: o.id, d: o.d, start: o.start, end: o.end }); const from = o.d; o.d = to; if (o.start) o.start = shiftMs(o.start, from, to); if (o.end) o.end = shiftMs(o.end, from, to); o.mvAt = Date.now();
    if (x.t === 's') exs.push(...o.exercises.map(e => e.ex));
  });
  p.moves = (p.moves || []).slice(-200); if (exs.length) { sortSessions(p); replayE1(p, [...new Set(exs)]); }
  save(); closeModal(); render();
  const undo = () => {
    const q = DB.profiles[pid]; if (!q) return; q.moves = JSON.parse(snap.moves); const ex = [];
    snap.it.forEach(s => { const o = (s.t === 's' ? q.sessions : q.cardio).find(y => y.id === s.id); if (!o) return; o.d = s.d; o.start = s.start; o.end = s.end; o.mvAt = Date.now(); if (s.t === 's') ex.push(...o.exercises.map(e => e.ex)); });
    if (ex.length) { sortSessions(q); replayE1(q, [...new Set(ex)]); } save(); render(); toast('Déplacement annulé');
  };
  /* prévue, un seul élément, hors vacances : proposer d’en faire la règle */
  const i = last && dowI(last.from), j = dowI(to), row = last ? wkRow(regPlan(p), last.k) : [], ever = L.length === 1 && last && i !== j && !vacOn(p, last.from) && !enMan(p, last.k) && row.includes(i) && !row.includes(j) ? () => mvEver(pid, last, to) : null;
  undoBar(`${L.length > 1 ? `${L.length} éléments` : L[0].n} → ${new Date(to + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })}`, undo, ever);
}
/* changer le jour habituel, toutes les semaines */
function mvEver(pid, x, to) {
  const p = DB.profiles[pid]; if (!p) return; const swap = a => { const n = a.indexOf(dowI(x.from)); if (n >= 0 && !a.includes(dowI(to))) { a[n] = dowI(to); a.sort((q, r) => q - r); } };
  swap(wkArr(weekOf(p), x.k)); if (p.lastWiz) swap(wkArr(p.lastWiz, x.k)); p.moves = (p.moves || []).filter(m => !(m.k === x.k && m.from === x.from)); save(); render(); toast(`${capF(new Date(to + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long' }))} devient ton jour habituel`);
}
function undoBar(msg, undo, ever) {
  let b = $('#undo'); if (!b) { b = document.createElement('div'); b.id = 'undo'; b.setAttribute('role', 'status'); document.body.append(b); }
  b.innerHTML = `<span>${esc(msg)}</span><span class="ub">${ever ? '<button data-a="mvEver">Chaque semaine</button>' : ''}<button data-a="mvUndo">Annuler</button></span>`; b.classList.add('on'); UI.undo = undo; UI.ever = ever; clearTimeout(undoBar._t); undoBar._t = setTimeout(undoHide, 9000);
}
const undoHide = () => { const b = $('#undo'); if (b) b.classList.remove('on'); clearTimeout(undoBar._t); UI.undo = UI.ever = null; };

/* ================= Fenêtres ================= */
let mvLine = (x, btn) => `<div class="it"><span class="row" style="gap:10px;flex-wrap:nowrap"><i class="mvdot ${x.t === 'p' ? 'pl' : ''}" style="--c:${x.col}"></i><span><b>${esc(x.n)}</b><span class="tiny dim" style="display:block">${x.t === 'p' ? '' : 'faite · '}${esc(x.sub)}</span></span></span>${btn}</div>`;
function dayModal(d) {
  const p = P(), L = itemsOn(p, d, upNames(p)); UI.mvL = L; UI.mvD = d;
  openModal(`<h2>${esc(capF(fdateL(d)))}</h2>${L.length ? `<div class="list">${L.map((x, i) => mvLine(x, `<span class="row" style="gap:6px;flex-wrap:nowrap">${x.t === 's' ? `<button class="btn sm ghost" data-a="viewSession" data-v="${x.id}">Voir</button>` : x.t === 'c' ? `<button class="btn sm ghost" data-a="editCardio" data-v="${x.id}">Voir</button>` : ''}<button class="btn sm primary" data-a="mvPick" data-v="${i}">Déplacer</button></span>`)).join('')}</div>${L.length > 1 && new Set(L.map(x => x.t === 'p')).size === 1 ? '<button class="btn block" style="margin-top:8px" data-a="mvPick" data-v="all">Tout déplacer</button>' : ''}` : `<p class="small muted">${d > todayISO() ? 'Rien de prévu.' : 'Repos.'}</p>`}
    ${d <= todayISO() ? `<button class="btn block" style="margin-top:8px" data-a="mvAdd" data-v="${d}">+ Ajouter une séance faite ce jour-là</button>` : ''}<button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Fermer</button>`);
}
function pickModal() {
  const p = P(), S = UI.mvS, from = UI.mvD, td = todayISO(), ok = d => d !== from && S.every(x => !mvWhy(p, x, d)), [y, m] = UI.mvM.split('-').map(Number), n = new Date(y, m, 0).getDate(), off = dowI(`${UI.mvM}-01`);
  const names = S[0].t === 'p' ? [[td, 'Aujourd’hui'], [addDaysISO(td, 1), 'Demain'], [addDaysISO(td, 2), 'Après-demain']] : [[td, 'Aujourd’hui'], [addDaysISO(td, -1), 'Hier'], [addDaysISO(td, -2), 'Avant-hier']], quick = names.filter(([d]) => ok(d));
  let c = '<div></div>'.repeat(off); for (let i = 1; i <= n; i++) { const d = `${UI.mvM}-${String(i).padStart(2, '0')}`; c += `<button class="cday ${d === td ? 'today' : ''} ${d === from ? 'mvfrom' : ''}" data-a="mvTo" data-v="${d}" ${ok(d) ? '' : 'disabled'} aria-label="${esc(fdateL(d))}"><span>${i}</span><div>${calDots(p, d)}</div></button>`; }
  openModal(`<h2>Déplacer : ${S.length > 1 ? `${S.length} éléments` : esc(S[0].n)}</h2><p class="small muted">Du ${esc(fdateL(from))} au…</p>${quick.length ? `<div class="row" style="margin-bottom:10px">${quick.map(([d, l]) => `<button class="btn" style="flex:1" data-a="mvTo" data-v="${d}">${l}</button>`).join('')}</div>` : ''}
    <div class="row between"><button class="btn sm ghost" data-a="mvNav" data-v="-1" aria-label="Mois précédent">‹</button><b style="text-transform:capitalize">${new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</b><button class="btn sm ghost" data-a="mvNav" data-v="1" aria-label="Mois suivant">›</button></div>
    <div class="calg">${DAYS.map(d => `<div class="tiny dim" style="text-align:center">${d}</div>`).join('')}${c}</div><button class="btn ghost block" style="margin-top:10px" data-a="closeModal">Annuler</button>`);
}
const calDots = (p, d) => itemsOn(p, d).map(x => `<i class="${x.t === 'p' ? 'pl' : ''}" style="--c:${x.col};background:${x.t === 'p' ? 'none' : x.col}"></i>`).join('');

/* ================= Calendriers ================= */
const MV_HINT = 'Touche un jour pour voir ou déplacer. Ou garde le doigt dessus et glisse.';
weekCard = (base => function (p) {
  const t = document.createElement('div'); t.innerHTML = base(p); const ws = weekStartISO(todayISO()), names = upNames(p);
  t.querySelectorAll('.days7 .day').forEach((n, i) => {
    const d = addDaysISO(ws, i), L = itemsOn(p, d, names), b = document.createElement('button'); b.className = n.className + (L.length ? ' mvd' : ''); b.dataset.a = 'dayOpen'; b.dataset.v = b.dataset.day = d; b.setAttribute('aria-label', `${fdateL(d)} : ${L.map(x => x.n + (x.t === 'p' ? ' prévue' : ' faite')).join(', ') || 'rien'}`); b.innerHTML = n.innerHTML;
    const seen = new Set(), tag = x => { const ty = x.k === 'weekdays' ? null : typeOfK(x.k), key = x.k + (x.t === 'p'); if (seen.has(key)) return ''; seen.add(key); return `<span class="tag ${ty ? (CARDIO[ty] || CARDIO.autre).c || '' : 'm'} ${x.t === 'p' ? (d < todayISO() ? 'miss' : '') : 'done'}" title="${esc(x.n)}">${ty ? (CARDIO[ty] || CARDIO.autre).l.slice(0, 2).toUpperCase() : 'MU'}</span>`; };
    b.querySelector('.dots').innerHTML = L.filter(x => x.k !== 'autre').map(tag).join(''); n.replaceWith(b);
  });
  const h = [...t.querySelectorAll('.tiny.dim')].find(x => /contour = fait/.test(x.textContent)); if (h) h.innerHTML = `Contour = fait. ${MV_HINT}`; return t.innerHTML;
})(weekCard);
suiviCal = (base => function () {
  const t = document.createElement('div'); t.innerHTML = base(); const p = P(), td = todayISO();
  t.querySelectorAll('.cday').forEach(n => { const d = n.dataset.v, L = itemsOn(p, d); n.dataset.day = d; n.dataset.a = 'dayOpen'; n.querySelector('div').innerHTML = calDots(p, d); n.classList.toggle('has', !!L.length); n.classList.toggle('mvd', !!L.length); n.setAttribute('aria-label', `${fdateL(d)} : ${L.map(x => x.n + (x.t === 'p' ? ' prévue' : ' faite')).join(', ') || 'rien'}`); });
  const g = t.querySelector('.legend'); if (g) { g.insertAdjacentHTML('beforeend', '<span><i class="pl" style="--c:var(--tx2);background:none"></i>Prévu</span>'); g.insertAdjacentHTML('afterend', `<div class="tiny dim" style="margin-top:6px">${MV_HINT}</div>`); } return t.innerHTML;
})(suiviCal);
A.viewSession = (base => function (el) { base(el); const s = P().sessions.find(x => x.id === el.dataset.v), h = $('#modal .sheet h2'); if (s && h) { const n = h.nextElementSibling; (n && n.tagName === 'P' ? n : h).insertAdjacentHTML('afterend', `<button class="btn sm" style="margin-bottom:8px" data-a="mvSess" data-v="${s.id}">📅 Changer le jour</button>`); } })(A.viewSession);
A.editCardio = (base => function (el) { base(el); const c = P().cardio.find(x => x.id === el.dataset.v), h = $('#modal .sheet h2'); if (c && h) h.insertAdjacentHTML('afterend', `<button class="btn sm" style="margin-bottom:8px" data-a="mvSess" data-v="${c.id}">📅 Changer le jour</button>`); })(A.editCardio);

/* ================= Glisser ================= */
const MV = { on: false, t: 0, src: null };
const mvEnd = () => { clearTimeout(MV.t); document.querySelectorAll('.mvover,.mvno,.mvsrc').forEach(n => n.classList.remove('mvover', 'mvno', 'mvsrc')); if (MV.g) MV.g.remove(); Object.assign(MV, { on: false, src: null, g: null, over: null }); };
function mvStart(x, y) {
  const p = P(), d = MV.src.dataset.day; MV.L = itemsOn(p, d, upNames(p)); if (!MV.L.length) { mvEnd(); return; }
  MV.on = true; MV.src.classList.add('mvsrc'); if (DB.settings.vibrate && navigator.vibrate) try { navigator.vibrate(15); } catch (e) { }
  MV.g = document.createElement('div'); MV.g.className = 'mvghost'; MV.g.innerHTML = MV.L.map(i => `<span><i class="mvdot ${i.t === 'p' ? 'pl' : ''}" style="--c:${i.col}"></i>${esc(i.n)}</span>`).join(''); document.body.append(MV.g); mvMove(x, y);
}
function mvMove(x, y) {
  MV.g.style.transform = `translate(${Math.max(6, Math.min(innerWidth - MV.g.offsetWidth - 6, x - MV.g.offsetWidth / 2))}px,${Math.max(6, y - MV.g.offsetHeight - 26)}px)`;
  const e = document.elementFromPoint(x, y), n = e && e.closest('[data-day]'); if (n === MV.over) return;
  if (MV.over) MV.over.classList.remove('mvover', 'mvno'); MV.over = n; if (n && n !== MV.src) { const p = P(); n.classList.add(MV.L.some(i => !mvWhy(p, i, n.dataset.day)) ? 'mvover' : 'mvno'); }
}
function mvDrop() {
  const to = MV.over && MV.over.dataset.day, from = MV.src.dataset.day, L = MV.L, p = P(); mvEnd(); if (!to || to === from) return;
  const ok = L.filter(x => !mvWhy(p, x, to)); if (!ok.length) { toast(mvWhy(p, L[0], to)); return; } if (ok.length === 1) { mvDo(ok, to); return; }
  UI.mvL = ok; UI.mvD = from; openModal(`<h2>Que déplacer au ${esc(fdateL(to))} ?</h2><div class="opts">${ok.map((x, i) => `<button class="opt" data-a="mvSome" data-v="${i}" data-d="${to}"><b>${esc(x.n)}</b><small>${x.t === 'p' ? '' : 'faite · '}${esc(x.sub)}</small></button>`).join('')}<button class="opt" data-a="mvSome" data-v="all" data-d="${to}"><b>Tout déplacer</b></button></div><button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Annuler</button>`);
}
document.addEventListener('pointerdown', e => {
  const n = e.target.closest && e.target.closest('.mvd'); if (!n || !e.isPrimary || e.button || n.closest('#modal')) return; MV.src = n; MV.x = e.clientX; MV.y = e.clientY; MV.id = e.pointerId; MV.mouse = e.pointerType === 'mouse'; MV.stop = false;
  if (!MV.mouse) MV.t = setTimeout(() => { if (MV.src) mvStart(MV.x, MV.y); }, 260);
});
document.addEventListener('pointermove', e => {
  if (!MV.src || e.pointerId !== MV.id) return; const far = Math.hypot(e.clientX - MV.x, e.clientY - MV.y);
  if (!MV.on) { if (MV.mouse) { if (far > 6) mvStart(e.clientX, e.clientY); } else if (far > 9) mvEnd(); return; } mvMove(e.clientX, e.clientY);
});
document.addEventListener('pointerup', e => { if (!MV.src || e.pointerId !== MV.id) return; if (MV.on) { MV.stop = true; setTimeout(() => { MV.stop = false; }, 350); mvDrop(); } else mvEnd(); });
document.addEventListener('pointercancel', () => { if (MV.src) mvEnd(); });
document.addEventListener('touchmove', e => { if (MV.on) e.preventDefault(); }, { passive: false }); // pas de défilement pendant le glissement
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.mvd')) e.preventDefault(); });
document.addEventListener('click', e => { if (MV.stop) { MV.stop = false; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && MV.src) mvEnd(); });

const mvOpen = (S, d) => { UI.mvS = S; UI.mvD = d; UI.mvM = (S[0].t === 'p' && d < todayISO() ? todayISO() : d).slice(0, 7); pickModal(); };
Object.assign(A, {
  dayOpen: el => dayModal(el.dataset.v),
  mvPick: el => mvOpen(el.dataset.v === 'all' ? UI.mvL : [UI.mvL[+el.dataset.v]], UI.mvD),
  mvSess: el => { const p = P(), o = [...p.sessions, ...p.cardio].find(x => x.id === el.dataset.v); if (o) mvOpen(doneOn(p, o.d).filter(x => x.id === o.id), o.d); },
  mvTo: el => mvDo(UI.mvS, el.dataset.v), mvSome: el => mvDo(el.dataset.v === 'all' ? UI.mvL : [UI.mvL[+el.dataset.v]], el.dataset.d),
  mvNav: el => { const [y, m] = UI.mvM.split('-').map(Number), d = new Date(y, m - 1 + (+el.dataset.v), 1); UI.mvM = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; pickModal(); },
  mvUndo: () => { const f = UI.undo; undoHide(); if (f) f(); }, mvEver: () => { const f = UI.ever; undoHide(); if (f) f(); },
mvAdd: el => { A.pastNew(el); UI.pastD = el.dataset.v; },
});
/* séance ajoutée depuis un jour du calendrier : la date est déjà la bonne */
const pastDate = () => { const d = UI.pastD; UI.pastD = null; return d && d <= todayISO() ? d : null; };
closeModal = (base => function () { UI.pastD = null; return base(); })(closeModal);
A.pastGo = (base => function (el) { const d = pastDate(); base(el); if (d && UI.se) { UI.se.s.d = d; openEditor(); } })(A.pastGo);
A.logCardio = (base => function (el) { const d = pastDate(); base(el); if (d && UI.cardio) { UI.cardio.d = d; const i = $('#modal input[type=date]'); if (i) i.value = d; } })(A.logCardio);
A.switchProfile = (base => function (el) { undoHide(); return base(el); })(A.switchProfile);
/* chez le coach : si le coaché a changé la date d’une séance, l’ancien point de 1RM disparaît avec l’ancienne date */
syncMerge = (base => function (p, d) {
  d.sessions.forEach(s => { const o = (p.sessions || []).find(x => x.id === s.id); if (!o || o.d === s.d) return; o.exercises.forEach(e => { const l = (p.e1rm || {})[e.ex]; if (l && !p.sessions.some(x => x !== o && x.d === o.d && x.exercises.some(y => y.ex === e.ex))) { p.e1rm[e.ex] = l.filter(h => !(h.src === 'seance' && h.d === o.d)); if (!p.e1rm[e.ex].length) delete p.e1rm[e.ex]; } }); });
  return base(p, d);
})(syncMerge);
FIND.push({ i: '📅', t: 'Déplacer une séance', s: 'Sur le calendrier du mois', go: ['findSuivi', { v: 'cal' }], w: 'changer date jour calendrier reporter mal place decaler' });
