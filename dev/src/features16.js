/* PAO v3.1 — envoi des progrès au coach (fichier partagé, fusion chez le coach) et poids du corps compté par exercice */
'use strict';

/* ================= Côté coaché : préparer l’envoi ================= */
const SYNC_DAYS = 120; // on renvoie toujours les 4 derniers mois : un envoi raté se rattrape au suivant
/* sans accord, rien de ce qui parle de santé, de poids ou de notes ne part */
function syncPayload(p, opt) {
  const from = addDaysISO(todayISO(), -SYNC_DAYS), o = opt || {};
  const strip = (x, no) => JSON.parse(JSON.stringify(x, (k, v) => no.test(k) ? undefined : v));
  const no = new RegExp('^(' + ['pausedAt', 'pausedTotal', 'scrollTop', ...(o.notes ? [] : ['notes?', 'desc']), ...(o.weight ? [] : ['bwkg', 'bwLow', 'bwOver']), ...(o.health ? [] : ['pain', 'zone', 'hr', 'fc', 'hrAvg'])].join('|') + ')$');
  const mine = l => strip((l || []).filter(x => x.d >= from), no);
  const e1 = {}, best = {};
  /* le 1RM de tractions, dips et pompes contient le poids du corps : il ne part qu’avec le poids */
  Object.keys(p.e1rm || {}).forEach(id => { if (o.weight || !BW_RM[id]) e1[id] = p.e1rm[id].slice(-60); });
  Object.keys(p.best || {}).forEach(id => { best[id] = p.best[id]; });
  const d = { type: 'pao-sync', v: 1, at: Date.now(), from: p.id, name: p.name, sessions: mine(p.sessions), cardio: mine(p.cardio), e1rm: e1, best, vacs: strip(p.vacs || [], /^notes?$/), program: p.program ? strip(p.program, /^notes?$/) : null, customEx: {} };
  const used = JSON.stringify([d.sessions, d.program]);
  Object.entries(DB.customEx || {}).forEach(([id, c]) => { if (used.includes(`"${id}"`)) d.customEx[id] = c; });
  if (o.weight) { d.bw = num(p.info.bw) || null; d.body = (p.body || []).filter(x => x.weight).slice(-60).map(x => ({ d: x.d, weight: x.weight })); }
  if (o.health) { d.wellness = strip((p.wellness || []).filter(x => x.d >= from), /^-$/); d.tests = p.tests || []; }
  return d;
}
const syncTodo = p => { const t = (p.coach && p.coach.sent) || 0, a = [...(p.sessions || []), ...(p.cardio || [])]; return a.filter(x => Math.max(x.end || Date.parse(x.d + 'T12:00'), x.mvAt || 0) > t).length; };
function syncAsk() {
  const o = (P().coach || {}).opt || {};
  openModal(`<h2>Envoyer à mon coach</h2><p class="small">Partent toujours : ton prénom affiché, tes séances et activités des 4 derniers mois, tes 1RM, ton niveau, ton programme et tes vacances.</p>
    <p class="small"><b>En plus, seulement si tu coches :</b></p>
    <label class="chk"><input type="checkbox" id="syH" ${o.health ? 'checked' : ''}> Forme, douleurs et tests</label>
    <label class="chk"><input type="checkbox" id="syW" ${o.weight ? 'checked' : ''}> Poids de corps (sans lui, ton coach ne voit ni ton tonnage au poids du corps, ni ton 1RM aux tractions, dips et pompes)</label>
    <label class="chk"><input type="checkbox" id="syN" ${o.notes ? 'checked' : ''}> Mes notes</label>
    <p class="tiny dim">Le fichier va seulement à la personne que tu choisis, par l’appli que tu choisis. PAO ne garde rien en ligne. Le fichier n’est pas chiffré : envoie-le à ton coach, pas dans un groupe. Tu peux changer ces choix dans Profil → Mon coach.</p>
    <button class="btn primary block" data-a="syncOK">Envoyer</button><button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Annuler</button>`);
}
/* .txt et non .json : Chrome refuse de partager les fichiers .json (liste des types permis, MDN) */
function syncSend() {
  const p = P(), d = syncPayload(p, p.coach.opt), at = d.at, name = `PAO-${p.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-') || 'seances'}-${todayISO()}.txt`, txt = JSON.stringify(d);
  const ok = () => { p.coach.sent = at; save(); render(); toast('Envoi préparé pour ton coach'); };
  const file = new File([txt], name, { type: 'text/plain' });
  if (!FRAMED && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).then(ok, e => { if (e && e.name !== 'AbortError') toast('Partage refusé par le téléphone'); }); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  ok(); toast('Fichier enregistré : envoie-le à ton coach');
}
const syncBtn = p => { const n = syncTodo(p); return `<button class="btn block" data-a="syncGo">📤 Envoyer à mon coach${n ? ` (${n} nouveau${n > 1 ? 'x' : ''})` : ''}</button>`; };

/* ================= Côté coach : recevoir et fusionner ================= */
/* le fichier vient d’un autre téléphone : on retire tout ce qui pourrait être interprété comme du code */
function syncClean(x, depth) {
  if ((depth || 0) > 12) return null;
  if (typeof x === 'string') return x.slice(0, 4000).replace(/[<>"`]/g, '');
  if (typeof x === 'number') return isFinite(x) ? x : null;
  if (Array.isArray(x)) return x.slice(0, 5000).map(y => syncClean(y, (depth || 0) + 1));
  if (x && typeof x === 'object') { const o = {}; Object.keys(x).forEach(k => { if (/^[\w-]{1,60}$/.test(k) && !['__proto__', 'constructor', 'prototype'].includes(k)) o[k] = syncClean(x[k], (depth || 0) + 1); }); return o; }
  return typeof x === 'boolean' ? x : null;
}
const isDay = d => /^\d{4}-\d\d-\d\d$/.test(d), okId = id => /^[\w-]{1,60}$/.test(id);
const progSig = pr => JSON.stringify({ ...pr, progress: 0 });
function syncRead(text) {
  let d; try { d = syncClean(JSON.parse(text)); } catch (e) { return null; }
  if (!d || d.type !== 'pao-sync' || !okId(d.from)) return null;
  const arr = l => (Array.isArray(l) ? l : []).filter(x => x && isDay(x.d));
  d.customEx = d.customEx || {}; d.name = String(d.name || 'Coaché').slice(0, 40);
  const known = id => EX[id] || d.customEx[id];
  d.sessions = arr(d.sessions).filter(s => okId(s.id) && Array.isArray(s.exercises)).map(s => ({ ...s, name: String(s.name || 'Séance'), exercises: s.exercises.filter(e => e && known(e.ex) && Array.isArray(e.sets)).map(e => ({ ...e, presc: e.presc || {}, sets: e.sets.filter(Boolean) })) }));
  d.cardio = arr(d.cardio).filter(c => okId(c.id)); d.wellness = arr(d.wellness); d.tests = arr(d.tests).filter(t => okId(t.id)); d.body = arr(d.body);
  if (d.program && !(Array.isArray(d.program.templates) && Array.isArray(d.program.plan) && d.program.progress && GOALS[d.program.goal] && d.program.templates.every(t => t && Array.isArray(t.slots) && t.slots.every(s => s && known(s.ex))))) d.program = null;
  return d;
}
const syncTarget = d => Object.values(DB.profiles).find(x => x.id === d.from || (x.syncFrom || []).includes(d.from));
function syncMerge(p, d) {
  const r = { n: 0, c: 0, pr: [], prog: '' };
  Object.entries(d.customEx).forEach(([id, c]) => { if (!DB.customEx[id] && c && c.n) DB.customEx[id] = c; }); registerCustomEx();
  const by = (k, l) => { const m = new Map((p[k] || []).map(x => [x.id, x])); let n = 0; l.forEach(x => { if (!m.has(x.id)) n++; m.set(x.id, { ...(m.get(x.id) || {}), ...x }); }); p[k] = [...m.values()].sort((a, b) => a.d.localeCompare(b.d) || (a.end || 0) - (b.end || 0)); return n; };
  r.n = by('sessions', d.sessions); sortSessions(p); r.c = by('cardio', d.cardio); by('tests', d.tests);
  const day = (k, l) => { const m = new Map((p[k] || []).map(x => [x.d, x])); l.forEach(x => m.set(x.d, x)); p[k] = [...m.values()].sort((a, b) => a.d.localeCompare(b.d)); };
  day('wellness', d.wellness); day('body', d.body); if (num(d.bw)) p.info.bw = num(d.bw);
  p.e1rm = p.e1rm || {};
  Object.entries(d.e1rm || {}).forEach(([id, l]) => {
    if (!EX[id] || !Array.isArray(l)) return; const old = p.e1rm[id] || [], top = old.reduce((a, x) => Math.max(a, x.v), 0), seen = new Set(old.map(x => x.d + x.v));
    const add = l.filter(x => x && isDay(x.d) && x.v > 0 && !seen.has(x.d + x.v)); if (!add.length) return;
    p.e1rm[id] = [...old, ...add].sort((a, b) => a.d.localeCompare(b.d)); const hi = Math.max(...add.map(x => x.v)); if (top && hi > top) r.pr.push([id, top, hi]);
  });
  p.best = p.best || {}; Object.entries(d.best || {}).forEach(([id, b]) => { if (EX[id] && b && b.reps > ((p.best[id] || {}).reps || 0)) p.best[id] = b; });
  if (Array.isArray(d.vacs)) p.vacs = d.vacs;
  /* programme : le sien remplace le tien, sauf si tu as modifié le tien depuis */
  if (d.program) {
    const mine = p.program, his = d.program, sigT = x => JSON.stringify([x.goal, x.weeks, x.templates.map(t => t.slots.map(s => s.ex))]), clean = !!mine && p.syncSig === progSig(mine);
    const keep = msg => { if (mine.weeks === his.weeks && mine.templates.length === his.templates.length) mine.progress = his.progress; r.prog = msg; };
    const take = () => { p.program = his; p.syncSig = progSig(his); };
    if (!mine) take();
    else if (mine.id === his.id) { if ((his.rev || 0) < (mine.rev || 0)) keep('Il n’a pas encore ouvert ta dernière mise à jour du programme.'); else if (clean || !p.syncSig) take(); else keep('Tu as modifié son programme ici : ta version est gardée. Pense à lui envoyer la mise à jour.'); }
    else if (sigT(mine) === sigT(his) || (clean && !mine.rev) || (p.progSent && Date.parse(his.createdAt + 'T23:59') > p.progSent && clean)) take();
    else keep('Son programme est différent du tien : ta version est gardée.');
  }
  if (p.id !== d.from) p.syncFrom = [...new Set([...(p.syncFrom || []), d.from])];
  p.syncAt = d.at; save(); return r;
}
function syncDone(p, r) {
  const L = p.sessions.slice(-Math.max(1, Math.min(4, r.n))).reverse(), w = (p.wellness || []).slice(-1)[0];
  openModal(`<h2>${esc(p.name)} : ${r.n ? `${r.n} nouvelle${r.n > 1 ? 's' : ''} séance${r.n > 1 ? 's' : ''}` : 'rien de nouveau en séances'}</h2>
    ${r.c ? `<p class="small">+ ${r.c} activité${r.c > 1 ? 's' : ''} (course, vélo, natation…)</p>` : ''}
    ${r.n ? `<div class="list">${L.map(s => `<div class="it"><span><b>${esc(s.name)}</b><span class="tiny dim" style="display:block">${fdate(s.d)} · ${num(s.min) || '?'} min</span></span><span class="chip">RPE ${num(s.srpe) || '?'}</span></div>`).join('')}</div>` : ''}
    ${r.pr.length ? `<h3>1RM en hausse</h3><p class="small">${r.pr.slice(0, 6).map(([id, a, b]) => `${esc(EX[id].n)} : ${fmt(a)} → <b>${fmt(b)} kg</b>`).join('<br>')}</p>` : ''}
    ${w && w.pain > 5 && w.d >= addDaysISO(todayISO(), -7) ? `<div class="alert warn"><span class="ic">!</span><div>Douleur notée ${num(w.pain)}/10${w.zone ? ' : ' + esc(w.zone) : ''} (${fdate(w.d)})</div></div>` : ''}
    ${r.prog ? `<p class="small muted">${r.prog}</p>` : ''}
    <button class="btn primary block" style="margin-top:10px" data-a="${p.id === DB.active ? 'closeModal' : 'syncOpen'}" data-v="${p.id}">${p.id === DB.active ? 'OK' : 'Ouvrir sa fiche'}</button>${p.id === DB.active ? '' : '<button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Rester ici</button>'}`);
}
function syncReceive(text) {
  const d = syncRead(text); if (!d) return false;
  if (d.from === DB.active && P().coach && P().coach.sent >= d.at) { openModal('<h2>C’est ton propre envoi</h2><p class="small">Ce fichier vient de ce profil. C’est ton coach qui doit l’ouvrir dans son PAO.</p><button class="btn block" data-a="closeModal">Fermer</button>'); return true; }
  const p = syncTarget(d);
  if (p) { const r = syncMerge(p, d); render(); syncDone(p, r); return true; }
  UI.sync = d; const same = x => flatTxt(x.name) === flatTxt(d.name) ? 0 : 1;
  openModal(`<h2>Premier envoi de ${esc(d.name)}</h2><p class="small muted">${d.sessions.length} séance${d.sessions.length > 1 ? 's' : ''} reçue${d.sessions.length > 1 ? 's' : ''}. À quelle fiche les rattacher ? PAO s’en souviendra pour les prochains envois.</p>
    <div class="opts"><button class="opt" data-a="syncTo" data-v="new"><b>Créer la fiche « ${esc(d.name)} »</b></button>${Object.values(DB.profiles).sort((a, b) => same(a) - same(b)).map(x => `<button class="opt" data-a="syncTo" data-v="${x.id}"><b>${esc(x.name)}</b><small>${(x.sessions || []).length} séance(s) déjà ici</small></button>`).join('')}</div><button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Annuler</button>`);
  return true;
}
handleImport = (base => function (text, mode) { if (mode === 'sync' || /"type":\s*"pao-sync"/.test(text.slice(0, 200))) { if (!syncReceive(text)) toast('Ce n’est pas un envoi de coaché PAO'); return; } return base(text, mode); })(handleImport);
/* fichier reçu par « Partager → PAO » (Android) : déposé par le service worker */
async function syncInbox() {
  if (!/[?&]recu=1/.test(location.search)) return;
  try { history.replaceState(null, '', location.pathname); const c = await caches.open('pao-in'), m = await c.match('recu'); if (!m) return; const t = await m.text(); await c.delete('recu'); handleImport(t, /"type":\s*"pao-profile"/.test(t) ? 'profile' : 'sync'); } catch (e) { toast('Fichier reçu illisible'); }
}
document.addEventListener('DOMContentLoaded', () => setTimeout(syncInbox, 200));

/* ================= Où ça apparaît ================= */
finSave = (base => function () { base(); const p = P(), s = $('#modal .sheet'); if (p.coach && p.coach.on && s && /Séance enregistrée/.test(s.textContent)) s.insertAdjacentHTML('beforeend', `<div style="margin-top:8px">${syncBtn(p)}</div>`); })(finSave);
const coachCard = p => `<div class="card"><h2>Mon coach</h2><label class="chk"><input type="checkbox" data-sync="1" ${p.coach && p.coach.on ? 'checked' : ''}> J’envoie mes séances à un coach</label>${p.coach && p.coach.on ? `${syncBtn(p)}<p class="tiny dim">${p.coach.sent ? 'Dernier envoi : ' + new Date(p.coach.sent).toLocaleDateString('fr-FR') : 'Aucun envoi pour l’instant'}</p>${p.coach.opt ? '<button class="btn sm" data-a="syncAsk">Changer ce qui est envoyé</button>' : ''}` : '<p class="small muted">Un bouton « Envoyer à mon coach » apparaîtra à la fin de chaque séance.</p>'}</div>`;
const bwCard = () => `<div class="card"><h2>Poids du corps dans le tonnage</h2><p class="small muted">Sauts, squats, pompes, abdos… : chaque exercice compte une part de ton poids.</p><label class="chk"><input type="checkbox" data-bwadd="1" ${DB.settings.bwAdd ? 'checked' : ''}> Ajouter aussi mon corps (88 %) aux squats, fentes, step-ups et wall balls chargés</label><button class="btn sm" data-a="bwTable">Voir la part de chaque exercice</button></div>`;
render = (base => function () {
  base(); const w = $('#view .wrap'), p = P(); if (!w || !p) return;
  if (UI.tab === 'home' && p.coach && p.coach.on && !DB.draft && syncTodo(p)) w.insertAdjacentHTML('beforeend', `<div class="card" id="syncHome"><div class="small muted" style="margin-bottom:6px">Ton coach n’a pas encore tes dernières séances.</div>${syncBtn(p)}</div>`);
})(render);
PROF_G[1][3] = /Niveaux et|^Repos et tempo|^Échauffement|^Poids du corps dans/; PROF_G[1][2] = 'Pompes genoux, repos, tempo, poids du corps';
PROF_G.splice(1, 0, ['coach', 'Mon coach', 'Lui envoyer mes séances et mes progrès', /^Mon coach/]);
tidyProf = (base => function (w) {
  const cards = [...w.children].filter(c => c.classList.contains('card')), last = cards[cards.length - 1]; if (last) last.insertAdjacentHTML('beforebegin', coachCard(P()) + bwCard());
  base(w);
})(tidyProf);
coachDash = (base => function () { return base() + `<div class="card"><h2>Recevoir les séances</h2><p class="small muted">Dans WhatsApp ou Messages, garde le doigt sur le fichier reçu, puis Partager → PAO. Sinon, télécharge-le et ouvre-le ici.</p><button class="btn block" data-a="importPick" data-v="sync">Ouvrir un fichier reçu</button></div>`; })(coachDash);
/* un programme reçu par QR code vient d’un coach : l’envoi est proposé d’office */
A.incomingGo = (base => function (el) { base(el); const p = P(); p.coach = p.coach || { on: true }; save(); render(); })(A.incomingGo);

/* ================= Part du poids du corps : fiche et tableau ================= */
const bwWhy = ex => { const s = BW_SRC[ex.id]; return s ? `${s[1]} (${({ m: 'mesuré', c: 'calculé', a: 'approximation' })[s[0]]})` : ''; };
exInfoHTML = (base => function (id) {
  const ex = EX[id], c = tonCoef(ex), w = num(P().info.bw), h = base(id); if (!c) return h;
  return h.replace('<button class="btn block" style="margin-top:12px"', `<p class="small"><b>Poids compté :</b> ${Math.round(c * 100)} % de ton poids${w ? `, soit ${fmt(Math.round(w * c * 10) / 10)} kg par répétition${ex.uni && ex.t !== 'plyo' ? ' et par côté' : ''}` : ''}.<br><span class="muted">${bwWhy(ex)}</span></p><button class="btn block" style="margin-top:12px"`);
})(exInfoHTML);
Object.assign(A, {
  syncGo: () => { const p = P(); if (p.coach && p.coach.opt) syncSend(); else syncAsk(); },
  syncAsk: () => syncAsk(),
  syncOK: () => { const p = P(); p.coach = { ...(p.coach || {}), on: true, opt: { health: $('#syH').checked, weight: $('#syW').checked, notes: $('#syN').checked, d: todayISO() } }; save(); closeModal(); syncSend(); },
  syncTo: el => { const d = UI.sync; UI.sync = null; if (!d) return; let p = DB.profiles[el.dataset.v]; if (!p) { p = newProfile(d.name); if (P()) p.equip = P().equip.slice(); DB.profiles[p.id] = p; } const r = syncMerge(p, d); render(); syncDone(p, r); },
  syncOpen: el => { closeModal(); A.switchProfile(el); },
  bwTable: () => {
    const w = num(P().info.bw), rows = Object.values(EX).filter(e => !e.hidden && tonCoef(e)).sort((a, b) => tonCoef(b) - tonCoef(a) || a.n.localeCompare(b.n));
    openModal(`<h2>Part du poids du corps</h2><p class="small muted">${rows.length} exercices. <b>Mesuré</b> : plateforme de force. <b>Calculé</b> : somme des segments du corps soulevés. <b>Approximation</b> : choix de l’appli, faute de mesure.</p>
      <table class="t"><tr><th>Exercice</th><th>Part</th>${w ? '<th>kg</th>' : ''}</tr>${rows.map(e => `<tr><td>${esc(e.n)}<div class="tiny dim">${bwWhy(e)}</div></td><td>${Math.round(tonCoef(e) * 100)}\u00a0%</td>${w ? `<td>${fmt(Math.round(w * tonCoef(e)))}</td>` : ''}</tr>`).join('')}</table>
      <p class="tiny dim">Pour un saut, c’est le poids déplacé, pas la force de réception, qui est plus élevée. Le tonnage ne mesure donc pas l’impact : pour ça, regarde les contacts au sol.</p>
      <div class="src">${esc(SOURCES.mcbride2009)}</div><div class="src">${esc(SOURCES.deleva1996)}</div><button class="btn block" style="margin-top:10px" data-a="closeModal">Fermer</button>`);
  },
});
document.addEventListener('change', e => {
  const t = e.target.dataset; if (!t) return;
  if (t.sync) { const p = P(); p.coach = { ...(p.coach || {}), on: e.target.checked }; save(); setTimeout(render, 0); }
  if (t.bwadd) { DB.settings.bwAdd = e.target.checked; save(); toast(e.target.checked ? 'Corps ajouté au tonnage' : 'Corps retiré du tonnage'); }
});
FIND.push({ i: '📤', t: 'Envoyer mes séances à mon coach', s: 'Partager mes progrès', go: ['syncGo', {}], w: 'coache progres partager whatsapp' },
  { i: '📥', t: 'Recevoir les séances d’un coaché', s: 'Ouvrir un fichier reçu', go: ['importPick', { v: 'sync' }], w: 'coach progres importer' },
  { i: '⚖️', t: 'Part du poids du corps par exercice', s: 'Box jump, squat, pompes…', go: ['bwTable', {}], w: 'tonnage saut pourcentage' });
