/* PAO v3.2 — « Combien j’ai soulevé ? » : récap animé en objets, trophées, image à partager ; mise à jour du programme envoyée au coaché ; dessins dans les listes */
'use strict';

/* ================= Objets : poids sourcés (kg) ================= */
const OBJ = [
  ['gorille', '🦍', 'gorille', 'gorilles', 169, 'Gorille de 169 kg, BBC Wildlife (discoverwildlife.com)', 'un', 'Un gorille'],
  ['piano', '🎹', 'piano de concert', 'pianos de concert', 480, 'Piano à queue Steinway modèle D, 480 kg (steinway.co.uk)', 'un', 'Un piano de concert'],
  ['clio', '🚗', 'Renault Clio', 'Renault Clio', 1202, 'Clio TCe 115, poids à vide 1 202 kg (renault.fr)', 'une', 'Une voiture'],
  ['girafe', '🦒', 'girafe', 'girafes', 1900, 'Girafe mâle, jusqu’à 1 900 kg, BBC Wildlife', 'une', 'Une girafe'],
  ['elephant', '🐘', 'éléphant', 'éléphants', 5000, 'Éléphant d’Afrique, 2,5 à 7 t : 5 t retenues (Natural History Museum, Londres)', 'un', 'Un éléphant'],
  ['trex', '🦖', 'T. rex', 'T. rex', 7000, 'Tyrannosaure adulte, environ 7 t (Royal Ontario Museum)', 'un', 'Un T. rex'],
  ['bus', '🚌', 'bus', 'bus', 12190, 'Mercedes Citaro 12 m à vide, 12 190 kg (Transports publics fribourgeois)', 'un', 'Un bus'],
  ['camion', '🚛', 'camion plein', 'camions pleins', 44000, 'Poids maximal autorisé en France : 44 t (Code de la route, R312-4)', 'un', 'Un camion plein'],
  ['a320', '✈️', 'Airbus A320', 'Airbus A320', 79000, 'A320neo, masse maximale au décollage 79 t (Airbus)', 'un', 'Un avion de ligne'],
  ['baleine', '🐋', 'baleine bleue', 'baleines bleues', 100000, 'Adulte, le plus souvent 72 à 135 t : 100 t retenues (Natural History Museum)', 'une', 'Une baleine bleue'],
  ['liberte', '🗽', 'statue de la Liberté', 'statues de la Liberté', 254000, 'Statue sans son socle, estimée à 254 t (National Park Service)', 'une', 'La statue de la Liberté'],
  ['tgv', '🚄', 'TGV', 'TGV', 380000, 'Rame TGV Duplex, 380 t (Wikipédia, trainweb.us)', 'un', 'Un TGV'],
  ['iss', '🛰️', 'Station spatiale', 'Stations spatiales', 419725, 'Station spatiale internationale, 419 725 kg (NASA)', 'une', 'La Station spatiale'],
  ['ariane', '🚀', 'fusée Ariane 6', 'fusées Ariane 6', 540000, 'Ariane 62 au décollage, 540 t (CNES)', 'une', 'Une fusée Ariane 6'],
  ['a380', '🛫', 'Airbus A380', 'Airbus A380', 575000, 'A380, masse maximale au décollage 575 t (Airbus)', 'un', 'Un Airbus A380'],
  ['eiffel', '🗼', 'tour Eiffel', 'tours Eiffel', 7300000, 'Charpente métallique, 7 300 t (toureiffel.paris)', 'une', 'La tour Eiffel'],
].map(([id, e, n1, n2, kg, src, un, titre]) => ({ id, e, n1, n2, kg, src, un, titre }));
const objUn = o => `${['liberte', 'iss', 'eiffel'].includes(o.id) ? 'la' : o.un} ${o.n1}`;
const tonTxt = kg => kg >= 10000 ? (Math.round(kg / 100) / 10).toLocaleString('fr-FR') + ' t' : kgTxt(kg);
const nTxt = n => (n >= 20 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('fr-FR');
/* séance : objet comparable, différent d’une séance à l’autre ; total : le plus gros déjà atteint */
function objFor(kg, seed) {
  if (kg < OBJ[0].kg) return { o: OBJ[0], n: kg / OBJ[0].kg };
  const c = OBJ.filter(o => kg / o.kg >= 1 && kg / o.kg <= 12), l = c.length ? c : [OBJ.filter(o => o.kg <= kg).pop()];
  const o = seed == null ? l[l.length - 1] : l[[...String(seed)].reduce((a, x) => (a * 31 + x.charCodeAt(0)) >>> 0, 7) % l.length];
  return { o, n: kg / o.kg };
}
const objPhrase = ({ o, n }) => { const v = Math.round(n * 10) / 10; return n < 1 ? `${Math.max(1, Math.round(n * 100))} % d’${o.un} ${o.n1}` : v === 1 ? objUn(o) : `${nTxt(n)} ${v >= 2 ? o.n2 : o.n1}`; };
/* cumul depuis le début, avec la date de chaque palier */
let TOT_C = {};
function totals(p) {
  const S = p.sessions || [], key = [p.id, S.length, num(p.info.bw), !!DB.settings.bwAdd, S.length ? S[S.length - 1].id : '', TOT_C.rev || 0].join('|');
  if (TOT_C.key === key) return TOT_C.v;
  let t = 0; const at = {}; [...S].sort((a, b) => sessKey(a).localeCompare(sessKey(b))).forEach(s => { t += sessStats(s, p).ton; OBJ.forEach(o => { if (!at[o.id] && t >= o.kg) at[o.id] = s.d; }); });
  TOT_C = { key, rev: TOT_C.rev || 0, v: { t, at, next: OBJ.find(o => o.kg > t) || null } }; return TOT_C.v;
}
save = (base => function () { TOT_C = { rev: (TOT_C.rev || 0) + 1 }; return base.apply(this, arguments); })(save);

/* ================= La balance animée ================= */
function scaleHTML(kg, seed, label, id) {
  const m = objFor(kg, seed), full = Math.min(12, Math.floor(m.n + .05)), part = m.n > 12 ? 0 : m.n - Math.floor(m.n + .05), sz = full + (part > .05 ? 1 : 0) > 6 ? 1.35 : full > 3 ? 1.8 : 2.4;
  const ic = Array.from({ length: full }, (_, i) => `<i style="animation-delay:${(.5 + i * .11).toFixed(2)}s">${m.o.e}</i>`).join('') + (part > .05 ? `<i class="part" style="animation-delay:${(.5 + full * .11).toFixed(2)}s"><b style="width:${Math.round(part * 100)}%">${m.o.e}</b><s>${m.o.e}</s></i>` : '');
  return `<div class="sbox" id="${id}" data-kg="${Math.round(kg)}"><div class="tiny dim">${label}</div><div class="skg">${tonTxt(kg)}</div>
    <svg viewBox="0 0 240 78" class="sbal" aria-hidden="true"><path d="M120 22V66M98 70H142" stroke="var(--tx3)" stroke-width="5" stroke-linecap="round"/><g class="beam"><path d="M34 22H206" stroke="var(--tx2)" stroke-width="5" stroke-linecap="round"/><circle cx="120" cy="22" r="6" fill="var(--acc)"/>
      <g class="panL"><path d="M34 22L16 48M34 22L52 48M10 48H58" stroke="var(--tx3)" stroke-width="2.5" fill="none" stroke-linecap="round"/><rect x="18" y="41" width="32" height="6" rx="2" fill="var(--c1)"/><rect x="21" y="34" width="26" height="6" rx="2" fill="var(--c2)"/><rect x="24" y="27" width="20" height="6" rx="2" fill="var(--c3)"/></g>
      <g class="panR"><path d="M206 22L188 48M206 22L224 48M182 48H230" stroke="var(--tx3)" stroke-width="2.5" fill="none" stroke-linecap="round"/><text x="206" y="45" text-anchor="middle" font-size="21">${m.o.e}</text></g></g></svg>
    <div class="sobj" style="font-size:${sz}rem">${ic}</div><div class="sphr">${m.n < 1 ? 'Soit' : '≈'} <b>${objPhrase(m)}</b></div></div>`;
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(box) {
  const el = box && box.querySelector('.skg'), kg = box && +box.dataset.kg; if (!el || calm() || !(kg > 0)) return;
  const t0 = performance.now(), step = t => { if (!el.isConnected) return; const u = Math.min(1, (t - t0) / 1100); el.textContent = tonTxt(kg * (1 - Math.pow(1 - u, 3))); if (u < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
function confetti() {
  if (calm()) return; const c = document.createElement('div'); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:var(--${['acc', 'c1', 'c2', 'c3', 'c5'][i % 5]});animation-delay:${((i * 53) % 60) / 100}s;--dx:${((i * 29) % 80) - 40}px"></i>`).join('');
  document.body.append(c); setTimeout(() => c.remove(), 3200);
}
function funCard(p, s) { // carte complète : séance et total
  const ton = s ? sessStats(s, p).ton : 0, T = totals(p); if (s ? !ton : !T.t) return '';
  const nx = T.next, prev = nx ? OBJ[OBJ.indexOf(nx) - 1] : null, a = prev ? prev.kg : 0;
  return `<div class="card hl fun">${s ? scaleHTML(ton, s.id, 'Tu as soulevé', 'scS') : scaleHTML(T.t, null, 'Depuis tes débuts sur PAO', 'scT')}
    ${s ? `<div class="small" style="text-align:center;margin-top:8px">Depuis tes débuts : <b>${tonTxt(T.t)}</b></div>` : ''}
    ${nx ? `<div class="nxt"><span>${nx.e}</span><div style="flex:1"><div class="tiny muted">Prochain objet : <b>${objUn(nx)}</b>, encore ${tonTxt(nx.kg - T.t)}</div><div class="pbar"><i style="width:${Math.max(2, Math.round((T.t - a) / (nx.kg - a) * 100))}%"></i></div></div></div>` : ''}
    <div class="grid2" style="margin-top:10px"><button class="btn sm" data-a="trophies">🏆 Trophées</button><button class="btn sm" data-a="funShare" data-v="${s ? s.id : ''}">Partager l’image</button></div></div>`;
}

/* ================= Trophées ================= */
const T_SESS = [[1, '🌱', 'Première séance'], [10, '💪', '10 séances'], [25, '⚡', '25 séances'], [50, '🔥', '50 séances'], [100, '💯', '100 séances'], [200, '👑', '200 séances']];
const T_WEEK = [[2, '📅', '2 semaines de suite'], [4, '🗓️', '4 semaines de suite'], [8, '⛓️', '8 semaines de suite'], [12, '🏔️', '12 semaines de suite'], [26, '🧭', '6 mois de suite'], [52, '🌍', 'Un an de suite']];
function bestStreak(p) { // semaines avec au moins une séance ou activité ; les vacances ne cassent pas la série
  const has = new Set([...(p.sessions || []), ...(p.cardio || [])].map(x => weekStartISO(x.d))); if (!has.size) return 0;
  const off = w => (p.vacs || []).some(v => v && v.from && v.to && v.from <= addDaysISO(w, 6) && v.to >= w);
  let w = [...has].sort()[0], n = 0, best = 0, end = weekStartISO(todayISO()), g = 0;
  while (w <= end && g++ < 1500) { if (has.has(w)) { n++; best = Math.max(best, n); } else if (!off(w)) n = 0; w = addDaysISO(w, 7); } return best;
}
function trophyList(p) {
  const T = totals(p), n = (p.sessions || []).length, b = bestStreak(p);
  return { obj: OBJ.map(o => ({ k: o.id, e: o.e, t: o.titre, s: tonTxt(o.kg), on: T.t >= o.kg, d: T.at[o.id], src: o.src })), sess: T_SESS.map(([v, e, t]) => ({ k: 's' + v, e, t, on: n >= v })), week: T_WEEK.map(([v, e, t]) => ({ k: 'w' + v, e, t, on: b >= v })) };
}
const trophyOn = p => { const L = trophyList(p); return [...L.obj, ...L.sess, ...L.week].filter(x => x.on); };
function trophiesModal() {
  const p = P(), L = trophyList(p), T = totals(p), all = [...L.obj, ...L.sess, ...L.week], cell = x => `<div class="tro ${x.on ? 'on' : ''}"><span>${x.on ? x.e : '🔒'}</span><b>${esc(x.t)}</b><small>${x.on && x.d ? fdate(x.d) : x.s || (x.on ? 'gagné' : 'à venir')}</small></div>`;
  openModal(`<h2>Mes trophées</h2><p class="small muted">${all.filter(x => x.on).length} sur ${all.length} · ${tonTxt(T.t)} soulevés au total</p>
    <h3>Soulevé au total</h3><div class="tros">${L.obj.map(cell).join('')}</div><h3>Séances</h3><div class="tros">${L.sess.map(cell).join('')}</div><h3>Régularité</h3><p class="tiny dim">Au moins une séance ou une activité par semaine. Les vacances ne cassent pas la série.</p><div class="tros">${L.week.map(cell).join('')}</div>
    <details class="data" style="margin-top:12px"><summary>D’où viennent les poids ?</summary><ul class="small muted" style="padding-left:18px">${OBJ.map(o => `<li>${esc(o.src)}</li>`).join('')}</ul></details>
    <p class="tiny dim">Tonnage = charge × répétitions, hors échauffement. Il compare des volumes de travail : ce n’est pas une note, une séance lourde et courte peut afficher moins de tonnes et être excellente.</p><button class="btn block" data-a="closeModal">Fermer</button>`);
}

/* ================= Image à partager ================= */
function funImage(p, s) {
  const ton = s ? sessStats(s, p).ton : totals(p).t, m = objFor(ton, s ? s.id : null), c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, x = c.getContext('2d');
  const F = (w, sz) => { x.font = `${w} ${sz}px system-ui,-apple-system,"Segoe UI",Roboto,"Noto Color Emoji",sans-serif`; }, fit = (t, y, w, sz, col) => { x.fillStyle = col; do { F(w, sz); sz -= 4; } while (x.measureText(t).width > W - 140 && sz > 24); x.fillText(t, W / 2, y); };
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1c2420'); g.addColorStop(.6, '#0b0d10'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.textAlign = 'center';
  fit('PAO', 130, 900, 76, '#c8f04a'); fit(s ? s.name : 'Depuis mes débuts', 210, 500, 44, '#a3aebb'); fit(s ? 'J’ai soulevé' : 'J’ai soulevé au total', 340, 600, 52, '#eef2f6'); fit(tonTxt(ton).replace(/\u202f/g, ' '), 490, 900, 160, '#c8f04a');
  const fr = m.n > 12 || m.n < 1 ? 1 : m.n - Math.floor(m.n), n = Math.max(1, Math.min(12, m.n > 12 ? 12 : Math.floor(m.n) + (fr > .05 && m.n > 1 ? 1 : 0))), per = n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : 4, rows = Math.ceil(n / per), sz = n === 1 ? 300 : n <= 3 ? 230 : rows <= 2 ? 190 : 150; F(400, sz); x.fillStyle = '#fff';
  for (let i = 0; i < n; i++) { const r = Math.floor(i / per), k = Math.min(per, n - r * per); const X = W / 2 + ((i % per) - (k - 1) / 2) * sz * 1.22, Y = 830 + (r - (rows - 1) / 2) * sz * 1.15 + sz * .1; if (i === n - 1 && n > 1 && fr > .05 && m.n <= 12) { x.globalAlpha = .18; x.fillText(m.o.e, X, Y); x.globalAlpha = 1; x.save(); x.beginPath(); const w = x.measureText(m.o.e).width; x.rect(X - w / 2, Y - sz * 1.2, w * fr, sz * 1.6); x.clip(); x.fillText(m.o.e, X, Y); x.restore(); } else x.fillText(m.o.e, X, Y); }
  fit((m.n < 1 ? 'soit ' : 'soit environ ') + objPhrase(m).replace(/\u202f/g, ' '), 1150, 800, 62, '#eef2f6');
  if (s) { const st = sessStats(s, p); fit(`${st.sets} séries · ${st.reps} reps${s.min ? ` · ${s.min} min` : ''}`, 1230, 500, 40, '#a3aebb'); } else fit(`${p.sessions.length} séance${p.sessions.length > 1 ? 's' : ''}`, 1230, 500, 40, '#a3aebb');
  fit(fdate(s ? s.d : todayISO()), 1295, 400, 32, '#77838f'); return c;
}
function funShare(id) {
  const p = P(), s = id ? p.sessions.find(z => z.id === id) : null; funImage(p, s).toBlob(b => {
    if (!b) { toast('Image impossible à créer ici'); return; }
    const name = `PAO-${s ? s.d : todayISO()}.png`, f = new File([b], name, { type: 'image/png' });
    if (!FRAMED && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(() => { }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Image enregistrée');
  }, 'image/png');
}

/* ================= Où ça apparaît ================= */
finSave = (base => function () {
  const p = P(), n0 = p.sessions.length, had = new Set(trophyOn(p).map(x => x.k)); base(); const sh = $('#modal .sheet'), s = p.sessions.find(x => x.id === (UI.lastSaved || '')) || [...p.sessions].sort((a, b) => (b.end || 0) - (a.end || 0))[0]; if (!sh || p.sessions.length === n0 || !s) return;
  const neu = trophyOn(p).filter(x => !had.has(x.k)), h = sh.querySelector('h2'), rec = /class="chip acc">record</.test(sh.innerHTML);
  if (h) h.insertAdjacentHTML('afterend', `${funCard(p, s)}${neu.length ? `<div class="newtro ${neu.length > 1 ? 'two' : ''}">${neu.map(x => `<div><span>${x.e}</span><b>${neu.length > 1 ? 'Trophée !' : 'Trophée débloqué'}</b><small>${esc(x.t)}</small></div>`).join('')}</div>` : ''}`);
  countUp($('#scS')); if (neu.length || rec) confetti();
})(finSave);
A.viewSession = (base => function (el) { base(el); const p = P(), s = p.sessions.find(x => x.id === el.dataset.v), h = $('#modal .sheet h2'); if (s && h) { (h.nextElementSibling || h).insertAdjacentHTML('afterend', funCard(p, s)); countUp($('#scS')); } })(A.viewSession);
HOME_B.tons = 'Kilos soulevés en objets';
render = (base => function () {
  base(); const w = $('#view .wrap'), p = P(); if (!w || !p) return;
  if (UI.tab === 'home' && !hideHome('tons') && !DB.draft) {
    const T = totals(p); if (T.t) { const m = objFor(T.t), k = w.querySelector('.wkbar'), c = k && k.closest('.card'), h = `<button class="card tonhome" data-a="funTotal"><span class="big">${m.o.e}</span><span style="flex:1"><b>${tonTxt(T.t)} soulevés</b><span class="small muted" style="display:block">≈ ${objPhrase(m)}</span>${T.next ? `<span class="pbar"><i style="width:${Math.max(2, Math.round(T.t / T.next.kg * 100))}%"></i></span>` : ''}</span><span class="nx">${T.next ? T.next.e : '🏆'}</span></button>`; if (c) c.insertAdjacentHTML('afterend', h); else w.insertAdjacentHTML('beforeend', h); }
  }
  if (UI.tab === 'prog' && p.program && !UI.wiz) progShareCard(w, p);
  thumbs(w);
})(render);
/* petits dessins dans les listes d’exercices */
function thumbs(root) {
  root.querySelectorAll('.exline[data-a=exInfo][data-v]').forEach(n => { const ex = EX[n.dataset.v]; if (ex && !n.querySelector('.figt') && n.firstElementChild) { n.insertAdjacentHTML('afterbegin', figThumb(ex)); n.children[1].style.flex = '1'; } });
}
pickRows = (base => function (q) { return base(q).replace(/(<div class="it" data-a="pkGo" data-v="([\w-]+)"[^>]*>)/g, (m, a, id) => EX[id] ? a + figThumb(EX[id]).replace('class="figt"', 'class="figt sm"') : m).replace(/<div><b>/g, '<div style="flex:1"><b>'); })(pickRows);
findRows = (base => function (q) { const t = document.createElement('div'); t.innerHTML = base(q); t.querySelectorAll('[data-a=exInfo][data-v]').forEach(n => { const ex = EX[n.dataset.v]; if (ex && !n.querySelector('.figt')) { const i = n.querySelector('.ico'); if (i) i.outerHTML = figThumb(ex).replace('class="figt"', 'class="figt sm"'); else n.insertAdjacentHTML('afterbegin', figThumb(ex).replace('class="figt"', 'class="figt sm"')); } }); return t.innerHTML; })(findRows);
renderSession = (base => function () {
  const r = base.apply(this, arguments); document.querySelectorAll('#session .exc:not(.mini) .eh > [data-a=exInfo]').forEach(n => { const ex = EX[n.dataset.v], e = n.closest('.exc'); if (!ex || n.parentElement.querySelector('.figt,.figs')) return; n.insertAdjacentHTML('beforebegin', `<button class="figb" data-a="exInfo" data-v="${ex.id}" aria-label="Voir le mouvement">${e.classList.contains('now') ? figSvg(ex, 0, 'figs', `data-fig="${ex.id}"`) : figThumb(ex)}</button>`); }); return r;
})(renderSession);

/* ================= Mise à jour du programme : coach → coaché ================= */
function progPayload(p) {
  const pr = p.program, d = { type: 'pao-prog', v: 1, at: Date.now(), to: [p.id, ...(p.syncFrom || [])], name: p.name, coach: DB.settings.coach || '', program: JSON.parse(JSON.stringify(pr)), vlv: p.vlv || null, swap: p.swap || null, customEx: {} };
  const used = JSON.stringify([d.program.templates, d.swap]); Object.entries(DB.customEx || {}).forEach(([id, c]) => { if (used.includes(`"${id}"`)) d.customEx[id] = c; }); return d;
}
const progChanged = p => !!(p.program && p.syncSig && p.syncSig !== progSig(p.program));
function progMark(p) { if (!p.program.rev || progChanged(p)) p.program.rev = (p.program.rev || 0) + 1; p.syncSig = progSig(p.program); p.progSent = Date.now(); save(); }
function progShareCard(w, p) {
  if (w.querySelector('#progShare') || p.coach && p.coach.on || !(p.syncAt || p.syncFrom || p.progSent)) return;
  const ch = progChanged(p), h = `<div class="card ${ch ? 'hl' : ''}" id="progShare"><b>${ch ? `Programme modifié : ${esc(p.name)} ne l’a pas encore` : `Programme de ${esc(p.name)}`}</b><p class="tiny dim" style="margin:4px 0 8px">Il garde ses séances, ses 1RM et sa semaine en cours.${p.progSent ? ' Dernier envoi : ' + new Date(p.progSent).toLocaleDateString('fr-FR') + '.' : ''}</p><button class="btn ${ch ? 'primary' : ''} block" data-a="progSend">Envoyer la mise à jour</button></div>`;
  if (ch) w.insertAdjacentHTML('afterbegin', h); else w.insertAdjacentHTML('beforeend', h);
}
showShare = (base => async function () { await base(); const s = $('#modal .sheet'), b = s && s.querySelector('button.block[data-a=closeModal]'); if (b && s.querySelector('.qrbox')) b.insertAdjacentHTML('beforebegin', '<button class="btn block" style="margin-bottom:8px" data-a="progSend">Il a déjà ce programme : envoyer une mise à jour</button>'); })(showShare);
function progRead(d) {
  const r = syncRead(JSON.stringify({ ...d, type: 'pao-sync', from: 'x', sessions: [], cardio: [] })); if (!r || !r.program || !okId(r.program.id)) return null;
  return { ...r, to: (Array.isArray(d.to) ? d.to : []).filter(x => typeof x === 'string' && okId(x)), coach: syncClean(String(d.coach || '')).slice(0, 40), vlv: r.vlv, swap: r.swap };
}
const exCount = pr => { const m = new Set(); pr.templates.forEach(t => t.slots.forEach(s => m.add(s.ex))); return m; };
function progReceive(raw) {
  const d = progRead(raw); if (!d) { toast('Mise à jour illisible'); return; }
  UI.progIn = d; const L = Object.values(DB.profiles), hit = L.find(x => d.to.includes(x.id)), nm = id => esc((EX[id] || d.customEx[id]).n);
  const ask = hit || (L.length === 1 ? L[0] : null), old = ask && ask.program, a = exCount(d.program), b = old ? exCount(old) : new Set(), plus = [...a].filter(x => !b.has(x)), moins = [...b].filter(x => !a.has(x));
  openModal(`<h2>Mise à jour de ton programme</h2><p class="small muted">${d.coach ? `De ${esc(d.coach)} · ` : ''}${esc(GOALS[d.program.goal].label)} · ${d.program.templates.length} séances par semaine · ${d.program.weeks} semaines</p>
    ${old ? `${plus.length ? `<p class="small"><b>Nouveaux exercices :</b> ${plus.slice(0, 8).map(nm).join(', ')}</p>` : ''}${moins.length ? `<p class="small"><b>Retirés :</b> ${moins.slice(0, 8).filter(x => EX[x]).map(nm).join(', ')}</p>` : ''}${plus.length || moins.length ? '' : '<p class="small">Mêmes exercices : les réglages ou l’ordre ont changé.</p>'}` : ''}
    <p class="small muted">Tes séances passées, tes 1RM et ta semaine en cours sont gardés.</p>
    ${ask ? `<button class="btn primary block" data-a="progApply" data-v="${ask.id}">Appliquer${L.length > 1 ? ` à ${esc(ask.name)}` : ''}</button>` : `<div class="opts">${L.map(x => `<button class="opt" data-a="progApply" data-v="${x.id}"><b>Appliquer à ${esc(x.name)}</b></button>`).join('')}</div>`}<button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Plus tard</button>`);
}
function progApply(id) {
  const d = UI.progIn, p = DB.profiles[id]; UI.progIn = null; if (!d || !p) return;
  Object.entries(d.customEx).forEach(([k, c]) => { if (c && c.n) DB.customEx[k] = c; }); registerCustomEx();
  const old = p.program, pg = old && old.progress, same = old && (old.id === d.program.id || old.weeks === d.program.weeks || old.templates.length === d.program.templates.length);
  if (old && old.id !== d.program.id) archiveProgram(p);
  p.program = d.program; p.program.progress = same && pg ? { ...pg, week: Math.min(pg.week, d.program.weeks + 1), idx: Math.min(pg.idx, d.program.templates.length - 1) } : { week: 1, idx: 0 };
  if (d.vlv) p.vlv = { ...(p.vlv || {}), ...d.vlv }; if (d.swap) p.swap = { ...(p.swap || {}), ...d.swap };
  p.coach = p.coach || { on: true }; save(); closeModal(); if (p.id === DB.active) UI.tab = 'prog'; UI.wiz = null; render(); scrollTo(0, 0); toast('Programme mis à jour');
}
handleImport = (base => function (text, mode) { if (mode !== 'all' && /"type":\s*"pao-prog"/.test(text.slice(0, 200))) { let d; try { d = JSON.parse(text); } catch (e) { toast('Fichier illisible'); return; } progReceive(d); return; } return base(text, mode); })(handleImport);
receiveCode = (base => async function (code) { try { const d = await unpackCode(code); if (d && d.type === 'pao-prog') { progReceive(d); return; } } catch (e) { } return base(code); })(receiveCode);
Object.assign(A, {
  trophies: () => trophiesModal(), funShare: el => funShare(el.dataset.v),
  funTotal: () => { const h = funCard(P(), null); if (!h) { toast('Enregistre une séance avec des charges d’abord'); return; } openModal(`<h2>Tout ce que tu as soulevé</h2>${h}<button class="btn block" data-a="closeModal">Fermer</button>`); countUp($('#scT')); },
  progSend: () => { const p = P(); openModal(`<h2>Envoyer la mise à jour à ${esc(p.name)}</h2><div class="opts"><button class="opt" data-a="progFile"><b>Il a un Android : envoyer le fichier</b><small>Il l’ouvre avec Partager → PAO</small></button><button class="opt" data-a="progCode"><b>Il a un iPhone : copier le code</b><small>Il le colle dans Profil → Recevoir un code</small></button></div><button class="btn ghost block" style="margin-top:8px" data-a="closeModal">Annuler</button>`); },
  progFile: () => {
    const p = P(); progMark(p); const t = JSON.stringify(progPayload(p)), name = `PAO-programme-${p.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-') || 'coache'}-${todayISO()}.txt`, f = new File([t], name, { type: 'text/plain' }); closeModal(); render();
    if (!FRAMED && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: name }).catch(e => { if (e && e.name !== 'AbortError') toast('Partage refusé par le téléphone'); }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Fichier enregistré : envoie-le à ton coaché');
  },
  progCode: async () => { const p = P(); progMark(p); const code = await packCode(progPayload(p)); try { await navigator.clipboard.writeText(code); closeModal(); render(); toast('Code copié : colle-le dans un message'); } catch (e) { openModal(`<h2>Code à envoyer</h2><p class="small muted">Copie tout le texte et envoie-le.</p><textarea readonly style="min-height:140px;font-size:.7rem">${esc(code)}</textarea><button class="btn block" data-a="closeModal">Fermer</button>`); } },
  progApply: el => progApply(el.dataset.v),
});
FIND.push({ i: '🏆', t: 'Mes trophées', s: 'Objets soulevés, séances, régularité', go: ['trophies', {}], w: 'badge recompense medaille poids total' }, { i: '⚖️', t: 'Tout ce que j’ai soulevé', s: 'Total en tonnes et en objets', go: ['funTotal', {}], w: 'tonnage voiture fusee elephant cumul' }, { i: '🔁', t: 'Envoyer la mise à jour du programme', s: 'À un coaché qui l’a déjà', go: ['progSend', {}], w: 'coach coache modifier partager' });
