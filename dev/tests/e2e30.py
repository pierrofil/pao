import asyncio
from playwright.async_api import async_playwright
# v3.7 : vrai nombre de tractions ; tableau des coachés
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    cx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,timezone_id='Europe/Paris'); pg=await cx.new_page(); J=pg.evaluate; W=pg.wait_for_timeout
    await pg.clock.install(time='2026-12-25T18:00:00+01:00') # vendredi
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await W(300)
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    # test de niveau : la question n’apparaît que si on répond « sans aide »
    await pg.click('[data-a=nvGo]')
    async def pick(v): await pg.click(f'.nvo [data-v="{v}"]'); await W(50)
    for v in (0,0,0,'pompes','tractions_assist'): await pick(v)
    ck('pas de question avec aide', 'chaise' in await pg.inner_text('#modal h2')); await pg.click('[data-a=nvBack]'); await pick('tractions'); ck('question posée', 'Combien de tractions' in await pg.inner_text('#modal h2')); await pg.screenshot(path='shots/v37a.png')
    for x in ('','0','99','abc'): await pg.fill('#nvNum',x); await pg.click('[data-a=nvNum]'); ck(f'refusé « {x} »', await pg.locator('#nvNum').count()==1)
    await pg.fill('#nvNum','5'); await pg.click('[data-a=nvNum]'); await pick('squat_goblet'); await pick('box_jump'); await pick(0); ck('récap', '5 d’affilée' in await pg.inner_text('#modal')); await pg.click('[data-a=nvApply]'); await W(100)
    ck('enregistré', await J("P().maxR.tractions.n===5&&!currentE1(P(),'tractions')"))
    # séance : e(reps connues, zone, RPE, options)
    await J("""()=>{window.e=(n,lo,hi,rpe,o={})=>{const p=P();p.sessions=o.s||[];p.e1rm={};p.best=o.best||{};p.bwMode=o.mode||{};p.maxR=n?{tractions:{n,d:'2026-12-25'}}:undefined;p.info.bw=o.bw||'';p.info.public=o.pub||'standard';if(o.bw)setMaxRep(p,'tractions',n);p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2,public:o.pub||'standard'});
      const eq=p.equip;if(o.eq)p.equip=o.eq;const g=DB.gyms;const base=prescribe;prescribe=(...a)=>({...base(...a),rMin:lo,rMax:hi,rTarget:Math.round((lo+hi)/2),rpe,sets:3});const x=makeSessionEx(p.program,p.program.plan[0],0,{ex:'tractions',role:'sec',slot:'pullVA'},p);prescribe=base;p.equip=eq;return x};
      window.R=x=>[x.bwMode,x.sets.filter(y=>y.type==='work').map(y=>y.reps).join()]}""")
    ck('peu de reps : aide proposée', await J("(x=>R(x).join('|')==='assist|14,14,14'&&/Tu en fais 5/.test(x.presc.note))(e(5,12,15,6))"))
    ck('assez de reps : sans aide', await J("R(e(18,12,15,6)).join('|')")=='pdc|14,14,14')
    ck('zone force : sans aide', await J("R(e(8,4,6,8)).join('|')")=='pdc|6,6,6')
    ck('sans matériel d’aide : moitié du max', await J("(x=>R(x).join('|')==='pdc|3,3,3'&&/séries de 3/.test(x.presc.note))(e(5,12,15,6,{eq:['traction']}))"))
    ck('sport santé : réserve respectée', await J("R(e(5,12,15,6,{eq:['traction'],pub:'sante'})).join('|')")=='pdc|1,1,1')
    ck('mode choisi gardé', await J("R(e(5,12,15,6,{mode:{tractions:'pdc'}})).join('|')")=='pdc|3,3,3')
    ck('sans réponse : comme avant', await J("(x=>R(x).join('|')==='pdc|14,14,14'&&/Première fois/.test(x.presc.note))(e(0,12,15,6))"))
    ck('poids connu : 1RM et aide en kg', await J("(x=>currentE1(P(),'tractions')>80&&x.bwMode==='assist'&&x.sets[0].kg<0)(e(5,12,15,6,{bw:80}))"))
    ck('séances faites : elles priment', await J("""(x=>x.bwMode==='pdc'&&x.sets[0].reps===10)(e(18,8,12,7,{s:[{id:'a',d:'2026-12-23',exercises:[{ex:'tractions',bwMode:'pdc',presc:{rpe:7},sets:[{type:'work',done:true,reps:9,trep:9,rpe:7}]}]}]}))"""))
    # vraie séance : toucher « Poids du corps » part du vrai nombre, pas de 14
    await J("""()=>{e(5,12,15,6);const p=P(),ti=p.program.templates.findIndex(t=>t.slots.some(s=>s.ex==='tractions'));save();UI.tab='home';render();DB.draft=buildSession(ti);DB.draft.exercises=DB.draft.exercises.filter(x=>x.ex==='tractions');UI.sessionOpen=true;save();renderSession()}"""); await W(150); await pg.screenshot(path='shots/v37b.png')
    ck('aide au départ', await J("DB.draft.exercises[0].bwMode")=='assist'); await pg.click('#session [data-a=bwMode][data-k=pdc]'); await W(80); ck('sans aide : 3 reps', await J("DB.draft.exercises[0].sets.map(x=>x.reps).every(x=>x===3)")); await pg.screenshot(path='shots/v37c.png'); await J("DB.draft=null;UI.sessionOpen=false;renderSession();P().bwMode={}")
    # coachés
    ck('un seul profil : fenêtre simple', await J("(A.pchip(),document.querySelector('#modal h2').textContent)")=='Changer de profil'); await J("closeModal()")
    await J("""()=>{const mk=(name,o)=>{const p=newProfile(name);if(o.pr!==0){p.program=generateProgram(p,{...defaultWiz(),goal:'force',days:3,level:2});p.program.createdAt='2026-12-01';p.program.weekdays=o.wd||[0,2,4]}(o.s||[]).forEach((d,i)=>p.sessions.push({id:name+i,d,end:Date.parse(d+'T18:00'),name:'Séance X',min:50,srpe:7,exercises:[]}));sortSessions(p);if(o.pain)p.wellness.push({d:'2026-12-24',sleep:3,stress:3,fatigue:3,doms:3,pain:o.pain,zone:'genou'});if(o.sy)p.syncAt=Date.parse(o.sy);DB.profiles[name]=Object.assign(p,{id:name});return p};
      mk('Alice',{s:['2026-12-21','2026-12-23'],pain:7});mk('Bruno',{s:['2026-12-09'],sy:'2026-12-10T12:00'});mk('Chloe',{s:['2026-12-21','2026-12-23','2026-12-25'],pain:3});mk('Dan',{pr:0});mk('Eve',{s:['2026-12-24']});DB.profiles.Eve.program.progress.week=99;const f=mk('Fay',{s:['2026-12-25'],wd:[]});save();render()}""")
    for t in ('home','suivi'):
      await pg.click(f'nav [data-tab={t}]'); await pg.click('#pchip'); await W(80); ck(f'ouvert depuis {t}', 'Mes coachés' in await pg.inner_text('#modal h2')); (await pg.screenshot(path='shots/v37d.png') if t=='home' else None); 
      if t=='home': g=await J("Object.fromEntries([...document.querySelectorAll('#modal .corow')].map(r=>[r.querySelector('b').textContent,r.innerText.replace(/\\s+/g,' ')]))")
      await J("closeModal()")
    print(g); order=list(g)
    ck('douleur en premier', order[0]=='Alice' and '7/10 genou · hier' in g['Alice']); ck('dernière et prochaine', 'Dernière mer. 23 déc. · Séance X · RPE 7' in g['Alice'] and 'Prochaine aujourd’hui · Full body A' in g['Alice'])
    ck('semaine finie : lundi', 'Dernière aujourd’hui' in g['Chloe'] and 'Prochaine lun. 28 déc.' in g['Chloe'] and '3/10' in g['Chloe']); ck('données anciennes signalées', 'dernier envoi il y a 15 j' in g['Bruno'])
    ck('cas limites', 'pas de programme' in g['Dan'] and 'aucune' in g['Dan'] and 'programme terminé' in g['Eve'] and 'jour libre' in g['Fay'])
    await pg.click('#pchip'); await pg.click('#modal [data-a=switchProfile][data-v=Bruno]'); ck('ouvre la fiche', await J("DB.active")=='Bruno')
    # séance déplacée par le coaché : le coach voit le bon jour ; données piégées écartées
    ck('déplacement transmis', await J("""(()=>{const q=DB.profiles.Alice;q.moves=[{k:'weekdays',from:'2026-12-25',to:'2026-12-27'}];const d=syncRead(JSON.stringify(syncPayload(q,{}))),c=newProfile('C');syncMerge(c,d);return nextOf(c).d==='2026-12-27'})()"""))
    ck('déplacement piégé', await J("""(()=>{const d=syncRead(JSON.stringify({...syncPayload(DB.profiles.Alice,{}),moves:[{k:'__proto__',from:'x',to:'<b>'},null,{k:'weekdays',from:'2026-12-25',to:'zz'}]})),c=newProfile('C');syncMerge(c,d);return c.moves.length===0})()"""))
    ck('nom piégé', await J("(()=>{DB.profiles.Dan.name='<img src=x onerror=window.X=1>';A.pchip();return !document.querySelector('#modal img')})()")); await W(100); ck('rien exécuté', await J("window.X===undefined"))
    t=await J("""(()=>{const s=JSON.stringify(DB.profiles.Alice);for(let i=0;i<24;i++)DB.profiles['z'+i]={...JSON.parse(s),id:'z'+i};const a=performance.now();A.pchip();return performance.now()-a})()"""); print('30 profils', round(t),'ms'); ck('rapide', t<400)
    for w in (320,390):
      await pg.set_viewport_size({'width':w,'height':640}); r=[await J("document.querySelector('.sheet').scrollWidth-document.querySelector('.sheet').clientWidth"), await J("(UI.tab='prof',render(),document.documentElement.scrollWidth-innerWidth)")]; ck(f'débordement {w} {r}', max(r)<=0)
    print('ERRORS',errs); await b.close()
asyncio.run(main())
