/* PAO v2.8 — WOD à deux : mouvements en synchro (chacun fait tout) ou à se partager (moitié chacun) */
'use strict';

/* scheme : 'ladder' = 1, puis 1+2, puis 1+2+3… ; 'rounds' = n tours identiques. redo : tours à refaire (numéros). */
const DUO_BASE = [{
  id: 'sapin', n: 'Sapin de Noël (HYROX à 2)', scheme: 'ladder', rounds: 1, redo: [],
  items: [['devil_press_uni', 2, 'reps', 1], ['box_jump', 4, 'reps', 0], ['fente_oh', 6, 'reps', 1], ['pompes', 8, 'reps', 0], ['squat_goblet', 10, 'reps', 1], ['t2b', 12, 'reps', 0], ['db_snatch', 14, 'reps', 1], ['burpee_barre', 16, 'reps', 0], ['sit_up', 18, 'reps', 1], ['course_pied', 200, 'm', 1], ['rameur', 22, 'cal', 0], ['atr_tenue', 24, 's', 1]].map(([ex, q, u, sync]) => ({ ex, q, u, sync: !!sync, kg: null })),
}];
const duoAll = () => [...(DB.duoWods || []), ...DUO_BASE.filter(b => !(DB.duoWods || []).some(w => w.id === b.id))];
const duoGet = id => JSON.parse(JSON.stringify(duoAll().find(w => w.id === id) || duoAll()[0]));
function duoPut(w) { DB.duoWods = DB.duoWods || []; const i = DB.duoWods.findIndex(x => x.id === w.id); if (i >= 0) DB.duoWods[i] = w; else DB.duoWods.unshift(w); save(); }
/* liste des tours : chaque tour = numéros des mouvements */
function duoRounds(w) {
  const all = w.items.map((_, i) => i), l = w.scheme === 'ladder' ? all.map(k => all.slice(0, k + 1)) : Array.from({ length: Math.max(1, w.rounds || 1) }, () => all.slice());
  return l.flatMap((r, i) => (w.redo || []).includes(i + 1) ? [r, r] : [r]);
}
const duoMine = it => it.sync ? it.q : Math.round(it.q / 2 * 10) / 10;
const duoDB = it => ['halteres', 'kb'].includes(EX[it.ex].load);
const duoKg = (w, it, second) => (second && it.kg2) || (!second && it.kg) || (duoDB(it) ? (second ? w.kg2 : w.kg) || null : null);
/* Équivalent en séries pour la fatigue (choix de l’appli) : 15 reps, 15 cal, 30 s, 200 m d’ergomètre ou 1500 m de course = 1 série */
const duoEq = (it, tot) => tot / (it.u === 's' ? 30 : it.u === 'm' ? (it.ex === 'course_pied' ? 1500 : EX[it.ex].load === 'poids' && /ski|rameur/.test(it.ex) ? 200 : 30) : 15);
/* exercices d’une personne, au format séance. done : liste de tours réellement faits */
function duoExercises(w, done, second, p) {
  return w.items.map((it, i) => {
    const n = done.filter(r => r.includes(i)).length, me = duoMine(it), id = vSub(p, it.ex), ex = EX[id]; if (!n) return null; it = { ...it, ex: id };
    return { ex: id, role: ['core', 'cond', 'plyo', 'power', 'bal'].includes(ex.t) ? ex.t : 'acc', presc: it.u === 'reps' ? {} : { unit: it.u }, eq: Math.round(duoEq(it, n * me) * 10) / 10, bwkg: tonCoef(ex) ? bwKg(p) || null : undefined, sets: Array.from({ length: n }, () => ({ type: 'work', kg: duoKg(w, it, second), reps: me, rpe: null, done: true })) };
  }).filter(Boolean);
}
function duoStats(w, done, second, p) {
  const e = duoExercises(w, done, second, p), s = { exercises: e, name: w.n, d: todayISO(), end: Date.now() }, load = {};
  e.forEach(x => { const ex = EX[x.ex]; ex.m.forEach(m => load[m] = (load[m] || 0) + x.eq); ex.s.forEach(m => load[m] = (load[m] || 0) + x.eq / 2); });
  const ton = x => exTonnage(x, p), bar = e.filter(x => EX[x.ex].load !== 'poids').reduce((a, x) => a + ton(x), 0), bw = e.filter(x => EX[x.ex].load === 'poids').reduce((a, x) => a + ton(x), 0);
  return { s, load, bar, bw, reps: e.filter(x => !x.presc.unit).reduce((a, x) => a + x.sets.reduce((b, y) => b + y.reps, 0), 0), fat: recoveryState({ sessions: [s], cardio: [] }) };
}
const duoN = n => fmtN(Math.round(n * 10) / 10).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const duoU = it => it.u === 'reps' ? '' : ' ' + it.u;

/* ================= Page ================= */
function toolDuo() {
  if (UI.duoEd) return duoEditor();
  const p = P(), w = duoGet(UI.duoId), R = duoRounds(w), st = duoStats(w, R, false, p), now = recoveryState(p), after = Object.fromEntries(Object.keys(MUSCLES).map(m => [m, Math.min(1, now[m] + st.fat[m])]));
  const ks = Object.keys(MUSCLES).filter(m => st.load[m] > 0.05).sort((a, b) => st.load[b] - st.load[a]), mx = Math.max(...ks.map(m => st.load[m]), 1), others = Object.values(DB.profiles).filter(x => x.id !== p.id);
  const last = [...p.sessions].reverse().find(s => s.duo && s.duo.id === w.id), needKg = w.items.some(duoDB);
  UI.duoFat = after;
  return `<div class="card"><h2>👥 WOD à deux</h2><div class="row" style="gap:6px">${duoAll().map(x => `<button class="btn sm ${x.id === w.id ? 'primary' : ''}" data-a="duoPick" data-v="${x.id}">${esc(x.n)}</button>`).join('')}<button class="btn sm" data-a="duoNew">+ Créer</button></div></div>
    <div class="card hl"><div class="row between"><h2>${esc(w.n)}</h2><button class="btn sm" data-a="duoEdit">Modifier</button></div>
      <p class="small muted">${w.scheme === 'ladder' ? `Échelle : le 1er mouvement, puis les 2 premiers, puis les 3 premiers… jusqu’aux ${w.items.length}.` : `${w.rounds} tours de tous les mouvements.`} ${R.length} tours au total${(w.redo || []).length ? ` (tour ${w.redo.join(', ')} fait 2 fois)` : ''}.<br><b>Synchro</b> : chacun fait toutes les reps, ensemble. <b>À se partager</b> : la moitié chacun.</p>
      <div class="grid2">${needKg ? `<label class="field"><span>Mon haltère (kg)</span><input inputmode="decimal" data-duo="kg" value="${w.kg || ''}" placeholder="kg"></label><label class="field"><span>Haltère partenaire (kg)</span><input inputmode="decimal" data-duo="kg2" value="${w.kg2 || ''}" placeholder="kg"></label>` : ''}${bwKg(p) ? '' : '<label class="field"><span>Mon poids (kg)</span><input inputmode="decimal" data-duo="bw" placeholder="kg"></label>'}</div>
      ${others.length ? `<label class="field"><span>Enregistrer aussi pour</span><select data-duo="partner"><option value="">Personne d’autre</option>${others.map(x => `<option value="${x.id}" ${w.partner === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}
      ${DB.duo ? '<button class="btn primary block" data-a="duoResume">Reprendre le WOD en cours</button>' : '<button class="btn primary block" data-a="duoGo">Lancer (décompte 10 s)</button>'}</div>
    <div class="card"><h3>Ma part</h3><div class="grid3" style="text-align:center"><div><div class="hero-n" style="font-size:1.5rem">${duoN(st.reps)}</div><div class="tiny dim">reps</div></div><div><div class="hero-n" style="font-size:1.5rem">${duoN(Math.round(st.bar + st.bw))}</div><div class="tiny dim">kg au total</div></div><div><div class="hero-n" style="font-size:1.5rem">${R.length}</div><div class="tiny dim">tours</div></div></div>
      <p class="tiny dim" style="margin-top:8px">Haltères : ${st.bar ? duoN(Math.round(st.bar)) + ' kg' : 'indique ton poids d’haltère'} · poids du corps : ${bwKg(p) ? duoN(Math.round(st.bw)) + ' kg' : 'indique ton poids'}. Burpee compté comme une pompe + un squat. Course, ergomètre et tenues ne comptent pas dans le tonnage.</p>
      <table class="t"><tr><th>Mouvement</th><th>Tours</th><th>Moi</th></tr>${w.items.map((it, i) => { const n = R.filter(r => r.includes(i)).length; return `<tr data-a="exInfo" data-v="${vSub(p, it.ex)}"><td>${esc(EX[it.ex].n)}${duoLv(p, it.ex)}<div class="tiny" style="color:${it.sync ? 'var(--ok)' : 'var(--c4)'}">${it.sync ? 'Synchro' : 'À se partager'} · ${it.q}${duoU(it)} par tour</div></td><td>${n}</td><td><b>${duoN(n * duoMine(it))}${duoU(it)}</b></td></tr>`; }).join('')}</table></div>
    <div class="card"><h3>Fatigue des muscles juste après</h3><div style="max-width:360px;margin:10px auto 0">${muscleMap(Object.fromEntries(Object.keys(MUSCLES).map(m => [m, lvlOf(REC_L, after[m])[2]]))).replace(/data-a="mpt"/g, 'data-a="duoMus"')}</div><div class="small" id="cap-duo" style="text-align:center;min-height:22px">Touche un muscle pour le détail</div>
      ${ks.map(m => `<div style="margin:8px 0"><div class="row between small"><span><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${lvlOf(REC_L, after[m])[2]};margin-right:8px"></i>${MUSCLES[m]}</span><span class="dim">≈ ${duoN(st.load[m])} séries</span></div><div class="pline"><i style="width:${Math.round(st.load[m] / mx * 100)}%"></i></div></div>`).join('')}
      <p class="tiny dim">${REC_L.slice(0, 4).map(x => `<span style="color:${x[2]}">●</span> ${x[1]}`).join(' · ')}. Fatigue déjà présente comprise. Estimation : 15 reps comptent comme 1 série de muscu (choix de l’appli) ; la charge et l’allure réelles changent beaucoup le ressenti.</p></div>
    <div class="card"><details class="data"><summary>Les ${R.length} tours en détail</summary>${R.map((r, k) => `<div class="exline"><div class="nm">${k + 1}</div><div class="rx" style="text-align:right">${r.map(i => `${w.items[i].q}${duoU(w.items[i])}`).join(' + ')}</div></div>`).join('')}</details>${last ? `<p class="small muted" style="margin-top:10px">Dernière fois : ${tms(last.duo.t)} le ${fdateL(last.d)} (${last.duo.laps.length} tours).</p>` : ''}</div>`;
}
function duoCard() { return DB.duo ? `<div class="card hl"><h2>👥 WOD en cours</h2><p class="small muted">${esc(DB.duo.w.n)} · tour ${DB.duo.i + 1}/${DB.duo.R.length}</p><button class="btn primary block" data-a="duoResume">Reprendre</button></div>` : ''; }

/* ================= Création / modification ================= */
function duoEditor() {
  const w = UI.duoEd, seg = (k, l, cur) => `<div class="seg">${l.map(([v, t]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-a="duoEdSet" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
  return `<div class="card"><h2>${duoAll().some(x => x.id === w.id) ? 'Modifier le WOD' : 'Nouveau WOD à deux'}</h2><label class="field"><span>Nom</span><input data-dued="n" value="${esc(w.n)}"></label>
      <div class="field"><span>Schéma</span>${seg('scheme', [['ladder', 'Échelle 1, 1+2, 1+2+3…'], ['rounds', 'Tours identiques']], w.scheme)}</div>
      <div class="grid2">${w.scheme === 'rounds' ? `<label class="field"><span>Nombre de tours</span><input inputmode="numeric" data-dued="rounds" value="${w.rounds}"></label>` : ''}<label class="field"><span>Tours à faire 2 fois (ex. 4)</span><input inputmode="text" data-dued="redo" value="${(w.redo || []).join(', ')}"></label></div></div>
    ${w.items.map((it, i) => `<div class="card"><div class="row between"><b data-a="duoSwap" data-v="${i}" style="cursor:pointer">${i + 1}. ${esc(EX[it.ex].n)} <span class="tiny dim">changer</span></b><span class="row" style="gap:6px">${i ? `<button class="btn sm ghost" data-a="duoUp" data-v="${i}" aria-label="Monter">▲</button>` : ''}<button class="btn sm ghost" data-a="duoRm" data-v="${i}" aria-label="Retirer">✕</button></span></div>
      <div class="grid3" style="margin-top:8px"><label class="field"><span>Total à 2</span><input inputmode="decimal" data-dued="q" data-i="${i}" value="${it.q}"></label><label class="field"><span>Unité</span><select data-dued="u" data-i="${i}">${['reps', 'm', 'cal', 's'].map(u => `<option ${it.u === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label>${isLoadable(EX[it.ex], P()) ? `<label class="field"><span>Kg (facultatif)</span><input inputmode="decimal" data-dued="kg" data-i="${i}" value="${it.kg || ''}" placeholder="${duoDB(it) ? 'haltère' : 'kg'}"></label>` : '<span></span>'}</div>
      <div class="seg"><button class="${it.sync ? 'on' : ''}" data-a="duoSync" data-i="${i}" data-v="1">Synchro</button><button class="${it.sync ? '' : 'on'}" data-a="duoSync" data-i="${i}" data-v="">À se partager</button></div></div>`).join('')}
    <button class="btn block" data-a="duoAdd">+ Ajouter un mouvement</button><p class="tiny dim">En synchro, le nombre est fait par chacun. À se partager, c’est le total pour vous deux.</p>
    <button class="btn primary block" data-a="duoSaveEd">Enregistrer</button><button class="btn ghost block" data-a="duoCancel">Annuler</button>${(DB.duoWods || []).some(x => x.id === w.id) ? `<button class="btn danger block" data-a="duoDel">${DUO_BASE.some(b => b.id === w.id) ? 'Revenir à la version d’origine' : 'Supprimer ce WOD'}</button>` : ''}`;
}

/* ================= Chrono ================= */
let DUO_IV = null;
const duoEl = () => ((DB.duo.pausedAt || Date.now()) - DB.duo.t0 - DB.duo.paused) / 1000;
function duoOpen() { $('#wod').classList.add('open'); duoDraw(); clearInterval(DUO_IV); DUO_IV = setInterval(duoTick, 250); wakeOn(); }
function duoHide() { clearInterval(DUO_IV); $('#wod').classList.remove('open'); $('#wod').innerHTML = ''; wakeOff(); }
function duoDraw() {
  const H = DB.duo, r = H.R[H.i], pre = duoEl() < 0, lastR = H.i === H.R.length - 1;
  $('#wod').innerHTML = `<div class="wodin ${pre ? 'pre' : 'work'}"><div class="row between"><b>${esc(H.w.n)}</b><span class="row" style="gap:6px"><button class="btn sm ghost" data-a="duoMin">↓ Réduire</button><button class="btn sm ghost" data-a="duoQuit">✕</button></span></div>
    <div class="pline" style="margin:10px 0"><i style="width:${H.i / H.R.length * 100}%"></i></div>
    <div class="row between" style="align-items:flex-end"><div style="text-align:left"><div class="tiny dim">Tour</div><div class="wphase" style="margin:0">${H.i + 1}/${H.R.length}</div></div><div class="hero-n" id="duoTot" style="font-size:2.6rem;font-variant-numeric:tabular-nums"></div></div>
    <div class="list" style="margin-top:12px;text-align:left">${r.map((i, k) => { const it = H.w.items[i], on = H.tick.includes(k), kg = duoKg(H.w, it); return `<button class="it" style="width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);color:inherit;font:inherit;${on ? 'opacity:.4;text-decoration:line-through' : ''}" data-a="duoTick" data-v="${k}"><span><b>${it.q}${duoU(it)}</b> ${esc(EX[it.ex].n)}${duoLv(DB.profiles[H.pid] || P(), it.ex)}${kg ? ` <span class="dim">${fmtN(kg)} kg</span>` : ''}</span><span class="chip ${it.sync ? 'ok' : 'acc'}" style="white-space:nowrap">${it.sync ? 'Synchro' : 'Moi ' + fmtN(duoMine(it)) + duoU(it)}</span></button>`; }).join('')}</div>
    <button class="btn primary block" style="margin-top:14px;padding:20px;font-size:1.15rem" data-a="duoNext" ${pre || H.pausedAt ? 'disabled' : ''}>${lastR ? 'WOD terminé !' : 'Tour terminé'}</button>
    <div class="row" style="justify-content:center;margin-top:12px"><button class="btn sm" data-a="duoPause">${H.pausedAt ? '▶ Reprendre' : '⏸ Pause'}</button>${H.i ? '<button class="btn sm" data-a="duoBack">↶ Tour précédent</button>' : ''}</div></div>`;
  H._pre = pre; duoTick();
}
function duoTick() {
  const H = DB.duo, a = $('#duoTot'); if (!H || !a) { clearInterval(DUO_IV); return; }
  const el = duoEl(); if (el < 0) { const n = Math.ceil(-el); if (n !== H._n && n <= 3) tone(660, 0.12); H._n = n; a.textContent = '−' + n; return; }
  if (H._pre) { tone(990, 0.5); duoDraw(); return; } a.textContent = tms(Math.floor(el));
}
/* tours finis + mouvements cochés du tour en cours */
const duoDone = H => [...H.R.slice(0, H.laps.length), ...(H.laps.length < H.R.length && H.tick.length ? [H.tick.map(k => H.R[H.i][k])] : [])];
function duoEnd() {
  const H = DB.duo, p = DB.profiles[H.pid] || P(); if (!H.pausedAt) H.pausedAt = Date.now(); save(); clearInterval(DUO_IV); $('#wod').classList.remove('open'); UI.duoRPE = null;
  const st = duoStats(H.w, duoDone(H), false, p);
  openModal(`<h2>${H.laps.length === H.R.length ? 'WOD terminé, bravo ! 🎄' : 'WOD arrêté'}</h2><div class="hero-n" style="font-size:2rem">${tms(duoEl())}</div><p class="small muted">${H.laps.length}/${H.R.length} tours · ma part : ${duoN(st.reps)} reps, ${duoN(Math.round(st.bar + st.bw))} kg.</p>
    <details class="data"><summary>Temps par tour</summary><table class="t">${H.laps.map((t, i) => `<tr><td>Tour ${i + 1}</td><td>${tms(t)}</td></tr>`).join('')}</table></details>
    <div class="field"><span>RPE de la séance (0-10)</span><div class="scale s11">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<button data-a="duoRPE" data-v="${i}">${i}</button>`).join('')}</div><span class="tiny dim" id="duoRPEl"></span></div>
    <button class="btn primary block" data-a="duoSave">Enregistrer</button><button class="btn block" data-a="duoBackTo">Revenir au WOD</button><button class="btn ghost block" data-a="duoDrop">Ne pas enregistrer</button>`);
}
const duoRe = () => { const y = scrollY; render(); scrollTo(0, y); };
Object.assign(A, {
  duoPick: el => { UI.duoId = el.dataset.v; duoRe(); },
  duoMus: el => { const m = el.dataset.v, c = $('#cap-duo'); if (c) c.textContent = `${MUSCLES[m]} : ${lvlOf(REC_L, UI.duoFat[m])[1].toLowerCase()}, fatigue estimée ${Math.round(UI.duoFat[m] * 100)} %`; },
  duoNew: () => { UI.duoEd = { id: uid(), n: 'Mon WOD à deux', scheme: 'rounds', rounds: 5, redo: [], items: [{ ex: 'burpee_barre', q: 10, u: 'reps', sync: false, kg: null }] }; render(); scrollTo(0, 0); },
  duoEdit: () => { UI.duoEd = duoGet(UI.duoId); render(); scrollTo(0, 0); },
  duoCancel: () => { UI.duoEd = null; render(); scrollTo(0, 0); },
  duoEdSet: el => { UI.duoEd[el.dataset.k] = el.dataset.v; duoRe(); },
  duoSync: el => { UI.duoEd.items[+el.dataset.i].sync = !!el.dataset.v; duoRe(); },
  duoUp: el => { const l = UI.duoEd.items, i = +el.dataset.v; [l[i - 1], l[i]] = [l[i], l[i - 1]]; duoRe(); },
  duoRm: el => { UI.duoEd.items.splice(+el.dataset.v, 1); duoRe(); },
  duoAdd: () => exPicker('Ajouter un mouvement', id => { const c = COND[id]; UI.duoEd.items.push({ ex: id, q: c && c.m ? 200 : EX[id].timed ? 30 : 10, u: c && c.m ? 'm' : EX[id].timed ? 's' : 'reps', sync: false, kg: null }); closeModal(); render(); }, null, () => closeModal()),
  duoSwap: el => { const i = +el.dataset.v; exPicker('Changer de mouvement', id => { Object.assign(UI.duoEd.items[i], { ex: id, kg: null }); closeModal(); duoRe(); }, null, () => closeModal()); },
  duoSaveEd: () => { const w = UI.duoEd; if (!w.items.length) { toast('Ajoute au moins un mouvement'); return; } duoPut(w); UI.duoId = w.id; UI.duoEd = null; render(); scrollTo(0, 0); toast('WOD enregistré'); },
  duoDel: () => { const id = UI.duoEd.id; confirmBox('Confirmer ? Tes séances déjà faites restent dans l’historique.', () => { DB.duoWods = DB.duoWods.filter(x => x.id !== id); UI.duoEd = null; UI.duoId = null; save(); render(); }, 'Confirmer'); },
  duoGo: () => {
    if (DB.draft || DB.hyx) { toast('Une séance est déjà en cours : termine-la d’abord'); return; }
    const w = duoGet(UI.duoId); DB.duo = { pid: P().id, w, R: duoRounds(w), i: 0, laps: [], tick: [], t0: Date.now() + 10000, paused: 0, pausedAt: null }; save(); tone(1, 0.01); duoOpen();
  },
  duoResume: () => duoOpen(), duoMin: () => { duoHide(); render(); },
  duoTick: el => { const H = DB.duo, k = +el.dataset.v, i = H.tick.indexOf(k); if (i >= 0) H.tick.splice(i, 1); else H.tick.push(k); save(); duoDraw(); },
  duoNext: () => { const H = DB.duo, el = duoEl(); if (el < 0 || H.pausedAt) return; const t = el - H.laps.reduce((a, b) => a + b, 0); if (t < 2) return; H.laps.push(t); H.tick = []; tone(990, 0.3); if (DB.settings.vibrate && navigator.vibrate) navigator.vibrate(200); if (H.laps.length === H.R.length) { duoEnd(); return; } H.i++; save(); duoDraw(); $('#wod').scrollTop = 0; },
  duoBack: () => { const H = DB.duo; H.laps.pop(); H.i--; H.tick = []; save(); duoDraw(); },
  duoPause: () => { const H = DB.duo; if (H.pausedAt) { H.paused += Date.now() - H.pausedAt; H.pausedAt = null; } else H.pausedAt = Date.now(); save(); duoDraw(); },
  duoQuit: () => { const H = DB.duo; if (H.laps.length || H.tick.length) { duoEnd(); return; } DB.duo = null; save(); duoHide(); render(); },
  duoBackTo: () => { const H = DB.duo; if (H.laps.length === H.R.length) H.laps.pop(); H.paused += Date.now() - H.pausedAt; H.pausedAt = null; save(); closeModal(); duoOpen(); },
  duoRPE: el => { UI.duoRPE = +el.dataset.v; document.querySelectorAll('[data-a="duoRPE"]').forEach(b => b.classList.toggle('on', b === el)); $('#duoRPEl').textContent = FOSTER[UI.duoRPE]; },
  duoSave: () => {
    if (UI.duoRPE == null) { toast('Choisis ton RPE'); return; }
    const H = DB.duo, el = duoEl(), end = H.pausedAt || Date.now(), done = duoDone(H), me = DB.profiles[H.pid] || P(), who = [[me, false]]; if (H.w.partner && DB.profiles[H.w.partner]) who.push([DB.profiles[H.w.partner], true]);
    who.forEach(([p, second]) => { const pr = p.program; p.sessions.push({ id: uid(), d: todayISO(), start: end - Math.round(el * 1000), end, name: H.w.n, express: { fmt: 'duo', dur: Math.round(el / 60), laps: H.laps.length }, duo: { id: H.w.id, t: Math.round(el), laps: H.laps.map(Math.round) }, week: pr ? pr.progress.week : '—', fromNext: false, min: Math.max(1, Math.round(el / 60)), srpe: UI.duoRPE, notes: `À deux : ${H.laps.length}/${H.R.length} tours en ${tms(el)}`, exercises: duoExercises(H.w, done, second, p) }); sortSessions(p); });
    DB.duo = null; save(); duoHide(); closeModal(); render(); toast(who.length > 1 ? 'WOD enregistré pour vous deux' : 'WOD enregistré');
  },
  duoDrop: () => { DB.duo = null; save(); duoHide(); closeModal(); render(); },
});
document.addEventListener('change', e => {
  const d = e.target.dataset, v = e.target.value;
  if (d.duo) { if (d.duo === 'bw') { const n = num(v); if (n > 20) setBW(n); save(); } else { const w = duoGet(UI.duoId); w[d.duo] = d.duo === 'partner' ? v || null : num(v) || null; duoPut(w); } setTimeout(duoRe, 0); return; }
  if (d.dued && UI.duoEd) { const w = UI.duoEd, k = d.dued; if (k === 'n') w.n = v.trim() || 'WOD à deux'; else if (k === 'rounds') w.rounds = clamp(Math.round(num(v)) || 1, 1, 50); else if (k === 'redo') w.redo = [...new Set((v.match(/\d+/g) || []).map(Number))]; else { const it = w.items[+d.i]; it[k] = k === 'u' ? v : num(v) || (k === 'q' ? 1 : null); } }
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && DB && DB.duo && $('#wod').classList.contains('open')) wakeOn(); });
