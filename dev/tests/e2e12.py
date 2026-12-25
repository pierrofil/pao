import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page()
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); J=pg.evaluate
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    await J("""()=>{const p=P();pushE1(p,'squat_barre',100,'test');p.tempoHyp='4010';p.program=generateProgram(p,{goal:'hypertrophie',periodization:'blocs',days:3,public:'standard',level:2,duration:60,weeks:12,deloadEvery:4,weekdays:[0,2,4]});save();render();
     window.LOG=[];const o=metroBeep;metroBeep=(at,f,d,v)=>{LOG.push([Math.round(at-METRO.t0),f]);o(at,f,d,v)}}""")
    print('sens', await J("['squat_barre','dc_barre','tractions','sdt','sdt_roumain','rowing_barre'].map(i=>i+':'+concFirst(EX[i]))"), 'cycle montée', await J("metroCycle('41X0',true).map(p=>p.l+p.sec)"))
    await pg.click('[data-a=startSession]'); await pg.click('[data-a=metro] >> nth=0'); await pg.wait_for_timeout(100); await pg.screenshot(path='shots/v19_a.png')
    for _ in range(12): await pg.click('[data-a=mtTarget][data-v="-1"]')
    await pg.click('[data-a=mtStart]'); await pg.wait_for_timeout(5000); await pg.screenshot(path='shots/v19_b.png'); await pg.wait_for_timeout(9800)
    print(await J("LOG")); await pg.click('[data-a=mtStop]'); await pg.wait_for_timeout(100); await pg.screenshot(path='shots/v19_c.png')
    await pg.click('[data-a=mtRep][data-v="1"]'); print('reps',await J("METRO.reps")); await pg.click('[data-a=mtRPE][data-v="9"]'); await pg.screenshot(path='shots/v19_c.png'); await pg.click('[data-a=mtOK]'); await pg.wait_for_timeout(100)
    print(await J("DB.draft.exercises[0].sets.filter(x=>x.done)"), 'repos', await J("$('#timerbar').classList.contains('on')")); await pg.screenshot(path='shots/v19_d.png')
    await J("DB.draft=null;UI.sessionOpen=false;save();render();renderSession();A.tool({dataset:{v:'timer'}})"); await pg.click('[data-a=metro]'); await pg.click('[data-a=mtTempo][data-v="3110"]'); await pg.click('[data-a=mtStart]'); await pg.wait_for_timeout(400); await pg.click('[data-a=mtClose]')
    print('ERRORS',errs); await b.close()
asyncio.run(main())
