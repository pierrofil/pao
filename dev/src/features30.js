/* PAO v3.17 — Suivi rangé en 4 onglets, disques à mettre sous la série en cours, trophées « Records » pour les charges et les reps */
'use strict';

/* ================= Suivi : 4 onglets, 2 vues chacun ================= */
/* Les 8 vues restent les mêmes (UI.suivi garde les mêmes valeurs). « Tout déplier » (Profil → Apparence) garde les 8 onglets. */
const SV_G = [['Progrès', [['prog', 'Courbes et records'], ['comp', 'Comparer']]], ['Séances', [['hist', 'Historique'], ['cal', 'Calendrier']]], ['Fatigue', [['muscles', 'Muscles'], ['load', 'Charge']]], ['Corps', [['body', 'Mesures'], ['well', 'Bien-être']]]];
const svOf = k => Math.max(0, SV_G.findIndex(([, l]) => l.some(([v]) => v === k)));
viewSuivi = (base => function () {
  const h = base(); if (FLAT()) return h; const g = svOf(UI.suivi), last = UI.svLast = UI.svLast || {}; last[g] = UI.suivi; // on retrouve la dernière vue ouverte dans chaque onglet
  const b = (v, l, on, c) => `<button class="${on ? 'on' : ''}" data-a="suivi" data-v="${v}" ${on ? `aria-current="${c}"` : ''}>${l}</button>`;
  const tip = !DB.settings.sv4 && (P().sessions || []).length ? '<div class="card svtip"><b>Suivi est mieux rangé</b><p class="small muted">Rien n’a disparu : Comparer est dans Progrès, le Calendrier dans Séances, Muscles et Charge dans Fatigue, le Bien-être dans Corps.</p><button class="btn sm" data-a="svOK">Compris</button></div>' : '';
  const t = document.createElement('div'); t.innerHTML = h; const s = t.querySelector('.segw'); if (!s) return h;
  s.outerHTML = `<div class="seg sv4">${SV_G.map(([l, v], i) => b(last[i] || v[0][0], l, i === g, 'page')).join('')}</div><div class="svsub">${SV_G[g][1].map(([v, l]) => b(v, l, v === UI.suivi, 'true')).join('')}</div>${tip}`;
  return t.innerHTML;
})(viewSuivi);
A.svOK = () => { DB.settings.sv4 = 1; save(); render(); };

/* ================= Disques à mettre, sous la série en cours ================= */
/* Mêmes calculs et mêmes réglages que Outils → Disques (barre et disques de Profil → Matériel), pour le poids écrit dans la série. */
const PLC = { 25: '#e5484d', 20: '#3e8ff0', 15: '#f5c518', 10: '#3ddc97', 5: '#f2f2f2', 2.5: '#e5484d', 2: '#3e8ff0', 1.25: '#cfcfcf', 1: '#9aa', 0.5: '#bbb' };
SESS_B.plates = 'Disques à mettre sur la barre';
const plSide = l => [...new Set(l)].map(x => { const n = l.filter(y => y === x).length; return `<span class="pld"><i style="background:${PLC[x] || '#ccc'};height:${Math.round(9 + x * .4)}px"></i>${n > 1 ? `${n} × ` : ''}${fmt(x)}</span>`; }).join('<span class="dim">+</span>');
function platesLine(ex, kg, p, S) { // S : disques dans l’ordre choisi par barAt (v3.20)
  if (!(kg > 0) || loadType(ex, p) !== 'barre' || ex.load !== 'barre') return ''; const bar = (p.plates && p.plates.bar) || 20, r = platesFor(kg, p), got = Math.round((kg - r.rest) * 100) / 100;
  if (kg < bar) return `<span>Plus léger que ta barre de ${fmt(bar)} kg</span>`;
  if (!r.side.length && r.ok) return `<span>Barre seule (${fmt(bar)} kg)</span>`;
  return `<span>Par côté</span>${r.side.length ? plSide(S && S.length ? S : r.side) : '<b>rien</b>'}<span class="plb">(barre ${fmt(bar)} kg)</span>${r.ok ? '' : `<span class="plw">= ${fmt(got)} kg, il manque ${fmt(r.rest)} kg avec tes disques</span>`}`;
}
const platesBox = (ei, si, inner) => `<div class="plq" data-plq="${ei}.${si}" aria-live="polite">${inner}</div>`;
const plFor = (ei, si) => { const e = DB.draft && DB.draft.exercises[ei], x = e && e.sets[si]; return x && !(e.presc || {}).plyo ? barLine(ei, si, num(x.kg)) : ''; };
const plOn = () => !(DB.settings.sessHide || []).includes('plates');
renderSession = (base => function () {
  const r = base.apply(this, arguments), s = DB.draft; if (!s || !UI.sessionOpen || !plOn()) return r;
  const c = curSet(s); if (!c || !isLoadable(EX[s.exercises[c.ei].ex], P())) return r;
  const row = document.querySelector('#session .exc .srow.cur'); if (!row || loadType(EX[s.exercises[c.ei].ex], P()) !== 'barre') return r;
  const st = row.nextElementSibling, at = st && st.classList.contains('steps') ? st : row; at.insertAdjacentHTML('afterend', platesBox(c.ei, c.si, plFor(c.ei, c.si)));
  return r;
})(renderSession);
/* grand format : sous le poids, et pendant le repos sous la série qui vient */
const plBig = (s, c) => plOn() && c && c.si >= 0 && loadType(EX[s.exercises[c.ei].ex], P()) === 'barre' ? platesBox(c.ei, c.si, plFor(c.ei, c.si)) : '';
bigSetView = (base => function (s, c) { const h = base(s, c), b = plBig(s, c), a = b ? h.indexOf('data-k="kg"') : -1, k = a < 0 ? -1 : h.indexOf('</button></div>', a); return k < 0 ? h : h.slice(0, k + 15) + b + h.slice(k + 15); })(bigSetView);
bigRest = (base => function (s, c) { const h = base(s, c), b = plBig(s, c); return b ? h.replace(/<div class="bgs">[^<]*<\/div>/, m => m + b) : h; })(bigRest);
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.set; if (!k || e.target.dataset.k !== 'kg') return; const [ei, si] = k.split('.').map(Number); document.querySelectorAll(`[data-plq="${k}"]`).forEach(b => { b.innerHTML = barLine(ei, si, num(e.target.value)); }); });

/* ================= Trophées : records de charge, de reps, de temps ================= */
/* Un seul par exercice et par séance, et pas s’il a déjà compté comme record de 1RM. Même règle que « Tu as progressé » : une série bien plus dure que la consigne ne compte pas (choix de l’appli). */
function progEvents(p) { // [{ ex, d }]
  const top = {}, e1 = new Set(); Object.entries(p.e1rm || {}).forEach(([id, l]) => (l || []).forEach(h => { if (!(h && h.v > 0)) return; if (top[id] && h.v > top[id] + .05 && h.src === 'seance') e1.add(id + '|' + h.d); top[id] = Math.max(top[id] || 0, h.v); }));
  const mem = new Map(), out = [];
  [...(p.sessions || [])].sort((a, b) => sessKey(a).localeCompare(sessKey(b))).forEach(s => {
    if (s.express) return; const mine = new Map(), got = new Set(); s.exercises.forEach(e => { if (EX[e.ex]) pgTracks(e, p).forEach((l, k) => mine.set(k, [...(mine.get(k) || []), ...l])); });
    mine.forEach((l, k) => { const id = k.split('|')[0], old = mem.get(k); if (!got.has(id) && !e1.has(id + '|' + s.d) && pgBeat(old, l)) { got.add(id); out.push({ ex: id, d: s.d }); } mem.set(k, pgLearn(old || new Map(), l)); });
  });
  return out;
}
const progCount = p => progEvents(p).length;
troStats = (base => function (p) { const r = base(p); if (r.recE1 == null) { r.recE1 = r.rec; r.rec += progCount(p); } return r; })(troStats);
{ const f = TRO.find(x => x[0] === 'rec'); f[2] = 'Chaque fois que tu fais mieux que jamais sur un exercice : 1RM estimé, charge, reps, temps ou distance. Un par exercice et par séance. Pas la première fois, ni quand la série est bien plus dure que prévu.'; f[5].push([250, '💎', '250 records'], [500, '🚀', '500 records']); }
