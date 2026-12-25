/* PAO v3.4 — « Trouver mon niveau » : musculation (modèle publié en 5 critères), activité générale (OMS), variantes de mouvements */
'use strict';

/* Santos Junior et al. 2021 : 5 critères notés de 1 à 4, le niveau est la moyenne (1-1,9 débutant ; 2-2,9 intermédiaire ; 3-3,9 avancé ; 4 très avancé).
   Seuils de l’article : durée d’entraînement sans interruption, technique, force en % du poids du corps. Paliers de coupure (1, 4, 8 mois) reconstitués d’après des extraits.
   Choix de l’appli : mêmes paliers de durée pour l’expérience passée ; critère de force ignoré s’il est inconnu. Modèle théorique, pas encore validé par une étude. */
const NV_REL = { M: { dc_barre: [60, 100, 120], squat_barre: [80, 120, 150], sdt: [100, 150, 180] }, F: { dc_barre: [40, 60, 80], squat_barre: [60, 100, 130], sdt: [80, 120, 160] } };
const NV_L = ['', 'Débutant', 'Intermédiaire', 'Avancé', 'Très avancé'];
const NV_ACT = [
  ['En reprise d’activité', '🌱', 'Sous le repère de l’OMS pour l’instant (150 min par semaine d’activité modérée). Chaque minute compte déjà.'],
  ['Actif', '🚶', 'Tu atteins le repère de l’OMS : 150 à 300 min par semaine d’activité modérée, ou la moitié en intense.'],
  ['Sportif entraîné', '🏃', 'Environ 3 entraînements par semaine ou plus dans un sport, avec un objectif.'],
  ['Compétiteur de haut niveau', '🏅', 'Niveau national ou plus.'],
];
/* une question par écran */
const NV_Q = [
  { k: 'act', t: 'Combien de temps bouges-tu par semaine ?', s: 'Marche rapide, vélo, natation, sport… L’effort intense compte double.', o: [[0, 'Moins de 2 h 30', ''], [1, 'Entre 2 h 30 et 5 h', ''], [2, 'Plus de 5 h', '']] },
  { k: 'sport', t: 'Fais-tu un sport régulièrement ?', s: 'N’importe lequel : course, natation, foot, danse…', o: [[0, 'Non, ou de temps en temps', ''], [1, '1 à 2 fois par semaine', ''], [2, '3 fois par semaine ou plus', 'avec un objectif ou des compétitions'], [3, 'Niveau national ou plus', '']] },
  { k: 'time', t: 'La muscu en ce moment : depuis quand, sans vraie pause ?', s: 'Charges, machines ou poids du corps, au moins une fois par semaine.', o: [[0, 'Je n’en ai jamais fait', ''], [1, 'Je n’en fais pas, ou depuis moins de 2 mois', ''], [2, 'De 2 mois à 1 an', ''], [3, 'De 1 à 3 ans', ''], [4, 'Plus de 3 ans', '']] },
  { k: 'stop', t: 'Ta dernière séance de muscu, c’était quand ?', s: '', if: a => a.time !== 0, o: [[4, 'Il y a moins d’un mois', ''], [3, 'Entre 1 et 4 mois', ''], [2, 'Entre 4 et 8 mois', ''], [1, 'Plus de 8 mois', '']] },
  { k: 'past', t: 'En tout dans ta vie, combien de temps de muscu régulière ?', s: 'Additionne toutes tes périodes.', if: a => a.time !== 0, o: [[1, 'Moins de 2 mois', ''], [2, 'De 2 mois à 1 an', ''], [3, 'De 1 à 3 ans', ''], [4, 'Plus de 3 ans', '']] },
  { k: 'tech', t: 'Squat, développé couché, soulevé de terre : ta technique ?', s: 'Sois honnête : ça sert à choisir des exercices sûrs pour toi.', if: a => a.time !== 0, o: [[1, 'Je ne les connais pas', ''], [2, 'Je les ai faits, sans être sûr de moi', ''], [3, 'Je suis à l’aise sur la plupart', ''], [4, 'Je les maîtrise, même lourd', '']] },
  { k: 'kg', t: 'Tes charges, si tu les connais', s: 'Une série récente suffit : le poids et le nombre de reps. Laisse vide ce que tu ne sais pas.', if: a => a.time > 0 && a.tech > 1, form: 1 },
  { k: 'pu', t: 'La pompe la plus dure que tu fais 8 fois proprement ?', s: 'Ne teste que si tu te sens bien.', fig: 1, o: [['pompes', 'Classique, au sol', ''], ['pompes_inclinees', 'Mains sur un banc', ''], ['pompes_genoux', 'Sur les genoux', ''], ['pompes_hautes', 'Mains sur une table', ''], ['pompes_mur', 'Contre un mur', '']] },
  { k: 'pun', t: a => a.pu === 'pompes' ? 'Combien de pompes d’affilée ?' : `Combien d’affilée : ${EX[a.pu].n.toLowerCase()} ?`, s: 'Propres, sans t’arrêter. Ton vrai nombre aujourd’hui : PAO part de là pour tes séries.', if: a => !!a.pu, num: [1, 150], id: a => a.pu },
  { k: 'tr', t: 'Et les tractions ?', s: '', fig: 1, o: [['tractions', 'Au moins 3 sans aide', ''], ['tractions_assist', 'Avec un élastique ou une machine', ''], ['rowing_inverse', 'Pas encore : rowing sous une barre basse', ''], ['tirage_elast', 'Pas encore : tirage à l’élastique', '']] },
  { k: 'trn', t: 'Combien de tractions d’affilée, sans aide ?', s: 'Bras tendus en bas, menton au-dessus de la barre. Ton vrai nombre aujourd’hui : PAO part de là pour tes séries.', if: a => a.tr === 'tractions', num: [1, 60], id: () => 'tractions' },
  { k: 'ch', t: 'Te lever d’une chaise 10 fois sans les mains ?', s: '', fig: 1, o: [['squat_goblet', 'Facile', 'je peux ajouter du poids'], ['squat_pdc', 'J’y arrive', 'sans poids en plus'], ['squat_chaise', 'C’est dur', ''], ['squat_appui', 'J’ai besoin d’un appui', '']] },
  { k: 'saut', t: 'Sauter te pose problème ?', s: 'Genou, cheville, dos, périnée, appréhension…', o: [['box_jump', 'Non', ''], ['box_bas', 'Un peu', 'je préfère de petits sauts'], ['box_montee', 'Oui', 'pas de saut pour moi']] },
  { k: 'sante', t: 'Dernière question : ta santé', s: 'As-tu un problème de cœur ou de tension, une douleur dans la poitrine, des vertiges ou malaises, une maladie chronique suivie, une blessure que le sport pourrait aggraver, une grossesse en cours, ou un avis médical qui limite le sport ?', o: [[0, 'Non, rien de tout ça', ''], [1, 'Oui, au moins un', '']], note: 'Ta réponse n’est pas enregistrée. Si tu réponds oui et que tu appliques le résultat, seul le mode « Sport santé » reste dans ton profil et ton programme.' },
];
const nvList = a => NV_Q.filter(q => !q.if || q.if(a));
/* force : moyenne des points des exercices renseignés */
function nvForce(a, sex, bw) {
  const T = NV_REL[sex]; if (!T || !(bw > 0)) return null; const l = Object.keys(T).filter(id => a.e1 && a.e1[id] > 0).map(id => { const r = a.e1[id] / bw * 100; return { id, r, pt: 1 + T[id].filter((x, i) => i === 2 ? r > x : r >= x).length }; });
  return l.length ? { pt: l.reduce((s, x) => s + x.pt, 0) / l.length, l } : null;
}
function nvScore(a, sex, bw) {
  const act = a.sport === 3 ? 3 : a.sport === 2 ? 2 : a.act >= 1 ? 1 : 0;
  if (!a.time) return { lv: 1, mean: 1, act, crit: [['Musculation', 1, 'jamais pratiquée']], none: 1 };
  const f = nvForce(a, sex, bw), crit = [['Entraînement en cours', a.time], ['Dernière coupure', a.stop], ['Expérience passée', a.past], ['Technique', a.tech]];
  if (f) crit.push(['Force', f.pt, f.l.map(x => `${EX[x.id].n} ${Math.round(x.r)} %`).join(', ')]);
  const mean = crit.reduce((s, c) => s + c[1], 0) / crit.length, m = Math.floor(mean + 1e-9);
  return { lv: Math.min(3, m), raw: m, mean, act, crit, noForce: !f };
}
/* ---------- Écrans ---------- */
function nvStart() { const p = P(), e1 = {}; Object.keys(NV_REL.M).forEach(id => { const c = currentE1(p, id); if (c) e1[id] = c; }); UI.nv = { i: 0, a: { e1 }, had: { ...e1 }, sex: p.info.sex || '', bw: p.info.bw || '' }; nvDraw(); }
function nvDraw() {
  const N = UI.nv; if (!N) return; const l = nvList(N.a), q = l[N.i]; if (!q) { nvResult(); return; }
  const v = N.a[q.k];
  openModal(`<div class="nvp"><i style="width:${Math.round(N.i / l.length * 100)}%"></i></div><div class="tiny dim">Question ${N.i + 1} sur ${l.length}</div><h2 style="margin:6px 0">${typeof q.t === 'function' ? esc(q.t(N.a)) : q.t}</h2>${q.s ? `<p class="small muted">${q.s}</p>` : ''}
    ${q.form ? nvForm(N) : q.num ? nvNumF(N, q) : `<div class="opts nvo">${q.o.map(([x, t, s]) => `<button class="opt ${v === x ? 'on' : ''}" data-a="nvPick" data-v="${x}">${q.fig ? figThumb(EX[x]).replace('class="figt"', 'class="figt sm"') : ''}<span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></button>`).join('')}</div>`}
    ${q.note ? `<p class="tiny dim">${q.note}</p>` : ''}
    <div class="row" style="margin-top:12px">${N.i ? '<button class="btn" data-a="nvBack">Retour</button>' : ''}<button class="btn ghost" data-a="nvQuit">Quitter</button></div>`);
}
/* un nombre, ou « je ne sais pas » */
const nvNumF = (N, q) => `<label class="field"><span>Nombre de reps</span><input inputmode="numeric" id="nvNum" value="${esc(N.a[q.k] || (maxRep(P(), q.id(N.a)) || {}).n || '')}"></label><button class="btn primary block" data-a="nvNum">Continuer</button><button class="btn ghost block" style="margin-top:8px" data-a="nvNumNo">Je ne sais pas</button>`;
function nvForm(N) {
  return `<div class="grid2"><label class="field"><span>Sexe (seuils différents)</span><select id="nvSex"><option value="">—</option><option value="F" ${N.sex === 'F' ? 'selected' : ''}>Femme</option><option value="M" ${N.sex === 'M' ? 'selected' : ''}>Homme</option></select></label><label class="field"><span>Ton poids (kg)</span><input inputmode="decimal" id="nvBw" value="${esc(N.bw)}"></label></div>
    ${Object.keys(NV_REL.M).map(id => `<div class="field"><span>${esc(EX[id].n)}${N.had[id] ? ` · 1RM connu : ${fmt(N.had[id])} kg` : ''}</span><div class="grid2"><input inputmode="decimal" data-nk="${id}" placeholder="kg (barre comprise)" aria-label="${esc(EX[id].n)}, charge" value="${esc((N.raw && N.raw[id] || [])[0] || '')}"><input inputmode="numeric" data-nr="${id}" placeholder="reps" aria-label="${esc(EX[id].n)}, répétitions" value="${esc((N.raw && N.raw[id] || [])[1] || '')}"></div></div>`).join('')}
    <button class="btn primary block" data-a="nvForm">Continuer</button><button class="btn ghost block" style="margin-top:8px" data-a="nvSkip">Je ne sais pas</button>`;
}
function nvResult() {
  const N = UI.nv, a = N.a, r = nvScore(a, N.sex, num(N.bw)), A3 = NV_ACT[r.act], p = P(), age = ageOf(p), pub = a.sante ? 'sante' : age >= 65 ? 'senior' : null, pt = v => (Math.round(v * 10) / 10).toLocaleString('fr-FR');
  N.r = r; N.pub = pub;
  openModal(`<h2>Ton niveau</h2>
    <div class="card hl" style="text-align:center"><div class="tiny dim">Musculation</div><div class="skg" style="font-size:2rem;font-weight:900;color:var(--acc)">${NV_L[r.raw || r.lv]}</div>
      <div class="nvb">${[1, 2, 3, 4].map(x => `<i class="${r.mean >= x ? 'on' : ''}"></i>`).join('')}</div>
      <div class="small muted">${r.none ? 'Tu pars de zéro, et c’est là que les progrès sont les plus rapides.' : `Moyenne : ${pt(r.mean)} sur 4`}</div></div>
    ${r.none ? '' : `<div class="list">${r.crit.map(([t, v, s]) => `<div class="it"><span>${t}${s ? `<span class="tiny dim" style="display:block">${s} du poids du corps</span>` : ''}</span><span class="nvb sm">${[1, 2, 3, 4].map(x => `<i class="${v >= x - .01 ? 'on' : ''}"></i>`).join('')}</span></div>`).join('')}</div>`}
    ${r.noForce && !r.none ? '<p class="tiny dim">Sans tes charges, le critère de force n’est pas compté. Refais le test quand tu les connaîtras.</p>' : ''}
    <div class="card"><div class="row" style="gap:12px;flex-wrap:nowrap"><span style="font-size:1.9rem">${A3[1]}</span><span><b>${A3[0]}</b><span class="small muted" style="display:block">${A3[2]}</span></span></div></div>
    ${a.sante ? '<div class="alert warn"><span class="ic">!</span><div><b>Avant de commencer, parles-en à ton médecin.</b> Montre-lui le programme si tu peux. PAO règlera les séances en mode « Sport santé », plus progressif, mais ça ne remplace pas son avis. Douleur dans la poitrine, malaise ou essoufflement inhabituel : arrête et appelle le 15 ou le 112.</div></div>' : ''}
    <h3>Ce que PAO va régler</h3><ul class="small" style="padding-left:18px;margin:6px 0"><li>Niveau : <b>${NV_L[r.lv]}</b> (exercices, nombre de séries, difficulté)</li><li>Pompes : <b>${esc(EX[a.pu].n)}${a.pun ? ` (${a.pun} d’affilée)` : ''}</b></li><li>Tractions : <b>${esc(EX[a.tr].n)}${a.tr === 'tractions' && a.trn ? ` (${a.trn} d’affilée)` : ''}</b></li><li>Squat : <b>${esc(EX[a.ch].n)}</b></li><li>Sauts : <b>${esc(EX[a.saut].n)}</b></li>${pub ? `<li>Public : <b>${esc(PUBLICS[pub])}</b></li>` : ''}</ul>
    <button class="btn primary block" data-a="nvApply">${p.program ? 'Appliquer à mon profil' : 'Appliquer et créer mon programme'}</button><div class="row" style="margin-top:8px"><button class="btn" data-a="nvBack">Retour</button><button class="btn ghost" data-a="nvQuit">Quitter sans rien changer</button></div>
    <details class="data"><summary>Comment c’est calculé ?</summary><p class="small muted">Le niveau de musculation suit un modèle publié en 2021 : 5 critères notés de 1 à 4, puis la moyenne. Ses auteurs le proposent à partir de la littérature ; il n’a pas encore été validé par une étude. Les paliers de coupure et d’expérience passée sont adaptés par l’appli. Le niveau d’activité suit le repère de l’OMS et les catégories de McKay 2022, simplifiées. C’est un point de départ : l’appli corrige ensuite les charges avec tes RPE.</p>${['santos2021', 'oms2020', 'mckay2022'].map(k => `<div class="src">${esc(SOURCES[k])}</div>`).join('')}</details>`);
}
const nvCard = p => { const t = p.lvTest, old = t && (Date.now() - Date.parse(t.d + 'T12:00')) / 864e5 > 90; return `<div class="card"><h3>Mon niveau</h3>${t ? `<p class="small" style="margin:0 0 8px"><b>${NV_L[t.raw || t.lv]}</b> en musculation · ${NV_ACT[t.act][0].toLowerCase()}<span class="tiny dim" style="display:block">test du ${fdate(t.d)}${old ? ' : plus de 3 mois, tu as sûrement progressé' : ''}</span></p>` : '<p class="small muted">Une dizaine de questions, environ 2 minutes. PAO règle ensuite les exercices et la difficulté.</p>'}<button class="btn ${t && !old ? '' : 'primary'} block" data-a="nvGo">${t ? 'Refaire le test' : 'Trouver mon niveau'}</button></div>`; };
Object.assign(A, {
  nvGo: () => nvStart(), nvQuit: () => { UI.nv = null; closeModal(); },
  nvBack: () => { UI.nv.i = Math.max(0, Math.min(UI.nv.i, nvList(UI.nv.a).length) - 1); nvDraw(); },
  nvPick: el => { const N = UI.nv, q = nvList(N.a)[N.i], x = q.o.find(o => String(o[0]) === el.dataset.v); if (!x) return; if (q.k === 'pu' && N.a.pu !== x[0]) delete N.a.pun; N.a[q.k] = x[0]; N.i++; nvDraw(); },
  nvNum: () => { const N = UI.nv, q = nvList(N.a)[N.i], v = num($('#nvNum').value); if (!(v >= q.num[0] && v <= q.num[1])) { toast(`Entre un nombre de ${q.num[0]} à ${q.num[1]}, ou touche « Je ne sais pas »`); return; } N.a[q.k] = Math.round(v); N.i++; nvDraw(); },
  nvNumNo: () => { const N = UI.nv; delete N.a[nvList(N.a)[N.i].k]; N.i++; nvDraw(); },
  nvSkip: () => { const N = UI.nv; N.sex = $('#nvSex').value; N.bw = $('#nvBw').value; N.i++; nvDraw(); },
  nvForm: () => {
    const N = UI.nv; N.sex = $('#nvSex').value; N.bw = $('#nvBw').value; N.raw = {}; N.a.e1 = { ...N.had }; let bad = 0, any = Object.keys(N.had).length;
    document.querySelectorAll('[data-nk]').forEach(i => { const id = i.dataset.nk, kg = num(i.value), rp = num($(`[data-nr="${id}"]`).value); if (i.value || $(`[data-nr="${id}"]`).value) N.raw[id] = [i.value, $(`[data-nr="${id}"]`).value]; if (!kg && !rp) return; if (!(kg > 0 && kg < 600 && rp >= 1 && rp <= 30)) { bad = 1; return; } N.a.e1[id] = e1rm(kg, Math.round(rp)); any++; });
    if (bad) { toast('Il faut un poids et un nombre de reps (1 à 30)'); return; } if (any && (!N.sex || !(num(N.bw) > 25 && num(N.bw) < 300))) { toast('Indique ton sexe et ton poids, ou touche « Je ne sais pas »'); return; } N.i++; nvDraw();
  },
  nvApply: () => {
    const N = UI.nv, p = P(), a = N.a, r = N.r; if (!r) return;
    p.info.level = r.lv; if (N.pub) p.info.public = N.pub; if (N.sex) p.info.sex = N.sex; const bw = num(N.bw); if (bw && bw !== num(p.info.bw)) setBW(bw);
    if (N.raw) Object.keys(N.raw).forEach(id => { if (a.e1[id] && a.e1[id] !== N.had[id]) pushE1(p, id, a.e1[id], 'test'); });
    [['pompes', a.pu], ['tractions', a.tr], ['squat', a.ch], ['sauts', a.saut]].forEach(([k, id]) => { const f = LADDERS.find(x => x.k === k); setLv(p, k, id === f.l[0] ? null : id); });
    if (a.pun) setMaxRep(p, a.pu, a.pun); if (a.tr === 'tractions' && a.trn) setMaxRep(p, 'tractions', a.trn);
    if (p.lastWiz) { p.lastWiz.level = r.lv; if (N.pub) p.lastWiz.public = N.pub; }
    /* la réponse santé n’est pas gardée */
    p.lvTest = { d: todayISO(), lv: r.lv, raw: r.raw || r.lv, mean: Math.round(r.mean * 100) / 100, act: r.act }; UI.nv = null; UI.wiz = null; save(); closeModal(); if (!p.program) UI.tab = 'prog'; render(); scrollTo(0, 0); toast(p.program ? 'Niveau enregistré. Il servira au prochain programme.' : 'Niveau enregistré : choisis ton objectif');
  },
});
/* ---------- Où ça apparaît ---------- */
render = (base => function () {
  base(); const w = $('#view .wrap'), p = P(); if (!w || !p) return;
  if (UI.tab === 'home' && !p.program && !p.lvTest) { const l = [...w.querySelectorAll('.card.hl .list')].find(x => /Vérifie ton profil/.test(x.textContent)); if (l) l.insertAdjacentHTML('afterbegin', '<div class="it"><span><b>Nouveau ici ? Trouve ton niveau</b><span class="tiny dim" style="display:block">environ 2 minutes</span></span><button class="btn sm primary" data-a="nvGo">Test</button></div>'); }
  if (UI.tab === 'prog' && (UI.wiz || !p.program)) { const c = [...w.querySelectorAll('.card')].find(x => /^2\. Niveau/.test(titleOf(x))); if (c && !c.querySelector('[data-a=nvGo]')) c.querySelector('.opts').insertAdjacentHTML('beforebegin', `<button class="btn block" style="margin-bottom:10px" data-a="nvGo">${p.lvTest ? 'Refaire le test de niveau' : 'Je ne sais pas : faire le test'}</button>`); }
})(render);
tidyProf = (base => function (w) { const c = [...w.children].find(x => x.classList.contains('card') && /^Fiche de/.test(titleOf(x))); if (c) c.insertAdjacentHTML('beforebegin', nvCard(P())); base(w); })(tidyProf);
PROF_G[0][3] = /^Mon niveau|^Fiche de/; PROF_G[0][2] = 'Niveau, âge, poids, notes';
/* le coach voit le résultat (sans la question santé) */
syncPayload = (base => function (p, o) { const d = base(p, o); if (p.lvTest) d.lvTest = p.lvTest; return d; })(syncPayload);
syncMerge = (base => function (p, d) { const t = d.lvTest; if (t && isDay(t.d) && NV_L[t.lv] && NV_L[t.raw] && NV_ACT[t.act]) p.lvTest = { d: t.d, lv: +t.lv, raw: +t.raw, mean: num(t.mean) || null, act: +t.act }; return base(p, d); })(syncMerge);
FIND.push({ i: '🎚️', t: 'Trouver mon niveau', s: 'Débutant, intermédiaire, avancé…', go: ['nvGo', {}], w: 'test sportif debutant questionnaire evaluation nouveau' });
