/* PAO — moteur : estimation du 1RM, prescription, génération de programme, autorégulation */
'use strict';

const round05 = x => Math.round(x * 2) / 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };

/* ---------- 1RM ----------
   Reps « jusqu’à l’échec » = reps faites + RIR (RIR = 10 − RPE, échelle de Zourdos 2016).
   Moyenne Epley/Brzycki jusqu’à 10 reps (identiques à 10), Epley au-delà. */
function repFactor(n) {
  if (n <= 1) return 1;
  const ep = 1 + n / 30;
  if (n <= 10) { const br = 1 / (1.0278 - 0.0278 * n); return (ep + br) / 2; }
  return ep;
}
function e1rm(kg, reps, rpe) {
  if (!(kg > 0) || !(reps > 0)) return null;
  const rir = rpe ? clamp(10 - rpe, 0, 6) : 0;
  return kg * repFactor(reps + rir);
}
function loadFor(oneRM, reps, rpe) {
  if (!(oneRM > 0)) return null;
  const rir = rpe ? clamp(10 - rpe, 0, 6) : 0;
  return oneRM / repFactor(reps + rir);
}
function e1rmReliable(reps, rpe) { return reps + (rpe ? 10 - rpe : 0) <= 12; }

/* ---------- Matériel & charge ---------- */
function equipSet(profile) { const v = typeof vacEq === 'function' ? vacEq(profile) : null; return new Set(v || profile.equip || []); }
function eqOK(ex, set) {
  if (!ex.eq.length) return true;
  return ex.eq.some(opt => opt.every(i => set.has(i)));
}
function loadType(ex, profile) {
  const set = equipSet(profile);
  if (ex.load === 'halteres' && !set.has('halteres') && !set.has('kb')) return 'poids';
  if (ex.load === 'kb' && !set.has('kb')) return 'poids';
  return ex.load;
}
/* Unité de charge d’un exercice : charge saisie = poids d’un haltère, d’une kettlebell, total barre comprise, ou machine */
function implCount(ex) { return ex.custom ? (ex.impl || 2) : (IMPL_ONE.has(ex.id) ? 1 : 2); }
function loadInfo(ex, profile) {
  const lt = loadType(ex, profile);
  if (lt === 'halteres') { const n = implCount(ex); return { lt, n, head: n === 2 ? 'kg ×2' : 'kg ×1', long: n === 2 ? 'Charge = poids d’UN haltère (tu en tiens 2)' : 'Charge = poids de l’haltère (1 seul)', fmt: kg => n === 2 ? `2 × ${fmtN(kg)} kg` : `1 × ${fmtN(kg)} kg` }; }
  if (lt === 'kb') { const n = implCount(ex); return { lt, n, head: n === 2 ? 'KB ×2' : 'KB', long: n === 2 ? 'Charge = poids d’UNE kettlebell (tu en tiens 2)' : 'Charge = poids de la kettlebell', fmt: kg => n === 2 ? `2 KB × ${fmtN(kg)} kg` : `KB ${fmtN(kg)} kg` }; }
  if (lt === 'barre') return { lt, n: 1, head: 'kg total', long: 'Charge totale, barre comprise', fmt: kg => `${fmtN(kg)} kg` };
  if (lt === 'machine') return { lt, n: 1, head: 'kg', long: 'Charge affichée sur la machine ou la poulie', fmt: kg => `${fmtN(kg)} kg` };
  if (lt === 'sled') return { lt, n: 1, head: 'kg', long: 'Charge totale, traîneau compris', fmt: kg => `${fmtN(kg)} kg` };
  if (lt === 'medball') return { lt, n: 1, head: 'kg', long: 'Charge = poids du ballon', fmt: kg => `ballon ${fmtN(kg)} kg` };
  if (lt === 'disque' || lt === 'sac') return { lt, n: 1, head: 'kg', long: lt === 'sac' ? 'Charge = poids du sac' : 'Charge = poids du ou des disques sur le dos', fmt: kg => `${fmtN(kg)} kg` };
  return { lt, n: 0, head: '', long: '', fmt: kg => isBW(ex) ? bwTxt(kg) : `${fmtN(kg)} kg` };
}
/* ballons disponibles : wall balls (souples) et médecine-balls ; valeurs par défaut */
const BALLS_DEF = { wb: [3, 4, 6, 9, 12], med: [6, 9, 12, 15, 20, 30, 40] };
const ballList = (profile, k) => { const l = (profile.plates || {})[k]; return l && l.length ? l : BALLS_DEF[k]; };
/* wall ball : wall balls ; lancers au mur : les deux ; slams et portés : médecine-balls */
function ballsFor(ex, profile) { return ex.id === 'wall_ball' ? ballList(profile, 'wb') : ['mb_chest', 'mb_rot'].includes(ex.id) ? [...new Set([...ballList(profile, 'wb'), ...ballList(profile, 'med')])].sort((a, b) => a - b) : ballList(profile, 'med'); }
const nearestBall = (kg, ex, profile) => ballsFor(ex, profile).reduce((a, b) => Math.abs(b - kg) < Math.abs(a - kg) ? b : a);
function isLoadable(ex, profile) {
  const lt = loadType(ex, profile);
  return lt === 'barre' || lt === 'halteres' || lt === 'machine' || lt === 'kb' || lt === 'sled' || lt === 'disque' || lt === 'sac' || lt === 'medball';
}
function stepFor(lt, profile) {
  const pl = profile.plates || {};
  if (lt === 'barre') return 2 * Math.min(...(pl.list || [1.25]));
  if (lt === 'halteres') return pl.db || 2;
  if (lt === 'kb') return 4;
  if (lt === 'machine') return pl.machine || 5;
  if (lt === 'sled' || lt === 'disque' || lt === 'sac') return 5;
  return 1;
}
function roundLoad(kg, ex, profile) {
  if (!(kg > 0)) return null;
  const lt = loadType(ex, profile);
  const st = stepFor(lt, profile);
  let r = Math.round(kg / st) * st;
  if (lt === 'medball') return nearestBall(kg, ex, profile);
  if (lt === 'barre') r = Math.max(r, (profile.plates && profile.plates.bar) || 20);
  return Math.round(r * 100) / 100;
}

/* ---------- 1RM courant d’un exercice ---------- */
function currentE1(profile, exId) {
  const h = (profile.e1rm || {})[exId];
  if (!h || !h.length) return null;
  return h[h.length - 1].v;
}
function pushE1(profile, exId, v, src, date) {
  profile.e1rm = profile.e1rm || {};
  const h = profile.e1rm[exId] = profile.e1rm[exId] || [];
  h.push({ d: date || todayISO(), v: Math.round(v * 10) / 10, src });
}

/* ---------- Sélection d’exercice ---------- */
function allowedEx(id, profile, opts, used) {
  const ex = EX[id];
  if (!ex || used.has(id)) return false;
  if (typeof EASY !== 'undefined' && EASY.has(id)) return false; // variantes faciles : seulement par « Mes niveaux »
  if (ex.man) return false; // variantes ajoutées en v3.27 : au choix de la personne seulement
  if (ex.lvl > opts.level) return false;
  if (!eqOK(ex, equipSet(profile))) return false;
  return true;
}
function pickExercise(slotKey, profile, opts, used) {
  const list = SLOTS[slotKey] || [];
  const careful = opts.public === 'senior' || opts.public === 'sante';
  if (careful) {
    const s = list.find(id => allowedEx(id, profile, opts, used) && EX[id].senior);
    if (s) return s;
  }
  return list.find(id => allowedEx(id, profile, opts, used)) || null;
}

/* ---------- Choix de la répartition ---------- */
/* Séances des sports d’endurance : unilatéral en exercice principal (Rønnestad 2010 : presse à une jambe,
   flexion de hanche à une jambe, mollets à côté du demi-squat), accessoires selon les sports pratiqués */
function sportTemplates(o) {
  const sp = o.sports && o.sports.length ? o.sports : ['course'];
  const run = sp.includes('course'), bike = sp.includes('velo'), swim = sp.includes('natation');
  // ordre pensé pour les superséries : chaque exercice lourd est suivi d’un exercice léger fait pendant sa récup
  const A = { key: 'SP_A', name: 'Force bas du corps', slots: [['plyoRun', 'plyo'], ['squatSp', 'main'], [run ? 'calfUni' : 'calfSol', 'acc'], ['uniSpA', 'main2'], [run ? 'copen' : 'coreB', 'core'], ['hingeUni', 'sec'], ['pullHUni', 'sec']] };
  const B = { key: 'SP_B', name: 'Chaîne postérieure & unilatéral', slots: [['plyoRun2', 'plyo'], ['hingeSp', 'main'], [run ? 'tibial' : 'calfUni', 'acc'], ['uniSpB', 'main2'], [run || bike ? 'hipFlex' : 'abd', 'acc'], ['pullVA', 'sec'], ['coreA', 'core']] };
  const C = { key: 'SP_C', name: 'Unilatéral & haut du corps', slots: [['plyoRun', 'plyo'], ['uniSpC', 'main2'], ['abd', 'acc'], ['pushHA', 'main'], ['carry', 'core'], ['pushVUni', 'sec'], ['hingeUni2', 'sec']] };
  if (o.days < 3) A.slots.push(['pushHA', 'sec', true]); // la séance C porte la poussée : sans elle, on la met en A
  if (swim) { A.slots.push(['rotExt', 'acc']); B.slots.splice(6, 0, ['pullover', 'acc']); C.slots.push(['rotExt', 'acc']); }
  return [A, B, C].slice(0, Math.min(3, Math.max(1, o.days)));
}

/* HYROX : force lourde + stations, course à part (Brandt 2025 : l’endurance prime, la force doit suffire pour les charges de course) */
function hyroxTemplates(o) {
  const A = { key: 'HX_A', name: 'Jambes & traîneau', slots: [['plyoL2', 'plyo'], ['squatSp', 'main'], ['hyxPush', 'cond'], ['pullHA', 'sec'], ['pushVUni', 'sec'], ['hyxLunge', 'cond'], ['coreA', 'core']] };
  const B = { key: 'HX_B', name: 'Chaîne postérieure & tirage', slots: [['hingeSp', 'main'], ['hyxPull', 'cond'], ['pushHA', 'sec', true], ['pullVA', 'sec'], ['hyxSki', 'cond'], ['hyxCarry', 'cond']] };
  const C = { key: 'HX_C', name: 'Unilatéral & endurance de force', slots: [['uniSpA', 'main2'], ['hyxWall', 'cond'], ['pullHB', 'sec'], ['hingeUni', 'sec'], ['hyxRow', 'cond'], ['coreB', 'core']] };
  if (o.days < 2) A.slots.splice(3, 0, ['pushHA', 'sec', true], ['hingeB', 'sec', true]);
  return [A, B, C].slice(0, Math.min(3, Math.max(1, o.days)));
}
function chooseSplit(o) {
  const fbSeq = ['FB_A', 'FB_B', 'FB_C', 'FB_A', 'FB_B', 'FB_C'];
  const fullBody = o.days <= 3 || o.public !== 'standard' || o.goal === 'sante' || (o.level === 1 && o.days <= 4);
  if (fullBody) return fbSeq.slice(0, o.days);
  if (o.days === 4) return ['U1', 'L1', 'U2', 'L2'];
  if (o.days === 5) return ['U1', 'L1', 'PUSH', 'PULL', 'LEGS'];
  return ['PUSH', 'PULL', 'LEGS', 'PUSH2', 'PULL2', 'LEGS2'];
}

/* ---------- Durée estimée d’un emplacement (minutes) ---------- */
function slotMinutes(slot, presc) {
  const p = presc || { sets: 3, rest: 90 };
  const cd = slot.role === 'cond' && COND[slot.ex];
  const work = cd ? p.rTarget * (cd.m ? cd.spu : cd.r ? 3 : 1) / 60 : slot.role === 'core' || slot.role === 'plyo' ? 0.5 : p.tempo ? 0.25 + p.rTarget * tpSec(p.tempo) / 60 : 0.75;
  let m = p.sets * (work + p.rest / 60) + 1.5;
  if (slot.role === 'main') m += 4; // échauffement spécifique
  return m;
}

/* ---------- Durée d’une séance type ---------- */
function templateMinutes(prog, ti, profile, wk) {
  wk = wk || prog.plan[0];
  const slots = weekSlots(prog, wk, ti, profile);
  return 8 + slots.reduce((sum, sl, i) => {
    const ps = prescribe(prog, wk, ti, sl, profile);
    let m = slotMinutes(sl, ps);
    if (sl.ss && slots[i + 1]) m -= ps.sets * (ps.rest / 60) * 0.85; // supersérie : on enchaîne sans récupérer
    return sum + m;
  }, 0);
}
function pairSupersets(t, fill) {
  // relie deux à deux les secondaires consécutifs, puis accessoires/gainage consécutifs (Iversen 2021 : les superséries réduisent le temps à volume égal)
  for (let i = 0; i < t.slots.length - 1; i++) {
    const a = t.slots[i], b = t.slots[i + 1];
    const light = r => r === 'acc' || r === 'core';
    const heavy = r => r === 'main' || r === 'main2' || r === 'sec';
    const ok = (a.role === 'sec' && b.role === 'sec') || (light(a.role) && light(b.role)) || (fill && heavy(a.role) && light(b.role));
    if (ok && !a.ss && !(i > 0 && t.slots[i - 1].ss)) { a.ss = true; i++; }
  }
}

/* Grands groupes musculaires : l’ACSM recommande de tous les travailler chaque semaine */
const BIG_M = ['pec', 'dos', 'quad', 'isch', 'fess'];
const isStrength = s => !NOSTR.includes(s.role);
function missingMuscles(prog) { const has = new Set(prog.templates.flatMap(t => t.slots.filter(s => isStrength(s) && EX[s.ex]).flatMap(s => EX[s.ex].m))); return BIG_M.filter(m => !has.has(m)); }
/* vrai si cet exercice est le seul du programme à cibler un grand groupe : on ne le retire pas pour gagner du temps */
function soleMuscle(prog, slot) {
  if (!isStrength(slot)) return false;
  const others = new Set(prog.templates.flatMap(t => t.slots.filter(s => s !== slot && isStrength(s)).flatMap(s => EX[s.ex].m)));
  return EX[slot.ex].m.some(m => BIG_M.includes(m) && !others.has(m));
}

/* ---------- Génération du programme ---------- */
function generateProgram(profile, o) {
  const goal = GOALS[o.goal];
  const wantPlyo = (goal.plyo || o.plyo) && o.public !== 'sante';
  const wantPower = goal.power && o.public === 'standard';
  const defs = goal.hyrox ? hyroxTemplates(o) : goal.run && o.public === 'standard' ? sportTemplates(o) : chooseSplit(o).map(k => ({ key: k, name: SPLITS[k].name, slots: SPLITS[k].slots }));
  const prog = {
    id: uid(), createdAt: todayISO(), goal: o.goal, level: o.level, public: o.public, days: o.days,
    weekdays: o.weekdays || [], duration: o.duration, periodization: o.periodization,
    weeks: o.weeks, deloadEvery: o.deloadEvery, plyo: wantPlyo, cardio: o.cardio || {}, mobility: o.mobility || [],
    templates: [], progress: { week: 1, idx: 0 }, engine: 2, sports: o.sports || [],
  };
  if (goal.hyrox) prog.hyx = { cat: (o.hyx || {}).cat || 'mo', duo: !!(o.hyx || {}).duo, race: (o.hyx || {}).race || null };
  defs.forEach((def, ti) => {
    const k = def.key;
    const used = new Set();
    const slots = [];
    def.slots.forEach(([slotKey, role, keep]) => {
      if (role === 'plyo') {
        if (!wantPlyo && o.public !== 'senior') return;
        if (o.public === 'senior') { if (used.has('assis_debout_rapide') || slots.some(s => s.ex === 'assis_debout_rapide')) return; const id = pickExercise('powerSenior', profile, o, used); if (id) { used.add(id); slots.push({ ex: id, role: 'power', slot: 'powerSenior' }); } return; }
        const key = goal.run && !slotKey.startsWith('plyoRun') ? (slotKey === 'plyoL2' ? 'plyoRun2' : 'plyoRun') : slotKey;
        const id = pickExercise(key, profile, o, used); if (id) { used.add(id); slots.push({ ex: id, role: 'plyo', slot: key }); }
        return;
      }
      if (role === 'power') { if (!wantPower) return; }
      const id = pickExercise(slotKey, profile, o, used);
      if (id) { used.add(id); slots.push(Object.assign({ ex: id, role, slot: slotKey }, keep ? { keep: true } : {})); }
    });
    if (o.public === 'senior' && (k.startsWith('FB') || k.startsWith('L') || k.startsWith('SP'))) {
      const id = pickExercise('bal', profile, o, used); if (id) { used.add(id); slots.push({ ex: id, role: 'bal', slot: 'bal' }); }
    }
    const tpl = { key: k, name: def.name, slots };
    if (o.supersets || (goal.run && o.supersets !== false)) pairSupersets(tpl, !!goal.run);
    prog.templates.push(tpl);
  });
  prog.plan = buildPlan(prog);
  // ajustement à la durée de séance : on retire d’abord les accessoires (en gardant l’unilatéral le plus longtemps)
  const refWeeks = repWeeks(prog);
  prog.templates.forEach((t, ti) => {
    const order = ['acc', 'bal', 'core', 'sec', 'power', 'plyo', 'cond'].filter(r => !(goal.plyo && r === 'plyo'));
    const total = () => Math.max(...refWeeks.map(w => templateMinutes(prog, ti, profile, w)));
    let guard = 0;
    while (total() > o.duration && guard++ < 20) {
      let removed = false;
      for (const r of order) {
        const cand = t.slots.map((s, i) => s.role === r && !s.keep && !soleMuscle(prog, s) ? i : -1).filter(i => i >= 0);
        const nonUni = cand.filter(i => !EX[t.slots[i].ex].uni);
        const idx = nonUni.length ? nonUni[nonUni.length - 1] : cand.length ? cand[cand.length - 1] : -1;
        if (idx >= 0 && !(r === 'sec' && t.slots.filter(s => s.role === 'sec').length <= 1)) { if (idx > 0 && t.slots[idx - 1].ss) t.slots[idx - 1].ss = !!t.slots[idx].ss && false; t.slots.splice(idx, 1); removed = true; break; }
      }
      if (!removed) break;
    }
    t.estMin = Math.round(total());
  });
  return prog;
}

/* ---------- Plan des semaines ----------
   Par phases : séquence volume → force → puissance (Bompa 2022 ; Haff & Triplett 2016), une décharge entre deux phases.
   Linéaire et ondulatoire : progression sur tout le programme ; la pliométrie n’arrive qu’après le premier tiers
   (force avant puissance : Suchomel 2018), d’abord à faible intensité. */
function plyoFromT(t) { return t < 1 / 3 ? 0 : t < 0.55 ? 1 : t < 0.8 ? 2 : 3; }
function buildPlan(prog) {
  const W = prog.weeks, M = prog.deloadEvery || 0, plan = [];
  if (prog.periodization === 'blocs') {
    let seq = (PHASE_SEQ[prog.goal] || PHASE_SEQ.hypertrophie).map(x => x.slice());
    if (prog.level === 1 && ['sport', 'force', 'puissance'].includes(prog.goal)) seq.unshift(['aa', 0.2]);
    const D0 = M ? Math.floor(W / M) : 0;
    let L = W - D0;
    while (seq.length > 2 && L < seq.length * 2) seq.shift();
    while (seq.length > 1 && L < seq.length) seq.shift();
    const tot = seq.reduce((a, x) => a + x[1], 0);
    const raw = seq.map(x => x[1] / tot * L);
    const n = raw.map(x => Math.max(1, Math.floor(x)));
    let left = L - n.reduce((a, b) => a + b, 0);
    const order = raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]);
    for (let k = 0; left > 0; k = (k + 1) % order.length, left--) n[order[k][1]]++;
    while (left < 0) { const i = n.indexOf(Math.max(...n)); n[i]--; left++; }
    // décharge dès que (deloadEvery − 1) semaines de charge se sont enchaînées, y compris au milieu d’une phase
    let since = 0;
    const totalLoad = n.reduce((a, b) => a + b, 0); let done = 0;
    seq.forEach(([key], pi) => {
      const ph = PHASES[key];
      for (let i = 0; i < n[pi]; i++) {
        const half = n[pi] > 1 ? i >= n[pi] / 2 : true;
        const pl = (key === 'fv' || key === 'vit') ? (half ? 3 : 2) : ph.plyo;
        plan.push({ w: plan.length + 1, phase: key, deload: false, t: n[pi] > 1 ? i / (n[pi] - 1) : 0.5, plyo: pl, power: ph.power, label: `${ph.l} · sem. ${i + 1}/${n[pi]}` });
        since++; done++;
        if (M && since >= M - 1 && done < totalLoad) { plan.push({ w: plan.length + 1, phase: key, deload: true, t: 0, plyo: pl, power: ph.power, label: 'Décharge' }); since = 0; }
      }
    });
    while (plan.length > W) { const i = plan.map(x => x.deload).lastIndexOf(true); plan.splice(i >= 0 ? i : plan.length - 1, 1); }
    while (plan.length < W) { const lastW = plan[plan.length - 1]; plan.push(Object.assign({}, lastW, { deload: false, t: 1, label: PHASES[lastW.phase].l + ' · sem. +' })); }
    plan.forEach((x, i) => x.w = i + 1);
    return plan;
  }
  const loadingIdx = [];
  for (let w = 1; w <= W; w++) { const pos = M ? (w - 1) % M : 1; if (!(M && pos === M - 1)) loadingIdx.push(w); }
  const L = loadingIdx.length;
  let k = 0, last = 0;
  for (let w = 1; w <= W; w++) {
    const pos = M ? (w - 1) % M : 1;
    const deload = !!M && pos === M - 1;
    let t;
    if (deload) t = last; else { t = L > 1 ? k / (L - 1) : 0.5; k++; last = t; }
    const pl = plyoFromT(t);
    plan.push({ w, deload, t: deload ? 0 : t, tt: t, plyo: pl, power: pl, label: deload ? 'Décharge' : `Semaine ${w}` });
  }
  return plan;
}
/* Semaines représentatives (une par phase / par niveau de plio) pour estimer la durée des séances */
function repWeeks(prog) {
  const seen = new Set(), out = [];
  prog.plan.forEach(w => { if (w.deload) return; const k = (w.phase || '') + '|' + w.plyo; if (!seen.has(k)) { seen.add(k); out.push(w); } });
  return out.length ? out : [prog.plan[0]];
}
/* Exercices réellement faits une semaine donnée : la plio et la puissance n’apparaissent qu’à partir de la bonne phase,
   et l’exercice de plio monte en intensité avec la phase (faible → modérée → élevée) */
function weekSlots(prog, wk, ti, profile) {
  const t = prog.templates[ti]; if (!t) return [];
  const opts = { level: prog.level, public: prog.public };
  const cap = Math.min(wk.plyo == null ? 3 : wk.plyo, prog.level === 1 ? 2 : 3);
  const show = sl => sl.fixed ? true : sl.role === 'plyo' ? cap > 0 : sl.role === 'power' ? (wk.power == null ? 1 : wk.power) > 0 : true;
  let prev = null; // un exercice masqué (pliométrie hors phase) ne doit pas relier ses voisins
  return t.slots.map((sl, si) => Object.assign({}, sl, { si })).filter(sl => {
    const ok = show(sl); if (ok) prev = sl; else if (prev && prev.ss && !sl.ss) prev.ss = false; return ok;
  }).map(sl => {
    // salle sans le matériel : on remplace par la première alternative disponible (comme un changement de salle dans Fitbod)
    if (!sl.fixed && EX[sl.ex] && !eqOK(EX[sl.ex], equipSet(profile))) {
      const tried = new Set();
      const cands = [...(SLOTS[sl.slot] || []), ...(EX[sl.ex].alt || []), ...Object.values(EX).filter(x => x.p === EX[sl.ex].p && !x.hidden && x.t === EX[sl.ex].t).map(x => x.id)];
      const careful = prog.public === 'senior' || prog.public === 'sante';
      const ok = id => { if (tried.has(id)) return false; tried.add(id); return allowedEx(id, profile, opts, new Set()); };
      let rep = careful ? cands.find(id => EX[id] && EX[id].senior && allowedEx(id, profile, opts, new Set())) : null;
      if (!rep) rep = cands.find(ok);
      if (rep) sl = Object.assign(sl, { subst: sl.ex, ex: rep });
    }
    if (sl.role !== 'plyo' || sl.fixed || sl.locked) return sl;
    const list = SLOTS[sl.slot] || [sl.ex];
    let best = null;
    list.forEach(id => {
      if (!allowedEx(id, profile, opts, new Set())) return;
      const it = PLYO_INT[id] || 1;
      if (it <= cap && (!best || it > (PLYO_INT[best] || 1))) best = id;
    });
    return best ? Object.assign(sl, { ex: best }) : sl;
  });
}
function phaseTag(wk) { return wk.phase ? PHASES[wk.phase].l : ''; }

/* ---------- Prescription d’un emplacement ---------- */
function mainZone(prog, wk, ti) {
  const g = GOALS[prog.goal];
  if (prog.periodization === 'blocs' && wk.phase) {
    const ph = PHASES[wk.phase];
    return { r: ph.r, rpe: ph.rpe[0] + (ph.rpe[1] - ph.rpe[0]) * wk.t, sets: Math.max(2, g.main.sets + ph.sets), rest: ph.rest, speed: ph.speed, tag: ph.l };
  }
  if (prog.periodization === 'ondulatoire') {
    let d = g.dup[ti % g.dup.length];
    if (d.speed && (wk.plyo == null ? 3 : wk.plyo) < 2) d = { k: 'Modéré', r: [6, 8], rpe: 7.5, rest: 120 };
    return { r: d.r, rpe: d.rpe + (wk.t - 0.5), sets: g.main.sets, rest: d.rest, speed: d.speed, tag: d.k };
  }
  const target = Math.round(g.main.hi + (g.main.lo - g.main.hi) * (wk.tt != null ? wk.tt : wk.t));
  const spread = g.main.hi >= 10 ? 2 : 1;
  const tl = wk.tt != null ? wk.tt : wk.t;
  const tag = target >= 8 ? 'Volume' : target >= 5 ? 'Force de base' : (wk.plyo >= 2 ? 'Force-vitesse' : 'Force');
  return { r: [target, Math.min(g.main.hi, target + spread)], rpe: g.main.rpe[0] + (g.main.rpe[1] - g.main.rpe[0]) * tl, sets: g.main.sets, rest: target >= 8 ? Math.min(g.main.rest, 150) : g.main.rest, tag };
}

function prescribe(prog, wk, ti, slot, profile, light) {
  const g = GOALS[prog.goal];
  const ex = EX[slot.ex];
  const level = prog.level;
  const careful = prog.public !== 'standard';
  const rpeCap = careful ? 7 : 9.5;
  let p;
  const z = slot.fixed ? null : mainZone(prog, wk, ti);
  if (slot.fixed) {
    const f = slot.fixed;
    p = { sets: f.sets || 3, rMin: f.rMin || 8, rMax: f.rMax || f.rMin || 8, rpe: f.rpe || null, rest: f.rest || 90, unit: f.unit || (condM(slot.ex, slot.role) ? 'm' : ex.timed ? 's' : ex.contacts ? 'contacts' : undefined), plyo: ex.t === 'plyo', power: ex.t === 'power' };
    if (p.plyo) p.rpe = null;
  } else if (slot.role === 'main') {
    p = { sets: z.sets, rMin: z.r[0], rMax: z.r[1], rpe: z.rpe, rest: z.rest, speed: z.speed, tag: z.tag };
  } else if (slot.role === 'main2') {
    // principal unilatéral : même zone, sans vitesse ; récup plus courte car on alterne les jambes
    p = z.speed ? { sets: 3, rMin: 4, rMax: 6, rpe: 7.5, rest: 120, tag: z.tag } : { sets: Math.max(2, z.sets - 1), rMin: Math.max(z.r[0], 4), rMax: Math.max(z.r[1], 6), rpe: z.rpe, rest: Math.min(z.rest, 150), tag: z.tag };
  } else if (slot.role === 'sec') {
    const add = z.r[1] >= 15 ? 0 : 2;
    p = { sets: Math.max(2, z.sets - 1), rMin: z.r[0] + add, rMax: z.r[1] + add, rpe: z.rpe - 0.5, rest: Math.max(60, z.rest - 60), tag: z.tag };
    if (z.speed) p = { sets: 3, rMin: 6, rMax: 8, rpe: 7, rest: 120 };
  } else if (slot.role === 'acc') {
    p = { sets: g.acc.sets, rMin: g.acc.r[0], rMax: g.acc.r[1], rpe: g.acc.rpe, rest: g.acc.rest };
  } else if (slot.role === 'core') {
    p = ex.timed ? { sets: level === 1 ? 2 : 3, rMin: 20, rMax: 40, unit: 's', rpe: 7, rest: 60 } : { sets: level === 1 ? 2 : 3, rMin: 8, rMax: 12, rpe: 7, rest: 60 };
  } else if (slot.role === 'cond') {
    const c = COND[slot.ex] || (ex.timed ? { s: [30, 45] } : { r: [12, 20] }), z2 = c.m || c.s || c.r;
    p = { sets: level === 3 ? 4 : 3, rMin: z2[0], rMax: z2[1], unit: c.m ? 'm' : c.s ? 's' : undefined, rpe: 7.5, rest: 75 };
  } else if (slot.role === 'bal') {
    p = { sets: 2, rMin: 20, rMax: 30, unit: 's', rpe: 5, rest: 45 };
  } else if (slot.role === 'plyo') {
    const budget = { 1: [50, 80], 2: [80, 100], 3: [100, 120] }[level];
    const plyoCount = prog.templates[ti] ? prog.templates[ti].slots.filter(s => s.role === 'plyo').length || 1 : 1;
    const per = slot.ex === 'pogo' ? 10 : 5;
    const sets = clamp(Math.round(budget[0] / per / plyoCount), 3, 6);
    p = { sets, rMin: per, rMax: per, unit: 'contacts', rpe: null, rest: 60, plyo: true }; // récup 1:5 à 1:10 (NSCA)
  } else if (slot.role === 'power') {
    const reps = ex.load === 'medball' ? 5 : 3;
    p = { sets: Math.min(5, Math.floor(24 / reps)), rMin: reps, rMax: reps, rpe: 7, rest: 150, power: true };
    if (slot.ex === 'assis_debout_rapide') p = { sets: 3, rMin: 5, rMax: 8, rpe: 5, rest: 90, power: true };
  }
  // muscles prioritaires : une série de plus (réglage de l’utilisateur), hors décharge
  if (!slot.fixed && !wk.deload && !p.speed && ['main', 'main2', 'sec', 'acc', 'core'].includes(slot.role) && (profile.prio || []).some(m => ex.m.includes(m))) p.sets++;
  // niveau
  if (!slot.fixed && level === 1 && (slot.role === 'main' || slot.role === 'main2' || slot.role === 'sec')) { p.sets = Math.max(2, p.sets - 1); if (p.rpe) p.rpe -= 0.5; }
  // public santé / senior : plafonds (Fragala 2019 : l’échec n’apporte rien de plus)
  if (careful && !slot.fixed) { p.sets = Math.min(p.sets, 3); if (p.rpe) p.rpe = Math.min(p.rpe, rpeCap); p.rest = Math.max(p.rest, 90); }
  if (prog.public === 'senior' && p.rpe && wk.w <= 2 && slot.role !== 'power') p.rpe = Math.min(p.rpe, 5.5);
  // décharge (Rogerson 2024 : volume réduit, fréquence conservée)
  if (wk.deload) { p.sets = Math.max(slot.role === 'main' || slot.role === 'main2' ? 2 : 1, Math.round(p.sets * 0.6)); if (p.rpe) p.rpe = Math.max(5, p.rpe - (wk.taper ? 0.5 : 2)); p.rMax = p.rMin; }
  // séance allégée (bien-être bas)
  if (light) { p.sets = Math.max(1, p.sets - 1); if (p.rpe) p.rpe = Math.max(5, p.rpe - 1); }
  if (p.rpe) p.rpe = clamp(round05(p.rpe), 5, 9.5);
  p.rTarget = p.unit ? p.rMax : Math.round((p.rMin + p.rMax) / 2);
  p.tempo = tempoFor(ex, p, wk, profile, slot.role);
  // charge
  p.kg = null; p.note = '';
  if (isLoadable(ex, profile)) {
    const one = currentE1(profile, slot.ex);
    if (p.speed) {
      if (one) { p.kg = roundLoad(one * 0.6, ex, profile); }
      p.sets = Math.min(6, Math.floor(24 / p.rMin)); p.rest = 90; p.note = 'Vitesse max (≈ 60 % 1RM), arrêter si la vitesse chute';
    } else if (slot.ex === 'jump_squat') {
      const sq = currentE1(profile, 'squat_barre');
      if (sq) p.kg = roundLoad(sq * 0.3 / 2, ex, profile);
      p.note = 'Charge légère : au total ≈ 30 % du 1RM squat, répartie sur 2 haltères';
    } else if (one && !p.plyo) {
      p.kg = roundLoad(loadFor(one, p.rTarget, p.rpe) * tempoFactor(p.tempo), ex, profile);
    }
    if (!p.kg && !p.note && loadType(ex, profile) !== 'medball') p.note = p.rpe ? `Trouve une charge à RPE ${fmtN(p.rpe)} — l’appli calibrera ensuite` : '';
  } else if (!p.unit && !p.power) {
    p.note = loadType(ex, profile) === 'elastique' ? 'Élastique : progresse en reps, puis passe à un élastique plus résistant' : 'Poids du corps : progresse en reps, puis en lesté ou en variante plus difficile';
  }
  if (slot.role === 'cond' || ex.t === 'cond' || ex.load === 'medball') condLoad(prog, wk, slot, profile, p);
  if (isBW(ex) && !p.unit && bwCoef(ex)) { const m = bwModeOf(profile, ex), one = currentE1(profile, slot.ex); if (m !== 'pdc' && one && bwKg(profile)) p.kg = bwTarget(profile, ex, p, one, m, p.tempo).kg; }
  if (p.power && !p.note) p.note = 'Intention de vitesse maximale à chaque rep';
  p.rest0 = p.rest; p.rest = restFor(slot.ex, slot.role, p.rest, profile, slot.fixed); // repos choisi par l’utilisateur
  return p;
}

function fmtN(x) { return (Math.round(x * 100) / 100).toString().replace('.', ','); }

/* ---------- Échauffement spécifique (pratique courante, montée progressive) ---------- */
function warmupSets(kg, ex, profile, presc) {
  if (!kg) return [];
  const lt = loadType(ex, profile);
  const out = [];
  const bar = (profile.plates && profile.plates.bar) || 20;
  if (lt === 'barre' && kg > bar + 15) out.push({ kg: bar, reps: 10 });
  const cfg = (typeof DB !== 'undefined' && DB && DB.settings && DB.settings.warm) || null;
  if (cfg && cfg.bar === false && out.length) out.pop();
  const steps = cfg && cfg.steps && cfg.steps.length ? cfg.steps.map(([pc, r]) => [pc / 100, r]) : [[0.4, 5], [0.6, 3], [0.8, 2]];
  if ((!cfg || cfg.heavy !== false) && presc.rpe >= 8.5 && presc.rTarget <= 5) steps.push([0.9, 1]);
  steps.forEach(([pc, r]) => {
    const w = roundLoad(kg * pc, ex, profile);
    if (w && w < kg && !out.some(s => s.kg === w) && (lt !== 'barre' || w > bar)) out.push({ kg: w, reps: r });
  });
  return out;
}

/* ---------- Disques ---------- */
function platesFor(target, profile) {
  const bar = (profile.plates && profile.plates.bar) || 20;
  const list = ((profile.plates && profile.plates.list) || [25, 20, 15, 10, 5, 2.5, 1.25]).slice().sort((a, b) => b - a);
  let side = (target - bar) / 2;
  if (side < 0) return { ok: false, side: [], rest: target - bar };
  const res = [];
  list.forEach(p => { while (side >= p - 1e-9) { res.push(p); side -= p; } });
  return { ok: side < 1e-6, side: res, rest: Math.round(side * 2 * 100) / 100 };
}

/* ---------- Autorégulation pendant la séance ----------
   Après une série de travail notée (kg, reps, RPE), on estime le 1RM du jour
   et on recalcule la charge des séries suivantes pour la même cible reps/RPE. */
function autoregNext(setDone, target, ex, profile, tNow) {
  const today = e1rm(setDone.kg, setDone.reps, setDone.rpe) / tempoFactor(setDone.tempo); // 1RM ramené au tempo normal
  if (!today || !target.rpe) return null;
  return roundLoad(loadFor(today, target.rTarget, target.rpe) * tempoFactor(tNow), ex, profile);
}

/* ---------- Après la séance : mise à jour des 1RM ----------
   On retient la meilleure série fiable (reps + RIR ≤ 12, RPE ≥ 6 — plus précis près de l’échec)
   puis on lisse : 60 % séance du jour + 40 % valeur précédente (choix de conception). */
function updateE1FromSession(profile, session) {
  const changes = [];
  if (session.express) return changes; // formats express : pas assez fiables pour estimer le 1RM
  session.exercises.forEach(e => {
    const ex = EX[e.ex];
    if (!ex || !rmOK(ex, profile) || (e.presc && e.presc.unit) || e.role === 'plyo' || e.ex === 'jump_squat' || (e.presc && e.presc.speed)) return;
    let best = 0, bestSet = null;
    e.sets.forEach(s => {
      const kg = rmKg(e, s, ex, profile);
      if (s.type !== 'work' || !s.done || !(kg > 0) || !(s.reps > 0)) return;
      const rpe = s.rpe || 10;
      if (rpe < 6 || !e1rmReliable(s.reps, rpe)) return;
      const v = e1rm(kg, s.reps, rpe) / tempoFactor(setTempo(e, s));
      if (v > best) { best = v; bestSet = s; }
    });
    if (!best) return;
    const prev = currentE1(profile, e.ex);
    const allTime = Math.max(0, ...((profile.e1rm || {})[e.ex] || []).map(h => h.v));
    const nv = prev ? 0.6 * best + 0.4 * prev : best;
    pushE1(profile, e.ex, nv, 'seance', session.d);
    changes.push({ ex: e.ex, prev, now: Math.round(nv * 10) / 10, sessionBest: Math.round(best * 10) / 10, pr: best > allTime && allTime > 0, set: bestSet });
  });
  return changes;
}

/* ---------- Volume hebdomadaire par muscle (séries effectives : 1 principal, 0,5 secondaire — convention) ---------- */
function weeklyVolume(prog, profile, weekIdx) {
  const vol = {}; Object.keys(MUSCLES).forEach(k => vol[k] = 0);
  const wk = prog.plan[weekIdx || 0];
  prog.templates.forEach((t, ti) => weekSlots(prog, wk, ti, profile).forEach(sl => {
    if (NOSTR.includes(sl.role)) return;
    const p = prescribe(prog, wk, ti, sl, profile);
    const ex = EX[sl.ex];
    ex.m.forEach(m => vol[m] += p.sets);
    ex.s.forEach(m => vol[m] += p.sets * 0.5);
  }));
  return vol;
}
function loggedVolume(sessions, fromISO, toISO) {
  const vol = {}; Object.keys(MUSCLES).forEach(k => vol[k] = 0);
  sessions.filter(s => s.d >= fromISO && s.d <= toISO).forEach(s => s.exercises.forEach(e => {
    const ex = EX[e.ex]; if (!ex || e.role === 'plyo' || e.role === 'power' || e.role === 'cond' || ex.t === 'cond') return;
    const n = e.eq || e.sets.filter(x => x.type !== 'warm' && x.done).length; // WOD : équivalent en séries
    ex.m.forEach(m => vol[m] += n); ex.s.forEach(m => vol[m] += n * 0.5);
  }));
  return vol;
}

/* ---------- Bien-être (indice de Hooper : sommeil, stress, fatigue, courbatures, 1 = très bien … 7 = très mal) ---------- */
function hooperSum(w) { return (w.sleep || 0) + (w.stress || 0) + (w.fatigue || 0) + (w.doms || 0); }
function hooperFlag(list, entry) {
  const past = list.filter(x => x.d < entry.d).slice(-14).map(hooperSum);
  const sum = hooperSum(entry);
  if (past.length < 5) return { sum, flag: sum >= 20, baseline: null };
  const mean = past.reduce((a, b) => a + b, 0) / past.length;
  const sd = Math.sqrt(past.reduce((a, b) => a + (b - mean) ** 2, 0) / past.length) || 1;
  return { sum, flag: sum > mean + sd, baseline: Math.round(mean * 10) / 10 };
}
/* Douleur : modèle de Silbernagel (2007) — jusqu’à 5/10 toléré, retour à la normale le lendemain */
function painLevel(p) { if (!(p > 0)) return 'ok'; if (p <= 2) return 'ok'; if (p <= 5) return 'attention'; return 'stop'; }

/* ---------- Charge d’entraînement (session-RPE de Foster : RPE séance × minutes) ---------- */
function weekStartISO(iso) {
  const d = new Date(iso + 'T12:00:00'); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day);
  return d.toISOString().slice(0, 10);
}
function addDaysISO(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
function weeklyLoads(profile, nWeeks) {
  const start = weekStartISO(todayISO());
  const weeks = [];
  for (let i = nWeeks - 1; i >= 0; i--) {
    const ws = addDaysISO(start, -7 * i), we = addDaysISO(ws, 6);
    const row = { ws, muscu: 0, wod: 0, course: 0, natation: 0, velo: 0, mobilite: 0, autre: 0 };
    (profile.sessions || []).forEach(s => { if (s.d >= ws && s.d <= we && s.srpe && s.min) row.muscu += s.srpe * s.min; });
    (profile.cardio || []).forEach(c => { if (c.d >= ws && c.d <= we && c.rpe && c.min) row[c.type === 'hyrox' ? 'wod' : c.type in row ? c.type : 'autre'] += c.rpe * c.min; });
    weeks.push(row);
  }
  return weeks;
}

/* ---------- Détection de stagnation (Rogerson 2024 : décharge quand la performance stagne) ---------- */
function stallCheck(profile) {
  const out = [];
  Object.entries(profile.e1rm || {}).forEach(([id, h]) => {
    const s = h.filter(x => x.src === 'seance');
    if (s.length >= 3) {
      const [a, b, c] = s.slice(-3).map(x => x.v);
      if (c < b && b < a && (a - c) / a > 0.03) out.push(id);
    }
  });
  return out;
}

if (typeof module !== 'undefined') module.exports = { weekSlots, sportTemplates, repFactor, e1rm, loadFor, generateProgram, buildPlan, prescribe, warmupSets, platesFor, autoregNext, updateE1FromSession, weeklyVolume, hooperFlag, painLevel, weeklyLoads, roundLoad, stallCheck, chooseSplit };
