import asyncio
from playwright.async_api import async_playwright
# v3.6 : la charge de la dernière séance revient en séries longues ; consignes ; zones tactiles
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page(); J=pg.evaluate
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    # 12 semaines : un exercice déjà fait avec un poids n’est jamais proposé sans poids
    await J("""()=>{window.prog=(goal,lvl,pub)=>{const p=P();p.sessions=[];p.e1rm={};p.program=generateProgram(p,{...defaultWiz(),goal,days:3,level:lvl,public:pub||'standard',weekdays:[0,2,4]});return p};
      window.vides=(goal,lvl,pub)=>{const p=prog(goal,lvl,pub),seen=new Set();let vide=0,tot=0;for(let k=0;k<36;k++){const s=buildSession(p.program.progress.idx,false);s.d=addDaysISO(todayISO(),-90+k*2);
        s.exercises.forEach(e=>{const ex=EX[e.ex];if(!isLoadable(ex,p)||e.presc.unit||e.presc.plyo||ex.load==='medball')return;if(seen.has(e.ex)){tot++;if(!e.presc.kg)vide++}seen.add(e.ex);e.sets.forEach(x=>{x.kg=x.kg||40;x.done=true})});
        updateE1FromSession(p,s);p.sessions.push(s);if(p.program.progress.week>=12&&p.program.progress.idx===2)break;advanceProg(p.program)}return [vide,tot]}}""")
    for g,l,u in (('sante',1,'sante'),('endurance',2,''),('hypertrophie',1,''),('force',1,''),('recompo',2,''),('sante',1,'senior')):
      v,t=await J(f"vides('{g}',{l},'{u}')"); ck(f'{g} {l} {u} : {v} sans charge sur {t}', v==0 and t>50)
    # règles de reprise
    await J("""()=>{const p=prog('hypertrophie',1);window.sq=p.program.templates[0].slots.findIndex(s=>s.ex==='squat_barre');window.pr=(rpe,reps,kg,o)=>{p.sessions=[{id:'a',d:addDaysISO(todayISO(),-2),exercises:[{ex:'squat_barre',role:'main',presc:{rpe:6,...(o&&o.pr)},sets:[1,2].map(()=>({type:'work',done:true,kg,reps,rpe}))}],...(o&&o.s)}];return prescribe(p.program,p.program.plan[0],0,p.program.templates[0].slots[sq],p)}}""")
    q=await J("pr(6,14,40)"); ck('même effort, même charge', q['kg']==40 and q['last'] and not q['note'])
    ck('charge non ronde gardée', (await J("pr(6,14,41)"))['kg']==41)
    ck('trop dur : baisse', (await J("pr(10,14,40)"))['kg']<40)
    k=(await J("pr(5,30,40)"))['kg']; ck(f'hausse limitée à 10 % ({k})', 40<k<=44)
    k=(await J("pr(5,30,10)"))['kg']; ck(f'barre légère : pas de saut à 20 kg ({k})', k<=11)
    ck('version express ignorée', (await J("pr(6,14,40,{s:{express:true}})"))['kg'] is None)
    ck('anciennes séances sans consigne', await J("(()=>{const p=P();pr(6,14,40);delete p.sessions[0].exercises[0].presc;return prescribe(p.program,p.program.plan[0],0,p.program.templates[0].slots[sq],p).kg>0})()"))
    ck('1RM et records intacts', await J("Object.keys(P().e1rm).length===0"))
    ck('1RM plus récent prioritaire', await J("(()=>{const p=P();pr(6,14,40);pushE1(p,'squat_barre',200,'test');const k=prescribe(p.program,p.program.plan[0],0,p.program.templates[0].slots[sq],p).kg;p.e1rm={};return k>100})()"))
    ck('reps basses : 1RM gardé', await J("(()=>{const p=P();pr(6,14,40);pushE1(p,'squat_barre',200,'test','2020-01-01');const sl={ex:'squat_barre',role:'main',fixed:{sets:3,rMin:5,rMax:5,rpe:8}},k=prescribe(p.program,p.program.plan[0],0,sl,p);p.e1rm={};return !k.last&&k.kg>150})()"))
    u=await J("(()=>{const p=P();const go=(rpe)=>{p.sessions=[{id:'a',d:addDaysISO(todayISO(),-2),exercises:[{ex:'presse',role:'main',presc:{rpe:6},sets:[1,2].map(()=>({type:'work',done:true,kg:20,reps:14,rpe}))}]}];return prescribe(p.program,p.program.plan[0],0,{ex:'presse',role:'main'},p)};return [go(5),go(6)].map(x=>[x.kg,x.up||0])})()"); print(u)
    ck('cran suivant proposé, pas imposé', u==[[20,25],[20,0]])
    # vraie séance : consigne la première fois, rappel si le poids manque, puis charge reprise
    await J("prog('hypertrophie',1);save();UI.tab='home';render();A.startSession({dataset:{v:'0'}})"); await pg.wait_for_timeout(300)
    if await J("document.querySelector('#modal').classList.contains('open')"): await J("closeModal()")
    t=await pg.inner_text('#session'); ck('consigne claire', 'Première fois : prends un poids qui te laisse 4 reps en réserve' in t); await pg.screenshot(path='shots/v36a.png')
    await pg.click('#session .srow.cur [data-a=setDone]'); await pg.wait_for_timeout(100); ck('rappel du poids', 'Note aussi le poids' in await pg.inner_text('#toast')); await pg.screenshot(path='shots/v36b.png')
    ck('le message ne bloque pas les boutons', await J("getComputedStyle(document.querySelector('#toast')).pointerEvents==='none'"))
    tb=await J("(()=>{const a=document.querySelector('#toast').getBoundingClientRect(),b=document.querySelector('#timerbar').getBoundingClientRect();return [a.bottom,b.top]})()"); ck(f'message au-dessus du chrono {tb}', tb[0]<=tb[1])
    await J("A.toast;document.querySelector('#toast').textContent=''"); await pg.click('#session .srow.cur [data-a=setDone]'); await pg.wait_for_timeout(100); ck('rappel une seule fois', 'Note aussi' not in await pg.inner_text('#toast'))
    await J("DB.draft.exercises.forEach(e=>{if(isLoadable(EX[e.ex],P()))e.sets.forEach(x=>{x.kg=30;x.done=true;x.rpe=e.presc.rpe})});save();finishSession();finSave();closeModal()")
    await J("P().sessions[0].d=addDaysISO(todayISO(),-2);P().program.progress={week:1,idx:0};save();UI.tab='home';render();A.startSession({dataset:{v:'0'}})"); await pg.wait_for_timeout(300); await J("closeModal()")
    await pg.click('#session .lastl >> nth=0') # le détail est replié depuis la v3.26
    ck('charge reprise', 'Charge calée sur ta dernière séance' in await pg.inner_text('#session') and await J("DB.draft.exercises[0].sets.filter(x=>x.type==='work').every(x=>x.kg===30)")); await pg.screenshot(path='shots/v36c.png')
    ck('RPE 5 et 5,5 proposés', await J("[...document.querySelector('#session select[data-k=rpe]').options].map(o=>o.value).slice(1,3).join()")=='5,5.5')
    await J("DB.draft=null;UI.sessionOpen=false;save();renderSession()")
    # 320 px : aucun débordement, boutons d’au moins 38 px
    await pg.set_viewport_size({'width':320,'height':640}); r={}
    for t in ('home','prog','suivi','tools','prof'): await J(f"UI.tab='{t}';UI.tool=null;render()"); r[t]=await J("document.documentElement.scrollWidth-innerWidth")
    await J("P().program=null;UI.wiz=null;UI.tab='prog';render()"); r['wiz']=await J("document.documentElement.scrollWidth-innerWidth")
    await J("A.tool({dataset:{v:'hyrox'}})"); r['hyrox']=await J("document.documentElement.scrollWidth-innerWidth"); ck(f'débordement {r}', max(r.values())<=0); await pg.screenshot(path='shots/v36d.png',full_page=True)
    await J("UI.tool=null;UI.tab='suivi';UI.suivi='cal';render()"); m=await J("[...document.querySelectorAll('.seg button,[data-a=calNav]')].map(x=>{const r=x.getBoundingClientRect();return Math.min(r.width,r.height)})"); ck(f'zones tactiles {min(m)}', min(m)>=37.5)
    print('ERRORS',errs); await b.close()
asyncio.run(main())
