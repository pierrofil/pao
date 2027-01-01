/* PAO v3.21 — ton mois et ton année en bref, les mots de la muscu expliqués, série de semaines gardée quand l’objectif change */
'use strict';

/* ================= Série de semaines : changer d’objectif ne l’efface plus ================= */
/* p.goalLog = [{ until, goal }] : objectif en vigueur avant la semaine `until`. Jusqu’à la v3.20, seul « Objectifs » l’écrivait : créer un programme avec plus de jours,
   en reprendre un ou recevoir celui du coach remettait la série à zéro. On compare maintenant à chaque enregistrement (p.goalNow = dernier objectif vu). */
const goalReg = p => { const r = regPlan(p); return r && r.weekdays && r.weekdays.length ? r.weekdays.length : 2; };
function goalWatch(p) {
  const cur = goalReg(p), old = p.goalNow; if (old === cur) return; const ws = weekStartISO(todayISO());
  if (old > 0) { const log = p.goalLog = p.goalLog || []; if (!(log.length && log[log.length - 1].until >= ws)) log.push({ until: ws, goal: old }); } // deux changements la même semaine : on garde l’objectif d’avant le premier
  else goalRepair(p, cur, ws);
  p.goalNow = cur;
}
/* une seule fois, pour les profils d’avant la v3.21 : on retrouve les anciens objectifs dans les programmes archivés. Jamais plus haut que l’objectif actuel, pour ne raccourcir aucune série. */
function goalRepair(p, cur, ws) {
  const log = [...(p.goalLog || [])], has = new Set(log.map(g => g.until));
  (p.archives || []).forEach(a => { if (!a || !isDay(a.archivedAt) || !(a.weekdays || []).length) return; const until = weekStartISO(a.archivedAt), goal = Math.min(a.weekdays.length, cur); if (until <= ws && !has.has(until) && goal < cur) { has.add(until); log.push({ until, goal }); } });
  if (log.length) p.goalLog = log.sort((a, b) => a.until.localeCompare(b.until));
}
save = (base => function () { Object.values(DB.profiles).forEach(goalWatch); return base.apply(this, arguments); })(save);
load = (base => function () { base(); Object.values(DB.profiles).forEach(goalWatch); })(load);

/* la plus longue série, avec la même règle que celle en cours */
function goalBest(p) {
  const by = {}; (p.sessions || []).forEach(s => { const w = weekStartISO(s.d); by[w] = (by[w] || 0) + 1; }); const l = Object.keys(by).sort(), end = weekStartISO(todayISO()); if (!l.length) return 0;
  let n = 0, best = 0; for (let w = l[0], g = 0; w <= end && g < 1500; g++, w = addDaysISO(w, 7)) { const o = weeklyGoal(p, w), c = by[w] || 0; if (!o && !c) continue; if (c >= Math.max(1, o)) best = Math.max(best, ++n); else if (w !== end) n = 0; } return best;
}
/* après une pause ou au tout début : ce qui est fait, pas un zéro */
const streakHead = st => st.n ? `🔥 ${st.n} semaine${st.n > 1 ? 's' : ''} d’affilée` : !st.goal ? '🌿 Pas de muscu prévue cette semaine' : `💪 Cette semaine : ${st.cur} séance${st.cur > 1 ? 's' : ''} sur ${st.goal}`;
function streakSub(p, st) {
  const b = goalBest(p), rec = b >= 2 && b > st.n ? `ta plus longue série : ${b} semaines` : '';
  if (st.n) return `muscu cette semaine : ${st.cur}/${st.goal} séance${st.goal > 1 ? 's' : ''}${rec ? ` · ${rec}` : ''}`;
  return rec ? rec[0].toUpperCase() + rec.slice(1) : st.goal ? 'Objectif de la semaine atteint = 1 semaine de série' : 'Ta série attend ton retour';
}

/* ================= Ton mois, ton année en bref ================= */
/* Tout est calculé à l’affichage : aucun champ ajouté, sauf p.mbSeen (bilan masqué). Choix de l’appli : seulement ce qui a été fait et ce qui a monté.
   Pas de comparaison du nombre de séances d’un mois à l’autre, pas de poids ni de bien-être : rien ne pousse à en faire toujours plus, rien ne juge une pause. */
HOME_B.mois = 'Bilan du mois (les 7 premiers jours du mois)';
const RC_DAYS = 7;
const rcPrev = () => addDaysISO(todayISO().slice(0, 7) + '-01', -1).slice(0, 7);
const rcMonth = pre => new Date(pre + '-15T12:00').toLocaleDateString('fr-FR', { month: 'long' });
const rcName = pre => pre.length === 4 ? `Année ${pre}` : capF(`${rcMonth(pre)} ${pre.slice(0, 4)}`);
const rcOf = pre => pre.length === 4 ? `année ${pre}` : `mois ${/^[aeiouéâ]/.test(rcMonth(pre)) ? 'd’' : 'de '}${rcMonth(pre)}`;
const rcIn = (p, pre) => (p.sessions || []).some(s => s.d.startsWith(pre)) || (p.cardio || []).some(c => c.d.startsWith(pre));
const rcTime = m => m < 60 ? `${Math.round(m)} min` : `${Math.floor(Math.round(m) / 60)} h${Math.round(m) % 60 ? ` ${String(Math.round(m) % 60).padStart(2, '0')}` : ''}`;
/* tout ce qui compte comme un record : 1RM estimé qui monte en séance, puis charge, reps, temps (même règle que les trophées) */
function rcRecords(p) {
  const l = progEvents(p); Object.entries(p.e1rm || {}).forEach(([ex, h]) => { let top = 0; (h || []).forEach(x => { if (!(x && x.v > 0)) return; if (top && x.v > top + .05 && x.src === 'seance') l.push({ ex, d: x.d }); top = Math.max(top, x.v); }); }); return l;
}
/* progrès d’un exercice pendant la période : meilleur d’avant (ou première fois de la période) → meilleur de la période. Seulement les hausses. */
function rcGains(p, pre) {
  const S = [...(p.sessions || [])].filter(s => !s.express).sort((a, b) => sessKey(a).localeCompare(sessKey(b))), ids = new Set(S.filter(s => s.d.startsWith(pre)).flatMap(s => s.exercises.map(e => e.ex)).filter(x => EX[x])), out = [];
  ids.forEach(id => {
    const ex = EX[id], H = (p.e1rm || {})[id] || [], inn = H.filter(h => h && h.v > 0 && h.d.startsWith(pre)), old = H.filter(h => h && h.v > 0 && h.d < pre), top = l => Math.max(...l.map(h => h.v));
    if (inn.length && (old.length || inn.length > 1)) { const a = old.length ? top(old) : inn[0].v, b = top(inn); if (b > a + .05) { const u = loadInfo(ex, p).n === 2 ? ' kg par haltère' : ' kg'; out.push({ ex: id, a: fmt(a), b: `${fmt(b)}${u}`, s: `1RM estimé${bwCoef(ex) ? ', poids du corps compris' : ''}`, r: b / a - 1 }); } return; }
    const A1 = new Map(), B1 = new Map(); // piste → séries d’avant, séries de la période (sans celles faites bien plus dures que prévu)
    S.forEach(s => s.exercises.forEach(e => { if (e.ex !== id) return; pgTracks(e, p).forEach((l, k) => { l = l.filter(o => !pgOver(o.x, o.e)); if (!l.length) return; const now = s.d.startsWith(pre); if (!now && s.d >= pre) return; const m = now && (A1.has(k)) ? B1 : A1; m.set(k, [...(m.get(k) || []), ...l]); }); }));
    let best = null; B1.forEach((l, k) => { const a = [...A1.get(k)].sort(pgHeavy)[0], b = [...l].sort(pgHeavy)[0]; if (!(b.kg > a.kg || b.kg === a.kg && b.n > a.n)) return; const r = b.kg > a.kg ? (a.kg ? b.kg / a.kg - 1 : 0) : b.n / a.n - 1, g = { u: uTxt(b.e.presc, ex) }; if (!best || r > best.r) best = { ex: id, a: pgTxt(a, id, g, p), b: pgTxt(b, id, g, p), s: '', r }; });
    if (best) out.push(best);
  });
  return out.sort((a, b) => b.r - a.r);
}
/* trophées gagnés pendant la période : ceux de la fin moins ceux du début. Les programmes finis n’ont pas de date : pas comptés ici. */
function rcTrophies(p, pre) {
  const cut = (ok, tag) => ({ ...p, id: `${p.id}|${pre}|${tag}`, sessions: (p.sessions || []).filter(x => ok(x.d)), cardio: (p.cardio || []).filter(x => ok(x.d)), wellness: (p.wellness || []).filter(x => ok(x.d)), archives: [], program: null, objs: (p.objs || []).filter(o => o.done && ok(o.done)), e1rm: Object.fromEntries(Object.entries(p.e1rm || {}).map(([k, l]) => [k, (l || []).filter(h => h && ok(h.d))])) });
  const had = new Set(trophyOn(cut(d => d < pre, 'a')).map(x => x.k)); return trophyOn(cut(d => d < pre || d.startsWith(pre), 'b')).filter(x => !had.has(x.k));
}
function recapOf(p, pre) {
  const S = (p.sessions || []).filter(s => s.d.startsWith(pre)), C = (p.cardio || []).filter(c => c.d.startsWith(pre)); if (!S.length && !C.length) return null;
  const r = { pre, n: S.length, min: 0, ton: 0, act: {}, rec: rcRecords(p).filter(x => x.d.startsWith(pre)).length, gains: rcGains(p, pre), tro: rcTrophies(p, pre), months: {} };
  S.forEach(s => { r.min += num(s.min) || 0; r.ton += sessStats(s, p).ton; r.months[s.d.slice(0, 7)] = (r.months[s.d.slice(0, 7)] || 0) + 1; });
  C.forEach(c => { const a = r.act[c.type] = r.act[c.type] || { n: 0, km: 0 }; a.n++; a.km += num(c.dist) || 0; r.min += num(c.min) || 0; });
  return r;
}
const rcActs = r => Object.entries(r.act).map(([k, a]) => { const l = (CARDIO[k] || CARDIO.autre).l; return a.km ? `${l} ${kmT(a.km)} km` : `${l} ${a.n} fois`; });
const rcTiles = r => [[r.n, r.n > 1 ? 'séances de muscu' : 'séance de muscu'], [r.min ? rcTime(r.min) : 0, 'd’entraînement'], [r.ton ? tonTxt(r.ton) : 0, 'soulevés'], [r.rec, r.rec > 1 ? 'records battus' : 'record battu']].filter(([v]) => v);
const rcYearOK = (p, y) => new Set([...(p.sessions || []), ...(p.cardio || [])].filter(x => x.d.startsWith(y)).map(x => x.d.slice(0, 7))).size > 1;
function rcBars(r) { // année : séances de muscu par mois
  const l = Array.from({ length: 12 }, (_, i) => r.months[`${r.pre}-${String(i + 1).padStart(2, '0')}`] || 0), m = Math.max(...l, 1); if (!r.n) return '';
  return `<h3>Séances de muscu par mois</h3><div class="rcbars" role="img" aria-label="${l.map((n, i) => `${rcMonth(`${r.pre}-${String(i + 1).padStart(2, '0')}`)} ${n}`).join(', ')}">${l.map((n, i) => `<div><b>${n || ''}</b><i style="height:${Math.round(n / m * 64)}px"></i><span>${'JFMAMJJASOND'[i]}</span></div>`).join('')}</div>`;
}
function recapModal(pre) {
  const p = P(), r = recapOf(p, pre); if (!r) { toast('Rien d’enregistré sur cette période'); return; } const year = pre.length === 4, on = todayISO().startsWith(pre), acts = rcActs(r), T = r.tro, y = pre.slice(0, 4);
  const best = [...new Map(T.map(x => [x.fam, x])).values()].slice(0, 6), rest = T.length - best.length; // un par famille, le plus haut
  openModal(`<div class="rcm"><h2>${rcName(pre)}${on ? ' <span class="chip">en cours</span>' : ''}</h2><div class="rcg">${rcTiles(r).map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    ${r.ton ? `<p class="small" style="text-align:center;margin:0 0 4px">${objFor(r.ton, pre).o.e} Ça fait ≈ <b>${objPhrase(objFor(r.ton, pre))}</b></p>` : ''}
    ${acts.length ? `<h3>Et aussi</h3><div class="row small">${acts.map(t => `<span class="chip">${t}</span>`).join('')}</div>` : ''}
    ${year ? rcBars(r) : ''}
    ${r.gains.length ? `<h3>📈 Tes plus beaux progrès</h3><div class="list">${r.gains.slice(0, year ? 5 : 3).map(g => `<div class="it" data-a="exInfo" data-v="${g.ex}"><span>${esc(EX[g.ex].n)}${g.s ? `<span class="tiny dim" style="display:block">${g.s}</span>` : ''}</span><span class="small pgr">${g.a} → <b>${g.b}</b></span></div>`).join('')}</div>` : ''}
    ${T.length ? `<h3>🏆 ${T.length > 1 ? `${T.length} trophées gagnés` : 'Un trophée gagné'}</h3><div class="row small">${best.map(x => `<span class="chip">${x.e} ${esc(x.t)}</span>`).join('')}${rest > 0 ? `<button class="btn sm ghost" data-a="trophies">et ${rest} de plus</button>` : ''}</div>` : ''}
    <p class="tiny dim" style="margin:12px 0">Seulement ce que tu as fait et ce qui a monté. Un mois plus calme n’efface rien.</p>
    <button class="btn primary block" data-a="recapShare" data-v="${pre}">Partager l’image</button>
    ${!year && rcYearOK(p, y) ? `<button class="btn block" style="margin-top:8px" data-a="recap" data-v="${y}">Voir toute l’année ${y}</button>` : ''}<button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Fermer</button></div>`);
}
/* carte d’accueil, du 1er au 7 ; pas sur la fiche d’un coaché reçue par fichier */
function recapCard(p) {
  const pre = rcPrev(); if (+todayISO().slice(8) > RC_DAYS || hideHome('mois') || p.syncAt || DB.draft || p.mbSeen === pre || !rcIn(p, pre)) return '';
  const S = p.sessions.filter(s => s.d.startsWith(pre)), y = pre.slice(0, 4), t = S.reduce((a, s) => a + sessStats(s, p).ton, 0), jan = pre.endsWith('-12') && rcYearOK(p, y);
  return `<div class="card rcard"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><div><h3>🗓️ Ton ${rcOf(pre)} en bref</h3><div class="small muted">${S.length ? `${S.length} séance${S.length > 1 ? 's' : ''} de muscu${t ? ` · <span style="white-space:nowrap">${tonTxt(t)} soulevés</span>` : ''}` : 'Tes activités, tes distances, tes trophées'}</div></div><button class="btn sm ghost" data-a="recapHide" data-v="${pre}">Masquer</button></div>
    <div class="row" style="margin-top:10px"><button class="btn primary" style="flex:1" data-a="recap" data-v="${pre}">Voir mon mois</button>${jan ? `<button class="btn" style="flex:1" data-a="recap" data-v="${y}">Mon année ${y}</button>` : ''}</div></div>`;
}
/* toujours accessible sous le calendrier, pour n’importe quel mois */
suiviCal = (base => function () {
  const p = P(), pre = UI.calMonth || todayISO().slice(0, 7), y = pre.slice(0, 4), a = rcIn(p, pre), b = rcYearOK(p, y), h = base(); if (!a && !b) return h;
  return `${h}<div class="row" style="margin:12px 0">${a ? `<button class="btn" style="flex:1" data-a="recap" data-v="${pre}">${capF(rcMonth(pre))} en bref</button>` : ''}${b ? `<button class="btn" style="flex:1" data-a="recap" data-v="${y}">Année ${y} en bref</button>` : ''}</div>`;
})(suiviCal);
/* image à partager : ni prénom, ni poids, ni bien-être */
function recapImage(p, pre) {
  const r = recapOf(p, pre), c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, x = c.getContext('2d'), nb = s => String(s).replace(/\u202f/g, ' ');
  const F = (w, z) => { x.font = `${w} ${z}px system-ui,-apple-system,"Segoe UI",Roboto,"Noto Color Emoji",sans-serif`; }, fit = (t, X, y, w, z, col, max) => { x.fillStyle = col; do { F(w, z); z -= 2; } while (x.measureText(t).width > max && z > 22); x.fillText(t, X, y); };
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1c2420'); g.addColorStop(.6, '#0b0d10'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.textAlign = 'center';
  fit('PAO', W / 2, 130, 900, 76, '#c8f04a', 900); fit(`Mon ${rcOf(pre)}${pre.length === 7 ? ` ${pre.slice(0, 4)}` : ''}`, W / 2, 215, 700, 56, '#eef2f6', 940);
  const T = rcTiles(r); T.forEach(([v, l], i) => { const last = i === T.length - 1 && T.length % 2, X = last ? W / 2 : i % 2 ? 790 : 290, y = 390 + Math.floor(i / 2) * 210; fit(nb(v), X, y, 900, 118, '#c8f04a', 440); fit(l, X, y + 56, 500, 38, '#a3aebb', 440); });
  let y = 390 + Math.ceil(T.length / 2) * 210 - 20; if (r.ton) { const m = objFor(r.ton, pre); fit(`${m.o.e} ≈ ${nb(objPhrase(m))}`, W / 2, y, 700, 46, '#eef2f6', 940); y += 80; }
  const A1 = rcActs(r); if (A1.length) { fit(nb(A1.join(' · ')), W / 2, y, 500, 40, '#a3aebb', 940); y += 80; }
  const G = r.gains.slice(0, 3).filter((_, i) => y + 70 + i * 100 < 1230); if (G.length) { fit('Mes plus beaux progrès', W / 2, y + 10, 700, 40, '#c8f04a', 900); y += 80; G.forEach(k => { fit(EX[k.ex].n, W / 2, y, 600, 38, '#eef2f6', 940); fit(nb(`${k.a} → ${k.b}`), W / 2, y + 46, 500, 36, '#a3aebb', 940); y += 105; }); }
  if (r.tro.length && y < 1260) fit(`🏆 ${r.tro.length} trophée${r.tro.length > 1 ? 's' : ''}`, W / 2, Math.max(y + 20, 1290), 600, 40, '#eef2f6', 900);
  return c;
}
Object.assign(A, {
  recap: el => recapModal(el.dataset.v), recapShare: el => shareImg(recapImage(P(), el.dataset.v), `PAO-${el.dataset.v}.png`),
  recapHide: el => { P().mbSeen = el.dataset.v; save(); const y = scrollY; render(); scrollTo(0, y); toast('Tu le retrouves dans Suivi → Séances → Calendrier'); },
  recapLast: () => { const p = P(), l = [todayISO().slice(0, 7), ...[...(p.sessions || []), ...(p.cardio || [])].map(x => x.d.slice(0, 7)).sort().reverse()], m = l.find(x => rcIn(p, x)); if (m) recapModal(m); else toast('Enregistre d’abord une séance'); },
});
FIND.push({ i: '🗓️', t: 'Mon mois, mon année en bref', s: 'Séances, progrès, trophées, image à partager', go: ['recapLast', {}], w: 'bilan resume recap mensuel annuel' });

/* ================= Les mots de la muscu ================= */
/* Définitions écrites pour l’appli ; « src » : étude ouverte et vérifiée pour ce qui n’est pas une simple définition. */
const MOTS = [
  ['Lire une séance', [
    ['rep', 'Répétition (rep)', 'Un mouvement complet : tu descends et tu remontes, ça fait 1 rep.', 'reps'],
    ['serie', 'Série', 'Plusieurs reps à la suite, sans pause. « 3 × 8-12 » veut dire : 3 séries de 8 à 12 reps, avec un repos entre chaque.', 'set'],
    ['rpe', 'RPE', 'Ta note d’effort sur 10, à la fin de la série. RPE 8 : tu aurais pu faire encore 2 reps propres. RPE 9 : encore 1. RPE 10 : aucune.', 'effort difficulte note', 'zourdos2016'],
    ['rir', 'Reps en réserve', 'Les reps propres que tu aurais encore pu faire. C’est l’autre façon de lire le RPE : RPE 7 = 3 en réserve.', 'rir'],
    ['kg', 'Le poids affiché', 'À la barre, c’est le total, barre comprise. Avec des haltères, « 2 × 10 kg » veut dire 10 kg dans chaque main.', 'charge kilo barre haltere'],
    ['echauf', 'Échauffement (É)', 'Des séries plus légères avant les vraies, marquées « É ». Elles ne comptent pas dans tes kilos soulevés.', 'palier'],
    ['role', 'Principal, secondaire, accessoire', 'Principal : le gros exercice du jour, à faire en forme. Secondaire : il complète. Accessoire : un petit muscle en plus, à garder pour la fin.', 'role'],
    ['tempo', 'Tempo', 'La vitesse du mouvement, en secondes : descente, pause en bas, montée, pause en haut. « Tempo libre » : fais comme tu le sens, en contrôlant.', 'vitesse lent'],
  ]],
  ['Comprendre son programme', [
    ['aa', 'Adaptation anatomique', 'Les premières semaines : des séries longues et des poids modérés. Tu apprends les gestes et ton corps s’habitue avant de charger plus.', 'phase debut'],
    ['hyp', 'Hypertrophie', 'Prendre du muscle. Dans PAO, c’est la phase avec le plus de séries, surtout de 8 à 12 reps.', 'masse volume phase'],
    ['hypf', 'Hypertrophie fonctionnelle', 'Entre le muscle et la force : un peu plus lourd, 5 à 8 reps.', 'phase'],
    ['force', 'Phase de force', 'Peu de reps (3 à 5), des poids lourds et de longs repos.', 'phase lourd'],
    ['fv', 'Force-vitesse', 'Peu de reps, le plus vite possible, avec des sauts.', 'puissance explosif phase'],
    ['pic', 'Pic de force', 'Les dernières semaines avant un test : 1 à 3 reps, très lourd.', 'phase max'],
    ['end', 'Force-endurance', 'Des séries longues (15 reps et plus) avec peu de repos, pour tenir l’effort.', 'phase endurance'],
    ['renfo', 'Renforcement', 'Des séries de 10 à 12 reps, sans forcer, pour gagner en force au quotidien.', 'sante phase'],
    ['fonc', 'Force fonctionnelle', 'Des séries de 8 à 10 reps, un peu plus lourd qu’au début, toujours avec de la marge.', 'sante phase'],
    ['deload', 'Décharge', 'Une semaine plus légère, prévue exprès pour récupérer : moins de séries et moins d’effort. Ce n’est pas un recul. Chez 246 sportifs de force et de musculation interrogés, elle durait en moyenne 6 jours, toutes les 5 à 6 semaines.', 'repos recuperation leger semaine', 'rogerson2024'],
    ['fb', 'Full body', 'Une séance qui fait travailler tout le corps.', 'complet'],
    ['blocs', 'Par phases', 'Le programme avance par étapes : d’abord le volume, puis des poids plus lourds.', 'periodisation bloc lineaire'],
  ]],
  ['Suivre ses progrès', [
    ['rm', '1RM', 'Le poids le plus lourd que tu pourrais soulever une seule fois. PAO l’estime avec tes séries : pas besoin de le tester.', 'maximum max force'],
    ['ton', 'Tonnage', 'Poids × reps, additionné sur toute la séance. Il compare des quantités de travail, ce n’est pas une note.', 'volume kilos soulevés'],
    ['foster', 'Charge d’entraînement', 'La difficulté de la séance (0 à 10) multipliée par sa durée en minutes. Elle permet d’additionner muscu, course, vélo et natation.', 'fatigue foster', 'foster2001'],
    ['doms', 'Courbatures', 'Une gêne musculaire après un effort inhabituel ou beaucoup de descentes freinées, la plus forte 2 à 3 jours après. Une douleur vive pendant un mouvement, ce n’est pas ça : arrête l’exercice.', 'douleur muscle mal', 'hotfiel2018'],
  ]],
  ['Mots croisés en salle', [
    ['uni', 'Unilatéral, « par côté »', 'Un bras ou une jambe à la fois. Fais toutes les reps prévues de chaque côté.', 'jambe bras'],
    ['ss', 'Supersérie', 'Deux exercices enchaînés, puis le repos.', 'superset enchainer'],
    ['drop', 'Série dégressive', 'À la fin d’une série, tu baisses le poids et tu continues tout de suite.', 'drop set'],
    ['rp', 'Rest-pause', 'Une série, quelques secondes de pause, puis encore quelques reps avec le même poids.', 'pause'],
    ['echec', 'Échec', 'Le moment où tu ne peux plus faire une rep propre. PAO garde presque toujours de la marge.', 'rpe 10 fatigue'],
    ['core', 'Gainage', 'Tenir le tronc solide et immobile, comme dans la planche.', 'abdos planche'],
    ['plyo', 'Pliométrie', 'Des sauts et des rebonds, pour l’explosivité. Un « contact » = une fois où tes pieds touchent le sol.', 'saut contact'],
    ['emom', 'EMOM, AMRAP, Tabata', 'EMOM : tu recommences au début de chaque minute. AMRAP : le plus de tours possible dans le temps donné. Tabata : 20 secondes d’effort, 10 secondes de repos, 8 fois.', 'wod chrono crossfit'],
  ]],
];
const MOT = Object.fromEntries(MOTS.flatMap(([, l]) => l.map(m => [m[0], m])));
const nbsp = t => t.replace(/« /g, '«\u00a0').replace(/ ([»:;?!])/g, '\u00a0$1'); // pas de guillemet ni de « : » seul en début de ligne
const motHTML = m => `<div class="mot" id="mot-${m[0]}"><b>${nbsp(m[1])}</b><p>${nbsp(m[2])}</p>${m[4] ? `<p class="src">${esc(SOURCES[m[4]])}</p>` : ''}</div>`;
const toolMots = () => `<div class="card"><h2>Les mots de la muscu</h2><p class="small muted">Tu peux aussi taper un mot dans la recherche 🔍 en haut de l’écran.</p></div>${MOTS.map(([t, l]) => `<div class="card"><h3>${t}</h3>${l.map(motHTML).join('')}</div>`).join('')}<p class="tiny dim">Définitions écrites simplement pour PAO. Les règles et toutes les études sont dans Profil → Installer, sources et suppression.</p>`;
viewTools = (base => function () { return UI.tool === 'mots' ? `<div class="wrap"><button class="btn sm ghost" data-a="tool" data-v="">← Outils</button>${toolMots()}</div>` : base(); })(viewTools);
TOOLS.find(x => x[0] === 'Calculer')[1].push(['mots', '💬', 'Les mots de la muscu', 'RPE, 1RM, décharge…']);
A.mots = el => { const l = (el.dataset.v || '').split(',').map(k => MOT[k]).filter(Boolean); if (!l.length) return; openModal(`<h2>${l.length > 1 ? 'Les mots de cette séance' : 'C’est quoi ?'}</h2>${l.map(motHTML).join('')}<button class="btn primary block" style="margin-top:12px" data-a="closeModal">Compris</button><button class="btn ghost block" style="margin-top:8px" data-a="motsAll">Voir tous les mots</button>`); };
A.motsAll = () => { closeModal(); UI.tab = 'tools'; UI.tool = 'mots'; render(); scrollTo(0, 0); };
FIND.push({ i: '💬', t: 'Les mots de la muscu', s: 'Définitions simples', go: ['motsAll', {}], w: 'lexique glossaire definition vocabulaire comprendre' }, ...Object.values(MOT).map(m => ({ i: '💬', t: `C’est quoi : ${m[1]}`, s: 'Définition', go: ['mots', { v: m[0] }], w: m[3], mot: 1 })));
/* recherche vide : la liste des mots n’encombre pas, elle répond seulement à ce qu’on tape */
findRows = (base => function (q) { if (flatTxt(q).trim()) return base(q); const keep = FIND.filter(f => f.mot); keep.forEach(f => FIND.splice(FIND.indexOf(f), 1)); const h = base(q); FIND.push(...keep); return h; })(findRows);

/* bouton sur la prochaine séance et dans Programme, pendant les 6 premières séances (même durée que le rappel du RPE, choix de l’appli) */
const PH_MOT = { end2: 'end', vit: 'fv' };
function motsFor(wk, slots, pr) {
  const k = ['rpe', PH_MOT[wk.phase] || wk.phase]; if (wk.deload) k.push('deload'); k.push('serie');
  if (slots.some(s => s.role === 'plyo')) k.push('plyo'); if (slots.some(s => (EX[s.ex] || {}).uni)) k.push('uni'); if (slots.some(s => s.ss)) k.push('ss'); if (pr.templates.some(t => /^Full body/.test(t.name))) k.push('fb'); k.push('role');
  return [...new Set(k)].filter(x => MOT[x]);
}
function motsBtn(p, wi, ti) {
  const pr = p.program; if (!pr || (p.sessions || []).length >= RPE_NEW) return ''; const wk = pr.plan[wi]; if (!wk || !pr.templates[ti]) return ''; const l = motsFor(wk, weekSlots(pr, wk, ti, p), pr), n = l.slice(0, 2).map(k => k === 'rpe' ? 'le RPE' : `« ${MOT[k][1].toLowerCase()} »`);
  return `<button class="btn block motb" data-a="mots" data-v="${l.join()}">💬 ${nbsp(`C’est quoi ${n.join(', ')} ?`)}</button>`;
}
nextSessionCard = (base => function (p) { const h = base(p), pr = p.program, b = pr && pr.progress.week <= pr.weeks ? motsBtn(p, pr.progress.week - 1, pr.progress.idx) : '', i = b ? h.indexOf('<button class="btn block expbtn"') : -1; return i < 0 ? h : h.slice(0, i) + b + h.slice(i); })(nextSessionCard);
viewProg = (base => function () { const h = base(), p = P(); if (!p.program || UI.wiz || p.program.progress.week > p.program.weeks) return h; const b = motsBtn(p, UI.progWeek == null ? p.program.progress.week - 1 : UI.progWeek, p.program.progress.idx); return b ? h.replace('<div class="weeks">', `${b}<div class="weeks">`) : h; })(viewProg);
