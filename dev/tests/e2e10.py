import asyncio
from playwright.async_api import async_playwright
SEED="""()=>{const p=P();
p.e1rm={squat_barre:[{d:addDaysISO(todayISO(),-60),v:100,src:'test'}],dc_barre:[{d:addDaysISO(todayISO(),-60),v:80,src:'test'}]};
p.program=generateProgram(p,{goal:'hypertrophie',periodization:'blocs',days:3,public:'standard',level:2,duration:60,weeks:12,deloadEvery:4,weekdays:[0,2,4]});p.program.weekdays=[0,2,4];p.program.cardio={course:[1],natation:[],velo:[]};p.program.mobility=[];
const mk=(ago,kg,name)=>{const s={id:uid(),d:addDaysISO(todayISO(),-ago),start:Date.now()-ago*864e5,week:1,ti:0,name,min:55,srpe:7,notes:'',exercises:[{ex:'squat_barre',role:'main',presc:{},ss:false,sets:[{type:'warm',kg:40,reps:5,done:true},{type:'work',kg,reps:8,rpe:8,done:true},{type:'work',kg,reps:8,rpe:8,done:true}]},{ex:'fente_bulgare',role:'sec',presc:{},sets:[{type:'work',kg:10,reps:10,rpe:8,done:true}]}]};
s.exercises=s.exercises.filter(e=>EX[e.ex]);p.sessions.push(s);updateE1FromSession(p,s)};
mk(50,70,'Séance A');mk(43,72.5,'Séance A');mk(15,80,'Séance A');mk(8,85,'Séance A');p.program.progress={week:2,idx:1};
p.cardio.push({id:uid(),type:'natation',d:addDaysISO(todayISO(),-10),min:40,dist:2,rpe:5,note:'technique'});save();render();}"""
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,locale='fr-FR')).new_page()
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000)
    J=pg.evaluate; W=lambda:pg.wait_for_timeout(120)
    async def tab(t): await pg.click(f'nav [data-tab="{t}"]'); await W()
    async def shot(n,full=False): await pg.screenshot(path=f'shots/v17_{n}.png',full_page=full)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    print('fente id', await J("!!EX.fente_bulgare"), await J("Object.values(EX).filter(e=>/ulgare/.test(e.n)).map(e=>e.id)"))
    await J(SEED); await W(); await shot('home',True)
    # recherche tests
    await J("A.tool({dataset:{v:'tests'}})"); await pg.fill('[data-q=test]','bulgare'); await W()
    print('tests bulgare:',await pg.locator('#testList .card b').all_inner_texts())
    for q in ['developpe','fessiers','RDL','elevation']:
      await pg.fill('[data-q=test]',q); print(q, (await pg.locator('#testList .card .row b').all_inner_texts())[:5])
    await pg.fill('[data-q=test]','bulgare'); await W(); await shot('tests')
    i=await pg.locator('#testList [data-a=saveTest]').first.get_attribute('data-v')
    await pg.fill(f'[data-test="{i}"][data-k=kg]','20'); await pg.fill(f'[data-test="{i}"][data-k=reps]','8'); await pg.click('#testList [data-a=saveTest] >> nth=0'); print('saved', await J(f"P().e1rm['{i}'].slice(-1)"))
    # historique
    await tab('suivi'); await pg.click('[data-a=suivi][data-v=hist]'); await W(); await shot('hist',True)
    await pg.fill('[data-q=hist]','quadriceps'); print('hist quad', await pg.locator('#histList .it').count()); await pg.fill('[data-q=hist]','natation'); print('hist nat', await pg.locator('#histList .it').count()); await pg.fill('[data-q=hist]','')
    await pg.click('#histList [data-a=viewSession] >> nth=0'); await W(); await shot('recap'); print((await pg.inner_text('#modal'))[:420].replace('\n',' | '))
    e0=await J("JSON.stringify(P().e1rm.squat_barre)")
    await J("replayE1(P(),['squat_barre'])"); print('replay idempotent', e0==await J("JSON.stringify(P().e1rm.squat_barre)"))
    await pg.click('[data-a=seOpen]'); await W(); await shot('edit'); await pg.fill('[data-ses="0.1"][data-k=kg], [data-ses="0.0"][data-k=kg]','100') if False else None
    k=pg.locator('[data-ses][data-k=kg]').first; await k.fill('100'); await pg.click('[data-a=seAddSet] >> nth=0'); await W()
    print('kept', await pg.locator('[data-ses][data-k=kg]').first.input_value()); await pg.click('[data-a=seSave]'); await W()
    print('after', e0, '->', await J("JSON.stringify(P().e1rm.squat_barre)"), await J("sessStats(P().sessions.slice(-1)[0],P())"))
    # oubliee
    await pg.click('[data-a=pastNew]'); await W(); await shot('past'); await pg.click('[data-a=pastGo][data-k=prog] >> nth=1'); await W(); await shot('pastedit')
    await pg.click('[data-a=seAddEx]'); await pg.fill('[data-q=pick]','curl'); await W(); await shot('pick'); await pg.click('#pkList [data-a=pkGo] >> nth=0'); await W()
    await pg.fill('[data-se=d]', await J("addDaysISO(todayISO(),-20)")); await pg.click('[data-a=seSave]'); await W()
    print('past', await J("P().sessions.map(s=>s.d+' '+s.name)"), await J("P().program.progress"))
    await pg.click('[data-a=suivi][data-v=comp]'); await W(); await shot('comp',True)
    # semaine
    await tab('home'); await pg.click('[data-a=weekGoals] >> nth=0'); await pg.click('[data-a=wkDay][data-k=weekdays][data-v="5"]'); await pg.click('[data-a=wkDay][data-k=natation][data-v="1"]'); await W(); await shot('week')
    await pg.click('[data-a=wkSave] >> nth=0'); await W(); print('week', await J("[P().program.weekdays,P().program.cardio,P().goalLog,streakInfo(P())]"))
    # programme
    await tab('prog'); print('titres', await J("P().program.templates[0].slots.map(s=>s.ex+(s.ss?'+':''))")); await pg.click('[data-a=org] >> nth=0'); await W(); await pg.click('[data-a=orgMv][data-d="1"] >> nth=0'); await W(); await shot('org')
    await pg.click('[data-a=orgAdd]'); await pg.fill('[data-q=pick]','mollet'); await pg.click('#pkList [data-a=pkGo] >> nth=0'); await W(); print('org', await J("P().program.templates[0].slots.map(s=>s.ex+(s.ss?'+':''))")); await pg.click('#modal [data-a=closeModal]')
    v0=await J("weeklyVolume(P().program,P(),1)"); await pg.click('[data-a=prio][data-v=bic]'); await pg.click('[data-a=prio][data-v=quad]'); await W(); v1=await J("weeklyVolume(P().program,P(),1)"); print('prio', v0['bic'],v1['bic'],v0['quad'],v1['quad']); await shot('prog',True)
    await pg.click('[data-a=progMenu]'); await pg.click('[data-a=newProgram]'); await pg.click('[data-a=wizGo]'); await pg.click('[data-a=confirmOk]'); await W()
    await pg.click('[data-a=progMenu]'); await pg.click('[data-a=archives]'); await W(); await shot('arch'); await pg.click('[data-a=archGo] >> nth=0'); await pg.click('[data-a=confirmOk]'); await W(); print('arch', await J("[P().program.progress,(P().archives||[]).length]"))
    # apparence
    await tab('prof'); await pg.click('[data-a=look][data-v=light]'); await pg.click('[data-a=look][data-v=bleu]'); await W(); await shot('prof',True)
    await tab('home'); await shot('home_light'); await J("DB.settings.sessHide=['warm','unit','tip','last','gear'];save()"); await pg.click('[data-a=startSession]'); await W(); await pg.wait_for_timeout(2500); await shot('sess_light'); 
    await pg.click('[data-a=exMenu] >> nth=0'); await W(); await pg.click('[data-a=repAll]'); await pg.fill('[data-q=pick]','goblet'); await pg.click('#pkList [data-a=pkGo] >> nth=0'); await W(); print('swap', await J("DB.draft.exercises[0].ex"))
    await pg.click('#session [data-a=setDone] >> nth=-1'); await pg.click('[data-a=finishSession]'); await pg.click('[data-a=finSave]'); await W(); await shot('fin')
    print('ERRORS',errs); await b.close()
asyncio.run(main())
