/* PAO v1.7 — recherche, récap et correction des séances, comparaison, apparence, semaine, priorités, archives */
'use strict';

/* ================= Recherche de mouvements (sans accents, par nom, muscle ou famille) ================= */
const deburr = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/œ/g, 'oe');
const SYN = { bench: 'developpe couche', deadlift: 'souleve', sdt: 'souleve', rdl: 'roumain', dc: 'developpe couche', dm: 'developpe militaire', row: 'rowing', lunge: 'fente', pullup: 'traction', curl: 'curl', abdos: 'tronc', abdo: 'tronc', jambes: 'quadriceps', dorsaux: 'dos', pecs: 'pectoraux', ohp: 'developpe militaire', bulgarian: 'bulgare', hspu: 'handstand', chinup: 'chin-up', pushup: 'pompes', pushups: 'pompes' };
function exHay(e) { return deburr(`${e.n} ${PATTERN_LABEL[e.p] || ''} ${e.m.map(m => MUSCLES[m]).join(' ')} ${e.uni ? 'unilateral' : ''}`); }
function exSearch(q, filter) {
  const words = deburr(q).split(/\s+/).filter(Boolean).flatMap(w => SYN[w] ? SYN[w].split(' ') : [w]);
  return Object.values(EX).filter(e => !e.hidden && (!filter || filter(e))).map(e => {
    const hay = exHay(e), n = deburr(e.n);
    if (!words.every(w => hay.includes(w))) return null;
    return { e, s: words.every(w => n.includes(w)) ? (n.startsWith(words[0] || '') ? 0 : 1) : 2 };
  }).filter(Boolean).sort((a, b) => a.s - b.s || a.e.n.localeCompare(b.e.n, 'fr')).map(x => x.e);
}
let PICK = null;
function pickRows(q) {
  const eq = equipSet(P());
  const l = exSearch(q, PICK.filter), top = l.filter(e => eqOK(e, eq)).concat(l.filter(e => !eqOK(e, eq)));
  return top.slice(0, 200).map(e => `<div class="it" data-a="pkGo" data-v="${e.id}" style="cursor:pointer"><div><b>${esc(e.n)}</b><div class="tiny dim">${PATTERN_LABEL[e.p]} · ${e.m.map(m => MUSCLES[m]).join(', ')}${eqOK(e, eq) ? '' : ' · matériel absent de ta salle'}</div></div><span class="btn sm">Choisir</span></div>`).join('') + (top.length > 200 ? `<p class="tiny dim">${top.length - 200} autres résultats : précise ta recherche.</p>` : '') || '<div class="empty">Aucun mouvement trouvé</div>';
}
function exPicker(title, onPick, filter, back) {
  PICK = { onPick, filter, back };
  openModal(`<h2>${esc(title)}</h2><input data-q="pick" type="text" placeholder="Nom ou muscle : bulgare, fessiers, rowing…" autocomplete="off"><div class="list" id="pkList" style="margin-top:8px;min-height:50vh">${pickRows('')}</div><button class="btn block" data-a="pkCancel">Annuler</button>`);
}
const roleOf = ex => ex.t === 'plyo' ? 'plyo' : ex.t === 'power' ? 'power' : ex.t === 'core' ? 'core' : ['bal', 'cond'].includes(ex.t) ? ex.t : 'acc';

/* ================= Tests de départ ================= */
const TEST_IDS = ['squat_barre', 'sdt', 'dc_barre', 'dm_barre', 'rowing_barre', 'hip_thrust', 'squat_avant', 'presse', 'dc_halteres', 'tirage_vert', 'squat_goblet', 'sdt_roumain', 'chest_press', 'tirage_horiz', 'leg_curl'];
function testCard(id, p) {
  const c = currentE1(p, id), li = loadInfo(EX[id], p);
  return `<div class="card"><div class="row between"><b>${esc(EX[id].n)}</b>${c ? `<span class="chip acc">1RM ≈ ${fmt(c)} kg${li.n === 2 ? ' / haltère' : ''}</span>` : ''}</div>
    <div class="tiny dim">${esc(li.long)}${EX[id].uni ? ' · reps par côté' : ''}${eqOK(EX[id], equipSet(p)) ? '' : ' · matériel absent de ta salle active'}</div>
    <div class="grid3"><label class="field"><span>${esc(li.head.replace('kg total', 'Charge totale').replace('kg ×2', 'kg / haltère').replace('kg ×1', 'kg (1 haltère)')) || 'Charge'}</span><input inputmode="decimal" data-test="${id}" data-k="kg"></label><label class="field"><span>Reps</span><input inputmode="numeric" data-test="${id}" data-k="reps"></label><label class="field"><span>RPE</span><select data-test="${id}" data-k="rpe">${[10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5, 6].map(x => `<option value="${x}" ${x === 8 ? 'selected' : ''}>${fmt(x)}</option>`).join('')}</select></label></div>
    <button class="btn sm" data-a="saveTest" data-v="${id}">Enregistrer</button></div>`;
}
function testList() {
  const p = P(), q = (UI.testQ || '').trim();
  if (q) {
    const eq = equipSet(p), r = exSearch(q, e => rmOK(e, p) && e.t !== 'plyo');
    const l = r.filter(e => eqOK(e, eq)).concat(r.filter(e => !eqOK(e, eq)));
    return (l.slice(0, 12).map(e => testCard(e.id, p)).join('') || '<div class="card empty">Aucun mouvement avec charge trouvé</div>') + (l.length > 12 ? `<p class="tiny dim">${l.length - 12} autres résultats : précise ta recherche.</p>` : '');
  }
  const done = Object.keys(p.e1rm || {}).filter(id => EX[id] && p.e1rm[id].length && rmOK(EX[id], p) && !TEST_IDS.includes(id));
  return TEST_IDS.filter(id => eqOK(EX[id], equipSet(p))).map(id => testCard(id, p)).join('') + (done.length ? `<h3 style="margin-top:16px">Autres mouvements déjà mesurés</h3>${done.map(id => testCard(id, p)).join('')}` : '');
}

/* ================= Statistiques d’une séance ================= */
/* Les séances passées se lisent avec tout le matériel : changer de salle ne doit pas changer l’historique */
const fullP = p => Object.assign({}, p, { equip: EQUIP.map(e => e[0]), _full: true });
const kgTxt = x => Math.round(x).toLocaleString('fr-FR') + '\u00a0kg';
function exTonnage(e, p) {
  p = fullP(p);
  const ex = EX[e.ex]; if (!ex) return 0;
  const ps = e.presc || {};
  if (ex.timed || (ps.unit && ps.unit !== 'contacts')) return 0; // secondes, mètres : pas de tonnage
  if (tonCoef(ex) && !isBW(ex)) { const w = tonCoef(ex) * bwKg(p, e); return e.sets.reduce((a, x) => a + (x.done && x.type !== 'warm' && x.reps > 0 ? w * x.reps : 0), 0); } // sauts : chaque contact compte une fois
  if (ex.t === 'plyo') return 0;
  const n = Math.max(1, loadInfo(ex, p).n) * (ex.uni ? 2 : 1);
  if (isBW(ex)) { const w = bwTon(ex) * bwKg(p, e), side = ex.uni ? 2 : 1; return e.sets.reduce((a, x) => a + (x.done && x.type !== 'warm' && x.reps > 0 ? Math.max(0, w + (x.kg || 0)) * x.reps * side : 0), 0); }
  return e.sets.reduce((a, x) => a + (x.done && x.type !== 'warm' && x.kg > 0 && x.reps > 0 ? x.kg * x.reps * n + bwAdd(ex) * bwKg(p, e) * x.reps * (ex.uni ? 2 : 1) : 0), 0);
}
function sessStats(s, p) {
  const r = { ton: 0, sets: 0, reps: 0 };
  s.exercises.forEach(e => {
    r.ton += exTonnage(e, p);
    const timed = (EX[e.ex] && EX[e.ex].timed) || (e.presc && ['s', 'm', 'cal'].includes(e.presc.unit));
    e.sets.forEach(x => { if (!x.done || x.type === 'warm') return; if (x.type === 'work') r.sets++; if (!timed) r.reps += x.reps || 0; });
  });
  return r;
}
const sessKey = s => s.d + '|' + String(s.start || 0).padStart(15, '0');
function sortSessions(p) { p.sessions.sort((a, b) => sessKey(a).localeCompare(sessKey(b))); }
function bestE1(e, p) {
  p = fullP(p);
  const ex = EX[e.ex]; if (!ex || !rmOK(ex, p) || (e.presc && e.presc.unit) || ex.t === 'plyo' || e.ex === 'jump_squat' || (e.presc && e.presc.speed)) return 0;
  return Math.max(0, ...e.sets.filter(x => x.done && x.type === 'work' && rmKg(e, x, ex, p) > 0 && x.reps > 0 && (x.rpe || 10) >= 6 && e1rmReliable(x.reps, x.rpe || 10)).map(x => e1rm(rmKg(e, x, ex, p), x.reps, x.rpe || 10) / tempoFactor(setTempo(e, x))));
}
function sessRecords(s, p) {
  if (s.express) return [];
  const before = p.sessions.filter(x => x.id !== s.id && !x.express && sessKey(x) < sessKey(s)), out = [];
  s.exercises.forEach(e => {
    const v = bestE1(e, p); if (!v) return;
    const old = Math.max(0, ...before.flatMap(x => x.exercises.filter(y => y.ex === e.ex).map(y => bestE1(y, p))), ...((p.e1rm || {})[e.ex] || []).filter(h => h.src !== 'seance' && h.d <= s.d).map(h => h.v));
    if (old && v > old + 0.05) out.push({ ex: e.ex, v, old });
  });
  return out;
}
function setTxt(x, ex, ps, p) {
  p = fullP(p);
  const li = ex ? loadInfo(ex, p) : { n: 0 }, u = uTxt(ps, ex);
  return `${ex && isBW(ex) ? bwShort(x.kg) : x.kg ? (li.n === 2 ? '2×' : '') + fmt(x.kg) + ' kg × ' : ''}${x.reps ?? '?'}${u}${x.rpe ? ' @' + fmt(x.rpe) : ''}${x.kind === 'F' ? ' (échec)' : x.type === 'drop' ? ' (drop)' : x.type === 'rp' ? ' (rest-pause)' : ''}`;
}
const pct = (a, b) => b ? Math.round((a - b) / b * 100) : null;
const pctChip = v => v == null ? '' : `<span class="chip ${v > 0 ? 'ok' : v < 0 ? 'warn' : ''}">${v > 0 ? '+' : ''}${v}\u00a0%</span>`;
function recapHTML(s, p) {
  const st = sessStats(s, p), rec = sessRecords(s, p), BL = blockLabels(s.exercises);
  const prev = p.sessions.filter(x => x.id !== s.id && x.name === s.name && sessKey(x) < sessKey(s)).pop();
  const ps = prev && sessStats(prev, p);
  const vol = loggedVolume([s], s.d, s.d), mus = Object.entries(vol).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const cell = (l, v) => `<div><div class="tiny dim">${l}</div><div class="hero-n" style="font-size:1.25rem">${v}</div></div>`;
  return `<div class="grid3" style="margin:10px 0">${cell('Tonnage', st.ton ? kgTxt(st.ton) : '–')}${cell('Séries', st.sets)}${cell('Reps', st.reps)}${cell('Durée', (s.min || '?') + ' min')}${cell('RPE séance', s.srpe ?? '–')}${cell('Sous tension', (t => t.tot ? (t.est ? '≈ ' : '') + mmss(t.tot) : '–')(sessTUT(s)))}${cell('Charge', s.srpe != null && s.min ? s.srpe * s.min : '–')}</div>
    ${prev ? `<div class="alert info"><span class="ic">⇄</span><div>Même séance le ${fdate(prev.d)} : ${kgTxt(ps.ton)}, ${ps.sets} séries. Tonnage ${pctChip(ps.ton ? pct(st.ton, ps.ton) : null) || 'non comparable'}</div></div>` : ''}
    ${rec.length ? `<h3>🏆 Records de la séance</h3><div class="list">${rec.map(r => `<div class="it"><span>${esc(EX[r.ex].n)}</span><span class="small">1RM estimé ${fmt(Math.round(r.old * 10) / 10)} → <b>${fmt(Math.round(r.v * 10) / 10)} kg</b></span></div>`).join('')}</div>` : ''}
    <h3 style="margin-top:12px">Exercices</h3>${s.exercises.map((e, i) => { const t = exTonnage(e, p), ex = EX[e.ex], d = e.sets.filter(x => x.done && x.type !== 'warm'); return `<div style="margin:8px 0"><div class="row between"><span>${blockBadge(BL[i])}<b>${esc(ex ? ex.n : e.ex)}</b></span>${t ? `<span class="tiny dim">${kgTxt(t)}</span>` : ''}</div><div class="small muted">${d.map(x => setTxt(x, ex, e.presc, p)).join(' · ') || 'non fait'}${ex && ex.uni ? ' <span class="tiny dim">(par côté)</span>' : ''}${(tt => tt.length ? ` <span class="tiny dim">· tempo ${tt.map(tpTxt).join(' puis ')}</span>` : '')([...new Set(d.map(x => setTempo(e, x)).filter(Boolean))])}</div></div>`; }).join('')}
    ${mus.length ? `<h3 style="margin-top:12px">Séries par muscle</h3><div class="row">${mus.map(([m, v]) => `<span class="chip">${MUSCLES[m]} ${fmt(v)}</span>`).join('')}</div>` : ''}
    ${tutHTML(s)}
    ${s.notes ? `<p class="small">📝 ${esc(s.notes)}</p>` : ''}
    <p class="tiny dim">Tonnage = charge × reps, hors échauffement. Deux haltères et les deux côtés sont comptés ; le poids du corps est compté pour les exercices sans charge, selon la part soulevée (tractions et dips 100 %, pompes 64 %, autres : approximation)${num(p.info.bw) ? '' : ' — <b>indique ton poids dans Profil</b>'}. Les élastiques et les exercices au temps ne le sont pas.</p>`;
}

/* Recalcule l’historique des 1RM issus des séances pour les exercices donnés (après correction, ajout ou suppression) */
function replayE1(p, ids) {
  const fp = fullP(p); // partage les mêmes objets e1rm et best
  [...new Set(ids)].forEach(id => {
    if (!EX[id]) return;
    const old = (p.e1rm || {})[id] || [], fixed = [];
    let seen = null;
    old.forEach(h => { if (h.src === 'seance') seen = h.d; else fixed.push(Object.assign({ after: seen === h.d }, h)); });
    const out = p.e1rm[id] = [];
    const push = f => { const { after, ...h } = f; out.push(h); };
    const ss = p.sessions.filter(s => !s.express && s.exercises.some(e => e.ex === id)).sort((a, b) => sessKey(a).localeCompare(sessKey(b)));
    let i = 0;
    ss.forEach(s => {
      while (i < fixed.length && (fixed[i].d < s.d || (fixed[i].d === s.d && !fixed[i].after))) push(fixed[i++]);
      updateE1FromSession(fp, { d: s.d, exercises: s.exercises.filter(e => e.ex === id) });
    });
    while (i < fixed.length) push(fixed[i++]);
    if (!out.length) delete p.e1rm[id];
    // record de reps au poids du corps
    if (!isLoadable(EX[id], fp) && !EX[id].timed) {
      let b = null;
      ss.forEach(s => s.exercises.filter(e => e.ex === id && !(e.presc && (e.presc.unit || e.presc.plyo))).forEach(e => e.sets.forEach(x => { if (x.done && x.type === 'work' && !x.kg && e.bwMode !== 'assist' && x.reps > 0 && (!b || x.reps > b.reps)) b = { reps: x.reps, d: s.d }; })));
      if (b) p.best[id] = b; else delete p.best[id];
    }
  });
}

/* ================= Correction / ajout d’une séance passée ================= */
function editorHTML() {
  const x = UI.se, s = x.s, p = fullP(P());
  return `<h2>${x.isNew ? 'Ajouter une séance oubliée' : 'Corriger la séance'}</h2>
    <label class="field"><span>Nom</span><input type="text" data-se="name" value="${esc(s.name)}"></label>
    <div class="grid3"><label class="field"><span>Date</span><input type="date" data-se="d" max="${todayISO()}" value="${s.d}"></label><label class="field"><span>Durée (min)</span><input inputmode="numeric" data-se="min" value="${s.min ?? ''}"></label><label class="field"><span>RPE séance</span><select data-se="srpe"><option value="">–</option>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<option ${s.srpe === i ? 'selected' : ''}>${i}</option>`).join('')}</select></label></div>
    ${s.exercises.map((e, ei) => { const ex = EX[e.ex], ld = ex && isLoadable(ex, p), li = ex ? loadInfo(ex, p) : { head: '' }, sec = (ex && ex.timed) || (e.presc && e.presc.unit === 's');
      return `<div class="edx"><div class="row between"><b>${esc(ex ? ex.n : e.ex)}</b><button class="btn sm ghost" data-a="seDelEx" data-v="${ei}" aria-label="Retirer l’exercice">✕</button></div>
      <div class="srow hdr"><span>#</span><span>${ld ? li.head : isBW(ex) ? (e.bwMode === 'assist' ? 'Aide kg' : 'Lest kg') : ''}</span><span>${sec ? 'Sec.' : 'Reps'}</span><span>RPE</span><span></span></div>
      ${e.sets.map((t, si) => t.type === 'warm' ? '' : `<div class="srow"><span class="n">${e.sets.slice(0, si + 1).filter(y => y.type !== 'warm').length}</span>${ld ? `<input inputmode="decimal" data-ses="${ei}.${si}" data-k="kg" value="${t.kg ?? ''}" aria-label="Charge">` : isBW(ex) ? `<input inputmode="decimal" data-ses="${ei}.${si}" data-k="kg" value="${t.kg ? Math.abs(t.kg) : ''}" placeholder="PDC" aria-label="${e.bwMode === 'assist' ? 'Aide' : 'Lest'}">` : '<span class="tiny dim" style="text-align:center">PDC</span>'}<input inputmode="numeric" data-ses="${ei}.${si}" data-k="reps" value="${t.reps ?? ''}" aria-label="Reps"><select data-ses="${ei}.${si}" data-k="rpe" aria-label="RPE"><option value="">–</option>${[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(r => `<option value="${r}" ${t.rpe === r ? 'selected' : ''}>${fmt(r)}</option>`).join('')}</select><button class="ck" data-a="seDelSet" data-v="${ei}.${si}" aria-label="Supprimer la série">✕</button></div>`).join('')}
      <div class="row"><button class="btn sm ghost" data-a="seAddSet" data-v="${ei}">+ Série</button>${tempoOK(ex, e.presc) ? `<select data-set2="${ei}" aria-label="Tempo" style="width:auto">${[...new Set(['', ...TEMPOS, e.tempo || ''])].map(t => `<option value="${t}" ${(e.tempo || '') === t ? 'selected' : ''}>Tempo ${tpTxt(t)}</option>`).join('')}</select>` : ''}</div></div>`; }).join('')}
    <button class="btn block" style="margin-top:8px" data-a="seAddEx">+ Ajouter un exercice</button>
    <label class="field"><span>Notes</span><textarea data-se="notes">${esc(s.notes || '')}</textarea></label>
    ${x.canAdvance ? `<label class="chk"><input type="checkbox" data-se="adv" ${x.adv ? 'checked' : ''}> Compter comme la séance prévue (le programme avance)</label>` : ''}
    <p class="tiny dim">Les 1RM estimés, les records et le volume sont recalculés à l’enregistrement.</p>
    <div class="row"><button class="btn" data-a="seCancel">Annuler</button><button class="btn primary" style="flex:1" data-a="seSave">Enregistrer</button></div>`;
}
function openEditor(keep) { const sh = document.querySelector('#modal .sheet'), y = keep && sh ? sh.scrollTop : 0; openModal(editorHTML()); document.querySelector('#modal .sheet').scrollTop = y; }
function pastEx(sl, pr, wk, ti) {
  const e = makeSessionEx(pr, wk, ti, sl, P(), false);
  e.sets = e.sets.filter(x => x.type === 'work').map(x => ({ type: 'work', kg: x.kg, reps: x.reps, rpe: x.rpe, done: true }));
  return e;
}
const FREE_PR = p => ({ goal: 'hypertrophie', level: +p.info.level || 2, public: p.info.public || 'standard', templates: [], plan: [{ w: 0, deload: false, t: 0, label: 'Libre' }] });

/* ================= Historique ================= */
function histItems() {
  const p = P(), f = UI.hf, q = deburr(f.q).trim();
  const from = f.per ? addDaysISO(todayISO(), -f.per) : '';
  const words = q.split(/\s+/).filter(Boolean).flatMap(w => SYN[w] ? SYN[w].split(' ') : [w]);
  const hit = h => words.every(w => h.includes(w));
  const mu = f.t === 'cardio' ? [] : (p.sessions || []).filter(s => s.d >= from && (!q || hit(deburr(s.name + ' ' + (s.notes || ''))) || s.exercises.some(e => EX[e.ex] && hit(exHay(EX[e.ex]))))).map(s => ({ k: 's', d: s.d, s }));
  const ca = f.t === 'muscu' ? [] : (p.cardio || []).filter(c => c.d >= from && (!q || hit(deburr((CARDIO[c.type] || CARDIO.autre).l + ' ' + (c.note || ''))))).map(c => ({ k: 'c', d: c.d, c }));
  return [...mu, ...ca].sort((a, b) => b.d.localeCompare(a.d));
}
function histList() {
  const p = P(), items = histItems(), f = UI.hf;
  if (!items.length) return '<div class="card empty">Rien ne correspond à cette recherche.</div>';
  const ton = items.reduce((a, i) => a + (i.k === 's' ? sessStats(i.s, p).ton : 0), 0), min = items.reduce((a, i) => a + ((i.s || i.c).min || 0), 0);
  const nm = items.filter(i => i.k === 's').length;
  return `<div class="card"><div class="row small">${nm ? `<span class="chip">${nm} muscu</span>` : ''}${items.length - nm ? `<span class="chip">${items.length - nm} autre${items.length - nm > 1 ? 's' : ''}</span>` : ''}<span class="chip">${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')}</span>${ton ? `<span class="chip acc">${kgTxt(ton)} soulevés</span>` : ''}</div>
    <p class="tiny dim" style="margin:8px 0 6px">Touche une ligne pour voir le récap ou corriger.</p><div class="list">${items.slice(0, f.n).map(it => {
    if (it.k === 's') { const st = sessStats(it.s, p); return `<div class="it" data-a="viewSession" data-v="${it.s.id}" style="cursor:pointer"><div><b>${esc(it.s.name)}</b><div class="tiny dim">${fdateL(it.d)} · ${it.s.min || '?'} min · ${st.sets} séries · RPE ${it.s.srpe ?? '?'}</div></div><div style="text-align:right">${st.ton ? `<b class="small">${kgTxt(st.ton)}</b>` : '<span class="tag m">MU</span>'}</div></div>`; }
    const c = it.c, k = CARDIO[c.type] || CARDIO.autre;
    return `<div class="it" data-a="editCardio" data-v="${c.id}" style="cursor:pointer"><div><b>${k.l}</b>${c.src === 'strava' ? ' <span class="tag" style="background:#fc4c02;color:#fff">Strava</span>' : ''}<div class="tiny dim">${fdateL(it.d)} · ${c.min} min${c.dist ? ' · ' + fmt(c.dist) + ' km' : ''}${c.dplus ? ' · ' + fmt(c.dplus) + ' m D+' : ''} · RPE ${c.rpe}${c.rpeEstime ? ' (à vérifier)' : ''}${c.note ? ' · ' + esc(c.note) : ''}</div></div><span class="tag ${k.c}">${k.c.toUpperCase()}</span></div>`;
  }).join('')}</div>${items.length > f.n ? `<button class="btn block" data-a="hfMore">Voir plus (${items.length - f.n})</button>` : ''}</div>`;
}
function tonnageChart(p) {
  const ws = weekStartISO(todayISO()), rows = [];
  for (let i = 11; i >= 0; i--) { const a = addDaysISO(ws, -7 * i), b = addDaysISO(a, 6); rows.push({ a, v: p.sessions.filter(s => s.d >= a && s.d <= b).reduce((t, s) => t + sessStats(s, p).ton, 0) }); }
  const max = Math.max(...rows.map(r => r.v)); if (!max) return '';
  const W = 340, H = 120, B = 18, bw = W / 12;
  return `<div class="card"><h3>Tonnage par semaine</h3><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tonnage des 12 dernières semaines"><line class="grid" x1="0" x2="${W}" y1="${H - B}" y2="${H - B}"/>${rows.map((r, i) => { const h = r.v / max * (H - B - 8); return `<g data-a="pt" data-c="ton" data-t="Semaine du ${esc(fdate(r.a))} : ${kgTxt(r.v)}" style="cursor:pointer"><rect x="${i * bw}" y="0" width="${bw}" height="${H - B}" fill="transparent"/>${h ? `<path d="M${i * bw + 4},${H - B}v${-Math.max(0, h - 4)}q0,-4 4,-4h${bw - 16}q4,0 4,4v${Math.max(0, h - 4)}z" fill="var(--c1)"/>` : ''}</g>`; }).join('')}<text x="2" y="${H - 5}">${fdate(rows[0].a)}</text><text x="${W - 2}" y="${H - 5}" text-anchor="end">cette semaine</text></svg><div class="tiny muted" id="cap-ton" style="text-align:center;min-height:18px">Cette semaine : ${kgTxt(rows[11].v)}. Touche une barre pour le détail.</div></div>`;
}
suiviHist = function () {
  const p = P(), f = UI.hf = UI.hf || { q: '', t: '', per: 0, n: 40 };
  const seg = (k, opts) => `<div class="seg" style="margin-top:8px">${opts.map(([v, l]) => `<button class="${f[k] === v ? 'on' : ''}" data-a="hfSet" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const add = `<div class="grid2" style="margin:12px 0"><button class="btn" data-a="pastNew">+ Séance oubliée</button><button class="btn" data-a="stravaBox">Importer Strava</button></div>`;
  if (!(p.sessions || []).length && !(p.cardio || []).length) return add + '<div class="card empty">Aucune séance enregistrée.</div>';
  return add + tonnageChart(p) + `<div class="card"><input type="text" data-q="hist" placeholder="Rechercher : squat, dos, natation…" value="${esc(f.q)}" autocomplete="off">${seg('t', [['', 'Tout'], ['muscu', 'Muscu'], ['cardio', 'Autres sports']])}${seg('per', [[30, '30 j'], [90, '3 mois'], [365, '1 an'], [0, 'Tout']])}</div><div id="histList">${histList()}</div>`;
};

/* ================= Comparer deux périodes ================= */
function periodStats(p, a, b) {
  const ss = p.sessions.filter(s => s.d >= a && s.d <= b), cs = (p.cardio || []).filter(c => c.d >= a && c.d <= b);
  const r = { n: ss.length, ton: 0, tut: 0, sets: 0, min: 0, nc: cs.length, cmin: 0, km: { course: 0, velo: 0, natation: 0 }, up: 0, e1: {}, vol: loggedVolume(p.sessions, a, b) };
  ss.forEach(s => { const x = sessStats(s, p); r.ton += x.ton; r.tut += sessTUT(s).tot; r.sets += x.sets; r.min += s.min || 0; });
  cs.forEach(c => { r.cmin += c.min || 0; if (c.type in r.km) r.km[c.type] += c.dist || 0; r.up += c.dplus || 0; });
  Object.entries(p.e1rm || {}).forEach(([id, h]) => { const x = h.filter(y => y.d >= a && y.d <= b); if (EX[id] && x.length) r.e1[id] = Math.max(...x.map(y => y.v)); });
  return r;
}
function suiviComp() {
  const p = P(), c = UI.cmp = UI.cmp || {};
  if (!c.b2 || c.p) cmpPreset(c, c.p || 28);
  /* une période commencée avant les premières séances est presque vide : ses % ne veulent rien dire */
  const f0 = firstDay(p), f1 = firstDay(p, 1), short = c.p && c.len < c.p, part = !!f0 && f0 > c.a1, partM = !part && !!f1 && f1 > c.a1;
  const A1 = periodStats(p, c.a1, c.a2), B1 = periodStats(p, c.b1, c.b2);
  const days = (x, y) => Math.round((new Date(y + 'T12:00') - new Date(x + 'T12:00')) / 864e5) + 1, da = days(c.a1, c.a2), db = days(c.b1, c.b2), bad = da < 1 || db < 1;
  const row = (l, x, y, f, k) => x || y ? `<tr><td>${l}</td><td>${f(x)}</td><td>${f(y)}</td><td>${pctChip(x && !part && !(partM && !k) ? pct(y, x) : null)}</td></tr>` : '';
  const n = v => fmt(Math.round(v * 10) / 10), h = v => `${Math.floor(v / 60)} h ${String(Math.round(v % 60)).padStart(2, '0')}`;
  const ids = Object.keys(A1.e1).filter(id => B1.e1[id]).sort((x, y) => EX[x].n.localeCompare(EX[y].n, 'fr'));
  const th = '<tr><th></th><th>Avant</th><th>Maintenant</th><th></th></tr>';
  const dt = (k, l) => `<label class="field"><span>${l}</span><input type="date" data-cmp="${k}" value="${c[k]}"></label>`;
  return `<div class="card"><h3>Comparer deux périodes</h3><div class="seg">${[[28, '4 sem.'], [56, '8 sem.'], [84, '12 sem.'], [182, '6 mois']].map(([v, l]) => `<button class="${c.p === v ? 'on' : ''}" data-a="cmpP" data-v="${v}">${l}</button>`).join('')}</div>
      <details class="data" ${c.p ? '' : 'open'}><summary>Choisir les dates</summary><div class="grid2">${dt('a1', 'Avant : du')}${dt('a2', 'au')}${dt('b1', 'Maintenant : du')}${dt('b2', 'au')}</div></details>
      <p class="tiny dim">${fdate(c.a1)} – ${fdate(c.a2)} contre ${fdate(c.b1)} – ${fdate(c.b2)}${!bad && da !== db ? ' · attention, les deux périodes n’ont pas la même durée' : ''}</p>
      ${bad ? '' : short ? `<div class="alert info"><span class="ic">i</span><div>Ta première séance date du ${fdate(f0)} : PAO compare ${c.len} jours à ${c.len} jours.</div></div>` : part || partM ? `<div class="alert info"><span class="ic">i</span><div>${part ? 'Ta première séance' : 'Ta première séance de muscu'} date du ${fdate(part ? f0 : f1)}, après le début de la période « Avant ». ${part ? 'Pas' : 'Pour la muscu, pas'} de pourcentage : il serait trompeur.</div></div>` : ''}</div>
    ${bad ? '<div class="card empty">La date de fin est avant la date de début.</div>' : !(A1.n + A1.nc + B1.n + B1.nc) ? '<div class="card empty">Aucune séance sur ces périodes.</div>' : `
    <div class="card"><h3>Entraînement</h3><table class="t">${th}${row('Séances muscu', A1.n, B1.n, n)}${row('Tonnage', A1.ton, B1.ton, kgTxt)}${row('Séries', A1.sets, B1.sets, n)}${row('Temps sous tension', A1.tut, B1.tut, mmss)}${row('Temps muscu', A1.min, B1.min, h)}${row('Autres sports', A1.nc, B1.nc, n, 1)}${row('Temps autres sports', A1.cmin, B1.cmin, h, 1)}${['course', 'velo', 'natation'].map(k => row(CARDIO[k].l + ' (km)', A1.km[k], B1.km[k], n, 1)).join('')}${row('Dénivelé D+', A1.up, B1.up, v => Math.round(v) + ' m', 1)}</table></div>
    <div class="card"><h3>1RM estimés (meilleur de la période)</h3>${ids.length ? `<table class="t">${th}${ids.map(id => row(esc(EX[id].n), A1.e1[id], B1.e1[id], v => fmt(v) + ' kg', 1)).join('')}</table>` : '<p class="small muted">Aucun mouvement mesuré sur les deux périodes à la fois.</p>'}</div>
    <div class="card"><h3>Séries par muscle, moyenne par semaine</h3><table class="t">${th}${Object.keys(MUSCLES).map(m => row(MUSCLES[m], A1.vol[m] / da * 7, B1.vol[m] / db * 7, n)).join('')}</table></div>`}`;
}
/* première activité notée (m : muscu seulement) */
const firstDay = (p, m) => [...p.sessions, ...(m ? [] : p.cardio || [])].reduce((a, x) => !a || x.d < a ? x.d : a, '');
/* moins de deux périodes complètes d’historique : on compare deux moitiés égales, 7 jours au moins chacune (choix de l’appli) */
function cmpPreset(c, n) {
  const t = todayISO(), f = firstDay(P()), half = f ? Math.floor((Math.round((new Date(t + 'T12:00') - new Date(f + 'T12:00')) / 864e5) + 1) / 2) : n; c.p = n; c.len = half >= 7 ? Math.min(n, half) : n; n = c.len;
  c.b2 = t; c.b1 = addDaysISO(t, 1 - n); c.a2 = addDaysISO(t, -n); c.a1 = addDaysISO(t, 1 - 2 * n);
}

/* ================= Apparence et affichage ================= */
const ACCENTS = { lime: ['Lime', '#c8f04a', '#4a6800'], bleu: ['Bleu', '#5db4ff', '#1260b5'], orange: ['Orange', '#ff9d4d', '#a84500'], rose: ['Rose', '#ff8fc0', '#b0205f'], violet: ['Violet', '#b9a2ff', '#6141c4'] };
const SIZES = [[14, 'Petit'], [15, 'Normal'], [17, 'Grand'], [19, 'Très grand']];
const HOME_B = { streak: 'Régularité et récupération', custom: 'Mes séances', checkin: 'Check-in bien-être', week: 'Cette semaine' };
const SESS_B = { gear: 'Matériel nécessaire', rtc: 'Boutons repos et tempo', last: 'Performance de la dernière fois', unit: 'Rappel « charge par haltère / barre comprise »', warm: 'Séries d’échauffement', tip: 'Conseils sous le nom de l’exercice' };
const hideHome = k => (DB.settings.homeHide || []).includes(k);
function applyLook() {
  const s = DB.settings, light = s.theme === 'light' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  const a = ACCENTS[s.accent] || ACCENTS.lime, r = document.documentElement;
  r.dataset.theme = light ? 'light' : 'dark';
  r.style.setProperty('--acc', a[light ? 2 : 1]); r.style.setProperty('--acc-ink', light ? '#fff' : '#121608');
  const px = (s.size || 15) + 'px'; r.style.fontSize = px; document.body.style.fontSize = px;
  Object.keys(SESS_B).forEach(k => document.body.classList.toggle('hs-' + k, (s.sessHide || []).includes(k)));
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = light ? '#f3f5f7' : '#0b0d10';
}
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (DB) applyLook(); });
function lookCard() {
  const s = DB.settings, simple = Object.keys(SESS_B).every(k => (s.sessHide || []).includes(k));
  const chk = (list, key, v, l) => `<label class="chk"><input type="checkbox" data-look="${key}" data-k="${v}" ${(s[key] || []).includes(v) ? '' : 'checked'}> ${l}</label>`;
  return `<div class="card"><h3>Apparence</h3>
      <div class="field"><span>Thème</span><div class="seg">${[['dark', 'Sombre'], ['light', 'Clair'], ['auto', 'Comme le téléphone']].map(([v, l]) => `<button class="${(s.theme || 'dark') === v ? 'on' : ''}" data-a="look" data-k="theme" data-v="${v}">${l}</button>`).join('')}</div></div>
      <div class="field"><span>Couleur</span><div class="row">${Object.entries(ACCENTS).map(([k, a]) => `<button class="btn sm ${(s.accent || 'lime') === k ? 'primary' : ''}" data-a="look" data-k="accent" data-v="${k}"><i class="sw" style="background:${a[1]}"></i>${a[0]}</button>`).join('')}</div></div>
      <div class="field"><span>Taille du texte</span><div class="seg">${SIZES.map(([v, l]) => `<button class="${(s.size || 15) === v ? 'on' : ''}" data-a="look" data-k="size" data-v="${v}">${l}</button>`).join('')}</div></div></div>
    <div class="card"><h3>Accueil : blocs affichés</h3>${Object.entries(HOME_B).map(([k, l]) => chk(0, 'homeHide', k, l)).join('')}<p class="tiny dim">La prochaine séance et les alertes restent toujours visibles.</p></div>
    <div class="card"><div class="row between"><h3>Écran de séance</h3></div><div class="seg"><button class="${simple ? 'on' : ''}" data-a="sessMode" data-v="1">Simple</button><button class="${(s.sessHide || []).length ? '' : 'on'}" data-a="sessMode" data-v="0">Complet</button></div>${Object.entries(SESS_B).map(([k, l]) => chk(0, 'sessHide', k, l)).join('')}<p class="tiny dim">Le RPE reste affiché : c’est lui qui ajuste tes charges.</p></div>`;
}

/* ================= Ma semaine : objectifs et jours ================= */
const weekOf = p => p.program || (p.week = p.week || { weekdays: [], cardio: { course: [], natation: [], velo: [] }, mobility: [] });
const cardioK = p => ['course', 'natation', 'velo', ...((p.program && p.program.hyx) || (((regPlan(p) || {}).cardio || {}).hyrox || []).length ? ['hyrox'] : [])];
let weekPeek = p => p.program || p.week || null;
const WK_ROWS = [['weekdays', 'Muscu'], ['course', 'Course'], ['natation', 'Natation'], ['velo', 'Vélo'], ['hyrox', 'Séance HYROX'], ['mobility', 'Mobilité']];
let wkRows = p => WK_ROWS.filter(([k]) => k !== 'hyrox' || cardioK(p).includes('hyrox'));
function wkArr(w, k) { if (k === 'weekdays') return w.weekdays = w.weekdays || []; if (k === 'mobility') return w.mobility = w.mobility || []; w.cardio = w.cardio || {}; return w.cardio[k] = w.cardio[k] || []; }
weeklyGoal = function (p, start) {
  const w = weekPeek(p), cur = w && w.weekdays && w.weekdays.length ? w.weekdays.length : 2;
  const past = (p.goalLog || []).find(g => start && start < g.until); // objectif en vigueur à l’époque : le changer n’efface pas la série passée
  return past ? past.goal : cur;
};
streakInfo = function (p) {
  const ws = weekStartISO(todayISO()), goal = weeklyGoal(p, ws);
  const cnt = a => (p.sessions || []).filter(s => s.d >= a && s.d <= addDaysISO(a, 6)).length, cur = cnt(ws);
  let n = cur >= goal ? 1 : 0, w = addDaysISO(ws, -7), g = 0;
  while (cnt(w) >= weeklyGoal(p, w) && g++ < 520) { n++; w = addDaysISO(w, -7); }
  return { n, cur, goal };
};
function weekModal() {
  const p = P(), x = UI.wk, pr = p.program;
  const nd = x.weekdays.length;
  openModal(`<h2>Mes objectifs de la semaine</h2><p class="small muted">Touche les jours prévus pour chaque activité. Le nombre de jours cochés devient ton objectif.</p>
    ${wkRows(p).map(([k, l]) => `<div class="field"><span><b>${l}</b> : ${x[k].length ? x[k].length + ' séance' + (x[k].length > 1 ? 's' : '') : 'aucune'}</span><div class="days7">${DAYS.map((d, i) => `<button class="wkd ${x[k].includes(i) ? 'on' : ''}" data-a="wkDay" data-k="${k}" data-v="${i}">${d}</button>`).join('')}</div></div>`).join('')}
    ${nd < 2 ? '<p class="tiny" style="color:var(--warn)">L’OMS et l’ACSM recommandent au moins 2 séances de renforcement par semaine.</p>' : ''}
    ${pr && nd && nd !== x.n0 ? `<div class="alert info"><span class="ic">i</span><div>Ton programme contient ${pr.templates.length} séance${pr.templates.length > 1 ? 's' : ''} différente${pr.templates.length > 1 ? 's' : ''}. Si tu enregistres, elles s’enchaînent dans l’ordre sur ${nd} jour${nd > 1 ? 's' : ''} par semaine. Pour des séances pensées pour ${nd} jours, recalcule le programme.</div></div>` : ''}
    <button class="btn primary block" data-a="wkSave" ${nd ? '' : 'disabled'}>Enregistrer</button>${pr && nd && nd !== x.n0 ? '<button class="btn block" style="margin-top:8px" data-a="wkSave" data-v="regen">Enregistrer et recalculer le programme</button>' : ''}<button class="btn block" style="margin-top:8px" data-a="vacNew">🏖 Vacances ou semaine allégée</button><button class="btn ghost block" data-a="closeModal">Annuler</button>`);
}
function weekProgress(p) {
  const w = weekPeek(p); if (!w) return '';
  const a = weekStartISO(todayISO()), b = addDaysISO(a, 6), n = t => (p.cardio || []).filter(c => c.type === t && c.d >= a && c.d <= b).length;
  const r = [['Muscu', p.sessions.filter(s => s.d >= a && s.d <= b).length, (w.weekdays || []).length], ...cardioK(p).map(k => [CARDIO[k].l, n(k), ((w.cardio || {})[k] || []).length]), ['Mobilité', n('mobilite'), (w.mobility || []).length]].filter(x => x[2]);
  return `<div class="row" style="margin:0 0 8px">${r.map(([l, d, g]) => `<span class="chip ${d >= g ? 'ok' : ''}">${l} ${d}/${g}</span>`).join('')}</div>`;
}

/* ================= Programme : ordre, priorités, archives ================= */
const swapKeepSS = (a, i, j) => { const x = a[i], y = a[j], sx = !!x.ss, sy = !!y.ss; a[i] = y; a[j] = x; a[i].ss = sx; a[j].ss = sy; }; // la liaison supersérie reste à sa place
function reEst(pr, ti) { pr.templates[ti].estMin = Math.round(templateMinutes(pr, ti, P(), pr.plan[Math.min(pr.progress.week, pr.weeks) - 1])); }
function orgModal(ti) {
  const p = P(), pr = p.program, t = pr.templates[ti], BL = blockLabels(t.slots); UI.org = ti;
  openModal(`<h2>Organiser : ${esc(t.name)}</h2><p class="tiny dim">≈ ${t.estMin} min · s’applique à toutes les semaines. Place en premier ce qui compte le plus pour toi.</p><div class="list">${t.slots.map((s, i) => `<div class="it"><div>${blockBadge(BL[i])}<b>${esc(EX[s.ex].n)}</b><div class="tiny dim">${ROLE_L[s.role]}</div></div><div class="row" style="flex-wrap:nowrap;gap:4px"><button class="btn sm" data-a="orgMv" data-v="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Monter">▲</button><button class="btn sm" data-a="orgMv" data-v="${i}" data-d="1" ${i < t.slots.length - 1 ? '' : 'disabled'} aria-label="Descendre">▼</button><button class="btn sm danger" data-a="orgDel" data-v="${i}" ${t.slots.length > 1 ? '' : 'disabled'} aria-label="Retirer">✕</button></div></div>`).join('')}</div>
    <button class="btn block" data-a="orgAdd">+ Ajouter un exercice</button><button class="btn primary block" style="margin-top:8px" data-a="closeModal">Terminé</button>`);
}
function addSlot(ti, ex) { const t = P().program.templates[ti]; if (t.slots.some(s => s.ex === ex)) { toast('Déjà dans cette séance'); return false; } if (t.slots.length) t.slots[t.slots.length - 1].ss = false; t.slots.push({ ex, role: roleOf(EX[ex]), locked: true }); reEst(P().program, ti); save(); return true; }
function prioCard(pr, p, wi) {
  const pm = p.prio || [], vol = weeklyVolume(pr, p, wi);
  const direct = m => pr.templates.some(t => t.slots.some(s => EX[s.ex].m.includes(m) && !NOSTR.includes(s.role)));
  return `<div class="card"><div class="row between"><h3>Muscles prioritaires</h3><span class="tiny dim">2 maximum</span></div><div class="row">${Object.entries(MUSCLES).map(([k, l]) => `<button class="btn sm ${pm.includes(k) ? 'primary' : ''}" data-a="prio" data-v="${k}">${l}</button>`).join('')}</div>
    ${pm.map(m => `<div class="small" style="margin-top:8px"><b>${MUSCLES[m]}</b> : ${fmt(vol[m])} séries cette semaine.${direct(m) ? '' : ` Aucun exercice ne le cible directement. <a href="#" data-a="prioAdd" data-v="${m}">En ajouter un</a>`}</div>`).join('')}
    <p class="tiny dim">+1 série sur chaque exercice qui cible ces muscles, hors décharge. Plus de séries par semaine va en moyenne avec plus d’hypertrophie (Schoenfeld 2017). Le chiffre « +1 » est un choix de l’appli, et la séance s’allonge un peu.</p></div>`;
}
function archiveProgram(p, force) {
  const pr = p.program; if (!pr) return;
  if (!force && pr.progress.week === 1 && pr.progress.idx === 0) return; // jamais commencé
  p.archives = (p.archives || []).filter(a => a.id !== pr.id);
  p.archives.unshift(Object.assign(JSON.parse(JSON.stringify(pr)), { archivedAt: todayISO() })); p.archives.length = Math.min(p.archives.length, 12);
}
function archModal() {
  const l = P().archives || [];
  openModal(`<h2>Programmes archivés</h2>${l.length ? l.map(a => `<div class="edx"><b>${esc(GOALS[a.goal].label)}</b><div class="tiny dim">${fdate(a.createdAt)} – ${fdate(a.archivedAt)} · ${a.weeks} semaines · ${a.templates.length} séances · ${a.progress.week > a.weeks ? 'terminé' : 'arrêté semaine ' + a.progress.week}</div><div class="tiny muted" style="margin:4px 0">${a.templates.map(t => esc(t.name)).join(' · ')}</div><div class="row">${a.progress.week <= a.weeks ? `<button class="btn sm" data-a="archGo" data-v="${a.id}">Reprendre</button>` : ''}<button class="btn sm primary" data-a="archGo" data-v="${a.id}" data-k="1">Relancer semaine 1</button><button class="btn sm danger" data-a="archDel" data-v="${a.id}">Supprimer</button></div></div>`).join('') + '<p class="tiny dim">Les charges sont recalculées avec tes 1RM actuels.</p>' : '<div class="empty">Aucun programme archivé. Quand tu remplaces ou supprimes un programme commencé, il est gardé ici.</div>'}<button class="btn block" data-a="closeModal">Fermer</button>`);
}

/* ================= Rappel de sauvegarde ================= */
function backupCard(p) {
  const every = DB.settings.bkEvery ?? 14;
  if (!every || ((p.sessions || []).length + (p.cardio || []).length) < 1 || (DB.settings.bkSnooze || 0) > Date.now()) return '';
  const days = DB.lastBackup ? Math.floor((Date.now() - DB.lastBackup) / 864e5) : null;
  if (days !== null && days < every) return '';
  return `<div class="alert warn"><span class="ic">⤓</span><div>${days === null ? 'Tu n’as encore jamais fait de sauvegarde.' : `Dernière sauvegarde il y a ${days} jours.`} Tes données ne sont que sur cet appareil.<div class="row" style="margin-top:8px"><button class="btn sm primary" data-a="exportAll">Sauvegarder</button><button class="btn sm" data-a="bkLater">Dans 3 jours</button></div></div></div>`;
}

/* ================= Actions ================= */
Object.assign(A, {
  pkGo: el => { const c = PICK; PICK = null; closeModal(); c.onPick(el.dataset.v); },
  pkCancel: () => { const c = PICK; PICK = null; closeModal(); if (c && c.back) c.back(); },
  suiviPick: () => exPicker('Voir les progrès sur…', id => { UI.suiviEx = id; render(); }, e => ((P().e1rm || {})[e.id] || []).length),
  addEx: () => exPicker('Ajouter un exercice', id => A.addExGo({ dataset: { v: id } })),
  csPick: () => exPicker('Ajouter un exercice', id => A.csAdd({ dataset: { v: id } })),
  swapFind: el => { const d = { ...el.dataset }; exPicker('Remplacer par…', id => (d.e != null ? A.swapEx : A.swapSlot)({ dataset: { ...d, v: id } })); },
  exMove: el => { const l = DB.draft.exercises, i = +el.dataset.v, j = i + (+el.dataset.d); if (j < 0 || j >= l.length) return; swapKeepSS(l, i, j); save(); closeModal(); renderSession(); },

  viewSession: el => {
    const p = P(), s = p.sessions.find(x => x.id === el.dataset.v); if (!s) return;
    openModal(`<h2>${esc(s.name)}</h2><p class="small muted" style="margin:4px 0">${fdateL(s.d)}${s.light ? ' · allégée' : ''}</p>${recapHTML(s, p)}<div class="row"><button class="btn danger" data-a="delSession" data-v="${s.id}">Supprimer</button><button class="btn" data-a="seOpen" data-v="${s.id}">Corriger</button><button class="btn primary" style="flex:1" data-a="closeModal">Fermer</button></div>`);
  },
  delSession: el => confirmBox('Supprimer cette séance de l’historique ? Les 1RM estimés sont recalculés sans elle.', () => { const p = P(), s = p.sessions.find(x => x.id === el.dataset.v); if (!s) return; p.sessions = p.sessions.filter(x => x !== s); replayE1(p, s.exercises.map(e => e.ex)); save(); render(); }, 'Supprimer'),
  seOpen: el => { const s = P().sessions.find(x => x.id === el.dataset.v); UI.se = { s: JSON.parse(JSON.stringify(s)) }; UI.se.s.exercises.forEach(e => e.sets = e.sets.filter(x => x.done)); openEditor(); },
  seCancel: () => { UI.se = null; closeModal(); },
  seDelSet: el => { const [a, b] = el.dataset.v.split('.').map(Number); UI.se.s.exercises[a].sets.splice(b, 1); openEditor(true); },
  seAddSet: el => { const e = UI.se.s.exercises[+el.dataset.v], l = e.sets.filter(x => x.type === 'work').pop() || {}; e.sets.push({ type: 'work', kg: l.kg ?? null, reps: l.reps ?? 10, rpe: l.rpe ?? null, done: true }); openEditor(true); },
  seDelEx: el => { UI.se.s.exercises.splice(+el.dataset.v, 1); openEditor(true); },
  seAddEx: () => exPicker('Ajouter un exercice', id => { const p = P(), pr = FREE_PR(p); UI.se.s.exercises.push(pastEx({ ex: id, role: roleOf(EX[id]) }, pr, pr.plan[0], -1)); openEditor(); const sh = document.querySelector('#modal .sheet'); sh.scrollTop = sh.scrollHeight; }, null, () => openEditor()),
  seSave: () => {
    const x = UI.se, s = x.s, p = P();
    if (!s.d || s.d > todayISO()) { toast('Choisis une date passée ou aujourd’hui'); return; }
    s.exercises.forEach(e => { e.sets = e.sets.filter(t => t.type === 'warm' || t.reps > 0); });
    s.exercises = s.exercises.filter(e => e.sets.some(t => t.type !== 'warm'));
    if (!s.exercises.length) { toast('Garde au moins une série'); return; }
    if (x.isNew && !s.min) { toast('Indique la durée'); return; }
    s.exercises[s.exercises.length - 1].ss = false;
    const old = p.sessions.find(y => y.id === s.id);
    if (x.isNew || (old && old.d !== s.d)) s.start = new Date(s.d + 'T12:00:00').getTime();
    p.sessions = p.sessions.filter(y => y.id !== s.id); p.sessions.push(s); sortSessions(p);
    replayE1(p, [...s.exercises, ...(old ? old.exercises : [])].map(e => e.ex));
    const pr = p.program;
    if (x.isNew && x.adv && x.canAdvance && pr) { s.fromNext = true; advanceProg(pr); UI.progWeek = null; }
    UI.se = null; save(); closeModal(); render(); toast(x.isNew ? 'Séance ajoutée' : 'Séance corrigée');
  },
  pastNew: () => {
    const p = P(), pr = p.program && p.program.progress.week <= p.program.weeks ? p.program : null, last = [], seen = new Set();
    [...p.sessions].reverse().forEach(s => { if (!s.express && !seen.has(s.name) && last.length < 5) { seen.add(s.name); last.push(s); } });
    const b = (k, v, l, d) => `<button class="opt" data-a="pastGo" data-k="${k}" data-v="${v}"><b>${esc(l)}</b><small>${esc(d)}</small></button>`;
    openModal(`<h2>Ajouter une séance oubliée</h2><p class="small muted">Pars d’une base, puis corrige les charges, les reps et la date.</p><div class="opts">${pr ? pr.templates.map((t, i) => b('prog', i, t.name, i === pr.progress.idx ? 'Programme · la prochaine prévue' : 'Programme')).join('') : ''}${last.map(s => b('copy', s.id, s.name, 'Copie de la séance du ' + fdate(s.d))).join('')}${b('vide', '', 'Séance vide', 'Ajoute les exercices toi-même')}</div>
      <h3 style="margin-top:14px">Autre sport</h3><div class="row">${['course', 'natation', 'velo', 'mobilite', 'autre'].map(k => `<button class="btn sm" data-a="logCardio" data-v="${k}">${CARDIO[k].l}</button>`).join('')}</div>`);
  },
  pastGo: el => {
    const p = P(), pr = p.program, k = el.dataset.k, v = el.dataset.v;
    const s = { id: uid(), d: addDaysISO(todayISO(), -1), week: '—', ti: -1, name: 'Séance libre', fromNext: false, exercises: [], notes: '', min: null, srpe: null };
    UI.se = { s, isNew: true };
    if (k === 'prog') { const ti = +v, wk = pr.plan[pr.progress.week - 1]; Object.assign(s, { name: pr.templates[ti].name, ti, week: wk.w, min: pr.templates[ti].estMin || null }); s.exercises = weekSlots(pr, wk, ti, p).map(sl => pastEx(sl, pr, wk, ti)); UI.se.canAdvance = UI.se.adv = ti === pr.progress.idx; }
    if (k === 'copy') { const o = p.sessions.find(x => x.id === v); s.name = o.name; s.min = o.min; s.exercises = JSON.parse(JSON.stringify(o.exercises)); s.exercises.forEach(e => e.sets = e.sets.filter(x => x.done && x.type !== 'warm')); }
    openEditor();
  },
  hfSet: el => { const k = el.dataset.k; UI.hf[k] = k === 'per' ? +el.dataset.v : el.dataset.v; UI.hf.n = 40; render(); },
  hfMore: () => { UI.hf.n += 60; $('#histList').innerHTML = histList(); },
  cmpP: el => { cmpPreset(UI.cmp, +el.dataset.v); render(); },

  look: el => { const k = el.dataset.k; DB.settings[k] = k === 'size' ? +el.dataset.v : el.dataset.v; save(); applyLook(); const y = scrollY; render(); scrollTo(0, y); },
  sessMode: el => { DB.settings.sessHide = el.dataset.v === '1' ? Object.keys(SESS_B) : []; save(); applyLook(); render(); },
  weekGoals: () => { const w = regPlan(P()) || {}, c = w.cardio || {}; UI.wk = { weekdays: [...(w.weekdays || [])], course: [...(c.course || [])], natation: [...(c.natation || [])], velo: [...(c.velo || [])], hyrox: [...(c.hyrox || [])], mobility: [...(w.mobility || [])] }; UI.wk.n0 = UI.wk.weekdays.length; weekModal(); },
  wkDay: el => { const a = UI.wk[el.dataset.k], i = +el.dataset.v, n = a.indexOf(i); if (n >= 0) a.splice(n, 1); else a.push(i); a.sort((x, y) => x - y); weekModal(); },
  wkSave: el => {
    const p = P(), g0 = weeklyGoal(p), ws = weekStartISO(todayISO()), w = weekOf(p);
    WK_ROWS.forEach(([k]) => { const a = wkArr(w, k); a.length = 0; a.push(...UI.wk[k]); });
    const log = p.goalLog = p.goalLog || [];
    if (weeklyGoal(p) !== g0 && !(log.length && log[log.length - 1].until === ws)) log.push({ until: ws, goal: g0 });
    if (p.lastWiz) { p.lastWiz.weekdays = [...UI.wk.weekdays]; p.lastWiz.cardio = JSON.parse(JSON.stringify(w.cardio)); p.lastWiz.mobility = [...w.mobility]; }
    save(); closeModal();
    if (el.dataset.v === 'regen') A.regenProgram(); else { render(); toast('Objectifs de la semaine enregistrés'); }
  },

  org: el => orgModal(+el.dataset.v),
  orgMv: el => { const pr = P().program, i = +el.dataset.v, j = i + (+el.dataset.d); swapKeepSS(pr.templates[UI.org].slots, i, j); reEst(pr, UI.org); save(); render(); orgModal(UI.org); },
  orgDel: el => { const pr = P().program, l = pr.templates[UI.org].slots, i = +el.dataset.v; if (i && !l[i].ss) l[i - 1].ss = false; l.splice(i, 1); reEst(pr, UI.org); save(); render(); orgModal(UI.org); },
  orgAdd: () => { const ti = UI.org; exPicker('Ajouter un exercice', id => { addSlot(ti, id); render(); orgModal(ti); }, null, () => orgModal(ti)); },
  prio: el => { const p = P(), l = p.prio = p.prio || [], k = el.dataset.v, i = l.indexOf(k); if (i >= 0) l.splice(i, 1); else { if (l.length >= 2) { toast('2 muscles maximum : retires-en un d’abord'); return; } l.push(k); } p.program.templates.forEach((t, ti) => reEst(p.program, ti)); save(); render(); },
  prioAdd: el => { const m = el.dataset.v; exPicker('Exercice pour : ' + MUSCLES[m], id => { const pr = P().program; openModal(`<h2>Dans quelle séance ?</h2><div class="opts">${pr.templates.map((t, i) => `<button class="opt" data-a="prioPut" data-k="${id}" data-v="${i}"><b>${esc(t.name)}</b><small>≈ ${t.estMin} min aujourd’hui</small></button>`).join('')}</div>`); }, e => e.m.includes(m) && !NOSTR.includes(e.t)); },
  prioPut: el => { const ok = addSlot(+el.dataset.v, el.dataset.k); closeModal(); render(); if (ok) toast('Exercice ajouté'); },
  archives: () => archModal(),
  archGo: el => {
    const p = P(), a = (p.archives || []).find(x => x.id === el.dataset.v); if (!a) return;
    const go = () => { archiveProgram(p); const c = JSON.parse(JSON.stringify(a)); delete c.archivedAt; if (el.dataset.k) { c.id = uid(); c.createdAt = todayISO(); c.progress = { week: 1, idx: 0 }; } else p.archives = p.archives.filter(x => x.id !== a.id); p.program = c; UI.wiz = null; UI.progWeek = null; UI.tab = 'prog'; save(); closeModal(); render(); toast('Programme relancé'); };
    if (p.program) confirmBox('Remplacer le programme en cours ? S’il est commencé, il est gardé dans les archives.', go, 'Remplacer'); else go();
  },
  archDel: el => confirmBox('Supprimer définitivement ce programme archivé ? Tes séances restent dans l’historique.', () => { const p = P(); p.archives = p.archives.filter(x => x.id !== el.dataset.v); save(); archModal(); }, 'Supprimer'),
  bkLater: () => { DB.settings.bkSnooze = Date.now() + 3 * 864e5; save(); render(); },
});

/* ================= Champs ================= */
document.addEventListener('input', e => {
  const el = e.target, d = el.dataset;
  if (d.q === 'pick') $('#pkList').innerHTML = pickRows(el.value);
  if (d.q === 'test') { UI.testQ = el.value; $('#testList').innerHTML = testList(); }
  if (d.q === 'hist') { UI.hf.q = el.value; UI.hf.n = 40; $('#histList').innerHTML = histList(); }
  if (d.se && UI.se) { const s = UI.se.s; if (d.se === 'adv') UI.se.adv = el.checked; else if (d.se === 'min') s.min = num(el.value); else if (d.se === 'srpe') s.srpe = el.value === '' ? null : +el.value; else s[d.se] = el.value; }
  if (d.ses && UI.se) { const [a, b] = d.ses.split('.').map(Number); UI.se.s.exercises[a].sets[b][d.k] = el.value === '' ? null : num(el.value) * (d.k === 'kg' && UI.se.s.exercises[a].bwMode === 'assist' ? -1 : 1); }
});
document.addEventListener('change', e => {
  const el = e.target, d = el.dataset;
  if (d.cmp && el.value) { UI.cmp[d.cmp] = el.value; UI.cmp.p = 0; setTimeout(render, 0); }
  if (d.look) { const l = (DB.settings[d.look] || []).filter(x => x !== d.k); if (!el.checked) l.push(d.k); DB.settings[d.look] = l; save(); applyLook(); setTimeout(() => { const y = scrollY; render(); scrollTo(0, y); }, 0); }
  if (d.bk) { DB.settings.bkEvery = +el.value; save(); }
});
