/* PAO v1.5 — import des activités Strava (fichier activities.csv de l’export du compte, ou l’archive .zip) */
'use strict';

/* Lecture d’un CSV (guillemets, virgules, retours à la ligne dans les champs) */
function parseCSV(txt) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f.length || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.length > 1 || (r[0] || '').trim());
}

/* Extraction d’un seul fichier d’une archive .zip, sans charger toute l’archive (lecture par morceaux) */
async function zipExtract(file, wanted) {
  const size = file.size, tailLen = Math.min(size, 66000);
  const tail = new DataView(await file.slice(size - tailLen).arrayBuffer());
  let eocd = -1;
  for (let i = tailLen - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('zip');
  let cdSize = tail.getUint32(eocd + 12, true), cdOff = tail.getUint32(eocd + 16, true), count = tail.getUint16(eocd + 10, true);
  if (cdOff === 0xffffffff || count === 0xffff) { // zip64
    const loc = eocd - 20;
    if (loc >= 0 && tail.getUint32(loc, true) === 0x07064b50) {
      const z64 = Number(tail.getBigUint64(loc + 8, true));
      const rec = new DataView(await file.slice(z64, z64 + 56).arrayBuffer());
      count = Number(rec.getBigUint64(32, true)); cdSize = Number(rec.getBigUint64(40, true)); cdOff = Number(rec.getBigUint64(48, true));
    }
  }
  const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer());
  const dec = new TextDecoder();
  let p = 0;
  for (let n = 0; n < count && p < cdSize; n++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const method = cd.getUint16(p + 10, true);
    let csize = cd.getUint32(p + 20, true), lho = cd.getUint32(p + 42, true);
    const nlen = cd.getUint16(p + 28, true), xlen = cd.getUint16(p + 30, true), clen = cd.getUint16(p + 32, true);
    const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nlen));
    if (csize === 0xffffffff || lho === 0xffffffff) { // champs zip64 dans l’extra
      let x = p + 46 + nlen; const end = x + xlen;
      while (x < end) { const id = cd.getUint16(x, true), sz = cd.getUint16(x + 2, true); if (id === 1) { let q = x + 4; if (cd.getUint32(p + 24, true) === 0xffffffff) q += 8; if (csize === 0xffffffff) { csize = Number(cd.getBigUint64(q, true)); q += 8; } if (lho === 0xffffffff) lho = Number(cd.getBigUint64(q, true)); } x += 4 + sz; }
    }
    if (wanted(name)) {
      const lh = new DataView(await file.slice(lho, lho + 30).arrayBuffer());
      const start = lho + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
      const blob = file.slice(start, start + csize);
      if (method === 0) return await blob.text();
      if (method === 8) return await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      throw new Error('method');
    }
    p += 46 + nlen + xlen + clen;
  }
  throw new Error('absent');
}

/* Dates Strava : « Dec 20, 2026, 7:15:30 AM » (anglais) ou « 20 déc. 2026, 07:15:30 » (français) — en UTC dans l’export */
const MOIS = { jan: 0, janv: 0, fev: 1, févr: 1, fevr: 1, feb: 1, mar: 2, mars: 2, apr: 3, avr: 3, may: 4, mai: 4, jun: 5, juin: 5, jul: 6, juil: 6, aug: 7, aout: 7, août: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11, déc: 11 };
function parseStravaDate(s) {
  s = (s || '').trim();
  let m = s.match(/^([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4}),? (\d{1,2}):(\d{2})(?::(\d{2}))? ?(AM|PM)?/i);
  if (m) { let h = +m[4]; if (m[7]) { if (/pm/i.test(m[7]) && h < 12) h += 12; if (/am/i.test(m[7]) && h === 12) h = 0; } const mo = MOIS[m[1].toLowerCase()]; if (mo == null) return null; return new Date(Date.UTC(+m[3], mo, +m[2], h, +m[5], +(m[6] || 0))); }
  m = s.match(/^(\d{1,2}) ([A-Za-zéû]+)\.? (\d{4}),? (\d{1,2}):(\d{2})(?::(\d{2}))?/i);
  if (m) { const k = m[2].toLowerCase().normalize('NFC'); const mo = MOIS[k] ?? MOIS[k.slice(0, 4)] ?? MOIS[k.slice(0, 3)]; if (mo == null) return null; return new Date(Date.UTC(+m[3], mo, +m[1], +m[4], +m[5], +(m[6] || 0))); }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (m) return new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)));
  const d = new Date(s); return isNaN(d) ? null : d;
}
function localISO(d) { const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return x.toISOString().slice(0, 10); }
function numFR(v) { v = String(v || '').trim(); if (!v) return null; if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(v)) v = v.replace(/,/g, ''); else v = v.replace(',', '.'); const n = parseFloat(v); return isFinite(n) ? n : null; }

/* Types Strava → PAO (la muscu reste saisie dans PAO pour éviter les doublons) */
function stravaKind(t) {
  t = (t || '').toLowerCase();
  if (/swim|natation|nage/.test(t)) return 'natation';
  if (/ride|cycl|vélo|velo|bike|vtt|gravel|handcycle/.test(t)) return 'velo';
  if (/run|course|trail|footing/.test(t)) return 'course';
  if (/yoga|pilates|stretch|étirement|mobil/.test(t)) return 'mobilite';
  if (/weight|musculation|crossfit|workout|entraînement|hiit|training/.test(t)) return 'muscu';
  return 'autre';
}
function parseStravaActivities(txt) {
  const rows = parseCSV(txt.replace(/^\ufeff/, ''));
  if (rows.length < 2) throw new Error('vide');
  const H = rows[0].map(h => h.trim().toLowerCase());
  const find = (re, nth) => { let k = 0; for (let i = 0; i < H.length; i++) if (re.test(H[i])) { if (k === (nth || 0)) return i; k++; } return -1; };
  const iId = find(/^activity id$|^id de l.activité$|^id d.activité$/), iDate = find(/^activity date$|^date de l.activité$/), iName = find(/^activity name$|^nom de l.activité$/), iType = find(/^activity type$|^type d.activité$/);
  const iEl = find(/^elapsed time$|^temps écoulé$|^durée écoulée$/), iMov = find(/^moving time$|^temps de déplacement$/), iDist = find(/^distance$/), iUp = find(/^elevation gain$|^dénivelé positif$|^gain d.altitude$/), iPE = find(/perceived exertion|effort perçu/), iDesc = find(/^activity description$|^description de l.activité$/);
  let jId = iId, jDate = iDate, jName = iName, jType = iType, jEl = iEl;
  if ((iDate < 0 || iType < 0 || (iEl < 0 && iMov < 0)) && H.length >= 7 && parseStravaDate(rows[1][1])) { jId = 0; jDate = 1; jName = 2; jType = 3; jEl = 5; } // ordre fixe des colonnes Strava, si les titres sont traduits
  else if (iDate < 0 || iType < 0 || (iEl < 0 && iMov < 0)) throw new Error('colonnes');
  const out = [];
  rows.slice(1).forEach(r => {
    const d = parseStravaDate(r[jDate]); if (!d) return;
    const sec = (iMov >= 0 ? numFR(r[iMov]) : null) || numFR(r[jEl] ?? '');
    if (!sec) return;
    let dist = iDist >= 0 ? numFR(r[iDist]) : (jEl === 5 && iEl < 0 ? numFR(r[6]) : null);
    const kind = stravaKind(r[jType]);
    if (dist != null && dist > 400 && kind !== 'natation') dist = dist / 1000; // colonne en mètres
    if (kind === 'natation' && dist != null && dist > 20) dist = dist / 1000;
    const pe = iPE >= 0 ? numFR(r[iPE]) : null;
    out.push({ sid: jId >= 0 ? String(r[jId]).trim() : localISO(d) + '_' + Math.round(sec), d: localISO(d), end: d.getTime() + (numFR(r[jEl]) || sec) * 1000, type: r[jType], kind, name: jName >= 0 ? r[jName] : '', min: Math.max(1, Math.round(sec / 60)), dist: dist != null ? Math.round(dist * 100) / 100 : null, dplus: iUp >= 0 && hasDplus(kind) && numFR(r[iUp]) > 0 ? Math.round(numFR(r[iUp])) : null, rpe: pe != null && pe >= 1 && pe <= 10 ? Math.round(pe) : null, desc: iDesc >= 0 ? r[iDesc] : '' });
  });
  return out;
}

/* ================= Écran d’import ================= */
function stravaModal() {
  UI.sv = UI.sv || { kinds: ['course', 'velo', 'natation', 'mobilite'], rpe: 5, from: '' };
  const v = UI.sv, list = v.list;
  const K = { course: 'Course', velo: 'Vélo', natation: 'Natation', mobilite: 'Yoga / mobilité', muscu: 'Musculation / workout', autre: 'Autres (marche, rando…)' };
  let body;
  if (!list) {
    body = `<p class="small muted">Strava ne permet pas une synchro automatique sans serveur ni abonnement développeur, mais tu peux importer ton historique d’un coup :</p>
      <ol class="small muted" style="padding-left:18px"><li>Sur <b>strava.com</b> (navigateur, pas l’appli) : Paramètres → <b>Mon compte</b> → « Télécharger ou supprimer ton compte » → <b>Demander une archive</b>.</li>
      <li>Strava t’envoie un mail avec un lien (ça peut prendre quelques heures). Télécharge l’archive <b>.zip</b>.</li>
      <li>Choisis ici l’archive .zip, ou le fichier <b>activities.csv</b> qu’elle contient.</li></ol>
      <button class="btn primary block" data-a="svPick">Choisir le fichier</button><input type="file" id="svFile" accept=".zip,.csv,application/zip,text/csv" style="display:none">
      <p class="tiny dim">Le fichier est lu sur ton téléphone, rien n’est envoyé nulle part. Les activités déjà importées sont ignorées : tu peux refaire l’import plus tard avec une archive plus récente.</p>`;
  } else {
    const p = P(), have = new Set((p.cardio || []).filter(c => c.sid).map(c => c.sid));
    const sel = list.filter(a => v.kinds.includes(a.kind) && (!v.from || a.d >= v.from));
    const fresh = sel.filter(a => !have.has(a.sid));
    const upN = list.filter(a => a.dplus && (p.cardio || []).some(c => c.sid === a.sid && c.dplus == null)).length;
    const counts = {}; list.forEach(a => counts[a.kind] = (counts[a.kind] || 0) + 1);
    const withRPE = fresh.filter(a => a.rpe).length;
    body = `<p class="small">${list.length} activités trouvées dans le fichier.</p>
      <div class="field"><span>Types à importer</span><div class="row">${Object.entries(K).filter(([k]) => counts[k]).map(([k, l]) => `<button class="btn sm ${v.kinds.includes(k) ? 'primary' : ''}" data-a="svKind" data-v="${k}">${l} (${counts[k]})</button>`).join('')}</div>
      ${counts.muscu ? '<span class="tiny dim">La musculation est déjà dans PAO : laisse-la décochée pour éviter les doublons (cochée, elle compte en « Autre »).</span>' : ''}</div>
      <label class="field"><span>Seulement à partir du</span><input type="date" data-sv="from" value="${esc(v.from)}"></label>
      <label class="field"><span>RPE de séance quand Strava n’a pas l’effort perçu (${fresh.length - withRPE} activités)</span><input inputmode="numeric" data-sv="rpe" value="${v.rpe}"></label>
      <p class="tiny dim">${withRPE} activités ont un « effort perçu » saisi dans Strava (échelle 1-10) : il est repris tel quel. Sinon, la valeur ci-dessus sert à calculer la charge (RPE × minutes, Foster 2001) ; tu peux corriger chaque activité ensuite dans Suivi → Historique.</p>
      <button class="btn primary block" data-a="svGo" ${fresh.length || upN ? '' : 'disabled'}>${!fresh.length && upN ? `Compléter le dénivelé de ${upN} activité${upN > 1 ? 's' : ''}` : `Importer ${fresh.length} activité${fresh.length > 1 ? 's' : ''}${sel.length - fresh.length ? ` (${sel.length - fresh.length} déjà là)` : ''}`}</button>
      <button class="btn ghost block" data-a="svReset">Choisir un autre fichier</button>`;
  }
  openModal(`<h2>Importer depuis Strava</h2>${body}`);
}
Object.assign(A, {
  stravaBox: () => { UI.sv = UI.sv && UI.sv.list ? UI.sv : null; stravaModal(); },
  svPick: () => { const f = $('#svFile'); f.value = ''; f.click(); },
  svReset: () => { UI.sv.list = null; stravaModal(); },
  svKind: el => { const v = UI.sv, k = el.dataset.v, i = v.kinds.indexOf(k); if (i >= 0) v.kinds.splice(i, 1); else v.kinds.push(k); stravaModal(); },
  svGo: () => {
    const v = UI.sv, p = P(); p.cardio = p.cardio || [];
    const have = new Set(p.cardio.filter(c => c.sid).map(c => c.sid));
    const rpe = Math.min(10, Math.max(0, parseInt(v.rpe, 10) || 5));
    const up = {}; v.list.forEach(a => { if (a.dplus) up[a.sid] = a.dplus; }); p.cardio.forEach(c => { if (c.sid && c.dplus == null && up[c.sid]) c.dplus = up[c.sid]; });
    let n = 0;
    v.list.filter(a => v.kinds.includes(a.kind) && (!v.from || a.d >= v.from) && !have.has(a.sid)).forEach(a => {
      p.cardio.push({ id: uid(), sid: a.sid, src: 'strava', type: a.kind === 'muscu' ? 'autre' : a.kind, d: a.d, end: a.end, min: a.min, dist: a.dist, dplus: a.dplus, rpe: a.rpe ?? rpe, rpeEstime: a.rpe == null, note: (a.name || a.type || '').slice(0, 80) });
      n++;
    });
    p.cardio.sort((x, y) => x.d.localeCompare(y.d));
    DB.lastStravaImport = Date.now();
    UI.sv = null; save(); closeModal(); render(); toast(!n ? 'Dénivelé complété' : `${n} activité${n > 1 ? 's' : ''} Strava importée${n > 1 ? 's' : ''}`);
  },
  editCardio: el => {
    const c = P().cardio.find(x => x.id === el.dataset.v); if (!c) return;
    UI.cardioEdit = c.id;
    openModal(`<h2>${esc((CARDIO[c.type] || CARDIO.autre).l)} du ${esc(fdate(c.d))}</h2><p class="small muted">${esc(c.note || '')}${c.src === 'strava' ? ' · importé de Strava' : ''}</p>
      <div class="grid2"><label class="field"><span>Durée (min)</span><input inputmode="numeric" data-ce="min" value="${c.min}"></label><label class="field"><span>Distance (km)</span><input inputmode="decimal" data-ce="dist" value="${c.dist ?? ''}"></label></div>${hasDplus(c.type) ? `<label class="field"><span>Dénivelé positif, D+ (m)</span><input inputmode="numeric" data-ce="dplus" value="${c.dplus ?? ''}"></label>` : ''}
      <div class="field"><span>RPE de la séance (0-10)${c.rpeEstime ? ' — valeur par défaut, à corriger' : ''}</span><div class="scale s11">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<button class="${c.rpe === i ? 'on' : ''}" data-a="ceRPE" data-v="${i}">${i}</button>`).join('')}</div></div>
      <div class="row"><button class="btn danger" data-a="delCardio" data-v="${c.id}">Supprimer</button><button class="btn primary" style="flex:1" data-a="closeModal">OK</button></div>`);
  },
  ceRPE: el => { const c = P().cardio.find(x => x.id === UI.cardioEdit); c.rpe = +el.dataset.v; c.rpeEstime = false; document.querySelectorAll('[data-a="ceRPE"]').forEach(b => b.classList.toggle('on', b === el)); save(); },
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.id !== 'svFile') return;
  const f = el.files[0]; if (!f) return;
  toast('Lecture du fichier…');
  try {
    let txt;
    if (/\.zip$/i.test(f.name) || f.type === 'application/zip') {
      if (typeof DecompressionStream === 'undefined') { toast('Ce navigateur ne sait pas ouvrir les .zip : choisis activities.csv'); return; }
      txt = await zipExtract(f, n => /(^|\/)activities\.csv$/i.test(n));
    } else txt = await f.text();
    const list = parseStravaActivities(txt);
    if (!list.length) { toast('Aucune activité trouvée dans ce fichier'); return; }
    UI.sv = UI.sv || { kinds: ['course', 'velo', 'natation', 'mobilite'], rpe: 5, from: '' };
    UI.sv.list = list; stravaModal();
  } catch (err) {
    toast(err.message === 'absent' ? 'activities.csv introuvable dans l’archive' : err.message === 'colonnes' ? 'Ce fichier ne ressemble pas à un export Strava' : 'Fichier illisible');
  }
});
document.addEventListener('input', e => { const el = e.target; if (el.dataset.sv && UI.sv) { UI.sv[el.dataset.sv] = el.value; if (el.dataset.sv === 'from') stravaModal(); }
  if (el.dataset.ce) { const c = P().cardio.find(x => x.id === UI.cardioEdit); if (c) { const v = num(el.value); if (el.dataset.ce === 'min' && v) c.min = v; if (el.dataset.ce === 'dist') c.dist = v; if (el.dataset.ce === 'dplus') c.dplus = v; save(); } } });

/* ================= v1.6 : matériel nécessaire en haut de la séance ================= */
const GEAR_L = { barre: 'Barre + disques', rack: 'Rack / cage', banc: 'Banc', halteres: 'Haltères', kb: 'Kettlebell', machines: 'Machines', poulie: 'Poulie', traction: 'Barre de traction / dips', elastiques: 'Élastique', box: 'Box / step', medball: 'Médecine-ball', trx: 'TRX / sangles', sled: 'Traîneau', skierg: 'SkiErg', rower: 'Rameur', ropes: 'Battle ropes', swiss: 'Swiss ball', sandbag: 'Sandbag' };
const GEAR_I = { barre: '🏋', rack: '▥', banc: '▭', halteres: '⚖', kb: '🔔', machines: '⚙', poulie: '⛓', traction: '⊓', elastiques: '〰', box: '▣', medball: '●', trx: '⋎', sled: '🛷', skierg: '⛷', rower: '🚣', ropes: '〰', swiss: '◯', sandbag: '▰' };
const RACK_EX = new Set(['squat_barre', 'squat_avant', 'dc_barre', 'dc_incline_b', 'dm_barre', 'push_press', 'good_morning']);
function exGear(ex, p) {
  if (!ex || !ex.eq || !ex.eq.length) return [];
  const have = equipSet(p);
  const opt = ex.eq.find(o => o.every(i => have.has(i))) || ex.eq[0];
  const g = opt.slice();
  if (g.includes('barre') && RACK_EX.has(ex.id)) g.push('rack');
  return g;
}
function sessionGear(s, p) {
  const m = {}; // clé -> {ex:Set, kg:Set}
  s.exercises.forEach(e => {
    const ex = EX[e.ex]; if (!ex) return;
    exGear(ex, p).forEach(k => {
      const it = m[k] = m[k] || { ex: [], kg: new Set() };
      if (!it.ex.includes(ex.n)) it.ex.push(ex.n);
      if (k === 'medball') e.sets.filter(x => x.type === 'work' && x.kg).forEach(x => it.kg.add('1×' + fmtN(x.kg)));
      if (k === 'halteres' || k === 'kb') {
        const li = loadInfo(ex, p);
        if (li.lt === k) e.sets.filter(x => x.type === 'work' && x.kg).forEach(x => it.kg.add((li.n === 2 ? '2×' : '1×') + fmtN(x.kg)));
      }
    });
  });
  return m;
}
function gearBar(s, p) {
  const m = sessionGear(s, p), keys = Object.keys(GEAR_L).filter(k => m[k]);
  if (!keys.length) return `<div class="gear"><span class="tiny dim">Matériel : aucun, poids du corps</span></div>`;
  return `<div class="gear" data-a="gearInfo" title="Détail du matériel"><span class="tiny dim">Matériel</span>${keys.map(k => {
    const kg = m[k].kg.size ? ' ' + [...m[k].kg].sort((a, b) => parseFloat(a.slice(2)) - parseFloat(b.slice(2))).map(x => x + ' kg').join(', ') : '';
    return `<span class="chip"><span aria-hidden="true">${GEAR_I[k]}</span> ${GEAR_L[k]}${kg ? `<b class="gkg">${esc(kg)}</b>` : ''}</span>`;
  }).join('')}</div>`;
}
A.gearInfo = () => {
  const s = DB.draft, p = P(); if (!s) return;
  const m = sessionGear(s, p), keys = Object.keys(GEAR_L).filter(k => m[k]);
  openModal(`<h2>Matériel de la séance</h2><div class="list">${keys.map(k => `<div class="it"><div><b>${GEAR_I[k]} ${GEAR_L[k]}</b>${m[k].kg.size ? ` <span class="tiny">(${[...m[k].kg].map(x => x + ' kg').join(', ')})</span>` : ''}<div class="tiny dim">${m[k].ex.map(esc).join(' · ')}</div></div></div>`).join('')}</div>
    <p class="tiny dim">Charges des séries de travail prévues ; ajuste selon tes sensations (RPE). Le matériel suit ta salle active (Profil).</p><button class="btn primary block" data-a="closeModal">OK</button>`);
};
