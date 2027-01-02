import asyncio
from playwright.async_api import async_playwright
# v3.27 : variantes de mouvements, au choix de la personne et jamais proposées d’office
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def phone(w=390,h=844,th='dark'):
      cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris'); pg=await cx.new_page(); pg.set_default_timeout(9000); pg.on('pageerror',lambda e:errs.append('JS '+str(e))); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
      await pg.evaluate("""th=>{DB.settings.theme=th;applyLook();DB.lastBackup=Date.now();const p=P();p.info.bw=75;p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2});save();render()}""",th); return pg
    fits=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet')].map(x=>x.scrollWidth))<=innerWidth")
    c=await phone(); J=c.evaluate
    r=await J("""(()=>{const M=Object.values(EX).filter(e=>e.man),bad=[];M.forEach(e=>{if(e.cues.length<2||!e.alt.length||e.alt.some(a=>!EX[a])||!EX[e.alt[0]]||!FIG[e.id])bad.push(e.id);if(e.load==='poids'&&!e.timed&&!tonCoef(e))bad.push('part du corps '+e.id);if(!objKind&&0)bad.push('')});const N=Object.values(EX).map(e=>e.n);return [Object.keys(EX).length,M.length,bad,N.length-new Set(N).size]})()"""); print(r); ck('fiches complètes', r[1]==71 and not r[2] and r[3]==0)
    for q in ('pike push up box','pompes pieds surélevés box','pike surélevé','chin up','hspu','kickback','corde à sauter','burpee complet','chaise mur'): 
      l=await J("q=>exSearch(q).map(e=>e.id)",q); print(q,l[:4]); ck('recherche '+q, len(l)>0)
    ck('le mouvement demandé en premier', (await J("exSearch('pike push up box')[0].id"))=='pike_box')
    # jamais d’office : programmes, séances express, séances par muscle
    r=await J("""(()=>{const p=P(),k=p.program,h=new Set();let n=0;const see=id=>{n++;if(EX[id].man)h.add(id)};for(const eq of [EQUIP.map(e=>e[0]),['halteres','box'],[]]){p.equip=eq;for(const goal of Object.keys(GOALS))for(const level of [1,2,3]){const pr=p.program=generateProgram(p,{...defaultWiz(),goal,days:4,level});pr.templates.forEach((t,ti)=>{pr.plan.forEach(w=>weekSlots(pr,w,ti,p).forEach(s=>see(s.ex)));const x=buildExpress(ti,{ti,dur:20,format:'auto',eq:EXP_EQ.filter(([k])=>expHas(k,equipSet(p))).map(x=>x[0])});x.items.forEach(i=>see(i.ex))})}for(const fmt of ['classique','amrap'])Object.keys(MUSCLES).forEach(m=>{for(let seed=0;seed<6;seed++)mgBuild({...mgInit(),sel:[m],fmt,seed,dur:fmt==='amrap'?20:45}).items.forEach(i=>see(i.ex))})}p.equip=EQUIP.map(e=>e[0]);p.program=k;return [n,[...h]]})()"""); print(r); ck('jamais proposées d’office', r[0]>2000 and not r[1])
    # remplacer pike par sa variante : proposée, puis gardée dans le programme et en séance
    await J("(()=>{const s=P().program.templates[0].slots;s.length=Math.min(4,s.length);s[1]={...s[1],ex:'pike',role:'acc'};delete s[1].slot;save();render()})()")
    await J("openModal('<div id=zz>'+replHTML({k:0,i:1,back:''})+'</div>')"); t=await c.inner_text('#modal'); print(t[:260].replace('\n',' | ')); ck('proposée dans les plus proches', await c.locator('#zz>.list [data-v=pike_box]').count()==1); await c.wait_for_timeout(350); await c.screenshot(path='shots/v327a.png'); await c.locator('#zz>.list [data-v=pike_box]').click(); await c.wait_for_timeout(150); ck('remplacée', await J("P().program.templates[0].slots[1].ex==='pike_box'&&weekSlots(P().program,P().program.plan[0],0,P())[1].ex==='pike_box'")); await J("closeModal()")
    await J("A.startSession({dataset:{v:0}})"); ck('en séance', await J("DB.draft.exercises[1].ex==='pike_box'&&DB.draft.exercises[1].sets.length>0")); await J("(()=>{DB.draft.exercises.forEach(e=>e.sets.forEach(x=>{x.reps=8;x.rpe=8;x.done=true}));finishSession();UI.fin.srpe=6;finSave()})()"); await c.wait_for_timeout(100); ck('dans l’historique', await J("(e=>e.ex==='pike_box'&&e.sets.filter(x=>x.done&&x.reps===8).length>0)(P().sessions.slice(-1)[0].exercises[1])")); await J("closeModal();stopTimer()")
    # toutes les variantes passent en séance libre, avec une charge ou une durée cohérente
    r=await J("""(()=>{const pr=P().program,bad=[];Object.values(EX).filter(e=>e.man).forEach(e=>{const role=e.t==='cond'?'cond':e.t==='core'?'core':e.t==='plyo'?'plyo':e.t==='iso'?'acc':'sec';try{const x=makeSessionEx(pr,pr.plan[0],-1,{ex:e.id,role},P(),false);DB.draft={id:'t',d:todayISO(),start:Date.now(),name:'T',week:1,ti:0,notes:'',exercises:[x]};UI.sessionOpen=true;renderSession();const h=document.querySelector('#session').innerText;if(/undefined|NaN/.test(h)||!x.sets.length||x.sets.some(s=>!(s.reps>0)))bad.push(e.id+' '+JSON.stringify(x.sets[0]));if(/undefined|NaN/.test(exInfoHTML(e.id)))bad.push('fiche '+e.id)}catch(z){bad.push(e.id+' '+z.message)}});DB.draft=null;UI.sessionOpen=false;save();render();return bad})()"""); print(r); ck('toutes utilisables en séance', not r)
    # tractions paumes vers soi : lesté et aide, comme les tractions
    ck('tractions : lest et aide', await J("['tractions_sup','tractions_neutre'].every(i=>bwCoef(EX[i])===1&&canAssist(EX[i]))"))
    # niveaux : pompes à genoux remplacent aussi les pompes serrées ; rien ne bouge sans réglage
    ck('niveaux', await J("(()=>{const p=P();const a=vSub(p,'pompes_serrees');setLv(p,'pompes','pompes_genoux');const b=vSub(p,'pompes_serrees');setLv(p,'pompes',null);return a==='pompes_serrees'&&b==='pompes_genoux'&&vSub(p,'pompes_serrees')==='pompes_serrees'})()"))
    # bibliothèque et fiche, sombre et clair, 390 et 320 px
    for w,th in ((390,'dark'),(320,'light')):
      d=await phone(w,780,th); await d.evaluate("UI.tab='tools';UI.tool='lib';UI.libQ='pompes';render()"); await d.wait_for_timeout(250); ck(f'bibliothèque {w}', await fits(d)); await d.screenshot(path=f'shots/v327b{w}.png'); await d.evaluate("A.exInfo({dataset:{v:'pike_box'}})"); await d.wait_for_timeout(450); ck(f'fiche {w}', await fits(d) and 'hanches au-dessus des épaules' in await d.inner_text('#modal')); await d.screenshot(path=f'shots/v327c{w}.png')
      await d.evaluate("closeModal();A.tool({dataset:{v:'niveaux'}})"); await d.wait_for_timeout(150); ck(f'niveaux {w}', await fits(d) and 'Pompes piquées' in await d.inner_text('#view'))
    await b.close(); print('ERR' if errs else 'TOUT OK',errs)
    if errs: raise SystemExit(1)
asyncio.run(main())
