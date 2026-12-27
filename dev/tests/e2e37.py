import asyncio
from playwright.async_api import async_playwright
# v3.15 : grand format en séance (optionnel) : mêmes données que la liste, tous les types de séries, repos, correction, retour à la liste
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def new(w=390,h=844,flat=False,big=None):
      pg=await (await b.new_context(viewport={'width':w,'height':h},timezone_id='Europe/Paris',has_touch=True,is_mobile=True)).new_page(); await pg.clock.install(time='2026-12-26T18:00:00+01:00')
      if flat: await pg.add_init_script('window.PAO_FLAT=1')
      pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(150)
      await pg.evaluate("""big=>{const p=P();p.info.bw=75;pushE1(p,'squat_barre',100,'test');p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2});p.sessions=[{id:'old',d:addDaysISO(todayISO(),-3),end:Date.now()-3*864e5,name:'O',min:40,srpe:6,exercises:[{ex:'dc_barre',role:'main',presc:{},sets:[{type:'work',done:true,kg:60,reps:8,rpe:8}]}]}];DB.lastBackup=Date.now();if(big!=null)DB.settings.big=big;
        window.go=l=>{closeModal();stopTimer();UI.bigEx=UI.bigLast=UI.bigMore=null;const {pr,wk}=sessCtx();DB.draft={id:uid(),d:todayISO(),start:Date.now(),pausedTotal:0,pausedAt:null,week:'—',ti:-1,name:'T',custom:true,notes:'',exercises:l.map(o=>makeSessionEx(pr,wk,-1,{role:'sec',...o},P(),false))};UI.sessionOpen=true;save();renderSession()};
        window.data=()=>JSON.stringify(DB.draft.exercises.map(e=>[e.ex,e.bwMode,e.sets.map(x=>[x.type,x.kg,x.reps,x.rpe,!!x.done])]));save();render()}""",big); return pg
    fits=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet,#session')].map(x=>x.scrollWidth))<=innerWidth")
    seen=lambda pg: pg.evaluate("(()=>{const b=document.querySelector('#bigv .bgo').getBoundingClientRect(),f=document.querySelector('.sfoot').getBoundingClientRect();return b.bottom<=f.top&&b.top>100})()")
    FX="{sets:3,rMin:8,rMax:10,rpe:7.5,rest:60}"
    # --- proposé une fois, jamais imposé
    pg=await new(); J=pg.evaluate; await pg.click('text=Démarrer la séance'); ck('proposé, liste par défaut', await pg.locator('.bgask').count()==1 and await pg.locator('#bigv').count()==0); await pg.click('.bgask >> text=Non merci'); ck('« Non merci » : plus proposé', await pg.locator('.bgask,#bigv').count()==0 and await J("DB.settings.big")==False)
    await pg.click('[data-a=sessionMenu]'); await pg.click('#modal [data-a=bigSet]'); ck('activé par le menu', await pg.locator('#bigv').count()==1 and await pg.locator('#session .exc:visible').count()==0)
    ck('réglage gardé', await J("JSON.parse(localStorage.getItem(STORE_KEY)).settings.big")==True); await pg.click('[data-a=bigList]'); ck('voir la liste', await pg.locator('#bigv').count()==0 and await pg.locator('#session .exc:visible').count()>2); await pg.click('[data-a=bigBackTo]'); ck('revenir', await pg.locator('#bigv').count()==1)
    await J("(()=>{DB.draft=null;UI.sessionOpen=false;save();UI.tab='prof';UI.open['prof-look']=true;render()})()"); ck('dans Apparence', await pg.is_checked('[data-big]')); await pg.uncheck('[data-big]'); ck('coupé', await J("DB.settings.big")==False)
    pg=await new(); await pg.evaluate("P().sessions=[]"); await pg.click('text=Démarrer la séance'); ck('première séance : pas de question en plus', await pg.locator('.bgask').count()==0)
    # --- mêmes données que la liste
    l="[{ex:'squat_barre',role:'main',fixed:%s},{ex:'dc_barre',fixed:%s}]"%(FX,FX); out=[]
    for big in (False,True):
      pg=await new(big=big); J=pg.evaluate; await J(f"go({l})")
      while await J("DB.draft.exercises.some(e=>e.sets.some(x=>!x.done))"):
        if big and await pg.locator('.bgrest').count(): await pg.click('.bgrest .bgo')
        n=await J("DB.draft.exercises.reduce((a,e)=>a+e.sets.filter(x=>x.done).length,0)"); c=await J("(c=>[c.ei,c.si,DB.draft.exercises[c.ei].sets[c.si].type])(curSet(DB.draft))"); k=f'{c[0]}.{c[1]}'
        if c[2]=='work' and n%2:
          r=str(7+n%3)
          if big: await pg.click(f'.bgr [data-r="{r}"]'); await pg.click('.bgn [data-k=reps][data-d="-1"]'); await pg.click('.bgn [data-k=kg][data-d="2.5"]')
          else: await pg.select_option(f'select[data-set="{k}"]',r); await pg.click('.steps [data-k=reps][data-d="-1"]'); await pg.click('.steps [data-k=kg][data-d="2.5"]')
        await pg.click('#bigv .bgo' if big else f'#session [data-a=setDone][data-v="{k}"]')
      out.append(await J("data()"))
    print(out[1][:160]); ck('liste = grand format', out[0]==out[1])
    ck('fin : note et bouton', 'Toutes les séries sont faites' in await pg.inner_text('#bigv') and await pg.is_visible('[data-f=sNotes]') and not await J("document.querySelector('#timerbar').classList.contains('on')")); await pg.click('#bigv .bgo'); await pg.click('#modal [data-a=finSave]'); ck('enregistrée', await J("P().sessions.length")==2)
    # --- petit écran, repos, correction
    pg=await new(320,568,big=True); J=pg.evaluate; await J(f"go([{{ex:'dc_barre',role:'main',fixed:{FX}}},{{ex:'rowing_barre',fixed:{FX}}}])"); ck('320 px', await fits(pg))
    if await pg.locator('[data-a=bigSkip]').count(): await pg.click('[data-a=bigSkip]')
    ck('échauffement passé', 'Série 1 sur 3' in await pg.inner_text('.bgc h3') and await seen(pg)); ck('RPE visé entre deux : deux cases', await pg.locator('.bgr .half').count()==2); await pg.screenshot(path='shots/v315a.png')
    await pg.fill('.bgn input[data-k=kg]','62,5'); ck('virgule acceptée', await J("DB.draft.exercises[0].sets.find(x=>x.type==='work').kg")==62.5); await pg.click('.bgr [data-r="9"]'); ck('case choisie, valeurs gardées', await pg.locator('.bgr .on').count()==1 and await pg.input_value('.bgn input[data-k=kg]')=='62,5'); ck('zones tactiles', await J("[...document.querySelectorAll('#bigv button')].every(b=>{const r=b.getBoundingClientRect();return r.height>=38&&r.width>=38})")); ck('bouton visible après validation', await seen(pg)); await pg.click('#bigv .bgo')
    t=await pg.inner_text('#bigv'); ck('repos', '1:00' in t and 'Prochaine série' in t and 'Série 2 sur 3' in t and 'Corriger : 62,5 kg × ' in t and await fits(pg)); ck('barre du bas masquée', not await pg.is_visible('#timerbar')); await pg.screenshot(path='shots/v315b.png')
    await pg.click('.bgrest [data-v="15"]'); ck('+15 s', await pg.inner_text('#bigClk')=='1:15'); await pg.clock.run_for(5000); ck('ça tourne', await pg.inner_text('#bigClk')=='1:10')
    await pg.click('[data-a=bigUndo]'); ck('corriger : la série revient', 'Série 1 sur 3' in await pg.inner_text('.bgc h3') and await pg.input_value('.bgn input[data-k=kg]')=='62,5' and await J("DB.draft.exercises[0].sets.filter(x=>x.type==='work'&&x.done).length")==0); await pg.click('#bigv .bgo')
    await pg.clock.run_for(80000); ck('repos fini : série suivante toute seule', await pg.locator('.bgrest').count()==0 and 'Série 2 sur 3' in await pg.inner_text('.bgc h3'))
    await pg.click('.bgt button >> nth=1'); ck('choisir un exercice', 'Rowing' in await pg.inner_text('.bgh h2')); await pg.click('.bgt button >> nth=0')
    await pg.click('[data-a=bigMore]'); ck('tous les réglages', await pg.locator('#session .exc:visible').count()==1 and await pg.locator('#session .exc:visible [data-a=restEdit]').count()==1); si=await J("bigCur(DB.draft).si"); await pg.fill(f'#session .exc.bigshow input[data-set="0.{si}"][data-k=reps]','6'); ck('les deux affichages d’accord', await pg.input_value('#bigv .bgn input[data-k=reps]')=='6'); await pg.click('[data-a=bigMore]')
    await J("(()=>{const e=DB.draft.exercises[0];e.sets.forEach((x,j)=>{if(!x.done&&x.type==='work')setDone(0,j)});stopTimer()})()"); ck('exercice suivant tout seul', 'Rowing' in await pg.inner_text('.bgh h2')); await pg.click('.bgt button >> nth=0'); ck('exercice fini : résumé', 'Exercice fini' in await pg.inner_text('.bgc')); await pg.click('[data-a=bigFix]'); ck('corriger une série finie', await pg.locator('#session .exc.bigshow [data-a=setDone]').count()>=3); await pg.click('[data-a=bigBack]'); ck('continuer', 'Rowing' in await pg.inner_text('.bgh h2'))
    await pg.reload(); await J("A.resumeSession()"); ck('après fermeture, on reprend au même endroit', 'Rowing' in await pg.inner_text('.bgh h2'))
    # --- types particuliers
    pg=await new(big=True); J=pg.evaluate; await J(f"go([{{ex:'dc_halteres',ss:true,fixed:{FX}}},{{ex:'tirage_vert',fixed:{FX}}}])"); o=[]
    for _ in range(4):
      o.append(await J("bigCur(DB.draft).ei"))
      if await pg.locator('[data-a=bigSkip]').count(): await pg.click('[data-a=bigSkip]')
      await pg.click('#bigv .bgo')
      if await pg.locator('.bgrest').count(): await pg.click('.bgrest .bgo')
    ck('supersérie : on alterne', o==[0,1,0,1]); ck('nommée', 'supersérie 1a' in (await pg.inner_text('.bgh')).lower())
    await J("go([{ex:'planche',role:'core',fixed:{sets:2,rMin:30,rMax:30,rpe:7,rest:45,unit:'s'}}])"); await pg.click('#bigv [data-a=workTimer]'); ck('chrono : prêt', await pg.inner_text('#bigLbl')=='Prêt'); await pg.clock.run_for(4000); ck('chrono : effort', await pg.inner_text('#bigLbl')=='Effort' and await pg.locator('.bgrest [data-a=timerAdd]').count()==0); await pg.clock.run_for(32000); ck('validée à la fin, puis repos', await J("DB.draft.exercises[0].sets[0].done") and await pg.inner_text('#bigLbl')=='Repos')
    await pg.clock.run_for(60000); await pg.click('#bigv [data-a=workTimer]'); await pg.clock.run_for(6000); await pg.click('#bigv [data-a=timerStop]'); ck('chrono arrêté : rien de validé', not await J("DB.draft.exercises[0].sets[1].done") and await pg.locator('#bigv [data-a=workTimer]').count()==1)
    await J(f"(()=>{{P().bwMode={{tractions:'lest'}};go([{{ex:'tractions',fixed:{FX}}}])}})()"); await pg.fill('.bgn input[data-bw]','5'); await pg.click('.bgn [data-k=kg][data-d="1.25"]'); ck('lest', await J("DB.draft.exercises[0].sets[bigCur(DB.draft).si].kg")==6.25 and 'kg de lest' in await pg.inner_text('.bgn >> nth=0'))
    await J(f"(()=>{{P().bwMode={{tractions:'assist'}};go([{{ex:'tractions',fixed:{FX}}}])}})()"); await pg.fill('.bgn input[data-bw]','20'); ck('aide', await J("DB.draft.exercises[0].sets[bigCur(DB.draft).si].kg")==-20); await J(f"(()=>{{P().bwMode={{}};go([{{ex:'tractions',fixed:{FX}}}])}})()"); ck('poids du corps : reps seules', await pg.locator('.bgn').count()==1)
    for ex in await J("(()=>{const s={};Object.values(EX).forEach(e=>{if(!e.hidden)s[[e.t,e.load||'',e.timed?1:0,e.uni?1:0].join()]=e.id});return Object.values(s)})()"):
      await J("id=>{const e=EX[id],t=e.t;go([{ex:id,role:t==='plyo'?'plyo':t==='power'?'power':t==='core'?'core':t==='cond'?'cond':'sec',fixed:{sets:2,rMin:5,rMax:8,rpe:t==='plyo'?null:5.5,rest:45}}])}",ex)
      t=await pg.inner_text('#bigv'); ok=await pg.locator('#bigv .bgo').count()==1 and 'undefined' not in t and 'NaN' not in t and 'null' not in t and await fits(pg); (None if ok else ck('type '+ex,False))
      if await pg.locator('#bigv button.bgo[data-a=setDone]').count(): await pg.click('#bigv .bgo'); t=await pg.inner_text('#bigv'); (None if 'undefined' not in t and 'null' not in t else ck('repos '+ex+t,False))
    ck('tous les types d’exercices', True); ck('RPE bas : 6 cases', await J(f"(go([{{ex:'dc_barre',fixed:{{sets:2,rMin:8,rMax:10,rpe:5.5,rest:45}}}}]),UI.bigNoWarm={{[DB.draft.id+0]:1}},bigDraw(),document.querySelectorAll('.bgr button').length)")==6)
    await J(f"go([{{ex:'dc_barre',role:'main',fixed:{FX}}}])"); await J("(()=>{DB.settings.sessHide=['warm'];save();renderSession()})()"); ck('échauffement masqué dans les réglages', 'Série 1' in await pg.inner_text('.bgc h3')); await pg.fill('.bgn input[data-k=kg]','70'); await pg.click('#bigv .bgo'); ck('record pendant le repos', '🏆 Record' in await pg.inner_text('#bigv'))
    print('ERREURS',errs); await b.close()
    if errs: raise SystemExit(1)
asyncio.run(main())
