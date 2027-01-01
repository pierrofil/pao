/* PAO v3.2 — « Combien j’ai soulevé ? » : récap animé en objets, trophées, image à partager ; mise à jour du programme envoyée au coaché ; dessins dans les listes */
'use strict';

/* ================= Objets : poids sourcés (kg) ================= */
const OBJ = [
  ['velo', '🚲', 'vélo de course', 'vélos de course', 6.8, 'Poids minimal d’un vélo de course en compétition : 6,8 kg (UCI, article 1.3.019)', 'un', 'Un vélo de course'],
  ['kangourou', '🦘', 'kangourou', 'kangourous', 85, 'Kangourou roux mâle, jusqu’à 85 kg (Parks Australia)', 'un', 'Un kangourou'],
  ['gorille', '🦍', 'gorille', 'gorilles', 169, 'Gorille de 169 kg, BBC Wildlife (discoverwildlife.com)', 'un', 'Un gorille'],
  ['lion', '🦁', 'lion', 'lions', 200, 'Lion mâle, 170 à 230 kg : 200 kg retenus (PBS Nature)', 'un', 'Un lion'],
  ['piano', '🎹', 'piano de concert', 'pianos de concert', 480, 'Piano à queue Steinway modèle D, 480 kg (steinway.co.uk)', 'un', 'Un piano de concert'],
  ['vache', '🐄', 'vache montbéliarde', 'vaches montbéliardes', 650, 'Vache montbéliarde, 600 à 700 kg : 650 kg retenus (Wikipédia)', 'une', 'Une vache montbéliarde'],
  ['f1', '🏎️', 'Formule 1', 'Formule 1', 768, 'Formule 1 de 2026, poids minimal 768 kg, sans carburant (Mercedes F1)', 'une', 'Une Formule 1'],
  ['clio', '🚗', 'Renault Clio', 'Renault Clio', 1202, 'Clio TCe 115, poids à vide 1 202 kg (renault.fr)', 'une', 'Une voiture'],
  ['girafe', '🦒', 'girafe', 'girafes', 1900, 'Girafe mâle, jusqu’à 1 900 kg, BBC Wildlife', 'une', 'Une girafe'],
  ['elephant', '🐘', 'éléphant', 'éléphants', 5000, 'Éléphant d’Afrique, 2,5 à 7 t : 5 t retenues (Natural History Museum, Londres)', 'un', 'Un éléphant'],
  ['orque', '🐳', 'orque', 'orques', 6000, 'Orque mâle, environ 6 t (U.S. Fish and Wildlife Service)', 'une', 'Une orque'],
  ['trex', '🦖', 'T. rex', 'T. rex', 7000, 'Tyrannosaure adulte, environ 7 t (Royal Ontario Museum)', 'un', 'Un T. rex'],
  ['bus', '🚌', 'bus', 'bus', 12190, 'Mercedes Citaro 12 m à vide, 12 190 kg (Transports publics fribourgeois)', 'un', 'Un bus'],
  ['bigben', '🔔', 'cloche Big Ben', 'cloches Big Ben', 13700, 'Big Ben, la grande cloche de Londres, 13,7 t (Parlement britannique)', 'une', 'La cloche Big Ben'],
  ['camion', '🚛', 'camion plein', 'camions pleins', 44000, 'Poids maximal autorisé en France : 44 t (Code de la route, R312-4)', 'un', 'Un camion plein'],
  ['a320', '✈️', 'Airbus A320', 'Airbus A320', 79000, 'A320neo, masse maximale au décollage 79 t (Airbus)', 'un', 'Un avion de ligne'],
  ['baleine', '🐋', 'baleine bleue', 'baleines bleues', 100000, 'Adulte, le plus souvent 72 à 135 t : 100 t retenues (Natural History Museum)', 'une', 'Une baleine bleue'],
  ['liberte', '🗽', 'statue de la Liberté', 'statues de la Liberté', 254000, 'Statue sans son socle, estimée à 254 t (National Park Service)', 'une', 'La statue de la Liberté'],
  ['tgv', '🚄', 'TGV', 'TGV', 380000, 'Rame TGV Duplex, 380 t (Wikipédia, trainweb.us)', 'un', 'Un TGV'],
  ['iss', '🛰️', 'Station spatiale', 'Stations spatiales', 419725, 'Station spatiale internationale, 419 725 kg (NASA)', 'une', 'La Station spatiale'],
  ['ariane', '🚀', 'fusée Ariane 6', 'fusées Ariane 6', 540000, 'Ariane 62 au décollage, 540 t (CNES)', 'une', 'Une fusée Ariane 6'],
  ['a380', '🛫', 'Airbus A380', 'Airbus A380', 575000, 'A380, masse maximale au décollage 575 t (Airbus)', 'un', 'Un Airbus A380'],
  ['bassin25', '🏊', 'bassin de 25 m rempli', 'bassins de 25 m remplis', 675000, 'Calcul : 25 × 15 m (6 lignes de 2,5 m) × 1,8 m de profondeur (préférée selon le CIBSE) = 675 m³ d’eau, soit 675 t', 'un', 'Un bassin de 25 m'],
  ['bassin50', '🌊', 'bassin olympique rempli', 'bassins olympiques remplis', 2500000, 'Calcul : 50 × 25 × 2 m = 2 500 m³ d’eau, soit 2 500 t', 'un', 'Un bassin olympique'],
  ['eiffel', '🗼', 'tour Eiffel', 'tours Eiffel', 7300000, 'Charpente métallique, 7 300 t (toureiffel.paris)', 'une', 'La tour Eiffel'],
  ['titanic', '🚢', 'Titanic', 'Titanic', 53150000, 'Titanic en charge, 52 310 tonnes anglaises, soit environ 53 150 t (markchirnside.co.uk)', 'le', 'Le Titanic'],
].map(([id, e, n1, n2, kg, src, un, titre]) => ({ id, e, n1, n2, kg, src, un, titre }));
const objUn = o => `${['liberte', 'iss', 'eiffel', 'bigben'].includes(o.id) ? 'la' : o.un} ${o.n1}`;
const tonTxt = kg => kg < 10 ? kg.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + '\u00a0kg' : kg >= 10000 ? (Math.round(kg / 100) / 10).toLocaleString('fr-FR') + ' t' : kgTxt(kg);
const nTxt = n => (n >= 20 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('fr-FR');
/* séance : objet comparable, différent d’une séance à l’autre ; total : le plus gros déjà atteint */
function objFor(kg, seed) {
  if (kg < OBJ[0].kg) return { o: OBJ[0], n: kg / OBJ[0].kg };
  const c = OBJ.filter(o => kg / o.kg >= 1 && kg / o.kg <= 12), l = c.length ? c : [OBJ.filter(o => o.kg <= kg).pop()];
  const o = seed == null ? l[l.length - 1] : l[[...String(seed)].reduce((a, x) => (a * 31 + x.charCodeAt(0)) >>> 0, 7) % l.length];
  return { o, n: kg / o.kg };
}
const objPhrase = ({ o, n }) => { const v = Math.round(n * 10) / 10; return n < 1 ? `${Math.max(1, Math.round(n * 100))} % d’${o.un} ${o.n1}` : v === 1 ? objUn(o) : `${nTxt(n)} ${v >= 2 ? o.n2 : o.n1}`; };
/* cumul depuis le début, avec la date de chaque palier */
let TOT_C = {};
function totals(p) {
  const S = p.sessions || [], key = [p.id, S.length, num(p.info.bw), !!DB.settings.bwAdd, S.length ? S[S.length - 1].id : '', TOT_C.rev || 0].join('|');
  if (TOT_C.key === key) return TOT_C.v;
  let t = 0; const at = {}; [...S].sort((a, b) => sessKey(a).localeCompare(sessKey(b))).forEach(s => { t += sessStats(s, p).ton; OBJ.forEach(o => { if (!at[o.id] && t >= o.kg) at[o.id] = s.d; }); });
  TOT_C = { key, rev: TOT_C.rev || 0, v: { t, at, next: OBJ.find(o => o.kg > t) || null } }; return TOT_C.v;
}
save = (base => function () { TOT_C = { rev: (TOT_C.rev || 0) + 1 }; return base.apply(this, arguments); })(save);

/* ================= La balance animée ================= */
function scaleHTML(kg, seed, label, id) {
  const m = objFor(kg, seed), full = Math.min(12, Math.floor(m.n + .05)), part = m.n > 12 ? 0 : m.n - Math.floor(m.n + .05), sz = full + (part > .05 ? 1 : 0) > 6 ? 1.35 : full > 3 ? 1.8 : 2.4;
  const ic = Array.from({ length: full }, (_, i) => `<i style="animation-delay:${(.5 + i * .11).toFixed(2)}s">${m.o.e}</i>`).join('') + (part > .05 ? `<i class="part" style="animation-delay:${(.5 + full * .11).toFixed(2)}s"><b style="width:${Math.round(part * 100)}%">${m.o.e}</b><s>${m.o.e}</s></i>` : '');
  return `<div class="sbox" id="${id}" data-kg="${Math.round(kg)}"><div class="tiny dim">${label}</div><div class="skg">${tonTxt(kg)}</div>
    <svg viewBox="0 0 240 78" class="sbal" aria-hidden="true"><path d="M120 22V66M98 70H142" stroke="var(--tx3)" stroke-width="5" stroke-linecap="round"/><g class="beam"><path d="M34 22H206" stroke="var(--tx2)" stroke-width="5" stroke-linecap="round"/><circle cx="120" cy="22" r="6" fill="var(--acc)"/>
      <g class="panL"><path d="M34 22L16 48M34 22L52 48M10 48H58" stroke="var(--tx3)" stroke-width="2.5" fill="none" stroke-linecap="round"/><rect x="18" y="41" width="32" height="6" rx="2" fill="var(--c1)"/><rect x="21" y="34" width="26" height="6" rx="2" fill="var(--c2)"/><rect x="24" y="27" width="20" height="6" rx="2" fill="var(--c3)"/></g>
      <g class="panR"><path d="M206 22L188 48M206 22L224 48M182 48H230" stroke="var(--tx3)" stroke-width="2.5" fill="none" stroke-linecap="round"/><text x="206" y="45" text-anchor="middle" font-size="21">${m.o.e}</text></g></g></svg>
    <div class="sobj" style="font-size:${sz}rem">${ic}</div><div class="sphr">${m.n < 1 ? 'Soit' : '≈'} <b>${objPhrase(m)}</b></div></div>`;
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(box) {
  const el = box && box.querySelector('.skg'), kg = box && +box.dataset.kg; if (!el || calm() || !(kg > 0)) return;
  const t0 = performance.now(), step = t => { if (!el.isConnected) return; const u = Math.min(1, (t - t0) / 1100); el.textContent = tonTxt(kg * (1 - Math.pow(1 - u, 3))); if (u < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
function confetti() {
  if (calm()) return; const c = document.createElement('div'); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:var(--${['acc', 'c1', 'c2', 'c3', 'c5'][i % 5]});animation-delay:${((i * 53) % 60) / 100}s;--dx:${((i * 29) % 80) - 40}px"></i>`).join('');
  document.body.append(c); setTimeout(() => c.remove(), 3200);
}
function funCard(p, s) { // carte complète : séance et total
  const ton = s ? sessStats(s, p).ton : 0, T = totals(p); if (s ? !ton : !T.t) return '';
  const nx = T.next, prev = nx ? OBJ[OBJ.indexOf(nx) - 1] : null, a = prev ? prev.kg : 0;
  return `<div class="card hl fun">${s ? scaleHTML(ton, s.id, 'Tu as soulevé', 'scS') : scaleHTML(T.t, null, 'Depuis tes débuts sur PAO', 'scT')}
    ${s ? `<div class="small" style="text-align:center;margin-top:8px">Depuis tes débuts : <b>${tonTxt(T.t)}</b></div>` : ''}
    ${nx ? `<div class="nxt"><span>${nx.e}</span><div style="flex:1"><div class="tiny muted">Prochain objet : <b>${objUn(nx)}</b>, encore ${tonTxt(nx.kg - T.t)}</div><div class="pbar"><i style="width:${Math.max(2, Math.round((T.t - a) / (nx.kg - a) * 100))}%"></i></div></div></div>` : ''}
    <div class="grid2" style="margin-top:10px"><button class="btn sm" data-a="trophies">🏆 Trophées</button><button class="btn sm" data-a="funShare" data-v="${s ? s.id : ''}">Partager l’image</button></div></div>`;
}

/* ================= Trophées ================= */
/* Tous les trophées cumulent ou valorisent la régularité, la variété et la récupération : aucun ne pousse à s’entraîner tous les jours ou à charger trop vite. */
function bestStreak(p) { // semaines avec au moins une séance ou activité ; les vacances ne cassent pas la série
  const has = new Set([...(p.sessions || []), ...(p.cardio || [])].map(x => weekStartISO(x.d))); if (!has.size) return 0;
  const off = w => (p.vacs || []).some(v => v && v.from && v.to && v.from <= addDaysISO(w, 6) && v.to >= w);
  let w = [...has].sort()[0], n = 0, best = 0, end = weekStartISO(todayISO()), g = 0;
  while (w <= end && g++ < 1500) { if (has.has(w)) { n++; best = Math.max(best, n); } else if (!off(w)) n = 0; w = addDaysISO(w, 7); } return best;
}
let TST_C = {};
function troStats(p) {
  const S = [...(p.sessions || [])].sort((a, b) => sessKey(a).localeCompare(sessKey(b))), C = p.cardio || [], key = [p.id, S.length, C.length, (p.wellness || []).length, TOT_C.rev || 0].join('|');
  if (TST_C.key === key) return TST_C.v;
  const r = { reps: 0, h: 0, ex: 0, rec: 0, gain: 0, run: 0, bike: 0, swim: 0, up: 0, mob: 0, chk: (p.wellness || []).length, light: 0, prog: 0, full: 0, mix: 0, tri: 0, sup: {} };
  const ids = new Set(), wk = {}, W = d => { const k = weekStartISO(d); return wk[k] = wk[k] || { m: new Set(), t: new Set() }; };
  S.forEach((s, i) => {
    r.reps += sessStats(s, p).reps || 0; r.h += (num(s.min) || 0) / 60; if (s.light) r.light++;
    const w = W(s.d); w.t.add('muscu'); s.exercises.forEach(e => { const ex = EX[e.ex]; if (!ex || !e.sets.some(x => x.done && x.type !== 'warm')) return; ids.add(e.ex); ex.m.forEach(m => w.m.add(m)); });
    const t = s.start ? new Date(s.start) : null, md = s.d.slice(5), H = t && localISOof(t) === s.d ? t.getHours() : null;
    if (H != null && H >= 4 && H < 7) r.sup.tot = 1; if (H != null && H >= 21) r.sup.nuit = 1; if (['12-24', '12-25', '12-26'].includes(md)) r.sup.noel = 1; if (md === '01-01') r.sup.an = 1; if (new Date(s.d + 'T12:00').getDay() === 0) r.sup.dim = 1;
    if (s.duo) r.sup.duo = 1; if (i && (Date.parse(s.d) - Date.parse(S[i - 1].d)) / 864e5 >= 21) r.sup.retour = 1; if (S[0] && (Date.parse(s.d) - Date.parse(S[0].d)) / 864e5 >= 365) r.sup.unan = 1;
  });
  C.forEach(c => { r.h += (num(c.min) || 0) / 60; r.up += num(c.dplus) || 0; const d = num(c.dist) || 0; W(c.d).t.add(c.type); if (c.type === 'course' || c.type === 'hyrox') r.run += d; if (c.type === 'velo') r.bike += d; if (c.type === 'natation') r.swim += d; if (c.type === 'mobilite') r.mob++; if (c.type === 'hyrox') r.sup.hyrox = 1; });
  r.ex = ids.size;
  Object.values(p.e1rm || {}).forEach(l => { let top = 0; (l || []).forEach(h => { if (!(h && h.v > 0)) return; if (top && h.v > top + .05 && h.src === 'seance') r.rec++; top = Math.max(top, h.v); }); if (l && l.length > 1 && l[0].v > 0) r.gain = Math.max(r.gain, (top / l[0].v - 1) * 100); });
  Object.values(wk).forEach(w => { if (Object.keys(MUSCLES).every(m => w.m.has(m))) r.full++; const e = ['course', 'velo', 'natation'].filter(x => w.t.has(x)); if (e.length === 3) r.tri++; if (w.t.has('muscu') && e.length && w.t.has('mobilite')) r.mix++; });
  const done = x => x && x.progress && x.progress.week > x.weeks; r.prog = (p.archives || []).filter(done).length + (done(p.program) ? 1 : 0);
  TST_C = { key, v: r }; return r;
}
const localISOof = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/* [clé, titre, note, valeur, unité affichée, paliers [but, dessin, titre]] */
const TRO = [
  ['sess', 'Séances', '', (p, r) => (p.sessions || []).length, v => `${v} séance${v > 1 ? 's' : ''}`, [[1, '🌱', 'Première séance'], [10, '💪', '10 séances'], [25, '⚡', '25 séances'], [50, '🔥', '50 séances'], [100, '💯', '100 séances'], [200, '👑', '200 séances'], [365, '🌟', '365 séances']]],
  ['week', 'Régularité', 'Au moins une séance ou une activité par semaine. Les vacances ne cassent pas la série.', p => bestStreak(p), v => `${v} sem.`, [[2, '📅', '2 semaines de suite'], [4, '🗓️', '4 semaines de suite'], [8, '⛓️', '8 semaines de suite'], [12, '🏔️', '12 semaines de suite'], [26, '🧭', '6 mois de suite'], [52, '🌍', 'Un an de suite']]],
  ['rec', 'Records battus', 'Chaque fois que ton 1RM estimé monte en séance, tous exercices confondus.', (p, r) => r.rec, v => `${v} record${v > 1 ? 's' : ''}`, [[1, '🥉', 'Premier record'], [5, '🥈', '5 records'], [10, '🥇', '10 records'], [25, '🏅', '25 records'], [50, '🎖️', '50 records'], [100, '🏆', '100 records']]],
  ['gain', 'Progrès sur un exercice', 'Ton meilleur 1RM comparé à ta première mesure, sur l’exercice où tu as le plus avancé.', (p, r) => Math.floor(r.gain), v => `+${v} %`, [[5, '📈', '+5 %'], [10, '🚦', '+10 %'], [20, '🧗', '+20 %'], [35, '🦾', '+35 %'], [50, '☄️', '+50 %']]],
  ['reps', 'Répétitions', '', (p, r) => r.reps, v => `${v.toLocaleString('fr-FR')} reps`, [[500, '🔁', '500 reps'], [1000, '🧱', '1 000 reps'], [5000, '🏗️', '5 000 reps'], [10000, '🌋', '10 000 reps'], [25000, '🪐', '25 000 reps']]],
  ['h', 'Temps d’entraînement', 'Muscu et endurance ensemble.', (p, r) => Math.floor(r.h), v => `${v} h`, [[5, '⏱️', '5 heures'], [24, '🌞', 'Un jour entier'], [50, '⌛', '50 heures'], [100, '🕰️', '100 heures'], [168, '📆', 'Une semaine entière']]],
  ['ex', 'Curiosité', 'Nombre d’exercices différents essayés.', (p, r) => r.ex, v => `${v} exercice${v > 1 ? 's' : ''}`, [[10, '🧩', '10 exercices'], [25, '🎨', '25 exercices'], [50, '🧪', '50 exercices'], [100, '📚', '100 exercices']]],
  ['bal', 'Équilibre', '', (p, r) => r.full, v => `${v} semaine${v > 1 ? 's' : ''}`, [[1, '🧍', 'Tous les muscles en une semaine'], [5, '⚖️', 'Corps complet, 5 semaines']]],
  ['mix', 'Touche-à-tout', 'Muscu, endurance et mobilité dans la même semaine.', (p, r) => r.mix, v => `${v} semaine${v > 1 ? 's' : ''}`, [[1, '🎯', 'Une semaine complète'], [4, '🎪', '4 semaines complètes']]],
  ['care', 'Mobilité', '', (p, r) => r.mob, v => `${v} fois`, [[1, '🧘', 'Première mobilité'], [10, '🌿', '10 mobilités'], [30, '🎋', '30 mobilités']]],
  ['chk', 'À l’écoute de ton corps', 'Check-ins remplis : sommeil, stress, fatigue, douleurs.', (p, r) => r.chk, v => `${v} check-in${v > 1 ? 's' : ''}`, [[7, '👂', '7 check-ins'], [30, '💚', '30 check-ins'], [100, '🧠', '100 check-ins']]],
  ['light', 'Savoir lever le pied', 'Séances allégées quand la fatigue est là : ça compte aussi.', (p, r) => r.light, v => `${v} séance${v > 1 ? 's' : ''}`, [[1, '🪶', 'Première séance allégée'], [5, '🍃', '5 séances allégées']]],
  ['prog', 'Programmes terminés', '', (p, r) => r.prog, v => `${v} programme${v > 1 ? 's' : ''}`, [[1, '🏁', 'Premier programme fini'], [3, '🎓', '3 programmes finis']]],
  ['run', 'Course à pied', 'Distances cumulées.', (p, r) => r.run, v => `${kmT(v)} km`, [[10, '👟', '10 km'], [42.195, '🏃', 'Un marathon'], [100, '🛣️', '100 km'], [500, '🗾', '500 km'], [1000, '🧭', '1 000 km']]],
  ['bike', 'Vélo', 'Distances cumulées. Tour de France 2026 : 3 333 km.', (p, r) => r.bike, v => `${kmT(v)} km`, [[50, '🚴', '50 km'], [250, '🌄', '250 km'], [1000, '🗺️', '1 000 km'], [3333, '💛', 'Le Tour de France']]],
  ['swim', 'Natation', 'Distances cumulées. Traversée de la Manche en ligne droite : environ 33 km.', (p, r) => r.swim, v => `${kmT(v)} km`, [[1, '🏊', '1 km'], [5, '🐟', '5 km'], [10, '🐬', '10 km'], [33, '🌊', 'La Manche']]],
  ['up', 'Dénivelé', 'D+ cumulé. Tour Eiffel 330 m, mont Blanc 4 807 m, Everest 8 849 m.', (p, r) => r.up, v => `${Math.round(v).toLocaleString('fr-FR')} m`, [[330, '🗼', 'La tour Eiffel'], [4807, '🏔️', 'Le mont Blanc'], [8849, '🗻', 'L’Everest']]],
  ['tri', 'Semaine triathlon', 'Natation, vélo et course dans la même semaine.', (p, r) => r.tri, v => `${v} semaine${v > 1 ? 's' : ''}`, [[1, '🥇', 'Première semaine'], [5, '🔱', '5 semaines'], [12, '🦈', '12 semaines']]],
];
const kmT = v => (Math.round(v * 10) / 10).toLocaleString('fr-FR');
const SUPR = [['noel', '🎄', 'Séance de Noël'], ['an', '🎆', 'Séance du 1er janvier'], ['dim', '☀️', 'Séance du dimanche'], ['tot', '🌅', 'Lève-tôt : avant 7 h'], ['nuit', '🦉', 'Oiseau de nuit : après 21 h'], ['duo', '🤝', 'WOD à deux'], ['hyrox', '🛷', 'Simulation HYROX'], ['retour', '🔙', 'Le grand retour, après une pause'], ['unan', '🥳', 'Un an avec PAO']];
function trophyList(p) {
  const T = totals(p), r = troStats(p);
  const L = [{ k: 'obj', t: 'Soulevé au total', note: '', v: T.t, f: tonTxt, l: OBJ.map(o => ({ k: o.id, e: o.e, t: o.titre, g: o.kg, on: T.t >= o.kg, d: T.at[o.id] })) }];
  TRO.forEach(([k, t, note, val, f, st]) => { const v = val(p, r); L.push({ k, t, note, v, f, l: st.map(([g, e, tt]) => ({ k: k + g, e, t: tt, g, on: v >= g })) }); });
  L.push({ k: 'sup', t: 'Surprises', note: 'Elles se découvrent en s’entraînant.', sup: 1, l: SUPR.map(([k, e, t]) => ({ k: 'z' + k, e, t, on: !!r.sup[k] })) });
  return L;
}
const trophyOn = p => trophyList(p).flatMap(f => f.l.filter(x => x.on).map(x => ({ ...x, fam: f.t })));
const trophyNear = p => trophyList(p).filter(f => !f.sup && !f.slow && f.v > 0).map(f => { const x = f.l.find(y => !y.on); return x ? { x, f, r: f.v / x.g } : null; }).filter(Boolean).sort((a, b) => b.r - a.r).slice(0, 3);
function trophiesModal(keep) {
  const p = P(), L = trophyList(p), all = L.flatMap(f => f.l), near = trophyNear(p), sh = $('#modal .sheet'), y = keep && sh ? sh.scrollTop : 0;
  const cell = (x, f) => `<div class="tro ${x.on ? 'on' : ''}"><span>${x.on ? x.e : f.sup ? '❔' : '🔒'}</span><b>${f.sup && !x.on ? 'Surprise' : esc(x.t)}</b><small>${x.on ? (x.d ? fdate(x.d) : 'gagné') : f.sup ? 'à découvrir' : f.k === 'obj' ? tonTxt(x.g) : 'à venir'}</small></div>`;
  const sec = f => { const on = f.l.filter(x => x.on), off = f.l.filter(x => !x.on), full = (UI.troAll || {})[f.k], all = full || f.sup, got = all ? on : on.slice(off.length ? -5 : -6), sh = all ? off : off.slice(0, Math.max(1, (got.length > 2 ? 6 : 3) - got.length)), hid = on.length + off.length - got.length - sh.length; // replié : les derniers gagnés et le prochain
    return `<div class="trosec"><div class="row between"><h3>${f.t}</h3><span class="small muted">${on.length}/${f.l.length}${!f.sup && f.v ? ` · ${f.f(f.v)}` : ''}</span></div>${f.note ? `<p class="tiny dim" style="margin:2px 0 0">${f.note}</p>` : ''}<div class="tros">${[...got, ...sh].map(x => cell(x, f)).join('')}</div>${hid > 0 ? `<button class="btn sm ghost" data-a="troAll" data-v="${f.k}">Voir les ${f.l.length} trophées</button>` : ''}</div>`; };
  const act = f => f.k === 'obj' || f.k === 'sess' || f.k === 'week' || f.sup || f.v > 0, A1 = L.filter(act), A2 = L.filter(f => !act(f));
  openModal(`<h2>Mes trophées</h2><p class="small muted">${all.filter(x => x.on).length} sur ${all.length}</p>
    ${near.length ? `<div class="card" style="margin-top:4px"><h3>Presque !</h3>${near.map(({ x, f, r }) => `<div class="nxt"><span>${x.e}</span><div style="flex:1"><div class="small"><b>${esc(x.t)}</b> <span class="muted">· ${f.t}</span></div><div class="pbar"><i style="width:${Math.max(3, Math.floor(r * 100))}%"></i></div><div class="tiny dim">${f.f(f.v)} sur ${f.f(x.g)}</div></div></div>`).join('')}</div>` : ''}
    ${A1.map(sec).join('')}${A2.length ? `<details class="data" ${UI.troOff ? 'open' : ''} data-trooff="1"><summary>Pas encore commencés (${A2.length})</summary>${A2.map(sec).join('')}</details>` : ''}
    <details class="data" style="margin-top:12px"><summary>D’où viennent les chiffres ?</summary><ul class="small muted" style="padding-left:18px">${OBJ.map(o => `<li>${esc(o.src)}</li>`).join('')}<li>Tour de France 2026, 3 333 km (france.fr)</li><li>Douvres – cap Gris-Nez, environ 33 km en ligne droite (Guinness World Records)</li><li>Mont Blanc, 4 807 m, mesure de septembre 2026 (géomètres-experts de Haute-Savoie)</li><li>Everest, 8 849 m, mesure de 2020 (Chine et Népal)</li><li>Tour Eiffel, 330 m (toureiffel.paris)</li><li>GR20, environ 180 km et 12 000 m de montée (Bookatrekking, Wikipédia ; d’autres guides donnent 177 à 200 km)</li><li>Spartathlon, d’Athènes à Sparte, 246 km (Runner’s World)</li><li>Saint-Jean-Pied-de-Port – Saint-Jacques-de-Compostelle, 773 km (ville de Pampelune)</li><li>Paris – Brest – Paris 2027, 1 220 km (paris-brest-paris.org)</li><li>Ironman : 3,8 km de nage et 180 km de vélo ; triathlon olympique : 1,5 km de nage (tri247.com)</li><li>+10 % au plus sur la plus longue course des 30 derniers jours : au-delà, plus de blessures chez 5 205 coureurs (Schuster Brandt Frandsen 2025, Br J Sports Med)</li><li>Mont Ventoux, 1 910 m (département de Vaucluse)</li><li>Bord de l’espace, 100 km, ligne de Kármán (Fédération aéronautique internationale)</li></ul></details>
    <p class="tiny dim">Tonnage = charge × répétitions, hors échauffement. Il compare des volumes de travail : ce n’est pas une note, une séance lourde et courte peut afficher moins de tonnes et être excellente. Les jours de repos ne font perdre aucun trophée.</p><button class="btn block" data-a="closeModal">Fermer</button>`);
  if (y) $('#modal .sheet').scrollTop = y;
}
/* activités, check-in, WOD… : prévenir quand un trophée tombe hors séance de muscu */
function trophyWatch(names) {
  names.forEach(n => { if (!A[n]) return; A[n] = (base => function (el) { const p = P(), had = new Set(trophyOn(p).map(x => x.k)), r = base.call(A, el); const neu = P().id === p.id ? trophyOn(p).filter(x => !had.has(x.k)) : []; if (neu.length) { setTimeout(() => toast(`🏆 Trophée ${neu[neu.length - 1].fam} : ${neu[neu.length - 1].t} ${neu[neu.length - 1].e}${neu.length > 1 ? ` et ${neu.length - 1} autre${neu.length > 2 ? 's' : ''}` : ''}`), 1600); confetti(); } return r; })(A[n]); });
}

/* ================= Image à partager ================= */
function funImage(p, s) {
  const ton = s ? sessStats(s, p).ton : totals(p).t, m = objFor(ton, s ? s.id : null), c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, x = c.getContext('2d');
  const F = (w, sz) => { x.font = `${w} ${sz}px system-ui,-apple-system,"Segoe UI",Roboto,"Noto Color Emoji",sans-serif`; }, fit = (t, y, w, sz, col) => { x.fillStyle = col; do { F(w, sz); sz -= 4; } while (x.measureText(t).width > W - 140 && sz > 24); x.fillText(t, W / 2, y); };
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1c2420'); g.addColorStop(.6, '#0b0d10'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.textAlign = 'center';
  fit('PAO', 130, 900, 76, '#c8f04a'); fit(s ? s.name : 'Depuis mes débuts', 210, 500, 44, '#a3aebb'); fit(s ? 'J’ai soulevé' : 'J’ai soulevé au total', 340, 600, 52, '#eef2f6'); fit(tonTxt(ton).replace(/\u202f/g, ' '), 490, 900, 160, '#c8f04a');
  const fr = m.n > 12 || m.n < 1 ? 1 : m.n - Math.floor(m.n), n = Math.max(1, Math.min(12, m.n > 12 ? 12 : Math.floor(m.n) + (fr > .05 && m.n > 1 ? 1 : 0))), per = n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : 4, rows = Math.ceil(n / per), sz = n === 1 ? 300 : n <= 3 ? 230 : rows <= 2 ? 190 : 150; F(400, sz); x.fillStyle = '#fff';
  for (let i = 0; i < n; i++) { const r = Math.floor(i / per), k = Math.min(per, n - r * per); const X = W / 2 + ((i % per) - (k - 1) / 2) * sz * 1.22, Y = 830 + (r - (rows - 1) / 2) * sz * 1.15 + sz * .1; if (i === n - 1 && n > 1 && fr > .05 && m.n <= 12) { x.globalAlpha = .18; x.fillText(m.o.e, X, Y); x.globalAlpha = 1; x.save(); x.beginPath(); const w = x.measureText(m.o.e).width; x.rect(X - w / 2, Y - sz * 1.2, w * fr, sz * 1.6); x.clip(); x.fillText(m.o.e, X, Y); x.restore(); } else x.fillText(m.o.e, X, Y); }
  fit((m.n < 1 ? 'soit ' : 'soit environ ') + objPhrase(m).replace(/\u202f/g, ' '), 1150, 800, 62, '#eef2f6');
  if (s) { const st = sessStats(s, p); fit(`${st.sets} séries · ${st.reps} reps${s.min ? ` · ${s.min} min` : ''}`, 1230, 500, 40, '#a3aebb'); } else fit(`${p.sessions.length} séance${p.sessions.length > 1 ? 's' : ''}`, 1230, 500, 40, '#a3aebb');
  fit(fdate(s ? s.d : todayISO()), 1295, 400, 32, '#77838f'); return c;
}
function funShare(id) {
  const p = P(), s = id ? p.sessions.find(z => z.id === id) : null; shareImg(funImage(p, s), `PAO-${s ? s.d : todayISO()}.png`);
}
function shareImg(canvas, name) {
  canvas.toBlob(b => {
    if (!b) { toast('Image impossible à créer ici'); return; }
    const f = new File([b], name, { type: 'image/png' });
    if (!FRAMED && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(() => { }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Image enregistrée');
  }, 'image/png');
}

/* ================= Où ça apparaît ================= */
/* 4 trophées affichés au plus : un seul par famille, le plus haut */
function newTro(neu) {
  if (!neu.length) return ''; const best = [...new Map(neu.map(x => [x.fam, x])).values()], l = best.slice(0, 4), rest = neu.length - l.length;
  return `<div class="newtro ${l.length > 1 ? 'two' : ''}">${l.map(x => `<div><span>${x.e}</span><b>${l.length > 1 ? 'Trophée !' : 'Trophée débloqué'}</b><small>${esc(x.t)}</small></div>`).join('')}</div>${rest > 0 ? `<button class="btn sm ghost block" data-a="trophies">et ${rest} autre${rest > 1 ? 's' : ''} trophée${rest > 1 ? 's' : ''}</button>` : ''}`;
}
finSave = (base => function () {
  const p = P(), n0 = p.sessions.length, had = new Set(trophyOn(p).map(x => x.k)); base(); const sh = $('#modal .sheet'), s = p.sessions.find(x => x.id === (UI.lastSaved || '')) || [...p.sessions].sort((a, b) => (b.end || 0) - (a.end || 0))[0]; if (!sh || p.sessions.length === n0 || !s) return;
  const neu = trophyOn(p).filter(x => !had.has(x.k)), h = sh.querySelector('h2'), rec = /class="chip acc">record</.test(sh.innerHTML);
  if (h) h.insertAdjacentHTML('afterend', `${funCard(p, s)}${newTro(neu)}`);
  countUp($('#scS')); if (neu.length || rec) confetti();
})(finSave);
A.viewSession = (base => function (el) { base(el); const p = P(), s = p.sessions.find(x => x.id === el.dataset.v), h = $('#modal .sheet h2'); if (s && h) { (h.nextElementSibling || h).insertAdjacentHTML('afterend', funCard(p, s)); countUp($('#scS')); } })(A.viewSession);
HOME_B.tons = 'Kilos soulevés en objets';
render = (base => function () {
  base(); const w = $('#view .wrap'), p = P(); if (!w || !p) return;
  if (UI.tab === 'home' && !hideHome('tons') && !DB.draft) {
    const T = totals(p); if (T.t) { const m = objFor(T.t), k = w.querySelector('.wkbar'), c = k && k.closest('.card'), h = `<button class="card tonhome" data-a="funTotal"><span class="big">${m.o.e}</span><span style="flex:1"><b>${tonTxt(T.t)} soulevés</b><span class="small muted" style="display:block">≈ ${objPhrase(m)}</span>${T.next ? `<span class="pbar"><i style="width:${Math.max(2, Math.round(T.t / T.next.kg * 100))}%"></i></span>` : ''}</span><span class="nx">${T.next ? T.next.e : '🏆'}</span></button>`; if (c) c.insertAdjacentHTML('afterend', h); else w.insertAdjacentHTML('beforeend', h); }
  }
  if (UI.tab === 'prog' && p.program && !UI.wiz) progShareCard(w, p);
  thumbs(w);
})(render);
/* petits dessins dans les listes d’exercices */
function thumbs(root) {
  root.querySelectorAll('.exline[data-a=exInfo][data-v]').forEach(n => { const ex = EX[n.dataset.v]; if (ex && !n.querySelector('.figt') && n.firstElementChild) { n.insertAdjacentHTML('afterbegin', figThumb(ex)); n.children[1].style.flex = '1'; } });
}
pickRows = (base => function (q) { return base(q).replace(/(<div class="it" data-a="pkGo" data-v="([\w-]+)"[^>]*>)/g, (m, a, id) => EX[id] ? a + figThumb(EX[id]).replace('class="figt"', 'class="figt sm"') : m).replace(/<div><b>/g, '<div style="flex:1"><b>'); })(pickRows);
findRows = (base => function (q) { const t = document.createElement('div'); t.innerHTML = base(q); t.querySelectorAll('[data-a=exInfo][data-v]').forEach(n => { const ex = EX[n.dataset.v]; if (ex && !n.querySelector('.figt')) { const i = n.querySelector('.ico'); if (i) i.outerHTML = figThumb(ex).replace('class="figt"', 'class="figt sm"'); else n.insertAdjacentHTML('afterbegin', figThumb(ex).replace('class="figt"', 'class="figt sm"')); } }); return t.innerHTML; })(findRows);
renderSession = (base => function () {
  const r = base.apply(this, arguments); document.querySelectorAll('#session .exc:not(.mini) .eh > [data-a=exInfo]').forEach(n => { const ex = EX[n.dataset.v], e = n.closest('.exc'); if (!ex || n.parentElement.querySelector('.figt,.figs')) return; n.insertAdjacentHTML('beforebegin', `<button class="figb" data-a="exInfo" data-v="${ex.id}" aria-label="Voir le mouvement">${e.classList.contains('now') ? figSvg(ex, 0, 'figs', `data-fig="${ex.id}"`) : figThumb(ex)}</button>`); }); return r;
})(renderSession);

/* ================= Mise à jour du programme : coach → coaché ================= */
function progPayload(p) {
  const pr = p.program, d = { type: 'pao-prog', v: 1, at: Date.now(), to: [p.id, ...(p.syncFrom || [])], name: p.name, coach: DB.settings.coach || '', program: JSON.parse(JSON.stringify(pr)), vlv: p.vlv || null, swap: p.swap || null, customEx: {} };
  const used = JSON.stringify([d.program.templates, d.swap]); Object.entries(DB.customEx || {}).forEach(([id, c]) => { if (used.includes(`"${id}"`)) d.customEx[id] = c; }); return d;
}
const progChanged = p => !!(p.program && p.syncSig && p.syncSig !== progSig(p.program));
function progMark(p) { if (!p.program.rev || progChanged(p)) p.program.rev = (p.program.rev || 0) + 1; p.syncSig = progSig(p.program); p.progSent = Date.now(); save(); }
function progShareCard(w, p) {
  if (w.querySelector('#progShare') || p.coach && p.coach.on || !(p.syncAt || p.syncFrom || p.progSent)) return;
  const ch = progChanged(p), h = `<div class="card ${ch ? 'hl' : ''}" id="progShare"><b>${ch ? `Programme modifié : ${esc(p.name)} ne l’a pas encore` : `Programme de ${esc(p.name)}`}</b><p class="tiny dim" style="margin:4px 0 8px">Il garde ses séances, ses 1RM et sa semaine en cours.${p.progSent ? ' Dernier envoi : ' + new Date(p.progSent).toLocaleDateString('fr-FR') + '.' : ''}</p><button class="btn ${ch ? 'primary' : ''} block" data-a="progSend">Envoyer la mise à jour</button></div>`;
  if (ch) w.insertAdjacentHTML('afterbegin', h); else w.insertAdjacentHTML('beforeend', h);
}
showShare = (base => async function () { await base(); const s = $('#modal .sheet'), b = s && s.querySelector('button.block[data-a=closeModal]'); if (b && s.querySelector('.qrbox')) b.insertAdjacentHTML('beforebegin', '<button class="btn block" style="margin-bottom:8px" data-a="progSend">Il a déjà ce programme : envoyer une mise à jour</button>'); })(showShare);
function progRead(d) {
  const r = syncRead(JSON.stringify({ ...d, type: 'pao-sync', from: 'x', sessions: [], cardio: [] })); if (!r || !r.program || !okId(r.program.id)) return null;
  return { ...r, to: (Array.isArray(d.to) ? d.to : []).filter(x => typeof x === 'string' && okId(x)), coach: syncClean(String(d.coach || '')).slice(0, 40), vlv: r.vlv, swap: r.swap };
}
const exCount = pr => { const m = new Set(); pr.templates.forEach(t => t.slots.forEach(s => m.add(s.ex))); return m; };
function progReceive(raw) {
  const d = progRead(raw); if (!d) { toast('Mise à jour illisible'); return; }
  UI.progIn = d; const L = Object.values(DB.profiles), hit = L.find(x => d.to.includes(x.id)), nm = id => esc((EX[id] || d.customEx[id]).n);
  const ask = hit || (L.length === 1 ? L[0] : null), old = ask && ask.program, a = exCount(d.program), b = old ? exCount(old) : new Set(), plus = [...a].filter(x => !b.has(x)), moins = [...b].filter(x => !a.has(x));
  openModal(`<h2>Mise à jour de ton programme</h2><p class="small muted">${d.coach ? `De ${esc(d.coach)} · ` : ''}${esc(GOALS[d.program.goal].label)} · ${d.program.templates.length} séances par semaine · ${d.program.weeks} semaines</p>
    ${old ? `${plus.length ? `<p class="small"><b>Nouveaux exercices :</b> ${plus.slice(0, 8).map(nm).join(', ')}</p>` : ''}${moins.length ? `<p class="small"><b>Retirés :</b> ${moins.slice(0, 8).filter(x => EX[x]).map(nm).join(', ')}</p>` : ''}${plus.length || moins.length ? '' : '<p class="small">Mêmes exercices : les réglages ou l’ordre ont changé.</p>'}` : ''}
    <p class="small muted">Tes séances passées, tes 1RM et ta semaine en cours sont gardés.</p>
    ${ask ? `<button class="btn primary block" data-a="progApply" data-v="${ask.id}">Appliquer${L.length > 1 ? ` à ${esc(ask.name)}` : ''}</button>` : `<div class="opts">${L.map(x => `<button class="opt" data-a="progApply" data-v="${x.id}"><b>Appliquer à ${esc(x.name)}</b></button>`).join('')}</div>`}<button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Plus tard</button>`);
}
function progApply(id) {
  const d = UI.progIn, p = DB.profiles[id]; UI.progIn = null; if (!d || !p) return;
  Object.entries(d.customEx).forEach(([k, c]) => { if (c && c.n) DB.customEx[k] = c; }); registerCustomEx();
  const old = p.program, pg = old && old.progress, same = old && (old.id === d.program.id || old.weeks === d.program.weeks || old.templates.length === d.program.templates.length);
  if (old && old.id !== d.program.id) archiveProgram(p);
  p.program = d.program; p.program.progress = same && pg ? { ...pg, week: Math.min(pg.week, d.program.weeks + 1), idx: Math.min(pg.idx, d.program.templates.length - 1) } : { week: 1, idx: 0 };
  if (d.vlv) p.vlv = { ...(p.vlv || {}), ...d.vlv }; if (d.swap) p.swap = { ...(p.swap || {}), ...d.swap };
  p.coach = p.coach || { on: true }; save(); closeModal(); if (p.id === DB.active) UI.tab = 'prog'; UI.wiz = null; render(); scrollTo(0, 0); toast('Programme mis à jour');
}
handleImport = (base => function (text, mode) { if (mode !== 'all' && /"type":\s*"pao-prog"/.test(text.slice(0, 200))) { let d; try { d = JSON.parse(text); } catch (e) { toast('Fichier illisible'); return; } progReceive(d); return; } return base(text, mode); })(handleImport);
receiveCode = (base => async function (code) { try { const d = await unpackCode(code); if (d && d.type === 'pao-prog') { progReceive(d); return; } } catch (e) { } return base(code); })(receiveCode);
Object.assign(A, {
  trophies: () => { UI.troAll = {}; UI.troOff = false; trophiesModal(); }, troAll: el => { UI.troAll = { ...(UI.troAll || {}), [el.dataset.v]: 1 }; const d = $('[data-trooff]'); UI.troOff = !!(d && d.open); trophiesModal(true); }, funShare: el => funShare(el.dataset.v),
  funTotal: () => { const h = funCard(P(), null); if (!h) { toast('Enregistre une séance avec des charges d’abord'); return; } openModal(`<h2>Tout ce que tu as soulevé</h2>${h}<button class="btn block" data-a="closeModal">Fermer</button>`); countUp($('#scT')); },
  progSend: () => { const p = P(); openModal(`<h2>Envoyer la mise à jour à ${esc(p.name)}</h2><div class="opts"><button class="opt" data-a="progFile"><b>Il a un Android : envoyer le fichier</b><small>Il l’ouvre avec Partager → PAO</small></button><button class="opt" data-a="progCode"><b>Il a un iPhone : copier le code</b><small>Il le colle dans Profil → Recevoir un code</small></button></div><button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Annuler</button>`); },
  progFile: () => {
    const p = P(); progMark(p); const t = JSON.stringify(progPayload(p)), name = `PAO-programme-${p.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-') || 'coache'}-${todayISO()}.txt`, f = new File([t], name, { type: 'text/plain' }); closeModal(); render();
    if (!FRAMED && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: name }).catch(e => { if (e && e.name !== 'AbortError') toast('Partage refusé par le téléphone'); }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Fichier enregistré : envoie-le à ton coaché');
  },
  progCode: async () => { const p = P(); progMark(p); const code = await packCode(progPayload(p)); try { await navigator.clipboard.writeText(code); closeModal(); render(); toast('Code copié : colle-le dans un message'); } catch (e) { openModal(`<h2>Code à envoyer</h2><p class="small muted">Copie tout le texte et envoie-le.</p><textarea readonly style="min-height:140px;font-size:.7rem">${esc(code)}</textarea><button class="btn block" data-a="closeModal">Fermer</button>`); } },
  progApply: el => progApply(el.dataset.v),
});
FIND.push({ i: '🏆', t: 'Mes trophées', s: 'Objets, records, régularité, endurance, surprises', go: ['trophies', {}], w: 'badge recompense medaille poids total' }, { i: '⚖️', t: 'Tout ce que j’ai soulevé', s: 'Total en tonnes et en objets', go: ['funTotal', {}], w: 'tonnage voiture fusee elephant cumul' }, { i: '🔁', t: 'Envoyer la mise à jour du programme', s: 'À un coaché qui l’a déjà', go: ['progSend', {}], w: 'coach coache modifier partager' });
trophyWatch(['saveCardio', 'mobiDone', 'saveCheckin', 'expSave', 'duoSave', 'hyxSave', 'svGo']);
