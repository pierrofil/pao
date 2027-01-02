/* PAO v2.3 — poids du corps dans le 1RM et le tonnage, lesté / assisté, séries qui s’adaptent aux reps notées */
'use strict';

/* Part du poids du corps soulevée.
   BW_RM : utilisée aussi pour le 1RM. Tractions et dips : tout le corps ; pompes : mesures sur plateforme de force (Ebben 2011, Wurm 2010).
   BW_TON : pour le tonnage seulement. Origine dans BW_SRC : mesuré (m), calculé d’après la masse des segments du corps (c : de Leva 1996), choix de l’appli (a).
   0,88 = corps moins jambes sous le genou et pieds, comme McBride 2009 pour squats et sauts sans charge. */
const BW_RM = { tractions: 1, tractions_assist: 1, tractions_sup: 1, tractions_neutre: 1, dips: 1, pompes: 0.64, pompes_inclinees: 0.55, pompes_genoux: 0.49, pompes_hautes: 0.41 };
const BW_GROUPS = [
  ['c', 0.88, 'Corps moins le bas des jambes', ['squat_pdc', 'squat_uni_box', 'pistol', 'squat_swiss', 'squat_chaise', 'fente_appui', 'nordic', 'assis_debout_rapide', 'step_over_box', 'box_montee', 'burpee_simple', 'box_jump', 'box_bas', 'box_jump_assis', 'squat_jump', 'cmj', 'broad_jump', 'drop_jump', 'recep_uni', 'skater', 'saut_uni', 'bounds', 'pistol_libre', 'cossack', 'nordic_inv', 'fente_sautee']],
  ['c', 0.97, 'Corps moins les pieds', ['mollets', 'pogo', 'double_under', 'jumping_jack']],
  ['c', 0.6, 'Tête, buste et bras', ['sit_up', 'hyperext', 'ext_dos_swiss']],
  ['c', 0.33, 'Tête, bras et haut du buste', ['crunch_sol', 'crunch_swiss', 'russian', 'crunch_velo']],
  ['c', 0.4, 'Les deux jambes', ['releves', 't2b', 'releves_genoux', 'genoux_assis', 'releves_sol']],
  ['c', 0.2, 'Une jambe', ['abd_couche']], ['c', 0.25, 'Une jambe et un bras', ['dead_bug', 'bird_dog']], ['c', 0.1, 'Les deux bras', ['ytw']], ['c', 0.03, 'Les pieds', ['tibial']],
  ['m', 0.7, 'Mesuré pieds sur un support de 30 cm', ['pompes_declinees']], ['m', 0.64, 'Comme une pompe', ['pompes_neg', 'pompes_expl', 'pompes_serrees', 'pompes_archer', 'pompes_deficit', 'pompes_epaule']],
  ['a', 1.52, 'Une pompe (64 %) + un relevé avec saut (88 %)', ['burpee_barre', 'burpee_box', 'burpee']],
  ['a', 1, 'Tout le corps suspendu', ['tractions_neg']], ['a', 0.7, 'Varie beaucoup avec l’inclinaison du corps', ['rowing_inverse', 'rowing_table']],
  ['a', 0.88, 'Relevé complet, mains surélevées', ['burpee_haut']], ['a', 0.7, 'Les bras aident', ['squat_appui']], ['a', 0.95, 'Presque tout le corps, estimé', ['hspu', 'hspu_neg']], ['a', 0.7, 'Estimé, varie avec la hauteur de la box', ['pike_box']], ['a', 0.75, 'Estimé', ['rowing_inv_pieds']], ['a', 0.6, 'Estimé', ['pike', 'pompes_trx', 'v_up', 'planche_commando']], ['a', 0.55, 'Estimé', ['pompes_swiss']], ['a', 0.5, 'Estimé', ['pont_fessier', 'pont_uni', 'pont_swiss', 'dips_banc', 'pike_swiss']],
  ['a', 0.45, 'Estimé', ['pike_mains']], ['a', 0.05, 'Un bras', ['planche_epaule']], ['a', 0.4, 'Estimé', ['dips_banc_genoux', 'leg_curl_swiss', 'leg_curl_swiss_uni', 'leg_curl_glisse', 'ab_rollout', 'rollout_swiss', 'genoux_swiss']], ['a', 0.2, 'Estimé', ['pompes_mur']],
];
const BW_TON = {}, BW_SRC = {}; BW_GROUPS.forEach(([src, v, why, l]) => l.forEach(id => { BW_TON[id] = v; BW_SRC[id] = [src, why]; }));
Object.keys(BW_RM).forEach(id => { BW_SRC[id] = /^pompes/.test(id) ? ['m', 'Mesuré sur plateforme de force'] : ['a', 'Tout le corps suspendu']; });
/* part comptée dans le tonnage, sauts compris */
const tonCoef = ex => ex && ex.load === 'poids' && !ex.timed ? BW_RM[ex.id] || BW_TON[ex.id] || 0 : 0;
/* option : ajouter le corps aux exercices déjà chargés où il monte avec la charge (McBride 2009) */
const bwAdd = ex => DB.settings && DB.settings.bwAdd && ['barre', 'halteres', 'kb', 'disque', 'sac', 'medball'].includes(ex.load) && (['squat', 'uni_jambe'].includes(ex.p) || ['wall_ball', 'thruster', 'db_snatch'].includes(ex.id)) ? 0.88 : 0;
const isBW = ex => !!ex && ex.load === 'poids' && !ex.timed && !ex.contacts && !['plyo', 'power', 'bal'].includes(ex.t);
const bwCoef = ex => (isBW(ex) && BW_RM[ex.id]) || 0;
const bwTon = ex => tonCoef(ex);
const canAssist = ex => ['tractions', 'tractions_assist', 'tractions_sup', 'tractions_neutre', 'dips'].includes(ex.id);
const bwKg = (p, e) => num(e && e.bwkg) || num(p.info && p.info.bw) || 0;
const bwModeOf = (p, ex) => (p.bwMode || {})[ex.id] || (ex.id === 'tractions_assist' ? 'assist' : 'pdc');
const bwTxt = kg => kg > 0 ? `+${fmtN(kg)} kg` : kg < 0 ? `aide ${fmtN(-kg)} kg` : 'poids du corps';
const bwShort = kg => kg > 0 ? `+${fmtN(kg)} kg × ` : kg < 0 ? `aide ${fmtN(-kg)} kg × ` : '';
const exTotal = (e, x, ex, p) => { const c = bwCoef(ex), w = bwKg(p, e); return c && w && !(e.bwMode === 'assist' && !x.kg) ? c * w + (x.kg || 0) : 0; }; // élastique d’aide non chiffré : pas de calcul
/* charge qui sert au 1RM : charge notée, ou poids du corps + lest */
const rmKg = (e, x, ex, p) => isBW(ex) ? exTotal(e, x, ex, p) : x.kg;
const rmOK = (ex, p) => ex.t !== 'cond' && ex.load !== 'medball' && (isLoadable(ex, p) || bwCoef(ex) > 0);
const e1Sub = (ex, v, p) => { const c = bwCoef(ex), w = bwKg(p); if (!c) return ''; if (!w) return 'poids du corps compris'; const l = Math.round((v - c * w) * 2) / 2; return l >= 0 ? `poids du corps compris, soit +${fmtN(l)} kg de lest` : `poids du corps compris, soit ${fmtN(-l)} kg d’aide`; };
/* reps possibles avec une charge totale donnée, en gardant la réserve du RPE visé */
function repsAt(one, total, rpe) { if (!(one > 0) || !(total > 0)) return null; let n = 0; while (n < 40 && one / repFactor(n + 1) >= total - 1e-9) n++; return Math.max(1, Math.floor(n - (rpe ? 10 - rpe : 0))); }
const roundLest = kg => Math.round(kg / 1.25) * 1.25;
/* cible d’une série au poids du corps : { kg, reps, over } */
function bwTarget(p, ex, ps, one, mode, tempo, last, fixed) {
  const c = bwCoef(ex), w = bwKg(p), f = tempoFactor(tempo), rpe = ps.rpe || null;
  if (mode !== 'pdc' && c && w && one) {
    let kg = roundLest(loadFor(one, ps.rTarget, rpe || 8) * f - c * w);
    kg = mode === 'lest' ? Math.max(0, kg) : Math.min(0, kg);
    return { kg: kg || null, reps: kg ? ps.rTarget : clamp(repsAt(one * f, c * w, rpe || 8) || ps.rTarget, 1, 30) };
  }
  let reps = null;
  if (last) { // dernière séance au même mode : reps ramenées au RPE visé, +1 si l’objectif était atteint partout
    const a = last.sets[0]; if (a && a.reps > 0) { reps = a.reps + (rpe && a.rpe ? rpe - a.rpe : 0); if (last.sets.every(x => x.trep && x.reps >= x.trep)) reps++; reps = Math.max(1, Math.floor(reps)); if (mode !== 'pdc') return { kg: a.kg || null, reps: Math.min(reps, ps.rMax) }; }
  }
  // 1RM connu et fiable (12 reps ou moins) : il lisse les bons et les mauvais jours, avec +1 si l’objectif était atteint partout
  if (mode === 'pdc' && c && w && one) { const e = repsAt(one * f, c * w, rpe || 8); if (!reps || e <= 12) reps = e + (last && last.sets.every(x => x.trep && x.reps >= x.trep) ? 1 : 0); }
  if (!reps) return { kg: null, reps: ps.rTarget };
  const over = reps > ps.rMax + 1;
  return { kg: null, reps: clamp(reps, 1, fixed ? ps.rMax : 30), over };
}
function lastBW(p, exId, mode, skip) {
  for (let i = (p.sessions || []).length - 1; i >= 0; i--) {
    const s = p.sessions[i]; if (s.id === skip || s.express) continue; const e = s.exercises.find(x => x.ex === exId); if (!e || (e.bwMode || 'pdc') !== mode) continue;
    const sets = e.sets.filter(x => x.type === 'work' && x.done && x.reps > 0); if (sets.length) return { sets };
  }
  return null;
}
/* remplit les séries non faites d’un exercice au poids du corps */
function bwFill(e, p) {
  const ex = EX[e.ex]; if (!isBW(ex) || e.presc.unit) return;
  e.bwMode = e.bwMode || bwModeOf(p, ex); e.bwkg = bwKg(p) || null;
  const t = bwTarget(p, ex, e.presc, currentE1(p, e.ex), e.bwMode, e.tempo, lastBW(p, e.ex, e.bwMode, DB.draft && DB.draft.id), !!e.fixed);
  e.bwLow = false; e.presc.kg = t.kg; e.bwOver = !!t.over;
  e.sets.forEach(x => { if (x.done) return; if (x.type === 'work') { x.kg = t.kg; x.reps = t.reps; x.trep = t.reps; delete x.adj; delete x.adjR; delete x.edited; } });
}
makeSessionEx = (base => function (pr, wk, ti, sl, p, light) {
  const e = base(pr, wk, ti, sl, p, light);
  e.sets.forEach(x => { if (x.type === 'work') x.trep = x.reps; }); // objectif, pour savoir si la série est réussie
  if (isBW(EX[e.ex]) && !e.presc.unit) bwFill(e, p);
  return e;
})(makeSessionEx);

/* ================= Adaptation des séries suivantes ================= */
/* Moins de reps que prévu sans toucher au RPE : les reps manquantes sont retirées de la réserve (10 visées à RPE 8, 6 faites = RPE 10) */
function shortfall(e, x) {
  if (!x.trep || !(x.reps > 0) || e.presc.plyo || e.presc.unit) return; // mètres et secondes : pas de calcul de réserve
  const miss = x.trep - x.reps;
  if (x.rpeSet) return;
  if (x.rpe0 === undefined) x.rpe0 = x.rpe;
  if (x.rpe0) x.rpe = miss > 0 ? Math.min(10, x.rpe0 + miss) : x.rpe0;
}
/* renvoie vrai si une série suivante a changé */
function adaptNext(e, si) {
  const p = P(), ex = EX[e.ex], x = e.sets[si], ps = e.presc;
  if (x && x.done && x.kg > 0 && ex.load === 'medball') e.sets.forEach((y, k) => { if (k > si && !y.done && !y.edited) y.kg = x.kg; });
  if (!x || !x.done || x.type !== 'work' || !(x.reps > 0) || ps.plyo || ps.power || ps.speed) return false;
  shortfall(e, x);
  const later = e.sets.filter((y, k) => k > si && y.type === 'work' && !y.done && !y.edited); if (!later.length) return false;
  const miss = x.trep ? x.trep - x.reps : 0;
  const setR = r => later.forEach(y => { y.adjR = r !== y.trep ? r : null; y.reps = r; y.trep = r; });
  if (['s', 'm'].includes(ps.unit) || ex.timed) { if (x.kg > 0) later.forEach(y => { y.kg = x.kg; }); if (miss > 0) setR(Math.max(5, Math.round(x.reps / 5) * 5)); return true; }
  if (isBW(ex)) {
    const c = bwCoef(ex), w = bwKg(p, e), rpe = x.rpe || (miss > 0 ? 10 : null), goal = ps.rpe || (miss > 0 ? 9 : null);
    if (x.kg && c && w && rpe) { // lesté ou assisté chiffré : on ajuste le lest pour rester dans la zone de reps
      const today = e1rm(c * w + x.kg, x.reps, rpe) / tempoFactor(x.tempo) * tempoFactor(e.tempo);
      let kg = roundLest(loadFor(today, ps.rTarget, goal || 8) - c * w), r = ps.rTarget;
      if (e.bwMode === 'lest' && kg <= 0) { kg = 0; r = clamp(repsAt(today, c * w, goal || 8) || 1, 1, 30); }
      if (e.bwMode === 'assist' && kg > 0) kg = 0;
      later.forEach(y => { const d = Math.round((kg - (y.kg || 0)) * 100) / 100; if (d) y.adj = (y.adj || 0) + d; y.kg = kg || null; y.adjR = r !== y.trep ? r : null; y.reps = r; y.trep = r; });
      return true;
    }
    // poids du corps : on garde le mouvement, on adapte les reps au RPE visé
    if (rpe && goal) { let g = goal, r = Math.max(1, Math.floor(x.reps + g - rpe)); if (r < ps.rMin && g >= 7.5 && g < 9) { g = 9; r = Math.max(1, Math.floor(x.reps + g - rpe)); } // sous la zone de reps : on va plus près de l’effort max pour garder du travail utile
      if (ps.rpe) later.forEach(y => { if (!y.rpeSet) y.rpe = g; });
      e.bwLow = r < ps.rMin; setR(e.fixed ? Math.min(r, ps.rMax) : Math.min(r, 40)); } else if (miss > 0) setR(x.reps);
    return true;
  }
  if (!isLoadable(ex, p)) { const rpe = x.rpe || (miss > 0 ? 10 : null), goal = ps.rpe || 9; if (rpe) setR(Math.max(1, Math.floor(x.reps + goal - rpe))); return true; } // élastiques, haltères absents
  if (ex.t === 'cond') { if (x.kg > 0) later.forEach(y => { y.kg = x.kg; }); if (miss > 0) setR(x.reps); return true; } // stations : on garde la charge, on adapte les reps
  if (!(x.kg > 0)) return false;
  let next = x.rpe && ps.rpe ? autoregNext(x, ps, ex, p, e.tempo) : null;
  if (!next && miss > 0) next = roundLoad(loadFor(e1rm(x.kg, x.reps, 10), ps.rTarget, 9), ex, p); // exercice sans RPE prévu
  if (!next) return false; next = barNext(e, x, next, p);
  later.forEach(y => { const d = Math.round((next - (y.kg || 0)) * 100) / 100; if (d) { y.adj = y.kg ? (y.adj || 0) + d : 0; y.kg = next; } });
  return true;
}
function adjTxt(e, x) {
  const t = [];
  if (x.adj) t.push(`${x.adj > 0 ? '+' : '−'}${fmtN(Math.abs(x.adj))} kg`);
  if (x.adjR) t.push(`objectif ${x.adjR} ${e.presc.unit || 'reps'}`);
  return t.length ? `<span class="adj">↻ adapté à ta série précédente : ${t.join(', ')}</span>` : '';
}
/* met à jour les champs affichés sans redessiner (sinon le bouton touché juste après disparaîtrait) */
function syncSets(ei) {
  const e = DB.draft.exercises[ei];
  e.sets.forEach((x, si) => {
    document.querySelectorAll(`#session [data-set="${ei}.${si}"]`).forEach(i => { if (i !== document.activeElement) i.value = x[i.dataset.k] ?? ''; });
    const b = document.querySelector(`#session [data-bw="${ei}.${si}"]`); if (b && b !== document.activeElement) b.value = x.kg ? Math.abs(x.kg) : '';
    const row = document.querySelector(`#session [data-a="setDone"][data-v="${ei}.${si}"]`); if (row) { const r = row.closest('.srow'), o = r.querySelector('.adj'); if (o) o.remove(); if (!x.done) r.insertAdjacentHTML('beforeend', adjTxt(e, x)); }
  });
}

/* ================= Affichage en séance ================= */
function bwBar(e, ei, p) {
  const ex = EX[e.ex]; if (!isBW(ex) || e.presc.unit) return '';
  const c = bwCoef(ex), w = bwKg(p, e), M = [['pdc', 'Poids du corps'], ['lest', 'Lesté'], ...(canAssist(ex) ? [['assist', 'Assisté']] : [])];
  return `<div class="bwb"><div class="seg">${M.map(([k, l]) => `<button class="${e.bwMode === k ? 'on' : ''}" data-a="bwMode" data-v="${ei}" data-k="${k}">${l}</button>`).join('')}</div>
    ${c ? (w ? `<div class="tiny dim">Poids du corps compté : ${fmtN(Math.round(c * w * 10) / 10)} kg${c < 1 ? ` (${Math.round(c * 100)} % de ${fmtN(w)} kg)` : ''}${e.bwMode === 'assist' ? '. Élastique : laisse l’aide vide.' : ''}</div>` : `<button class="btn sm" data-a="bwAsk">Indiquer mon poids pour calculer le 1RM</button>`) : ''}
    ${e.bwOver && e.bwMode === 'pdc' ? `<div class="tiny" style="color:var(--warn)">Tu dépasses la zone prévue (${e.presc.rMin}-${e.presc.rMax} reps) : passe en « Lesté » pour rester dans l’objectif.</div>` : ''}
    ${e.bwLow && e.bwMode === 'pdc' && canAssist(ex) ? `<div class="tiny" style="color:var(--warn)">Tu es sous la zone prévue (${e.presc.rMin}-${e.presc.rMax} reps) : « Assisté » (élastique ou machine) permet de faire toutes les reps.</div>` : ''}</div>`;
}
function bwCell(e, x, ei, si) {
  if (!isBW(EX[e.ex]) || !e.bwMode || e.bwMode === 'pdc') return '<span class="tiny dim" style="text-align:center">PDC</span>';
  return `<input inputmode="decimal" value="${x.kg ? fmtN(Math.abs(x.kg)) : ''}" placeholder="${e.bwMode === 'lest' ? '+ kg' : 'aide'}" data-bw="${ei}.${si}" aria-label="${e.bwMode === 'lest' ? 'Lest en kg' : 'Aide en kg'}">`;
}
const bwHead = e => !isBW(EX[e.ex]) || !e.bwMode || e.bwMode === 'pdc' ? '' : e.bwMode === 'lest' ? 'Lest kg' : 'Aide kg';
changeTempo = (base => function (e, t) { base(e, t); if (isBW(EX[e.ex])) bwFill(e, P()); })(changeTempo);

/* ================= Poids de corps : saisie et rattrapage de l’historique ================= */
function bwBackfill(p) { // calcule le 1RM des anciennes séances de tractions, dips, pompes
  if (!bwKg(p) || p.bwDone) return; p.e1rm = p.e1rm || {}; p.best = p.best || {};
  const ids = Object.keys(BW_RM).filter(id => !(p.e1rm[id] || []).length && (p.sessions || []).some(s => s.exercises.some(e => e.ex === id)));
  if (ids.length) replayE1(p, ids); p.bwDone = true;
}
function setBW(v) { const p = P(); p.info.bw = v; (p.body = p.body || []).push({ d: todayISO(), weight: v }); p.body.sort((a, b) => a.d.localeCompare(b.d)); bwBackfill(p); if (DB.draft) DB.draft.exercises.forEach(e => { if (isBW(EX[e.ex])) { if (e.sets.some(x => x.done)) e.bwkg = v; else bwFill(e, p); } }); save(); }

/* ================= Tests de départ au poids du corps ================= */
function bwTestCard(id, p) {
  const ex = EX[id], w = bwKg(p), c = currentE1(p, id), m = (UI.bwT || {})[id] || bwModeOf({}, ex);
  return `<div class="card"><div class="row between"><b>${esc(ex.n)}</b>${c ? `<span class="chip acc">1RM ≈ ${fmt(c)} kg</span>` : ''}</div>${c ? `<div class="tiny dim">${e1Sub(ex, c, p)}</div>` : ''}
    ${w ? '' : '<label class="field"><span>Ton poids de corps (kg)</span><input inputmode="decimal" id="bwT-' + id + '"></label>'}
    <div class="seg" style="margin:8px 0">${[['pdc', 'Poids du corps'], ['lest', 'Lesté'], ...(canAssist(ex) ? [['assist', 'Assisté']] : [])].map(([k, l]) => `<button class="${m === k ? 'on' : ''}" data-a="bwTMode" data-v="${id}" data-k="${k}">${l}</button>`).join('')}</div>
    <div class="grid3">${m === 'pdc' ? '' : `<label class="field"><span>${m === 'lest' ? 'Lest (kg)' : 'Aide (kg)'}</span><input inputmode="decimal" data-test="${id}" data-k="kg"></label>`}<label class="field"><span>Reps</span><input inputmode="numeric" data-test="${id}" data-k="reps"></label><label class="field"><span>RPE</span><select data-test="${id}" data-k="rpe">${[10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5, 6].map(x => `<option value="${x}" ${x === 10 ? 'selected' : ''}>${fmt(x)}</option>`).join('')}</select></label></div>
    <button class="btn sm" data-a="saveBwTest" data-v="${id}">Enregistrer</button></div>`;
}
testCard = (base => (id, p) => bwCoef(EX[id]) ? bwTestCard(id, p) : base(id, p))(testCard);
TEST_IDS.splice(3, 0, 'tractions', 'dips', 'pompes');

/* ================= Calculateur 1RM : mode poids du corps ================= */
toolRM = (base => function () {
  const r = UI.rm, p = P(), id = r.bw || '', w = num(r.bwkg) || bwKg(p);
  const top = `<div class="card"><label class="field"><span>Type d’exercice</span><select data-rmbw="1"><option value="">Charge externe (barre, haltère, machine)</option>${['tractions', 'dips', 'pompes', 'pompes_inclinees'].map(k => `<option value="${k}" ${id === k ? 'selected' : ''}>${esc(EX[k].n)} (poids du corps)</option>`).join('')}</select></label></div>`;
  if (!id) return top + base();
  const c = BW_RM[id], kg = num(r.kg) || 0, reps = num(r.reps), rpe = num(r.rpe), tot = c * w + kg, one = w && reps && tot > 0 ? e1rm(tot, reps, rpe || 10) : null;
  const f = (k, l, v, m) => `<label class="field"><span>${l}</span><input inputmode="${m || 'decimal'}" data-f="rm" data-k="${k}" value="${esc(v ?? '')}"></label>`;
  return `${top}<div class="card"><h2>${esc(EX[id].n)}</h2><div class="grid2">${f('bwkg', 'Poids de corps (kg)', r.bwkg ?? (w || ''))}${f('kg', 'Lest (kg), vide = sans', r.kg)}${f('reps', 'Reps', r.reps, 'numeric')}${f('rpe', 'RPE (vide = échec)', r.rpe)}</div>${c < 1 ? `<p class="tiny dim">Tu soulèves environ ${Math.round(c * 100)} % de ton poids (Ebben 2011).</p>` : ''}</div>
    ${one ? `<div class="card"><div class="tiny dim">1RM estimé, poids du corps compris</div><div class="hero-n">${fmt(Math.round(one * 2) / 2)} kg</div><div class="small muted">${Math.round((one - c * w) * 2) / 2 >= 0 ? `soit +${fmt(Math.round((one - c * w) * 2) / 2)} kg de lest sur 1 rep` : ''}</div>
      ${reps + (rpe ? 10 - rpe : 0) > 10 ? '<p class="tiny" style="color:var(--warn)">Au-delà de 10 reps jusqu’à l’échec, l’estimation devient moins précise (Mayhew 2008 ; Reynolds 2006).</p>' : ''}
      <h3 style="margin-top:12px">Lest selon reps et RPE</h3><div style="overflow-x:auto"><table class="t"><tr><th>Reps</th>${[10, 9, 8, 7].map(x => `<th>RPE ${x}</th>`).join('')}</tr>${[1, 2, 3, 4, 5, 6, 8, 10, 12].map(n => `<tr><td><b>${n}</b></td>${[10, 9, 8, 7].map(x => { const l = Math.round((loadFor(one, n, x) - c * w) * 2) / 2; return `<td>${l > 0 ? '+' + fmt(l) : l < 0 ? '−' + fmt(-l) : '0'}</td>`; }).join('')}</tr>`).join('')}</table></div><p class="tiny dim">+ : lest à ajouter, en kg. − : aide nécessaire.</p></div>` : ''}`;
})(toolRM);

Object.assign(A, {
  bwMode: el => { const p = P(), e = DB.draft.exercises[+el.dataset.v]; (p.bwMode = p.bwMode || {})[e.ex] = e.bwMode = el.dataset.k; bwFill(e, p); save(); renderSession(); },
  bwAsk: () => openModal(`<h2>Ton poids de corps</h2><label class="field"><span>Poids (kg)</span><input inputmode="decimal" id="bwIn"></label><p class="tiny dim">Il sert au 1RM et au tonnage des tractions, dips et pompes. Mets-le à jour dans Suivi → Corps.</p><button class="btn primary block" data-a="bwSave">Enregistrer</button>`),
  bwSave: () => { const v = num($('#bwIn').value); if (!(v >= 20 && v <= 300)) { toast('Entre un poids en kg'); return; } setBW(v); closeModal(); render(); if (DB.draft) renderSession(); toast('Poids enregistré'); },
  bwTMode: el => { (UI.bwT = UI.bwT || {})[el.dataset.v] = el.dataset.k; $('#testList').innerHTML = testList(); },
  saveBwTest: el => {
    const id = el.dataset.v, p = P(), ex = EX[id], g = k => { const i = document.querySelector(`[data-test="${id}"][data-k="${k}"]`); return i ? num(i.value) : null; }, m = (UI.bwT || {})[id] || bwModeOf({}, ex);
    const bi = $('#bwT-' + id); if (bi) { const v = num(bi.value); if (!(v >= 20 && v <= 300)) { toast('Indique ton poids de corps'); return; } setBW(v); }
    const reps = g('reps'), kg = g('kg'), rpe = g('rpe'); if (!reps || (m !== 'pdc' && !kg)) { toast(m === 'pdc' ? 'Indique tes reps' : 'Charge et reps nécessaires'); return; }
    const tot = bwCoef(ex) * bwKg(p) + (m === 'lest' ? kg : m === 'assist' ? -kg : 0); if (tot <= 0) { toast('L’aide dépasse ton poids'); return; }
    const v = e1rm(tot, reps, rpe); pushE1(p, id, v, 'test'); if (m === 'pdc' && (!p.best[id] || reps > p.best[id].reps)) p.best[id] = { reps, d: todayISO() };
    save(); render(); toast(`1RM estimé : ${fmt(Math.round(v * 2) / 2)} kg, poids du corps compris`);
  },
});
document.addEventListener('input', e => {
  const d = e.target.dataset;
  if (d.bw) { const [a, b] = d.bw.split('.').map(Number), x = DB.draft.exercises[a], v = num(e.target.value); x.sets[b].kg = v ? (x.bwMode === 'assist' ? -v : v) : null; x.sets[b].edited = true; save(); }
  if (d.set && d.k === 'rpe') { const [a, b] = d.set.split('.').map(Number); DB.draft.exercises[a].sets[b].rpeSet = true; }
});
/* série déjà validée puis corrigée : les suivantes suivent */
document.addEventListener('change', e => {
  const d = e.target.dataset, k = d.set || d.bw;
  if (k && DB.draft) { const [a, b] = k.split('.').map(Number), x = DB.draft.exercises[a]; if (x && x.sets[b] && x.sets[b].done && x.sets[b].type === 'work') { adaptNext(x, b); save(); syncSets(a); } }
  if (d.rmbw) { UI.rm.bw = e.target.value; setTimeout(render, 0); }
  if (d.pf === 'info.bw') { const p = P(); if (bwKg(p)) { bwBackfill(p); save(); } }
});
