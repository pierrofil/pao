/* PAO v1.2 — chronos WOD, superséries, tests santé, exercices et séances perso, QR, bilan, CSV, agenda */
'use strict';

/* ================= Exercices personnalisés ================= */
function registerCustomEx() {
  Object.values(DB.customEx || {}).forEach(c => {
    EX[c.id] = {
      id: c.id, n: c.n, p: c.p, t: c.t, load: c.load, m: c.m || [], s: c.s || [],
      eq: (c.eq || []).map(k => [k]), lvl: 1, uni: !!c.uni, senior: !!c.senior, timed: !!c.timed, contacts: c.t === 'plyo',
      cues: c.cues && c.cues.length ? c.cues : ['Exercice personnalisé'], alt: [], custom: true, hidden: !!c.hidden, impl: +c.impl || 2,
    };
  });
}
function usedEx(id) {
  const inProg = Object.values(DB.profiles).some(p => p.program && p.program.templates.some(t => t.slots.some(s => s.ex === id)));
  const inCs = (DB.customSessions || []).some(c => c.items.some(i => i.ex === id));
  return inProg || inCs;
}
const TYPE_L = { comp: 'Polyarticulaire', iso: 'Isolation', core: 'Gainage / porté', plyo: 'Pliométrie', power: 'Puissance', bal: 'Équilibre', cond: 'Traîneau, ergomètre, cordes' };
const LOAD_L = { barre: 'Barre', halteres: 'Haltères', kb: 'Kettlebell', machine: 'Machine / poulie', poids: 'Poids du corps', elastique: 'Élastique', medball: 'Médecine-ball', sled: 'Traîneau', disque: 'Disque sur le dos', sac: 'Sandbag' };

function toolExos() {
  const list = Object.values(DB.customEx || {}).filter(c => !c.hidden);
  const f = UI.cx;
  if (f) {
    const chk = (field, k, l) => `<label class="chip" style="cursor:pointer"><input type="checkbox" data-cx="${field}" data-k="${k}" ${(f[field] || []).includes(k) ? 'checked' : ''} style="accent-color:var(--acc)"> ${l}</label>`;
    return `<div class="card"><h2>${f.id ? 'Modifier' : 'Nouvel'} exercice</h2>
      <label class="field"><span>Nom</span><input data-cx="n" value="${esc(f.n || '')}" placeholder="Ex. Aqua-jogging, Battle rope…"></label>
      <div class="grid2"><label class="field"><span>Famille de mouvement</span><select data-cx="p">${Object.entries(PATTERN_LABEL).map(([k, l]) => `<option value="${k}" ${f.p === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field"><span>Type</span><select data-cx="t">${Object.entries(TYPE_L).map(([k, l]) => `<option value="${k}" ${f.t === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <label class="field"><span>Charge</span><select data-cx="load">${Object.entries(LOAD_L).map(([k, l]) => `<option value="${k}" ${f.load === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="field"><span>Muscles principaux</span><div class="row">${Object.entries(MUSCLES).map(([k, l]) => chk('m', k, l)).join('')}</div></div>
      <div class="field"><span>Muscles secondaires</span><div class="row">${Object.entries(MUSCLES).map(([k, l]) => chk('s', k, l)).join('')}</div></div>
      <div class="field"><span>Matériel nécessaire (un seul suffit ; rien = sans matériel)</span><div class="row">${EQUIP.map(([k, l]) => chk('eq', k, l.split(' (')[0])).join('')}</div></div>
      ${f.load === 'halteres' || f.load === 'kb' ? `<label class="field"><span>Nombre d’haltères / kettlebells tenus</span><select data-cx="impl"><option value="2" ${(f.impl || 2) == 2 ? 'selected' : ''}>2 (la charge saisie = poids d’un haltère)</option><option value="1" ${f.impl == 1 ? 'selected' : ''}>1</option></select></label>` : ''}
      <label class="chk"><input type="checkbox" data-cx="uni" ${f.uni ? 'checked' : ''}> Unilatéral (séries par côté)</label>
      <label class="chk"><input type="checkbox" data-cx="timed" ${f.timed ? 'checked' : ''}> En secondes (chrono ▶ pendant la séance)</label>
      <label class="chk"><input type="checkbox" data-cx="senior" ${f.senior ? 'checked' : ''}> Adapté sport santé / seniors</label>
      <label class="field"><span>Consignes (une par ligne)</span><textarea data-cx="cues">${esc((f.cues || []).join('\n'))}</textarea></label>
      <div class="row"><button class="btn ghost" data-a="cxCancel">Annuler</button><button class="btn primary" style="flex:1" data-a="cxSave">Enregistrer</button></div>
      ${f.id ? `<button class="btn danger block" style="margin-top:8px" data-a="cxDel" data-v="${f.id}">Supprimer</button>` : ''}</div>`;
  }
  return `<div class="card"><div class="row between"><h2>Mes exercices</h2><button class="btn sm primary" data-a="cxNew">+ Créer</button></div>
    <p class="small muted">Tes exercices s’ajoutent à la bibliothèque : tu peux les mettre dans tes séances perso, les ajouter pendant une séance ou t’en servir pour remplacer un exercice du programme.</p>
    <div class="list">${list.map(c => `<div class="it"><div><b>${esc(c.n)}</b><div class="tiny dim">${PATTERN_LABEL[c.p] || ''} · ${LOAD_L[c.load] || ''}${c.timed ? ' · en secondes' : ''}</div></div><button class="btn sm" data-a="cxEdit" data-v="${c.id}">Modifier</button></div>`).join('') || '<div class="empty">Aucun exercice perso pour l’instant</div>'}</div></div>`;
}

/* ================= Séances personnalisées ================= */
function toolSeances() {
  const cs = DB.customSessions || [];
  const e = UI.cs;
  if (e) {
    const rows = e.items.map((it, i) => {
      const ex = EX[it.ex] || { n: it.ex };
      const ssMark = it.ss ? '<span class="chip acc">↧ enchaîné avec le suivant</span>' : '';
      return `<div class="card" style="margin:8px 0;padding:10px"><div class="row between"><b>${i + 1}. ${esc(ex.n)}</b><div class="row"><button class="btn sm ghost" data-a="csMove" data-v="${i}" data-d="-1" aria-label="Monter">↑</button><button class="btn sm ghost" data-a="csMove" data-v="${i}" data-d="1" aria-label="Descendre">↓</button><button class="btn sm ghost" data-a="csDelItem" data-v="${i}" aria-label="Retirer">✕</button></div></div>
        <div class="grid3"><label class="field"><span>Séries</span><input inputmode="numeric" data-csi="${i}" data-k="sets" value="${it.sets}"></label><label class="field"><span>${condM(it.ex, it.role) ? 'Mètres min' : ex.timed ? 'Sec. min' : 'Reps min'}</span><input inputmode="numeric" data-csi="${i}" data-k="rMin" value="${it.rMin}"></label><label class="field"><span>${condM(it.ex, it.role) ? 'Mètres max' : ex.timed ? 'Sec. max' : 'Reps max'}</span><input inputmode="numeric" data-csi="${i}" data-k="rMax" value="${it.rMax}"></label>
        <label class="field"><span>RPE</span><input inputmode="decimal" data-csi="${i}" data-k="rpe" value="${it.rpe ?? ''}" placeholder="—"></label><label class="field"><span>Repos (s)</span><input inputmode="numeric" data-csi="${i}" data-k="rest" value="${it.rest}"></label>
        <label class="field"><span>Rôle</span><select data-csi="${i}" data-k="role">${Object.entries(ROLE_L).map(([k, l]) => `<option value="${k}" ${it.role === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
        ${i < e.items.length - 1 ? `<label class="chk" style="margin:4px 0 0"><input type="checkbox" data-csi="${i}" data-k="ss" ${it.ss ? 'checked' : ''}> Supersérie avec l’exercice suivant</label>` : ''}${ssMark ? '' : ''}</div>`;
    }).join('');
    return `<div class="card"><h2>${e.id ? 'Modifier la séance' : 'Nouvelle séance'}</h2>
      <label class="field"><span>Nom</span><input data-csf="name" value="${esc(e.name)}" placeholder="Ex. Renfo triathlètes, Aquagym seniors…"></label>
      <label class="field"><span>Notes / consignes de la séance</span><textarea data-csf="notes">${esc(e.notes || '')}</textarea></label></div>
      ${rows || '<div class="card empty">Ajoute un premier exercice</div>'}
      <button class="btn block" data-a="csPick">+ Ajouter un exercice</button>
      <div class="row" style="margin-top:10px"><button class="btn ghost" data-a="csCancel">Annuler</button><button class="btn primary" style="flex:1" data-a="csSave" ${e.items.length ? '' : 'disabled'}>Enregistrer</button></div>
      <p class="tiny dim">RPE vide = pas de charge calculée. Avec un RPE et un 1RM connu, PAO calcule la charge comme dans le programme.</p>`;
  }
  return `<div class="card"><div class="row between"><h2>Mes séances</h2><button class="btn sm primary" data-a="csNew">+ Créer</button></div>
    <p class="small muted">Séances types réutilisables (cours collectif, renfo du vendredi, circuit…). Partagées entre tous tes profils.</p></div>
    ${cs.map(c => `<div class="card"><div class="row between"><b>${esc(c.name)}</b><span class="tiny dim">${c.items.length} exercices</span></div>
      <div class="tiny muted" style="margin:4px 0 8px">${c.items.map(i => esc(EX[i.ex] ? EX[i.ex].n : i.ex)).join(' · ')}</div>
      <div class="row"><button class="btn sm primary" data-a="csStart" data-v="${c.id}">Démarrer</button><button class="btn sm" data-a="csToProg" data-v="${c.id}" ${P().program ? '' : 'disabled'}>Ajouter au programme</button><button class="btn sm" data-a="csEdit" data-v="${c.id}">Modifier</button><button class="btn sm" data-a="seaSend" data-v="c|${c.id}">📲 Envoyer</button><button class="btn sm ghost" data-a="csDel" data-v="${c.id}">Supprimer</button></div></div>`).join('') || '<div class="card empty">Aucune séance perso pour l’instant</div>'}`;
}
function csFixed(it) { return { sets: +it.sets || 3, rMin: +it.rMin || 8, rMax: +it.rMax || +it.rMin || 8, rpe: num(it.rpe), rest: +it.rest || 90 }; }
function sessCtx() {
  const s = DB.draft, p = P();
  if (s && s.custom) {
    const pr = { goal: 'hypertrophie', level: +p.info.level || 2, public: p.info.public || 'standard', templates: [], plan: [{ w: 0, deload: false, t: 0, label: 'Libre' }] };
    return { pr, wk: pr.plan[0] };
  }
  const pr = p.program;
  return { pr, wk: pr.plan[Math.min(pr.progress.week, pr.weeks) - 1] };
}

/* ================= Superséries en séance ================= */
function groupOf(exs, ei) {
  let a = ei, b = ei;
  while (a > 0 && exs[a - 1].ss) a--;
  while (b < exs.length - 1 && exs[b].ss) b++;
  return [a, b];
}
/* Numérotation des blocs : 1, 2A/2B (supersérie), 3A/3B/3C (tri-série)… */
function blockLabels(list) {
  const out = []; let n = 0, i = 0;
  while (i < list.length) {
    let j = i; while (j < list.length - 1 && list[j].ss) j++;
    n++; const size = j - i + 1;
    for (let k = i; k <= j; k++) out[k] = { n, size, a: i, b: j, lab: size > 1 ? n + String.fromCharCode(65 + k - i) : String(n) };
    i = j + 1;
  }
  return out;
}
function ssLabel(exs, ei) { const b = blockLabels(exs)[ei]; return b && b.size > 1 ? b.lab : ''; }
const SS_NAME = n => n === 2 ? 'Supersérie' : n === 3 ? 'Tri-série' : 'Circuit';
function blockBadge(b) { return `<span class="blk ${b.size > 1 ? 'ss' : ''}">${b.lab}</span>`; }
function ssHead(list, b, restOf) {
  const labs = list.slice(b.a, b.b + 1).map((x, k) => b.n + String.fromCharCode(65 + k));
  const rest = restOf ? Math.max(...list.slice(b.a, b.b + 1).map(restOf)) : 0;
  return `<div class="sshead"><b>${SS_NAME(b.size)} ${b.n}</b> : ${labs.join(' → ')} sans repos${rest ? `, puis ${rest >= 60 ? fmt(Math.round(rest / 6) / 10) + ' min' : rest + ' s'} de récup` : ', puis récupère'}. Répète pour chaque série.</div>`;
}
/* Dernière performance sur un exercice */
function lastPerf(exId, excludeId) {
  const ss = (P().sessions || []);
  for (let i = ss.length - 1; i >= 0; i--) {
    const s = ss[i]; if (s.id === excludeId) continue;
    const e = s.exercises.find(x => x.ex === exId);
    if (e) { const sets = e.sets.filter(x => x.type === 'work' && x.done); if (sets.length) return { d: s.d, sets, tempo: setTempo(e, sets[0]) }; }
  }
  return null;
}

/* ================= Écran toujours allumé ================= */
let WAKE = null;
async function wakeOn() {
  if (!DB.settings.wake || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  try { if (!WAKE) { WAKE = await navigator.wakeLock.request('screen'); WAKE.addEventListener('release', () => { WAKE = null; }); } } catch (e) { WAKE = null; }
}
function wakeOff() { try { if (WAKE) WAKE.release(); } catch (e) { } WAKE = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && DB && (DB.draft || (WOD && WOD.run))) wakeOn(); });

/* ================= Chronos WOD ================= */
let WOD = null;
const WOD_MODES = {
  emom: { l: 'EMOM', d: 'Une série au début de chaque minute (ou intervalle)' },
  amrap: { l: 'AMRAP', d: 'Le plus de tours possible dans le temps donné' },
  tabata: { l: 'Tabata / intervalles', d: 'Effort / récup en boucle (Tabata : 20 s / 10 s × 8)' },
  fortime: { l: 'For Time', d: 'Chrono qui monte, avec limite de temps et tours' },
};
function toolWod() {
  const c = UI.wodCfg || (UI.wodCfg = { mode: 'emom', interval: 60, rounds: 10, minutes: 12, work: 20, rest: 10, trounds: 8, cap: 20 });
  const n = (k, l, unit) => `<label class="field"><span>${l}</span><input inputmode="numeric" data-wod="${k}" value="${c[k]}"><span class="tiny dim">${unit || ''}</span></label>`;
  const params = { emom: n('interval', 'Intervalle', 'secondes') + n('rounds', 'Nombre de tours'), amrap: n('minutes', 'Durée', 'minutes'), tabata: n('work', 'Effort', 'secondes') + n('rest', 'Récup', 'secondes') + n('trounds', 'Tours'), fortime: n('cap', 'Temps limite', 'minutes (0 = aucun)') }[c.mode];
  return `<div class="card"><h2>Chronos WOD</h2><div class="opts">${Object.entries(WOD_MODES).map(([k, m]) => `<button class="opt ${c.mode === k ? 'on' : ''}" data-a="wodMode" data-v="${k}"><b>${m.l}</b><small>${m.d}</small></button>`).join('')}</div>
    <div class="grid3" style="margin-top:6px">${params}</div>
    <button class="btn primary block" data-a="wodStart">Lancer (décompte 10 s)</button>
    <p class="tiny dim">Bips aux 3 dernières secondes et à chaque changement. L’écran reste allumé pendant le chrono si ton téléphone le permet.</p>
    ${c.mode === 'tabata' ? `<div class="src">${esc(SOURCES.tabata1996)}</div>` : ''}</div>`;
}
function wodTotal(c) {
  if (c.mode === 'emom') return c.interval * c.rounds;
  if (c.mode === 'amrap') return c.minutes * 60;
  if (c.mode === 'tabata') return (c.work + c.rest) * c.trounds - c.rest;
  return c.cap ? c.cap * 60 : 0;
}
function wodState(now) {
  const w = WOD, c = w.cfg;
  const el = (now - w.t0 - w.paused) / 1000;
  if (el < 0) return { phase: 'Prêt', left: Math.ceil(-el), pre: true };
  const tot = wodTotal(c);
  if (tot && el >= tot) return { done: true, el: tot };
  if (c.mode === 'emom') { const r = Math.floor(el / c.interval); return { phase: 'Tour ' + (r + 1) + '/' + c.rounds, left: Math.ceil(c.interval - (el - r * c.interval)), round: r, el }; }
  if (c.mode === 'amrap') return { phase: 'AMRAP', left: Math.ceil(tot - el), el };
  if (c.mode === 'tabata') { const cyc = c.work + c.rest, r = Math.floor(el / cyc), x = el - r * cyc; return x < c.work ? { phase: 'Effort ' + (r + 1) + '/' + c.trounds, left: Math.ceil(c.work - x), work: true, round: r, el } : { phase: 'Récup', left: Math.ceil(cyc - x), round: r, el, rest: true }; }
  return { phase: 'For Time', up: true, el, left: tot ? Math.ceil(tot - el) : null };
}
function wodOpen(express) {
  const c = express ? express.cfg : UI.wodCfg;
  ['interval', 'rounds', 'minutes', 'work', 'rest', 'trounds', 'cap'].forEach(k => c[k] = Math.max(k === 'cap' ? 0 : 1, parseInt(c[k], 10) || 0));
  WOD = { cfg: { ...c }, t0: Date.now() + 10000, paused: 0, pausedAt: null, run: true, laps: [], lastBeep: null, express: express || null };
  $('#wod').classList.add('open'); wakeOn();
  try { AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)(); if (AUDIO.state === 'suspended') AUDIO.resume(); } catch (e) { }
  clearInterval(WOD.iv); WOD.iv = setInterval(wodTick, 200); wodTick();
}
function tone(freq, dur) {
  if (!DB.settings.sound) return;
  try { AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)(); const o = AUDIO.createOscillator(), g = AUDIO.createGain(); o.frequency.value = freq; o.connect(g); g.connect(AUDIO.destination); g.gain.setValueAtTime(0.3, AUDIO.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AUDIO.currentTime + dur); o.start(); o.stop(AUDIO.currentTime + dur + 0.02); } catch (e) { }
}
function wodTick() {
  if (!WOD) return;
  const now = WOD.pausedAt || Date.now();
  const st = wodState(now);
  const key = st.phase + '|' + st.left;
  if (!WOD.pausedAt && key !== WOD.lastBeep) {
    if (st.left != null && st.left <= 3 && st.left > 0 && !st.up) tone(660, 0.12);
    if (WOD.prevPhase && WOD.prevPhase !== st.phase) { tone(990, 0.45); if (DB.settings.vibrate && navigator.vibrate) navigator.vibrate(250); }
    WOD.lastBeep = key; WOD.prevPhase = st.phase;
  }
  if (st.done && WOD.run) { WOD.run = false; WOD.endEl = st.el; tone(990, 0.9); clearInterval(WOD.iv); if (DB.settings.vibrate && navigator.vibrate) navigator.vibrate([400, 200, 400]); }
  const big = st.done ? hms(WOD.endEl * 1000) : st.up ? hms(st.el * 1000) : (st.left >= 60 ? hms(st.left * 1000) : String(st.left));
  const cls = st.pre ? 'pre' : st.work ? 'work' : st.rest ? 'rest' : '';
  const c = WOD.cfg;
  $('#wod').innerHTML = `<div class="wodin ${cls}">
    <div class="row between"><b>${WOD_MODES[c.mode].l}</b><button class="btn sm ghost" data-a="wodClose">✕</button></div>
    <div class="wphase">${st.done ? 'Terminé' : esc(st.phase)}${WOD.pausedAt ? ' · pause' : ''}</div>
    <div class="wbig">${big}</div>
    ${st.up && st.left != null && !st.done ? `<div class="muted">Limite dans ${hms(st.left * 1000)}</div>` : ''}
    ${(c.mode === 'amrap' || c.mode === 'fortime') ? `<button class="wlap" data-a="wodLap">+1 tour <b>${WOD.laps.length}</b></button>` : ''}
    <div class="row" style="justify-content:center;margin-top:16px">${st.done || !WOD.run ? `<button class="btn primary" data-a="wodSave">Enregistrer le WOD</button>` : `<button class="btn" data-a="wodPause">${WOD.pausedAt ? '▶ Reprendre' : '⏸ Pause'}</button>${c.mode === 'fortime' ? '<button class="btn primary" data-a="wodFinish">Terminé !</button>' : ''}`}</div>
    ${WOD.laps.length ? `<div class="tiny muted" style="margin-top:10px">Tours : ${WOD.laps.map((t, i) => `${i + 1}) ${hms(t * 1000)}`).join(' · ')}</div>` : ''}
    ${WOD.express ? expressPanel(st) : ''}</div>`;
}

/* ================= Tests sport santé ================= */
const HEALTH_TESTS = {
  chair: { l: 'Assis-debout 30 s', u: 'levers', d: 'Chaise de 43 cm sans accoudoirs contre un mur, bras croisés sur la poitrine. Compter les levers complets en 30 s (un lever à plus de mi-hauteur à la fin compte). Si les bras sont nécessaires : noter 0.', src: 'rikli1999' },
  tug: { l: 'Timed Up and Go (TUG)', u: 's', d: 'Assis dans un fauteuil, se lever au « Partez », marcher 3 m à allure normale, faire demi-tour, revenir s’asseoir. Rester à côté de la personne.', src: 'tug' },
  walk6: { l: 'Marche de 6 minutes', u: 'm', d: 'Parcours plat de 20-30 m balisé. Marcher le plus de distance possible en 6 min, pauses autorisées. Arrêter en cas de douleur thoracique, malaise, essoufflement anormal.', src: 'enright1998' },
};
function ageOf(p) { const b = parseInt(p.info.birth, 10); return b > 1900 ? new Date().getFullYear() - b : null; }
function ageBand(a) { if (a < 60) return null; return String(Math.min(90, Math.floor(a / 5) * 5)); }
function interpretTest(type, v, p) {
  const age = ageOf(p), sex = p.info.sex;
  if (type === 'chair') {
    if (!age || age < 60 || !sex) return { txt: 'Normes disponibles de 60 à 94 ans : renseigne l’année de naissance et le sexe dans le profil.', lvl: '' };
    const [lo, hi] = CHAIR_NORMS[sex][ageBand(age)], crit = CHAIR_CRIT[sex][ageBand(age)];
    const zone = v < lo ? 'sous la norme (risque de chute plus élevé)' : v > hi ? 'au-dessus de la norme' : 'dans la norme';
    return { txt: `Norme ${age} ans : ${lo}-${hi} → ${zone}. Seuil d’autonomie fonctionnelle : ${crit}.`, lvl: v < lo ? 'bad' : v >= crit ? 'ok' : 'warn' };
  }
  if (type === 'tug') {
    if (v >= 13.5) return { txt: '≥ 13,5 s : risque de chute élevé (Shumway-Cook 2000).', lvl: 'bad' };
    if (v >= 12) return { txt: '≥ 12 s : risque de chute accru selon le dépistage STEADI.', lvl: 'warn' };
    return { txt: '< 12 s : pas de signal de risque de chute sur ce test.', lvl: 'ok' };
  }
  if (type === 'walk6') {
    const h = num(p.info.height), w = num(p.info.bw);
    if (!age || !h || !w || !sex) return { txt: 'Renseigne âge, sexe, taille et poids pour comparer à la valeur prédite.', lvl: '' };
    const pred = sex === 'M' ? 7.57 * h - 5.02 * age - 1.76 * w - 309 : 2.11 * h - 2.29 * w - 5.78 * age + 667;
    const pct = Math.round(v / pred * 100);
    return { txt: `Prédit (Enright 1998${age < 40 || age > 80 ? ', équation établie pour 40-80 ans' : ''}) : ${Math.round(pred)} m → ${pct} % de la valeur prédite.`, lvl: pct >= 80 ? 'ok' : 'warn' };
  }
  return { txt: '', lvl: '' };
}
function toolSante() {
  const p = P(); p.tests = p.tests || [];
  const T = UI.ht;
  if (T) return healthRunner(T);
  const missing = !p.info.sex || !p.info.birth ? '<div class="alert info"><span class="ic">i</span><div>Pour comparer aux normes, renseigne le sexe, l’année de naissance, la taille et le poids dans Profil.</div></div>' : '';
  return `<div class="card"><h2>Tests sport santé</h2><p class="small muted">Tests de terrain avec chrono intégré, interprétés selon les normes publiées. Ce sont des repères de suivi, pas un diagnostic.</p></div>${missing}
    ${Object.entries(HEALTH_TESTS).map(([k, t]) => { const h = p.tests.filter(x => x.type === k); const last = h[h.length - 1]; const it = last ? interpretTest(k, last.v, p) : null;
      return `<div class="card"><div class="row between"><h3>${t.l}</h3><button class="btn sm primary" data-a="htStart" data-v="${k}">Faire le test</button></div>
        ${last ? `<p style="margin:4px 0"><b>${fmt(last.v)} ${t.u}</b> <span class="tiny dim">le ${fdate(last.d)}</span></p><p class="small" style="color:var(--${it.lvl === 'bad' ? 'bad' : it.lvl === 'warn' ? 'warn' : 'tx2'})">${esc(it.txt)}</p>` : '<p class="tiny dim">Pas encore de résultat</p>'}
        ${h.length > 1 ? lineChart(h.map(x => ({ x: x.d, y: x.v })), { color: 'var(--c3)', unit: t.u, id: 'ht' + k }) : ''}
        ${h.length ? `<details class="data"><summary>Historique</summary><table class="t">${h.slice().reverse().map(x => `<tr><td>${fdate(x.d)}</td><td>${fmt(x.v)} ${t.u}</td><td><button class="btn sm ghost" data-a="htDel" data-v="${x.id}">✕</button></td></tr>`).join('')}</table></details>` : ''}
        <div class="src">${esc(SOURCES[t.src])}</div></div>`; }).join('')}`;
}
function healthRunner(T) {
  const t = HEALTH_TESTS[T.type];
  const run = T.t0 && !T.end;
  const el = T.t0 ? ((T.end || Date.now()) - T.t0) / 1000 : 0;
  let main = '';
  if (T.type === 'chair') {
    const left = Math.max(0, 30 - el);
    main = `<div class="wbig" data-ht="clock">${T.t0 ? Math.ceil(left) : 30}</div><button class="wlap" data-a="htCount" ${run ? '' : 'disabled'}>Lever <b data-ht="count">${T.count}</b></button>`;
  } else if (T.type === 'tug') {
    main = `<div class="wbig" data-ht="clock">${el.toFixed(1).replace('.', ',')}</div>`;
  } else {
    const left = Math.max(0, 360 - el);
    main = `<div class="wbig" data-ht="clock">${hms(left * 1000)}</div><label class="field"><span>Longueur d’un aller (m)</span><input inputmode="decimal" data-htf="lap" value="${T.lap}"></label><button class="wlap" data-a="htCount" ${run ? '' : 'disabled'}>+1 aller <b data-ht="count">${T.count}</b></button>`;
  }
  const btn = !T.t0 ? `<button class="btn primary block" data-a="htGo">Partez !</button>` : run ? (T.type === 'tug' ? `<button class="btn primary block" data-a="htStop">Stop (assis)</button>` : `<button class="btn block" data-a="htStop">Arrêter</button>`) : '';
  const result = T.end ? `<label class="field"><span>Résultat (${t.u})</span><input inputmode="decimal" data-htf="val" value="${T.val ?? ''}"></label><button class="btn primary block" data-a="htSave">Enregistrer</button>` : '';
  return `<div class="card" style="text-align:center"><div class="row between"><button class="btn sm ghost" data-a="htCancel">← Tests</button><b>${t.l}</b><span></span></div>
    <p class="small muted" style="text-align:left">${esc(t.d)}</p>${main}${btn}${result}</div>`;
}
function htTick() {
  const T = UI.ht; if (!T || !T.t0 || T.end) return;
  const el = (Date.now() - T.t0) / 1000;
  const c = document.querySelector('[data-ht="clock"]');
  if (T.type === 'chair') { const left = 30 - el; if (c) c.textContent = Math.max(0, Math.ceil(left)); if (left <= 0) { tone(990, 0.8); htEnd(); } }
  else if (T.type === 'tug') { if (c) c.textContent = el.toFixed(1).replace('.', ','); }
  else { const left = 360 - el; if (c) c.textContent = hms(Math.max(0, left) * 1000); if (Math.floor(left) % 60 === 0 && Math.floor(left) !== T.lastMin && left > 1) { T.lastMin = Math.floor(left); tone(660, 0.3); } if (left <= 0) { tone(990, 0.8); htEnd(); } }
}
function htEnd() {
  const T = UI.ht; T.end = Date.now(); clearInterval(T.iv); wakeOff();
  const el = (T.end - T.t0) / 1000;
  T.val = T.type === 'chair' ? T.count : T.type === 'tug' ? Math.round(el * 10) / 10 : Math.round(T.count * (num(T.lap) || 0));
  render();
}

/* ================= Partage par QR code / lien ================= */
const APP_URL_DEFAULT = 'https://pierrofil.github.io/pao/';
const b64u = bytes => { let s = ''; bytes.forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = str => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };
async function packCode(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream !== 'undefined') {
    try { const buf = await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer(); return 'P1' + b64u(new Uint8Array(buf)); } catch (e) { }
  }
  return 'P0' + b64u(raw);
}
async function unpackCode(code) {
  code = String(code).trim();
  const m = code.match(/#r=([A-Za-z0-9_-]+)/); if (m) code = m[1];
  const kind = code.slice(0, 2), bytes = unb64u(code.slice(2));
  let txt;
  if (kind === 'P1') txt = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  else if (kind === 'P0') txt = new TextDecoder().decode(bytes);
  else throw new Error('code');
  return JSON.parse(txt);
}
function programPayload(p) {
  const pr = p.program;
  const cx = {};
  pr.templates.forEach(t => t.slots.forEach(s => { if (DB.customEx && DB.customEx[s.ex]) cx[s.ex] = DB.customEx[s.ex]; }));
  return { v: 1, sp: pr.sports || [], hx: pr.hyx || 0, vl: { ...(pr.vlv || {}), ...(p.vlv || {}) }, sw: { ...(pr.swap || {}), ...(p.swap || {}) }, n: p.name, g: pr.goal, l: pr.level, pu: pr.public, pe: pr.periodization, w: pr.weeks, de: pr.deloadEvery, du: pr.duration, wd: pr.weekdays, c: pr.cardio, m: pr.mobility, pl: pr.plyo ? 1 : 0, rt: rtShare(pr, p),
    t: pr.templates.map(t => [t.name, t.slots.map(s => [s.ex, s.role, s.ss ? 1 : 0, s.fixed ? [s.fixed.sets, s.fixed.rMin, s.fixed.rMax, s.fixed.rpe, s.fixed.rest] : 0, s.slot || 0, s.locked ? 1 : 0])]), cx };
}
function programFromPayload(d, profile) {
  Object.entries(d.cx || {}).forEach(([id, c]) => { DB.customEx[id] = c; }); registerCustomEx();
  const prog = { id: uid(), createdAt: todayISO(), goal: d.g, level: d.l, public: d.pu, days: d.t.length, weekdays: d.wd || [], duration: d.du || 60, periodization: d.pe, weeks: d.w, deloadEvery: d.de, plyo: !!d.pl, cardio: d.c || {}, mobility: d.m || [], progress: { week: 1, idx: 0 }, engine: 2, sports: d.sp || [], hyx: d.hx || undefined, vlv: d.vl || undefined, swap: d.sw || undefined,
    templates: d.t.map(([name, slots]) => ({ name, slots: slots.filter(s => EX[s[0]]).map(([ex, role, ss, f, slot, locked]) => { const o = { ex, role }; if (slot) o.slot = slot; if (locked) o.locked = true; if (ss) o.ss = true; if (f) o.fixed = { sets: f[0], rMin: f[1], rMax: f[2], rpe: f[3], rest: f[4] }; return o; }) })) };
  prog.plan = buildPlan(prog);
  prog.templates.forEach((t, ti) => t.estMin = Math.round(templateMinutes(prog, ti, profile)));
  return prog;
}
async function showShare() {
  const p = P();
  if (!p.program) { toast('Crée d’abord un programme'); return; }
  const code = await packCode(programPayload(p));
  const base = (/^https?:/.test(location.protocol) && !FRAMED) ? location.origin + location.pathname : (DB.settings.appUrl || APP_URL_DEFAULT);
  const url = base + '#r=' + code;
  UI.shareUrl = url; UI.shareCode = code;
  let svg = '';
  try { const q = qrcode(0, 'L'); q.addData(url); q.make(); svg = q.createSvgTag({ cellSize: 4, margin: 3, scalable: true }); }
  catch (e) { svg = '<p class="small" style="color:var(--warn)">Programme trop long pour un QR code : utilise le lien ou le code.</p>'; }
  openModal(`<h2>Partager le programme de ${esc(p.name)}</h2><p class="small muted">Ton coaché scanne ce QR code avec l’appareil photo : PAO s’ouvre et lui propose d’importer le programme (sans ton historique ni tes charges).</p>
    <div class="qrbox">${svg}</div>
    <div class="grid2"><button class="btn" data-a="shareCopy" data-v="url">Copier le lien</button><button class="btn" data-a="shareCopy" data-v="code">Copier le code</button></div>
    <p class="tiny dim">Sur iPhone, l’appli installée sur l’écran d’accueil a sa propre mémoire : si le lien s’ouvre dans Safari, ton coaché colle le code dans PAO → Profil → « Recevoir un code ».</p>
    <button class="btn block" data-a="closeModal">Fermer</button>`);
}
async function receiveCode(code) {
  let d;
  try { d = await unpackCode(code); } catch (e) { toast('Code illisible'); return; }
  if (!d || !d.t) { toast('Ce code ne contient pas de programme'); return; }
  UI.incoming = d;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  openModal(`<h2>Programme reçu</h2><p><b>${esc(GOALS[d.g] ? GOALS[d.g].label : d.g)}</b> · ${d.t.length} séances/sem. · ${d.w} semaines${d.n ? ` · préparé pour ${esc(d.n)}` : ''}</p>
    <div class="opts"><button class="opt" data-a="incomingGo" data-v="new"><b>Créer un nouveau profil</b><small>Recommandé pour un coaché</small></button>
    <button class="opt" data-a="incomingGo" data-v="replace"><b>Remplacer le programme de ${esc(P().name)}</b><small>L’historique et les 1RM sont conservés</small></button></div>
    ${ios && !standalone ? `<div class="alert info"><span class="ic">i</span><div>Tu utilises PAO depuis l’écran d’accueil ? Copie le code et colle-le là-bas (Profil → Recevoir un code).<br><button class="btn sm" style="margin-top:6px" data-a="incomingCopy">Copier le code</button></div></div>` : ''}
    <button class="btn ghost block" data-a="closeModal">Annuler</button>`);
  UI.incomingCode = code;
}

/* ================= Bilan PDF ================= */
function printReport(opts) {
  const p = P(), i = p.info, from = opts.weeks ? addDaysISO(todayISO(), -7 * opts.weeks) : '0000';
  const sess = (p.sessions || []).filter(s => s.d >= from);
  const card = (p.cardio || []).filter(c => c.d >= from);
  const age = ageOf(p);
  const row = (a, b) => `<tr><th style="width:38%">${a}</th><td>${b}</td></tr>`;
  let h = `<h1>Bilan de suivi — ${esc(p.name)}</h1><p>Période : ${opts.weeks ? `${opts.weeks} dernières semaines` : 'depuis le début'} · édité le ${fdateL(todayISO())}${DB.settings.coach ? ` · coach : ${esc(DB.settings.coach)}` : ''}</p>`;
  h += `<h2>Profil</h2><table>${row('Âge', age ? age + ' ans' : '—')}${row('Sexe', i.sex === 'F' ? 'Femme' : i.sex === 'M' ? 'Homme' : '—')}${row('Taille / poids', `${i.height ? fmt(i.height) + ' cm' : '—'} / ${i.bw ? fmt(i.bw) + ' kg' : '—'}`)}${row('Public', PUBLICS[i.public] || '—')}${opts.notes && i.notes ? row('Notes', esc(i.notes)) : ''}</table>`;
  if (p.program) {
    const pr = p.program;
    const planned = (pr.weekdays || []).length * (opts.weeks || Math.max(1, Math.ceil((Date.now() - new Date(pr.createdAt + 'T12:00')) / 6048e5)));
    h += `<h2>Programme</h2><table>${row('Objectif', GOALS[pr.goal].label)}${row('Organisation', `${PERIODS[pr.periodization].label}, ${pr.days} séances/semaine, ${pr.weeks} semaines`)}${row('Avancement', `semaine ${Math.min(pr.progress.week, pr.weeks)} / ${pr.weeks}`)}${row('Assiduité', `${sess.length} séances réalisées${planned ? ` sur ≈ ${planned} prévues (${Math.round(sess.length / planned * 100)} %)` : ''}`)}</table>`;
  }
  const ids = Object.keys(p.e1rm || {}).filter(id => EX[id]);
  const prog = ids.map(id => { const hh = p.e1rm[id].filter(x => x.d >= from); if (hh.length < 1) return null; const a = hh[0].v, b = hh[hh.length - 1].v; return { id, a, b, pct: a ? (b - a) / a * 100 : 0 }; }).filter(Boolean);
  if (prog.length) h += `<h2>Force (1RM estimé)</h2><table><tr><th>Exercice</th><th>Début</th><th>Actuel</th><th>Évolution</th></tr>${prog.map(r => `<tr><td>${esc(EX[r.id].n)}</td><td>${fmt(r.a)} kg</td><td>${fmt(r.b)} kg</td><td>${r.pct >= 0 ? '+' : ''}${fmt(Math.round(r.pct * 10) / 10)} %</td></tr>`).join('')}</table>`;
  const tests = (p.tests || []).filter(t => t.d >= from);
  if (tests.length) h += `<h2>Tests de terrain</h2><table><tr><th>Date</th><th>Test</th><th>Résultat</th><th>Interprétation</th></tr>${tests.map(t => `<tr><td>${fdate(t.d)}</td><td>${HEALTH_TESTS[t.type].l}</td><td>${fmt(t.v)} ${HEALTH_TESTS[t.type].u}</td><td>${esc(interpretTest(t.type, t.v, p).txt)}</td></tr>`).join('')}</table>`;
  const loads = weeklyLoads(p, Math.min(12, opts.weeks || 12));
  h += `<h2>Activité hebdomadaire (charge session-RPE, UA)</h2><table><tr><th>Semaine du</th><th>Muscu</th><th>WOD</th><th>Course</th><th>Natation</th><th>Vélo</th><th>Mobilité</th></tr>${loads.map(r => `<tr><td>${fdate(r.ws)}</td><td>${Math.round(r.muscu)}</td><td>${Math.round(r.wod)}</td><td>${Math.round(r.course)}</td><td>${Math.round(r.natation)}</td><td>${Math.round(r.velo)}</td><td>${Math.round(r.mobilite)}</td></tr>`).join('')}</table>`;
  const w = (p.wellness || []).filter(x => x.d >= from);
  if (w.length) {
    const avg = w.reduce((a, x) => a + hooperSum(x), 0) / w.length;
    const pains = w.filter(x => x.pain > 0);
    h += `<h2>Bien-être et douleur</h2><table>${row('Check-ins', w.length)}${row('Indice de Hooper moyen', `${fmt(Math.round(avg * 10) / 10)} / 28 (4 = au mieux)`)}${row('Douleurs signalées', pains.length ? pains.map(x => `${fdate(x.d)} : ${x.pain}/10${x.zone ? ' (' + esc(x.zone) + ')' : ''}`).join(' ; ') : 'aucune')}</table>`;
  }
  const b = (p.body || []).filter(x => x.d >= from);
  if (b.length) { const f = b[0], l = b[b.length - 1]; h += `<h2>Mensurations</h2><table><tr><th></th><th>${fdate(f.d)}</th><th>${fdate(l.d)}</th></tr>${[['weight', 'Poids (kg)'], ['waist', 'Taille (cm)'], ['hips', 'Hanches (cm)'], ['chest', 'Poitrine (cm)'], ['arm', 'Bras (cm)'], ['thigh', 'Cuisse (cm)']].filter(([k]) => f[k] || l[k]).map(([k, lb]) => `<tr><td>${lb}</td><td>${fmt(f[k])}</td><td>${fmt(l[k])}</td></tr>`).join('')}</table>`; }
  h += `<p style="font-size:9pt;margin-top:14pt">Document généré par PAO. Les 1RM sont des estimations (formules d’Epley et de Brzycki, échelle RPE/RIR) ; les tests de terrain sont des repères à interpréter par un professionnel et ne constituent pas un diagnostic.</p>`;
  $('#print').innerHTML = h;
  try { window.print(); } catch (e) { toast('Impression indisponible ici'); }
}

/* ================= Export CSV (Excel) ================= */
function csvDownload(name, rows) {
  const q = v => { if (v == null) return ''; const s = typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const txt = '\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n');
  if (FRAMED) { UI.copyText = txt; openModal(`<h2>Export</h2><p class="small muted">Téléchargement bloqué dans l’aperçu : copie le contenu et colle-le dans Excel.</p><button class="btn primary block" data-a="copyExport">Copier</button>`); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function exportCSV(kind) {
  const p = P(), nm = p.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-');
  if (kind === 'sets') {
    const rows = [['Date', 'Séance', 'Exercice', 'Rôle', 'Type de série', 'N°', 'Charge (kg)', 'Unité de charge', 'Reps / s', 'RPE', '1RM estimé (kg)', 'Durée séance (min)', 'RPE séance', 'Tempo', 'Temps sous tension (s)']];
    (p.sessions || []).forEach(s => s.exercises.forEach(e => { let n = 0; e.sets.filter(x => x.done).forEach(x => { n++; rows.push([s.d, s.name, EX[e.ex] ? EX[e.ex].n : e.ex, ROLE_L[e.role] || '', x.type === 'warm' ? 'échauffement' : 'travail', n, x.kg || null, isBW(EX[e.ex]) ? (x.kg > 0 ? 'Lest' : x.kg < 0 ? 'Aide' : 'Poids du corps') : x.kg && EX[e.ex] ? loadInfo(EX[e.ex], p).long : '', x.reps, x.rpe || null, x.type === 'work' && EX[e.ex] && rmKg(e, x, EX[e.ex], p) > 0 && x.reps ? Math.round(e1rm(rmKg(e, x, EX[e.ex], p), x.reps, x.rpe || 10) / tempoFactor(setTempo(e, x)) * 10) / 10 : null, s.min, s.srpe, setTempo(e, x) ? tpTxt(setTempo(e, x)) : '', setTUT(e, x) || null]); }); }));
    csvDownload(`PAO-${nm}-series-${todayISO()}.csv`, rows);
  } else {
    const rows = [['Date', 'Activité', 'Durée (min)', 'Distance (km)', 'D+ (m)', 'RPE', 'Charge (UA)', 'Note']];
    (p.sessions || []).forEach(s => rows.push([s.d, 'Muscu — ' + s.name, s.min, null, s.srpe, s.srpe != null ? s.srpe * s.min : null, s.notes || '']));
    (p.cardio || []).forEach(c => rows.push([c.d, CARDIO[c.type] ? CARDIO[c.type].l : c.type, c.min, c.dist, c.dplus ?? null, c.rpe, c.rpe * c.min, c.note || '']));
    rows.splice(1, rows.length - 1, ...rows.slice(1).sort((a, b) => String(a[0]).localeCompare(String(b[0]))));
    csvDownload(`PAO-${nm}-activites-${todayISO()}.csv`, rows);
  }
}

/* ================= Rappels agenda (.ics) ================= */
function icsReminders(o) {
  const p = P(), pr = p.program; if (!pr) return;
  const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const left = Math.max(1, pr.weeks - pr.progress.week + 1);
  const [hh, mm] = (o.time || '18:00').split(':').map(Number);
  const pad = n => String(n).padStart(2, '0');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ev = [];
  const add = (dow, title, dur) => {
    const ws = weekStartISO(todayISO()); let d = addDaysISO(ws, dow); if (d < todayISO()) d = addDaysISO(d, 7);
    const start = d.replace(/-/g, '') + 'T' + pad(hh) + pad(mm) + '00';
    const endM = hh * 60 + mm + dur; const end = d.replace(/-/g, '') + 'T' + pad(Math.floor(endM / 60) % 24) + pad(endM % 60) + '00';
    ev.push(['BEGIN:VEVENT', 'UID:' + uid() + '@pao', 'DTSTAMP:' + stamp, 'DTSTART:' + start, 'DTEND:' + end, 'RRULE:FREQ=WEEKLY;BYDAY=' + BYDAY[dow] + ';COUNT=' + left, 'SUMMARY:' + title, 'DESCRIPTION:Ouvre PAO pour lancer la séance.', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + title, 'TRIGGER:-PT' + (o.before || 60) + 'M', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
  };
  const est = Math.max(...pr.templates.map(t => t.estMin || 60));
  (pr.weekdays || []).forEach(d => add(d, 'PAO — Muscu', est));
  if (o.cardio && !enOn(p)) Object.entries(pr.cardio || {}).forEach(([k, days]) => (days || []).forEach(d => add(d, 'PAO — ' + CARDIO[k].l, 60)));
  if (o.cardio) (pr.mobility || []).forEach(d => add(d, 'PAO — Mobilité', 10));
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PAO//Progress Adapt Overcome//FR', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
  if (FRAMED) { toast('Téléchargement bloqué dans l’aperçu : utilise la version installée'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `PAO-rappels-${todayISO()}.ics`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  closeModal(); toast(`${ev.length} rappels créés : ouvre le fichier pour les ajouter à ton agenda`);
}

/* ================= Actions ================= */
Object.assign(A, {
  /* exercices perso */
  cxNew: () => { UI.cx = { n: '', p: 'squat', t: 'comp', load: 'poids', m: [], s: [], eq: [], cues: [] }; render(); },
  cxEdit: el => { UI.cx = JSON.parse(JSON.stringify(DB.customEx[el.dataset.v])); render(); },
  cxCancel: () => { UI.cx = null; render(); },
  cxSave: () => {
    const f = UI.cx; if (!(f.n || '').trim()) { toast('Donne un nom à l’exercice'); return; }
    if (!f.m.length) { toast('Choisis au moins un muscle principal'); return; }
    f.id = f.id || 'cx_' + uid(); f.n = f.n.trim();
    f.cues = (typeof f.cues === 'string' ? f.cues.split('\n') : f.cues).map(x => x.trim()).filter(Boolean);
    DB.customEx[f.id] = f; registerCustomEx(); UI.cx = null; save(); render(); toast('Exercice enregistré');
  },
  cxDel: el => {
    const id = el.dataset.v;
    confirmBox('Supprimer cet exercice ? Il reste visible dans l’historique des séances déjà faites.', () => {
      if (usedEx(id)) { toast('Utilisé dans un programme ou une séance perso : retire-le d’abord'); return; }
      DB.customEx[id].hidden = true; registerCustomEx(); UI.cx = null; save(); render();
    }, 'Supprimer');
  },
  /* séances perso */
  csNew: () => { UI.cs = { name: '', notes: '', items: [] }; render(); },
  csEdit: el => { UI.cs = JSON.parse(JSON.stringify(DB.customSessions.find(c => c.id === el.dataset.v))); render(); },
  csCancel: () => { UI.cs = null; render(); },
  csPick: () => {
    const p = P();
    UI.csq = '';
    const ids = Object.values(EX).filter(e => !e.hidden).sort((a, b) => a.n.localeCompare(b.n));
    openModal(`<h2>Ajouter un exercice</h2><div class="list">${ids.map(e => `<div class="it"><span>${esc(e.n)}${e.custom ? ' <span class="chip">perso</span>' : ''}${eqOK(e, equipSet(p)) ? '' : ' <span class="chip">matériel</span>'}</span><button class="btn sm" data-a="csAdd" data-v="${e.id}">+</button></div>`).join('')}</div>`);
  },
  csAdd: el => {
    const ex = EX[el.dataset.v];
    const role = ex.t === 'plyo' ? 'plyo' : ex.t === 'power' ? 'power' : ex.t === 'core' ? 'core' : ['bal', 'cond'].includes(ex.t) ? ex.t : ex.t === 'comp' ? 'sec' : 'acc';
    const timed = ex.timed, cd = ex.t === 'cond' && COND[ex.id];
    if (cd) { const z = cd.m || cd.s || cd.r; UI.cs.items.push({ ex: ex.id, role, sets: 4, rMin: z[0], rMax: z[1], rpe: null, rest: 90, ss: false }); } else UI.cs.items.push({ ex: ex.id, role, sets: 3, rMin: timed ? 30 : ex.t === 'plyo' ? 5 : 8, rMax: timed ? 45 : ex.t === 'plyo' ? 5 : 12, rpe: ex.t === 'plyo' || timed ? null : 7.5, rest: ex.t === 'comp' ? 120 : 75, ss: false });
    closeModal(); render();
  },
  csMove: el => { const i = +el.dataset.v, d = +el.dataset.d, it = UI.cs.items; const j = i + d; if (j < 0 || j >= it.length) return; [it[i], it[j]] = [it[j], it[i]]; render(); },
  csDelItem: el => { UI.cs.items.splice(+el.dataset.v, 1); render(); },
  csSave: () => {
    const c = UI.cs; if (!c.name.trim()) { toast('Donne un nom à la séance'); return; }
    if (c.items.length) c.items[c.items.length - 1].ss = false;
    if (c.id) { const i = DB.customSessions.findIndex(x => x.id === c.id); DB.customSessions[i] = c; } else { c.id = uid(); DB.customSessions.push(c); }
    UI.cs = null; save(); render(); toast('Séance enregistrée');
  },
  csDel: el => confirmBox('Supprimer cette séance type ?', () => { DB.customSessions = DB.customSessions.filter(c => c.id !== el.dataset.v); save(); render(); }, 'Supprimer'),
  csStart: el => {
    if (DB.draft) { toast('Une séance est déjà en cours'); UI.sessionOpen = true; render(); return; }
    const c = DB.customSessions.find(x => x.id === el.dataset.v), p = P();
    DB.draft = { id: uid(), d: todayISO(), start: Date.now(), pausedTotal: 0, pausedAt: null, week: '—', ti: -1, name: c.name, custom: true, csId: c.id, light: false, fromNext: false, exercises: [], notes: c.notes || '' };
    const { pr, wk } = sessCtx();
    c.items.forEach(it => { const e = makeSessionEx(pr, wk, -1, { ex: it.ex, role: it.role, fixed: csFixed(it), ss: it.ss }, p, false); DB.draft.exercises.push(e); });
    UI.sessionOpen = true; save(); render(); wakeOn(); toast('Chrono lancé — bonne séance !');
  },
  csToProg: el => {
    const c = DB.customSessions.find(x => x.id === el.dataset.v), p = P(), pr = p.program;
    pr.templates.push({ key: 'CS', name: c.name, slots: c.items.map(it => ({ ex: it.ex, role: it.role, fixed: csFixed(it), ss: !!it.ss })) });
    const ti = pr.templates.length - 1; pr.templates[ti].estMin = Math.round(templateMinutes(pr, ti, p));
    save(); toast(`« ${c.name} » ajoutée au programme de ${p.name}`);
  },
  /* superséries */
  slotSS: el => { const pr = P().program, t = pr.templates[+el.dataset.t], si = +el.dataset.s; t.slots[si].ss = !t.slots[si].ss; t.estMin = Math.round(templateMinutes(pr, +el.dataset.t, P())); save(); closeModal(); render(); },
  exSS: el => { const e = DB.draft.exercises[+el.dataset.v]; e.ss = !e.ss; save(); closeModal(); renderSession(); },
  /* WOD */
  wodMode: el => { UI.wodCfg.mode = el.dataset.v; render(); },
  wodStart: () => wodOpen(),
  wodPause: () => { if (WOD.pausedAt) { WOD.paused += Date.now() - WOD.pausedAt; WOD.pausedAt = null; } else WOD.pausedAt = Date.now(); wodTick(); },
  wodLap: () => { const st = wodState(Date.now()); if (st.pre || st.done || WOD.pausedAt) return; WOD.laps.push(st.el); tone(880, 0.1); wodTick(); },
  wodFinish: () => { const st = wodState(Date.now()); WOD.run = false; WOD.endEl = st.el; clearInterval(WOD.iv); tone(990, 0.6); wodTick(); },
  wodClose: () => { if (WOD && WOD.run) { confirmBox('Arrêter le chrono ?', () => { clearInterval(WOD.iv); WOD = null; $('#wod').classList.remove('open'); if (!DB.draft) wakeOff(); }, 'Arrêter'); return; } if (WOD) clearInterval(WOD.iv); WOD = null; $('#wod').classList.remove('open'); if (!DB.draft) wakeOff(); },
  wodSave: () => {
    if (WOD.express) { expressFinish(); return; }
    const c = WOD.cfg, el = WOD.endEl || 0;
    const desc = c.mode === 'amrap' ? `AMRAP ${c.minutes} min — ${WOD.laps.length} tours` : c.mode === 'fortime' ? `For Time — ${hms(el * 1000)}${WOD.laps.length ? ` (${WOD.laps.length} tours)` : ''}` : c.mode === 'emom' ? `EMOM ${c.rounds} × ${c.interval} s` : `Intervalles ${c.work}/${c.rest} s × ${c.trounds}`;
    UI.cardio = { type: 'wod', d: todayISO(), min: Math.max(1, Math.round(el / 60)), dist: '', rpe: null, note: desc };
    clearInterval(WOD.iv); WOD = null; $('#wod').classList.remove('open'); if (!DB.draft) wakeOff();
    openModal(`<h2>WOD terminé</h2><p class="muted">${esc(desc)}</p><label class="field"><span>Durée (min)</span><input inputmode="numeric" data-f="cd" data-k="min" value="${UI.cardio.min}"></label>
      <div class="field"><span>RPE de la séance (0-10)</span><div class="scale s11">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<button data-a="cdRPE" data-v="${i}">${i}</button>`).join('')}</div><span class="tiny dim" id="cdRPEl"></span></div>
      <label class="field"><span>Note</span><input data-f="cd" data-k="note" value="${esc(desc)}"></label><button class="btn primary block" data-a="saveCardio">Enregistrer</button>`);
  },
  /* tests santé */
  htStart: el => { UI.ht = { type: el.dataset.v, count: 0, lap: 30, t0: null, end: null }; render(); },
  htCancel: () => { if (UI.ht) clearInterval(UI.ht.iv); UI.ht = null; wakeOff(); render(); },
  htGo: () => { const T = UI.ht; tone(990, 0.3); T.t0 = Date.now(); T.iv = setInterval(htTick, 100); wakeOn(); render(); },
  htStop: () => htEnd(),
  htCount: () => { const T = UI.ht; if (!T.t0 || T.end) return; T.count++; tone(880, 0.06); const c = document.querySelector('[data-ht="count"]'); if (c) c.textContent = T.count; },
  htSave: () => {
    const T = UI.ht, v = num(T.val); if (v == null) { toast('Entre le résultat'); return; }
    const p = P(); p.tests = p.tests || []; p.tests.push({ id: uid(), d: todayISO(), type: T.type, v });
    const it = interpretTest(T.type, v, p);
    UI.ht = null; save(); render(); toast('Résultat enregistré'); if (it.txt) setTimeout(() => toast(it.txt), 2700);
  },
  htDel: el => confirmBox('Supprimer ce résultat ?', () => { const p = P(); p.tests = p.tests.filter(t => t.id !== el.dataset.v); save(); render(); }, 'Supprimer'),
  /* partage */
  shareQR: () => { closeModal(); showShare(); },
  shareCopy: el => { const t = el.dataset.v === 'url' ? UI.shareUrl : UI.shareCode; navigator.clipboard.writeText(t).then(() => toast('Copié'), () => toast('Copie refusée par le navigateur')); },
  receiveBox: () => openModal(`<h2>Recevoir un code</h2><p class="small muted">Colle le lien ou le code envoyé par ton coach.</p><textarea id="codeBox" style="min-height:110px"></textarea><button class="btn primary block" style="margin-top:8px" data-a="receiveGo">Valider</button>`),
  receiveGo: () => { const v = $('#codeBox').value; closeModal(); receiveCode(v); },
  incomingCopy: () => navigator.clipboard.writeText(UI.incomingCode).then(() => toast('Code copié'), () => toast('Copie refusée')),
  incomingGo: el => {
    const d = UI.incoming; let p;
    if (el.dataset.v === 'new') { p = newProfile(d.n || 'Coaché'); p.equip = P().equip.slice(); p.info.level = d.l; p.info.public = d.pu; DB.profiles[p.id] = p; DB.active = p.id; }
    else p = P();
    archiveProgram(p); rtApply(d.rt, p); p.program = programFromPayload(d, p); UI.progWeek = 0; UI.wiz = null;
    save(); closeModal(); UI.tab = 'prog'; render(); toast('Programme importé');
  },
  /* bilan, CSV, agenda */
  reportBox: () => openModal(`<h2>Bilan PDF de ${esc(P().name)}</h2><div class="field"><span>Période</span><div class="seg">${[[4, '4 sem.'], [8, '8 sem.'], [12, '12 sem.'], [0, 'Tout']].map(([v, l]) => `<button class="${(UI.repW ?? 8) === v ? 'on' : ''}" data-a="repW" data-v="${v}">${l}</button>`).join('')}</div></div>
      <label class="chk"><input type="checkbox" id="repNotes"> Inclure les notes du profil</label>
      <label class="field"><span>Nom du coach (en-tête)</span><input id="repCoach" value="${esc(DB.settings.coach || '')}" placeholder="Ton nom"></label>
      <button class="btn primary block" data-a="reportGo">Générer et imprimer / PDF</button><p class="tiny dim">Dans la fenêtre d’impression, choisis « Enregistrer en PDF ».</p>`),
  repW: el => { UI.repW = +el.dataset.v; document.querySelectorAll('[data-a="repW"]').forEach(b => b.classList.toggle('on', b === el)); },
  reportGo: () => {
    DB.settings.coach = $('#repCoach').value.trim(); save();
    const notes = $('#repNotes').checked; closeModal();
    if (FRAMED) { toast('Impression bloquée dans l’aperçu : utilise la version installée'); return; }
    printReport({ weeks: UI.repW ?? 8, notes });
  },
  csvSets: () => exportCSV('sets'),
  csvAct: () => exportCSV('act'),
  icsBox: () => { if (!P().program) { toast('Crée d’abord un programme'); return; } openModal(`<h2>Rappels dans ton agenda</h2><p class="small muted">PAO crée un fichier agenda (.ics) avec une alerte avant chaque séance prévue jusqu’à la fin du programme. Ton téléphone affiche les rappels même appli fermée.</p>
      <div class="grid2"><label class="field"><span>Heure des séances</span><input type="time" id="icsTime" value="18:00"></label><label class="field"><span>Rappel avant (min)</span><input inputmode="numeric" id="icsBefore" value="60"></label></div>
      <label class="chk"><input type="checkbox" id="icsCardio" checked> Inclure course, natation, vélo et mobilité prévues</label>
      <button class="btn primary block" data-a="icsGo">Créer le fichier</button><p class="tiny dim">Les applis web ne peuvent pas programmer de notifications appli fermée sans serveur : l’agenda est la solution fiable et hors ligne.</p>`); },
  icsGo: () => icsReminders({ time: $('#icsTime').value, before: parseInt($('#icsBefore').value, 10) || 60, cardio: $('#icsCardio').checked }),
});

/* Champs des nouveaux écrans */
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.cx && UI.cx) {
    const k = el.dataset.cx;
    if (el.type === 'checkbox' && el.dataset.k) { const arr = UI.cx[k] = UI.cx[k] || []; const i = arr.indexOf(el.dataset.k); if (el.checked && i < 0) arr.push(el.dataset.k); if (!el.checked && i >= 0) arr.splice(i, 1); }
    else if (el.type === 'checkbox') UI.cx[k] = el.checked;
    else UI.cx[k] = k === 'cues' ? el.value.split('\n') : el.value;
    if (k === 'load') setTimeout(render, 0);
  }
  if (el.dataset.csf && UI.cs) UI.cs[el.dataset.csf] = el.value;
  if (el.dataset.csi != null && UI.cs) { const it = UI.cs.items[+el.dataset.csi], k = el.dataset.k; it[k] = el.type === 'checkbox' ? el.checked : k === 'role' ? el.value : k === 'rpe' ? (el.value === '' ? null : num(el.value)) : el.value; }
  if (el.dataset.wod && UI.wodCfg) UI.wodCfg[el.dataset.wod] = el.value;
  if (el.dataset.htf && UI.ht) UI.ht[el.dataset.htf] = el.value;
});
document.addEventListener('change', e => { const el = e.target; if (el.dataset.csi != null && el.dataset.k === 'ss') setTimeout(render, 0); });
