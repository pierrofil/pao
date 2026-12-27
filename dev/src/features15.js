/* PAO v3.0 — lisibilité : sections repliables, recherche, outils rangés, séance guidée */
'use strict';

/* « Tout déplier » (Profil → Apparence) garde l’ancien affichage complet */
const FLAT = () => !!(DB.settings.flat || window.PAO_FLAT);
UI.open = UI.open || {}; UI.exOpen = {};

/* ================= Outils rangés par usage ================= */
const TOOLS = [
  ['M’entraîner', [['muscles', '🧍', 'Séance par muscles', 'Touche la carte, choisis la durée'], ['seances', '🗂️', 'Mes séances', 'Séances types réutilisables'], ['duo', '👥', 'WOD à deux', 'Synchro ou à se partager'], ['hyrox', '🏁', 'HYROX', 'Simulation et résultats'], ['wod', '⏲️', 'Chronos WOD', 'EMOM, AMRAP, Tabata'], ['mobi', '🧘', 'Mobilité du jour', 'Routine de 10 min']]],
  ['Adapter les exercices', [['niveaux', '🪜', 'Niveaux', 'Pompes genoux, tractions aidées…'], ['lib', '📚', 'Bibliothèque', '§ exercices et consignes'], ['exos', '➕', 'Mes exercices', 'Créer les tiens']]],
  ['Tester', [['tests', '🎯', 'Tests de départ', 'Entrer tes charges, ton 1RM'], ['sante', '🩺', 'Tests sport santé', 'Assis-debout, 6 min de marche']]],
  ['Calculer', [['rm', '🧮', 'Calculateur 1RM', 'Charges selon reps et RPE'], ['plates', '🏋️', 'Disques', 'Quoi mettre sur la barre'], ['timer', '⏱️', 'Chrono de repos', 'Minuteur avec signal'], ['rpe', '📏', 'Guide RPE', 'Comprendre l’échelle']]],
];
viewTools = (base => function () {
  if (UI.tool) return base();
  return `<div class="wrap">${TOOLS.map(([h, l]) => `<h2 class="sect">${h}</h2><div class="tools">${l.map(([k, i, t, s]) => `<button class="tool" data-a="tool" data-v="${k}"><span class="ico">${i}</span><b>${t}</b><small>${s.replace('§', Object.keys(EX).length)}</small></button>`).join('')}</div>`).join('')}</div>`;
})(viewTools);

/* ================= Check-in replié ================= */
checkinCard = (base => p => {
  if (FLAT() || UI.ciOpen || (p.wellness || []).some(x => x.d === todayISO())) return base(p);
  return `<button class="card ciGo" data-a="ciOpen"><span><b>Comment tu te sens ?</b><span class="small muted">Sommeil, stress, fatigue, courbatures : 10 secondes</span></span><span class="chev">›</span></button>`;
})(checkinCard);

/* ================= Sections repliables ================= */
const PROF_G = [
  ['fiche', 'Ma fiche', 'Âge, poids, niveau, notes', /^Fiche de/],
  ['mouv', 'Mouvements, repos et échauffement', 'Pompes genoux, temps de repos, tempo', /Niveaux et|^Repos et tempo|^Échauffement/],
  ['salle', 'Salles et matériel', 'Matériel, barre, disques, ballons', /^Mes salles|^Matériel|^Barre/],
  ['look', 'Apparence', 'Thème, couleurs, taille du texte, écrans', /^Apparence|^Accueil :|^Écran de/],
  ['save', 'Partager et sauvegarder', 'QR code, bilan PDF, Excel, Strava, sauvegarde', /^Coaching|^Sauvegarde/],
  ['infos', 'Installer, sources et suppression', 'Méthode, études, effacer ce profil', /^Installer|^Méthode|^Supprimer/],
];
const titleOf = c => { const t = c.querySelector('h2,h3'); return (t ? t : c).textContent.trim(); };
function fold(cards, key, title, sub, open) {
  if (!cards.length) return null;
  const d = document.createElement('details'); d.className = 'fold'; d.open = open; d.dataset.fold = key;
  d.innerHTML = `<summary><span><b>${title}</b>${sub ? `<span class="small muted">${sub}</span>` : ''}</span><span class="chev">›</span></summary><div class="foldin"></div>`;
  cards[0].before(d); cards.forEach(c => d.lastElementChild.append(c)); return d;
}
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.fold; if (k) UI.open[k] = e.target.open; }, true);
function tidyProf(w) {
  const cards = [...w.children].filter(c => c.classList.contains('card'));
  const flat = document.createElement('label'); flat.className = 'chk'; flat.innerHTML = `<input type="checkbox" data-flat="1" ${DB.settings.flat ? 'checked' : ''}> Tout déplier (affichage complet, sans sections)`;
  const look = cards.find(c => /^Apparence/.test(titleOf(c))); if (look) look.append(flat);
  if (FLAT()) return;
  PROF_G.forEach(([k, t, s, re]) => { const l = cards.filter(c => re.test(titleOf(c).replace(/^[^\p{L}]+/u, ''))); l.slice(1).reverse().forEach(c => l[0].after(c)); fold(l, 'prof-' + k, t, s, !!UI.open['prof-' + k]); });
}
function tidyProg(w) {
  const p = P(), pr = p.program; if (!pr || UI.wiz) return;
  const sess = [...w.children].filter(c => c.classList.contains('card') && c.querySelector('[data-a=startSession]') && !c.querySelector('[data-a=hyxGo]'));
  /* une seule consigne au lieu de la même sous chaque exercice */
  let miss = 0; w.querySelectorAll('.exline .tiny').forEach(n => { if (/^Trouve une charge/.test(n.textContent.trim())) { miss++; n.remove(); } });
  if (miss && sess[0]) sess[0].insertAdjacentHTML('beforebegin', '<p class="small muted" style="margin:8px 2px">Exercice sans charge affichée : prends un poids qui correspond au RPE indiqué. L’appli calcule la suite toute seule.</p>');
  sess.forEach(c => { const b = c.querySelector('[data-a=startSession]'); b.classList.add('primary'); });
  if (FLAT()) return;
  const cur = UI.progWeek === pr.progress.week - 1 ? pr.progress.idx : -1;
  sess.forEach((c, i) => {
    const names = [...c.querySelectorAll('.exline .nm')].map(n => n.textContent.trim()), h = c.querySelector('.row.between'), k = `prog-${i}`;
    const d = fold([c], k, titleOf(c) + (i === cur ? ' <span class="chip acc">Prochaine</span>' : ''), `${names.length} exercices · ≈ ${pr.templates[i] ? pr.templates[i].estMin : '?'} min`, k in UI.open ? UI.open[k] : i === Math.max(0, cur));
    if (h) h.remove(); d.classList.add('sess');
  });
  const rest = [...w.children].filter(c => c.classList.contains('card') && /^Repos et tempo|^Muscles prioritaires|^Volume prévu/.test(titleOf(c)));
  fold(rest, 'prog-set', 'Réglages et volume', 'Repos, tempo, muscles prioritaires, séries par muscle', !!UI.open['prog-set']);
}
render = (base => function () {
  base(); const w = $('#view .wrap'); if (!w) return;
  if (UI.tab === 'prof') tidyProf(w); else if (UI.tab === 'prog') tidyProg(w);
})(render);
document.addEventListener('change', e => { if (e.target.dataset.flat) { DB.settings.flat = e.target.checked; save(); setTimeout(() => { render(); scrollTo(0, 0); }, 0); } });

/* ================= Séance guidée ================= */
/* série à faire maintenant ; dans une supersérie, on alterne */
function curSet(s) {
  const L = blockLabels(s.exercises);
  for (let i = 0; i < s.exercises.length; i++) {
    const b = L[i], ids = b && b.size > 1 ? Array.from({ length: b.size }, (_, k) => b.a + k) : [i];
    const c = ids.map(ei => { const e = s.exercises[ei]; if (!e) return null; const si = e.sets.findIndex(x => !x.done); return si < 0 ? null : { ei, si, n: e.sets.filter(x => x.done && x.type === 'work').length, w: e.sets[si].type === 'warm' ? 0 : 1 }; }).filter(Boolean);
    if (c.length) return c.sort((x, y) => x.w - y.w || x.n - y.n || x.ei - y.ei)[0];
  }
  return null;
}
const kgStep = (ex, p) => { const l = loadType(ex, p); return l === 'kb' ? 4 : l === 'machine' ? +(p.plates.machine || 5) : l === 'halteres' ? +(p.plates.db || 2) : ['sled', 'disque', 'sac'].includes(l) ? 5 : 2.5; };
renderSession = (base => function () {
  base(); const s = DB.draft, box = $('#session'); if (!s || !UI.sessionOpen) return;
  const g = box.querySelector('.gear'); if (g && !FLAT() && s.exercises.some(e => e.sets.some(x => x.done))) g.remove(); // matériel : utile avant de commencer
  const p = P(), cur = curSet(s), cards = [...box.querySelectorAll('.exc')];
  cards.forEach((c, ei) => {
    const e = s.exercises[ei]; if (!e) return; const ex = EX[e.ex], done = e.sets.length && e.sets.every(x => x.done);
    if (done && !FLAT() && !UI.exOpen[s.id + ei]) {
      const d = e.sets.filter(x => x.type !== 'warm'), kg = d.map(x => x.kg).filter(x => x > 0), li = loadInfo(ex, p);
      c.classList.add('mini'); c.innerHTML = `<button class="minib" data-a="exReopen" data-v="${ei}"><span class="okd">✓</span><span><b>${esc(ex.n)}</b><span class="small muted">${d.length} série${d.length > 1 ? 's' : ''} · ${d.map(x => x.reps + (uTxt(e.presc, ex))).join(' / ')}${kg.length && !isBW(ex) ? ' · ' + esc(li.fmt(Math.max(...kg))) : ''}</span></span><span class="chev">›</span></button>`;
      return;
    }
    if (cur && cur.ei === ei) {
      c.classList.add('now'); const ck = c.querySelector(`[data-a=setDone][data-v="${ei}.${cur.si}"]`), r = ck && ck.closest('.srow'); if (!r) return;
      r.classList.add('cur'); const inp = k => r.querySelector(`[data-set="${ei}.${cur.si}"][data-k=${k}]`), b = (k, d, t) => `<button class="stp" data-a="stepSet" data-v="${ei}.${cur.si}" data-k="${k}" data-d="${d}">${t}</button>`;
      let h = ''; if (inp('kg') && ex.load !== 'medball') { const st = kgStep(ex, p); h += b('kg', -st, `−${fmtN(st)} kg`) + b('kg', st, `+${fmtN(st)} kg`); }
      if (inp('reps')) { const u = e.presc.unit, st = u === 's' || u === 'm' || ex.timed ? 5 : 1, l = uTxt(e.presc, ex) || ' rep'; h += b('reps', -st, `−${st}${l}`) + b('reps', st, `+${st}${l}`); }
      if (h) r.insertAdjacentHTML('afterend', `<div class="steps">${h}</div>`);
    }
  });
})(renderSession);
setDone = (base => function (ei, si) {
  const s = DB.draft; base(ei, si); if (!DB.draft || DB.draft !== s) return;
  setTimeout(() => { const r = $('#session .srow.cur'); if (!r || $('#session').classList.contains('bigm')) return;
    const b = r.getBoundingClientRect(), c = r.closest('.exc').getBoundingClientRect(), top = $('#session .shead').getBoundingClientRect().bottom + 8, low = innerHeight - 210;
    if (c.top >= top - 9 && b.bottom <= low) return; // déjà bien visible
    const d = b.bottom - (c.top - top) <= low ? c.top - top : b.top - innerHeight / 2; // nom de l’exercice en haut si possible
    $('#session').scrollBy({ top: d, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }, 60);
})(setDone);

/* ================= Recherche ================= */
const FIND = [
  ...TOOLS.flatMap(([, l]) => l.map(([k, i, t, s]) => ({ i, t, s: s.replace('§ ', ''), go: ['tool', { v: k }], w: '' }))),
  ...PROF_G.map(([k, t, s]) => ({ i: '👤', t, s, go: ['findProf', { v: k }], w: { look: 'mode clair sombre police accueil', save: 'export import partage excel csv strava agenda rappel', salle: 'equipement kettlebell haltere', mouv: 'facile difficile remplacer douleur', fiche: 'poids taille age sexe', infos: 'telecharger ecran accueil etude' }[k] || '' })),
  { i: '🎯', t: 'Objectifs de la semaine', s: 'Nombre de séances et jours', go: ['weekGoals', {}], w: 'jours modifier muscu velo course' },
  { i: '🏖', t: 'Vacances ou semaine allégée', s: 'Moins de matériel ou de temps', go: ['vacNew', {}], w: 'conges voyage pause' },
  { i: '📅', t: 'Nouveau programme', s: 'Changer d’objectif', go: ['newProgram', {}], w: 'creer force hypertrophie hyrox perte' },
  ...[['prog', 'Progrès et records', '1rm courbe'], ['hist', 'Historique des séances', 'modifier ancienne passee'], ['comp', 'Comparer deux périodes', ''], ['muscles', 'Muscles : volume et récupération', 'fatigue carte'], ['cal', 'Calendrier', ''], ['load', 'Charge d’entraînement', 'fatigue foster'], ['body', 'Poids et mensurations', 'corps'], ['well', 'Bien-être', 'sommeil douleur hooper']].map(([k, t, w]) => ({ i: '📈', t, s: 'Suivi', go: ['findSuivi', { v: k }], w })),
  { i: '🏃', t: 'Ajouter une course', s: 'Activité du jour', go: ['logCardio', { v: 'course' }], w: 'footing running endurance' }, { i: '🚴', t: 'Ajouter un vélo', s: 'Activité du jour', go: ['logCardio', { v: 'velo' }], w: 'sortie denivele' }, { i: '🏊', t: 'Ajouter une natation', s: 'Activité du jour', go: ['logCardio', { v: 'natation' }], w: 'nage piscine' },
];
const flatTxt = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function findRows(q) {
  const ws = flatTxt(q).split(/\s+/).filter(Boolean), fn = FIND.map((f, i) => [f, i]).filter(([f]) => { const t = flatTxt(`${f.t} ${f.s} ${f.w}`); return ws.every(x => t.includes(x)); });
  const ex = ws.length ? exSearch(q).slice(0, 25) : [];
  return `${fn.length ? `<div class="list">${fn.slice(0, ws.length ? 12 : 40).map(([f, i]) => `<button class="it fnd" data-a="findGo" data-v="${i}"><span class="ico">${f.i}</span><span><b>${esc(f.t)}</b><span class="small muted">${esc(f.s)}</span></span></button>`).join('')}</div>` : ''}${ex.length ? `<h3 style="margin-top:14px">Exercices</h3><div class="list">${ex.map(e => `<button class="it fnd" data-a="exInfo" data-v="${e.id}"><span><b>${esc(e.n)}</b><span class="small muted">${e.m.map(m => MUSCLES[m]).join(', ')}</span></span></button>`).join('')}</div>` : ''}${fn.length || ex.length ? '' : '<p class="empty">Rien trouvé. Essaie un autre mot.</p>'}`;
}
Object.assign(A, {
  ciOpen: () => { UI.ciOpen = true; const y = scrollY; render(); scrollTo(0, y); },
  exReopen: el => { UI.exOpen[DB.draft.id + el.dataset.v] = true; renderSession(); },
  stepSet: el => {
    const [ei, si] = el.dataset.v.split('.'), i = $(`#session [data-set="${ei}.${si}"][data-k=${el.dataset.k}]`); if (!i) return;
    const v = Math.max(0, Math.round((num(i.value) + +el.dataset.d) * 100) / 100); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
  },
  find: () => { openModal(`<h2>Rechercher</h2><input type="text" id="findQ" placeholder="Pompes, sauvegarde, vacances, 1RM…" autocomplete="off" aria-label="Rechercher"><div id="findL" style="margin-top:8px">${findRows('')}</div><button class="btn block" style="margin-top:12px" data-a="closeModal">Fermer</button>`); $('#findQ').focus(); },
  findGo: el => { const f = FIND[+el.dataset.v]; closeModal(); A[f.go[0]]({ dataset: f.go[1] }); },
  findProf: el => { UI.tab = 'prof'; UI.tool = null; UI.open['prof-' + el.dataset.v] = true; render(); const d = $(`[data-fold="prof-${el.dataset.v}"]`); if (d) scrollTo(0, d.getBoundingClientRect().top + scrollY - 76); },
  findSuivi: el => { UI.tab = 'suivi'; UI.suivi = el.dataset.v; UI.tool = null; render(); scrollTo(0, 0); },
});
document.addEventListener('input', e => { if (e.target.id === 'findQ') $('#findL').innerHTML = findRows(e.target.value); });
