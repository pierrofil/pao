import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page()
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000)
    J=pg.evaluate
    async def W(): await pg.wait_for_timeout(120)
    async def shot(n,f=False): await pg.screenshot(path=f'shots/v18_{n}.png',full_page=f)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    print('facteurs', await J("['','1010','2010','3010','4010','5010','8010','9010','5030','6040','40X0'].map(t=>t+':'+tempoFactor(t))"))
    await J("""()=>{const p=P();['squat_barre','dc_barre','bulgare'].forEach((x,i)=>pushE1(p,x,[100,80,30][i],'test'));p.program=generateProgram(p,{goal:'hypertrophie',periodization:'blocs',days:3,public:'standard',level:2,duration:60,weeks:12,deloadEvery:4,weekdays:[0,2,4]});p.program.weekdays=[0,2,4];save();render()}""")
    await pg.click('nav [data-tab=prog]'); await pg.click('[data-a=rtOpen]'); await W(); await shot('rt')
    await pg.select_option('[data-rr=sec]','105'); await pg.click('[data-a=tpHyp][data-v="prog"]'); await W()
    print('progressif', await J("P().program.plan.map(w=>prescribe(P().program,w,0,P().program.templates[0].slots[0],P()).tempo+(w.deload?'d':''))"))
    await pg.click('[data-a=tpHyp][data-v="4010"]'); await W(); await pg.click('#modal [data-a=closeModal]'); await shot('prog',True)
    await pg.click('nav [data-tab=home]'); await pg.click('[data-a=startSession]'); await W(); await shot('sess')
    st=lambda: J("DB.draft.exercises.map(e=>[e.ex,e.role,e.presc.rest,e.tempo,e.sets.filter(x=>x.type=='work').map(x=>x.kg)])")
    print(await st())
    await pg.click('[data-a=tempoEdit] >> nth=0'); await W(); await shot('tempo'); await pg.click('[data-a=tpSet][data-v=""]'); await pg.click('[data-a=tpSave]'); await W(); print('libre', (await st())[0])
    await pg.click('[data-a=tempoEdit] >> nth=0'); await pg.select_option('[data-tp="0"]','5'); await W(); await pg.click('[data-a=tpSave]'); await W(); print('5010', (await st())[0])
    await pg.click('[data-a=restEdit] >> nth=1'); await pg.click('[data-a=rtStep][data-v="15"]'); await W(); await shot('rest'); await pg.click('[data-a=rtSave]'); await W()
    n=await J("DB.draft.exercises[0].sets.findIndex(x=>x.type=='work')")
    await pg.click(f'[data-a=setDone][data-v="0.{n}"]'); await W(); await pg.click('[data-a=timerAdd][data-v="15"]'); await pg.click('[data-a=timerAdd][data-v="15"]'); await W()
    print('apres timer', await st(), await J("[P().restEx,P().restRole,P().tempoEx]"))
    for i in range(1,4):
      k=await J(f"DB.draft.exercises[{i}]?DB.draft.exercises[{i}].sets.findIndex(x=>x.type=='work'):-1")
      if k>=0: await pg.click(f'[data-a=setDone][data-v="{i}.{k}"]')
    await pg.click('[data-a=timerStop]'); await pg.click('[data-a=finishSession]'); await pg.click('[data-a=finSave]'); await W()
    await J("document.querySelector('#modal .sheet').scrollTop=0"); await shot('fin1'); await J("document.querySelector('#modal .sheet').scrollTop=900"); await shot('fin2')
    print('e1', await J("P().e1rm.squat_barre"), 'tut', await J("sessTUT(P().sessions[0])")); await pg.click('#modal [data-a=closeModal]')
    await J("A.pickSession()"); await pg.click('#modal [data-a=startSession][data-v="0"]'); await W(); print('seance suivante', await st()); await J("DB.draft=null;UI.sessionOpen=false;save();render();renderSession()")
    print('partage', await J("(()=>{const d=programPayload(P());const q=newProfile('x');rtApply(d.rt,q);return [q.tempoHyp,q.restRole,q.restEx,q.tempoEx]})()"))
    await J("printProgram=printProgram;A.viewSession({dataset:{v:P().sessions[0].id}})"); await pg.click('[data-a=seOpen]'); await W(); await pg.select_option('[data-set2="0"]','2010'); await pg.click('[data-a=seSave]'); await W(); print('corrige', await J("P().e1rm.squat_barre"))
    print('ERRORS',errs); await b.close()
asyncio.run(main())
