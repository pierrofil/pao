/* PAO v3.22 — des trophées intermédiaires : en course, rien ne tombait entre 100 et 500 km, soit plus d’un an et demi à 5 km par semaine */
'use strict';

/* Paliers ajoutés à ceux de features18, 25 et 30 (rien n’est retiré). [but, dessin, titre]
   Toujours des cumuls sur la durée : aucun trophée ne demande plus de distance en une fois, ni de s’entraîner tous les jours. */
{
  const fr = v => v.toLocaleString('fr-FR'), km = (v, e) => [v, e, `${fr(v)} km`], n = (v, e, t) => [v, e, `${fr(v)} ${t}`];
  const MORE = {
    run: [km(5, '🌱'), [21.0975, '🏅', 'Un semi-marathon'], km(30, '🍃'), km(60, '🍀'), km(80, '🌤️'), km(125, '🦌'), km(150, '🔥'), [180, '⛰️', 'La longueur du GR20'], km(210, '🐎'), [246, '🏛️', 'Athènes – Sparte'], km(300, '⚡'), km(350, '🦊'), km(400, '🌠'), km(450, '🎢'), km(600, '🦅'), [773, '🐚', 'Saint-Jacques'], km(1250, '🌙'), km(1500, '🌋'), km(2000, '🐺'), km(2500, '☄️'), km(3000, '🌍')],
    bike: [km(20, '🚲'), km(100, '💯'), km(150, '🍃'), km(350, '🌻'), km(500, '⚡'), km(750, '🦅'), [1220, '🥐', 'Paris – Brest – Paris'], km(1500, '🌠'), km(2000, '🔥'), km(2500, '🌋'), km(4000, '🐎'), km(5000, '☄️'), km(6000, '🌙'), km(7000, '🌵'), km(8000, '🧭'), km(9000, '🐪'), km(10000, '🌍')],
    swim: [km(2, '💧'), [3.8, '🦭', 'Nage d’un Ironman'], km(7.5, '🐢'), km(15, '🐙'), km(20, '🐡'), km(26, '🦑'), [42.195, '🏅', 'Un marathon à la nage'], km(60, '🐳'), km(80, '🦈'), km(100, '💯'), km(125, '🌀'), km(150, '🔱'), km(175, '🐋'), km(200, '🌍')],
    up: [[100, '🌱', '100 m de montée'], n(600, '🌲', 'm'), n(1000, '🐐', 'm'), [1910, '🚵', 'Le mont Ventoux'], n(3000, '🦅', 'm'), n(6500, '🌨️', 'm'), n(10000, '🎐', 'm'), [12000, '⛰️', 'Les montées du GR20'], n(15000, '🦙', 'm'), [17698, '🏔️', 'Deux fois l’Everest'], n(25000, '🎈', 'm'), n(35000, '✈️', 'm'), n(50000, '🌠', 'm'), n(75000, '🛰️', 'm'), [100000, '🚀', 'Le bord de l’espace']],
    sess: [[5, '🌿', '5 séances'], [35, '🎽', '35 séances'], [75, '🚂', '75 séances'], [150, '🦁', '150 séances'], [300, '🗿', '300 séances'], [500, '🏰', '500 séances'], [750, '🌋', '750 séances'], [1000, '🏆', '1 000 séances']],
    week: [[6, '🪴', '6 semaines de suite'], [16, '🌳', '16 semaines de suite'], [20, '🚞', '20 semaines de suite'], [39, '🍂', '9 mois de suite'], [78, '🌠', 'Un an et demi de suite'], [104, '👑', 'Deux ans de suite']],
    rec: [[3, '✨', '3 records'], [15, '🎯', '15 records'], [35, '🔥', '35 records'], [75, '🦾', '75 records'], [150, '🌋', '150 records'], [350, '☄️', '350 records']],
    gain: [[15, '🪜', '+15 %'], [25, '🚀', '+25 %'], [75, '🌋', '+75 %'], [100, '✖️', 'Force doublée']],
    reps: [[2500, '🔨', '2 500 reps'], [7500, '⚙️', '7 500 reps'], [15000, '🚂', '15 000 reps'], [35000, '☄️', '35 000 reps'], [50000, '🌍', '50 000 reps'], [75000, '🌌', '75 000 reps'], [100000, '👑', '100 000 reps']],
    h: [[10, '🎧', '10 heures'], [36, '🌗', 'Un jour et demi'], [72, '⛺', 'Trois jours entiers'], [130, '🎬', '130 heures'], [250, '🧱', '250 heures'], [336, '🗓️', 'Deux semaines entières'], [500, '🏛️', '500 heures']],
    ex: [[5, '🔎', '5 exercices'], [35, '🗝️', '35 exercices'], [75, '🎓', '75 exercices'], [150, '🧠', '150 exercices']],
    bal: [[3, '🤸', 'Corps complet, 3 semaines'], [10, '🏛️', 'Corps complet, 10 semaines'], [20, '💎', 'Corps complet, 20 semaines'], [35, '🗿', 'Corps complet, 35 semaines']],
    mix: [[2, '🎨', '2 semaines complètes'], [8, '🎡', '8 semaines complètes'], [16, '🎭', '16 semaines complètes'], [30, '🎆', '30 semaines complètes']],
    care: [[5, '🍃', '5 mobilités'], [20, '🐈', '20 mobilités'], [50, '🌊', '50 mobilités'], [100, '🪷', '100 mobilités']],
    chk: [[3, '📝', '3 check-ins'], [15, '🔋', '15 check-ins'], [50, '🧭', '50 check-ins'], [200, '🦉', '200 check-ins'], [365, '🌟', '365 check-ins']],
    light: [[3, '🛶', '3 séances allégées'], [10, '🕊️', '10 séances allégées']],
    prog: [[2, '📗', '2 programmes finis'], [5, '🏅', '5 programmes finis'], [10, '👑', '10 programmes finis']],
    tri: [[3, '🥉', '3 semaines'], [8, '🌊', '8 semaines'], [20, '⚡', '20 semaines'], [30, '👑', '30 semaines']],
    endu: [[2, '🌱', '2 semaines tenues'], [8, '🛤️', '8 semaines tenues'], [20, '🦅', '20 semaines tenues'], [30, '👑', '30 semaines tenues']],
  };
  TRO.forEach(f => { const has = new Set(f[5].map(x => x[0])); f[5].push(...(MORE[f[0]] || []).filter(x => !has.has(x[0]))); f[5].sort((a, b) => a[0] - b[0]); });
  const note = (k, t) => { TRO.find(x => x[0] === k)[2] = t; };
  note('run', 'Distances cumulées. GR20 : environ 180 km. Athènes – Sparte (Spartathlon) : 246 km. Saint-Jean-Pied-de-Port – Saint-Jacques : 773 km.');
  note('bike', 'Distances cumulées. Paris – Brest – Paris 2027 : environ 1 220 km. Tour de France 2026 : 3 333 km.');
  note('swim', 'Distances cumulées. Nage d’un Ironman : 3,8 km. Traversée de la Manche en ligne droite : environ 33 km.');
  note('up', 'D+ cumulé. Tour Eiffel 330 m, Ventoux 1 910 m, mont Blanc 4 807 m, Everest 8 849 m, GR20 environ 12 000 m, bord de l’espace 100 km.');
}
