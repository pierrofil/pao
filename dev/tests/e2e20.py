import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page(); J=pg.evaluate
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    print('hyrox', await J("['fo','mo','mp'].map(c=>{const p=P(),g=generateProgram(p,{...defaultWiz(),goal:'hyrox',weeks:12,hyx:{cat:c}});return c+' '+[1,6,10].map(w=>prescribe(g,g.plan[w-1],2,{ex:'wall_ball',role:'cond'},p).kg).join('/')})"))
    await J("(()=>{const p=P();p.program=generateProgram(p,{...defaultWiz(),goal:'puissance',days:3,level:2});DB.customSessions=[{id:'c',name:'Balles',notes:'',items:[{ex:'wall_ball',role:'cond',sets:3,rMin:15,rMax:25,rpe:null,rest:75},{ex:'mb_slam',role:'power',sets:3,rMin:5,rMax:5,rpe:7,rest:90}]}];save();A.csStart({dataset:{v:'c'}})})()"); await pg.wait_for_timeout(200)
    print('départ', await J("DB.draft.exercises.map(e=>[e.ex,e.presc.kg,e.sets[0].kg,e.presc.note])"), (await pg.inner_text('#session .gear')).replace('\n',' '))
    for i,(k,r) in enumerate([('9','18')]):
      await pg.fill('#session [data-set="0.0"][data-k=kg]',k); await pg.fill('#session [data-set="0.0"][data-k=reps]',r); await pg.click('#session [data-a=setDone][data-v="0.0"]')
    print('après', await J("DB.draft.exercises[0].sets.map(s=>[s.kg,s.reps])")); await pg.fill('#session [data-set="1.0"][data-k=kg]','10'); await pg.click('#session [data-a=setDone][data-v="1.0"]'); await pg.wait_for_timeout(150); await pg.screenshot(path='shots/v26.png')
    await pg.click('[data-a=finishSession]'); await pg.click('[data-a=finSave]'); await pg.wait_for_timeout(200); await J("closeModal()")
    print('tonnage', await J("[sessStats(P().sessions[0],P()).ton, P().e1rm.wall_ball||null, P().e1rm.mb_slam||null]")); await J("A.csStart({dataset:{v:'c'}})"); print('fois suivante', await J("DB.draft.exercises.map(e=>e.sets[0].kg)"))
    await J("(()=>{DB.draft=null;UI.sessionOpen=false;UI.tab='prof';render()})()"); await pg.fill('[data-balls=wb]','4,6, 9'); await pg.locator('[data-balls=wb]').blur(); print('listes', await J("[P().plates.wb,ballList(P(),'med'),roundLoad(12,EX.wall_ball,P()),roundLoad(17,EX.mb_slam,P()),ballsFor(EX.mb_rot,P())]")); await pg.locator('[data-balls=wb]').scroll_into_view_if_needed(); await pg.screenshot(path='shots/v27b.png')
    await J("(()=>{DB.customSessions[0].items=['mb_squat','mb_porte','mb_epaule'].map((ex,i)=>({ex,role:['sec','core','power'][i],sets:3,rMin:8,rMax:10,rpe:7,rest:60}));A.csStart({dataset:{v:'c'}})})()"); await pg.click('#session [data-a=ballSet][data-v="0"][data-kg="30"]'); print('nouveaux', await J("DB.draft.exercises.map(e=>[EX[e.ex].n,e.presc.unit||'reps',e.sets.map(x=>x.kg)])")); await pg.screenshot(path='shots/v27.png')
    print('ERRORS',errs); await b.close()
asyncio.run(main())
