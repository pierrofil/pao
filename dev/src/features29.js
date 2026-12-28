/* PAO v3.16 — Suivi → Progrès dès la première séance : courbe des charges quand il n’y a pas de 1RM, période au choix, progrès dans le bilan */
'use strict';

/* ================= Meilleure série de chaque séance ================= */
/* Le 1RM n’est estimé que sur 12 reps au plus, réserve comprise (e1rmReliable). En séries longues, « Progrès » restait donc vide : 4 semaines en hypertrophie, toujours en sport santé ou endurance.
   Ici, rien n’est estimé : on montre la série la plus lourde de chaque séance (à charge égale, celle qui a le plus de reps), ou le plus de reps, de secondes ou de mètres sans charge. Choix de l’appli. */
const pgHeavy = (a, b) => b.kg - a.kg || b.n - a.n, pgLong = (a, b) => b.n - a.n;
/* H : [{ s, e }] du plus ancien au plus récent. Renvoie { kg: vrai si on suit la charge, u: unité, L: [{ d, kg, n, x, e }] } ou null */
function pgPoints(ex, H, p) {
  const u = H.length ? uTxt(H[H.length - 1].e.presc, ex) : '', bw = isBW(ex), load = isLoadable(ex, p);
  let S = H.filter(h => uTxt(h.e.presc, ex) === u).flatMap(({ s, e }) => e.sets.filter(x => x.done && x.type === 'work' && x.reps > 0).map(x => ({ d: s.d, id: s.id, kg: num(x.kg) || 0, n: +x.reps, x, e, el: e.bwMode === 'assist' && !x.kg })));
  if (load) S = S.filter(o => o.kg); // le poids n’a pas été noté : la série ne dit rien
  if (S.some(o => !o.el)) S = S.filter(o => !o.el); // élastique d’aide : on ne mélange pas avec les séries sans aide
  if (!S.length) return null;
  const days = f => { const m = new Map(); S.filter(f).forEach(o => m.set(o.d, (m.get(o.d) || 0) + 1)); return m.size; };
  const kg = load || days(o => o.kg) > days(o => !o.kg); if (!kg) S = S.filter(o => !o.kg); // sans charge le plus souvent : on suit les reps
  const by = new Map(); S.sort(kg ? pgHeavy : pgLong).forEach(o => { if (!by.has(o.d)) by.set(o.d, o); });
  return { kg, u, bw, L: [...by.values()].sort((a, b) => a.d.localeCompare(b.d)) };
}
/* un seul passage sur les séances : exercice → ses séances */
function pgAll(p) {
  const m = new Map(); [...(p.sessions || [])].sort((a, b) => sessKey(a).localeCompare(sessKey(b))).forEach(s => { if (!s.express) s.exercises.forEach(e => { if (EX[e.ex]) (m.get(e.ex) || m.set(e.ex, []).get(e.ex)).push({ s, e }); }); });
  const out = new Map(); m.forEach((H, id) => { const g = pgPoints(EX[id], H, p); if (g) out.set(id, g); }); return out;
}
const pgBest = g => [...g.L].reverse().sort(g.kg ? pgHeavy : pgLong)[0]; // à égalité : la plus récente
const pgUnit = (g, n) => g.u || (n > 1 ? ' reps' : ' rep');
const pgTxt = (o, id, g, p) => setTxt({ ...o.x, rpe: null }, EX[id], o.e.presc, p) + (!g.u && !o.kg ? pgUnit(g, o.n) : '');
/* ce qui a été gagné depuis le premier point ; rien n’est affiché en cas de baisse (décharge, reprise, autre zone de reps) */
function pgGain(g, id, p) {
  const a = g.L[0], b = pgBest(g), two = loadInfo(EX[id], p).n === 2 ? ' par haltère' : ''; if (g.L.length < 2) return '';
  if (g.kg && b.kg > a.kg) return `+${fmt(Math.round((b.kg - a.kg) * 100) / 100)} kg${two}`;
  const n = g.kg ? Math.max(...g.L.filter(o => o.kg === a.kg).map(o => o.n)) - a.n : b.n - a.n;
  return n > 0 ? `+${fmt(n)}${pgUnit(g, n)}${g.kg ? ' au même poids' : ''}` : '';
}

/* ================= Courbes : beaucoup de points, plusieurs années ================= */
const yearOf = d => d.slice(0, 4), fdateY = (d, y) => fdate(d) + (y ? ' ' + yearOf(d) : '');
lineChart = (base => function (pts, o) {
  let h = base(pts, o); if (!pts.length) return h;
  if (pts.length > 30) { let i = 0; h = h.replace(/r="4" fill="[^"]*" stroke="var\(--s1\)" stroke-width="2"/g, m => ++i === pts.length ? m : 'r="0" fill="none"'); } // la ligne et le dernier point ; chaque point reste à toucher
  if (yearOf(pts[0].x) !== yearOf(todayISO())) { let i = 0; h = h.replace(/data-t="[^"]*?( : )/g, () => { const q = pts[i++]; return `data-t="${esc(fdateY(q.x, 1))} : `; }).replace(/(<text x="34" y="164">)[^<]*/, `$1${fdateY(pts[0].x, 1)}`).replace(/(<text x="330" y="164" text-anchor="end">)[^<]*/, `$1${fdateY(pts[pts.length - 1].x, 1)}`); }
  return h;
})(lineChart);

/* ================= Suivi → Progrès ================= */
const PG_PER = [[91, '3 mois'], [365, '1 an'], [0, 'Tout']];
const pgE1 = p => Object.keys(p.e1rm || {}).filter(id => EX[id] && p.e1rm[id].length);
function pgCard(p, all, e1) {
  const id = UI.suiviEx, ex = EX[id], li = loadInfo(ex, p), g0 = all.get(id), has1 = e1.includes(id), one = has1 && !(UI.pgMode === 'kg' && g0), oth = [...all.keys()].filter(x => !e1.includes(x));
  const full = one ? p.e1rm[id].map(x => ({ ...x })) : g0.L, d0 = full[0].d, span = Math.round((Date.parse(todayISO()) - Date.parse(d0)) / 864e5), per = PG_PER.filter(([n]) => !n || span > n), cur = per.some(([n]) => n === UI.pgPer) ? UI.pgPer : 0;
  const L = cur ? full.filter(x => x.d >= addDaysISO(todayISO(), -cur)) : full, since = cur ? `en ${PG_PER.find(([n]) => n === cur)[1]}` : one ? 'depuis le début' : 'depuis la première fois', Y = L.length && yearOf(L[0].d) !== yearOf(todayISO());
  const opt = x => `<option value="${x}" ${x === id ? 'selected' : ''}>${esc(EX[x].n)}</option>`, az = l => [...l].sort((a, b) => EX[a].n.localeCompare(EX[b].n, 'fr'));
  const sel = e1.length && oth.length ? `<optgroup label="Avec 1RM estimé">${e1.map(opt).join('')}</optgroup><optgroup label="Autres exercices faits">${az(oth).map(opt).join('')}</optgroup>` : (e1.length ? e1 : az(oth)).map(opt).join('');
  const seg = (a, l, on) => `<div class="seg pgseg">${l.map(([v, t]) => `<button class="${v === on ? 'on' : ''}" data-a="${a}" data-v="${v}">${t}</button>`).join('')}</div>`;
  let h = `<div class="card"><label class="field"><span>Exercice</span><select data-f="suiviEx">${sel}</select></label>${e1.length + oth.length > 5 ? '<button class="btn sm" data-a="suiviPick" style="margin-bottom:8px">Rechercher un mouvement</button>' : ''}${has1 && g0 ? seg('pgMode', [['1rm', '1RM estimé'], ['kg', g0.kg ? 'Charges' : 'Séries']], one ? '1rm' : 'kg') : ''}`, pick = per.length > 1 ? seg('pgPer', per, cur) : '';
  if (!L.length) return h + `<p class="small muted" style="margin:14px 0 4px">Pas de séance avec cet exercice sur cette période.</p>${pick}</div>`;
  const chip = (t, k) => t ? `<span class="chip ${k}">${t} ${since}</span>` : '';
  if (one) {
    const a = L[0].v, z = L[L.length - 1].v, dl = a ? (z - a) / a * 100 : 0, by = {}; L.forEach(x => { by[x.d] = x.v; });
    h += `<div class="row between"><div><div class="tiny dim">1RM estimé actuel</div><div class="hero-n">${fmt(z)} kg</div>${bwCoef(ex) ? `<div class="tiny dim">${e1Sub(ex, z, p)}</div>` : ''}${li.lt === 'halteres' || li.lt === 'kb' ? `<div class="tiny dim">par ${li.lt === 'kb' ? 'kettlebell' : 'haltère'}</div>` : ''}</div>${chip(`${dl >= 0 ? '+' : ''}${fmt(Math.round(dl * 10) / 10)} %`, dl >= 0 ? 'ok' : 'warn')}</div>
      ${lineChart(Object.entries(by).map(([x, y]) => ({ x, y })), { color: 'var(--c1)', unit: 'kg', id: 'e1' })}${pick}
      <details class="data"><summary>Voir les données</summary><table class="t"><tr><th>Date</th><th>1RM estimé</th><th>Origine</th></tr>${L.slice().reverse().map(x => `<tr><td>${fdateY(x.d, Y)}</td><td>${fmt(x.v)} kg</td><td>${x.src === 'test' ? 'Test' : x.src === 'manuel' ? 'Saisie' : 'Séance'}</td></tr>`).join('')}</table></details>`;
  } else {
    const g = { ...g0, L }, b = pgBest(g), rm = !has1 && !g.u && rmOK(ex, p) && ex.t !== 'plyo';
    h += `<div class="row between"><div><div class="tiny dim">${g.kg ? 'Ta série la plus lourde' : 'Ta meilleure série'}</div><div class="hero-n pgn">${pgTxt(b, id, g, p)}</div><div class="tiny dim">${[g.kg ? li.lt === 'halteres' ? 'poids d’un haltère' : li.lt === 'kb' ? 'poids d’une kettlebell' : '' : '', ex.uni ? 'par côté' : '', fdateY(b.d, Y)].filter(Boolean).join(' · ')}</div></div>${chip(pgGain(g, id, p), 'ok')}</div>
      ${lineChart(L.map(o => ({ x: o.d, y: g.kg ? o.kg : o.n })), { color: 'var(--c1)', unit: g.kg ? 'kg' : pgUnit(g, 2).trim(), id: 'pg' })}${pick}
      <p class="tiny dim" style="margin:6px 0 0">${g.kg ? 'Un point par séance : ta série la plus lourde.' : 'Un point par séance : ta plus longue série.'} Une baisse est normale en semaine légère ou à la reprise.</p>
      <details class="data"><summary>Voir les données</summary><table class="t"><tr><th>Date</th><th>Série</th></tr>${L.slice().reverse().map(o => `<tr><td>${fdateY(o.d, Y)}</td><td>${pgTxt(o, id, g, p)}</td></tr>`).join('')}</table></details>
      ${rm ? '<details class="data"><summary>Et le 1RM ?</summary><p class="small muted" style="margin:0">C’est le poids maximal que tu pourrais soulever une seule fois. Au-delà d’une dizaine de reps, le calcul devient moins précis (Reynolds 2006). PAO s’arrête à 12, reps en réserve comprises (choix de l’appli). Tu n’en as pas besoin pour progresser.</p></details>' : ''}`;
  }
  return h + '</div>';
}
function pgList(p, all, e1) {
  const l = [...all].filter(([id]) => !e1.includes(id) && !(p.best || {})[id]).sort((a, b) => { const x = a[1].L, y = b[1].L; return y[y.length - 1].d.localeCompare(x[x.length - 1].d) || EX[a[0]].n.localeCompare(EX[b[0]].n, 'fr'); }); if (!l.length) return '';
  const row = ([id, g]) => { const u = pgGain(g, id, p); return `<button class="it recb" data-a="exInfo" data-v="${id}"><span>${esc(EX[id].n)}</span><span class="pgr"><b>${pgTxt(pgBest(g), id, g, p).replace(/ /g, '\u00a0')}</b>${u ? `<small class="pgu">${u}</small>` : ''}</span></button>`; };
  return `<div class="card"><h3>Meilleures séries</h3><p class="tiny dim" style="margin:0 0 4px">Exercices sans 1RM estimé. En vert : ce que tu as gagné depuis la première fois.</p><div class="list">${l.slice(0, 8).map(row).join('')}</div>${l.length > 8 ? `<details class="data"><summary>Voir ${l.length > 9 ? `les ${l.length - 8} autres` : 'le dernier'}</summary><div class="list">${l.slice(8).map(row).join('')}</div></details>` : ''}</div>`;
}
suiviProg = (base => function () {
  const p = P(), e1 = pgE1(p), all = pgAll(p), want = UI.suiviEx;
  if (!e1.length && !all.size) { const h = base(); return (p.sessions || []).length ? h.replace(/Pas encore de données\.<br>[^<]*/, 'Pas encore de courbe.<br>Note le poids de tes séries pendant la séance : ta progression s’affichera ici.') : h; }
  const t = document.createElement('div'); t.innerHTML = base(); // garde les cartes « Records » ; la carte de la courbe et l’écran vide sont remplacés
  const old = t.querySelector('select[data-f=suiviEx]'); if (old) old.closest('.card').remove(); t.querySelectorAll('.card.empty').forEach(x => x.remove());
  UI.suiviEx = want && (e1.includes(want) || all.has(want)) ? want : e1[0] || [...all].sort((a, b) => !!pgGain(b[1], b[0], p) - !!pgGain(a[1], a[0], p) || b[1].L.length - a[1].L.length)[0][0]; // d’abord un exercice qui a progressé
  return pgCard(p, all, e1) + t.innerHTML + pgList(p, all, e1);
})(suiviProg);
A.pgMode = el => { UI.pgMode = el.dataset.v; render(); };
A.pgPer = el => { UI.pgPer = +el.dataset.v; render(); };
A.suiviPick = () => { const p = P(), ok = new Set([...pgE1(p), ...pgAll(p).keys()]); exPicker('Voir les progrès sur…', id => { UI.suiviEx = id; render(); }, e => ok.has(e.id)); };
/* fiche d’un exercice : la courbe aussi quand il n’y a pas de 1RM */
exMine = (base => function (id) {
  const h = base(id), p = P(); if (!h || UI.sessionOpen || h.includes('data-a="exCurve"')) return h;
  return pgPoints(EX[id], exHist(id, p).reverse(), p) ? h.replace(/<\/div>\s*$/, `<button class="btn sm" data-a="exCurve" data-v="${id}">Voir ma courbe</button></div>`) : h;
})(exMine);

/* ================= Progrès dans le bilan de séance ================= */
/* Jamais un reproche : seulement ce qui monte. Une série notée 2 points de RPE ou plus au-dessus de la consigne ne compte pas, pour ne pas pousser à forcer (choix de l’appli). Pas de doublon avec les records de 1RM. */
/* Mémoire par exercice (et par unité ; élastique d’aide à part) : le plus de reps déjà faites à chaque charge. La même règle sert au bilan et aux trophées. */
const pgOver = (x, e) => { const lim = num((e.presc || {}).rpe); return !!lim && x.rpe >= lim + 2; };
function pgTracks(e, p) { // séries qui comptent, rangées par piste
  const ex = EX[e.ex], load = isLoadable(ex, p), u = uTxt(e.presc, ex), m = new Map();
  e.sets.forEach(x => { if (!x.done || x.type !== 'work' || !(x.reps > 0)) return; const kg = num(x.kg) || 0; if (load && !kg) return; const k = `${e.ex}|${u}|${e.bwMode === 'assist' && !x.kg ? 1 : ''}`; (m.get(k) || m.set(k, []).get(k)).push({ kg, n: +x.reps, x, e }); });
  return m;
}
/* ce qui n’avait jamais été fait : une charge plus lourde, ou plus de reps à une charge déjà faite (sans l’avoir déjà fait plus lourd). La charge d’abord. */
function pgBeat(old, l) {
  if (!old || !old.size) return null; const top = Math.max(...old.keys());
  return l.filter(o => !pgOver(o.x, o.e) && (o.kg > top || (old.has(o.kg) && ![...old].some(([kg, n]) => kg >= o.kg && n >= o.n)))).sort(pgHeavy)[0] || null;
}
const pgLearn = (old, l) => { l.forEach(o => old.set(o.kg, Math.max(old.get(o.kg) || 0, o.n))); return old; };
function sessProgress(s, p) {
  if (s.express) return []; const rec = new Set(sessRecords(s, p).map(r => r.ex)), mem = new Map(), out = [], seen = new Set(), k0 = sessKey(s), ids = new Set(s.exercises.map(e => e.ex));
  p.sessions.forEach(x => { if (x.id === s.id || x.express || !(sessKey(x) < k0)) return; x.exercises.forEach(e => { if (ids.has(e.ex) && EX[e.ex]) pgTracks(e, p).forEach((l, k) => mem.set(k, pgLearn(mem.get(k) || new Map(), l))); }); });
  const mine = new Map(); s.exercises.forEach(e => { if (EX[e.ex]) pgTracks(e, p).forEach((l, k) => mine.set(k, [...(mine.get(k) || []), ...l])); });
  mine.forEach((l, k) => {
    const id = k.split('|')[0], old = mem.get(k), b = pgBeat(old, l); if (!b || rec.has(id) || seen.has(id)) return; seen.add(id);
    const g = { u: uTxt(b.e.presc, EX[id]) }, at = (kg, n) => pgTxt({ ...b, kg, n, x: { ...b.x, kg, reps: n } }, id, g, p), top = Math.max(...old.keys());
    out.push({ ex: id, t: b.kg > top ? `${at(top, old.get(top))} → <b>${at(b.kg, b.n)}</b>` : `${b.kg ? at(b.kg, old.get(b.kg)) : fmt(old.get(0))} → <b>${fmt(b.n)}${pgUnit(g, b.n)}</b>` });
  });
  return out;
}
/* semaine de décharge prévue au programme, ou séance allégée : moins de kilos soulevés est voulu, pas un recul */
function easyWhy(s, p) {
  if (s.light) return 'séance allégée'; if (!s.week || s.express) return '';
  const pr = [p.program, ...(p.archives || [])].filter(x => x && x.plan && x.createdAt && x.createdAt <= s.d).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0], w = pr && pr.plan[s.week - 1];
  return w && w.deload ? 'semaine légère' : '';
}
recapHTML = (base => function (s, p) {
  let h = base(s, p); const prev = p.sessions.filter(x => x.id !== s.id && x.name === s.name && sessKey(x) < sessKey(s)).pop(), a = easyWhy(s, p), b = prev ? easyWhy(prev, p) : '';
  if (prev && !a !== !b) h = h.replace(/Tonnage (<span class="chip (?:ok|warn)?">[^<]*<\/span>|non comparable)<\/div>/, a ? `C’est une ${a} : en faire moins, c’est prévu.</div>` : `C’était une ${b} : pas de comparaison.</div>`);
  const l = sessProgress(s, p), k = h.indexOf('<h3 style="margin-top:12px">Exercices</h3>'); if (!l.length || k < 0) return h;
  return `${h.slice(0, k)}<h3>📈 Tu as progressé</h3><div class="list">${l.map(r => `<div class="it"><span>${esc(EX[r.ex].n)}</span><span class="small pgr">${r.t}</span></div>`).join('')}</div>${h.slice(k)}`;
})(recapHTML);
