/* PAO v3.24 — objectif personnel avec barre de progression ; messages en haut de l’écran pendant la séance */
'use strict';

/* ================= Messages pendant la séance ================= */
/* Avant, « Chrono lancé — bonne séance ! » cachait les boutons − / + de la première série. Maintenant : juste sous l’en-tête de la séance. */
toast = (base => function (msg) {
  const t = $('#toast'), s = $('#session'), h = s && s.classList.contains('open') && !$('#modal').classList.contains('open') ? s.querySelector('.shead') : null;
  t.style.top = h ? `${Math.round(h.getBoundingClientRect().bottom + 8)}px` : ''; t.style.bottom = h ? 'auto' : ''; return base(msg);
})(toast);

/* ================= Objectif personnel ================= */
/* p.objs = [{ id, ex, kg, n, from, d, done }] : kg (absent sans charge), n = reps ou secondes, from = meilleur au départ, d = créé le, done = réussi le.
   Se fixer un objectif et suivre ses progrès aide à bouger plus (McEwan 2016, 45 études). Choix de l’appli : 3 objectifs au plus à la fois, pas de date limite, jamais sur le poids du corps,
   et la barre montre le meilleur jamais fait : elle ne recule pas après une pause. */
const OBJ_MAX = 3, OBJ_BIG = 0.2;
HOME_B.objs = 'Mes objectifs';
Object.assign(SOURCES, { mcewan2016: 'McEwan D et al. (2016). The effectiveness of multi-component goal setting interventions for changing physical activity behaviour: a systematic review and meta-analysis. Health Psychol Rev 10(1):67-88.' });
const objKind = (ex, p) => !ex || ex.hidden || ex.contacts || ['plyo', 'cond', 'bal'].includes(ex.t) ? '' : ex.timed ? 's' : isBW(ex) ? 'r' : isLoadable(ex, fullP(p)) ? 'k' : '';
const objActive = p => (p.objs || []).filter(o => !o.done && EX[o.ex]);
/* séries qui comptent : validées, sans aide */
const objSets = (p, id) => (p.sessions || []).flatMap(s => s.exercises.filter(e => e.ex === id && e.bwMode !== 'assist').flatMap(e => e.sets.filter(x => x.done && x.type === 'work' && x.reps > 0 && !(x.kg < 0)).map(x => ({ kg: num(x.kg) || 0, n: +x.reps, d: s.d }))));
const objMax = l => l.reduce((a, b) => Math.max(a, b), 0);
/* meilleur actuel, dans l’unité de l’objectif : kg pour n reps, reps ou secondes. Le 1RM estimé est ramené aux reps visées. */
function objVal(p, o) {
  const k = objKind(EX[o.ex], p), S = objSets(p, o.ex);
  if (k === 'k') return Math.round(Math.max(loadFor(objMax(((p.e1rm || {})[o.ex] || []).map(h => h && h.v || 0)), o.n, 10) || 0, objMax(S.filter(x => x.n >= o.n).map(x => x.kg))) * 10) / 10;
  const b = (p.best || {})[o.ex], m = (p.maxR || {})[o.ex]; // p.best change dès qu’une série est validée : ignoré pendant la séance, on peut encore annuler la série
  return Math.max(objMax(S.map(x => x.n)), k === 'r' ? Math.max(b && !(DB.draft && b.d >= DB.draft.d) ? b.reps || 0 : 0, m && m.n || 0) : 0);
}
/* une rep à X kg : le 1RM estimé suffit, pas besoin de tester son max. Sinon : la série doit avoir été faite. */
const objHit = (o, x) => o.kg ? x.kg >= o.kg && x.n >= o.n : x.n >= o.n;
function objDone(p, o) {
  const S = objSets(p, o.ex).filter(x => objHit(o, x)).map(x => x.d).sort(); if (S.length) return S[0];
  if (o.kg && o.n === 1) { const h = ((p.e1rm || {})[o.ex] || []).filter(x => x && x.v >= o.kg - .05).map(x => x.d).sort(); return h[0] || ''; }
  return !o.kg && objVal(p, o) >= o.n ? todayISO() : '';
}
function objCheck(p) { objActive(p).forEach(o => { if (!(o.from > 0)) { const v = objVal(p, o); if (v > 0) o.from = v; } const d = objDone(p, o); if (d) o.done = d < o.d ? o.d : d; }); }
save = (base => function () { Object.values(DB.profiles).forEach(p => { if (p.objs && p.objs.length) objCheck(p); }); return base.apply(this, arguments); })(save);

const objU = (o, p) => EX[o.ex].timed ? ' s' : o.kg ? ' kg' : ' reps';
const objTwo = (o, p) => o.kg && loadInfo(EX[o.ex], fullP(p)).n === 2 ? ' par haltère' : '';
const objTxt = (o, p) => o.kg ? `${objTwo(o, p) ? '2×' : ''}${fmt(o.kg)}\u00a0kg${o.n > 1 ? ` × ${o.n}` : ''}` : `${o.n}${objU(o, p).replace(' ', '\u00a0')}`;
function objPct(o, v) { const a = o.from > 0 && o.from < (o.kg || o.n) ? o.from : 0, t = o.kg || o.n; return o.done ? 100 : Math.round(clamp((v - a) / (t - a), 0, 0.99) * 100); }
/* est-ce à portée d’après les séries, sans que la série ait été faite ? */
const objNear = (o, v) => !o.done && o.kg && o.n > 1 && v >= o.kg;
function objRow(p, o) {
  const v = objVal(p, o), t = o.kg || o.n, u = objU(o, p).replace(' ', '\u00a0'), left = Math.round((t - v) * 10) / 10;
  return `<button class="objr" data-a="objOpen" data-v="${o.id}"><span class="row between"><b>${esc(EX[o.ex].n)}</b><span class="objt">${o.done ? '✓ ' : ''}${objTxt(o, p)}</span></span><span class="pbar" role="img" aria-label="${objPct(o, v)} % du chemin"><i style="width:${Math.max(3, objPct(o, v))}%"></i></span>
    <span class="row between small muted"><span>${o.done ? `Réussi le ${fdate(o.done)}` : v ? `Ton meilleur : ${o.kg ? '≈\u00a0' : ''}${fmt(v)}${u}${o.kg && o.n > 1 ? ` × ${o.n}` : ''}` : 'Commence par une séance'}</span><span>${o.done ? '🎉' : objNear(o, v) ? 'à ta portée' : v ? `encore ${fmt(left)}${u}` : ''}</span></span></button>`;
}
/* carte d’accueil : objectifs en cours et réussis depuis moins de 7 jours ; proposition une seule fois, après 3 séances */
function objCard(p) {
  if (hideHome('objs') || DB.draft) return ''; const A1 = objActive(p), D = (p.objs || []).filter(o => o.done && EX[o.ex] && o.done >= addDaysISO(todayISO(), -7) && !o.ok);
  if (!A1.length && !D.length) return p.objNo || (p.objs || []).length || p.syncAt || (p.sessions || []).length < 3 || recapCard(p) ? '' : `<div class="card" id="objAsk"><h3>🎯 Un objectif en tête ?</h3><p class="small muted">« 80 kg au développé couché », « 10 tractions »… PAO te montre le chemin qui reste, sans date limite.</p><div class="row"><button class="btn primary" style="flex:1" data-a="objNew">Choisir</button><button class="btn" data-a="objNo">Non merci</button></div></div>`;
  return `<div class="card" id="objHome"><div class="row between"><h3>🎯 ${A1.length + D.length > 1 ? 'Mes objectifs' : 'Mon objectif'}</h3>${A1.length < OBJ_MAX ? '<button class="btn sm ghost" data-a="objNew">+ Ajouter</button>' : ''}</div>${[...D, ...A1].map(o => objRow(p, o)).join('')}</div>`;
}
viewHome = (base => function () {
  const h = base(), c = objCard(P()); if (!c) return h; const t = document.createElement('div'); t.innerHTML = h; const k = t.querySelector('.wkbar'), at = k && k.closest('.card'), w = t.querySelector('.wrap');
  if (at) at.insertAdjacentHTML('beforebegin', c); else if (w) w.insertAdjacentHTML('beforeend', c); return t.innerHTML;
})(viewHome);
/* Suivi → Progrès : toujours accessible, avec les objectifs réussis */
suiviProg = (base => function () {
  const p = P(), h = base(), A1 = objActive(p), D = (p.objs || []).filter(o => o.done && EX[o.ex]).sort((a, b) => b.done.localeCompare(a.done));
  return `${h}<div class="card" id="objSuivi"><div class="row between"><h3>🎯 Mes objectifs</h3>${A1.length < OBJ_MAX ? `<button class="btn sm" data-a="objNew">${A1.length || D.length ? '+ Ajouter' : 'Choisir'}</button>` : ''}</div>${A1.length ? A1.map(o => objRow(p, o)).join('') : '<p class="small muted">Un poids, un nombre de reps ou un temps à atteindre. Sans date limite.</p>'}${D.length ? `<details class="data"><summary>Réussis (${D.length})</summary>${D.map(o => objRow(p, o)).join('')}</details>` : ''}</div>`;
})(suiviProg);

/* ---------- Choisir ---------- */
function objTop(p) { // exercices les plus faits, puis ceux du programme
  const c = {}; (p.sessions || []).slice(-40).forEach(s => s.exercises.forEach(e => { c[e.ex] = (c[e.ex] || 0) + 1 + (e.role === 'main' ? 1 : 0); })); ((p.program || {}).templates || []).forEach(t => t.slots.forEach(s => { c[s.ex] = (c[s.ex] || 0) + (s.role === 'main' ? 1.5 : .5); }));
  const busy = new Set(objActive(p).map(o => o.ex)); return Object.keys(c).filter(id => EX[id] && objKind(EX[id], p) && !busy.has(id)).sort((a, b) => c[b] - c[a]).slice(0, 6);
}
function objNew() {
  const p = P(); if (objActive(p).length >= OBJ_MAX) { toast(`${OBJ_MAX} objectifs à la fois, c’est le maximum`); return; } const l = objTop(p);
  if (!l.length) { objPick(); return; }
  openModal(`<h2>Un objectif sur quel exercice ?</h2><div class="opts">${l.map(id => `<button class="opt" data-a="objEx" data-v="${id}"><b>${esc(EX[id].n)}</b></button>`).join('')}<button class="opt" data-a="objPick"><b>Un autre exercice…</b></button></div><button class="btn ghost block" style="margin-top:10px" data-a="closeModal">Annuler</button>`);
}
const objPick = () => { const p = P(); exPicker('Un objectif sur quel exercice ?', id => objForm(id), e => !!objKind(e, p), () => closeModal()); };
/* un pas réaliste au-dessus du meilleur : arrondi au poids faisable suivant */
function objStep(p, ex, v, r) { const q = fullP(p), st = loadType(ex, q) === 'medball' ? 1 : stepFor(loadType(ex, q), q); let w = Math.ceil(v * (1 + r) / st - 1e-9) * st; if (w <= v) w += st; return Math.round(w * 100) / 100; }
const objSug = () => { const u = UI.obj, p = P(), ex = EX[u.ex], v = objVal(p, { ex: u.ex, kg: 1, n: u.n || 1 }); return u.k === 'k' ? (v ? [...new Set([.05, .1, .15].map(r => objStep(p, ex, v, r)))] : []) : u.k === 'r' ? (v ? [v + 2, v + 5] : [5, 10]) : v ? [Math.ceil((v + 10) / 5) * 5, Math.ceil((v + 30) / 5) * 5] : [30, 60]; };
function objForm(id, o) {
  const p = P(), ex = EX[id], k = objKind(ex, p); if (!k) return; if (!o) { const same = objActive(p).find(x => x.ex === id); if (same) { objOpen(same.id); return; } if (objActive(p).length >= OBJ_MAX) { toast(`${OBJ_MAX} objectifs à la fois, c’est le maximum`); return; } }
  UI.obj = { id: o ? o.id : '', ex: id, k, kg: o && o.kg || '', n: o ? o.n : k === 'k' ? 1 : '' }; objRender();
}
function objState() { // texte d’aide et droit d’enregistrer
  const u = UI.obj, p = P(), n = Math.round(num(u.n) || 0), kg = num(u.kg) || 0, o = { ex: u.ex, n, ...(u.k === 'k' ? { kg } : {}) }; if (!(n > 0) || u.k === 'k' && !(kg > 0)) return { t: '', ok: false };
  if (n > (u.k === 's' ? 3600 : u.k === 'r' ? 200 : 30) || kg > 600) return { t: 'Vérifie les chiffres : ils ont l’air trop grands.', ok: false };
  const v = objVal(p, o), t = o.kg || n, U = objU(o, p); if (v && t <= v && !(o.kg && n > 1 && !objDone(p, o))) return { t: `Tu en es déjà là (${o.kg ? '≈ ' : ''}${fmt(v)}${U}). Vise un peu plus haut.`, ok: false };
  const how = o.kg ? n === 1 ? 'Pas besoin de tester ton max : PAO regarde ton 1RM estimé, calculé avec tes séries.' : `Réussi quand tu valides une série de ${n} reps à ${fmt(kg)} kg.` : `Réussi quand tu valides une série de ${n}${U}${u.k === 'r' ? ', sans aide' : ''}.`;
  const gap = v ? t / v - 1 : 0, mid = gap > OBJ_BIG ? (o.kg ? objStep(p, EX[u.ex], v, .1) : Math.ceil(v * 1.2)) : 0;
  return { t: how, ok: true, mid: mid && mid < t ? mid : 0, midT: mid ? `C’est ${Math.round(gap * 100)} % de plus que ton meilleur. Tu peux commencer par une étape :` : '', v };
}
function objRender() {
  const u = UI.obj, p = P(), ex = EX[u.ex], v = objVal(p, { ex: u.ex, kg: 1, n: u.n || 1 }), two = loadInfo(ex, fullP(p)).n === 2;
  openModal(`<h2>🎯 ${esc(ex.n)}</h2><p class="small muted" id="objV"></p>
    ${u.k === 'k' ? `<div class="field"><span>Pour combien de reps ?</span><div class="pfo">${[1, 3, 5, 8, 10].map(n => `<button class="${+u.n === n ? 'on' : ''}" data-a="objN" data-v="${n}">${n}</button>`).join('')}</div></div><label class="field"><span>Poids visé (${two ? 'kg par haltère' : loadType(ex, fullP(p)) === 'barre' ? 'kg, barre comprise' : 'kg'})</span><input id="objKg" data-obj="kg" inputmode="decimal" value="${u.kg}" autocomplete="off"></label>` : `<label class="field"><span>${u.k === 's' ? 'Secondes à tenir' : 'Reps d’affilée'}</span><input id="objN" data-obj="n" inputmode="numeric" value="${u.n}" autocomplete="off"></label>`}
    <div class="pfo" id="objS"></div><div id="objH" aria-live="polite"></div>
    <button class="btn primary block" id="objGo" style="margin-top:12px" data-a="objSave">${u.id ? 'Enregistrer' : 'C’est mon objectif'}</button><button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Annuler</button>
    <details class="data"><summary>Pourquoi un objectif ?</summary><p class="small muted">Une analyse de 45 études conclut que se fixer des objectifs aide à être plus actif. Pas de date limite, et la barre ne recule pas après une pause : ce sont des choix de l’appli.</p><p class="src">${esc(SOURCES.mcewan2016)}</p></details>`); objLive();
}
function objLive() {
  const u = UI.obj, p = P(), s = objState(), v = objVal(p, { ex: u.ex, kg: 1, n: u.n || 1 }), x = { ex: u.ex, kg: u.k === 'k' ? 1 : 0 }, q = $('#objV'); if (!q) return;
  q.textContent = v ? `Ton meilleur : ${u.k === 'k' ? `environ ${fmt(v)} kg${objTwo(x, p)} pour ${u.n} rep${u.n > 1 ? 's' : ''}` : `${fmt(v)}${objU(x, p)}`}` : 'Pas encore de repère sur cet exercice : il viendra avec ta prochaine séance.';
  const b = w => `<button data-a="objPut" data-v="${w}">${fmt(w)}${u.k === 'k' ? ' kg' : objU(x, p)}</button>`; $('#objS').innerHTML = objSug().map(b).join('');
  $('#objH').innerHTML = s.t ? `<p class="small" style="margin:10px 0 0">${esc(s.t)}</p>${s.mid ? `<div class="alert info" style="margin-top:8px"><span class="ic">i</span><div>${esc(s.midT)} <div class="pfo" style="margin-top:6px">${b(s.mid)}</div></div></div>` : ''}` : ''; $('#objGo').disabled = !s.ok;
}
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.obj; if (!k || !UI.obj) return; UI.obj[k] = e.target.value; objLive(); });
function objSave() {
  const u = UI.obj, p = P(), s = objState(); if (!s.ok) return; const o = u.id ? p.objs.find(x => x.id === u.id) : { id: uid(), ex: u.ex, d: todayISO() }; if (!o) return;
  o.n = Math.round(num(u.n)); if (u.k === 'k') o.kg = num(u.kg); const v = objVal(p, o); if (!u.id || !(o.from > 0) || u.k === 'k') o.from = v; // changer de reps change l’unité : on repart du meilleur actuel
  p.objs = p.objs || []; if (!u.id) p.objs.push(o); UI.obj = null; save(); closeModal(); render(); toast(u.id ? 'Objectif modifié' : 'Objectif noté 🎯');
}
function objOpen(id) {
  const p = P(), o = (p.objs || []).find(x => x.id === id); if (!o || !EX[o.ex]) return; const v = objVal(p, o), U = objU(o, p).replace(' ', '\u00a0'), t = o.kg || o.n;
  openModal(`<h2>🎯 ${esc(EX[o.ex].n)}</h2><div class="objb"><b>${objTxt(o, p)}</b><span class="pbar"><i style="width:${Math.max(3, objPct(o, v))}%"></i></span><span class="row between small muted"><span>${o.from > 0 ? `départ ${fmt(o.from)}${U}` : ''}</span><span>${o.done ? 'réussi' : `but ${fmt(t)}${U}`}</span></span></div>
    <p>${o.done ? `Réussi le ${fdateL(o.done)}. Bravo !` : !v ? 'Fais cet exercice en séance : ton point de départ se notera tout seul.' : objNear(o, v) ? `D’après tes séries, c’est à ta portée. Essaie le jour où tu te sens bien : ${o.n} reps à ${fmt(o.kg)} kg.` : `Ton meilleur : <b>${o.kg ? '≈ ' : ''}${fmt(v)}${U}</b>. Il reste ${fmt(Math.round((t - v) * 10) / 10)}${U}.`}</p>
    ${o.done ? `<button class="btn primary block" data-a="objNext" data-v="${o.id}">Viser plus haut</button><button class="btn block" style="margin-top:8px" data-a="objOk" data-v="${o.id}">Ranger dans mes réussites</button>` : `<div class="grid2"><button class="btn" data-a="objEdit" data-v="${o.id}">Modifier</button><button class="btn danger" data-a="objDel" data-v="${o.id}">Supprimer</button></div>`}
    <button class="btn block" style="margin-top:8px" data-a="exInfo" data-v="${o.ex}">Voir mes séries</button><button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Fermer</button>`);
}
exInfoHTML = (base => function (id) {
  const h = base(id), p = P(), o = objActive(p).find(x => x.ex === id), k = h.lastIndexOf('<button class="btn block"'); if (k < 0 || UI.sessionOpen || !objKind(EX[id], p) || !o && objActive(p).length >= OBJ_MAX) return h;
  return `${h.slice(0, k)}<button class="btn block" style="margin-top:12px" data-a="${o ? 'objOpen' : 'objEx'}" data-v="${o ? o.id : id}">🎯 ${o ? `Mon objectif : ${objTxt(o, p)}` : 'En faire un objectif'}</button>${h.slice(k)}`;
})(exInfoHTML);

/* ---------- Pendant et après la séance ---------- */
setDone = (base => function (ei, si) {
  const e = DB.draft && DB.draft.exercises[ei], x = e && e.sets[si], was = x && x.done; base(ei, si); if (!x || was || !x.done || x.type !== 'work' || e.bwMode === 'assist') return;
  const o = objActive(P()).find(y => y.ex === e.ex); if (o && !(x.kg < 0) && objHit(o, { kg: num(x.kg) || 0, n: +x.reps || 0 })) { toast(`🎯 Objectif réussi : ${objTxt(o, P())} !`); confetti(); }
})(setDone);
finSave = (base => function () {
  const p = P(), n0 = (p.sessions || []).length, L = objActive(p).map(o => ({ o, v: objVal(p, o) })); $('#toast').classList.remove('on'); base(); // le dernier message de la séance ne doit pas cacher le bilan
  const h = $('#modal .sheet h2'); if (!h || p.sessions.length === n0 || !L.length) return;
  const ok = L.filter(x => x.o.done), up = L.filter(x => !x.o.done && x.v > 0 && objVal(p, x.o) > x.v + .05); if (!ok.length && !up.length) return;
  h.insertAdjacentHTML('afterend', `${ok.length ? `<div class="newtro" id="objWin">${ok.map(({ o }) => `<div><span>🎯</span><b>Objectif réussi !</b><small>${esc(EX[o.ex].n)} : ${objTxt(o, p)}</small></div>`).join('')}</div>` : ''}${up.map(({ o, v }) => { const w = objVal(p, o), U = objU(o, p).replace(' ', '\u00a0'); return `<div class="card objup"><div class="small">🎯 <b>${esc(EX[o.ex].n)}</b> : ${fmt(v)} → <b>${fmt(w)}${U}</b>, ${objNear(o, w) ? 'ton objectif est à ta portée' : `encore ${fmt(Math.round(((o.kg || o.n) - w) * 10) / 10)}${U}`}</div><span class="pbar"><i style="width:${Math.max(3, objPct(o, w))}%"></i></span></div>`; }).join('')}`); if (ok.length) confetti();
})(finSave);

/* trophées : un objectif réussi reste compté */
TRO.splice(TRO.findIndex(x => x[0] === 'rec') + 1, 0, ['but', 'Objectifs réussis', 'Les objectifs que tu choisis toi-même.', p => (p.objs || []).filter(o => o.done).length, v => `${v} objectif${v > 1 ? 's' : ''}`, [[1, '🎯', 'Premier objectif'], [3, '🏹', '3 objectifs'], [5, '🧭', '5 objectifs'], [10, '🏔️', '10 objectifs'], [20, '👑', '20 objectifs']]]);

Object.assign(A, {
  objNew: () => objNew(), objPick: () => objPick(), objEx: el => objForm(el.dataset.v), objOpen: el => objOpen(el.dataset.v), objSave: () => objSave(),
  objN: el => { UI.obj.n = +el.dataset.v; objRender(); }, objPut: el => { const u = UI.obj, k = u.k === 'k' ? 'kg' : 'n'; u[k] = el.dataset.v; const i = $(`#modal [data-obj=${k}]`); if (i) i.value = el.dataset.v; objLive(); },
  objNo: () => { P().objNo = 1; save(); const y = scrollY; render(); scrollTo(0, y); toast('Tu le retrouves dans Suivi → Progrès'); },
  objEdit: el => { const o = P().objs.find(x => x.id === el.dataset.v); if (o) objForm(o.ex, o); },
  objDel: el => { const id = el.dataset.v; confirmBox('Supprimer cet objectif ? Tes séances ne changent pas.', () => { const p = P(); p.objs = p.objs.filter(x => x.id !== id); save(); closeModal(); render(); toast('Objectif supprimé'); }); },
  objOk: el => { const o = P().objs.find(x => x.id === el.dataset.v); if (o) o.ok = 1; save(); closeModal(); render(); }, objNext: el => { const o = P().objs.find(x => x.id === el.dataset.v); if (!o) return; o.ok = 1; save(); render(); objForm(o.ex); if (UI.obj && UI.obj.k === 'k') { UI.obj.n = o.n; objRender(); } },
});
FIND.push({ i: '🎯', t: 'Mon objectif personnel', s: 'Un poids, des reps ou un temps à atteindre', go: ['objNew', {}], w: 'but defi cible progression objectif kg tractions' });

/* recherche → « Recevoir les séances d’un coaché » ne faisait rien hors de l’onglet Profil : le sélecteur de fichier n’existe que là */
A.importPick = (base => function (el) { if (!$('#fileIn')) { UI.tab = 'prof'; UI.tool = null; render(); scrollTo(0, 0); } return base.call(A, el); })(A.importPick);
