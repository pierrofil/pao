/* PAO v2.9 — niveaux de mouvement (pompes genoux, tractions assistées…) et remplacements permanents, par profil */
'use strict';

/* l : du plus difficile au plus facile. top : variantes encore plus dures ou spéciales, traitées comme le 1er échelon.
   deb / fac : niveau choisi par les réglages rapides « Débutant » et « En douceur ». Ordre des pompes : Ebben 2011 ; les autres : choix de l’appli. */
const LADDERS = [
  { k: 'pompes', n: 'Pompes', top: ['pompes_declinees', 'pompes_swiss', 'pompes_expl', 'pompes_serrees', 'pompes_archer', 'pompes_deficit', 'pompes_trx', 'pompes_epaule'], l: ['pompes', 'pompes_neg', 'pompes_inclinees', 'pompes_genoux', 'pompes_hautes', 'pompes_mur'], deb: 'pompes_genoux', fac: 'pompes_mur' },
  { k: 'tractions', n: 'Tractions', top: ['tractions_sup', 'tractions_neutre'], l: ['tractions', 'tractions_neg', 'tractions_assist', 'rowing_inverse', 'tirage_elast', 'suspension'], deb: 'tractions_assist', fac: 'tirage_elast' },
  { k: 'dips', n: 'Dips', top: [], l: ['dips', 'dips_banc', 'dips_banc_genoux'], deb: 'dips_banc', fac: 'dips_banc_genoux' },
  { k: 'pike', n: 'Pompes piquées', top: ['hspu', 'hspu_neg', 'pike_box'], l: ['pike', 'pike_mains'], deb: 'pike', fac: 'pike_mains' },
  { k: 'fentes', n: 'Fentes', top: ['bulgare', 'pistol', 'pistol_libre', 'cossack', 'fente_croisee', 'fente_barre', 'fente_oh', 'fente_disque', 'fente_sac'], l: ['fente_marchee', 'fente_avant', 'fente_arr', 'split_squat', 'fente_appui'], deb: 'split_squat', fac: 'fente_appui' },
  { k: 'squat', n: 'Squat', top: [], l: ['squat_goblet', 'squat_pdc', 'squat_chaise', 'squat_appui'], deb: 'squat_goblet', fac: 'squat_chaise' },
  { k: 'burpees', n: 'Burpees', top: ['burpee', 'burpee_saut', 'burpee_box', 'burpee_barre'], l: ['burpee_simple', 'burpee_haut'], deb: 'burpee_simple', fac: 'burpee_haut', std: 'Burpee complet' },
  { k: 'sauts', n: 'Sauts', top: ['drop_jump', 'broad_jump', 'cmj', 'squat_jump', 'box_jump_assis'], l: ['box_jump', 'box_bas', 'box_montee'], deb: 'box_bas', fac: 'box_montee' },
  { k: 'planche', n: 'Planche', top: ['planche_swiss', 'pot_swiss', 'planche_epaule', 'planche_commando'], l: ['planche', 'planche_genoux', 'planche_haute'], deb: 'planche_genoux', fac: 'planche_haute' },
  { k: 'planche_lat', n: 'Planche latérale', top: ['copenhague'], l: ['planche_lat', 'planche_lat_genoux'], deb: 'planche_lat_genoux', fac: 'planche_lat_genoux' },
  { k: 'abdos', n: 'Abdos à la barre', top: [], l: ['t2b', 'releves', 'releves_genoux', 'genoux_assis', 'dead_bug'], deb: 'releves_genoux', fac: 'dead_bug' },
  { k: 'situp', n: 'Sit-ups', top: ['v_up'], l: ['sit_up', 'crunch_sol'], deb: 'crunch_sol', fac: 'crunch_sol' },
  { k: 'ischios', n: 'Ischios au sol', top: [], l: ['nordic', 'leg_curl_swiss', 'leg_curl_glisse'], deb: 'leg_curl_swiss', fac: 'leg_curl_glisse' },
  { k: 'atr', n: 'Équilibre sur les mains', top: [], l: ['atr_tenue', 'atr_box', 'planche'], deb: 'atr_box', fac: 'planche' },
  { k: 'course', n: 'Course dans les WOD', top: [], l: ['course_pied', 'marche_rapide'], deb: 'course_pied', fac: 'marche_rapide' },
];
LADDERS.forEach(f => { f.top = f.top.filter(id => EX[id]); f.l = f.l.filter(id => EX[id]); });
const EASY = new Set(['pompes_neg', 'pompes_genoux', 'pompes_hautes', 'pompes_mur', 'tractions_neg', 'suspension', 'dips_banc_genoux', 'fente_appui', 'squat_chaise', 'squat_appui', 'planche_genoux', 'planche_haute', 'planche_lat_genoux', 'releves_genoux', 'genoux_assis', 'crunch_sol', 'burpee_simple', 'burpee_haut', 'box_bas', 'box_montee', 'atr_box', 'leg_curl_glisse', 'marche_rapide']);
const famOf = id => LADDERS.find(f => f.l.includes(id) || f.top.includes(id)) || null;
const famRank = (f, id) => f.top.includes(id) ? -1 : f.l.indexOf(id);
/* réglages du profil, puis ceux reçus avec le programme du coach */
const lvOf = (p, k) => { const v = p.vlv || {}; return k in v ? v[k] : ((p.program && p.program.vlv) || {})[k] || null; };
const swOf = p => ({ ...((p.program && p.program.swap) || {}), ...(p.swap || {}) });
/* exercice réellement proposé à cette personne */
function vSub(p, id) {
  const sw = swOf(p)[id]; if (sw && EX[sw]) return sw;
  const f = famOf(id), lv = f && lvOf(p, f.k); if (!lv || !f.l.includes(lv)) return id;
  const r = famRank(f, id), t = famRank(f, lv); if (r >= t) return id;
  const own = equipSet(p), ok = i => eqOK(EX[i], own);
  return [...f.l.slice(t), ...f.l.slice(Math.max(0, r + 1), t).reverse()].find(ok) || id; // matériel absent : la variante plus facile, sinon la plus proche
}
/* propositions automatiques : ni trop dures pour la personne, ni variantes faciles non demandées */
const vAuto = (p, id) => !EX[id].man && vSub(p, id) === id && (!EASY.has(id) || (f => !!f && lvOf(p, f.k) === id)(famOf(id)));
const vsTxt = sl => (sl.vs ? `<div class="tiny" style="color:var(--c4)">à la place de : ${esc(EX[sl.vs].n)} (ton niveau)</div>` : '') + pfAsk(sl);
weekSlots = (base => function (prog, wk, ti, profile) {
  return base(prog, wk, ti, profile).map(sl => { const id = vSub(profile, sl.ex); return id === sl.ex ? sl : Object.assign(sl, { vs: sl.ex, ex: id }); });
})(weekSlots);
A.csStart = (base => el => { base(el); const s = DB.draft, p = P(); if (!s || s._lv) return; s._lv = 1; const { pr, wk } = sessCtx(); s.exercises = s.exercises.map(e => { const id = vSub(p, e.ex); return id === e.ex || e.sets.some(x => x.done) ? e : makeSessionEx(pr, wk, -1, { ex: id, role: e.role, fixed: e.fixed, ss: e.ss }, p, false); }); save(); renderSession(); })(A.csStart);
function lvStation(s, p) {
  const id = vSub(p, s.ex); if (id === s.ex) return s;
  const reps = s.ex === 'burpee_saut'; return { ...s, ex: id, n: EX[id].n, sub: s.n, lvl: true, ...(reps ? { q: hyxRound(s.q / 2, 'reps'), u: 'reps' } : {}) };
}
const duoLv = (p, id) => { const v = vSub(p, id); return v === id ? '' : `<div class="tiny" style="color:var(--acc)">Pour moi : ${esc(EX[v].n)}</div>`; };

/* ================= Page des niveaux ================= */
const lvSummary = p => { const a = LADDERS.filter(f => lvOf(p, f.k)), n = Object.keys(swOf(p)).length; return a.length || n ? [...a.map(f => EX[lvOf(p, f.k)].n), ...(n ? [`${n} remplacement${n > 1 ? 's' : ''} permanent${n > 1 ? 's' : ''}`] : [])].join(' · ') : 'Tous les mouvements en version classique.'; };
const lvCard = p => `<div class="card"><div class="row between"><h3>🪜 Niveaux et remplacements</h3><button class="btn sm primary" data-a="tool" data-v="niveaux">Régler</button></div><p class="small muted">${esc(lvSummary(p))}</p></div>`;
function toolLevels() {
  const p = P(), own = equipSet(p), sw = Object.entries(swOf(p));
  return `<div class="card"><h2>🪜 Niveaux de ${esc(p.name)}</h2><p class="small muted">Choisis la variante que tu sais faire. Pour les tractions, pompes, dips et abdos, indique aussi combien tu en fais : PAO cale tes séances dessus. Tu peux tout changer à tout moment.</p>
      <div class="field"><span>Réglage rapide</span><div class="row" style="gap:6px"><button class="btn sm" data-a="lvAll" data-v="">Tout en classique</button><button class="btn sm" data-a="lvAll" data-v="deb">Débutant</button><button class="btn sm" data-a="lvAll" data-v="fac">En douceur</button></div></div></div>
    ${LADDERS.map(f => { const lv = lvOf(p, f.k), std = f.std || EX[f.l[0]].n; return `<div class="card"><label class="field" style="margin:0"><span><b>${f.n}</b></span><select data-lv="${f.k}"><option value="">${esc(std)} (classique)</option>${f.l.slice(f.std ? 0 : 1).map(id => `<option value="${id}" ${lv === id ? 'selected' : ''}>${esc(EX[id].n)}${eqOK(EX[id], own) ? '' : ' (matériel absent)'}</option>`).join('')}</select></label>${pfRow(p, f)}</div>`; }).join('')}
    <div class="card"><h3>Remplacements permanents</h3><p class="small muted">Pour n’importe quel exercice : une douleur, une machine absente, une préférence…</p>
      ${sw.length ? `<div class="list">${sw.map(([a, b]) => EX[a] && EX[b] ? `<div class="it"><span class="small">${esc(EX[a].n)}<br><b>→ ${esc(EX[b].n)}</b></span><button class="btn sm ghost" data-a="swDel" data-v="${a}" aria-label="Retirer">✕</button></div>` : '').join('')}</div>` : ''}
      <button class="btn block" style="margin-top:8px" data-a="swNew">+ Remplacer toujours un exercice</button></div>
    <p class="tiny dim" style="margin:12px 4px">De haut en bas, les variantes vont de la plus dure à la plus facile. Pour les pompes, l’ordre suit la part du poids du corps mesurée (64 % en classique, 49 % sur les genoux). Pour le reste, c’est un choix de l’appli.</p>`;
}
function setLv(p, k, id) { (p.vlv = p.vlv || {})[k] = id || null; }

/* ================= Dans la séance : plus facile / plus difficile ================= */
function lvBar(e, ei) {
  const f = famOf(e.ex); if (!f) return '';
  const r = famRank(f, e.ex), own = equipSet(P()), ok = id => eqOK(EX[id], own), dn = f.l.slice(r + 1).find(ok), up = r > 0 ? f.l.slice(0, r).reverse().find(ok) : null;
  return `<div class="row" style="gap:6px;margin:10px 12px 8px">${dn ? `<button class="btn sm" data-a="lvGo" data-e="${ei}" data-v="${dn}">− Plus facile</button>` : ''}${up ? `<button class="btn sm" data-a="lvGo" data-e="${ei}" data-v="${up}">+ Plus dur</button>` : ''}<button class="btn sm ghost" data-a="lvPick" data-v="${ei}">Variantes</button></div>`;
}
/* change la variante en gardant les séries déjà faites : elles restent sous l’ancien exercice */
function lvApply(ei, id) {
  const s = DB.draft, p = P(), { pr, wk } = sessCtx(), old = s.exercises[ei], done = old.sets.filter(x => x.done && x.type !== 'warm'), left = old.sets.filter(x => !x.done && x.type === 'work').length;
  const ne = makeSessionEx(pr, wk, s.ti, { ex: id, role: ['core', 'cond', 'plyo'].includes(EX[id].t) ? EX[id].t : ['core', 'cond', 'plyo'].includes(old.role) ? 'acc' : old.role, fixed: old.fixed, ss: old.ss }, p, s.light);
  if (done.length) { const w = ne.sets.filter(x => x.type === 'work'); ne.sets = (left ? w.slice(0, left) : w.slice(0, 1)); while (ne.sets.length < left) ne.sets.push({ ...ne.sets[0] }); old.sets = old.sets.filter(x => x.done); old.ss = false; s.exercises.splice(ei + 1, 0, ne); } else s.exercises[ei] = ne;
  save(); renderSession();
}
/* conseil : 2 dernières séances réussies au haut de la fourchette, sans aller au bout */
function lvReady(p) {
  for (const f of LADDERS) {
    const lv = lvOf(p, f.k); if (!lv || (p.lvNo || {})[f.k] >= addDaysISO(todayISO(), -14)) continue;
    const i = f.l.indexOf(lv), own = equipSet(p), up = f.l.slice(0, i).reverse().find(id => eqOK(EX[id], own)); if (!up && !(i === 0 && f.std)) continue;
    const h = (p.sessions || []).filter(s => !s.express).map(s => s.exercises.find(e => e.ex === lv && e.sets.some(x => x.done && x.type === 'work'))).filter(Boolean).slice(-2);
    if (h.length === 2 && h.every(e => { const d = e.sets.filter(x => x.done && x.type === 'work'); return d.length >= 2 && d.every(x => x.reps >= ((e.presc && ((e.presc.fit && e.presc.fit.was.rMax) || e.presc.rMax)) || 12) && (!x.rpe || x.rpe <= 8)); })) return { f, lv, up: up || null };
  }
  return null;
}
function lvUpCard(p) { const r = lvReady(p); return r ? `<div class="alert info"><span class="ic">🪜</span><div>Tu maîtrises « ${esc(EX[r.lv].n)} » : objectif atteint sur tes 2 dernières séances. Tu veux essayer « ${esc(r.up ? EX[r.up].n : r.f.std)} » ?<div class="row" style="margin-top:8px"><button class="btn sm primary" data-a="lvUp" data-k="${r.f.k}" data-v="${r.up && r.f.l.indexOf(r.up) > 0 ? r.up : r.up && r.f.std ? r.up : ''}">Oui, je monte</button><button class="btn sm" data-a="lvNo" data-k="${r.f.k}">Pas encore</button></div></div></div>` : ''; }
/* fiche d’un exercice : échelle des variantes et remplacement permanent */
function lvInfo(id) {
  const f = famOf(id), p = P();
  return `${f ? `<h3 style="margin-top:14px">Variantes, de la plus dure à la plus facile</h3><div class="list">${f.l.map(x => `<div class="it"><span class="small">${x === id ? `<b>${esc(EX[x].n)}</b>` : esc(EX[x].n)}</span><button class="btn sm ${lvOf(p, f.k) === x ? 'primary' : ''}" data-a="lvSet" data-k="${f.k}" data-v="${x}">${lvOf(p, f.k) === x ? 'Mon niveau ✓' : 'Mon niveau'}</button></div>`).join('')}</div>` : ''}<button class="btn block" style="margin-top:10px" data-a="swFrom" data-v="${id}">Toujours remplacer par un autre exercice</button>`;
}
const lvRe = () => { const y = scrollY; render(); scrollTo(0, y); };
function swSave(a, b) { const p = P(); if (a === b) { toast('Choisis un autre exercice'); return; } p.swap = p.swap || {}; Object.keys(p.swap).forEach(k => { if (p.swap[k] === a && k === b) delete p.swap[k]; }); p.swap[a] = b; save(); closeModal(); lvRe(); toast(`${EX[a].n} → ${EX[b].n}, partout`); }
Object.assign(A, {
  lvAll: el => { const p = P(), v = el.dataset.v; LADDERS.forEach(f => setLv(p, f.k, v && (f[v] !== f.l[0] || f.std) ? f[v] : null)); save(); lvRe(); toast('Niveaux mis à jour'); },
  lvSet: el => { const p = P(), f = LADDERS.find(x => x.k === el.dataset.k), v = el.dataset.v; setLv(p, f.k, v === f.l[0] && !f.std ? null : v); save(); closeModal(); lvRe(); toast('Mon niveau : ' + EX[v].n); },
  lvUp: el => { setLv(P(), el.dataset.k, el.dataset.v || null); save(); lvRe(); toast('Niveau supérieur, bravo !'); },
  lvNo: el => { const p = P(); (p.lvNo = p.lvNo || {})[el.dataset.k] = todayISO(); save(); lvRe(); },
  lvGo: el => { const v = el.dataset.v, f = famOf(v); lvApply(+el.dataset.e, v); UI.lvLast = { k: f.k, v }; lvAsk(f, v); },
  lvPick: el => { const ei = +el.dataset.v, e = DB.draft.exercises[ei], f = famOf(e.ex), own = equipSet(P()); openModal(`<h2>${esc(f.n)} : variantes</h2><p class="small muted">De la plus dure à la plus facile.</p><div class="list">${[...f.top, ...f.l].map(id => `<div class="it" ${id === e.ex ? '' : `data-a="lvGo" data-e="${ei}" data-v="${id}" style="cursor:pointer"`}><div><b>${esc(EX[id].n)}</b>${eqOK(EX[id], own) ? '' : '<div class="tiny dim">matériel absent</div>'}</div>${id === e.ex ? '<span class="chip ok">Actuel</span>' : '<span class="btn sm">Choisir</span>'}</div>`).join('')}</div><button class="btn block" style="margin-top:10px" data-a="closeModal">Fermer</button>`); },
  lvKeep: () => { const { k, v } = UI.lvLast, f = LADDERS.find(x => x.k === k); setLv(P(), k, f.top.includes(v) || (v === f.l[0] && !f.std) ? null : v); save(); closeModal(); toast('Gardé pour les prochaines séances'); },
  swNew: () => exPicker('Quel exercice remplacer ?', a => A.swFrom({ dataset: { v: a } }), null, () => closeModal()),
  swFrom: el => { const a = el.dataset.v; exPicker(`Remplacer « ${EX[a].n} » par…`, b => swSave(a, b), null, () => closeModal()); },
  swDel: el => { const p = P(), k = el.dataset.v; if (p.swap) delete p.swap[k]; if (p.program && p.program.swap) delete p.program.swap[k]; save(); lvRe(); },
});
function lvAsk(f, v) { openModal(`<h2>${esc(EX[v].n)}</h2><p class="small muted">C’est changé pour aujourd’hui. Tu veux garder ce niveau pour les prochaines séances ?</p><button class="btn primary block" data-a="lvKeep">Oui, à partir de maintenant</button><button class="btn block" style="margin-top:8px" data-a="closeModal">Non, juste aujourd’hui</button>`); }
document.addEventListener('change', e => { const k = e.target.dataset.lv; if (!k) return; setLv(P(), k, e.target.value); save(); toast('Niveau enregistré'); });
