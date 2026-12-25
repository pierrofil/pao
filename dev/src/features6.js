/* PAO v1.9 — métronome de tempo */
'use strict';
let METRO = null;
const MT_CONC = new Set(['pull_h', 'pull_v', 'biceps', 'arr_epa', 'epa_iso', 'triceps', 'leg_curl', 'quad_iso', 'mollets', 'hip_flex', 'abd', 'push_v']); // mouvements qui débutent par la montée
const concFirst = ex => { const own = ex && (P().metroUp || {})[ex.id]; return own != null ? own : !!ex && (MT_CONC.has(ex.p) || /^(sdt|sdt_sumo)$|hip_thrust|pont/.test(ex.id)); };
const MT_PH = [['Descends', 'var(--c1)', 330], ['Pause', 'var(--c4)', 550], ['Monte', 'var(--acc)', 780], ['Pause', 'var(--c4)', 550]];
function metroCycle(t, up) {
  const s = tpParts(t), x = String(t).split('');
  const ph = [0, 1, 2, 3].map(i => ({ i, sec: s[i], l: i === 2 && x[2] === 'X' ? 'Explose' : MT_PH[i][0], c: MT_PH[i][1], f: MT_PH[i][2] }));
  return (up ? [ph[2], ph[3], ph[0], ph[1]] : ph).filter(p => p.sec > 0);
}
function metroOpen(ei, tempo) {
  const e = ei != null ? DB.draft.exercises[ei] : null, ex = e && EX[e.ex];
  const si = e ? e.sets.findIndex(x => x.type === 'work' && !x.done) : -1;
  stopTimer(); if (METRO) clearInterval(METRO.iv);
  METRO = { ei, si, ex, t: tempo || (e && e.tempo) || '2010', up: ex ? concFirst(ex) : false, target: e ? (si >= 0 && e.sets[si].reps) || e.presc.rTarget || 10 : 10, rpe: si >= 0 ? e.sets[si].rpe : null, st: 'ready', reps: 0 };
  metroRender(); wakeOn();
}
function metroBeep(at, f, dur, vol) {
  if (DB.settings.metroSound === false || !AUDIO) return;
  try { const t = Math.max(AUDIO.currentTime, AUDIO.currentTime + (at - performance.now()) / 1000), o = AUDIO.createOscillator(), g = AUDIO.createGain(); o.frequency.value = f; o.connect(g); g.connect(AUDIO.destination); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.start(t); o.stop(t + dur + 0.02); METRO.osc.push(o); if (METRO.osc.length > 12) METRO.osc.shift(); } catch (e) { }
}
function metroSay(txt) {
  if (!DB.settings.metroVoice || !('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'fr-FR'; u.rate = 1.25; speechSynthesis.speak(u); } catch (e) { }
}
/* seconde n (0 = début de la 1re rep) → rep, phase, seconde dans la phase */
function metroAt(n) {
  const m = METRO, rep = Math.floor(n / m.len); let k = n - rep * m.len, i = 0;
  while (k >= m.cyc[i].sec) k -= m.cyc[i++].sec;
  return { rep, ph: m.cyc[i], k, start: k === 0 };
}
function metroStart() {
  const m = METRO;
  try { AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)(); if (AUDIO.state === 'suspended') AUDIO.resume(); } catch (e) { }
  m.cyc = metroCycle(m.t, m.up); m.len = m.cyc.reduce((a, p) => a + p.sec, 0);
  m.osc = []; m.st = 'run'; m.reps = 0; m.t0 = performance.now() + 3200; m.next = -3; m.shown = null;
  clearInterval(m.iv); metroRender(); m.iv = setInterval(metroTick, 40); metroTick();
}
function metroTick() {
  const m = METRO; if (!m || m.st !== 'run') return;
  const now = performance.now();
  if (m.next < (now - m.t0) / 1000 - 1) m.next = Math.floor((now - m.t0) / 1000); // écran resté en arrière-plan : on ne rattrape pas les bips
  while (m.t0 + m.next * 1000 < now + 150) { // sons programmés un peu à l’avance pour rester réguliers
    const n = m.next++, at = m.t0 + n * 1000;
    if (n < 0) { metroBeep(at, 440, 0.08, 0.2); continue; }
    const a = metroAt(n);
    if (a.start) metroBeep(at, a.ph.f, 0.18, 0.35); else metroBeep(at, 1000, 0.03, 0.12);
    if (n === m.target * m.len) [0, 130, 260].forEach(d => metroBeep(at + d, 1175, 0.1, 0.3));
  }
  const n = Math.floor((now - m.t0) / 1000);
  if (n === m.shown) return; m.shown = n;
  const q = s => document.querySelector('#metro ' + s);
  if (n < 0) { q('.mph').textContent = 'Prêt'; q('.mct').textContent = Math.min(3, -n); return; }
  const a = metroAt(n); m.reps = a.rep;
  q('.mph').textContent = a.ph.l; q('.mph').style.color = a.ph.c;
  q('.mct').textContent = a.ph.sec - a.k; q('.mrep').textContent = `Rep ${a.rep + 1}${a.rep >= m.target ? ' · objectif atteint' : ' / ' + m.target}`;
  const bar = q('.mbar i');
  if (a.start) { metroSay(a.ph.l); bar.style.transition = 'none'; bar.style.width = '0'; bar.style.background = a.ph.c; void bar.offsetWidth; bar.style.transition = `width ${a.ph.sec}s linear`; bar.style.width = '100%'; }
}
function metroStop() { const m = METRO; m.st = 'done'; clearInterval(m.iv); (m.osc || []).forEach(o => { try { o.stop(); } catch (e) { } }); try { speechSynthesis.cancel(); } catch (e) { } metroRender(); }
function metroClose() { if (METRO) { clearInterval(METRO.iv); (METRO.osc || []).forEach(o => { try { o.stop(); } catch (e) { } }); } METRO = null; try { speechSynthesis.cancel(); } catch (e) { } $('#metro').classList.remove('open'); if (!DB.draft) wakeOff(); }
function metroRender() {
  const m = METRO, el = $('#metro'), S = DB.settings; el.classList.add('open');
  const chk = (k, on, l) => `<label class="chk"><input type="checkbox" data-mt="${k}" ${on ? 'checked' : ''}> ${l}</label>`;
  const head = `<div class="row between"><div><h2>Métronome ${tpTxt(m.t)}</h2><div class="small muted">${m.ex ? esc(m.ex.n) + (m.si >= 0 ? ` · série ${DB.draft.exercises[m.ei].sets.slice(0, m.si + 1).filter(x => x.type === 'work').length}` : '') : tpSec(m.t) + ' s par rep'}</div></div><button class="btn sm ghost" data-a="mtClose" aria-label="Fermer">✕</button></div>`;
  let b;
  if (m.st === 'run') b = `<div class="mbig"><div class="mrep">Rep 1 / ${m.target}</div><div class="mph">Prêt</div><div class="mct">3</div><div class="mbar"><i></i></div></div><button class="btn primary block mstop" data-a="mtStop">Stop</button>`;
  else if (m.st === 'done') b = `<div class="mbig"><div class="mrep">Reps terminées</div><div class="row" style="justify-content:center;gap:20px"><button class="btn" data-a="mtRep" data-v="-1">−</button><div class="mct">${m.reps}</div><button class="btn" data-a="mtRep" data-v="1">+</button></div><div class="small muted">${mmss(m.reps * tpSec(m.t))} sous tension</div></div>
      ${m.si >= 0 ? `<div class="field"><span>RPE ressenti (10 = plus aucune rep possible)</span><div class="scale" style="grid-template-columns:repeat(9,1fr)">${[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(r => `<button class="${m.rpe === r ? 'on' : ''}" style="font-size:.85rem" data-a="mtRPE" data-v="${r}">${fmt(r)}</button>`).join('')}</div></div><button class="btn primary block" data-a="mtOK" ${m.reps ? '' : 'disabled'}>Valider la série (${m.reps} reps)</button><p class="tiny dim" style="text-align:center">Les reps et le RPE règlent la charge de la série suivante.</p>` : ''}<button class="btn block" data-a="mtStart">${m.ex && m.ex.uni ? 'Autre côté' : 'Recommencer'}</button>`;
  else b = `${m.ex ? '' : `<div class="row" style="margin:14px 0">${TEMPOS.map(t => `<button class="btn sm ${t === m.t ? 'primary' : ''}" data-a="mtTempo" data-v="${t}">${tpTxt(t)}</button>`).join('')}</div>`}
      <div class="row between" style="margin:14px 0"><span>Reps visées</span><div class="row"><button class="btn sm" data-a="mtTarget" data-v="-1">−</button><b style="min-width:32px;text-align:center">${m.target}</b><button class="btn sm" data-a="mtTarget" data-v="1">+</button></div></div>
      <div class="seg"><button class="${m.up ? '' : 'on'}" data-a="mtUp" data-v="0">Commence par la descente</button><button class="${m.up ? 'on' : ''}" data-a="mtUp" data-v="1">par la montée</button></div>
      <div style="margin:14px 0">${chk('metroSound', S.metroSound !== false, 'Bips (grave : descente, aigu : montée)')}${'speechSynthesis' in window ? chk('metroVoice', S.metroVoice, 'Voix (« Descends », « Monte »)') : ''}</div>
      <button class="btn primary block mstop" data-a="mtStart">Démarrer</button><p class="tiny dim">3 secondes pour te placer, puis ça part. Il continue après l’objectif : appuie sur Stop quand tu as fini. Pas de son sur iPhone ? Vérifie le mode silencieux.</p>`;
  el.innerHTML = `<div class="wrap" style="padding-top:calc(16px + var(--safe-t))">${head}${b}</div>`;
}
document.body.appendChild(Object.assign(document.createElement('div'), { id: 'metro' }));
Object.assign(A, {
  metro: el => metroOpen(el.dataset.v ? +el.dataset.v : null),
  mtClose: () => metroClose(), mtStart: () => metroStart(), mtStop: () => metroStop(),
  mtRep: el => { METRO.reps = Math.max(0, METRO.reps + (+el.dataset.v)); metroRender(); },
  mtRPE: el => { METRO.rpe = +el.dataset.v; metroRender(); },
  mtTarget: el => { METRO.target = clamp(METRO.target + (+el.dataset.v), 1, 50); metroRender(); },
  mtTempo: el => { METRO.t = el.dataset.v; metroRender(); },
  mtUp: el => { METRO.up = el.dataset.v === '1'; if (METRO.ex) { const p = P(); (p.metroUp = p.metroUp || {})[METRO.ex.id] = METRO.up; save(); } metroRender(); },
  mtOK: () => { const { ei, si, reps, rpe } = METRO; metroClose(); const e = DB.draft && DB.draft.exercises[ei], x = e && e.sets[si]; if (!x || x.done) return; x.reps = reps; x.rpe = rpe; x.rpeSet = true; setDone(ei, si); },
});
document.addEventListener('change', e => { const k = e.target.dataset.mt; if (k) { DB.settings[k] = e.target.checked; save(); } });
