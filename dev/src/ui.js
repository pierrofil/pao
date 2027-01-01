/* PAO — interface */
'use strict';

const STORE_KEY = 'pao_db_v1';
let DB = null;
let STORAGE_OK = true;
const UI = { tab: 'home', suivi: 'prog', tool: null, progWeek: null, suiviEx: null, wiz: null, libQ: '', libP: '', mobiZone: 'Tout', rm: { kg: '', reps: '', rpe: '' }, plateKg: '' };
const TIMER = { end: 0, total: 0, iv: null, mode: 'rest', label: 'Repos', onEnd: null };
/* Chrono de séance : temps écoulé hors pauses */
function sessElapsed(s) { if (!s) return 0; const now = s.pausedAt || Date.now(); return Math.max(0, now - s.start - (s.pausedTotal || 0)); }
function hms(ms) { const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(sec).padStart(2, '0'); }
function tickSession() {
  const s = DB && DB.draft;
  const fl = $('#sessfloat');
  if (!s) { if (fl) fl.classList.remove('on'); return; }
  const txt = hms(sessElapsed(s));
  document.querySelectorAll('[data-chrono]').forEach(el => el.textContent = txt);
  if (fl) { fl.classList.toggle('on', !UI.sessionOpen && !(UI.tab === 'home' && sessForgot(s))); fl.classList.toggle('paused', !!s.pausedAt); }
}
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const fmt = x => x == null ? '' : (Math.round(x * 100) / 100).toLocaleString('fr-FR');
const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const fdate = iso => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
const fdateL = iso => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };
const CARDIO = { course: { l: 'Course', c: 'co', col: 'var(--c2)' }, natation: { l: 'Natation', c: 'na', col: 'var(--c3)' }, velo: { l: 'Vélo', c: 've', col: 'var(--c4)' }, mobilite: { l: 'Mobilité', c: 'mo', col: 'var(--c5)' }, wod: { l: 'WOD', c: 'wo', col: 'var(--c6)' }, hyrox: { l: 'HYROX', c: 'wo', col: 'var(--c6)' }, autre: { l: 'Autre', c: 'mo', col: 'var(--tx3)' } };
const ROLE_L = { main: 'Principal', main2: 'Principal unilatéral', sec: 'Secondaire', acc: 'Accessoire', core: 'Gainage', plyo: 'Pliométrie', power: 'Puissance', bal: 'Équilibre', cond: 'Spécifique' };
const FOSTER = ['Repos', 'Très, très facile', 'Facile', 'Modéré', 'Un peu dur', 'Dur', 'Dur +', 'Très dur', 'Très dur +', 'Très dur ++', 'Maximal'];
const HOOPER_L = ['', 'Très, très bien', 'Très bien', 'Bien', 'Moyen', 'Mal', 'Très mal', 'Très, très mal'];

/* ---------------- Stockage ---------------- */
function newProfile(name) {
  return {
    id: uid(), name: name || 'Moi', created: todayISO(),
    info: { sex: '', birth: '', bw: '', height: '', level: 2, public: 'standard', notes: '' },
    equip: EQUIP_PRESETS.salle.items.slice(),
    plates: { bar: 20, list: [25, 20, 15, 10, 5, 2.5, 1.25], db: 2, machine: 5 },
    e1rm: {}, best: {}, program: null, sessions: [], wellness: [], cardio: [], body: [], tests: [],
  };
}
function load() {
  let raw = null;
  try { raw = localStorage.getItem(STORE_KEY); } catch (e) { STORAGE_OK = false; }
  if (raw) { try { DB = JSON.parse(raw); } catch (e) { DB = null; } }
  if (!DB || !DB.profiles) {
    const p = newProfile('Moi');
    DB = { v: 1, active: p.id, profiles: { [p.id]: p }, draft: null, lastBackup: null, settings: { sound: true, vibrate: true } };
  }
  if (!DB.profiles[DB.active]) DB.active = Object.keys(DB.profiles)[0];
  DB.customEx = DB.customEx || {}; DB.customSessions = DB.customSessions || []; DB.settings = DB.settings || {};
  if (DB.settings.wake == null) DB.settings.wake = true;
  if (DB.settings.sound == null) DB.settings.sound = true;
  registerCustomEx();
  gymsInit(); eqUpgrade();
  setTimeout(() => { Object.values(DB.profiles).forEach(bwBackfill); }, 0);
  Object.values(DB.profiles).forEach(pf => { const pr = pf.program; if (pr && pr.plan && pr.plan.length && pr.plan[0].plyo == null) { try { pr.plan = buildPlan(pr); } catch (e) { } } });
}
/* on réessaie à chaque fois : un échec (mémoire pleine) ne doit pas couper l’enregistrement jusqu’à la fermeture */
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); STORAGE_OK = true; }
  catch (e) { if (STORAGE_OK) toast(memFull() ? 'Mémoire pleine : tes derniers changements ne sont pas enregistrés' : 'Stockage local indisponible : exporte une sauvegarde'); STORAGE_OK = false; }
}
const P = () => DB.profiles[DB.active];

/* ---------------- Helpers UI ---------------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 2600); }
function openModal(html) { $('#modal').innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`; $('#modal').classList.add('open'); }
function closeModal() { $('#modal').classList.remove('open'); $('#modal').innerHTML = ''; }
let CONFIRM_CB = null;
function confirmBox(msg, cb, okLabel) {
  CONFIRM_CB = cb;
  openModal(`<h2>Confirmer</h2><p class="muted">${msg}</p><div class="row" style="justify-content:flex-end"><button class="btn ghost" data-a="closeModal">Annuler</button><button class="btn primary" data-a="confirmOk">${okLabel || 'Confirmer'}</button></div>`);
}
const ICON = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
  prog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>',
  suivi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18"/><path d="M5 16l4-5 4 3 6-8"/></svg>',
  tools: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/></svg>',
  prof: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
};

/* ---------------- Rendu principal ---------------- */
function render() {
  const p = P(); applyLook();
  $('#pchip').innerHTML = `<div class="av">${esc((p.name || '?').slice(0, 1).toUpperCase())}</div><span>${esc(p.name)}</span>`;
  document.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === UI.tab));
  const v = { home: viewHome, prog: viewProg, suivi: viewSuivi, tools: viewTools, prof: viewProf }[UI.tab]();
  $('#view').innerHTML = v;
  renderSession();
}

/* ================= ACCUEIL ================= */
function viewHome() {
  const p = P(), pr = p.program;
  let h = '';
  h += memAlert();
  h += backupCard(p);
  if (DB.draft && sessForgot(DB.draft)) h += forgotCard(DB.draft);
  else if (DB.draft) h += `<div class="card hl"><div class="row between"><h2>Séance en cours</h2><span class="hero-n" style="font-size:1.6rem" data-chrono>${hms(sessElapsed(DB.draft))}</span></div><p class="muted small">${esc(DB.draft.name)}${DB.draft.pausedAt ? ' · en pause' : ''}</p><button class="btn primary block" data-a="resumeSession">Reprendre</button></div>`;
  h += rpeCard(p);
  h += vacBanner(p);
  const enF = enFirst(p); if (enF) h += enHome(p);
  if (!pr) {
    h += `<div class="card hl"><h2>Bienvenue ${esc(p.name)} 👋</h2><p class="muted">PAO crée un programme personnalisé à partir de tes charges, de ton objectif et de ton matériel, puis ajuste les charges à chaque série selon l’effort que tu ressens.</p>
      <div class="list small">
      <div class="it"><span>1. Vérifie ton profil et ton matériel</span><button class="btn sm" data-a="tab" data-v="prof">Profil</button></div>
      <div class="it"><span>2. Entre tes charges connues (facultatif)</span><button class="btn sm" data-a="tool" data-v="tests">Tests</button></div>
      <div class="it"><span>3. Crée ton programme</span><button class="btn sm primary" data-a="tab" data-v="prog">Créer</button></div></div></div>`;
  } else h += nextSessionCard(p);
  if (!enF) h += enHome(p);
  h += recapCard(p) + duoCard(p) + hyxCard(p) + lvUpCard(p);
  if (!hideHome('streak')) { const st = streakInfo(p), g = vacEq(p) ? null : currentGym(p), fat = recoveryState(p); const tired = Object.entries(fat).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]).slice(0, 3);
    h += `<div class="card"><div class="row between"><div><b>${streakHead(st)}</b><div class="tiny dim">${streakSub(p, st)} · <a href="#" data-a="weekGoals">modifier</a></div></div>${g ? `<button class="chip" data-a="gymPick" style="cursor:pointer">📍 ${esc(g.name)}</button>` : ''}</div>
      <div class="wkbar">${Array.from({ length: st.goal }, (_, i) => `<i class="${i < st.cur ? 'on' : ''}"></i>`).join('')}</div>
      ${tired.length ? `<div class="tiny" style="margin-top:8px">Encore en récupération : ${tired.map(([m, v]) => `<i class="sw" style="background:${lvlOf(REC_L, v)[2]}"></i> ${MUSCLES[m]}`).join(' · ')}</div>` : ''}</div>`; }
  if (!hideHome('custom') && (DB.customSessions || []).length && !DB.draft) h += `<div class="card"><div class="row between"><h3>Mes séances</h3><button class="btn sm ghost" data-a="tool" data-v="seances">Gérer</button></div><div class="row">${DB.customSessions.slice(0, 6).map(c => `<button class="btn sm" data-a="csStart" data-v="${c.id}">▶ ${esc(c.name)}</button>`).join('')}</div></div>`;
  if (!hideHome('week')) h += weekCard(p);
  if (!hideHome('checkin')) h += checkinCard(p);
  h += alertsHome(p);
  return `<div class="wrap">${h}</div>`;
}

function nextSessionCard(p) {
  const pr = p.program;
  if (pr.progress.week > pr.weeks) {
    return `<div class="card hl"><h2>Programme terminé 🎉</h2><p class="muted">Bravo. Refais tes tests pour mesurer tes progrès, puis lance un nouveau cycle.</p><div class="row"><button class="btn" data-a="tool" data-v="tests">Tests</button><button class="btn primary" data-a="newProgram">Nouveau programme</button></div></div>`;
  }
  const wk = pr.plan[pr.progress.week - 1], ti = pr.progress.idx, t = pr.templates[ti];
  const lines = weekSlots(pr, wk, ti, p).map(sl => {
    const ps = prescribe(pr, wk, ti, sl, p);
    return `<div class="exline" data-a="exInfo" data-v="${sl.ex}"><div><div class="role ${sl.role}">${ROLE_L[sl.role]}</div><div class="nm">${esc(EX[sl.ex].n)}</div>${vsTxt(sl)}${sl.subst ? `<div class="tiny" style="color:var(--c4)">remplace ${esc(EX[sl.subst].n)}</div>` : ''}</div><div class="rx">${rxText(ps, sl.ex)}</div></div>`;
  }).join('');
  return `<div class="card hl"><div class="row between"><div><div class="tiny dim">Semaine ${pr.progress.week}/${pr.weeks} · ${esc(wk.label)} · ≈ ${t.estMin || '?'} min</div><h2>${esc(t.name)}</h2></div>${wk.deload ? '<span class="chip warn">Décharge</span>' : ''}</div>
    ${pr.periodization === 'ondulatoire' ? `<div class="chip acc" style="margin:4px 0">${esc(GOALS[pr.goal].dup[ti % GOALS[pr.goal].dup.length].k)}</div>` : ''}
    ${DB.draft ? '' : tiredBanner(p, ti)}<div style="margin-top:6px">${lines}</div>
    <div class="row" style="margin-top:10px"><button class="btn primary" style="flex:1" data-a="startSession" data-v="${ti}">Démarrer la séance</button><button class="btn" data-a="pickSession">Autre</button></div>
    <button class="btn block expbtn" data-a="express" data-v="${ti}">⏱ Pas le temps ? Version courte</button></div>`;
}
function rxText(ps, exId, noT) {
  if (ps.plyo) return `${ps.sets} × ${ps.rMin} contacts`;
  const reps = ps.rMin === ps.rMax ? ps.rMin : `${ps.rMin}-${ps.rMax}`;
  let s = `${ps.sets} × ${reps}${uTxt(ps)}`;
  if (ps.rpe) s += ` · RPE ${fmt(ps.rpe)}`;
  if (ps.kg) s += `<br><b style="color:var(--tx)">${exId ? esc(loadInfo(EX[exId], P()).fmt(ps.kg)) : fmt(ps.kg) + ' kg'}</b>`;
  if (ps.tempo && !noT) s += `<br><span class="tiny">⏳ ${tpTxt(ps.tempo)}</span>`;
  return s;
}

function checkinCard(p) {
  const td = todayISO();
  const w = (p.wellness || []).find(x => x.d === td);
  if (w && !UI.editCheckin) {
    const f = hooperFlag(p.wellness, w);
    const pl = painLevel(w.pain);
    return `<div class="card"><div class="row between"><h3>Check-in du jour</h3><button class="btn sm ghost" data-a="editCheckin">Modifier</button></div>
      <div class="row"><span class="chip ${f.flag ? 'warn' : 'ok'}">Indice de Hooper ${f.sum}/28${f.baseline ? ` (habituel ≈ ${fmt(f.baseline)})` : ''}</span>${w.pain ? `<span class="chip ${pl === 'stop' ? 'bad' : pl === 'attention' ? 'warn' : 'ok'}">Douleur ${w.pain}/10${w.zone ? ' · ' + esc(w.zone) : ''}</span>` : ''}</div>
      ${f.flag ? '<p class="small muted" style="margin:8px 0 0">Récupération moins bonne que d’habitude : la séance allégée (RPE −1, une série de moins) te sera proposée.</p>' : ''}
      ${pl === 'stop' ? '<p class="small" style="color:var(--bad);margin:6px 0 0">Douleur au-dessus de 5/10 : remplace les exercices qui la déclenchent et demande l’avis d’un kiné ou d’un médecin si elle persiste.</p>' : ''}</div>`;
  }
  const c = UI.ci || (UI.ci = w ? { ...w } : { sleep: 0, stress: 0, fatigue: 0, doms: 0, pain: 0, zone: '' });
  const sc = (k, label) => `<div class="field"><span>${label} <b style="color:var(--tx)">${c[k] ? HOOPER_L[c[k]] : ''}</b></span><div class="scale">${[1, 2, 3, 4, 5, 6, 7].map(i => `<button class="${c[k] === i ? 'on' : ''}" data-a="ci" data-k="${k}" data-v="${i}">${i}</button>`).join('')}</div></div>`;
  return `<div class="card"><h3>Check-in du jour</h3><p class="tiny dim" style="margin:0">1 = très, très bien · 7 = très, très mal (indice de Hooper)</p>
    ${sc('sleep', 'Sommeil')}${sc('stress', 'Stress')}${sc('fatigue', 'Fatigue')}${sc('doms', 'Courbatures')}
    <div class="field"><span>Douleur (0-10)</span><div class="scale s11">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<button class="${c.pain === i ? 'on' : ''}" data-a="ci" data-k="pain" data-v="${i}">${i}</button>`).join('')}</div></div>
    ${c.pain > 0 ? `<label class="field"><span>Où ?</span><input data-f="ciZone" value="${esc(c.zone)}" placeholder="Genou droit, épaule…"></label>` : ''}
    <button class="btn primary block" data-a="saveCheckin" ${c.sleep && c.stress && c.fatigue && c.doms ? '' : 'disabled'}>Enregistrer</button></div>`;
}

function weekCard(p) {
  const pr = weekPeek(p), ws = weekStartISO(todayISO()), td = todayISO();
  let cells = '';
  for (let i = 0; i < 7; i++) {
    const d = addDaysISO(ws, i);
    let tags = '';
    const doneM = (p.sessions || []).filter(s => s.d === d).length;
    const plannedM = pr && (pr.weekdays || []).includes(i);
    if (doneM) tags += `<span class="tag m done" title="Séance faite">MU</span>`;
    else if (plannedM) tags += `<span class="tag m" title="Muscu prévue">MU</span>`;
    Object.keys(CARDIO).forEach(k => {
      if (k === 'autre') return;
      const done = (p.cardio || []).some(c => c.d === d && c.type === k);
      const planned = pr && (k === 'mobilite' ? (pr.mobility || []) : ((pr.cardio || {})[k] || [])).includes(i);
      if (done || planned) tags += `<span class="tag ${CARDIO[k].c} ${done ? 'done' : ''}" title="${CARDIO[k].l}">${CARDIO[k].l.slice(0, 2).toUpperCase()}</span>`;
    });
    cells += `<div class="day ${d === td ? 'today' : ''}"><b>${DAYS[i]}</b><span class="tiny">${new Date(d + 'T12:00').getDate()}</span><div class="dots">${tags}</div></div>`;
  }
  return `<div class="card"><div class="row between"><h3>Cette semaine</h3><span class="row" style="gap:6px"><button class="btn sm" data-a="vacNew">🏖 Vacances</button><button class="btn sm" data-a="weekGoals">Objectifs</button></span></div>${weekProgress(p)}<div class="days7">${cells}</div><div class="tiny dim" style="margin-top:4px">contour = fait</div>
    <div class="row" style="margin-top:10px">${['course', 'natation', 'velo', 'mobilite', 'autre'].map(k => `<button class="btn sm" data-a="logCardio" data-v="${k}">+ ${CARDIO[k].l}</button>`).join('')}</div></div>`;
}

function alertsHome(p) {
  let h = '';
  const st = stallCheck(p);
  if (st.length) h += `<div class="alert warn"><span class="ic">↘</span><div>Baisse sur 3 séances : ${st.map(id => esc(EX[id].n)).join(', ')}. Vérifie sommeil et fatigue ; une semaine de décharge peut aider (pratique la plus courante quand la performance stagne, Rogerson 2024).</div></div>`;
  const recentPain = (p.wellness || []).slice(-3).filter(w => w.pain > 2);
  if (recentPain.length === 3) h += `<div class="alert bad"><span class="ic">!</span><div>Douleur signalée aux 3 derniers check-ins. Si elle ne redescend pas d’un jour à l’autre, demande l’avis d’un professionnel de santé.</div></div>`;
  const pr = p.program;
  if (pr && pr.cardio && !enOn(p)) {
    const clash = (pr.weekdays || []).filter(d => (pr.cardio.course || []).includes(d) || (pr.cardio.natation || []).includes(d) || (pr.cardio.velo || []).includes(d));
    if (clash.length) h += `<div class="alert info"><span class="ic">i</span><div>Muscu et endurance le même jour (${clash.map(d => DAYS[d]).join(', ')}) : sépare les deux séances si tu peux. L’interférence touche surtout la force explosive et augmente quand les deux sont dans la même séance (Schumann 2022).</div></div>`;
  }
  return h;
}

/* ================= PROGRAMME ================= */
function viewProg() {
  const p = P();
  if (!p.program || UI.wiz) return viewWizard();
  const pr = p.program, g = GOALS[pr.goal];
  if (UI.progWeek == null) UI.progWeek = Math.min(pr.progress.week, pr.weeks) - 1;
  const wi = UI.progWeek, wk = pr.plan[wi];
  const weeks = pr.plan.map((w, i) => `<button class="${i === wi ? 'on' : ''} ${w.deload ? 'dl' : ''} ${i === pr.progress.week - 1 ? 'cur' : ''}" data-a="progWeek" data-v="${i}">S${i + 1}</button>`).join('');
  const sessions = pr.templates.map((t, ti) => `<div class="card"><div class="row between"><h3>${esc(t.name)}</h3><span class="tiny dim">≈ ${t.estMin} min${pr.periodization === 'ondulatoire' ? ' · ' + esc(g.dup[ti % g.dup.length].k) : ''}</span></div>
    ${(() => { const ws = weekSlots(pr, wk, ti, p); const hidden = t.slots.filter(x => (x.role === 'plyo' || x.role === 'power') && !x.fixed).length - ws.filter(x => (x.role === 'plyo' || x.role === 'power') && !x.fixed).length;
      const first = pr.plan.find(w => !w.deload && w.plyo > 0);
      return (hidden > 0 && first ? `<div class="tiny dim" style="margin:2px 0 6px">Pliométrie / puissance : à partir de la semaine ${first.w}${pr.periodization === 'blocs' ? ' (phase ' + esc(PHASES[first.phase].l) + ')' : ''}, d’abord à faible intensité.</div>` : '') +
      (() => { const BL = blockLabels(ws); return ws.map((sl, k) => { const si = sl.si; const ps = prescribe(pr, wk, ti, sl, p); const bl = BL[k], linked = bl.size > 1; return `${linked && bl.a === k ? ssHead(ws, bl, x => prescribe(pr, wk, ti, x, p).rest) : ''}<div class="exline ${linked ? 'sslink' : ''}" data-a="slotMenu" data-t="${ti}" data-s="${si}"><div><div class="role ${sl.role}">${blockBadge(bl)}${ROLE_L[sl.role]}${linked ? ' · ' + SS_NAME(bl.size).toLowerCase() + ' ' + bl.n : ''}${sl.fixed ? ' · perso' : ''}</div><div class="nm">${esc(EX[sl.ex].n)}</div>${vsTxt(sl)}${sl.subst ? `<div class="tiny" style="color:var(--c4)">remplace ${esc(EX[sl.subst].n)} (pas dans cette salle)</div>` : ''}${ps.note ? `<div class="tiny dim">${esc(ps.note)}</div>` : ''}</div><div class="rx">${rxText(ps, sl.ex)}</div></div>`; }).join(''); })(); })()}
    <div class="row" style="margin-top:8px"><button class="btn sm" data-a="startSession" data-v="${ti}">Faire cette séance</button><button class="btn sm ghost" data-a="express" data-v="${ti}">⏱ Version express</button><button class="btn sm ghost" data-a="org" data-v="${ti}">⇅ Organiser</button><button class="btn sm ghost" data-a="addQuick" data-v="${ti}">+ Exercice</button></div></div>`).join('');
  const vol = weeklyVolume(pr, p, wi);
  const tgt = g.volumeTarget;
  return `<div class="wrap">
    <div class="card"><div class="row between"><h2>${esc(g.label)}</h2><button class="btn sm" data-a="progMenu">⋯</button></div>
      <div class="row small">${[PERIODS[pr.periodization].label, `${pr.weeks} semaines`, `${(pr.weekdays || []).length || pr.days} séances/sem.`, pr.deloadEvery ? `Décharge toutes les ${pr.deloadEvery} sem.` : 'Sans décharge planifiée', LEVELS[pr.level].split(' (')[0], PUBLICS[pr.public].split(' /')[0]].map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      <button class="btn sm" style="margin-top:8px" data-a="weekGoals">Modifier mes séances de la semaine</button>
      <p class="tiny dim" style="margin:8px 0 0">Touche un exercice pour voir les consignes ou le remplacer. Les charges se recalculent à chaque séance d’après tes RPE.</p></div>
    ${pr.engine !== 2 ? `<div class="alert info"><span class="ic">i</span><div>Ce programme a été créé avec l’ancienne version du moteur. Pour avoir les phases, la pliométrie progressive et plus d’unilatéral, <a href="#" data-a="regenProgram">regénère-le avec les mêmes réglages</a> (ton historique et tes 1RM sont gardés).</div></div>` : ''}
    ${pr.periodization === 'blocs' ? phaseBar(pr, wi) : ''}
    <div class="weeks">${weeks}</div>
    <div class="row between"><h3>Semaine ${wi + 1} · ${esc(wk.label)}</h3>${wk.deload ? '<span class="chip warn">Décharge</span>' : ''}</div>
    ${balanceCard(pr, p)}
    ${pr.hyx ? hyxWeekCard(p, wi + 1) : ''}
    ${sessions}
    ${rtCard(p)}
    ${prioCard(pr, p, wi)}
    <div class="card"><h3>Volume prévu par muscle (semaine ${wi + 1})</h3><p class="tiny dim" style="margin:0 0 6px">Séries par semaine : 1 pour un muscle principal, 0,5 pour un secondaire (convention de comptage).${tgt ? ' Zone verte : 10-20 séries (≥ 10 recommandé par l’ACSM 2026 ; 12-20 dans la revue de Baz-Valle 2022).' : ''}</p>${volBars(vol, tgt)}</div>
    ${pr.public !== 'standard' ? '<div class="alert info"><span class="ic">i</span><div>Public santé ou senior : ce programme est un point de départ prudent. Pour un patient (sport sur ordonnance), il se valide avec le prescripteur et s’adapte aux contre-indications.</div></div>' : ''}
  </div>`;
}
function phaseBar(pr, wi) {
  const cols = { aa: '#6f7a88', hyp: 'var(--c1)', hypf: 'var(--c3)', force: 'var(--c4)', fv: 'var(--c2)', vit: 'var(--c5)', pic: 'var(--c5)', end: 'var(--c1)', end2: 'var(--c3)', renfo: 'var(--c3)', fonc: 'var(--c4)' };
  const segs = []; pr.plan.forEach(w => { const last = segs[segs.length - 1]; if (last && last.k === w.phase) last.n++; else segs.push({ k: w.phase, n: 1 }); });
  return `<div class="card" style="padding:10px 12px"><div class="phasebar">${segs.map(sg => `<div style="flex:${sg.n};background:${cols[sg.k] || 'var(--s3)'}"></div>`).join('')}<i style="left:${(wi + 0.5) / pr.plan.length * 100}%"></i></div>
    <div class="legend">${[...new Set(segs.map(x => x.k))].map(k => `<span><i style="background:${cols[k]}"></i>${PHASES[k].l}</span>`).join('')}</div></div>`;
}
function volBars(vol, tgt) {
  const max = Math.max(22, ...Object.values(vol));
  return Object.entries(MUSCLES).map(([k, l]) => `<div class="hbar"><span>${l}</span><div class="trk">${tgt ? `<div class="band" style="left:${tgt[0] / max * 100}%;width:${(tgt[1] - tgt[0]) / max * 100}%"></div>` : ''}<div class="fill" style="width:${vol[k] / max * 100}%"></div></div><span class="small">${fmt(vol[k])}</span></div>`).join('') +
    `<details class="data"><summary>Voir les données</summary><table class="t"><tr><th>Muscle</th><th>Séries</th></tr>${Object.entries(MUSCLES).map(([k, l]) => `<tr><td>${l}</td><td>${fmt(vol[k])}</td></tr>`).join('')}</table></details>`;
}

/* ---------- Assistant de création ---------- */
function defaultWiz() {
  const p = P();
  const last = p.lastWiz || {};
  return Object.assign({
    goal: 'hypertrophie', level: p.info.level || 2, public: p.info.public || 'standard', days: 3, weekdays: [0, 2, 4],
    duration: 60, periodization: 'blocs', weeks: 12, deloadEvery: 4, plyo: false, sports: ['course'],
    cardio: { course: [], natation: [], velo: [], hyrox: [] }, mobility: [], hyx: { cat: p.info.sex === 'F' ? 'fo' : 'mo', duo: false, race: '' },
  }, JSON.parse(JSON.stringify(last)));
}
function viewWizard() {
  const p = P();
  const w = UI.wiz || (UI.wiz = defaultWiz());
  const opt = (field, val, title, sub) => `<button class="opt ${w[field] === val ? 'on' : ''}" data-a="wiz" data-k="${field}" data-v="${val}"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  const dayPick = (key, arr) => `<div class="days7">${DAYS.map((d, i) => `<button class="btn sm ${arr.includes(i) ? 'primary' : ''}" style="padding:6px 0" data-a="wizDay" data-k="${key}" data-v="${i}">${d}</button>`).join('')}</div>`;
  return `<div class="wrap">
    <div class="row between" style="margin-top:6px"><h2>${p.program ? 'Nouveau programme' : 'Créer ton programme'}</h2>${p.program ? '<button class="btn sm ghost" data-a="wizCancel">Annuler</button>' : ''}</div>
    <p class="small muted">Pour : <b>${esc(p.name)}</b>. Le matériel pris en compte est celui du profil (onglet Profil).</p>
    <div class="card"><h3>1. Objectif</h3><div class="opts">${Object.entries(GOALS).map(([k, g]) => opt('goal', k, g.label, g.desc)).join('')}</div></div>
    <div class="card"><h3>2. Niveau et public</h3><div class="opts">${Object.entries(LEVELS).map(([k, l]) => opt('level', +k, l)).join('')}</div>
      <div class="opts" style="margin-top:10px">${Object.entries(PUBLICS).map(([k, l]) => opt('public', k, l)).join('')}</div></div>
    ${GOALS[w.goal].run ? `<div class="card"><h3>Sports pratiqués</h3><div class="row">${Object.entries(SPORTS).map(([k, l]) => `<button class="btn sm ${w.sports.includes(k) ? 'primary' : ''}" data-a="wizSport" data-v="${k}">${l}</button>`).join('')}</div><p class="tiny dim">L’unilatéral devient un exercice principal, avec des accessoires selon le sport : mollets, tibial et adducteurs pour la course, fléchisseurs de hanche pour le vélo, coiffe des rotateurs et pull-over pour la natation. Les exercices viennent des protocoles de Rønnestad (2010) : demi-squat, presse à une jambe, flexion de hanche à une jambe, mollets.</p></div>` : ''}
    ${GOALS[w.goal].hyrox ? hyxWiz(w) : ''}
    <div class="card"><h3>3. Planning</h3>
      <div class="field"><span>Jours de muscu (${w.weekdays.length} séance${w.weekdays.length > 1 ? 's' : ''}/semaine)</span>${dayPick('weekdays', w.weekdays)}</div>
      ${w.weekdays.length < 2 ? '<p class="tiny" style="color:var(--warn)">L’OMS et l’ACSM recommandent au moins 2 séances de renforcement par semaine.</p>' : ''}
      ${(GOALS[w.goal].run || GOALS[w.goal].hyrox) && w.weekdays.length > 3 ? '<p class="tiny" style="color:var(--warn)">Pour un sport d’endurance, 2 à 3 séances suffisent : le programme reste en full body.</p>' : ''}
      <label class="field"><span>Durée d’une séance : <b>${w.duration} min</b></span><input type="range" min="30" max="120" step="5" value="${w.duration}" data-f="wizNum" data-k="duration"></label>
      <div class="field"><span>Course à pied</span>${dayPick('course', w.cardio.course)}</div>
      ${GOALS[w.goal].hyrox ? `<div class="field"><span>Séance HYROX (1 jour par semaine conseillé)</span>${dayPick('hyrox', w.cardio.hyrox = w.cardio.hyrox || [])}</div>` : ''}
      <div class="field"><span>Natation</span>${dayPick('natation', w.cardio.natation)}</div>
      <div class="field"><span>Vélo</span>${dayPick('velo', w.cardio.velo)}</div>
      <div class="field"><span>Mobilité (10 min suffisent ; l’ACSM conseille ≥ 2-3 j/sem., idéalement tous les jours)</span>${dayPick('mobility', w.mobility)}</div></div>
    <div class="card"><h3>4. Périodisation</h3><div class="opts">${Object.entries(PERIODS).map(([k, d]) => opt('periodization', k, d.label, k === 'blocs' ? (PHASE_SEQ[w.goal] || []).map(x => PHASES[x[0]].l).join(' → ') : d.desc)).join('')}</div>
      <p class="tiny dim">Par phases : on développe le volume musculaire, puis la force, puis la puissance (Bompa & Buzzichelli 2022 ; modèle NSCA, Haff & Triplett 2016). La pliométrie n’arrive qu’après la phase de volume, en commençant par des sauts de faible intensité : les athlètes moins forts gagnent à construire la force avant la puissance (Suchomel 2018).</p>
      <p class="tiny dim">Linéaire et ondulatoire donnent des gains de masse musculaire similaires (méta-analyse Grgic 2017). L’ACSM 2026 ne trouve pas de supériorité nette de la périodisation tant que la surcharge progresse : choisis ce qui te motive.</p>
      <label class="field"><span>Durée du cycle : <b>${w.weeks} semaines</b></span><input type="range" min="4" max="16" step="1" value="${w.weeks}" data-f="wizNum" data-k="weeks"></label>
      <label class="field"><span>Semaine de décharge : <b>${w.deloadEvery ? `toutes les ${w.deloadEvery} semaines` : 'aucune'}</b></span><input type="range" min="0" max="8" step="1" value="${w.deloadEvery}" data-f="wizNum" data-k="deloadEvery"></label>
      <p class="tiny dim">Repère : les athlètes de force interrogés déchargent en moyenne toutes les 5,6 ± 2,3 semaines, en baissant le volume (Rogerson 2024). 0 = pas de décharge planifiée.</p>
      <label class="chk"><input type="checkbox" ${(w.supersets ?? (GOALS[w.goal].run ? true : false)) ? 'checked' : ''} data-f="wizChk" data-k="supersets"> Superséries : un exercice léger pendant la récup d’un lourd (séance plus courte)</label>
      ${!GOALS[w.goal].plyo && w.public !== 'sante' ? `<label class="chk"><input type="checkbox" ${w.plyo ? 'checked' : ''} data-f="wizChk" data-k="plyo"> Ajouter de la pliométrie en début de séance</label>` : ''}</div>
    ${(p.archives || []).length ? '<button class="btn block" style="margin-bottom:8px" data-a="archives">Relancer un programme archivé</button>' : ''}<button class="btn primary block" data-a="wizGo" ${w.weekdays.length ? '' : 'disabled'}>Générer le programme</button>
    <p class="tiny dim" style="text-align:center">Sources de chaque règle : Profil → Méthode et sources.</p>
  </div>`;
}

/* ================= SUIVI ================= */
function viewSuivi() {
  const seg = [['prog', 'Progrès'], ['hist', 'Historique'], ['comp', 'Comparer'], ['muscles', 'Muscles'], ['cal', 'Calendrier'], ['load', 'Charge'], ['body', 'Corps'], ['well', 'Bien-être']];
  const body = { prog: suiviProg, muscles: suiviMuscles, cal: suiviCal, load: suiviLoad, body: suiviBody, well: suiviWell, hist: suiviHist, comp: suiviComp }[UI.suivi]();
  return `<div class="wrap"><div class="seg segw">${seg.map(([k, l]) => `<button class="${UI.suivi === k ? 'on' : ''}" data-a="suivi" data-v="${k}">${l}</button>`).join('')}</div>${body}</div>`;
}
function suiviProg() {
  const p = P();
  const ids = Object.keys(p.e1rm || {}).filter(id => EX[id] && p.e1rm[id].length);
  if (!ids.length && !Object.keys(p.best || {}).length) return `<div class="card empty">Pas encore de données.<br>Fais une séance ou entre tes charges dans Outils → Tests.</div>`;
  let h = '';
  if (ids.length) {
    if (!UI.suiviEx || !ids.includes(UI.suiviEx)) UI.suiviEx = ids[0];
    const hist = p.e1rm[UI.suiviEx];
    const byDay = {}; hist.forEach(x => byDay[x.d] = x.v);
    const pts = Object.entries(byDay).map(([d, v]) => ({ x: d, y: v }));
    const first = hist[0].v, last = hist[hist.length - 1].v;
    const delta = first ? (last - first) / first * 100 : 0;
    h += `<div class="card"><label class="field"><span>Exercice</span><select data-f="suiviEx">${ids.map(id => `<option value="${id}" ${id === UI.suiviEx ? 'selected' : ''}>${esc(EX[id].n)}</option>`).join('')}</select></label>${ids.length > 5 ? '<button class="btn sm" data-a="suiviPick" style="margin-bottom:8px">Rechercher un mouvement</button>' : ''}
      <div class="row between"><div><div class="tiny dim">1RM estimé actuel</div><div class="hero-n">${fmt(last)} kg</div>${bwCoef(EX[UI.suiviEx]) ? `<div class="tiny dim">${e1Sub(EX[UI.suiviEx], last, p)}</div>` : ''}${loadInfo(EX[UI.suiviEx], p).lt === 'halteres' || loadInfo(EX[UI.suiviEx], p).lt === 'kb' ? `<div class="tiny dim">par ${loadInfo(EX[UI.suiviEx], p).lt === 'kb' ? 'kettlebell' : 'haltère'}</div>` : ''}</div><span class="chip ${delta >= 0 ? 'ok' : 'warn'}">${delta >= 0 ? '+' : ''}${fmt(Math.round(delta * 10) / 10)} % depuis le début</span></div>
      ${lineChart(pts, { color: 'var(--c1)', unit: 'kg', id: 'e1' })}
      <details class="data"><summary>Voir les données</summary><table class="t"><tr><th>Date</th><th>1RM estimé</th><th>Origine</th></tr>${hist.slice().reverse().map(x => `<tr><td>${fdate(x.d)}</td><td>${fmt(x.v)} kg</td><td>${x.src === 'test' ? 'Test' : x.src === 'manuel' ? 'Saisie' : 'Séance'}</td></tr>`).join('')}</table></details></div>`;
    const recs = ids.map(id => ({ id, v: Math.max(...p.e1rm[id].map(x => x.v)), d: p.e1rm[id].reduce((a, b) => b.v >= a.v ? b : a).d })).sort((a, b) => b.v - a.v);
    h += `<div class="card"><h3>Records (1RM estimé)</h3><div class="list">${recs.map(r => `<div class="it"><span>${esc(EX[r.id].n)}</span><span><b>${fmt(r.v)} kg${loadInfo(EX[r.id], p).n === 2 ? '/haltère' : bwCoef(EX[r.id]) ? ' au total' : ''}</b> <span class="tiny dim">${fdate(r.d)}</span></span></div>`).join('')}</div></div>`;
  }
  const bests = Object.entries(p.best || {});
  if (bests.length) h += `<div class="card"><h3>Records poids du corps (reps)</h3><div class="list">${bests.map(([id, b]) => `<div class="it"><span>${esc(EX[id] ? EX[id].n : id)}</span><span><b>${b.reps} reps</b> <span class="tiny dim">${fdate(b.d)}</span></span></div>`).join('')}</div></div>`;
  return h;
}
function suiviLoad() {
  const p = P();
  const ws = weekStartISO(todayISO());
  const vol = loggedVolume(p.sessions || [], ws, addDaysISO(ws, 6));
  const g = p.program ? GOALS[p.program.goal] : null;
  const loads = weeklyLoads(p, 8);
  const keys = [['muscu', 'Muscu', 'var(--c1)'], ['wod', 'WOD', 'var(--c6)'], ['course', 'Course', 'var(--c2)'], ['natation', 'Natation', 'var(--c3)'], ['velo', 'Vélo', 'var(--c4)'], ['mobilite', 'Mobilité', 'var(--c5)']];
  return `<div class="card"><h3>Séries faites cette semaine</h3><p class="tiny dim" style="margin:0 0 6px">Par muscle, depuis lundi.${g && g.volumeTarget ? ' Zone verte : 10-20 séries/semaine.' : ''}</p>${volBars(vol, g && g.volumeTarget)}</div>
    <div class="card"><h3>Charge d’entraînement (8 semaines)</h3><p class="tiny dim" style="margin:0 0 6px">Méthode session-RPE de Foster (2001) : RPE de la séance (0-10) × minutes, en unités arbitraires. Muscu, course, natation, vélo et mobilité dans la même mesure.</p>
      ${stackChart(loads, keys)}
      <div class="legend">${keys.map(k => `<span><i style="background:${k[2]}"></i>${k[1]}</span>`).join('')}</div>
      <details class="data"><summary>Voir les données</summary><table class="t"><tr><th>Semaine</th>${keys.map(k => `<th>${k[1]}</th>`).join('')}</tr>${loads.map(r => `<tr><td>${fdate(r.ws)}</td>${keys.map(k => `<td>${Math.round(r[k[0]])}</td>`).join('')}</tr>`).join('')}</table></details></div>`;
}
function suiviBody() {
  const p = P(); const b = p.body || [];
  const pts = b.filter(x => x.weight).map(x => ({ x: x.d, y: x.weight }));
  const f = (k, l) => `<label class="field"><span>${l}</span><input inputmode="decimal" data-bf="${k}" placeholder="—"></label>`;
  return `<div class="card"><h3>Nouvelle mesure</h3><label class="field"><span>Date</span><input type="date" data-bf="d" value="${todayISO()}"></label>
    <div class="grid2">${f('weight', 'Poids (kg)')}${f('waist', 'Tour de taille (cm)')}${f('hips', 'Tour de hanches (cm)')}${f('chest', 'Poitrine (cm)')}${f('arm', 'Bras (cm)')}${f('thigh', 'Cuisse (cm)')}</div>
    <button class="btn primary block" data-a="saveBody">Enregistrer</button></div>
    ${pts.length ? `<div class="card"><h3>Poids de corps</h3>${lineChart(pts, { color: 'var(--c3)', unit: 'kg', id: 'bw' })}</div>` : ''}
    ${b.length ? `<div class="card"><h3>Historique</h3><table class="t"><tr><th>Date</th><th>Poids</th><th>Taille</th><th>Hanches</th><th>Bras</th><th></th></tr>${b.slice().reverse().map((x, i) => `<tr><td>${fdate(x.d)}</td><td>${fmt(x.weight)}</td><td>${fmt(x.waist)}</td><td>${fmt(x.hips)}</td><td>${fmt(x.arm)}</td><td><button class="btn sm ghost" data-a="delBody" data-v="${b.length - 1 - i}">✕</button></td></tr>`).join('')}</table></div>` : ''}`;
}
function suiviWell() {
  const p = P(); const w = (p.wellness || []).slice(-30);
  if (!w.length) return `<div class="card empty">Fais ton check-in sur l’accueil avant tes séances : sommeil, stress, fatigue, courbatures et douleur.</div>`;
  return `<div class="card"><h3>Indice de Hooper</h3><p class="tiny dim" style="margin:0 0 6px">Somme sommeil + stress + fatigue + courbatures (4 = au top, 28 = au plus mal ; Hooper & Mackinnon 1995). PAO compare chaque jour à ta moyenne des 14 derniers check-ins.</p>
    ${lineChart(w.map(x => ({ x: x.d, y: hooperSum(x) })).filter((x, i, a) => !a[i + 1] || a[i + 1].x !== x.x), { color: 'var(--c5)', unit: '', id: 'hoo', min: 4, max: 28 })}
    <details class="data"><summary>Voir les données</summary><table class="t"><tr><th>Date</th><th>Sommeil</th><th>Stress</th><th>Fatigue</th><th>Courb.</th><th>Douleur</th></tr>${w.slice().reverse().map(x => `<tr><td>${fdate(x.d)}</td><td>${x.sleep}</td><td>${x.stress}</td><td>${x.fatigue}</td><td>${x.doms}</td><td>${x.pain || 0}${x.zone ? ' ' + esc(x.zone) : ''}</td></tr>`).join('')}</table></details></div>`;
}
function suiviHist() {
  const p = P();
  const items = [...(p.sessions || []).map(s => ({ k: 's', d: s.d, s })), ...(p.cardio || []).map(c => ({ k: 'c', d: c.d, c }))].sort((a, b) => b.d.localeCompare(a.d));
  const sv = `<button class="btn block" style="margin-bottom:10px" data-a="stravaBox">Importer mes activités Strava</button>`;
  if (!items.length) return sv + `<div class="card empty">Aucune séance enregistrée.</div>`;
  return sv + `<div class="card"><p class="tiny dim" style="margin:0 0 6px">Touche une activité pour corriger sa durée, sa distance ou son RPE.</p><div class="list">${items.slice(0, 120).map(it => it.k === 's'
    ? `<div class="it" data-a="viewSession" data-v="${it.s.id}" style="cursor:pointer"><div><b>${esc(it.s.name)}</b><div class="tiny dim">${fdateL(it.d)} · ${it.s.min || '?'} min · RPE ${it.s.srpe ?? '?'}</div></div><span class="tag m">MU</span></div>`
    : `<div class="it" data-a="editCardio" data-v="${it.c.id}" style="cursor:pointer"><div><b>${(CARDIO[it.c.type] || CARDIO.autre).l}</b>${it.c.src === 'strava' ? ' <span class="tag" style="background:#fc4c02;color:#fff">Strava</span>' : ''}<div class="tiny dim">${fdateL(it.d)} · ${it.c.min} min${it.c.dist ? ' · ' + fmt(it.c.dist) + ' km' : ''} · RPE ${it.c.rpe}${it.c.rpeEstime ? ' (à vérifier)' : ''}${it.c.note ? ' · ' + esc(it.c.note) : ''}</div></div><span class="tag ${(CARDIO[it.c.type] || CARDIO.autre).c}">${(CARDIO[it.c.type] || CARDIO.autre).c.toUpperCase()}</span></div>`).join('')}</div></div>`;
}

/* ---------- Graphiques SVG ---------- */
function lineChart(pts, o) {
  if (!pts.length) return '';
  const W = 340, H = 170, L = 34, R = 10, T = 12, B = 24;
  const xs = pts.map(p => new Date(p.x + 'T12:00').getTime());
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) { x0 -= 864e5 * 3; x1 += 864e5 * 3; }
  let y0 = o.min != null ? o.min : Math.min(...pts.map(p => p.y)), y1 = o.max != null ? o.max : Math.max(...pts.map(p => p.y));
  if (o.min == null) { const pad = Math.max(1, (y1 - y0) * 0.15); y0 = Math.floor(y0 - pad); y1 = Math.ceil(y1 + pad); }
  const sx = x => L + (x - x0) / (x1 - x0) * (W - L - R), sy = y => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const ticks = [0, 0.5, 1].map(f => y0 + (y1 - y0) * f);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${sx(xs[i]).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
  const dots = pts.map((p, i) => `<g data-a="pt" data-c="${o.id}" data-t="${esc(fdate(p.x))} : ${fmt(p.y)} ${o.unit}" style="cursor:pointer"><circle cx="${sx(xs[i])}" cy="${sy(p.y)}" r="12" fill="transparent"/><circle cx="${sx(xs[i])}" cy="${sy(p.y)}" r="4" fill="${o.color}" stroke="var(--s1)" stroke-width="2"/></g>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbe">
    ${ticks.map(t => `<line class="grid" x1="${L}" x2="${W - R}" y1="${sy(t)}" y2="${sy(t)}"/><text x="${L - 5}" y="${sy(t) + 3}" text-anchor="end">${fmt(Math.round(t))}</text>`).join('')}
    <text x="${L}" y="${H - 6}">${fdate(pts[0].x)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${fdate(pts[pts.length - 1].x)}</text>
    <path d="${path}" fill="none" stroke="${o.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dots}</svg>
    <div class="tiny muted" id="cap-${o.id}" style="min-height:18px;text-align:center">Touche un point pour voir sa valeur</div>`;
}
function stackChart(rows, keys) {
  const W = 340, H = 170, L = 34, R = 6, T = 10, B = 22;
  const tot = rows.map(r => keys.reduce((s, k) => s + r[k[0]], 0));
  const ymax = Math.max(100, ...tot) * 1.1;
  const bw = (W - L - R) / rows.length;
  const sy = v => (H - T - B) * v / ymax;
  let bars = '';
  rows.forEach((r, i) => {
    let y = H - B; const x = L + i * bw + bw * 0.18, w = bw * 0.64;
    const segs = keys.filter(k => r[k[0]] > 0);
    segs.forEach((k, j) => {
      const h = sy(r[k[0]]); const top = j === segs.length - 1;
      const hh = Math.max(0, h - (j ? 2 : 0));
      bars += `<rect x="${x}" y="${y - h}" width="${w}" height="${hh}" rx="${top ? 4 : 0}" fill="${k[2]}"><title>${k[1]} : ${Math.round(r[k[0]])}</title></rect>`;
      y -= h;
    });
    bars += `<g data-a="pt" data-c="ld" data-t="Semaine du ${esc(fdate(r.ws))} : ${Math.round(tot[i])} UA" style="cursor:pointer"><rect x="${L + i * bw}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent"/></g>`;
    bars += `<text x="${L + i * bw + bw / 2}" y="${H - 7}" text-anchor="middle">${new Date(r.ws + 'T12:00').getDate()}/${new Date(r.ws + 'T12:00').getMonth() + 1}</text>`;
  });
  const ticks = [0, 0.5, 1].map(f => ymax / 1.1 * f);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Charge hebdomadaire">${ticks.map(t => `<line class="grid" x1="${L}" x2="${W - R}" y1="${H - B - sy(t)}" y2="${H - B - sy(t)}"/><text x="${L - 4}" y="${H - B - sy(t) + 3}" text-anchor="end">${Math.round(t)}</text>`).join('')}${bars}</svg><div class="tiny muted" id="cap-ld" style="min-height:18px;text-align:center">Touche une semaine pour voir le total</div>`;
}

/* ================= OUTILS ================= */
function viewTools() {
  if (UI.tool) return `<div class="wrap"><button class="btn sm ghost" data-a="tool" data-v="">← Outils</button>${({ rm: toolRM, plates: toolPlates, tests: toolTests, lib: toolLib, mobi: toolMobi, timer: toolTimer, rpe: toolRPE, muscles: toolMuscles, wod: toolWod, sante: toolSante, hyrox: toolHyrox, duo: toolDuo, niveaux: toolLevels, exos: toolExos, seances: toolSeances })[UI.tool]()}</div>`;
  const t = (k, ico, title, sub) => `<button class="tool" data-a="tool" data-v="${k}"><span class="ico">${ico}</span><b>${title}</b><small>${sub}</small></button>`;
  return `<div class="wrap"><div class="tools" style="margin-top:12px">
    ${t('muscles', '🧍', 'Séance par muscles', 'Touche la carte, choisis la durée et le format')}
    ${t('niveaux', '🪜', 'Niveaux et remplacements', 'Pompes genoux, tractions assistées, burpees sans saut…')}
    ${t('duo', '👥', 'WOD à deux', 'Synchro ou à se partager : reps, tonnage, muscles')}
    ${t('hyrox', '🏁', 'HYROX', 'Simulation chronométrée, charges et résultats')}
    ${t('wod', '⏲️', 'Chronos WOD', 'EMOM, AMRAP, Tabata, For Time')}
    ${t('seances', '🗂️', 'Mes séances', 'Séances types réutilisables')}
    ${t('sante', '🩺', 'Tests sport santé', 'Assis-debout, TUG, 6 min marche')}
    ${t('exos', '➕', 'Mes exercices', 'Créer tes propres exercices')}
    ${t('tests', '🎯', 'Tests de départ', 'Entrer tes charges, estimer ton 1RM')}
    ${t('rm', '🧮', 'Calculateur 1RM', 'Charges selon reps et RPE')}
    ${t('plates', '🏋️', 'Disques', 'Quoi mettre sur la barre')}
    ${t('timer', '⏱️', 'Chrono de repos', 'Minuteur avec signal')}
    ${t('lib', '📚', 'Bibliothèque', `${Object.keys(EX).length} exercices + consignes`)}
    ${t('mobi', '🧘', 'Mobilité du jour', 'Routine de 10 min')}
    ${t('rpe', '📏', 'Guide RPE / RIR', 'Comprendre et expliquer l’échelle')}
  </div></div>`;
}
function toolRM() {
  const r = UI.rm; const kg = num(r.kg), reps = num(r.reps), rpe = num(r.rpe);
  const one = kg && reps ? e1rm(kg, reps, rpe || 10) : null;
  let res = '';
  if (one) {
    const rows = [1, 2, 3, 4, 5, 6, 8, 10, 12];
    const rpes = [10, 9, 8, 7, 6];
    res = `<div class="card"><div class="tiny dim">1RM estimé</div><div class="hero-n">${fmt(Math.round(one * 2) / 2)} kg</div>
      ${reps + (rpe ? 10 - rpe : 0) > 10 ? '<p class="tiny" style="color:var(--warn)">Au-delà de 10 reps jusqu’à l’échec, l’estimation devient moins précise (Mayhew 2008 ; Reynolds 2006).</p>' : ''}
      <h3 style="margin-top:12px">Charge selon reps et RPE</h3><div style="overflow-x:auto"><table class="t"><tr><th>Reps</th>${rpes.map(x => `<th>RPE ${x}</th>`).join('')}</tr>${rows.map(n => `<tr><td><b>${n}</b></td>${rpes.map(x => `<td>${fmt(Math.round(loadFor(one, n, x) * 2) / 2)}</td>`).join('')}</tr>`).join('')}</table></div>
      <p class="tiny dim">Calculé avec la moyenne des formules d’Epley et de Brzycki sur « reps + reps en réserve ». Les tableaux RPE publiés (Helms, Zourdos) donnent des valeurs proches mais pas identiques : ajuste au ressenti.</p></div>`;
  }
  return `<div class="card"><h2>Calculateur 1RM</h2><div class="grid3"><label class="field"><span>Charge (kg)</span><input inputmode="decimal" data-f="rm" data-k="kg" value="${esc(r.kg)}"></label><label class="field"><span>Reps</span><input inputmode="numeric" data-f="rm" data-k="reps" value="${esc(r.reps)}"></label><label class="field"><span>RPE (vide = échec)</span><input inputmode="decimal" data-f="rm" data-k="rpe" value="${esc(r.rpe)}"></label></div></div>${res}`;
}
function toolPlates() {
  const p = P(); const kg = num(UI.plateKg);
  const COLORS = { 25: '#e5484d', 20: '#3e8ff0', 15: '#f5c518', 10: '#3ddc97', 5: '#f2f2f2', 2.5: '#e5484d', 2: '#3e8ff0', 1.25: '#cfcfcf', 1: '#9aa', 0.5: '#bbb' };
  let res = '';
  if (kg > 1000) res = '<div class="card empty">Vérifie le poids : 1 000 kg au plus.</div>';
  else if (kg) {
    const r = platesFor(kg, p);
    const vis = r.side.map(x => `<div class="pl" style="background:${COLORS[x] || '#ccc'};height:${40 + x * 3}px;width:${x >= 10 ? 22 : 14}px">${fmt(x)}</div>`).join('');
    res = `<div class="card"><div class="plates"><div class="barend"></div>${vis}</div>
      <p style="text-align:center"><b>Par côté :</b> ${r.side.length ? r.side.map(fmt).join(' + ') : 'rien'} ${r.ok ? '' : `<br><span style="color:var(--warn)">Impossible exactement avec tes disques (reste ${fmt(r.rest)} kg)</span>`}</p>
      <p class="tiny dim" style="text-align:center">Barre de ${fmt(p.plates.bar)} kg · disques réglables dans Profil → Matériel</p></div>`;
  }
  return `<div class="card"><h2>Calculateur de disques</h2><label class="field"><span>Charge totale visée (kg)</span><input inputmode="decimal" data-f="plateKg" value="${esc(UI.plateKg)}"></label></div>${res}`;
}
function toolTests() {
  return `<div class="card"><h2>Tests de départ</h2>
    <p class="small muted">Pas besoin d’un vrai 1RM. Fais une série lourde entre 3 et 8 reps, propre, et note la charge, les reps et le RPE ressenti. L’appli en déduit le 1RM.</p>
    <details class="data"><summary>Protocole conseillé</summary><ol class="small muted" style="padding-left:18px">
      <li>Échauffement général 5-10 min.</li><li>Série légère de 5-10 reps (≈ 40-60 % de ta charge visée), puis 3-5 reps vers 60-80 %.</li>
      <li>Monte par paliers jusqu’à une série de 3-8 reps à RPE 8-9 (1 à 2 reps en réserve). 3-5 min de repos entre les séries lourdes.</li>
      <li>Garde moins de 10 reps : au-delà, l’estimation est moins précise (Mayhew 2008 ; Reynolds 2006).</li>
      <li>Public santé ou senior : reste à RPE 7 maximum et utilise une série de 10 à 15 reps.</li></ol>
      <p class="tiny dim">Montée par paliers inspirée du protocole de test de la NSCA (Essentials of Strength Training and Conditioning).</p></details></div>
    <div class="card"><input type="text" data-q="test" placeholder="Rechercher un mouvement ou un muscle…" value="${esc(UI.testQ || '')}" autocomplete="off"></div><div id="testList">${testList()}</div>
    <p class="tiny dim">Les autres exercices se calibrent tout seuls à ta première séance.</p>`;
}
function toolLib() {
  const list = exSearch(UI.libQ, e => !UI.libP || e.p === UI.libP);
  return `<div class="card"><h2>Bibliothèque</h2><label class="field"><input data-f="libQ" placeholder="Nom ou muscle…" value="${esc(UI.libQ)}"></label>
    <select data-f="libP"><option value="">Tous les mouvements</option>${Object.entries(PATTERN_LABEL).map(([k, l]) => `<option value="${k}" ${UI.libP === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="card"><div class="list">${list.map(e => `<div class="it" data-a="exInfo" data-v="${e.id}" style="cursor:pointer"><div><b>${esc(e.n)}</b><div class="tiny dim">${PATTERN_LABEL[e.p]} · ${e.m.map(m => MUSCLES[m]).join(', ')}${e.uni ? ' · unilatéral' : ''}</div></div>${eqOK(e, equipSet(P())) ? '' : '<span class="chip">matériel</span>'}</div>`).join('') || '<div class="empty">Aucun résultat</div>'}</div></div>`;
}
function toolMobi() {
  const zones = ['Tout', ...new Set(MOBI.map(m => m.z))];
  const senior = P().info.public === 'senior';
  const list = MOBI.filter(m => UI.mobiZone === 'Tout' || m.z === UI.mobiZone);
  return `<div class="card"><h2>Mobilité du jour</h2><p class="small muted">Enchaîne les exercices, 1 à 2 tours (≈ 10 min). Étirements tenus 10-30 s pour la plupart des adultes${senior ? ', 30-60 s chez les seniors' : ' (30-60 s chez les seniors)'}, jusqu’à une tension légère, au moins 2-3 jours par semaine (ACSM).</p>
    <div class="seg">${zones.map(z => `<button class="${UI.mobiZone === z ? 'on' : ''}" data-a="mobiZone" data-v="${esc(z)}">${esc(z)}</button>`).join('')}</div></div>
    <div class="card"><div class="list mobl">${list.map(m => `<div class="it"><div><b>${esc(m.n)}</b><div class="tiny dim">${esc(m.cue)}</div></div><span class="chip">${esc(senior ? m.dose.replace('30 s', '45 s') : m.dose)}</span></div>`).join('')}</div>
    <button class="btn primary block" style="margin-top:10px" data-a="mobiDone">C’est fait (enregistrer 10 min)</button></div>`;
}
function toolTimer() {
  return `<div class="card"><h2>Chrono de repos</h2><div class="grid3">${[30, 45, 60, 90, 120, 150, 180, 240, 300].map(s => `<button class="btn" data-a="timer" data-v="${s}">${s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + ' s'}</button>`).join('')}</div>
    <label class="chk" style="margin-top:12px"><input type="checkbox" data-f="setSound" ${DB.settings.sound ? 'checked' : ''}> Signal sonore</label>
    <label class="chk"><input type="checkbox" data-f="setVib" ${DB.settings.vibrate ? 'checked' : ''}> Vibration (Android)</label>
    <p class="tiny dim">Repères : 2-3 min sur les exercices lourds, 1-2 min sur l’hypertrophie, moins de 90 s en endurance musculaire (ACSM 2009). L’ACSM 2026 ne trouve pas d’effet du temps de repos sur la force : prends ce qu’il faut pour garder la qualité.</p></div><div class="card"><h2>Métronome de tempo</h2><p class="small muted">Des bips pour tenir un 4-0-1-0 ou un autre tempo, avec le compte des reps.</p><button class="btn primary block" data-a="metro">Ouvrir le métronome</button></div>`;
}
function toolRPE() {
  const rows = [[10, '0', 'Effort maximal, aucune rep de plus possible'], [9.5, '0-1', 'Peut-être une rep, ou plus de charge'], [9, '1', 'Encore 1 rep'], [8.5, '1-2', 'Encore 1, peut-être 2'], [8, '2', 'Encore 2 reps'], [7.5, '2-3', 'Encore 2, peut-être 3'], [7, '3', 'Encore 3 reps, vitesse encore bonne'], [5, '4-6', 'Effort modéré'], [3, '…', 'Effort léger (échauffement)']];
  return `<div class="card"><h2>Échelle RPE / RIR</h2><p class="small muted">Le RPE note l’effort d’une série de 1 à 10 selon le nombre de répétitions que tu aurais encore pu faire : les « reps en réserve » (RIR). RPE 8 = il en restait 2.</p>
    <table class="t"><tr><th>RPE</th><th>RIR</th><th>Ressenti</th></tr>${rows.map(r => `<tr><td><b>${fmt(r[0])}</b></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>
    <h3 style="margin-top:14px">À expliquer à tes coachés</h3><ul class="small muted" style="padding-left:18px">
      <li>À la fin de la série : « Combien de reps propres j’aurais encore pu faire ? »</li>
      <li>Les débutants se trompent plus, surtout loin de l’échec : c’est normal et ça s’améliore avec la pratique (Zourdos 2016 et 2021).</li>
      <li>L’intérêt : la charge s’adapte à la forme du jour au lieu d’un pourcentage fixe calculé sur un vieux test.</li></ul>
    <p class="src">Zourdos MC et al. (2016) J Strength Cond Res 30(1):267-275 · Helms ER et al. (2016) Strength Cond J 38(4):42-49</p></div>`;
}

/* ================= PROFIL ================= */
function viewProf() {
  const p = P(), i = p.info;
  const profs = Object.values(DB.profiles);
  const pl = [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5];
  return `<div class="wrap">
    ${coachDash()}
    <div class="card"><h3>Fiche de ${esc(p.name)}</h3>
      <label class="field"><span>Nom</span><input data-pf="name" value="${esc(p.name)}"></label>
      <div class="grid2"><label class="field"><span>Année de naissance</span><input inputmode="numeric" data-pf="info.birth" value="${esc(i.birth)}"></label><label class="field"><span>Sexe</span><select data-pf="info.sex"><option value="">—</option><option value="F" ${i.sex === 'F' ? 'selected' : ''}>Femme</option><option value="M" ${i.sex === 'M' ? 'selected' : ''}>Homme</option></select></label>
      <label class="field"><span>Taille (cm)</span><input inputmode="numeric" data-pf="info.height" value="${esc(i.height || '')}"></label><label class="field"><span>Poids de corps (kg)</span><input inputmode="decimal" data-pf="info.bw" value="${esc(i.bw)}"></label></div>
      <label class="field"><span>Niveau par défaut</span><select data-pf="info.level">${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}" ${+i.level === +k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field"><span>Public</span><select data-pf="info.public">${Object.entries(PUBLICS).map(([k, l]) => `<option value="${k}" ${i.public === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field"><span>Notes (antécédents, contre-indications, objectifs…)</span><textarea data-pf="info.notes">${esc(i.notes)}</textarea></label></div>
    ${lvCard(p)}
    ${rtCard(p)}
    ${lookCard()}
    <div class="card"><h3>Coaching et suivi</h3><div class="grid2">
      <button class="btn" data-a="shareQR" ${p.program ? '' : 'disabled'}>QR code du programme</button><button class="btn" data-a="receiveBox">Recevoir un code</button>
      <button class="btn" data-a="reportBox">Bilan PDF</button><button class="btn" data-a="icsBox" ${p.program ? '' : 'disabled'}>Rappels agenda</button>
      <button class="btn" data-a="csvSets">Séries → Excel</button><button class="btn" data-a="csvAct">Activités → Excel</button></div>
      <button class="btn block" style="margin-top:8px" data-a="stravaBox">Importer depuis Strava</button>
      <label class="chk" style="margin-top:10px"><input type="checkbox" data-f="setWake" ${DB.settings.wake ? 'checked' : ''}> Garder l’écran allumé pendant les séances et chronos</label></div>
    ${gymsCard()}
    ${warmCard()}
    <div class="card"><h3>Matériel de la salle active${currentGym(p) ? ' (' + esc(currentGym(p).name) + ')' : ''}</h3><div class="row">${Object.entries(EQUIP_PRESETS).map(([k, v]) => `<button class="btn sm" data-a="equipPreset" data-v="${k}">${v.label}</button>`).join('')}</div>
      ${EQUIP.map(([k, l]) => `<label class="chk"><input type="checkbox" data-f="equip" data-k="${k}" ${p.equip.includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}
      <p class="tiny dim">Le changement s’applique au prochain programme. Pour l’actuel, remplace les exercices un par un dans l’onglet Programme.</p></div>
    <div class="card"><h3>Barre, disques et ballons</h3><div class="grid3"><label class="field"><span>Barre (kg)</span><input inputmode="decimal" data-pl="bar" value="${p.plates.bar}"></label><label class="field"><span>Pas haltères</span><input inputmode="decimal" data-pl="db" value="${p.plates.db}"></label><label class="field"><span>Pas machines</span><input inputmode="decimal" data-pl="machine" value="${p.plates.machine}"></label></div><label class="field"><span>Mes wall balls (kg)</span><input data-balls="wb" data-w="p" value="${ballList(p, 'wb').join(' ; ')}"></label><label class="field"><span>Mes médecine-balls (kg)</span><input data-balls="med" data-w="p" value="${ballList(p, 'med').join(' ; ')}"></label>
      <div class="row">${pl.map(x => `<label class="chip" style="cursor:pointer"><input type="checkbox" data-f="plate" data-k="${x}" ${p.plates.list.includes(x) ? 'checked' : ''} style="accent-color:var(--acc)"> ${fmt(x)}</label>`).join('')}</div></div>
    <div class="card"><h3>Sauvegarde et partage</h3>
      <p class="tiny dim">Tes données restent sur cet appareil, sans compte ni serveur. Exporte régulièrement un fichier de sauvegarde (dernière : ${DB.lastBackup ? new Date(DB.lastBackup).toLocaleDateString('fr-FR') : 'jamais'}).</p>
      <label class="field"><span>Me rappeler de sauvegarder</span><select data-bk="1">${[[7, 'Toutes les semaines'], [14, 'Toutes les 2 semaines'], [30, 'Tous les mois'], [0, 'Jamais']].map(([v, l]) => `<option value="${v}" ${(DB.settings.bkEvery ?? 14) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="grid2"><button class="btn" data-a="exportAll">Exporter tout</button><button class="btn" data-a="importPick" data-v="all">Importer</button>
      <button class="btn" data-a="exportProfile">Envoyer ce profil</button><button class="btn" data-a="importPick" data-v="profile">Recevoir un profil</button></div>
      <div class="row" style="margin-top:8px"><button class="btn sm ghost" data-a="pasteImport" data-v="all">Coller une sauvegarde</button><button class="btn sm ghost" data-a="pasteImport" data-v="profile">Coller un profil</button></div>
      <p class="tiny dim">« Envoyer ce profil » crée un fichier avec le programme et l’historique de ${esc(p.name)} : ton coaché l’ouvre dans sa propre appli PAO avec « Recevoir un profil », et il peut te renvoyer ses séances de la même façon.</p>
      <button class="btn block" style="margin-top:6px" data-a="printProgram" ${p.program ? '' : 'disabled'}>Imprimer / PDF du programme</button>
      <input type="file" id="fileIn" accept=".json,.txt,application/json,text/plain" style="display:none"></div>
    <div class="card"><h3>Installer l’appli</h3>${installHelp()}</div>
    <div class="card"><h3>Méthode et sources</h3>${methodHelp()}</div>
    <div class="card"><button class="btn danger block" data-a="delProfile">Supprimer le profil ${esc(p.name)}</button></div>
    <p class="tiny dim" style="text-align:center">PAO · Progress · Adapt · Overcome · v3.26</p></div>`;
}
function installHelp() {
  const hosted = /^https?:/.test(location.protocol);
  return `<p class="small muted">PAO fonctionne sans internet, sans compte et sans Claude. ${hosted ? 'Tu l’utilises depuis une adresse web : ajoute-la à ton écran d’accueil.' : 'Tu l’as ouverte comme fichier : pour l’installer proprement, héberge-la (gratuit).'}</p>
    <details class="data"><summary>iPhone (Safari)</summary><p class="small muted">Ouvre l’adresse de l’appli dans Safari → bouton Partager → « Sur l’écran d’accueil ». Elle s’ouvre ensuite en plein écran, comme une appli.</p></details>
    <details class="data"><summary>Android (Chrome)</summary><p class="small muted">Ouvre l’adresse dans Chrome → menu ⋮ → « Installer l’application » ou « Ajouter à l’écran d’accueil ».</p></details>
    <details class="data"><summary>Héberger gratuitement</summary><p class="small muted"><b>Netlify Drop</b> : va sur app.netlify.com/drop, glisse le dossier PAO (index.html, manifest, sw.js, icônes). Tu obtiens une adresse en https ; connecte-toi avec un compte gratuit pour qu’elle soit conservée.<br><b>GitHub Pages</b> : crée un dépôt, dépose les fichiers, puis Settings → Pages → branche main. Le fichier LISEZMOI du pack détaille les étapes.</p></details>
    <p class="tiny dim">Chaque appareil a ses propres données : utilise l’export / import pour passer de l’un à l’autre.</p>`;
}
function methodHelp() {
  const S = k => `<div class="src">${esc(SOURCES[k])}</div>`;
  return `<details class="data"><summary>Charges, reps et séries par objectif</summary><p class="small muted">Force : charges lourdes (≥ 80 % du 1RM, 1-6 reps), au moins 2 séances/semaine. Hypertrophie : large plage de charges efficace si les séries sont proches de l’échec, au moins 10 séries par muscle et par semaine. Puissance : 30-70 % du 1RM, vitesse maximale, séries × reps ≤ 24, mouvements haltérophiliques. Endurance musculaire : 40-60 % du 1RM, plus de 15 reps, repos courts.</p>${S('acsm2026')}${S('acsm2009')}${S('schoenfeld2021')}${S('schoenfeld2017')}${S('bazvalle2022')}</details>
    <details class="data"><summary>RPE, RIR et calcul des charges</summary><p class="small muted">Charge = 1RM estimé ÷ facteur(reps visées + reps en réserve). Après chaque série notée, PAO recalcule le 1RM du jour et ajuste les séries suivantes. Après la séance, le 1RM retenu = 60 % de la meilleure série fiable du jour + 40 % de la valeur précédente (choix de conception pour lisser les jours sans). Séries retenues : RPE ≥ 6 et reps + RIR ≤ 12, car l’estimation devient moins précise avec plus de reps (étude sur presse et développé). En séries longues, PAO ne calcule donc pas de 1RM : il reprend la charge de ta dernière séance, ajustée à tes reps et à ton RPE, avec une hausse de 10 % au plus. L’ACSM conseille 2 à 10 %.</p>${S('reynolds2006')}${S('acsm2009')}${S('zourdos2016')}${S('helms2016')}${S('epley')}${S('mayhew2008')}</details>
    <details class="data"><summary>Échauffement et disques</summary><p class="small muted">Avec une barre, les paliers d’échauffement sont des étapes du chargement : tu ajoutes des disques, tu n’en enlèves pas. Le palier vers 80 % compte le plus : chez 40 hommes entraînés, 6 reps à 80 % de la charge de travail (squat), ou 6 à 40 % puis 6 à 80 % (développé couché), ont mieux préparé que 6 reps à 40 % seules. Disques lourds à l’intérieur, petits au bout : c’est la règle en compétition (IPF). Les pourcentages exacts, les reps et la marge pour garder la même barre (environ 3 %) sont des choix de l’appli.</p>${S('ribeiro2020')}${S('ipf2026')}</details>
    <details class="data"><summary>Périodisation et décharge</summary><p class="small muted">Par phases (par défaut) : adaptation anatomique ou hypertrophie (8-12 reps) → hypertrophie fonctionnelle (5-8) → force (3-5) → force-vitesse (2-4 + plio et puissance), ou pic de force pour l’objectif force. Linéaire : les reps baissent sur tout le programme. Ondulatoire : une zone différente à chaque séance de la semaine. Dans les trois cas, la pliométrie n’arrive qu’après le premier tiers, d’abord à faible intensité (pogo, CMJ, réceptions), puis modérée (box jump, bonds latéraux), puis élevée (sauts unipodaux, bondissements, drop jumps). Décharge : environ 40 % de séries en moins et RPE −2, à la fréquence choisie.</p>${S('bompa2022')}${S('haff2016')}${S('suchomel2018')}${S('grgic2017')}${S('issurin2010')}${S('rogerson2024')}${S('acsm2026')}</details>
    <details class="data"><summary>Pliométrie et puissance</summary><p class="small muted">Volume en contacts au sol par séance : 50-80 (débutant), 80-100 (intermédiaire), 100-120 (avancé). PAO se place entre le minimum efficace (> 50 contacts, 2 séances/sem.) et les repères classiques, en restant prudent puisque la plio est ajoutée à une séance de musculation.</p>${S('potach')}${S('devillarreal')}</details>
    <details class="data"><summary>Course, natation et musculation</summary><p class="small muted">Programme « sport d’endurance » : l’unilatéral est un exercice principal (bulgare, step-up, presse à une jambe…), comme dans les protocoles de Rønnestad. Des accessoires ciblés (mollets, tibial, adducteurs, fléchisseurs de hanche, coiffe des rotateurs) se font pendant la récup des exercices lourds. La musculation lourde ou explosive améliore l’économie de course. L’interférence de l’endurance porte surtout sur la force explosive, davantage quand les deux sont dans la même séance ; la course interfère plus que le vélo dans l’ancienne méta-analyse.</p>${S('ronnestad2014')}${S('ronnestad2010')}${S('schumann2022')}${S('wilson2012')}</details>
    <details class="data"><summary>Variantes plus faciles des mouvements</summary><p class="small muted">Part du poids du corps à pousser : pompe classique 64 %, mains à 30 cm 55 %, sur les genoux 49 %, mains à 60 cm 41 %. Des pompes adaptées à une charge légère (à genoux par exemple) ont donné des gains de muscle et de force proches du développé couché à 40 % du max en 8 semaines, et progresser de variante en variante a augmenté la force en 4 semaines. Petites études, sur des hommes. Pour les autres mouvements, l’ordre des variantes est un choix de l’appli.</p>${S('ebben2011')}${S('kikuchi2017')}${S('kotarsky2018')}</details>
    <details class="data"><summary>Tractions : petites séries et négatives</summary><p class="small muted">Si ton max est trop loin des reps prévues, PAO donne plus de séries, chacune à la moitié de ton max environ, puis des négatives. S’arrêter avant l’échec a donné les mêmes gains de force qu’aller à l’échec en 11 semaines (42 hommes, développé couché et squat), mais moins de gains de reps au développé couché. Pour les négatives, 3 descentes de 5 s par série, 2 fois par semaine, faisaient partie d’un entraînement qui a augmenté la force en tractions en 5 semaines ; c’étaient des grimpeurs confirmés, avec du poids en plus et 6 séries. PAO en met 2, sans poids. Le nombre de séries et de reps est un choix de l’appli.</p>${S('izquierdo2006')}${S('vigouroux2024')}</details>
    <details class="data"><summary>HYROX, traîneau, cordes et Swiss ball</summary><p class="small muted">HYROX : sur une course simulée (11 amateurs), la course à pied a pris environ 51 min sur 86, et les plus rapides avaient surtout une meilleure VO2max et plus d’entraînement d’endurance. Les auteurs conseillent de garder beaucoup d’endurance, de courir aussi entre les stations et de limiter la musculation à ce qu’il faut pour les charges. Avant la course : volume réduit d’environ moitié pendant 2 semaines, intensité gardée. Le contenu semaine par semaine est un choix de l’appli.</p>${S('brandt2025')}${S('bosquet2007')}<p class="small muted">Pousser un traîneau lourd sollicite les quadriceps et ischios comme un squat, avec plus de mollets et moins de bas du dos. Au Swiss ball, le rollout et le pike sont les plus intenses pour les abdos. Aux cordes, les slams à deux bras activent le plus de muscles.</p>${S('maddigan2014')}${S('escamilla2010')}${S('salzgeber2019')}</details>
    <details class="data"><summary>Santé, seniors, bien-être, douleur</summary><p class="small muted">Seniors : 2-3 séries de 8-12 reps, départ léger, progression jusqu’à ~80 % du 1RM, puissance à 30-60 %, l’échec n’apporte rien de plus ; équilibre ajouté. Au moins 2 jours de renforcement par semaine pour tous (OMS). Bien-être : indice de Hooper. Douleur : modèle de Silbernagel (jusqu’à 5/10 toléré si elle redescend le lendemain), utilisé ici comme repère prudent. Charge globale : session-RPE de Foster (note de la séance × minutes). L’idéal est de noter environ 30 min après ; le lendemain reste fiable, 3 jours après non (jeunes sportifs, Scantlebury 2018).</p>${S('fragala2019')}${S('oms2020')}${S('hooper1995')}${S('silbernagel2007')}${S('foster2001')}${S('christen2016')}${S('scantlebury2018')}${S('acsmflex')}</details>
    <p class="tiny dim">Ce qui relève de la pratique de terrain et non d’une étude est signalé comme tel : échauffement spécifique par paliers, lissage du 1RM, comptage 0,5 pour un muscle secondaire, seuils du bien-être relatifs à ta moyenne.</p>`;
}

/* ================= SÉANCE ================= */
function buildSession(ti, light) {
  const p = P(), pr = p.program, wk = pr.plan[Math.min(pr.progress.week, pr.weeks) - 1], t = pr.templates[ti];
  const exercises = weekSlots(pr, wk, ti, p).map(sl => makeSessionEx(pr, wk, ti, sl, p, light));
  return { id: uid(), d: todayISO(), start: Date.now(), week: wk.w, ti, name: t.name, light: !!light, fromNext: ti === pr.progress.idx, exercises, notes: '' };
}
function makeSessionEx(pr, wk, ti, sl, p, light) {
  const ex = EX[sl.ex];
  const ps = prescribe(pr, wk, ti, sl, p, light);
  const sets = [];
  const wRoles = (DB.settings.warm && DB.settings.warm.roles) || ['main'];
  if (wRoles.includes(sl.role) && ps.kg && !isBW(ex) && !sl.fixed) warmupSets(ps.kg, ex, p, ps).forEach(w => sets.push({ type: 'warm', kg: w.kg, reps: w.reps, rpe: null, done: false }));
  for (let i = 0; i < ps.sets; i++) sets.push({ type: 'work', kg: ps.kg, reps: ps.rTarget, rpe: ps.rpe, done: false, tkg: ps.kg });
  return { ex: sl.ex, role: sl.role, presc: ps, sets, open: true, ss: !!sl.ss, fixed: sl.fixed || null, tempo: ps.tempo || '' };
}
function renderSession() {
  setTimeout(tickSession, 0);
  const el = $('#session');
  const s = DB.draft;
  if (!s || !UI.sessionOpen) { el.classList.remove('open'); el.innerHTML = ''; return; }
  el.classList.add('open');
  const p = P();
  const tdw = (p.wellness || []).find(x => x.d === todayISO());
  const flag = tdw && hooperFlag(p.wellness, tdw).flag;
  const work = s.exercises.reduce((a, e) => a + e.sets.filter(x => x.type === 'work').length, 0);
  const doneN = s.exercises.reduce((a, e) => a + e.sets.filter(x => x.type === 'work' && x.done).length, 0);
  el.innerHTML = `<div class="shead"><div class="wrap"><button class="btn sm ghost" data-a="sessionHide">↓ Réduire</button><div style="text-align:center"><b>${esc(s.name)}</b><div class="tiny dim">Semaine ${s.week} · ${doneN}/${work} séries</div></div><button class="btn sm ghost" data-a="sessionMenu">⋯</button></div>
    <div class="wrap schrono"><span class="clock ${s.pausedAt ? 'paused' : ''}" data-chrono>${hms(sessElapsed(s))}</span><button class="btn sm" data-a="sessPause">${s.pausedAt ? '▶ Reprendre' : '⏸ Pause'}</button></div>
    <div class="prog"><i style="width:${work ? doneN / work * 100 : 0}%"></i></div>
    <div class="wrap">${gearBar(s, p)}</div></div>
    <div class="wrap">
      ${flag && !s.light ? `<div class="alert warn"><span class="ic">!</span><div>Ton check-in indique une récupération moins bonne que d’habitude. <a href="#" data-a="sessionLight">Passer en séance allégée</a> (RPE −1, une série de moins).</div></div>` : ''}
      ${s.light ? '<div class="alert info"><span class="ic">i</span><div>Séance allégée activée.</div></div>' : ''}
      ${tdw && tdw.pain > 5 ? `<div class="alert bad"><span class="ic">!</span><div>Douleur ${tdw.pain}/10 ${tdw.zone ? '(' + esc(tdw.zone) + ')' : ''} : remplace les exercices qui la réveillent (menu ⋯ de l’exercice → Remplacer).</div></div>` : ''}
      ${s.notes && s.custom ? `<div class="alert info"><span class="ic">i</span><div>${esc(s.notes)}</div></div>` : ''}
      ${s.exercises.map((e, ei) => sessionExCard(e, ei, p)).join('')}
      <label class="field"><span>Notes de séance</span><textarea data-f="sNotes" placeholder="Sensations, technique, matériel…">${esc(s.notes)}</textarea></label>
    </div>
    <div class="sfoot"><div class="in"><button class="btn" data-a="timer" data-v="90">⏱ Repos</button><button class="btn primary" style="flex:1" data-a="finishSession">Terminer la séance</button></div></div>`;
}
function sessionExCard(e, ei, p) {
  const ex = EX[e.ex], ps = e.presc;
  const li = loadInfo(ex, p);
  const work = e.sets.filter(x => x.type === 'work');
  const allDone = work.length && work.every(x => x.done);
  const loadable = isLoadable(ex, p) && !ps.plyo;
  const unitLbl = ps.unit === 's' ? 'Sec.' : ps.unit === 'm' ? 'Mètres' : ps.plyo ? 'Contacts' : 'Reps';
  let wn = 0, rows = '';
  e.sets.forEach((st, si) => {
    const KIND = { D: 'Drop', RP: 'R-P', F: 'Échec' };
    const label = st.type === 'warm' ? 'É' : (st.type === 'drop' || st.type === 'rp') ? '↳' : `<button class="kbtn ${st.kind ? 'k' + st.kind : ''}" data-a="setKind" data-v="${ei}.${si}" aria-label="Type de série">${st.kind ? KIND[st.kind] : ++wn}</button>`;
    if (st.kind) ++wn;
    if (ps.plyo || (!loadable && ps.unit)) {
      const timed = ps.unit === 's' && !st.done;
      rows += `<div class="srow ${timed ? 'c4' : 'c3'} ${st.done ? 'done' : ''}"><span class="n">${label}</span><input inputmode="numeric" value="${st.reps ?? ''}" data-set="${ei}.${si}" data-k="reps" aria-label="${unitLbl}">${timed ? `<button class="ck go" data-a="workTimer" data-v="${ei}.${si}" aria-label="Lancer le chrono">▶</button>` : ''}<button class="ck" data-a="setDone" data-v="${ei}.${si}" aria-label="Valider">✓</button>${st.done ? '' : adjTxt(e, st)}</div>`;
    } else {
      rows += `<div class="srow ${st.type} ${st.done ? 'done' : ''}"><span class="n">${label}</span>
        ${loadable ? `<input inputmode="decimal" value="${st.kg ?? ''}" placeholder="${esc(li.head)}" data-set="${ei}.${si}" data-k="kg" aria-label="Charge">` : bwCell(e, st, ei, si)}
        <input inputmode="numeric" value="${st.reps ?? ''}" data-set="${ei}.${si}" data-k="reps" aria-label="Reps">
        ${st.type === 'warm' ? '<span class="tiny dim" style="text-align:center">échauf.</span>' : st.type === 'drop' ? '<span class="tiny" style="text-align:center;color:var(--c2)">dégressif</span>' : st.type === 'rp' ? '<span class="tiny" style="text-align:center;color:var(--c5)">rest-pause</span>' : `<select data-set="${ei}.${si}" data-k="rpe" aria-label="RPE"><option value="">RPE</option>${[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(x => `<option value="${x}" ${st.rpe === x ? 'selected' : ''}>${fmt(x)}</option>`).join('')}</select>`}
        <button class="ck" data-a="setDone" data-v="${ei}.${si}" aria-label="Valider">✓</button>
        ${st.done ? '' : adjTxt(e, st)}</div>`;
    }
  });
  const hdr = ps.plyo || (!loadable && ps.unit) ? `<div class="srow ${ps.unit === 's' ? 'c4' : 'c3'} hdr"><span>#</span><span>${unitLbl}</span><span></span>${ps.unit === 's' ? '<span></span>' : ''}</div>` : `<div class="srow hdr"><span>#</span><span>${loadable ? li.head : bwHead(e)}</span><span>${unitLbl}</span><span>RPE</span><span></span></div>`;
  const exs = DB.draft.exercises, blk = blockLabels(exs)[ei], ssl = blk.size > 1 ? blk.lab : '';
  const lp = lastPerf(e.ex, DB.draft.id);
  const lpTxt = lp ? `<div class="last">Dernière fois (${fdate(lp.d)}${lp.tempo ? ', tempo ' + tpTxt(lp.tempo) : ''}) : ${lp.sets.map(x => `${isBW(ex) ? bwShort(x.kg) : x.kg ? (li.n === 2 ? '2×' : '') + fmt(x.kg) + ' kg × ' : ''}${x.reps ?? '?'}${uTxt(ps)}${x.rpe ? ' @' + fmt(x.rpe) : ''}`).join(' · ')}</div>` : '';
  return `<div class="exc ${allDone ? 'alldone' : ''} ${ssl ? 'ssg' : ''}">${ssl && blk.a === ei ? ssHead(exs, blk, x => x.presc.rest) : ''}<div class="eh"><div data-a="exInfo" data-v="${e.ex}" style="cursor:pointer;flex:1"><div class="role ${e.role}">${blockBadge(blk)}${ROLE_L[e.role]}${ssl ? ' · ' + SS_NAME(blk.size).toLowerCase() + ' ' + blk.n : ''}${ps.tag ? ' · ' + esc(ps.tag) : ''}</div><h3>${esc(ex.n)}</h3><div class="tiny muted">${rxText(ps, e.ex, true).replace('<br>', ' · ')}</div>${loadable && li.long ? `<div class="unit">${esc(li.long)}</div>` : ''}${(p.exNotes || {})[e.ex] ? `<div class="exnote">📝 ${esc(p.exNotes[e.ex])}</div>` : ''}${ps.note ? `<div class="tiny dim tip">${esc(ps.note)}</div>` : ''}${lpTxt}</div>
    <button class="btn sm ghost" data-a="exMenu" data-v="${ei}">⋯</button></div>${lvBar(e, ei)}${rtChips(e, ei)}${bwBar(e, ei, p)}${ballBar(e, ei)}<div class="sets">${hdr}${rows}</div></div>`;
}
function setDone(ei, si) {
  const s = DB.draft, e = s.exercises[ei], st = e.sets[si], p = P(), ex = EX[e.ex];
  st.done = !st.done;
  if (st.done) st.tempo = e.tempo || ''; else delete st.tempo;
  if (st.done && (st.type === 'drop' || st.type === 'rp')) { startTimer(e.presc.rest); save(); renderSession(); return; }
  if (st.done && st.type === 'work' && st.kind) {
    if (st.kind === 'F') st.rpe = 10;
    const nxt = e.sets[si + 1];
    if (st.kind === 'D' && !(nxt && nxt.type === 'drop')) e.sets.splice(si + 1, 0, { type: 'drop', kg: st.kg ? barDrop(st.kg, e, ex, p) : null, reps: st.reps, rpe: null, done: false });
    if (st.kind === 'RP' && !(nxt && nxt.type === 'rp')) e.sets.splice(si + 1, 0, { type: 'rp', kg: st.kg, reps: Math.max(2, Math.round((st.reps || 6) / 3)), rpe: null, done: false });
    if (st.kind === 'D' || st.kind === 'RP') { toast(st.kind === 'D' ? 'Baisse la charge (~20 %) et enchaîne' : '15 s de pause puis quelques reps de plus'); if (st.kind === 'RP') startTimer(15); else stopTimer(); save(); renderSession(); return; }
  }
  if (st.done) {
    if (st.type === 'work') {
      const r0 = st.rpe; if (tonCoef(ex) || isBW(ex)) e.bwkg = bwKg(p) || e.bwkg;
      shortfall(e, st); adaptNext(e, si);
      if (st.rpe !== r0) toast(`RPE passé à ${fmt(st.rpe)} : tu visais ${st.trep} reps. Corrige-le si tu t’es arrêté avant.`);
      if (!isLoadable(ex, p) && !(st.kg) && e.bwMode !== 'assist' && st.reps > 0 && !e.presc.unit) {
        const b = p.best[e.ex];
        if (!b || st.reps > b.reps) { p.best[e.ex] = { reps: st.reps, d: s.d }; if (b) toast(`Record : ${st.reps} reps !`); }
      }
      const exs = s.exercises, [ga, gb] = groupOf(exs, ei);
      if (ga !== gb && ei < gb) {
        const nx = exs[ei + 1]; stopTimer(); toast(`Enchaîne ${blockLabels(exs)[ei + 1].lab} : ${EX[nx.ex].n}`);
        setTimeout(() => { const cards = document.querySelectorAll('#session .exc'); if (cards[ei + 1]) cards[ei + 1].scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
      } else if (ga !== gb) { const v = Math.max(...exs.slice(ga, gb + 1).map(x => x.presc.rest)); startTimer(v); TIMER.ref = exs.slice(ga, gb + 1).map(x => x.ex); TIMER.keep = v; }
      else { startTimer(e.presc.rest); TIMER.ref = [e.ex]; TIMER.keep = e.presc.rest; }
    } else startTimer(45);
  }
  save(); renderSession();
}
function finishSession() {
  const s = DB.draft;
  const fg = sessForgot(s), mins = Math.max(1, Math.round((fg ? s.lastEl : sessElapsed(s)) / 60000));
  UI.fin = { min: mins, srpe: null, end: fg ? s.lastAt : s.pausedAt || Date.now(), forgot: fg };
  openModal(`<h2>Fin de séance</h2><label class="field"><span>Durée (min)</span><input inputmode="numeric" data-f="finMin" value="${mins}"></label>${fg ? `<div class="alert info"><span class="ic">i</span><div>Dernière série validée ${lastTxt(s)}. La durée s’arrête là. Corrige-la si besoin.</div></div>` : ''}
    ${finRPE()}
    <button class="btn primary block" data-a="finSave">Enregistrer la séance</button><button class="btn ghost block" data-a="closeModal">Continuer la séance</button>`);
}
function finSave() {
  const p = P(), s = DB.draft;
  const done = s.exercises.some(e => e.sets.some(x => x.done));
  if (!done) { toast('Aucune série validée'); return; }
  s.min = UI.fin.min; s.srpe = UI.fin.srpe; s.end = UI.fin.end; if (UI.fin.forgot) s.mvAt = Date.now(); // mvAt : la séance reste à envoyer au coach
  delete s.lastAt; delete s.lastEl;
  const changes = updateE1FromSession(p, s);
  p.sessions.push(s); sortSessions(p);
  const pr = p.program;
  if (pr && s.fromNext) advanceProg(pr); else if (pr && s.ahead) markAhead(pr, s.ti);
  DB.draft = null; UI.sessionOpen = false; stopTimer(); wakeOff();
  save();
  openModal(`<h2>Séance enregistrée 💪</h2>${recapHTML(s, p)}
    ${changes.length ? `<h3>1RM estimés</h3><div class="list">${changes.map(c => `<div class="it"><span>${esc(EX[c.ex].n)}${c.pr ? ' <span class="chip acc">record</span>' : ''}</span><span>${c.prev ? fmt(c.prev) + ' → ' : ''}<b>${fmt(c.now)} kg${loadInfo(EX[c.ex], p).n === 2 ? '/haltère' : ''}</b></span></div>`).join('')}</div><p class="tiny dim">Les charges de tes prochaines séances sont recalculées à partir de ces valeurs.</p>` : ''}
    <button class="btn primary block" data-a="closeModal">OK</button>`);
  render();
}

/* ---------- Chrono ---------- */
let AUDIO = null;
function beep() {
  if (!DB.settings.sound) return;
  try {
    AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach(t => { const o = AUDIO.createOscillator(), g = AUDIO.createGain(); o.frequency.value = 880; o.connect(g); g.connect(AUDIO.destination); g.gain.setValueAtTime(0.25, AUDIO.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, AUDIO.currentTime + t + 0.2); o.start(AUDIO.currentTime + t); o.stop(AUDIO.currentTime + t + 0.21); });
  } catch (e) { /* audio indisponible */ }
}
function startTimer(sec, mode, onEnd) {
  try { AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)(); if (AUDIO.state === 'suspended') AUDIO.resume(); } catch (e) { }
  TIMER.ref = null; TIMER.mode = mode || 'rest'; TIMER.label = TIMER.mode === 'work' ? 'Effort' : 'Repos'; TIMER.onEnd = onEnd || null;
  TIMER.total = sec; TIMER.end = Date.now() + sec * 1000;
  $('#timerbar').classList.add('on');
  clearInterval(TIMER.iv); TIMER.iv = setInterval(tickTimer, 250); tickTimer();
}
function stopTimer() { clearInterval(TIMER.iv); TIMER.onEnd = null; $('#timerbar').classList.remove('on'); }
function tickTimer() {
  const left = Math.max(0, Math.round((TIMER.end - Date.now()) / 1000));
  const tb = $('#timerbar'); let bx = tb.querySelector('.box'); if (!bx || bx.dataset.m !== TIMER.mode) { tb.innerHTML = `<div class="in"><div class="box ${TIMER.mode}" data-m="${TIMER.mode}">${ringSvg(44)}<span class="tt"><span class="lbl"></span><span class="t" role="timer"></span></span><button class="btn sm" data-a="timerAdd" data-v="-15">−15</button><button class="btn sm" data-a="timerAdd" data-v="15">+15</button><button class="btn sm ghost" data-a="timerStop" aria-label="Arrêter">✕</button></div></div>`; bx = tb.querySelector('.box'); }
  bx.querySelector('.lbl').textContent = TIMER.label; bx.querySelector('.t').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; ringSet(bx, left);
  if (left <= 0) { clearInterval(TIMER.iv); beep(); if (DB.settings.vibrate && navigator.vibrate) navigator.vibrate([300, 150, 300]); const cb = TIMER.onEnd; TIMER.onEnd = null; if (cb) cb(); else setTimeout(() => { if (!TIMER.onEnd && TIMER.end <= Date.now()) stopTimer(); }, 2500); }
}

/* ---------- Modales exercice ---------- */
function exInfoHTML(id) {
  const e = EX[id], p = P();
  const c = currentE1(p, id);
  const sk = schemaFor(e);
  return `<h2>${esc(e.n)}</h2>${sk ? schemaSVG(sk) : ''}${(p.exNotes || {})[id] ? `<div class="exnote" style="margin:6px 0">📝 ${esc(p.exNotes[id])}</div>` : ''}<div class="row small" style="margin:6px 0">${[PATTERN_LABEL[e.p], ...e.m.map(m => MUSCLES[m])].map(x => `<span class="chip">${esc(x)}</span>`).join('')}${e.s.length ? `<span class="chip">+ ${e.s.map(m => MUSCLES[m]).join(', ')}</span>` : ''}</div>
    <h3 style="margin-top:10px">Consignes</h3><ul class="muted" style="padding-left:18px;margin:4px 0">${e.cues.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="small dim">Matériel : ${e.eq.length ? e.eq.map(o => o.map(k => (EQUIP.find(q => q[0] === k) || [k, k])[1]).join(' + ')).join(' ou ') : 'aucun'}${e.uni ? ' · unilatéral (séries par côté)' : ''}</p>
    ${isLoadable(e, p) ? `<p class="small"><b>Charge :</b> ${esc(loadInfo(e, p).long)}</p>` : ''}
    ${c ? `<p><span class="chip acc">1RM estimé : ${fmt(c)} kg${loadInfo(e, p).n === 2 ? ' par haltère' : ''}</span></p>` : ''}
    ${isLoadable(e, p) ? `<div class="grid3"><input inputmode="decimal" placeholder="1RM (kg)" id="manE1"><span></span><button class="btn sm" data-a="saveManE1" data-v="${id}">Fixer le 1RM</button></div>` : ''}
    <button class="btn block" style="margin-top:12px" data-a="closeModal">Fermer</button>`;
}
function swapCandidates(id, p, level) {
  const e = EX[id];
  const set = new Set([...e.alt, ...Object.values(EX).filter(x => x.p === e.p).map(x => x.id)]);
  set.delete(id);
  return [...set].filter(x => EX[x] && !EX[x].hidden && eqOK(EX[x], equipSet(p)) && EX[x].lvl <= (level || 3));
}

/* ---------- Export / import ---------- */
const FRAMED = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
function download(name, obj) {
  if (FRAMED) {
    UI.copyText = JSON.stringify(obj);
    openModal(`<h2>Exporter</h2><p class="small muted">Dans cet aperçu, le téléchargement est bloqué. Copie le contenu ci-dessous et colle-le dans une note ou un fichier « ${esc(name)} ». Dans la version installée, un vrai fichier est créé.</p><textarea readonly style="min-height:120px;font-size:.7rem">${esc(UI.copyText.slice(0, 4000))}${UI.copyText.length > 4000 ? '…' : ''}</textarea><button class="btn primary block" style="margin-top:8px" data-a="copyExport">Copier tout</button>`);
    return;
  }
  const blob = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' });
  const file = typeof File !== 'undefined' ? new File([blob], name, { type: 'application/json' }) : null;
  if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
    navigator.share({ files: [file], title: name }).catch(() => { });
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function handleImport(text, mode) {
  let data; try { data = JSON.parse(text); } catch (e) { toast('Fichier illisible'); return; }
  if (mode === 'all') {
    if (!data || !data.profiles) { toast('Ce n’est pas une sauvegarde PAO complète'); return; }
    confirmBox(`Remplacer toutes les données de cet appareil par la sauvegarde (${Object.keys(data.profiles).length} profil(s)) ?`, () => { DB = data; DB.settings = DB.settings || { sound: true, vibrate: true }; DB.customEx = DB.customEx || {}; DB.customSessions = DB.customSessions || []; registerCustomEx(); save(); render(); toast('Sauvegarde restaurée'); }, 'Remplacer');
  } else {
    const prof = data && data.type === 'pao-profile' ? data.profile : null;
    if (!prof || !prof.id) { toast('Ce n’est pas un profil PAO'); return; }
    Object.entries(data.customEx || {}).forEach(([id, c]) => { if (!DB.customEx[id]) DB.customEx[id] = c; }); registerCustomEx();
    if (DB.profiles[prof.id]) {
      confirmBox(`Le profil « ${esc(prof.name)} » existe déjà ici. Le remplacer par la version reçue ?`, () => { DB.profiles[prof.id] = prof; DB.active = prof.id; save(); render(); toast('Profil mis à jour'); }, 'Remplacer');
    } else { DB.profiles[prof.id] = prof; DB.active = prof.id; save(); render(); toast(`Profil « ${prof.name} » ajouté`); }
  }
}

/* ---------- Impression ---------- */
function printProgram() {
  const p = P(), pr = p.program; if (!pr) return;
  const g = GOALS[pr.goal];
  let h = `<h1>PAO — Programme de ${esc(p.name)}</h1><p>${esc(g.label)} · ${PERIODS[pr.periodization].label} · ${pr.weeks} semaines · ${pr.days} séances/semaine · créé le ${fdate(pr.createdAt)}</p>`;
  pr.plan.forEach((wk, wi) => {
    h += `<h2 ${wi && wi % 2 === 0 ? 'class="pb"' : ''}>Semaine ${wi + 1} — ${esc(wk.label)}</h2>`;
    pr.templates.forEach((t, ti) => {
      h += `<table><tr><th colspan="4">${esc(t.name)}</th></tr><tr><th>Exercice</th><th>Séries × reps</th><th>RPE</th><th>Charge</th></tr>`;
      const wsl = weekSlots(pr, wk, ti, p), BL = blockLabels(wsl);
      wsl.forEach((sl, k) => { const ps = prescribe(pr, wk, ti, sl, p), bl = BL[k]; h += `<tr><td><b>${bl.lab}</b>${bl.size > 1 && bl.a === k ? ` <i>(${SS_NAME(bl.size).toLowerCase()} : ${wsl.slice(bl.a, bl.b + 1).map((x, j) => bl.n + String.fromCharCode(65 + j)).join(' → ')} sans repos)</i>` : ''} ${esc(EX[sl.ex].n)}${ps.tempo ? ` (tempo ${tpTxt(ps.tempo)})` : ''}</td><td>${ps.sets} × ${ps.rMin}${ps.rMax !== ps.rMin ? '-' + ps.rMax : ''}${ps.unit ? ' ' + ps.unit : ''}</td><td>${ps.rpe ? fmt(ps.rpe) : ''}</td><td>${ps.kg ? esc(loadInfo(EX[sl.ex], p).fmt(ps.kg)) : ''}</td></tr>`; });
      h += `</table>`;
    });
  });
  h += `<p style="font-size:9pt">Charges calculées sur les 1RM estimés du ${fdate(todayISO())} ; elles s’ajustent dans l’appli selon le RPE réel.</p>`;
  $('#print').innerHTML = h;
  try { window.print(); } catch (e) { toast('Impression indisponible ici'); }
}

/* ================= ACTIONS ================= */
const A = {
  tab: el => { UI.tab = el.dataset.v; UI.tool = null; window.scrollTo(0, 0); render(); },
  tool: el => { UI.tab = 'tools'; UI.tool = el.dataset.v || null; window.scrollTo(0, 0); render(); },
  suivi: el => { UI.suivi = el.dataset.v; render(); },
  closeModal: () => closeModal(),
  confirmOk: () => { const cb = CONFIRM_CB; CONFIRM_CB = null; closeModal(); if (cb) cb(); },
  pchip: () => {
    const profs = Object.values(DB.profiles);
    openModal(`<h2>Changer de profil</h2><div class="list">${profs.map(x => `<div class="it"><b>${esc(x.name)}</b>${x.id === DB.active ? '<span class="chip acc">actif</span>' : `<button class="btn sm" data-a="switchProfile" data-v="${x.id}">Ouvrir</button>`}</div>`).join('')}</div><button class="btn block" style="margin-top:10px" data-a="addProfile">+ Nouveau profil / coaché</button>`);
  },
  switchProfile: el => { if (DB.draft) { toast('Termine ou abandonne la séance en cours d’abord'); return; } DB.active = el.dataset.v; UI.wiz = null; UI.progWeek = null; UI.ci = null; save(); closeModal(); render(); },
  addProfile: () => openModal(`<h2>Nouveau profil</h2><label class="field"><span>Nom du coaché</span><input id="npName" placeholder="Prénom Nom"></label><label class="chk"><input type="checkbox" id="npEquip" checked> Reprendre le matériel du profil actuel</label><button class="btn primary block" data-a="addProfileGo">Créer</button>`),
  addProfileGo: () => {
    if (DB.draft) { toast('Termine la séance en cours d’abord'); return; }
    const name = ($('#npName').value || '').trim() || 'Coaché';
    const np = newProfile(name);
    if ($('#npEquip').checked) { np.equip = P().equip.slice(); np.plates = JSON.parse(JSON.stringify(P().plates)); np.gymId = P().gymId; } else np.gymId = null;
    DB.profiles[np.id] = np; DB.active = np.id; UI.wiz = null; UI.progWeek = null; UI.ci = null; save(); closeModal(); UI.tab = 'prof'; render(); toast(`Profil « ${name} » créé`);
  },
  delProfile: () => {
    if (Object.keys(DB.profiles).length < 2) { toast('Il faut garder au moins un profil'); return; }
    confirmBox(`Supprimer définitivement le profil « ${esc(P().name)} » et tout son historique ? Exporte-le avant si besoin.`, () => { delete DB.profiles[DB.active]; DB.active = Object.keys(DB.profiles)[0]; DB.draft = null; save(); render(); toast('Profil supprimé'); }, 'Supprimer');
  },
  /* check-in */
  ci: el => { UI.ci[el.dataset.k] = +el.dataset.v; render(); },
  editCheckin: () => { UI.editCheckin = true; UI.ci = { ...(P().wellness.find(x => x.d === todayISO()) || {}) }; render(); },
  saveCheckin: () => {
    const p = P(), td = todayISO(); const c = UI.ci;
    p.wellness = (p.wellness || []).filter(x => x.d !== td);
    p.wellness.push({ d: td, sleep: c.sleep, stress: c.stress, fatigue: c.fatigue, doms: c.doms, pain: c.pain || 0, zone: c.pain ? (c.zone || '') : '' });
    p.wellness.sort((a, b) => a.d.localeCompare(b.d));
    UI.ci = null; UI.editCheckin = false; save(); render(); toast('Check-in enregistré');
  },
  /* cardio */
  logCardio: el => {
    const k = el.dataset.v;
    UI.cardio = { type: k, d: todayISO(), min: k === 'mobilite' ? 10 : '', dist: '', rpe: null, note: '' };
    openModal(`<h2>${CARDIO[k].l}</h2><div class="grid2"><label class="field"><span>Date</span><input type="date" data-f="cd" data-k="d" value="${todayISO()}"></label><label class="field"><span>Durée (min)</span><input inputmode="numeric" data-f="cd" data-k="min" value="${UI.cardio.min}"></label></div>
      ${k === 'course' || k === 'natation' || k === 'velo' ? `<label class="field"><span>Distance (km)</span><input inputmode="decimal" data-f="cd" data-k="dist"></label>` : ''}${hasDplus(k) ? `<label class="field"><span>Dénivelé positif, D+ (m), facultatif</span><input inputmode="numeric" data-f="cd" data-k="dplus"></label>` : ''}
      <div class="field"><span>RPE de la séance (0-10)</span><div class="scale s11">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<button data-a="cdRPE" data-v="${i}">${i}</button>`).join('')}</div><span class="tiny dim" id="cdRPEl"></span></div>
      <label class="field"><span>Note</span><input data-f="cd" data-k="note" placeholder="Fractionné, sortie longue, technique…"></label>
      <button class="btn primary block" data-a="saveCardio">Enregistrer</button>`);
  },
  cdRPE: el => { UI.cardio.rpe = +el.dataset.v; document.querySelectorAll('[data-a="cdRPE"]').forEach(b => b.classList.toggle('on', b === el)); $('#cdRPEl').textContent = FOSTER[UI.cardio.rpe]; },
  saveCardio: () => {
    const c = UI.cardio; const min = num(c.min);
    if (!min || c.rpe == null) { toast('Indique la durée et le RPE'); return; }
    P().cardio.push({ id: uid(), type: c.type, d: c.d || todayISO(), min, dist: num(c.dist), dplus: hasDplus(c.type) ? num(c.dplus) : null, rpe: c.rpe, note: c.note || '', end: (c.d || todayISO()) === todayISO() ? Date.now() : null });
    save(); closeModal(); render(); toast(`${CARDIO[c.type].l} enregistrée`);
  },
  delCardio: el => confirmBox('Supprimer cette activité ?', () => { const p = P(); p.cardio = p.cardio.filter(c => c.id !== el.dataset.v); save(); closeModal(); render(); }, 'Supprimer'),
  mobiDone: () => { P().cardio.push({ id: uid(), type: 'mobilite', d: todayISO(), min: 10, rpe: 2, note: 'Mobilité du jour' }); save(); toast('Mobilité enregistrée'); },
  mobiZone: el => { UI.mobiZone = el.dataset.v; render(); },
  /* programme */
  newProgram: () => { closeModal(); UI.tab = 'prog'; UI.wiz = defaultWiz(); render(); },
  wiz: el => { const k = el.dataset.k; let v = el.dataset.v; if (k === 'level') v = +v; UI.wiz[k] = v; render(); },
  wizDay: el => {
    const k = el.dataset.k, i = +el.dataset.v, w = UI.wiz;
    const arr = k === 'weekdays' ? w.weekdays : k === 'mobility' ? w.mobility : w.cardio[k];
    const idx = arr.indexOf(i); if (idx >= 0) arr.splice(idx, 1); else { if (k === 'weekdays' && arr.length >= 6) { toast('6 séances maximum'); return; } arr.push(i); arr.sort(); }
    render();
  },
  wizCancel: () => { UI.wiz = null; render(); },
  wizSport: el => { const w = UI.wiz; w.sports = w.sports || []; const i = w.sports.indexOf(el.dataset.v); if (i >= 0) { if (w.sports.length > 1) w.sports.splice(i, 1); } else w.sports.push(el.dataset.v); render(); },
  regenProgram: () => {
    const p = P(), old = p.program;
    const w = Object.assign(defaultWiz(), p.lastWiz || {}, { goal: old.goal, level: old.level, public: old.public, weekdays: old.weekdays && old.weekdays.length ? old.weekdays : (p.lastWiz || {}).weekdays || [0, 2, 4], duration: old.duration || 60, weeks: old.weeks, deloadEvery: old.deloadEvery, periodization: old.periodization });
    if (old.cardio) w.cardio = Object.assign({ course: [], natation: [], velo: [], hyrox: [] }, JSON.parse(JSON.stringify(old.cardio))); if (old.hyx) w.hyx = { ...old.hyx }; if (old.mobility) w.mobility = old.mobility.slice();
    UI.wiz = w; UI.tab = 'prog'; render(); window.scrollTo(0, 0); toast('Vérifie les réglages puis génère');
  },
  wizGo: () => {
    const p = P(), w = UI.wiz;
    const go = () => {
      const o = { ...w, days: w.weekdays.length };
      if (o.supersets == null) o.supersets = GOALS[o.goal].run ? undefined : false;
      if ((GOALS[o.goal].run || GOALS[o.goal].hyrox) && o.days > 3) { o.days = 3; }
      const prog = generateProgram(p, o);
      prog.weekdays = w.weekdays.slice(0, o.days === w.weekdays.length ? 7 : o.days);
      prog.cardio = JSON.parse(JSON.stringify(w.cardio)); prog.mobility = w.mobility.slice();
      archiveProgram(p); p.program = prog; p.lastWiz = JSON.parse(JSON.stringify(w)); p.info.level = w.level; p.info.public = w.public;
      UI.wiz = null; UI.progWeek = 0; save(); render(); window.scrollTo(0, 0); toast('Programme créé');
    };
    if (p.program && p.program.progress && (p.program.progress.week > 1 || p.program.progress.idx > 0)) confirmBox('Remplacer le programme en cours ? Ton historique et tes 1RM sont conservés.', go, 'Remplacer'); else go();
  },
  progWeek: el => { UI.progWeek = +el.dataset.v; render(); },
  progMenu: () => openModal(`<h2>Programme</h2><div class="opts">
      <button class="opt" data-a="printProgram"><b>Imprimer / PDF</b><small>Toutes les semaines, avec les charges actuelles</small></button>
      <button class="opt" data-a="copyProgram"><b>Copier vers un autre profil</b><small>Même structure pour un coaché (ses charges seront les siennes)</small></button>
      <button class="opt" data-a="setWeek"><b>Changer la semaine en cours</b><small>Actuellement : semaine ${P().program.progress.week}</small></button>
      <button class="opt" data-a="weekGoals"><b>Mes objectifs de la semaine</b><small>Nombre de séances et jours, tous sports</small></button>
      <button class="opt" data-a="vacNew"><b>🏖 Vacances ou semaine allégée</b><small>Moins de matériel ou moins de temps pendant quelques jours</small></button>
      <button class="opt" data-a="newProgram"><b>Nouveau programme</b><small>L’actuel est archivé s’il est commencé</small></button>
      <button class="opt" data-a="archives"><b>Programmes archivés</b><small>${(P().archives || []).length} gardé(s), à reprendre ou relancer</small></button>
      <button class="opt" data-a="delProgram"><b style="color:var(--bad)">Supprimer le programme</b></button></div>`),
  setWeek: () => { const pr = P().program; openModal(`<h2>Semaine en cours</h2><div class="weeks" style="flex-wrap:wrap">${pr.plan.map((w, i) => `<button data-a="setWeekGo" data-v="${i + 1}" class="${i + 1 === pr.progress.week ? 'on' : ''}">S${i + 1}</button>`).join('')}</div>`); },
  setWeekGo: el => { const pr = P().program; pr.progress.week = +el.dataset.v; pr.progress.idx = 0; delete pr.progress.ahead; UI.progWeek = pr.progress.week - 1; save(); closeModal(); render(); },
  delProgram: () => confirmBox('Supprimer le programme ? Il est gardé dans les archives et l’historique des séances est conservé.', () => { archiveProgram(P(), true); P().program = null; save(); render(); }, 'Supprimer'),
  copyProgram: () => {
    const others = Object.values(DB.profiles).filter(x => x.id !== DB.active);
    if (!others.length) { closeModal(); toast('Crée d’abord un autre profil'); return; }
    openModal(`<h2>Copier vers…</h2><div class="list">${others.map(x => `<div class="it"><b>${esc(x.name)}</b><button class="btn sm" data-a="copyProgramGo" data-v="${x.id}">Copier</button></div>`).join('')}</div>`);
  },
  copyProgramGo: el => {
    const src = P().program, dst = DB.profiles[el.dataset.v];
    const go = () => { const c = JSON.parse(JSON.stringify(src)); c.id = uid(); c.createdAt = todayISO(); c.progress = { week: 1, idx: 0 }; archiveProgram(dst); dst.program = c; rtApply(rtShare(src, P()), dst); save(); closeModal(); toast(`Programme copié vers ${dst.name}`); };
    if (dst.program) confirmBox(`${esc(dst.name)} a déjà un programme. Le remplacer ?`, go, 'Remplacer'); else go();
  },
  slotMenu: el => {
    const p = P(), pr = p.program, ti = +el.dataset.t, si = +el.dataset.s, sl = pr.templates[ti].slots[si];
    const cands = swapCandidates(sl.ex, p, pr.level);
    openModal(exInfoHTML(sl.ex).replace('<button class="btn block" style="margin-top:12px" data-a="closeModal">Fermer</button>', '') +
      `<h3 style="margin-top:14px">Remplacer dans le programme</h3>${sl.role === 'plyo' ? `<div class="list">${cands.map(c => `<div class="it"><span>${esc(EX[c].n)}</span><button class="btn sm" data-a="repGo" data-k="${ti}" data-i="${si}" data-b="" data-v="${c}">Choisir</button></div>`).join('')}</div>` : replHTML({ k: ti, i: si })}
      ${!sl.fixed && ['main', 'main2', 'sec', 'acc'].includes(sl.role) ? `<h3 style="margin-top:14px">Importance</h3><div class="seg">${['main', 'sec', 'acc'].map(r => `<button class="${sl.role === r || (r === 'main' && sl.role === 'main2') ? 'on' : ''}" data-a="slotRole" data-t="${ti}" data-s="${si}" data-v="${r === 'main' && EX[sl.ex].uni ? 'main2' : r}">${ROLE_L[r]}</button>`).join('')}</div><p class="tiny dim">Règle les séries, les reps, l’intensité et le repos.</p>` : ''}
      ${si < pr.templates[ti].slots.length - 1 ? `<button class="btn block" style="margin-top:10px" data-a="slotSS" data-t="${ti}" data-s="${si}">${sl.ss ? 'Délier la supersérie' : 'Supersérie avec l’exercice suivant'}</button>` : ''}
      <button class="btn danger block" style="margin-top:10px" data-a="removeSlot" data-t="${ti}" data-s="${si}">Retirer de la séance</button><button class="btn block" style="margin-top:8px" data-a="closeModal">Fermer</button>`);
  },
  swapSlot: el => { const pr = P().program; const sl = pr.templates[+el.dataset.t].slots[+el.dataset.s]; sl.ex = el.dataset.v; if (sl.role === 'plyo') sl.locked = true; save(); closeModal(); render(); toast('Exercice remplacé'); },
  removeSlot: el => { const pr = P().program; pr.templates[+el.dataset.t].slots.splice(+el.dataset.s, 1); save(); closeModal(); render(); },
  pickSession: () => { const pr = P().program; openModal(`<h2>Choisir une séance</h2><div class="opts">${pr.templates.map((t, ti) => `<button class="opt" data-a="startSession" data-v="${ti}"><b>${esc(t.name)}</b><small>${t.slots.map(s => EX[s.ex].n).slice(0, 4).join(', ')}…</small></button>`).join('')}<button class="opt" data-a="mgOpen"><b>Créer une séance par muscles</b><small>Choisis sur la carte, la durée et le format</small></button></div><p class="tiny dim">Seule la séance prévue fait avancer le programme.</p>`); },
  /* séance */
  startSession: el => {
    closeModal();
    if (DB.draft) { UI.sessionOpen = true; render(); toast('Une séance est déjà en cours'); return; }
    if (P().program.progress.week > P().program.weeks) { toast('Programme terminé : crée un nouveau programme'); return; }
    DB.draft = buildSession(+el.dataset.v, false); DB.draft.pausedTotal = 0; DB.draft.pausedAt = null; UI.sessionOpen = true; save(); render(); window.scrollTo(0, 0); wakeOn(); toast('Chrono lancé — bonne séance !');
  },
  resumeSession: () => { UI.sessionOpen = true; render(); wakeOn(); },
  sessionHide: () => { UI.sessionOpen = false; render(); },
  sessionLight: () => {
    const s = DB.draft, p = P(), { pr, wk } = sessCtx();
    s.light = true;
    s.exercises = s.exercises.map(e => { if (e.sets.some(x => x.done)) return e; const sl = { ex: e.ex, role: e.role, fixed: e.fixed, ss: e.ss }; return makeSessionEx(pr, wk, s.ti, sl, p, true); });
    save(); renderSession(); toast('Séance allégée');
  },
  sessionMenu: () => openModal(`<h2>Séance</h2><div class="opts"><button class="opt" data-a="org" data-v="draft"><b>Organiser la séance</b><small>Ordre, superséries, remplacements</small></button><button class="opt" data-a="addEx"><b>Ajouter un exercice</b></button><button class="opt" data-a="abandon"><b style="color:var(--bad)">Abandonner la séance</b><small>Rien n’est enregistré</small></button></div>`),
  abandon: () => confirmBox('Abandonner la séance sans l’enregistrer ?', () => { DB.draft = null; UI.sessionOpen = false; stopTimer(); wakeOff(); save(); render(); }, 'Abandonner'),
  addEx: () => { const p = P(); const ids = Object.values(EX).filter(e => !e.hidden && eqOK(e, equipSet(p))).sort((a, b) => a.n.localeCompare(b.n)); openModal(`<h2>Ajouter un exercice</h2><div class="list">${ids.map(e => `<div class="it"><span>${esc(e.n)}</span><button class="btn sm" data-a="addExGo" data-v="${e.id}">+</button></div>`).join('')}</div>`); },
  addExGo: el => { const p = P(), s = DB.draft, { pr, wk } = sessCtx(); const ex = EX[el.dataset.v]; const role = ex.t === 'plyo' ? 'plyo' : ex.t === 'power' ? 'power' : ex.t === 'core' ? 'core' : ['bal', 'cond'].includes(ex.t) ? ex.t : 'acc'; s.exercises.push(makeSessionEx(pr, wk, s.ti, { ex: ex.id, role }, p, s.light)); save(); closeModal(); renderSession(); },
  exMenu: el => {
    const ei = +el.dataset.v, e = DB.draft.exercises[ei], p = P();
    const cands = swapCandidates(e.ex, p, p.program ? p.program.level : 3);
    openModal(`<h2>${esc(EX[e.ex].n)}</h2><div class="row">${ei < DB.draft.exercises.length - 1 ? `<button class="btn sm" data-a="exSS" data-v="${ei}">${e.ss ? 'Délier la supersérie' : 'Supersérie avec le suivant'}</button>` : ''}${ei ? `<button class="btn sm" data-a="exMove" data-d="-1" data-v="${ei}">▲ Monter</button>` : ''}${ei < DB.draft.exercises.length - 1 ? `<button class="btn sm" data-a="exMove" data-d="1" data-v="${ei}">▼ Descendre</button>` : ''}<button class="btn sm" data-a="addSet" data-v="${ei}">+ Série</button><button class="btn sm" data-a="delSet" data-v="${ei}">− Série</button><button class="btn sm" data-a="exInfo" data-v="${e.ex}">Consignes</button>${e.presc.kg && loadType(EX[e.ex], p) === 'barre' ? `<button class="btn sm" data-a="platesFor" data-e="${ei}" data-v="${e.presc.kg}">Disques</button>` : ''}<button class="btn sm danger" data-a="delEx" data-v="${ei}">Retirer</button></div>
      <label class="field" style="margin-top:12px"><span>Note sur cet exercice (gardée pour les prochaines fois : réglage de machine, hauteur de banc, sensation…)</span><textarea data-exnote="${e.ex}">${esc((p.exNotes || {})[e.ex] || '')}</textarea></label>
      <p class="tiny dim">Astuce : touche le numéro d’une série pour en faire une série dégressive (drop set), un rest-pause ou une série à l’échec.</p>
      <h3 style="margin-top:14px">Remplacer (pour aujourd’hui)</h3>${replHTML({ k: 'draft', i: ei })}`);
  },
  addSet: el => { const e = DB.draft.exercises[+el.dataset.v]; const last = e.sets.filter(x => x.type === 'work').slice(-1)[0] || {}; e.sets.push({ type: 'work', kg: last.kg ?? e.presc.kg, reps: last.reps ?? e.presc.rTarget, rpe: e.presc.rpe, done: false }); save(); closeModal(); renderSession(); },
  delSet: el => { const e = DB.draft.exercises[+el.dataset.v]; const i = e.sets.map(x => !x.done).lastIndexOf(true); if (i >= 0) e.sets.splice(i, 1); save(); closeModal(); renderSession(); },
  delEx: el => { DB.draft.exercises.splice(+el.dataset.v, 1); save(); closeModal(); renderSession(); },
  swapEx: el => { const s = DB.draft, p = P(), { pr, wk } = sessCtx(); const ei = +el.dataset.e; const old = s.exercises[ei]; s.exercises[ei] = makeSessionEx(pr, wk, s.ti, { ex: el.dataset.v, role: old.role, fixed: old.fixed, ss: old.ss }, p, s.light); save(); closeModal(); renderSession(); },
  platesFor: el => { UI.plateKg = el.dataset.v; const r = platesFor(+el.dataset.v, P()); openModal(`<h2>${fmt(+el.dataset.v)} kg</h2><p>Par côté : <b>${r.side.map(fmt).join(' + ') || 'barre seule'}</b>${r.ok ? '' : ` (reste ${fmt(r.rest)} kg)`}</p><button class="btn block" data-a="closeModal">OK</button>`); },
  setDone: el => { const [ei, si] = el.dataset.v.split('.').map(Number); setDone(ei, si); },
  workTimer: el => {
    const [ei, si] = el.dataset.v.split('.').map(Number); const st = DB.draft.exercises[ei].sets[si];
    const sec = st.reps > 0 ? st.reps : (DB.draft.exercises[ei].presc.rMax || 30);
    let n = 3;
    const go = () => startTimer(sec, 'work', () => { if (DB.draft && !st.done) setDone(ei, si); });
    // décompte 3-2-1 pour se mettre en place
    TIMER.mode = 'work'; TIMER.label = 'Prêt'; TIMER.total = 3; TIMER.end = Date.now() + 3000; TIMER.onEnd = go;
    $('#timerbar').classList.add('on'); clearInterval(TIMER.iv); TIMER.iv = setInterval(tickTimer, 250); tickTimer();
  },
  sessPause: () => {
    const s = DB.draft; if (!s) return;
    if (s.pausedAt) { s.pausedTotal = (s.pausedTotal || 0) + (Date.now() - s.pausedAt); s.pausedAt = null; } else s.pausedAt = Date.now();
    save(); renderSession(); tickSession();
  },
  finishSession: () => finishSession(),
  finSave: () => finSave(),
  viewSession: el => {
    const s = P().sessions.find(x => x.id === el.dataset.v); if (!s) return;
    openModal(`<h2>${esc(s.name)}</h2><p class="small muted">${fdateL(s.d)} · ${s.min} min · RPE ${s.srpe ?? '?'}${s.light ? ' · allégée' : ''}</p>
      ${s.exercises.map(e => `<div style="margin:8px 0"><b>${esc(EX[e.ex] ? EX[e.ex].n : e.ex)}</b><div class="small muted">${e.sets.filter(x => x.done).map(x => `${x.type === 'warm' ? '(é) ' : ''}${x.kg ? (EX[e.ex] && loadInfo(EX[e.ex], P()).n === 2 ? '2×' : '') + fmt(x.kg) + ' kg × ' : ''}${x.reps}${x.rpe ? ' @' + fmt(x.rpe) : ''}`).join(' · ') || '—'}</div></div>`).join('')}
      ${s.notes ? `<p class="small">${esc(s.notes)}</p>` : ''}<div class="row"><button class="btn danger" data-a="delSession" data-v="${s.id}">Supprimer</button><button class="btn" style="flex:1" data-a="closeModal">Fermer</button></div>`);
  },
  delSession: el => confirmBox('Supprimer cette séance de l’historique ? (les 1RM déjà calculés restent)', () => { const p = P(); p.sessions = p.sessions.filter(s => s.id !== el.dataset.v); save(); render(); }, 'Supprimer'),
  exInfo: el => openModal(exInfoHTML(el.dataset.v) + lvInfo(el.dataset.v)),
  saveManE1: el => { const v = num($('#manE1').value); if (!v) return; pushE1(P(), el.dataset.v, v, 'manuel'); save(); closeModal(); render(); toast('1RM enregistré'); },
  /* chrono */
  timer: el => startTimer(+el.dataset.v),
  timerAdd: el => { TIMER.end += (+el.dataset.v) * 1000; TIMER.total = Math.max(1, TIMER.total + (+el.dataset.v)); tickTimer(); },
  timerStop: () => stopTimer(),
  pt: el => { const c = $('#cap-' + el.dataset.c); if (c) c.textContent = el.dataset.t; },
  /* tests */
  saveTest: el => {
    const id = el.dataset.v, g = k => document.querySelector(`[data-test="${id}"][data-k="${k}"]`).value;
    const kg = num(g('kg')), reps = num(g('reps')), rpe = num(g('rpe'));
    if (!kg || !reps) { toast('Charge et reps nécessaires'); return; }
    const v = e1rm(kg, reps, rpe); pushE1(P(), id, v, 'test'); save(); render(); toast(`1RM estimé : ${fmt(Math.round(v * 2) / 2)} kg`);
  },
  /* corps */
  saveBody: () => {
    const o = {}; document.querySelectorAll('[data-bf]').forEach(i => { o[i.dataset.bf] = i.dataset.bf === 'd' ? i.value : num(i.value); });
    if (!o.weight && !o.waist && !o.hips && !o.chest && !o.arm && !o.thigh) { toast('Entre au moins une mesure'); return; }
    o.d = o.d || todayISO(); const p = P(); p.body.push(o); p.body.sort((a, b) => a.d.localeCompare(b.d)); if (o.weight) p.info.bw = o.weight; save(); render(); toast('Mesure enregistrée');
  },
  delBody: el => { P().body.splice(+el.dataset.v, 1); save(); render(); },
  /* profil */
  equipPreset: el => { const p = P(); p.equip = EQUIP_PRESETS[el.dataset.v].items.slice(); const g = currentGym(p); if (g) g.equip = p.equip.slice(); save(); render(); },
  exportAll: el => { DB.lastBackup = Date.now(); save(); download(`PAO-sauvegarde-${todayISO()}.json`, DB); render(); },
  exportProfile: () => { const p = P(); download(`PAO-profil-${p.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-')}-${todayISO()}.json`, { type: 'pao-profile', v: 1, exported: todayISO(), profile: p, customEx: DB.customEx }); },
  importPick: el => { const f = $('#fileIn'); f.dataset.mode = el.dataset.v; f.value = ''; f.click(); },
  printProgram: () => { closeModal(); if (FRAMED) { toast('Impression bloquée dans l’aperçu : utilise la version installée'); return; } printProgram(); },
  copyExport: () => { navigator.clipboard.writeText(UI.copyText).then(() => toast('Copié'), () => toast('Copie refusée par le navigateur')); },
  pasteImport: el => openModal(`<h2>Importer en collant</h2><p class="small muted">Colle ici le contenu d’un export PAO.</p><textarea id="pasteBox" style="min-height:140px"></textarea><button class="btn primary block" style="margin-top:8px" data-a="pasteGo" data-v="${el.dataset.v}">Importer</button>`),
  pasteGo: el => { const t = $('#pasteBox').value; closeModal(); handleImport(t, el.dataset.v); },
};

/* ---------- Champs ---------- */
function onField(el) {
  const f = el.dataset.f;
  if (el.dataset.set) {
    const [ei, si] = el.dataset.set.split('.').map(Number); const st = DB.draft.exercises[ei].sets[si];
    const v = num(el.value); st[el.dataset.k] = v; if (el.dataset.k === 'kg') st.edited = true; save(); return;
  }
  if (el.dataset.pf) {
    const p = P(); const path = el.dataset.pf.split('.');
    let v = el.value; if (path[1] === 'level') v = +v;
    if (path.length === 1) p[path[0]] = v.trim() || p[path[0]]; else p[path[0]][path[1]] = v;
    save(); if (el.tagName === 'SELECT' || path[0] === 'name') setTimeout(render, 0); return;
  }
  if (el.dataset.pl) { const v = num(el.value); if (v) { P().plates[el.dataset.pl] = v; save(); } return; }
  if (el.dataset.test || el.dataset.bf) return;
  switch (f) {
    case 'ciZone': UI.ci.zone = el.value; break;
    case 'wizNum': UI.wiz[el.dataset.k] = +el.value; setTimeout(render, 0); break;
    case 'wizChk': UI.wiz[el.dataset.k] = el.checked; break;
    case 'suiviEx': UI.suiviEx = el.value; setTimeout(render, 0); break;
    case 'rm': UI.rm[el.dataset.k] = el.value; renderKeepFocus(); break;
    case 'plateKg': UI.plateKg = el.value; renderKeepFocus(); break;
    case 'libQ': UI.libQ = el.value; renderKeepFocus(); break;
    case 'libP': UI.libP = el.value; setTimeout(render, 0); break;
    case 'equip': { const p = P(); const k = el.dataset.k; p.equip = p.equip.filter(x => x !== k); if (el.checked) p.equip.push(k); const g = currentGym(p); if (g) g.equip = p.equip.slice(); save(); break; }
    case 'plate': { const p = P(); const k = +el.dataset.k; p.plates.list = p.plates.list.filter(x => x !== k); if (el.checked) p.plates.list.push(k); p.plates.list.sort((a, b) => b - a); if (!p.plates.list.length) p.plates.list = [1.25]; save(); break; }
    case 'setSound': DB.settings.sound = el.checked; save(); break;
    case 'setVib': DB.settings.vibrate = el.checked; save(); break;
    case 'setWake': DB.settings.wake = el.checked; save(); if (!el.checked) wakeOff(); break;
    case 'sNotes': DB.draft.notes = el.value; save(); break;
    case 'finMin': UI.fin.min = num(el.value) || UI.fin.min; break;
    case 'finRPE': UI.fin.srpe = +el.value; break;
    case 'cd': UI.cardio[el.dataset.k] = el.value; break;
  }
}
function renderKeepFocus() {
  const a = document.activeElement; const key = a && (a.dataset.f + '|' + (a.dataset.k || ''));
  const pos = a && a.selectionStart;
  render();
  if (key) { const n = [...document.querySelectorAll('[data-f]')].find(x => (x.dataset.f + '|' + (x.dataset.k || '')) === key); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } } }
}

/* ---------- Démarrage ---------- */
function init() {
  load();
  $('#tabs').innerHTML = `<div class="in">${[['home', 'Accueil'], ['prog', 'Programme'], ['suivi', 'Suivi'], ['tools', 'Outils'], ['prof', 'Profil']].map(([k, l]) => `<button data-a="tab" data-v="${k}" data-tab="${k}">${ICON[k]}<span>${l}</span></button>`).join('')}</div>`;
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a]');
    if (!el) { if (e.target.id === 'modal') closeModal(); return; }
    const a = el.dataset.a;
    if (A[a]) { if (el.tagName === 'A') e.preventDefault(); A[a](el, e); }
  });
  document.addEventListener('change', e => { const el = e.target; if (el.id === 'fileIn') { const f = el.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => handleImport(r.result, el.dataset.mode); r.readAsText(f); return; } if (['rm', 'plateKg', 'libQ', 'ciZone', 'sNotes', 'cd', 'finMin'].includes(el.dataset.f)) return; if (el.dataset.f || el.dataset.set || el.dataset.pf || el.dataset.pl) onField(el); });
  document.addEventListener('input', e => { const el = e.target; if (['rm', 'plateKg', 'libQ', 'ciZone', 'sNotes', 'cd', 'finMin'].includes(el.dataset.f) || el.dataset.set) onField(el); if (el.dataset.f === 'wizNum') { const s = el.closest('.field').querySelector('b'); if (s) s.textContent = el.dataset.k === 'duration' ? el.value + ' min' : el.dataset.k === 'weeks' ? el.value + ' semaines' : (+el.value ? 'toutes les ' + el.value + ' semaines' : 'aucune'); } });
  $('#pchip').addEventListener('click', () => A.pchip());
  if (DB.draft) UI.sessionOpen = false;
  render();
  setInterval(tickSession, 1000); tickSession();
  if (/^#r=/.test(location.hash)) { const code = location.hash.slice(3); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } setTimeout(() => receiveCode(code), 300); }
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    fetch('sw.js', { method: 'HEAD' }).then(r => { if (r.ok) navigator.serviceWorker.register('sw.js').catch(() => { }); }).catch(() => { });
  }
}
document.addEventListener('DOMContentLoaded', init);
