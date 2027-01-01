/* PAO v3.26 — aménager l’accueil depuis l’accueil ; Profil : une section ouverte à la fois */
'use strict';

/* ================= L’accueil dans l’ordre qu’on veut ================= */
/* DB.settings.homeOrder (absent = ordre d’origine, rien ne bouge) et DB.settings.homeHide, déjà utilisé par Profil → Apparence.
   Restent toujours en haut : alertes de mémoire et de sauvegarde, séance en cours, séance reçue, vacances, difficulté à noter. Toujours en bas : les alertes d’entraînement. */
const HBLK = [['seance', 'Prochaine séance', 'toujours affichée'], ['mois', 'Bilan du mois', 'les 7 premiers jours du mois'], ['objs', 'Mes objectifs', ''], ['endu', 'Vélo et course', ''], ['streak', 'Régularité et kilos', ''], ['custom', 'Mes séances', ''], ['week', 'Cette semaine', ''], ['checkin', 'Comment tu te sens', '']];
const HB_MORE = [['tons', 'Kilos soulevés en objets'], ['rpe', 'Me demander la difficulté de la dernière séance']];
const hbKeys = HBLK.map(x => x[0]);
const hbOrder = () => { const o = (DB.settings.homeOrder || []).filter((k, i, l) => hbKeys.includes(k) && l.indexOf(k) === i); hbKeys.forEach((k, i) => { if (o.includes(k)) return; const at = o.indexOf(hbKeys[i - 1]); o.splice(at < 0 ? (i ? o.length : 0) : at + 1, 0, k); }); return o; }; // un bloc ajouté plus tard se place à côté de son voisin d’origine
/* à quel bloc appartient cette carte ? */
function hbOf(n) {
  const q = s => n.matches(s) || !!n.querySelector(s);
  if (q('.rcard')) return 'mois'; if (n.id === 'objHome' || n.id === 'objAsk') return 'objs'; if (q('.wkbar') || n.classList.contains('tonhome')) return 'streak'; if (q('.days7')) return 'week'; if (q('[data-a=ciOpen],[data-a=saveCheckin],[data-a=editCheckin]')) return 'checkin'; if (q('[data-a=csStart]')) return 'custom'; if (q('[data-a=enPlan]')) return 'endu';
  return q('[data-a=startSession],[data-a=newProgram],[data-a=nvOpen]') || /^Bienvenue/.test(titleOf(n)) ? 'seance' : '';
}
function hbArrange(w) {
  const L = [...w.children]; L.forEach(n => { const k = hbOf(n); if (k) n.dataset.hb = k; }); if (!DB.settings.homeOrder) return;
  const by = {}, first = L.findIndex(n => n.dataset.hb), top = L.slice(0, Math.max(0, first)), end = L.filter((n, i) => i >= first && !n.dataset.hb && n.classList.contains('alert')), near = L.filter((n, i) => i >= first && !n.dataset.hb && !n.classList.contains('alert')); // near : cartes de passage (WOD à deux, HYROX, niveau), à côté de la séance
  L.forEach(n => { if (n.dataset.hb) (by[n.dataset.hb] = by[n.dataset.hb] || []).push(n); }); by.seance = [...(by.seance || []), ...near]; w.append(...top, ...hbOrder().flatMap(k => by[k] || []), ...end);
}
render = (base => function () {
  const r = base.apply(this, arguments), w = UI.tab === 'home' && $('#view .wrap'); if (!w) return r; hbArrange(w); [...w.children].slice(0, 8).forEach((n, i) => n.style.setProperty('--i', i));
  if (!DB.draft && (P().program || (P().sessions || []).length)) w.insertAdjacentHTML('beforeend', '<button class="btn ghost block hbgo" data-a="homeSet">⇅ Aménager l’accueil</button>'); return r;
})(render);

/* ce qui explique qu’un bloc affiché ne se voie pas encore */
function hbWhy(k, p) {
  if (k === 'custom' && !(DB.customSessions || []).length) return 'quand tu auras créé une séance type'; if (k === 'endu' && !enOn(p)) return 'si tu actives le mode dans Profil'; if (k === 'objs' && !objActive(p).length) return 'quand tu as un objectif'; return (HBLK.find(x => x[0] === k) || [])[2] || '';
}
const hbSw = (k, l, on) => `<label class="hbsw"><input type="checkbox" data-hbk="${k}" ${on ? 'checked' : ''} aria-label="Afficher : ${esc(l)}"><i></i></label>`;
function hbRows() {
  const p = P(); return hbOrder().map((k, i) => { const [, l] = HBLK.find(x => x[0] === k), on = k === 'seance' || !hideHome(k), y = hbWhy(k, p); return `<div class="hbr ${on ? '' : 'off'}" data-k="${k}"><button class="hbh" data-a="hbNop" aria-label="Déplacer ${esc(l)} : glisser, ou flèches du clavier"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 5h12M3 9h12M3 13h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><span class="hbl"><b>${l}</b>${y ? `<small>${y}</small>` : ''}</span><button class="hbu" data-a="hbUp" data-v="${k}" ${i ? '' : 'disabled'} aria-label="Monter ${esc(l)}">▲</button>${k === 'seance' ? '<span class="hbsw"></span>' : hbSw(k, l, on)}</div>`; }).join('');
}
function homeSet() {
  openModal(`<h2>Aménager l’accueil</h2><p class="small muted" style="margin-top:0">Glisse ≡ pour déplacer, ou touche ▲. L’interrupteur affiche ou masque.</p><div id="hbList">${hbRows()}</div>
    <details class="data"><summary>Détails</summary>${HB_MORE.map(([k, l]) => `<div class="hbr mini"><span class="hbl"><b>${l}</b></span>${hbSw(k, l, !hideHome(k))}</div>`).join('')}</details>
    <button class="btn primary block" style="margin-top:12px" data-a="closeModal">Terminé</button><button class="btn ghost block" style="margin-top:8px" data-a="hbReset">Remettre comme au début</button>`);
}
/* les lignes glissent vers leur nouvelle place au lieu de sauter */
function hbFlip(change) {
  const box = $('#hbList'); if (!box) { change(); return; } const was = new Map([...box.children].map(n => [n.dataset.k, n.getBoundingClientRect().top])); change(); if (calm()) return;
  [...box.children].forEach(n => { const d = was.get(n.dataset.k) - n.getBoundingClientRect().top; if (!d || n.classList.contains('drag')) return; n.style.transition = 'none'; n.style.transform = `translateY(${d}px)`; void n.offsetWidth; n.style.transition = 'transform .22s cubic-bezier(.2,.8,.3,1)'; n.style.transform = ''; });
}
const hbSave = l => { DB.settings.homeOrder = l; save(); render(); };
function hbMove(k, by) { const l = hbOrder(), i = l.indexOf(k), j = i + by; if (i < 0 || j < 0 || j >= l.length) return; l.splice(i, 1); l.splice(j, 0, k); hbFlip(() => { hbSave(l); $('#hbList').innerHTML = hbRows(); }); }
/* glisser : au doigt ou à la souris, depuis la poignée seulement, pour que la fenêtre défile normalement ailleurs */
let HBD = null;
document.addEventListener('pointerdown', e => {
  const h = e.target.closest && e.target.closest('#hbList .hbh'); if (!h || HBD) return; const r = h.closest('.hbr'); e.preventDefault(); HBD = { r, id: e.pointerId, y: e.clientY }; r.classList.add('drag'); if (DB.settings.vibrate && navigator.vibrate) try { navigator.vibrate(12); } catch (x) { }
});
document.addEventListener('pointermove', e => {
  if (!HBD || e.pointerId !== HBD.id) return; const { r } = HBD, box = r.parentElement; if (!box) { HBD = null; return; } r.style.transition = 'none'; r.style.transform = `translateY(${e.clientY - HBD.y}px)`;
  for (; ;) { const m = r.getBoundingClientRect(), c = m.top + m.height / 2, p = r.previousElementSibling, n = r.nextElementSibling, pb = p && p.getBoundingClientRect(), nb = n && n.getBoundingClientRect(), up = p && c < pb.top + pb.height / 2, dn = !up && n && c > nb.top + nb.height / 2; if (!up && !dn) break; const t0 = r.offsetTop; hbFlip(() => { if (up) p.before(r); else n.after(r); }); HBD.y += r.offsetTop - t0; r.style.transform = `translateY(${e.clientY - HBD.y}px)`; }
}, { passive: true });
const hbEnd = e => { if (!HBD || e.pointerId !== HBD.id) return; const { r } = HBD; HBD = null; r.classList.remove('drag'); r.style.transition = calm() ? '' : 'transform .18s'; r.style.transform = ''; const box = r.parentElement; if (!box) return; hbSave([...box.children].map(n => n.dataset.k)); box.querySelectorAll('.hbu').forEach((b, i) => { b.disabled = !i; }); };
document.addEventListener('pointerup', hbEnd); document.addEventListener('pointercancel', hbEnd);
document.addEventListener('keydown', e => { const h = e.target.closest && e.target.closest('#hbList .hbh'); if (!h || !['ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); const k = h.closest('.hbr').dataset.k; hbMove(k, e.key === 'ArrowUp' ? -1 : 1); const n = $(`#hbList [data-k=${k}] .hbh`); if (n) n.focus(); });
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.hbk; if (!k) return; const on = e.target.checked, l = (DB.settings.homeHide || []).filter(x => x !== k); if (!on) l.push(k); DB.settings.homeHide = l; const r = e.target.closest('.hbr'); if (r) r.classList.toggle('off', !on); if (k === 'objs' && on) delete P().objNo; save(); render(); });
Object.assign(A, { homeSet: () => homeSet(), hbNop: () => { }, hbUp: el => hbMove(el.dataset.v, -1), hbReset: () => confirmBox('Remettre l’accueil comme au début ? Tous les blocs seront affichés, dans l’ordre d’origine.', () => { delete DB.settings.homeOrder; DB.settings.homeHide = []; save(); closeModal(); render(); toast('Accueil remis comme au début'); }, 'Remettre') });
FIND.push({ i: '⇅', t: 'Aménager l’accueil', s: 'Ordre des blocs, afficher ou masquer', go: ['homeSet', {}], w: 'page organiser ranger personnaliser deplacer cacher blocs ordre' });
/* Profil → Apparence : la longue liste de cases devient un bouton vers le même écran */
lookCard = (base => function () { const t = domOf(base()), c = [...t.children].find(x => /^Accueil :/.test(titleOf(x))); if (c) c.innerHTML = '<h3>Accueil : ordre et blocs affichés</h3><button class="btn block" data-a="homeSet">⇅ Aménager l’accueil</button>'; return t.innerHTML; })(lookCard);

/* ================= Profil : ouvrir une section referme les autres ================= */
/* Avant, elles s’empilaient : jusqu’à 8 700 px à faire défiler. Le titre touché reste sous le doigt. */
document.addEventListener('click', e => {
  const s = e.target.closest && e.target.closest('#view .fold[data-fold^="prof-"]>summary'); if (!s || e.target.closest('button,a')) return; const d = s.parentElement; if (d.open) return; const y = s.getBoundingClientRect().top, R = document.documentElement; R.style.overflowAnchor = 'none'; setTimeout(() => { R.style.overflowAnchor = ''; }, 400); // sinon le navigateur corrige aussi le défilement, et l’écran saute
  document.querySelectorAll('#view .fold[data-fold^="prof-"][open]').forEach(x => { if (x !== d) { x.open = false; UI.open[x.dataset.fold] = false; } }); const dy = s.getBoundingClientRect().top - y; if (dy) scrollBy(0, dy);
}, true);
A.findProf = (base => function (el) { Object.keys(UI.open).forEach(k => { if (k.startsWith('prof-')) UI.open[k] = false; }); return base.call(A, el); })(A.findProf);
