import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page()
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); J=pg.evaluate
    async def W(): await pg.wait_for_timeout(120)
    async def shot(n,f=False): await pg.screenshot(path=f'shots/v23_{n}.png',full_page=f)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    # ancien historique sans poids, puis poids saisi : rattrapage
    await J("""()=>{P().sessions.push({id:'old',d:addDaysISO(todayISO(),-5),start:Date.now()-5*864e5,name:'x',min:40,srpe:7,exercises:[{ex:'tractions',role:'sec',presc:{},sets:[{type:'work',done:true,kg:null,reps:8,rpe:9},{type:'work',done:true,kg:null,reps:7,rpe:10}]},{ex:'pompes',role:'sec',presc:{},sets:[{type:'work',done:true,kg:null,reps:10,rpe:9}]}]});save()}""")
    print('tonnage sans poids', await J("sessStats(P().sessions[0],P()).ton")); await J("setBW(75)"); print('rattrapage', await J("[P().e1rm,sessStats(P().sessions[0],P()).ton]"), 'attendu tonnage', 75*15+48*10)
    # tests
    await J("A.tool({dataset:{v:'tests'}})"); await pg.fill('[data-q=test]','traction'); await W(); await pg.click('[data-a=bwTMode][data-v=tractions][data-k=lest]'); await pg.fill('[data-test=tractions][data-k=kg]','20'); await pg.fill('[data-test=tractions][data-k=reps]','3'); await shot('tests'); await pg.click('[data-a=saveBwTest][data-v=tractions]'); await W(); print('test lesté 20x3', await J("[currentE1(P(),'tractions'),e1rm(95,3,10),e1Sub(EX.tractions,currentE1(P(),'tractions'),P())]"))
    await J("UI.tool='rm';UI.rm={kg:'',reps:'6',rpe:'',bw:'pompes'};render()"); await W(); await shot('rm',True); await pg.select_option('[data-rmbw]','tractions'); await W(); print((await pg.inner_text('#view')).split('compris')[1][:40].replace('\n',' '))
    # séance
    await J("""()=>{pushE1(P(),'dc_barre',80,'test');pushE1(P(),'rowing_barre',80,'test');UI.testQ='';const mk=(ex,r,extra)=>Object.assign({ex,role:'sec',sets:4,rMin:r[0],rMax:r[1],rpe:8,rest:60,ss:false},extra||{});DB.customSessions=[{id:'c',name:'T',items:[mk('tractions',[6,10]),mk('dc_barre',[8,12]),mk('pompes',[8,12]),mk('planche',[30,40],{rpe:null,role:'core'}),mk('rowing_table',[8,12])]}];save();A.csStart({dataset:{v:'c'}})}"""); await W()
    S=lambda i: J(f"DB.draft.exercises[{i}].sets.map(x=>[x.kg,x.reps,x.rpe,x.done?'ok':'',x.adj||'',x.adjR||''])")
    async def do(i,k,reps=None):
      if reps is not None: await pg.fill(f'[data-set="{i}.{k}"][data-k=reps]',str(reps))
      await pg.click(f'[data-a=setDone][data-v="{i}.{k}"]'); await W()
    print('tractions départ', await S(0)); await do(0,0,4); print(' 4 reps', await S(0)); await shot('sess')
    print(' toast', await pg.inner_text('#toast'))
    # correction après validation, puis touche directe sur le bouton suivant
    await pg.fill('[data-set="0.0"][data-k=reps]','7'); await pg.click('[data-a=setDone][data-v="0.1"]'); await W(); print(' corrigé 7 puis série 2 validée', await S(0))
    await pg.click('[data-a=bwMode][data-v="0"][data-k=lest]'); await W(); print(' lesté', await S(0)); await pg.fill('[data-bw="0.2"]','10'); await pg.fill('[data-set="0.2"][data-k=reps]','5'); await pg.click('[data-a=setDone][data-v="0.2"]'); await W(); print(' +10x5', await S(0)); await shot('lest')
    n=await J("DB.draft.exercises[1].sets.findIndex(x=>x.type=='work')"); print('dc départ', await S(1)); await do(1,n,6); print(' 6/10', await S(1)); await pg.select_option(f'[data-set="1.{n}"][data-k=rpe]','8'); await W(); print(' RPE remis à 8', await S(1))
    print('pompes', await S(2)); await do(2,0,6); print(' 6', await S(2)); await do(2,1,6); print(' 6 encore', await S(2))
    await do(3,0,25); print('planche', await S(3)); await do(4,0,6); print('rowing table', await S(4))
    await pg.click('[data-a=finishSession]'); await pg.click('[data-a=finSave]'); await W(); print((await pg.inner_text('#modal')).replace('\n',' | ')[:900]); await shot('fin'); await pg.click('#modal [data-a=closeModal]')
    e0=await J("JSON.stringify(P().e1rm)"); await J("replayE1(P(),['tractions','dc_barre','pompes'])"); print('replay stable', e0==await J("JSON.stringify(P().e1rm)"))
    await pg.click('nav [data-tab=suivi]'); await pg.click('[data-a=suivi][data-v=prog]'); await J("UI.suiviEx='tractions';render()"); await W(); await shot('prog',True)
    await J("A.csStart({dataset:{v:'c'}})"); await W(); print('séance suivante', await S(0), await S(2)); await J("DB.draft=null;UI.sessionOpen=false;save();render();renderSession()")
    await J("A.seOpen({dataset:{v:P().sessions.slice(-1)[0].id}})"); await W(); await shot('edit'); await pg.click('[data-a=seSave]'); await W()
    print('ERRORS',errs); await b.close()
asyncio.run(main())
