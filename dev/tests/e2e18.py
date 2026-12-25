import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,timezone_id='Europe/Paris'); pg=await ctx.new_page()
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); J=pg.evaluate
    async def W(): await pg.wait_for_timeout(120)
    async def shot(n,f=False): await pg.screenshot(path=f'shots/v24_{n}.png',full_page=f)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    await J("""()=>{const p=P();p.info.bw=75;pushE1(p,'squat_barre',100,'test');pushE1(p,'dc_barre',80,'test');p.program=generateProgram(p,{goal:'hypertrophie',periodization:'blocs',days:3,public:'standard',level:2,duration:60,weeks:12,deloadEvery:4,weekdays:[0,2,4]});p.program.weekdays=[0,2,4];p.program.cardio={course:[1],natation:[],velo:[5]};p.program.mobility=[];p.program.progress={week:3,idx:1};
      const ws=weekStartISO(todayISO());for(let w=1;w<=4;w++)for(const i of [0,2,4])if(w!==2)p.sessions.push({id:uid(),d:addDaysISO(ws,-7*w+i),name:'S',min:50,srpe:7,exercises:[{ex:'dc_barre',role:'main',presc:{},sets:[{type:'work',done:true,kg:60,reps:8,rpe:8}]}]});sortSessions(p);save();render()}""")
    print('série avant', await J("streakInfo(P())")); await J("(()=>{const p=P(),ws=weekStartISO(todayISO());p.vacs=[{id:'z',from:addDaysISO(ws,-14),to:addDaysISO(ws,-8),eq:[],weekdays:[],cardio:{},mobility:[],dur:20,mode:'pause'}];save()})()"); print('avec vacances passées', await J("streakInfo(P())"))
    await pg.click('[data-a=vacNew]'); await W(); await shot('form'); await pg.click('[data-a=vacEqSet][data-v=elastiques]'); await pg.click('[data-a=vacDay][data-k=natation][data-v="3"]'); await J("UI.vac.from=weekStartISO(todayISO());UI.vac.to=addDaysISO(UI.vac.from,9)"); await pg.click('[data-a=vacSave]'); await W(); await shot('home',True)
    print('semaine', await J("[weekPeek(P()),streakInfo(P()).goal,regPlan(P()).weekdays,[...equipSet(P())]]"))
    await pg.click('[data-a=vacGo]'); await W(); print('séance', await J("[UI.mg.fmt,UI.mg.dur,UI.mg.items.map(i=>EX[i.ex].n),mgMinutes(UI.mg.items),(UI.mg.info.miss||[])]")); await shot('mg',True); print('tout possible', await J("UI.mg.items.every(i=>eqOK(EX[i.ex],new Set(['elastiques'])))"))
    await pg.click('[data-a=mgGo]'); await W(); await J("WOD.t0=Date.now()-3600*1000;wodTick()"); await pg.click('[data-a=wodSave]'); await W(); await pg.click('[data-a=expRPE][data-v="8"]'); await pg.click('[data-a=expSave]'); await W(); await J("closeModal()"); print('enregistrée', await J("(s=>[s.d,s.name,s.min,s.exercises.length])(P().sessions[P().sessions.length-1])")); print('programme inchangé', await J("P().program.progress"))
    await pg.click('nav [data-tab=prog]'); await W(); print('programme affiché sans remplacement', await J("!/remplace [A-ZÉ]/.test($('#view').innerText)"), 'squat visible', await J("/Squat arrière|Presse|Hack/.test($('#view').innerText)")); 
    print('générer en vacances', await J("generateProgram(P(),{goal:'hypertrophie',periodization:'blocs',days:3,public:'standard',level:2,duration:60,weeks:12,deloadEvery:4,weekdays:[0,2,4]}).templates[0].slots.slice(0,3).map(s=>s.ex)"))
    await pg.click('nav [data-tab=home]'); await pg.click('[data-a=vacEdit]'); await pg.click('[data-a=vacSet][data-v=cont]'); await pg.click('[data-a=vacSave]'); await W(); await shot('cont',True); print('continue', (await pg.inner_text('.card.hl >> nth=1')).replace('\n',' | ')[:330])
    await pg.click('[data-a=weekGoals] >> nth=0'); await W(); print('objectifs habituels', await J("UI.wk.weekdays")); await J("closeModal()")
    await pg.click('[data-a=vacStop]'); await W(); print('arrêt', await J("[!!vacNow(P()),[...equipSet(P())].length,P().vacs.length]"))
    await J("(()=>{const p=P(),t=todayISO();p.sessions=[];p.vacs=[{id:'q',from:addDaysISO(t,-9),to:addDaysISO(t,-1),eq:[],weekdays:[1],cardio:{},mobility:[],dur:20,mode:'pause'},{id:'r',from:addDaysISO(t,5),to:addDaysISO(t,12),eq:null,weekdays:[],cardio:{},mobility:[],dur:20,mode:'pause'}];save();render()})()"); print(await pg.locator('#view .alert.info').all_inner_texts()); print('coach', await J("coachDash().match(/assiduité \\d+ %/)[0]"))
    for d in (10,15,20,30,45):
      for eq in ('[]',"['halteres']","['traction','banc']"): 
        r=await J(f"(()=>{{const t=todayISO();P().vacs=[{{id:'s',from:t,to:t,eq:{eq},weekdays:[1],cardio:{{}},mobility:[],dur:{d},mode:'pause'}}];A.vacGo();const o=UI.mg;return o.fmt+' '+o.items.length+' ex, '+(o.fmt==='classique'?mgMinutes(o.items):{d})+' min, manque '+(o.info.miss||[]).join('/')}})()"); print(d,eq,r)
    print('ERRORS',errs); await b.close()
asyncio.run(main())
