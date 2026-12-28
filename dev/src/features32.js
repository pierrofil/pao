/* PAO v3.19 — « Mon niveau » en vrai : variante (lestée, poids du corps, assistée…), reps et RPE ; les séances et leur affichage partent de là */
'use strict';

/* p.lvPerf = { tractions: { ex, m: 'pdc' | 'lest' | 'assist', kg, reps, rpe, n, d } } : ce que la personne a déclaré, par famille de mouvement.
   Les calculs utilisent ce qui existait déjà : p.maxR (reps d’affilée), p.e1rm (1RM, poids du corps compris), p.bwMode, p.vlv (variante).
   Aide par élastique, sans kg : p.maxR.tractions_assist, ou p.maxR['dips@assist']. */
const PF_MAIN = ['tractions', 'dips', 'pompes'];
const pfKey = (id, m) => m === 'assist' && id !== 'tractions_assist' ? id + '@assist' : id;
/* variantes d’une famille où compter des reps a un sens, de la plus dure à la plus facile */
function pfOpts(f) {
  return f.l.filter(id => isBW(EX[id]) && EX[id].t !== 'cond').flatMap(id => id === 'tractions_assist' ? [{ ex: id, m: 'assist', n: 'Assistées (élastique ou machine)' }]
    : [...(PF_MAIN.includes(id) ? [{ ex: id, m: 'lest', n: id === 'dips' ? 'Lestés' : 'Lestées' }] : []), { ex: id, m: 'pdc', n: PF_MAIN.includes(id) ? 'Poids du corps' : EX[id].n }, ...(id === 'dips' ? [{ ex: id, m: 'assist', n: 'Assistés (élastique ou machine)' }] : [])]);
}
const pfCur = (p, f) => { const id = lvOf(p, f.k) || (f.std ? '' : f.l[0]); return pfOpts(f).find(o => o.ex === id && o.m === (EX[id] ? bwModeOf(p, EX[id]) : '')) || pfOpts(f).find(o => o.ex === id) || null; };
const pfOn = (p, f) => pfOpts(f).length && (PF_MAIN.includes(f.k) || !!pfCur(p, f));
const pfNoun = (f, o) => `${f.n}${PF_MAIN.includes(o.ex) ? o.m === 'pdc' ? '' : ' ' + o.n.toLowerCase().split(' (')[0] : ` : ${EX[o.ex].n.toLowerCase()}`}`;

/* ================= Reps réalistes, dans le programme comme en séance ================= */
/* max du moment dans un mode ; avec élastique, seules les séries sans kg comptent */
function modeMax(p, id, m) {
  if (m === 'lest') { const one = currentE1(p, id), t = bwCoef(EX[id]) * bwKg(p); return one && t ? clamp(repsAt(one, t) || 1, 1, 40) : curMax(p, id); } // le 1RM suit les séances lestées
  if (m !== 'assist') return curMax(p, id); const t = (p.maxR || {})[pfKey(id, m)]; if (!t || !(t.n > 0)) return null; const L = [];
  for (let i = (p.sessions || []).length - 1; i >= 0 && L.length < 2; i--) { const s = p.sessions[i], e = s.express || s.d < t.d ? null : (s.exercises || []).find(x => x.ex === id && x.bwMode === 'assist'), l = e ? e.sets.filter(x => x.type === 'work' && x.done && x.reps > 0 && !x.kg) : []; if (l.length) L.push({ n: Math.max(...l.map(x => Math.floor(x.reps + (x.rpe ? 10 - x.rpe : 0)))), ok: l.every(x => x.trep && x.reps >= x.trep) }); }
  return L.length ? L[0].n + (L.length === 2 && L[0].ok && L[1].ok ? 1 : 0) : t.n;
}
/* La zone du programme est hors de portée : on affiche ce qui est faisable à l’effort prévu, moitié du max au moins (choix de l’appli, comme en v3.7). */
prescribe = (base => function (prog, wk, ti, slot, profile, light) {
  const p = base(prog, wk, ti, slot, profile, light), ex = EX[slot.ex]; if (p.kg && isBW(ex) && /^Poids du corps : progresse/.test(p.note)) p.note = ''; if (slot.fixed || p.small || p.unit || p.plyo || p.power || p.kg || !profile.maxR || !isBW(ex) || ex.t === 'cond') return p;
  const m = bwModeOf(profile, ex), n = modeMax(profile, slot.ex, m), easy = gentle(profile, prog); if (!n || (easy && m === 'pdc' && canAssist(ex))) return p;
  const res = n - Math.ceil(10 - (p.rpe || 8)), r = Math.max(1, res, easy ? 1 : Math.ceil(n / 2)); if (r >= p.rMin) return p;
  const pick = () => ({ rMin: p.rMin, rMax: p.rMax, rTarget: p.rTarget, rpe: p.rpe }), was = pick(); Object.assign(p, { rMin: r, rMax: Math.min(r + 1, n), rTarget: r }); if (p.rpe && r > res) p.rpe = clamp(10 - (n - r), 6, 9);
  p.rMax = Math.max(p.rMin, p.rMax); p.fit = { n, m, was, now: pick() }; p.note = `Calé sur ton niveau : environ ${n} d’affilée`; return p;
})(prescribe);
bwFill = (base => function (e, p) {
  const ps = e.presc, ft = ps.fit, ex = EX[e.ex]; if (!ft) { base(e, p); return; }
  const m = e.bwMode || bwModeOf(p, ex), on = m === ft.m, todo = fn => e.sets.forEach(x => { if (x.type === 'work' && !x.done) fn(x); });
  Object.assign(ps, on ? ft.now : ft.was); todo(x => { if (!x.rpeSet) x.rpe = ps.rpe; }); base(e, p); if (!on) { ps.note = ''; return; }
  const last = lastBW(p, e.ex, m, DB.draft && DB.draft.id), x0 = e.sets.find(x => x.type === 'work' && !x.done), r = last && x0 && x0.reps > 0 ? x0.reps : ft.now.rTarget, up = r >= ft.was.rMin;
  todo(x => { x.reps = x.trep = r; if (m === 'lest' && !last) x.kg = null; }); Object.assign(ps, { rMin: up ? ft.was.rMin : r, rMax: up ? ft.was.rMax : Math.max(r, Math.min(r + 1, ft.n)), rTarget: r }); e.bwOver = false;
  ps.note = up ? '' : `${m === 'lest' && !last ? 'Sans lest ici. ' : ''}Tu en fais ${ft.n} d’affilée : séries de ${r} pour garder de la marge. ${r < ft.was.rMin / 2 && /^pompes/.test(e.ex) ? 'Pour en faire plus, touche « − Plus facile ».' : `Le programme vise ${ft.was.rMin}-${ft.was.rMax} : ajoute une rep quand c’est facile${ft.m === 'assist' ? ', ou prends un élastique plus épais' : ''}.`}`;
})(bwFill);

/* ================= Enregistrer un niveau ================= */
/* programme construit avec une variante plus facile du même geste : elle passe au niveau déclaré */
function pfRaise(pr, f, id) { let n = 0; if (pr) pr.templates.forEach(t => t.slots.forEach(s => { const a = f.l.indexOf(s.ex); if (a > f.l.indexOf(id) && EX[s.ex].p === EX[id].p) { s.ex = id; n++; } })); return n; }
function pfApply(p, f, o) {
  const ex = EX[o.ex], w = bwKg(p), c = bwCoef(ex), n = Math.max(1, Math.floor(o.reps + 10 - (o.rpe || 10))), k = pfKey(o.ex, o.m), kg = num(o.kg) || 0;
  setLv(p, f.k, o.ex === f.l[0] && !f.std ? null : o.ex); (p.bwMode = p.bwMode || {})[o.ex] = o.m; p.maxR = p.maxR || {}; pfRaise(p.program, f, o.ex);
  if (o.m === 'pdc') { setMaxRep(p, o.ex, n); if (c && w && n > 12 && currentE1(p, o.ex)) pushE1(p, o.ex, e1rm(c * w, Math.min(n, 30), 10), 'test'); } // un vieux 1RM contredirait le nouveau nombre
  else if (kg) { const v = e1rm(c * w + (o.m === 'lest' ? kg : -kg), o.reps, o.rpe || 10); pushE1(p, o.ex, v, 'test'); if (o.m === 'lest') p.maxR[k] = { n: clamp(repsAt(v, c * w) || 1, 1, 40), d: todayISO() }; else delete p.maxR[k]; }
  else p.maxR[k] = { n, d: todayISO() };
  (p.lvPerf = p.lvPerf || {})[f.k] = { ex: o.ex, m: o.m, kg: kg || null, reps: o.reps, rpe: o.rpe || 10, n, d: todayISO() };
}
/* ce qui manque pour enregistrer, ou '' */
function pfMiss(o, p) {
  const c = bwCoef(EX[o.ex]), w = num(o.bw) || bwKg(p); if (!(o.reps >= 1 && o.reps <= 200)) return 'Indique tes reps'; if (o.m === 'lest' && !(num(o.kg) > 0)) return 'Indique le lest en kg';
  if (c && num(o.kg) > 0 && !(w >= 20 && w <= 300)) return 'Indique ton poids de corps'; if (o.m === 'assist' && num(o.kg) >= c * w && num(o.kg) > 0) return 'L’aide dépasse ton poids'; return '';
}
/* copie du profil avec ce niveau, pour montrer le résultat avant d’enregistrer */
function pfTry(p, f, o) {
  const q = { ...p, info: { ...p.info, ...(num(o.bw) ? { bw: num(o.bw) } : {}) }, maxR: { ...(p.maxR || {}) }, best: { ...(p.best || {}) }, bwMode: { ...(p.bwMode || {}) }, vlv: { ...(p.vlv || {}) }, lvPerf: {}, e1rm: Object.fromEntries(Object.entries(p.e1rm || {}).map(([k, v]) => [k, v.slice()])), program: p.program ? { ...p.program, templates: p.program.templates.map(t => ({ ...t, slots: t.slots.map(s => ({ ...s })) })) } : null };
  pfApply(q, f, o); return q;
}
function pfNext(p, q, f) {
  const pr = p.program; if (!pr || pr.progress.week > pr.weeks) return null; const wk = pr.plan[pr.progress.week - 1], N = pr.templates.length;
  for (let j = 0; j < N; j++) { const ti = (pr.progress.idx + j) % N, A1 = weekSlots(pr, wk, ti, p), B1 = weekSlots(q.program, wk, ti, q); for (let i = 0; i < B1.length; i++) { const g = famOf(B1[i].ex), id = (q.lvPerf[f.k] || {}).ex; if (g !== f || B1[i].ex !== id) continue; const b = prescribe(q.program, wk, ti, B1[i], q), a = A1[i] ? prescribe(pr, wk, ti, A1[i], p) : null; return { t: pr.templates[ti].name, b, a, bx: B1[i].ex, ax: A1[i] && A1[i].ex }; } }
  return null;
}
const pfRx = ps => `${ps.sets} × ${ps.rMin === ps.rMax ? ps.rMin : `${ps.rMin}-${ps.rMax}`}${ps.kg ? ` ${ps.kg > 0 ? `à +${fmtN(ps.kg)} kg` : `avec ${fmtN(-ps.kg)} kg d’aide`}` : ''}${ps.rpe ? `, RPE ${fmt(ps.rpe)}` : ''}`;
function pfPreview() {
  const u = UI.pf, p = P(), f = LADDERS.find(x => x.k === u.k), miss = pfMiss(u, p); if (miss) return `<span class="muted">${miss} pour voir ta prochaine séance.</span>`;
  const q = pfTry(p, f, u), n = q.lvPerf[f.k].n, x = pfNext(p, q, f), one = u.m !== 'pdc' && num(u.kg) ? currentE1(q, u.ex) : 0;
  const top = u.m === 'pdc' || !num(u.kg) ? `Environ <b>${n} d’affilée</b> au maximum.` : u.m === 'lest' ? `Soit environ <b>${(q.maxR[u.ex] || {}).n} d’affilée</b> sans lest.` : `Soit <b>${fmt(Math.round(one * 2) / 2)} kg</b> tirés au maximum sur 1 rep.`;
  if (!x) return `${top}<br><span class="muted">${p.program ? 'Ton programme n’a pas ce mouvement cette semaine : PAO s’en servira dès qu’il apparaît.' : 'PAO s’en servira dans ton programme.'}</span>`;
  const same = x.a && x.ax === x.bx && pfRx(x.a) === pfRx(x.b); return `${top}<br>Dans « ${esc(x.t)} » : <b>${pfRx(x.b)}</b>${u.m === 'lest' && x.b.fit ? ` sans lest, car le programme vise ${x.b.fit.was.rMin}-${x.b.fit.was.rMax} reps` : ''}${x.b.neg ? ', puis 2 × 3 négatives' : ''}${x.a && !same ? `<br><span class="muted">Avant : ${x.ax !== x.bx ? esc(EX[x.ax].n) + ', ' : ''}${pfRx(x.a)}</span>` : ''}`;
}
const PF_RPE = [[10, 'À fond, pas une de plus'], [9.5, 'Peut-être une de plus'], [9, 'Encore 1'], [8.5, 'Encore 1 ou 2'], [8, 'Encore 2'], [7.5, 'Encore 2 ou 3'], [7, 'Encore 3'], [6, 'Encore 4']];
function pfDraw(keep) {
  const u = UI.pf, p = P(), f = LADDERS.find(x => x.k === u.k), O = pfOpts(f), c = bwCoef(EX[u.ex]), sh = $('#modal .sheet'), y = keep && sh ? sh.scrollTop : 0, own = equipSet(p), needBw = c && !bwKg(p) && u.m !== 'pdc';
  openModal(`<h2>🎯 ${esc(f.n)} : mon niveau</h2><p class="small muted">Indique ce que tu fais d’habitude sur une série, sans te surestimer. PAO cale tes séances dessus.</p>
    <div class="field"><span>Comment tu les fais</span><div class="pfo">${O.map((o, i) => `<button class="${o.ex === u.ex && o.m === u.m ? 'on' : ''}" data-a="pfVar" data-v="${i}" aria-pressed="${o.ex === u.ex && o.m === u.m}">${esc(o.n)}</button>`).join('')}</div></div>
    ${eqOK(EX[u.ex], own) ? '' : '<p class="tiny" style="color:var(--warn)">Ton matériel ne contient pas ce qu’il faut pour cette variante (Profil → Matériel).</p>'}
    <div class="${u.m === 'pdc' ? '' : 'grid2'}">${u.m === 'pdc' ? '' : `<label class="field"><span>${u.m === 'lest' ? 'Lest (kg)' : 'Aide (kg)'}</span><input inputmode="decimal" data-pf="kg" value="${esc(u.kg == null ? '' : String(u.kg).replace('.', ','))}" placeholder="${u.m === 'lest' ? 'Ex. 10' : 'vide si élastique'}"></label>`}<label class="field"><span>Reps par série${EX[u.ex].uni ? ', par côté' : ''}</span><input inputmode="text" data-pf="reps" value="${esc(u.rt || '')}" placeholder="Ex. 6 ou 6-7"></label></div>
    ${needBw ? '<label class="field"><span>Ton poids de corps (kg)</span><input inputmode="decimal" data-pf="bw" value="' + esc(u.bwt || '') + '"></label>' : ''}
    <label class="field"><span>À la fin de la série, combien tu pourrais encore en faire\u00a0?</span><select data-pf="rpe">${PF_RPE.map(([v, t]) => `<option value="${v}" ${v === u.rpe ? 'selected' : ''}>${t} (RPE ${fmt(v)})</option>`).join('')}</select></label>
    <div class="card pfp" id="pfP" aria-live="polite">${pfPreview()}</div>
    <button class="btn primary block" data-a="pfSave">C’est mon niveau</button><button class="btn ghost block" data-a="closeModal">Annuler</button>`);
  if (y) $('#modal .sheet').scrollTop = y;
}
function pfOpen(k) {
  const p = P(), f = LADDERS.find(x => x.k === k), O = f ? pfOpts(f) : []; if (!O.length) return; const w = (p.lvPerf || {})[k], cur = pfCur(p, f), o = cur || O.find(x => x.m === 'pdc') || O[0], same = w && w.ex === o.ex && w.m === o.m, m = !same && o.m === 'pdc' ? maxRep(p, o.ex) : null;
  UI.pf = { k, ex: o.ex, m: o.m, kg: same ? w.kg : null, reps: same ? w.reps : m ? m.n : null, rt: same ? fmt(w.reps) : m ? String(m.n) : '', rpe: same ? w.rpe : m ? 10 : 9 }; pfDraw();
}
/* « 6-7 », « 6 ou 7 » : on garde le plus petit, pour ne pas viser trop haut */
const pfReps = s => { const l = (String(s).match(/\d+(?:[.,]\d+)?/g) || []).map(x => Math.floor(num(x))).filter(x => x > 0); return l.length ? Math.min(...l) : null; };

/* ================= Où ça apparaît ================= */
const pfTxt = (p, f) => { const w = (p.lvPerf || {})[f.k], cur = pfCur(p, f); if (w && cur && w.ex === cur.ex && w.m === cur.m) return `${fmt(w.reps)} reps${w.kg ? ` ${w.m === 'lest' ? `à +${fmtN(w.kg)} kg` : `avec ${fmtN(w.kg)} kg d’aide`}` : w.m === 'assist' ? ' avec élastique' : ''} à RPE ${fmt(w.rpe)} <span class="dim">· ${fdate(w.d)}</span>`; const m = cur && cur.m === 'pdc' ? maxRep(p, cur.ex) : null; return m ? `${m.n} d’affilée <span class="dim">· ${fdate(m.d)}</span>` : ''; };
const pfRow = (p, f) => { if (!pfOn(p, f)) return ''; const t = pfTxt(p, f); return `<div class="row between pfr"><span class="small">${t || '<span class="muted">Combien tu en fais ?</span>'}</span><button class="btn sm ${t ? '' : 'primary'}" data-a="pfOpen" data-v="${f.k}">🎯 ${t ? 'Modifier' : 'Indiquer'}</button></div>`; };
/* carte de la séance : question posée tant que le nombre n’est pas connu */
const pfAsk = sl => { const p = P(), f = PF_MAIN.includes(sl.ex) && famOf(sl.ex); return !f || sl.fixed || maxRep(p, sl.ex) || (p.lvPerf || {})[f.k] || lastBW(p, sl.ex, bwModeOf(p, EX[sl.ex])) ? '' : `<button class="pfq" data-a="pfOpen" data-v="${f.k}">🎯 Combien tu en fais ?</button>`; };
lvInfo = (base => function (id) { const h = base(id), p = P(), f = famOf(id); return f && pfOn(p, f) ? `<div style="margin-top:12px">${pfRow(p, f)}</div>${h}` : h; })(lvInfo);
lvBar = (base => function (e, ei) { const h = base(e, ei), f = famOf(e.ex); return h && f && pfOn(P(), f) ? h.replace(/<\/div>$/, `<button class="btn sm ghost" data-a="pfOpen" data-v="${f.k}">🎯 Mon niveau</button></div>`) : h; })(lvBar);
Object.assign(A, {
  pfOpen: el => pfOpen(el.dataset.v),
  pfVar: el => { const u = UI.pf, f = LADDERS.find(x => x.k === u.k), o = pfOpts(f)[+el.dataset.v]; if (o.m !== u.m) u.kg = null; Object.assign(u, { ex: o.ex, m: o.m }); pfDraw(1); },
  pfSave: () => {
    const u = UI.pf, p = P(), f = LADDERS.find(x => x.k === u.k), miss = pfMiss(u, p); if (miss) { toast(miss); return; } if (num(u.bw)) setBW(num(u.bw)); pfApply(p, f, u); const s = DB.draft;
    if (s) s.exercises.forEach((e, i) => { if (famOf(e.ex) !== f || e.sets.some(x => x.done) || !(e.ex === u.ex || (f.l.includes(e.ex) && EX[e.ex].p === EX[u.ex].p))) return; const { pr, wk } = sessCtx(); s.exercises[i] = makeSessionEx(pr, wk, s.ti, { ex: u.ex, role: e.role, fixed: e.fixed, ss: e.ss }, p, s.light); }); // séance ouverte : l’exercice pas encore commencé suit
    UI.pf = null; save(); closeModal(); lvRe(); if (s && UI.sessionOpen) renderSession(); toast('C’est noté : tes séances sont calées dessus');
  },
});
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.pf, u = UI.pf; if (!k || !u) return; const v = e.target.value; if (k === 'reps') { u.rt = v; u.reps = pfReps(v); } else if (k === 'rpe') u.rpe = +v; else if (k === 'bw') { u.bwt = v; u.bw = num(v); } else u.kg = num(v); const b = $('#pfP'); if (b) b.innerHTML = pfPreview(); });
FIND.push({ i: '🎯', t: 'Combien je fais de tractions, pompes, dips', s: 'Lestées, assistées, reps et RPE', go: ['tool', { v: 'niveaux' }], w: 'niveau max reps traction lestee assistee elastique pompe dips calibrer trop dur' });
