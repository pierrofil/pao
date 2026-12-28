/* PAO v3.18 — envoyer une séance à un coaché par WhatsApp ; chez lui : la commencer, la garder pour aujourd’hui ou l’ajouter à sa séance prévue */
'use strict';

/* Une séance envoyée = { type: 'pao-seance', v: 1, id, n: nom, by: coach, no: mot, it: [[exo, rôle, séries, reps min, reps max, RPE, repos, lié au suivant]], cx: exercices perso }.
   Ni charges, ni historique, ni nom du coaché : PAO calcule les charges chez celui qui reçoit.
   p.inbox : séances reçues à faire ; p.addOn : exercices reçus à ajouter à la prochaine séance du programme. */

/* un code reçu vient d’ailleurs : même nettoyage que les fichiers des coachés */
unpackCode = (base => async function (code) { return syncClean(await base(code)); })(unpackCode);

/* ================= Préparer ================= */
const seaFix = i => ({ ex: i.ex, role: i.role, fixed: { sets: i.sets, rMin: i.rMin, rMax: i.rMax, rpe: i.rpe, rest: i.rest }, ss: !!i.ss });
/* d’où vient la séance : c = « Mes séances », s = séance faite, d = séance en cours, p = programme, m = séance par muscles */
function seaFrom(key) {
  const [k, v] = String(key).split('|'), p = P(), of = (x, ex) => ({ ex, role: x.role || roleOf(EX[ex]), sets: x.sets, rMin: x.rMin, rMax: x.rMax, rpe: x.rpe || null, rest: x.rest || 90, ss: x.ss });
  if (k === 'c' || k === 'm') { const c = k === 'c' ? (DB.customSessions || []).find(x => x.id === v) : UI.mg && { name: mgName(UI.mg), items: UI.mg.items }; return c && { n: c.name, no: c.notes || '', it: c.items.map(i => of({ ...csFixed(i), role: i.role, ss: i.ss }, i.ex)) }; }
  if (k === 'p') { const pr = p.program, ti = +v, t = pr && pr.templates[ti]; if (!t) return null; const wk = pr.plan[Math.min(pr.progress.week, pr.weeks) - 1]; return { n: t.name, no: '', it: weekSlots(pr, wk, ti, p).map(sl => of({ ...prescribe(pr, wk, ti, sl, p), role: sl.role, ss: sl.ss }, sl.ex)) }; }
  const s = k === 'd' ? DB.draft : (p.sessions || []).find(x => x.id === v); if (!s || !(s.exercises || []).length) return null;
  return { n: s.name, no: '', it: s.exercises.map(e => {
    const ps = e.presc || {}, w = (e.sets || []).filter(x => x.type !== 'warm' && (k === 'd' || x.done)), r = w.map(x => num(x.reps)).filter(x => x > 0); if (!w.length) return null;
    const live = k === 'd' && ps.rMin; return of({ role: e.role, ss: e.ss, sets: w.length, rMin: live ? ps.rMin : Math.min(...(r.length ? r : [ps.rMin || 8])), rMax: live ? ps.rMax : Math.max(...(r.length ? r : [ps.rMax || 8])), rpe: ps.rpe, rest: ps.rest }, e.ex);
  }).filter(Boolean) };
}
const seaRest = s => s >= 60 ? `${fmt(Math.round(s / 6) / 10)} min` : `${s} s`;
/* prescription écrite comme en séance (secondes, mètres, contacts…) */
const seaRx = i => { const x = EX[i.ex], pr = FREE_PR(P()), ps = prescribe(pr, pr.plan[0], -1, seaFix(i), P()), r = i.rMin === i.rMax ? i.rMin : `${i.rMin}-${i.rMax}`; return `${i.sets} × ${r}${ps.plyo && x.contacts ? ' contacts' : uTxt(ps, x)}${i.rpe ? `, RPE ${fmt(i.rpe)}` : ''}`; };
const seaLine = (l, i, b) => `${b[i].lab}. ${EX[l[i].ex].n} : ${seaRx(l[i])}`;
const seaRests = (l, b) => { const v = [...new Set(l.filter((x, i) => i === b[i].b).map(x => x.rest))]; return v.length === 1 ? `Repos : ${seaRest(v[0])}` : ''; };
function seaPayload(o, by) {
  const cx = {}; o.it.forEach(i => { if ((DB.customEx || {})[i.ex]) cx[i.ex] = DB.customEx[i.ex]; });
  return { type: 'pao-seance', v: 1, id: o.id, n: o.n, by, no: o.no, it: o.it.map((i, k) => [i.ex, i.role, i.sets, i.rMin, i.rMax, i.rpe || 0, i.rest, i.ss && k < o.it.length - 1 ? 1 : 0]), ...(Object.keys(cx).length ? { cx } : {}) };
}
/* le message se lit aussi sans l’appli */
function seaText(o, by, url) {
  const b = blockLabels(o.it), rest = seaRests(o.it, b), t = s => String(s).replace(/[*_~`]/g, '');
  return [`💪 *${t(o.n)}*${by ? ` (de ${t(by)})` : ''}`, ...(o.no ? [t(o.no)] : []), '', ...o.it.map((x, i) => seaLine(o.it, i, b)), ...(rest ? [rest] : []), ...(o.it.some(i => i.ss) ? ['Même numéro (2A, 2B) : à enchaîner sans repos.'] : []), '', 'Ouvre-la dans PAO :', url, '', 'iPhone : si PAO est sur ton écran d’accueil, copie ce message puis touche « Coller une séance reçue » dans PAO.'].join('\n');
}
const seaBase = () => (/^https:/.test(location.protocol) && !FRAMED) ? location.origin + location.pathname : (DB.settings.appUrl || APP_URL_DEFAULT);
/* pas de data-a sur ce lien : l’appli annule l’ouverture des liens qui en ont un.
   Le lien est prêt avant l’appui : un téléphone bloque une ouverture faite après un calcul */
async function seaReady() {
  const o = UI.sea; if (!o) return; const n = o.tick = (o.tick || 0) + 1, by = (DB.settings.coach || '').trim(), url = seaBase() + '#r=' + await packCode(seaPayload(o, by)); if (UI.sea !== o || o.tick !== n) return;
  o.text = seaText(o, by, url); const a = $('#seaWA'); if (a) { a.href = 'https://wa.me/?text=' + encodeURIComponent(o.text); a.removeAttribute('aria-disabled'); }
}
function seaSend(key) {
  const o = seaFrom(key); if (o) o.it = o.it.filter(i => EX[i.ex]); if (!o || !o.it.length) { toast('Cette séance n’a pas d’exercice à envoyer'); return; }
  o.id = uid(); UI.sea = o; const b = blockLabels(o.it);
  openModal(`<h2>Envoyer à un coaché</h2><div class="card" style="margin:8px 0"><b>${esc(o.n)}</b><div class="small muted seal">${o.it.map((x, i) => `<div>${esc(seaLine(o.it, i, b))}</div>`).join('')}</div></div>
    <label class="field"><span>Un mot pour lui (facultatif)</span><textarea data-sea="no" rows="2" maxlength="400" placeholder="Ex. Va doucement sur les fentes.">${esc(o.no)}</textarea></label>
    <label class="field"><span>Ton prénom, affiché chez lui</span><input data-sea="by" maxlength="40" value="${esc(DB.settings.coach || '')}"></label>
    <a class="btn block wabtn" id="seaWA" target="_blank" rel="noopener" aria-disabled="true">Envoyer par WhatsApp</a>
    <div class="grid2" style="margin-top:8px"><button class="btn" data-a="seaOther">Autre appli</button><button class="btn" data-a="seaCopy">Copier</button></div>
    <p class="tiny dim">Tu choisis le contact dans WhatsApp. Tes charges ne partent pas : PAO calcule les siennes.</p><button class="btn ghost block" data-a="closeModal">Fermer</button>`);
  seaReady();
}

/* ================= Recevoir ================= */
const seaInt = (v, a, b, d) => { const x = Math.round(num(v)); return Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d; };
/* contenu vérifié champ par champ ; un exercice inconnu est ignoré et signalé */
function seaRead(d) {
  if (!d || d.type !== 'pao-seance' || !Array.isArray(d.it)) return null; const cx = {}, B = Object.values(EX), has = (k, v) => B.some(x => x[k] === v); let miss = 0;
  Object.entries(d.cx && typeof d.cx === 'object' ? d.cx : {}).slice(0, 30).forEach(([id, c]) => { if (okId(id) && !Object.keys(EX).includes(id) && c && typeof c.n === 'string' && c.n && has('t', c.t) && has('load', c.load) && has('p', c.p)) cx[id] = { ...c, id, n: c.n.slice(0, 80), m: (Array.isArray(c.m) ? c.m : []).filter(m => Object.keys(MUSCLES).includes(m)), s: (Array.isArray(c.s) ? c.s : []).filter(m => Object.keys(MUSCLES).includes(m)), eq: (Array.isArray(c.eq) ? c.eq : []).filter(x => typeof x === 'string'), cues: (Array.isArray(c.cues) ? c.cues : []).filter(x => typeof x === 'string').slice(0, 10) }; });
  const known = id => Object.keys(EX).includes(id) || Object.keys(cx).includes(id), it = d.it.slice(0, 40).filter(Array.isArray).map(a => {
    if (typeof a[0] !== 'string' || !known(a[0])) { miss++; return null; } const lo = seaInt(a[3], 1, 5000, 8), rpe = num(a[5]);
    return { ex: a[0], role: Object.keys(ROLE_L).includes(a[1]) ? a[1] : 'acc', sets: seaInt(a[2], 1, 20, 3), rMin: lo, rMax: Math.max(lo, seaInt(a[4], 1, 5000, lo)), rpe: rpe >= 1 && rpe <= 10 ? rpe : null, rest: seaInt(a[6], 0, 900, 90), ss: !!a[7] };
  }).filter(Boolean); if (!it.length) return null; it[it.length - 1].ss = false;
  const used = {}; it.forEach(i => { if (cx[i.ex]) used[i.ex] = cx[i.ex]; });
  return { id: typeof d.id === 'string' && okId(d.id) ? d.id : uid(), n: String(d.n || 'Séance reçue').slice(0, 80), by: String(d.by || '').slice(0, 40), no: String(d.no || '').slice(0, 400), it, cx: used, miss };
}
const seaDid = (p, id) => (p.sessions || []).find(s => s.inId === id);
function seaReceive(raw, code) {
  const d = seaRead(raw), p = P(); if (!d) { toast('Cette séance est illisible. Mets PAO à jour et réessaie.'); return; }
  Object.values(d.cx).forEach(c => { if (!EX[c.id]) { DB.customEx = DB.customEx || {}; DB.customEx[c.id] = c; } }); if (Object.keys(d.cx).length) { registerCustomEx(); save(); }
  UI.seaIn = d; const b = blockLabels(d.it), was = seaDid(p, d.id), pr = p.program, next = !DB.draft && pr && pr.progress.week <= pr.weeks ? pr.templates[pr.progress.idx] : null, many = Object.keys(DB.profiles).length > 1;
  openModal(`<h2>📥 ${esc(d.n)}</h2><p class="small muted">${d.by ? `Envoyée par ${esc(d.by)}` : 'Séance reçue'}${many ? ` · pour le profil <b>${esc(p.name)}</b>` : ''}</p>${d.no ? `<p class="seano">${esc(d.no)}</p>` : ''}
    <div class="small seal">${d.it.map((x, i) => `<div>${esc(seaLine(d.it, i, b))}</div>`).join('')}</div>
    ${d.miss ? `<div class="alert info"><span class="ic">i</span><div>${d.miss} exercice${d.miss > 1 ? 's' : ''} inconnu${d.miss > 1 ? 's' : ''} de ta version : mets PAO à jour pour ${d.miss > 1 ? 'les' : 'le'} voir.</div></div>` : ''}
    ${was ? `<div class="alert info"><span class="ic">✓</span><div>Tu as déjà fait cette séance le ${fdate(was.d)}.</div></div>` : ''}
    ${DB.draft ? '' : '<button class="btn primary block" style="margin:12px 0 8px" data-a="seaStart">Commencer maintenant</button>'}<div class="opts">${DB.draft ? `<button class="opt" data-a="seaAdd"><b>L’ajouter à ma séance en cours</b><small>${esc(DB.draft.name)}</small></button>` : ''}
    <button class="opt" data-a="seaKeep"><b>La garder pour aujourd’hui</b><small>Elle t’attend en haut de l’accueil</small></button>
    ${next ? `<button class="opt" data-a="seaAdd"><b>L’ajouter à ma séance prévue</b><small>À la fin de « ${esc(next.name)} »</small></button>` : ''}
    <button class="opt" data-a="seaLib"><b>La ranger dans « Mes séances »</b><small>Pour la refaire quand tu veux</small></button></div>
    ${isIOS() && !isApp() ? '<div class="alert info"><span class="ic">i</span><div>Tu utilises PAO depuis l’écran d’accueil ? Sa mémoire est séparée de Safari. Copie la séance, ouvre PAO, puis touche « Coller une séance reçue ».<br><button class="btn sm" style="margin-top:6px" data-a="incomingCopy">Copier la séance</button></div></div>' : ''}
    <button class="btn ghost block" data-a="closeModal">Fermer</button>`); UI.incomingCode = seaBase() + '#r=' + String(code).replace(/^[\s\S]*#r=/, '').match(/^[\w-]*/)[0];
}
receiveCode = (base => async function (code) { try { const d = await unpackCode(code); if (d && d.type === 'pao-seance') { seaReceive(d, code); return; } } catch (e) { } return base(code); })(receiveCode);
/* appli déjà ouverte : seul le # change, la page n’est pas rechargée */
window.addEventListener('hashchange', () => { if (!/^#r=/.test(location.hash)) return; const code = location.hash.slice(3); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } receiveCode(code); });

/* ================= Faire ================= */
function seaStart(d) {
  closeModal(); if (DB.draft) { UI.sessionOpen = true; render(); toast('Une séance est déjà en cours'); return; } const p = P();
  DB.draft = { id: uid(), d: todayISO(), start: Date.now(), pausedTotal: 0, pausedAt: null, week: '—', ti: -1, name: d.n, custom: true, inId: d.id, light: false, fromNext: false, exercises: [], notes: [d.by ? `De ${d.by}` : '', d.no].filter(Boolean).join(' : ') };
  const { pr, wk } = sessCtx(); DB.draft.exercises = d.it.map(i => makeSessionEx(pr, wk, -1, seaFix(i), p, false)); UI.sessionOpen = true; save(); render(); scrollTo(0, 0); wakeOn(); toast('Chrono lancé — bonne séance !');
}
/* ajoute à la fin d’une séance, sans la lier à ce qui précède */
function seaPush(s, d) { const p = P(), pr = FREE_PR(p); s.exercises.push(...d.it.map(i => makeSessionEx(pr, pr.plan[0], -1, seaFix(i), p, !!s.light))); s.addId = d.id; const t = [d.by ? `Ajout de ${d.by}` : 'Ajout', d.no].filter(Boolean).join(' : '); s.notes = [s.notes, t].filter(Boolean).join('\n'); return s; }
buildSession = (base => function (ti, light) { const s = base(ti, light), a = P().addOn; return a && s.fromNext ? seaPush(s, a) : s; })(buildSession);
/* une séance reçue disparaît de l’accueil une fois enregistrée */
finSave = (base => function () {
  const s = DB.draft; base(); const p = P(); if (DB.draft || !s) return; let ch = 0;
  if (s.inId && (p.inbox || []).some(x => x.id === s.inId)) { p.inbox = p.inbox.filter(x => x.id !== s.inId); ch = 1; } if (s.addId && p.addOn && p.addOn.id === s.addId) { delete p.addOn; ch = 1; } if (ch) { save(); render(); }
})(finSave);

/* ================= Accueil ================= */
function seaHome(p) {
  const L = p.inbox || [], td = todayISO();
  return (DB.draft ? '' : L.map(d => `<div class="card hl"><div class="tiny dim">📥 ${d.by ? `Envoyée par ${esc(d.by)}` : 'Séance reçue'}${d.d === td ? '' : ` le ${fdate(d.d)}`}</div><h2 style="margin-top:2px">${esc(d.n)}</h2>${d.no ? `<p class="seano">${esc(d.no)}</p>` : ''}<div class="small muted">${d.it.filter(i => EX[i.ex]).map(i => esc(EX[i.ex].n)).join(' · ')}</div><div class="row" style="margin-top:10px"><button class="btn primary" style="flex:1" data-a="seaInGo" data-v="${d.id}">Démarrer</button><button class="btn" data-a="seaInDel" data-v="${d.id}">Retirer</button></div></div>`).join(''))
    + (isIOS() && isApp() && !DB.draft ? '<button class="btn block" style="margin-bottom:12px" data-a="seaPaste">📥 Coller une séance reçue</button>' : '');
}
viewHome = (base => function () { const h = base(), s = seaHome(P()); return s ? h.replace('<div class="wrap">', `<div class="wrap">${s}`) : h; })(viewHome);
nextSessionCard = (base => function (p) {
  const h = base(p), pr = p.program; if (!pr || pr.progress.week > pr.weeks) return h; const a = p.addOn, i = h.lastIndexOf('</div>');
  return `${h.slice(0, i)}${a ? `<div class="seaadd"><div class="row between" style="flex-wrap:nowrap"><b class="small">+ ${esc(a.n)}${a.by ? `, de ${esc(a.by)}` : ''}</b><button class="btn sm ghost" data-a="seaAddDel">Retirer</button></div><div class="small muted">${a.it.filter(x => EX[x.ex]).map(x => `${esc(EX[x.ex].n)} ${esc(seaRx(x))}`).join(' · ')}</div></div>` : ''}<button class="btn ghost block" style="margin-top:6px" data-a="seaSend" data-v="p|${pr.progress.idx}">📲 Envoyer cette séance</button>${h.slice(i)}`;
})(nextSessionCard);

/* ================= Boutons ailleurs ================= */
A.viewSession = (base => function (el) { base(el); const s = P().sessions.find(x => x.id === el.dataset.v), r = $('#modal [data-a=delSession]'); if (s && r && (s.exercises || []).length) r.closest('.row').insertAdjacentHTML('beforebegin', `<button class="btn block" style="margin-bottom:8px" data-a="seaSend" data-v="s|${s.id}">📲 Envoyer à un coaché</button>`); })(A.viewSession);
A.sessionMenu = (base => function (el) { base(el); const b = $('#modal [data-a=abandon]'); if (b) b.insertAdjacentHTML('beforebegin', '<button class="opt" data-a="seaSend" data-v="d"><b>Envoyer à un coaché</b><small>Par WhatsApp, sans tes charges</small></button>'); })(A.sessionMenu);
coachDash = (base => function () { return `<div class="card"><h2>Envoyer une séance</h2><p class="small muted">Ton coaché la reçoit par WhatsApp et l’ouvre dans PAO.</p><button class="btn primary block" data-a="seaPick">📲 Choisir une séance</button></div>` + base(); })(coachDash);
function seaPick() {
  const p = P(), pr = p.program, o = (k, n, s) => `<button class="opt" data-a="seaSend" data-v="${k}"><b>${esc(n)}</b><small>${esc(s)}</small></button>`, names = l => l.slice(0, 4).map(x => EX[x.ex] ? EX[x.ex].n : '').filter(Boolean).join(', ') + (l.length > 4 ? '…' : '');
  const cs = DB.customSessions || [], ss = (p.sessions || []).filter(s => (s.exercises || []).length).slice(-5).reverse(), sec = (t, h) => h ? `<h3 style="margin-top:12px">${t}</h3><div class="opts">${h}</div>` : '';
  const h = sec('Mes séances', cs.map(c => o('c|' + c.id, c.name, names(c.items))).join('')) + sec('Mon programme', pr ? pr.templates.map((t, i) => o('p|' + i, t.name, names(t.slots))).join('') : '') + sec('Mes dernières séances faites', ss.map(s => o('s|' + s.id, s.name, `${fdate(s.d)} · ${names(s.exercises)}`)).join(''));
  openModal(`<h2>Quelle séance envoyer ?</h2>${h || '<p class="muted">Aucune séance pour l’instant.</p>'}<button class="btn block" style="margin-top:12px" data-a="seaNew">+ Créer une séance</button><button class="btn ghost block" data-a="closeModal">Annuler</button>`);
}
Object.assign(A, {
  seaSend: el => seaSend(el.dataset.v), seaPick: () => seaPick(), seaNew: () => { closeModal(); UI.tab = 'tools'; UI.tool = 'seances'; A.csNew({ dataset: {} }); },
  seaOther: () => { const t = UI.sea && UI.sea.text; if (!t) return; if (!FRAMED && navigator.share) navigator.share({ text: t }).catch(e => { if (e && e.name !== 'AbortError') toast('Partage refusé par le téléphone'); }); else A.seaCopy(); },
  seaCopy: () => { const t = UI.sea && UI.sea.text; if (t) navigator.clipboard.writeText(t).then(() => toast('Copié : colle-le dans ta conversation'), () => toast('Copie refusée par le navigateur')); },
  seaStart: () => seaStart(UI.seaIn),
  seaKeep: () => { const p = P(), { cx, miss, ...d } = UI.seaIn; p.inbox = [...(p.inbox || []).filter(x => x.id !== d.id), { ...d, d: todayISO() }].slice(-5); save(); closeModal(); UI.tab = 'home'; UI.sessionOpen = false; render(); scrollTo(0, 0); toast('Elle t’attend sur l’accueil'); },
  seaAdd: () => { const p = P(), { cx, miss, ...d } = UI.seaIn; closeModal(); if (DB.draft) { seaPush(DB.draft, d); UI.sessionOpen = true; save(); render(); toast(`${d.it.length} exercice${d.it.length > 1 ? 's ajoutés' : ' ajouté'} à ta séance`); return; } p.addOn = { ...d, d: todayISO() }; save(); UI.tab = 'home'; render(); toast('Ajoutée à ta séance prévue'); },
  seaLib: () => { const d = UI.seaIn; DB.customSessions = DB.customSessions || []; DB.customSessions.push({ id: uid(), name: d.n, notes: d.no, items: d.it.map(i => ({ ...i })) }); save(); closeModal(); render(); toast('Rangée dans Outils → Mes séances'); },
  seaInGo: el => { const d = (P().inbox || []).find(x => x.id === el.dataset.v); if (d) seaStart({ ...d, it: d.it.filter(i => EX[i.ex]) }); },
  seaInDel: el => { const p = P(); p.inbox = (p.inbox || []).filter(x => x.id !== el.dataset.v); save(); render(); toast('Séance retirée'); },
  seaAddDel: () => { delete P().addOn; save(); render(); toast('Ajout retiré'); },
  /* lit le message copié ; si le téléphone refuse, on colle à la main */
  seaPaste: () => { const box = () => A.receiveBox(); if (!navigator.clipboard || !navigator.clipboard.readText) { box(); return; } navigator.clipboard.readText().then(t => { if (/#r=[\w-]{4}/.test(t)) receiveCode(t); else { box(); toast('Copie d’abord le message WhatsApp'); } }, box); },
});
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.sea; if (!k || !UI.sea) return; if (k === 'no') UI.sea.no = e.target.value; else { DB.settings.coach = e.target.value; save(); } UI.sea.text = ''; const a = $('#seaWA'); if (a) { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); } clearTimeout(UI.seaT); UI.seaT = setTimeout(seaReady, 150); });
FIND.push({ i: '📲', t: 'Envoyer une séance à un coaché', s: 'Par WhatsApp', go: ['seaPick', {}], w: 'whatsapp partager envoyer seance coache message lien' }, { i: '📥', t: 'Coller une séance reçue', s: 'Copie d’abord le message WhatsApp', go: ['seaPaste', {}], w: 'whatsapp recevoir coach code lien iphone' });
