/* PAO v3.14 — record annoncé dès la série validée ; mes séries dans la fiche d’un exercice */
'use strict';

/* ================= Record en direct ================= */
/* Même règle que « Records de la séance » du bilan (sessRecords) : meilleur 1RM estimé de l’exercice, tests compris. Pas de record la première fois. */
function liveRec(e) {
  const s = DB.draft, p = P(), v = s && !s.express ? bestE1(e, p) : 0; if (!v) return null;
  const n = (p.sessions || []).length, k = `${p.id}|${s.id}|${n}`; if (!UI.recOld || UI.recOld.k !== k) UI.recOld = { k, v: {} }; // l’ancien record ne bouge pas pendant la séance : calculé une fois
  const C = UI.recOld.v; if (!(e.ex in C)) {
    const m = p.sessions.filter(x => !x.express && x.id !== s.id && sessKey(x) < sessKey(s)).flatMap(x => x.exercises.filter(y => y.ex === e.ex).map(y => bestE1(y, p)));
    C[e.ex] = Math.max(0, ...m, ...((p.e1rm || {})[e.ex] || []).filter(h => h.src !== 'seance' && h.d <= s.d).map(h => h.v));
  }
  return C[e.ex] && v > C[e.ex] + .05 ? { v, old: C[e.ex], si: e.sets.findIndex(x => bestE1({ ...e, sets: [x] }, p) >= v - 1e-9) } : null;
}
const recN = v => fmt(Math.round(v * 10) / 10);
const recLine = (r, ex) => `🏆 Record ! 1RM estimé : <b>${recN(r.v)} kg${loadInfo(ex, P()).n === 2 ? ' par haltère' : ''}</b> (avant : ${recN(r.old)})`;
setDone = (base => function (ei, si) {
  const s = DB.draft, e = s.exercises[ei], x = e.sets[si], was = x.done, had = liveRec(e), t = toast._t; base(ei, si);
  if (was || DB.draft !== s || !x.done || x.type !== 'work') return;
  const r = liveRec(e); if (!r || had) return; // une seule annonce par exercice ; la ligne de la carte suit ensuite
  UI.recPop = s.id + ei; renderSession(); UI.recPop = null;
  if (toast._t === t) toast(`🏆 Record : ${EX[e.ex].n} !`); // un autre message (enchaîne, note le poids) passe avant : la carte montre déjà le record
})(setDone);
renderSession = (base => function () {
  const r = base.apply(this, arguments), s = DB.draft; if (!s || !UI.sessionOpen) return r;
  document.querySelectorAll('#session .exc').forEach((c, ei) => {
    const e = s.exercises[ei], rec = e && liveRec(e); if (!rec) return;
    if (c.classList.contains('mini')) { const t = c.querySelector('.minib .small'); if (t) t.insertAdjacentHTML('beforeend', ' · <b class="rect">🏆 record</b>'); return; }
    const ck = c.querySelector(`[data-a=setDone][data-v="${ei}.${rec.si}"]`), row = ck && ck.closest('.srow'); // juste sous la série qui bat le record : là où on regarde
    if (row) row.insertAdjacentHTML('afterend', `<div class="recl ${UI.recPop === s.id + ei ? 'pop' : ''}">${recLine(rec, EX[e.ex])}</div>`);
  });
  return r;
})(renderSession);

/* ================= Mes séries, dans la fiche d’un exercice ================= */
const REPB = [1, 3, 5, 8, 10, 12, 15, 20];
function exHist(id, p) {
  const out = []; (p.sessions || []).forEach(s => { if (s.express) return; s.exercises.forEach(e => { if (e.ex !== id) return; const l = e.sets.filter(x => x.done && x.type !== 'warm' && x.reps > 0); if (l.length) out.push({ s, e, l }); }); });
  return out.reverse();
}
/* la plus lourde pour chaque nombre de reps ; une même série n’apparaît qu’une fois. Temps, mètres : la plus longue et la plus lourde. */
function exBests(id, H) {
  const ex = EX[id], u = H.length ? uTxt(H[0].e.presc, ex) : '', L = H.filter(h => uTxt(h.e.presc, ex) === u).flatMap(h => h.l.filter(x => x.type === 'work').map(x => ({ x, h, kg: num(x.kg) || 0, n: x.reps }))); if (!L.length) return [];
  const heavy = (a, b) => b.kg - a.kg || b.n - a.n, long = (a, b) => b.n - a.n || b.kg - a.kg, pick = (l, f) => [...l].sort(f)[0]; // à égalité : la plus récente
  if (u || L.every(o => !o.kg)) { const a = pick(L, long), b = pick(L, heavy); return a === b || a.kg === b.kg ? [['', a]] : [['La plus longue', a], ['La plus lourde', b]]; }
  const seen = new Map(); REPB.forEach(n => { const b = pick(L.filter(o => o.n >= n), heavy); if (b) seen.set(b, n); });
  return [...seen].map(([b, n]) => [n === 1 ? '1 rep et +' : `${n} reps et +`, b]);
}
function exMine(id) {
  const p = P(), ex = EX[id], H = exHist(id, p); if (!H.length) return ''; const B = exBests(id, H), rep = (x, e) => !uTxt(e.presc, ex) && !x.kg ? ' reps' : '';
  const day = d => fdate(d) + (d.slice(0, 4) === todayISO().slice(0, 4) ? '' : ' ' + d.slice(0, 4));
  const row = h => `<div class="exh"><b>${day(h.s.d)}</b><span>${h.l.map(x => setTxt(x, ex, h.e.presc, p).replace(/ /g, '\u00a0')).join(' · ')}</span></div>`;
  return `<div class="exm"><h3>Tes meilleures séries</h3><table class="t">${B.map(([t, b]) => `<tr>${t ? `<td>${t}</td>` : ''}<td><b>${setTxt({ ...b.x, rpe: null }, ex, b.h.e.presc, p)}${rep(b.x, b.h.e)}</b></td><td class="dim">${day(b.h.s.d)}</td></tr>`).join('')}</table>
    <h3>Tes dernières séances</h3>${H.slice(0, 3).map(row).join('')}${H.length > 3 ? `<details class="data"><summary>Voir plus ancien (${H.length - 3})</summary>${H.slice(3, 33).map(row).join('')}${H.length > 33 ? '<p class="tiny dim">La suite est dans Suivi → Historique.</p>' : ''}</details>` : ''}
    <p class="tiny dim">@8 = RPE noté. Les meilleures séries ne comptent ni l’échauffement, ni les séries dégressives, ni les WOD.${ex.uni ? ' Reps par côté.' : ''}</p>
    ${!UI.sessionOpen && ((p.e1rm || {})[id] || []).length ? `<button class="btn sm" data-a="exCurve" data-v="${id}">Voir la courbe du 1RM</button>` : ''}</div>`;
}
exInfoHTML = (base => function (id) { const h = base(id), m = exMine(id), k = h.indexOf('<p class="small dim">Matériel'); return !m ? h : k < 0 ? h + m : h.slice(0, k) + m + h.slice(k); })(exInfoHTML);
A.exCurve = el => { closeModal(); UI.tab = 'suivi'; UI.suivi = 'prog'; UI.tool = null; UI.suiviEx = el.dataset.v; render(); scrollTo(0, 0); };
/* Suivi → Progrès : toucher un record ouvre la fiche */
suiviProg = (base => function () {
  const t = document.createElement('div'), p = P(); t.innerHTML = base(); const ids = Object.keys(p.e1rm || {}).filter(id => EX[id] && p.e1rm[id].length), by = new Map([...ids, ...Object.keys(p.best || {}).filter(id => EX[id])].map(id => [EX[id].n, id]));
  t.querySelectorAll('.card').forEach(c => { const h = c.querySelector('h3'); if (!h || !/^Records/.test(h.textContent)) return; let n = 0;
    c.querySelectorAll('.it').forEach(i => { const id = by.get(i.firstElementChild.textContent.trim()); if (!id) return; n++; const b = document.createElement('button'); b.className = 'it recb'; b.dataset.a = 'exInfo'; b.dataset.v = id; b.innerHTML = i.innerHTML; i.replaceWith(b); });
    if (n) h.insertAdjacentHTML('afterend', '<p class="tiny dim" style="margin:0 0 4px">Touche un exercice pour voir tes séries.</p>'); });
  return t.innerHTML;
})(suiviProg);
