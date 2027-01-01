/* PAO v3.23 — trophées « plus longue sortie » : course, vélo, natation */
'use strict';

/* Une sortie = une activité notée. Les paliers sont serrés pour avancer par petites étapes. Ces familles ne passent pas dans « Presque ! » (`slow`) :
   l’appli ne pousse pas à allonger pour décrocher un trophée. Semi et marathon : 21 et 42 km, pour les écarts de GPS. Un HYROX ne compte pas : la course y est coupée en morceaux. */
const LONGS = { runL: 'course', bikeL: 'velo', swimL: 'natation' };
troStats = (base => function (p) {
  const r = base(p); if (r.runL == null) Object.entries(LONGS).forEach(([k, t]) => { r[k] = Math.max(0, ...(p.cardio || []).filter(c => c.type === t).map(c => num(c.dist) || 0)); }); return r;
})(troStats);
{
  const fr = v => v.toLocaleString('fr-FR'), km = (v, e) => [v, e, `${fr(v)} km d’un coup`], sw = (v, e) => [v, e, `${v < 1 ? `${v * 1000} m` : `${fr(v)} km`} en une séance`], u = v => `${kmT(v)} km`;
  const put = (after, f) => TRO.splice(TRO.findIndex(x => x[0] === after) + 1, 0, f);
  put('run', ['runL', 'Plus longue course', '', (p, r) => r.runL, u, [km(3, '🌱'), km(5, '👟'), km(8, '🍃'), km(10, '🏃'), km(12, '🌤️'), km(15, '🦌'), km(18, '🐎'), [21, '🏅', 'Un semi d’un coup'], km(25, '🔥'), km(30, '🧱'), km(35, '🦅'), [42, '🏛️', 'Un marathon d’un coup'], km(50, '🐺'), km(65, '🌙'), km(80, '🌋'), km(100, '💯')]]);
  put('bike', ['bikeL', 'Plus longue sortie à vélo', '', (p, r) => r.bikeL, u, [km(10, '🌱'), km(20, '🚲'), km(30, '🍃'), km(40, '🚴'), km(50, '🌻'), km(60, '🌤️'), km(75, '🌄'), km(90, '🦅'), km(100, '💯'), km(120, '⚡'), km(150, '🔥'), [180, '🔱', 'Vélo d’un Ironman'], km(200, '🏅'), km(250, '🌙'), km(300, '🌍')]]);
  put('swim', ['swimL', 'Plus longue nage', 'Distance totale d’une séance, pauses comprises. 1,5 km : triathlon olympique. 3,8 km : Ironman.', (p, r) => r.swimL, u, [sw(.5, '🌱'), sw(1, '🏊'), sw(1.5, '🐟'), sw(2, '💧'), sw(2.5, '🐢'), sw(3, '🐬'), [3.8, '🦭', 'Nage d’un Ironman, en une séance'], sw(5, '🦈'), sw(7.5, '🐙'), sw(10, '🌊')]]);
}
/* nombres et unités jamais coupés en fin de ligne */
const noCut = t => t.replace(/(\d) (?=\d{3})/g, '$1\u202f').replace(/(\d) (?=(km|m|%)(?![a-zà-ÿ]))/g, '$1\u00a0');
TRO.forEach(f => { f[2] = noCut(f[2]); });
/* la limite conseillée change avec les sorties : +10 % sur la plus longue course des 30 derniers jours (Frandsen 2025) */
function runCap(p) { const t = todayISO(), from = addDaysISO(t, -30), m = Math.max(0, ...(p.cardio || []).filter(c => c.type === 'course' && c.d >= from && c.d <= t).map(c => num(c.dist) || 0)); return m ? { m, cap: Math.floor(m * 11 + 1e-6) / 10 } : null; }
trophyList = (base => function (p) {
  const L = base(p), c = runCap(p); L.forEach(f => { if (LONGS[f.k]) f.slow = 1; });
  const f = L.find(x => x.k === 'runL'); if (f) f.note = noCut(c ? `Ta plus longue des 30 derniers jours : ${kmT(c.m)} km. Pour limiter le risque de blessure, reste sous ${kmT(c.cap)} km la prochaine fois (+10 %).` : 'Pas de course notée depuis 30 jours : reprends court, puis allonge de 10 % au plus à la fois.'); return L;
})(trophyList);
