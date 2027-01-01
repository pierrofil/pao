/* PAO v3.25 — rien de nouveau, tout en plus simple : accueil plus court, semaine lisible sans légende, séance qui laisse la place aux séries, petites animations */
'use strict';

/* « Tout déplier » (Profil → Apparence) ne change pas ces écrans : aucune fonction n’est retirée, seule la présentation change. */
const domOf = h => { const t = document.createElement('div'); t.innerHTML = h; return t; };
const TAG_E = { m: '🏋️', co: '🏃', na: '🏊', ve: '🚴', mo: '🧘', wo: '⏱️' };

/* ================= Cette semaine : un dessin par activité, plein et coché quand c’est fait ================= */
weekCard = (base => function (p) {
  const t = domOf(base(p));
  t.querySelectorAll('.day .tag').forEach(n => { const k = Object.keys(TAG_E).find(c => n.classList.contains(c)); if (k) { n.textContent = TAG_E[k]; n.classList.add('tg'); } });
  if (!hideHome('streak')) { const c = [...t.querySelectorAll('.chip')].find(x => /^Muscu \d/.test(x.textContent.trim())), q = c && c.parentElement; if (c) { c.remove(); if (!q.children.length && !q.textContent.trim()) q.remove(); } } // déjà écrit dans la carte juste au-dessus
  const hd = t.querySelector('.row.between'); if (hd) hd.classList.add('wkh');
  const h = [...t.querySelectorAll('.tiny.dim')].find(x => /^Contour = fait/.test(x.textContent)); // le mode d’emploi reste pendant les 6 premières séances (choix de l’appli)
  if (h) { if ((p.sessions || []).length < RPE_NEW) h.textContent = 'Plein et coché = fait. Touche un jour pour voir ou déplacer. Ou garde le doigt dessus et glisse.'; else h.remove(); }
  const l = [...t.querySelectorAll('.row [data-a=logCardio]')]; if (l.length) { l[0].parentElement.classList.add('logr'); l.forEach(b => { const k = b.dataset.v, n = (CARDIO[k] || {}).l || ''; b.innerHTML = `<i aria-hidden="true">${{ course: '🏃', natation: '🏊', velo: '🚴', mobilite: '🧘', autre: '➕' }[k] || '➕'}</i><span>${n}</span>`; b.setAttribute('aria-label', `Ajouter : ${n}`); }); }
  return t.innerHTML;
})(weekCard);

/* ================= Prochaine séance : « Version courte » et « Envoyer » côte à côte ================= */
nextSessionCard = (base => function (p) {
  const t = domOf(base(p)), a = t.querySelector('[data-a=express].expbtn'), b = [...t.querySelectorAll('[data-a=seaSend]')].pop(); if (!a || !b) return t.innerHTML;
  const r = document.createElement('div'); r.className = 'duo2'; a.before(r); a.innerHTML = '⏱ Version courte'; a.setAttribute('aria-label', 'Pas le temps ? Version courte'); b.innerHTML = '📲 Envoyer'; b.setAttribute('aria-label', 'Envoyer cette séance'); b.removeAttribute('style'); r.append(a, b); return t.innerHTML;
})(nextSessionCard);

/* ================= Régularité et kilos : une seule carte ================= */
const joinTons = w => { const k = w.querySelector('.wkbar'), c = k && k.closest('.card'), t = w.querySelector('.tonhome'); if (c) c.querySelector('.row.between').classList.add('sth'); if (c && t && !c.contains(t)) { t.classList.remove('card'); t.classList.add('inrow'); c.append(t); } };

/* ================= En séance : le matériel ne reste plus collé en haut ================= */
renderSession = (base => function () {
  const s = $('#session'), i0 = s.querySelector('.shead .prog i'), old = i0 && UI.sessionOpen ? i0.style.width : '', r = base.apply(this, arguments); if (!DB.draft || !UI.sessionOpen) return r;
  const g = s.querySelector('.shead>.wrap:last-child'); if (g && g.querySelector('.gear')) s.querySelector('.shead').after(g); else if (g && !g.querySelector('button') && !g.textContent.trim()) g.remove();
  const i = s.querySelector('.shead .prog i'); if (i && old && old !== i.style.width && !calm()) { const w = i.style.width; i.style.width = old; void i.offsetWidth; i.style.width = w; } // la barre avance au lieu de sauter
  return r;
})(renderSession);

/* ================= Petites animations ================= */
/* Courtes, une seule fois, et coupées si le téléphone demande moins d’animations. Jamais pendant la saisie : l’écran n’est animé que lorsqu’il change. */
let FX_AT = '';
render = (base => function () {
  const r = base.apply(this, arguments), v = $('#view'), w = v && v.querySelector('.wrap'), at = [UI.tab, UI.tool || '', UI.tab === 'suivi' ? UI.suivi : '', DB.active].join('|'); if (!w) return r;
  if (UI.tab === 'home') joinTons(w);
  if (at !== FX_AT) { FX_AT = at; if (!calm()) { [...w.children].slice(0, 8).forEach((n, i) => n.style.setProperty('--i', i)); v.classList.remove('fxin'); void v.offsetWidth; v.classList.add('fxin'); clearTimeout(render._t); render._t = setTimeout(() => v.classList.remove('fxin'), 1100); } } else v.classList.remove('fxin');
  return r;
})(render);
openModal = (base => function (html) { const m = $('#modal'), was = m.classList.contains('open'), r = base(html), s = m.querySelector('.sheet'); if (s && !was && !calm()) { m.classList.add('fxm'); setTimeout(() => m.classList.remove('fxm'), 420); } return r; })(openModal);
/* série validée : la coche éclot, la ligne s’allume un instant */
setDone = (base => function (ei, si) {
  const x = DB.draft && DB.draft.exercises[ei] && DB.draft.exercises[ei].sets[si], was = x && x.done; base(ei, si); if (!x || was || !x.done || calm()) return;
  const b = $(`#session [data-a=setDone][data-v="${ei}.${si}"]`), row = b && b.closest('.srow'); if (row) { row.classList.add('fxok'); setTimeout(() => row.classList.remove('fxok'), 800); }
})(setDone);
