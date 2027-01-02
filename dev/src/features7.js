/* PAO v2.0 — organiseur (superséries), remplacements logiques, équilibre du programme, carte rouge/jaune/vert */
'use strict';

/* ================= Blocs : exercices seuls ou superséries ================= */
const toBlocks = l => { const B = []; let c = []; l.forEach(x => { c.push(x); if (!x.ss) { B.push(c); c = []; } }); if (c.length) B.push(c); return B; };
function fromBlocks(l, B) { const out = []; B.filter(b => b.length).forEach(b => b.forEach((x, i) => { x.ss = i < b.length - 1; out.push(x); })); l.splice(0, l.length, ...out); }
function blockPos(B, i) { let n = 0; for (let b = 0; b < B.length; b++) { if (i < n + B[b].length) return [b, i - n]; n += B[b].length; } return [B.length - 1, 0]; }
/* déplace un exercice sans jamais casser une supersérie voisine : dans son bloc, puis hors du bloc, puis par-dessus le bloc suivant */
function moveEx(l, i, d) {
  const B = toBlocks(l), [b, k] = blockPos(B, i), x = B[b][k], j = k + d;
  if (j >= 0 && j < B[b].length) { B[b][k] = B[b][j]; B[b][j] = x; }
  else if (B[b].length > 1) { B[b].splice(k, 1); B.splice(d > 0 ? b + 1 : b, 0, [x]); }
  else if (B[b + d]) { B[b] = B[b + d]; B[b + d] = [x]; }
  fromBlocks(l, B); return l.indexOf(x);
}
function moveBlock(l, i, d) { const B = toBlocks(l), [b] = blockPos(B, i); if (!B[b + d]) return; const t = B[b]; B[b] = B[b + d]; B[b + d] = t; fromBlocks(l, B); }
function removeAt(l, i) { const B = toBlocks(l), [b, k] = blockPos(B, i); B[b].splice(k, 1); fromBlocks(l, B); }

/* ================= Organiser (programme ou séance en cours) ================= */
const orgList = () => UI.org === 'draft' ? DB.draft.exercises : P().program.templates[UI.org].slots;
function orgDone() { if (UI.org === 'draft') { save(); renderSession(); } else { reEst(P().program, UI.org); save(); render(); } }
function openOrg(k) { UI.org = k; UI.orgSnap = JSON.stringify(orgList()); orgModal(k); }
orgModal = function (k) {
  UI.org = k; const l = orgList(), B = toBlocks(l), BL = blockLabels(l), dr = k === 'draft', t = dr ? null : P().program.templates[k];
  const sh = document.querySelector('#modal .sheet'), y = UI.orgOpen && sh ? sh.scrollTop : 0;
  let i = 0;
  const rows = B.map((b, bi) => {
    const first = i, ss = b.length > 1;
    const inner = b.map((s, j) => { const n = i++; return `<div class="orow"><div class="onm">${blockBadge(BL[n])}<b>${esc(EX[s.ex].n)}</b><div class="tiny dim">${ROLE_L[s.role]} · ${EX[s.ex].m.map(m => MUSCLES[m]).join(', ')}</div></div>
      <div class="obt"><button class="btn sm" data-a="orgMv" data-v="${n}" data-d="-1" ${n || ss ? '' : 'disabled'} aria-label="Monter">▲</button><button class="btn sm" data-a="orgMv" data-v="${n}" data-d="1" ${n < l.length - 1 || ss ? '' : 'disabled'} aria-label="Descendre">▼</button><button class="btn sm" data-a="orgRep" data-v="${n}">Remplacer</button><button class="btn sm danger" data-a="orgDel" data-v="${n}" ${l.length > 1 ? '' : 'disabled'} aria-label="Retirer">✕</button></div></div>${j < b.length - 1 ? `<button class="olink on" data-a="orgLink" data-v="${n}">🔗 enchaînés · toucher pour séparer</button>` : ''}`; }).join('');
    return `<div class="oblk ${ss ? 'ss' : ''}">${ss ? `<div class="row between ohead"><b>${SS_NAME(b.length)} ${BL[first].n}</b><span class="row" style="gap:4px"><button class="btn sm" data-a="orgBlk" data-v="${first}" data-d="-1" ${bi ? '' : 'disabled'}>▲ Bloc</button><button class="btn sm" data-a="orgBlk" data-v="${first}" data-d="1" ${bi < B.length - 1 ? '' : 'disabled'}>▼ Bloc</button></span></div>` : ''}${inner}</div>${bi < B.length - 1 ? `<button class="olink" data-a="orgLink" data-v="${i - 1}">+ relier ces deux exercices en supersérie</button>` : ''}`;
  }).join('');
  const changed = UI.orgSnap && UI.orgSnap !== JSON.stringify(l);
  openModal(`<h2>Organiser${t ? ' : ' + esc(t.name) : ' la séance du jour'}</h2><p class="tiny dim">${t ? `≈ ${t.estMin} min · vaut pour toutes les semaines du programme.` : 'Ne change que la séance d’aujourd’hui, pas le programme.'}</p>
    ${rows}<button class="btn block" style="margin-top:12px" data-a="orgAdd">+ Ajouter un exercice</button>
    <div class="grid2" style="margin-top:8px"><button class="btn" data-a="orgAuto" data-v="1">Superséries auto</button><button class="btn" data-a="orgAuto" data-v="0" ${l.some(s => s.ss) ? '' : 'disabled'}>Tout séparer</button></div>
    <div class="row" style="margin-top:12px;flex-wrap:nowrap">${changed ? '<button class="btn" data-a="orgUndo">Tout annuler</button>' : ''}<button class="btn primary" style="flex:1" data-a="closeModal">Terminé</button></div>`);
  UI.orgOpen = true; document.querySelector('#modal .sheet').scrollTop = y;
};
{ const c0 = closeModal; closeModal = function () { UI.orgOpen = false; return c0.apply(this, arguments); }; }

/* ================= Remplacer : propositions logiques, puis tout le reste ================= */
/* le rôle suit le nouvel exercice : une isolation n’est pas prescrite comme un mouvement principal lourd */
function fitRole(ex, old) {
  if (['plyo', 'power', 'core', 'bal', 'cond'].includes(ex.t)) return roleOf(ex);
  if (['plyo', 'power', 'core', 'bal', 'cond'].includes(old)) return ex.t === 'comp' ? 'sec' : 'acc';
  if (ex.t === 'iso' && ['main', 'main2'].includes(old)) return 'acc';
  if (old === 'main2' && !ex.uni) return 'main';
  return old;
}
addSlot = function (ti, id) {
  const pr = P().program, l = pr.templates[ti].slots; if (l.some(s => s.ex === id)) { toast('Déjà dans cette séance'); return false; }
  if (l.length) l[l.length - 1].ss = false;
  l.push({ ex: id, role: EX[id].t === 'comp' ? 'sec' : roleOf(EX[id]), locked: true, ss: false }); reEst(pr, ti); save(); return true;
};
function replaceIn(ctx, id) {
  const l = ctx.k === 'draft' ? DB.draft.exercises : P().program.templates[ctx.k].slots, o = l[ctx.i];
  if (l.some((s, j) => j !== ctx.i && s.ex === id)) { toast('Déjà dans cette séance'); return false; }
  if (ctx.k === 'draft') { const s = DB.draft, { pr, wk } = sessCtx(); l[ctx.i] = makeSessionEx(pr, wk, s.ti, { ex: id, role: o.fixed ? o.role : fitRole(EX[id], o.role), fixed: o.fixed, ss: o.ss }, P(), s.light); save(); }
  else { if (!o.fixed) o.role = fitRole(EX[id], o.role); if (EX[id].p !== EX[o.ex].p) delete o.slot; delete o.keep; o.ex = id; o.locked = true; reEst(P().program, ctx.k); save(); }
  return true;
}
function replGroups(ctx) {
  const p = P(), pr = p.program, l = ctx.k === 'draft' ? DB.draft.exercises : pr.templates[ctx.k].slots, id = l[ctx.i].ex, e = EX[id];
  const eq = equipSet(p), lvl = pr ? pr.level : 3, inS = new Set(l.map(s => s.ex)), seen = new Set([id]);
  const pool = Object.values(EX).filter(x => !x.hidden && !inS.has(x.id) && eqOK(x, eq) && x.lvl <= lvl);
  const strong = x => !NOSTR.includes(x.t);
  const take = (f, n, score) => { const r = pool.filter(x => !seen.has(x.id) && f(x)).sort((a, b) => score(b) - score(a) || a.n.localeCompare(b.n, 'fr')).slice(0, n); r.forEach(x => seen.add(x.id)); return r; };
  const near = x => (e.alt.includes(x.id) ? 4 : x.man && x.alt[0] === e.id ? 3 : 0) + (x.t === e.t ? 2 : 0) + (!!x.uni === !!e.uni ? 1 : 0) + x.m.filter(m => e.m.includes(m)).length;
  const G = [];
  G.push(['Même type de mouvement', take(x => x.p === e.p || e.alt.includes(x.id), 6, near)]);
  G.push([`Mêmes muscles : ${e.m.map(m => MUSCLES[m].toLowerCase()).join(', ')}`, take(x => strong(x) === strong(e) && x.m.some(m => e.m.includes(m)), 5, near)]);
  const miss = pr ? missingMuscles(pr) : [];
  if (miss.length) G.unshift([`⚠ Absent de ton programme : ${miss.map(m => MUSCLES[m].toLowerCase()).join(', ')}`, take(x => strong(x) && x.m.some(m => miss.includes(m)), 5, x => (x.t === 'comp' ? 2 : 0) - x.lvl)]);
  return G.filter(g => g[1].length);
}
function replHTML(ctx) {
  const C = `data-k="${ctx.k}" data-i="${ctx.i}" data-b="${ctx.back || ''}"`;
  return replGroups(ctx).map(([h, l]) => `<h4 class="rgh">${esc(h)}</h4><div class="list">${l.map(x => `<div class="it" data-a="repGo" ${C} data-v="${x.id}" style="cursor:pointer"><div><b>${esc(x.n)}</b><div class="tiny dim">${x.m.map(m => MUSCLES[m]).join(', ')}${x.uni ? ' · unilatéral' : ''}</div></div><span class="btn sm">Choisir</span></div>`).join('')}</div>`).join('') + `<button class="btn block" style="margin-top:12px" data-a="repAll" ${C}>Voir tous les mouvements</button>`;
}
const ctxOf = d => ({ k: d.k === 'draft' ? 'draft' : +d.k, i: +d.i, back: d.b });
function afterRep(ctx, ok, id) { if (ctx.k === 'draft') renderSession(); else render(); if (ctx.back) orgModal(ctx.k); if (ok) toast('Remplacé par : ' + EX[id].n); }

/* sélecteur : filtres par muscle */
pickRows = (base => q => { const f = PICK.filter, m = PICK.mus; if (m) PICK.filter = e => e.m.includes(m) && (!f || f(e)); const h = base(q); PICK.filter = f; return h; })(pickRows);
exPicker = function (title, onPick, filter, back) {
  PICK = { onPick, filter, back, mus: '' };
  openModal(`<h2>${esc(title)}</h2><input data-q="pick" type="text" placeholder="Nom ou muscle : bulgare, fessiers, rowing…" autocomplete="off"><div class="row" id="pkMus" style="margin-top:8px;gap:6px">${[['', 'Tous'], ...Object.entries(MUSCLES)].map(([k, l]) => `<button class="btn sm ${k ? '' : 'primary'}" data-a="pkMus" data-v="${k}">${l}</button>`).join('')}</div><div class="list" id="pkList" style="margin-top:8px;min-height:50vh">${pickRows('')}</div><button class="btn block" data-a="pkCancel">Annuler</button>`);
};

/* ================= Équilibre du programme ================= */
function balanceCard(pr, p) {
  const eq = equipSet(p), miss = missingMuscles(pr).filter(m => Object.values(EX).some(e => !e.hidden && e.m.includes(m) && eqOK(e, eq) && !NOSTR.includes(e.t)));
  if (!miss.length) return '';
  return `<div class="alert warn"><span class="ic">!</span><div>${miss.length > 1 ? 'Ces muscles n’ont' : 'Ce muscle n’a'} aucun exercice direct dans ton programme : <b>${miss.map(m => MUSCLES[m].toLowerCase()).join(', ')}</b>.<div class="row" style="margin-top:8px">${miss.map(m => `<button class="btn sm primary" data-a="prioAdd" data-v="${m}">+ ${MUSCLES[m]}</button>`).join('')}</div></div></div>`;
}

/* ================= Carte des muscles : rouge, orange, jaune, vert ================= */
const REC_L = [[0.65, 'Fatigué', '#e5342b', 'à laisser au repos'], [0.35, 'En récupération', '#f58220', 'séance légère au maximum'], [0.1, 'Presque prêt', '#f5c518', 'possible, sans forcer'], [-1, 'Prêt', '#22b455', 'tu peux y aller']];
const VOL_L = [[10, '10 séries et plus', '#22b455', 'repère hypertrophie atteint'], [5, '5 à 9,5 séries', '#f5c518', 'en bonne voie'], [0.1, 'Moins de 5 séries', '#e5342b', 'peu travaillé'], [-1, 'Rien', 'var(--s3)', 'pas encore travaillé cette semaine']];
const lvlOf = (L, v) => L.find(x => v >= x[0]);
/* heures restantes avant récupération estimée, mêmes règles que recoveryState */
function readyIn(p) {
  const r = {}, now = Date.now();
  (p.sessions || []).forEach(s => {
    const h = (now - (s.end || new Date(s.d + 'T18:00').getTime())) / 36e5; if (h < 0 || h > 96) return;
    const load = {};
    s.exercises.forEach(e => { const ex = EX[e.ex]; if (!ex) return; const d = e.sets.filter(x => x.type !== 'warm' && x.done), n = d.length; if (!n) return; const rp = d.reduce((a, x) => a + (x.rpe || 7.5), 0) / n, f = rp >= 8.5 ? 1.2 : rp <= 6 ? 0.8 : 1; ex.m.forEach(m => load[m] = (load[m] || 0) + n * f); ex.s.forEach(m => load[m] = (load[m] || 0) + n * 0.5 * f); });
    Object.entries(load).forEach(([m, l]) => r[m] = Math.max(r[m] || 0, (l >= 6 ? 72 : 48) - h));
  });
  return r;
}
const hTxt = h => { h = Math.max(1, Math.round(h)); const d = Math.floor(h / 24); return d ? `${d} j${h % 24 ? ' ' + h % 24 + ' h' : ''}` : h + ' h'; };
muscleMap = (base => (colors) => base(Object.fromEntries(Object.keys(MUSCLES).map(m => [m, 1])), 'vol').replace(/<g data-a="mpt" data-v="(\w+)"([\s\S]*?)<\/g>/g, (all, m) => all.replace(/fill="rgba\([^"]*"/g, `fill="${colors[m]}" stroke="var(--bg)" stroke-width="1"`)))(muscleMap);
suiviMuscles = function () {
  const p = P(), mode = UI.mapMode || 'rec', rec = mode === 'rec', ws = weekStartISO(todayISO());
  const vol = loggedVolume(p.sessions || [], ws, addDaysISO(ws, 6)), fat = recoveryState(p), rd = readyIn(p), L = rec ? REC_L : VOL_L, V = rec ? fat : vol;
  UI.mapVals = { vol, fat, rd };
  const ks = Object.keys(MUSCLES), col = Object.fromEntries(ks.map(m => [m, lvlOf(L, V[m])[2]]));
  return `<button class="btn primary block" style="margin-top:12px" data-a="mgOpen">Créer une séance avec la carte</button><div class="card"><div class="seg"><button class="${rec ? 'on' : ''}" data-a="mapMode" data-v="rec">Fatigue</button><button class="${rec ? '' : 'on'}" data-a="mapMode" data-v="vol">Séries de la semaine</button></div>
    <div style="max-width:360px;margin:10px auto 0">${muscleMap(col)}</div><div class="small" id="cap-map" style="text-align:center;min-height:22px">Touche un muscle pour le détail</div>
    ${L.map(x => { const l = ks.filter(m => lvlOf(L, V[m]) === x).sort((a, b) => V[b] - V[a]); return `<div class="mlv ${l.length ? '' : 'none'}"><i style="background:${x[2]}"></i><div><b>${x[1]}</b> <span class="tiny dim">${x[3]}</span><div class="small">${l.length ? l.map(m => `${MUSCLES[m]}${rec ? (rd[m] > 0 && x[0] > 0 ? ` <span class="tiny dim">(encore ≈ ${hTxt(rd[m])})</span>` : '') : V[m] ? ` <span class="tiny dim">(${fmt(V[m])})</span>` : ''}`).join(' · ') : 'aucun'}</div></div></div>`; }).join('')}
    <p class="tiny dim">${rec ? 'Estimation d’après ta muscu et tes sorties course, vélo et natation notées dans PAO : 48 h de récupération après une séance modérée, 72 h après un gros volume (l’ACSM recommande au moins 48 h pour un même groupe). Pour l’endurance, la charge est durée × RPE, répartie sur les muscles du sport : le dénivelé en course ajoute jusqu’à 50 % sur les quadriceps, à cause des descentes. La répartition et l’échelle sont des choix de l’appli. Ce n’est pas une mesure : fie-toi aussi à tes sensations.' : 'Séries depuis lundi : 1 pour le muscle principal, 0,5 pour un muscle secondaire. Les 10 séries sont un repère pour l’hypertrophie (ACSM 2026) : en force ou en complément d’un sport d’endurance, être en rouge ou en jaune n’est pas un problème.'}</p></div>`;
};

Object.assign(A, {
  org: el => openOrg(el.dataset.v === 'draft' ? 'draft' : +el.dataset.v),
  orgMv: el => { moveEx(orgList(), +el.dataset.v, +el.dataset.d); orgDone(); orgModal(UI.org); },
  orgBlk: el => { moveBlock(orgList(), +el.dataset.v, +el.dataset.d); orgDone(); orgModal(UI.org); },
  orgLink: el => { const s = orgList()[+el.dataset.v]; s.ss = !s.ss; orgDone(); orgModal(UI.org); },
  orgDel: el => { const l = orgList(), i = +el.dataset.v, go = () => { removeAt(l, i); orgDone(); orgModal(UI.org); }; if (UI.org === 'draft' && l[i].sets.some(x => x.done && x.type === 'work')) confirmBox('Des séries sont déjà faites sur cet exercice. Le retirer quand même ?', go, 'Retirer'); else go(); },
  orgAuto: el => { const l = orgList(); l.forEach(s => s.ss = false); if (el.dataset.v === '1') { pairSupersets({ slots: l }, true); if (!l.some(s => s.ss)) toast('Aucune paire évidente : relie-les à la main'); } orgDone(); orgModal(UI.org); },
  orgUndo: () => { const l = orgList(); l.splice(0, l.length, ...JSON.parse(UI.orgSnap)); orgDone(); orgModal(UI.org); },
  orgAdd: () => { const k = UI.org; exPicker('Ajouter un exercice', id => { if (k === 'draft') A.addExGo({ dataset: { v: id } }); else { addSlot(k, id); render(); } orgModal(k); }, null, () => orgModal(k)); },
  orgRep: el => { const ctx = { k: UI.org, i: +el.dataset.v, back: '1' }, id = orgList()[ctx.i].ex; openModal(`<h2>Remplacer</h2><p class="small muted">${esc(EX[id].n)}</p>${replHTML(ctx)}<button class="btn ghost block" data-a="orgBack">Retour</button>`); },
  orgBack: () => orgModal(UI.org),
  repGo: el => { const c = ctxOf(el.dataset), id = el.dataset.v, go = () => { const ok = replaceIn(c, id); closeModal(); afterRep(c, ok, id); }; if (c.k === 'draft' && DB.draft.exercises[c.i].sets.some(x => x.done && x.type === 'work')) confirmBox('Les séries déjà faites sur cet exercice seront perdues. Remplacer ?', go, 'Remplacer'); else go(); },
  repAll: el => { const c = ctxOf(el.dataset), d = { ...el.dataset }; exPicker('Remplacer par…', id => A.repGo({ dataset: { ...d, v: id } }), null, () => { if (c.back) orgModal(c.k); }); },
  pkMus: el => { PICK.mus = el.dataset.v; document.querySelectorAll('#pkMus button').forEach(b => b.classList.toggle('primary', b === el)); $('#pkList').innerHTML = pickRows(document.querySelector('[data-q=pick]').value); },
  addQuick: el => { const ti = +el.dataset.v; exPicker('Ajouter à : ' + P().program.templates[ti].name, id => { const snap = JSON.stringify(P().program.templates[ti].slots); if (addSlot(ti, id)) { render(); UI.orgSnap = snap; orgModal(ti); toast('Ajouté en fin de séance : place-le où tu veux'); } }); },
  removeSlot: el => { const pr = P().program, ti = +el.dataset.t, l = pr.templates[ti].slots; if (l.length < 2) { toast('Garde au moins un exercice'); return; } removeAt(l, +el.dataset.s); reEst(pr, ti); save(); closeModal(); render(); },
  delEx: el => { removeAt(DB.draft.exercises, +el.dataset.v); save(); closeModal(); renderSession(); },
  exMove: el => { moveEx(DB.draft.exercises, +el.dataset.v, +el.dataset.d); save(); closeModal(); renderSession(); },
  slotRole: el => { const pr = P().program, ti = +el.dataset.t, s = pr.templates[ti].slots[+el.dataset.s]; s.role = el.dataset.v; reEst(pr, ti); save(); closeModal(); render(); toast('Importance : ' + ROLE_L[s.role]); },
  mapMode: el => { UI.mapMode = el.dataset.v; render(); },
  mpt: el => { const m = el.dataset.v, v = UI.mapVals, c = $('#cap-map'); if (c) c.innerHTML = `<b>${MUSCLES[m]}</b> : ${lvlOf(REC_L, v.fat[m])[1].toLowerCase()}${v.rd[m] > 0 && v.fat[m] >= 0.1 ? ', encore ≈ ' + hTxt(v.rd[m]) : ''} · ${fmt(v.vol[m])} séries cette semaine`; },
});
