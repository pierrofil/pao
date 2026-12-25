/* PAO v3.6 — la charge revient à la séance suivante, même en séries longues */
'use strict';

/* Pourquoi : un 1RM tiré de plus de 10 à 12 reps est peu précis (Reynolds 2006), donc l’appli n’en enregistre pas.
   Mais elle ne proposait alors aucune charge la fois suivante (séries de 12-15, sport santé, endurance).
   Ici : on repart de la dernière séance de l’exercice, sans toucher aux 1RM ni aux records.
   Hausse limitée à 10 % d’une séance à l’autre (ACSM 2009 : 2 à 10 %). Médiane des séries : choix de l’appli. */
const LAST_UP = 1.1;
function lastLoad(profile, exId) {
  const ss = profile.sessions || [];
  for (let i = ss.length - 1; i >= 0; i--) {
    const s = ss[i], e = s.express ? null : (s.exercises || []).find(x => x.ex === exId), pr = (e && e.presc) || {};
    if (!e || pr.unit || pr.speed || pr.plyo) continue;
    const l = (e.sets || []).filter(x => x.type === 'work' && x.done && x.kg > 0 && x.reps > 0); if (!l.length) continue;
    const v = l.map(x => e1rm(x.kg, x.reps, x.rpe || pr.rpe) / tempoFactor(setTempo(e, x))).sort((a, b) => a - b), m = v.length >> 1;
    /* facile : toutes les reps faites, au moins 1 point de RPE sous l’objectif de ce jour-là */
    const easy = !!pr.rpe && l.every(x => x.rpe && x.rpe <= pr.rpe - 1 && !(x.trep > x.reps));
    return { d: s.d, easy, kg: l[l.length - 1].kg, v: v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2 };
  }
  return null;
}
function loadFromLast(l, p, ex, profile) {
  const raw = loadFor(l.v, p.rTarget, p.rpe) * tempoFactor(p.tempo), st = stepFor(loadType(ex, profile), profile);
  if (Math.abs(raw - l.kg) <= st / 2) return l.kg; // même charge, même si elle n’est pas « ronde »
  const kg = roundLoad(raw, ex, profile);
  return kg > l.kg * LAST_UP ? Math.max(l.kg, Math.floor(l.kg * LAST_UP / st + 1e-9) * st) : kg;
}
prescribe = (base => function (prog, wk, ti, slot, profile, light) {
  const p = base(prog, wk, ti, slot, profile, light), ex = EX[slot.ex];
  if (p.unit || p.plyo || p.power || p.speed || slot.role === 'cond' || ex.t === 'cond' || ex.load === 'medball' || slot.ex === 'jump_squat' || !isLoadable(ex, profile)) return p;
  const h = (profile.e1rm || {})[slot.ex], one = h && h[h.length - 1];
  if (p.kg && e1rmReliable(p.rTarget, p.rpe)) return p; // reps basses et 1RM connu : rien ne change
  const l = lastLoad(profile, slot.ex); if (!l || (p.kg && one && one.d >= l.d)) return p; // 1RM mesuré depuis : il est plus à jour
  p.kg = loadFromLast(l, p, ex, profile); p.last = true;
  /* cran suivant à plus de 10 % (petites charges, machines) : on le propose, la personne décide */
  if (l.easy && p.kg === l.kg && !wk.deload && !light) p.up = Math.round((l.kg + stepFor(loadType(ex, profile), profile)) * 100) / 100;
  if (/^Trouve une charge/.test(p.note)) p.note = '';
  return p;
})(prescribe);

/* ---------- Consignes en séance ---------- */
const rirTxt = rpe => { const r = clamp(10 - rpe, 0, 5); return Number.isInteger(r) ? `${r} rep${r > 1 ? 's' : ''}` : `${Math.floor(r)} ou ${Math.ceil(r)} reps`; };
makeSessionEx = (base => function (pr, wk, ti, sl, p, light) {
  const e = base(pr, wk, ti, sl, p, light), ps = e.presc, ex = EX[e.ex]; if (!ps.rpe || ps.unit) return e;
  if (ps.last) ps.note = 'Charge calée sur ta dernière séance' + (ps.up ? `. C’était facile : si tu te sens bien, essaie ${loadInfo(ex, p).fmt(ps.up)}.` : '');
  else if (/^Trouve une charge/.test(ps.note)) ps.note = `Première fois : prends un poids qui te laisse ${rirTxt(ps.rpe)} en réserve à la fin, et note-le. PAO le reprendra la prochaine fois.`;
  else if (isBW(ex) && (e.bwMode || 'pdc') === 'pdc' && !currentE1(p, e.ex) && !lastBW(p, e.ex, 'pdc')) ps.note = `Première fois : arrête-toi quand il te reste ${rirTxt(ps.rpe)} en réserve et note ton vrai nombre. PAO s’ajuste ensuite.`;
  return e;
})(makeSessionEx);
/* série validée sans poids : rien à reprendre la fois suivante, on le dit une fois par exercice */
setDone = (base => function (ei, si) {
  base(ei, si); const s = DB.draft, e = s && s.exercises[ei], x = e && e.sets[si]; if (!x || !x.done || x.type !== 'work' || x.kg > 0) return;
  const k = s.id + ei; if (e.presc.plyo || e.presc.power || !isLoadable(EX[e.ex], P()) || (UI.noKg = UI.noKg || {})[k]) return;
  UI.noKg[k] = 1; toast('Note aussi le poids : PAO le reprendra la prochaine fois');
})(setDone);
