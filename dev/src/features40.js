/* PAO v3.26 (suite) — séance sur une ligne, chrono en anneau, Profil sans coaché, bilan court, tests, bibliothèque et remplacements plus simples */
'use strict';

/* ================= Chrono de repos : un anneau qui se vide ================= */
const ringSvg = (n, cls) => `<svg class="ring ${cls || ''}" viewBox="0 0 44 44" width="${n}" height="${n}" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="rv" cx="22" cy="22" r="19" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0" transform="rotate(-90 22 22)"/></svg>`;
function ringSet(box, left) { // left : secondes affichées ; les 3 dernières pulsent doucement, 0 = c’est reparti
  const r = box.querySelector('.rv'), real = Math.max(0, (TIMER.end - Date.now()) / 1000); if (r) r.style.strokeDashoffset = TIMER.total ? clamp(100 - real / TIMER.total * 100, 0, 100).toFixed(1) : 0;
  box.classList.toggle('soon', left > 0 && left <= 3); box.classList.toggle('go', left <= 0);
}
/* grand format : le même anneau autour du temps (sur un petit écran, la barre reste : le gros bouton doit être visible) */
bigRest = (base => function (s, c) { return base(s, c).replace(/(<div class="bgk" id="bigClk"[^>]*>[^<]*<\/div>)/, `<div class="bgring" id="bigRing">${ringSvg(196, 'big')}$1</div>`); })(bigRest);
bigTick = (base => function () { base(); const b = $('#bigRing'); if (b) ringSet(b, Math.max(0, Math.round((TIMER.end - Date.now()) / 1000))); })(bigTick);

/* ================= Séance : une ligne au-dessus des séries ================= */
/* « Dernière fois : 3 × 10 à 60 kg » ; les autres rappels s’ouvrent en touchant la ligne. Restent toujours visibles : ta note sur l’exercice et les conseils propres à la séance (première fois, petites séries…). */
function lastShort(e, p) {
  const lp = lastPerf(e.ex, DB.draft.id); if (!lp || !lp.sets.length) return ''; const ex = EX[e.ex], u = uTxt(e.presc, ex), L = lp.sets, two = loadInfo(ex, p).n === 2 && !isBW(ex) ? '2×' : '', kg = x => num(x.kg) || 0, same = k => L.every(x => k(x) === k(L[0]));
  const w = x => isBW(ex) ? (kg(x) ? bwShort(x.kg).replace(/ × $/, '') : '') : kg(x) ? `${two}${fmt(x.kg)} kg` : '', r = same(x => x.reps) ? `${L.length > 1 ? `${L.length} × ` : ''}${L[0].reps ?? '?'}` : L.map(x => x.reps ?? '?').join(', ');
  if (!same(kg)) { const t = [...L].sort((a, b) => kg(b) - kg(a))[0]; return `jusqu’à ${w(t)} × ${t.reps ?? '?'}${u}`; } return `${r}${u || (w(L[0]) ? '' : ' reps')}${w(L[0]) ? ` ${isBW(ex) ? '·' : 'à'} ${w(L[0])}` : ''}`;
}
const TIP_GEN = 'Charge calée sur ta dernière séance';
renderSession = (base => function () {
  const r = base.apply(this, arguments), s = DB.draft; if (!s || !UI.sessionOpen || FLAT()) return r; const p = P();
  document.querySelectorAll('#session .exc').forEach((c, ei) => {
    const e = s.exercises[ei], b = e && !c.classList.contains('mini') && c.querySelector('.eh>[data-a=exInfo]:not(.figb)'), l = b && b.querySelector('.last'), t = l && lastShort(e, p); if (!t || (DB.settings.sessHide || []).includes('last')) return;
    const k = s.id + ei, on = !!(UI.exMore || {})[k], tip = b.querySelector('.tip'); if (tip && tip.textContent.trim() === TIP_GEN) tip.classList.add('gen');
    b.classList.toggle('sx', !on); l.insertAdjacentHTML('beforebegin', `<button class="lastl" data-a="exMore" data-v="${ei}" aria-expanded="${on}"><span>Dernière fois : <b>${t}</b></span><i class="chev" aria-hidden="true">›</i></button>`);
  });
  return r;
})(renderSession);
A.exMore = el => { const k = DB.draft.id + el.dataset.v; UI.exMore = UI.exMore || {}; UI.exMore[k] = !UI.exMore[k]; const b = $('#session'), y = b.scrollTop; renderSession(); b.scrollTop = y; };

/* ================= Profil : sans coaché, « Ma fiche » d’abord ================= */
const hasTeam = () => { const L = Object.values(DB.profiles); return L.length > 1 || L.some(x => x.syncAt || x.syncFrom || x.progSent); };
render = (base => function () {
  const r = base.apply(this, arguments), w = UI.tab === 'prof' && !FLAT() && !hasTeam() && $('#view .wrap'); if (!w) return r;
  const L = [...w.children].filter(c => c.classList.contains('card') && /^Envoyer une séance|^Mes coachés|^Recevoir les séances/.test(titleOf(c))), d = fold(L, 'prof-team', 'Coacher quelqu’un', 'Ajouter un coaché, envoyer ou recevoir une séance', !!UI.open['prof-team']); if (!d) return r;
  const F = [...w.querySelectorAll(':scope>.fold')].filter(x => x !== d); if (F.length) F[F.length - 1].after(d); [...w.children].slice(0, 8).forEach((n, i) => n.style.setProperty('--i', i)); return r;
})(render);

/* ================= Bilan de séance : l’essentiel, puis le détail ================= */
recapHTML = (base => function (s, p) {
  const h = base(s, p); if (FLAT()) return h; const t = domOf(h), g = t.querySelector('.grid3'), more = document.createElement('div'); if (!g) return h;
  const cell = re => [...g.children].find(c => re.test(c.firstElementChild.textContent)), rest = [/^Tonnage/, /^Sous tension/, /^Charge/].map(cell).filter(Boolean); rest.forEach(c => c.remove()); g.className = 'rcp4'; const sr = cell(/^RPE séance/); if (sr) sr.firstElementChild.textContent = 'Difficulté';
  const g2 = document.createElement('div'); g2.className = 'grid3'; g2.append(...rest); more.append(g2);
  const from = [...t.children].find(c => c.tagName === 'H3' && /^Séries par muscle|^Temps sous tension/.test(c.textContent)), last = t.lastElementChild; // de « Séries par muscle » à la fin, sauf tes notes
  const mv = []; for (let n = from || (/^Tonnage =/.test(last.textContent) ? last : null); n; n = n.nextElementSibling) if (!/^📝/.test(n.textContent.trim())) mv.push(n); more.append(...mv);
  const d = document.createElement('details'); d.className = 'data rcmore'; d.innerHTML = '<summary>Muscles, temps sous tension et calculs</summary>'; d.append(...more.childNodes); t.append(d); return t.innerHTML;
})(recapHTML);

/* ================= Tests de départ : une ligne par exercice ================= */
testCard = (base => function (id, p) {
  const h = base(id, p); if (FLAT()) return h; const t = domOf(h).firstElementChild, c = t.querySelector('.row.between'), v = currentE1(p, id); if (c) c.remove();
  return `<details class="card tst" name="tst" data-tst="${id}" ${UI.testO === id ? 'open' : ''}><summary>${figThumb(EX[id]).replace('class="figt"', 'class="figt sm"')}<span class="tsn"><b>${esc(EX[id].n)}</b><span class="small muted">${v ? `1RM ≈ <b>${fmt(v)} kg</b>${loadInfo(EX[id], p).n === 2 ? ' par haltère' : ''}` : 'À tester'}</span></span><span class="chev" aria-hidden="true">›</span></summary>${t.innerHTML}</details>`;
})(testCard);
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.tst; if (!k) return; if (e.target.open) { UI.testO = k; document.querySelectorAll('details[data-tst][open]').forEach(d => { if (d !== e.target) d.open = false; }); } else if (UI.testO === k) UI.testO = null; }, true);
['saveTest', 'saveBwTest'].forEach(n => { A[n] = (base => function (el) { const id = el.dataset.v, c = () => ((P().e1rm || {})[id] || []).length, k = c(); const was = UI.testO; UI.testO = null; const r = base.call(A, el); if (c() === k) { UI.testO = was; return r; } const d = $(`details[data-tst="${id}"]`); if (d) { d.open = false; d.classList.add('fxok'); setTimeout(() => d.classList.remove('fxok'), 900); } return r; })(A[n]); });

/* ================= Bibliothèque : dessins, muscles en boutons, 30 à la fois ================= */
const LIB_N = 30;
toolLib = (base => function () {
  if (FLAT()) return base(); const m = UI.libM || '', p = P(), eq = equipSet(p), L = exSearch(UI.libQ, e => (!UI.libP || e.p === UI.libP) && (!m || e.m.includes(m))), n = UI.libN || LIB_N, t = domOf(base()), head = t.firstElementChild;
  head.insertAdjacentHTML('beforeend', `<div class="hsc" role="group" aria-label="Muscle">${[['', 'Tous'], ...Object.entries(MUSCLES)].map(([k, l]) => `<button class="btn sm ${m === k ? 'primary' : ''}" data-a="libM" data-v="${k}" aria-pressed="${m === k}">${l}</button>`).join('')}</div>`);
  return `${head.outerHTML}<div class="card"><p class="small muted" style="margin:0 0 4px">${L.length} exercice${L.length > 1 ? 's' : ''}</p><div class="list">${L.slice(0, n).map(e => `<button class="it fnd" data-a="exInfo" data-v="${e.id}">${figThumb(e).replace('class="figt"', 'class="figt sm"')}<span style="flex:1;min-width:0"><b>${esc(e.n)}</b><span class="small muted">${e.m.map(x => MUSCLES[x]).join(', ')}${e.uni ? ' · un côté à la fois' : ''}${eqOK(e, eq) ? '' : ' · matériel absent'}</span></span><span class="chev" aria-hidden="true">›</span></button>`).join('') || '<div class="empty">Aucun résultat</div>'}</div>${L.length > n ? `<button class="btn block" style="margin-top:10px" data-a="libMore">Voir ${L.length - n > LIB_N ? LIB_N : `les ${L.length - n}`} de plus</button>` : ''}</div>`;
})(toolLib);
A.libM = el => { UI.libM = el.dataset.v; UI.libN = 0; const s = $('.hsc'), x = s ? s.scrollLeft : 0; render(); const n = $('.hsc'), b = n && n.querySelector('.primary'); if (!b) return; n.scrollLeft = x; const r = b.getBoundingClientRect(), q = n.getBoundingClientRect(); if (r.right > q.right - 20 || r.left < q.left + 14) n.scrollLeft += r.left - q.left - 60; };
A.libMore = () => { UI.libN = (UI.libN || LIB_N) + LIB_N; const y = scrollY; render(); scrollTo(0, y); };
['input', 'change'].forEach(t => document.addEventListener(t, e => { if (/^lib[QP]$/.test((e.target.dataset || {}).f || '')) UI.libN = 0; }, true));

/* ================= Remplacer : les 5 plus proches, toute la ligne se touche ================= */
replHTML = (base => function (ctx) {
  if (FLAT()) return base(ctx); const C = `data-k="${ctx.k}" data-i="${ctx.i}" data-b="${ctx.back || ''}"`, G = replGroups(ctx), is = re => (G.find(g => re.test(g[0])) || [0, []])[1], all = [...is(/^Même type/), ...is(/^Mêmes muscles/)], top = all.slice(0, 5), T = new Set(top);
  const row = x => `<button class="it fnd" data-a="repGo" ${C} data-v="${x.id}">${figThumb(x).replace('class="figt"', 'class="figt sm"')}<span style="flex:1;min-width:0"><b>${esc(x.n)}</b><span class="small muted">${x.m.map(m => MUSCLES[m]).join(', ')}${x.uni ? ' · un côté à la fois' : ''}</span></span><span class="chev" aria-hidden="true">⇄</span></button>`;
  const rest = G.map(([h, l]) => [h, l.filter(x => !T.has(x))]).filter(g => g[1].length), n = rest.reduce((a, g) => a + g[1].length, 0);
  return `${top.length ? `<p class="small muted" style="margin:0 0 4px">Les plus proches</p><div class="list">${top.map(row).join('')}</div>` : ''}${n ? `<details class="data" ${top.length ? '' : 'open'}><summary>${n} autre${n > 1 ? 's' : ''} idée${n > 1 ? 's' : ''}</summary>${rest.map(([h, l]) => `<h4 class="rgh">${esc(h)}</h4><div class="list">${l.map(row).join('')}</div>`).join('')}</details>` : ''}<button class="btn block" style="margin-top:12px" data-a="repAll" ${C}>Voir tous les mouvements</button>`;
})(replHTML);
