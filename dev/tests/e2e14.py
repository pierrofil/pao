import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page()
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); J=pg.evaluate
    async def W(): await pg.wait_for_timeout(120)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    print(await J("""()=>{const p=P(),H=(t,min,rpe,h)=>{p.cardio=[{id:'a',type:t,d:todayISO(),min,rpe,end:Date.now()-h*36e5}];const f=recoveryState(p);return t+min+'@'+rpe+' +'+h+'h: '+Object.entries(f).filter(x=>x[1]>0).map(x=>x[0]+' '+lvlOf(REC_L,x[1])[1]).join(', ')};
      return [H('course',45,3,0),H('course',45,3,24),H('course',60,5,0),H('course',60,5,24),H('course',120,6,24),H('velo',180,5,24),H('velo',180,5,48),H('natation',60,5,2),H('mobilite',30,2,0)]}"""))
    await J("""()=>{const p=P();p.program=generateProgram(p,{goal:'hypertrophie',periodization:'blocs',days:4,public:'standard',level:2,duration:60,weeks:12,deloadEvery:4,weekdays:[0,1,3,4]});p.program.progress={week:1,idx:1};p.cardio=[{id:'a',type:'course',d:todayISO(),min:110,rpe:7,end:Date.now()-5*36e5}];save();UI.tab='home';render()}"""); await W()
    print('noms',await J("P().program.templates.map(t=>t.name)")); print((await pg.inner_text('.card.hl .alert')).replace('\n',' | ')); await pg.screenshot(path='shots/v21_a.png')
    await pg.click('.card.hl [data-a=startSession]'); await W(); await pg.screenshot(path='shots/v21_b.png'); await pg.click('#modal [data-a=startAhead]'); await W()
    s=lambda: J("JSON.stringify([DB.draft&&[DB.draft.name,DB.draft.fromNext,DB.draft.ahead],P().program.progress])")
    async def fin():
      await pg.click('#session [data-a=setDone] >> nth=-1'); await pg.click('[data-a=finishSession]'); await pg.click('[data-a=finSave]'); await W(); await pg.click('#modal [data-a=closeModal]'); await J("P().cardio=[];P().sessions=[];save();render()")
    print(await s()); await fin(); print('après haut 2', await s())
    for _ in range(2):
      await pg.click('.card.hl [data-a=startSession]'); await W(); print(await s()); await fin(); print(await s())
    await J("P().cardio=[{id:'a',type:'course',d:todayISO(),min:110,rpe:7,end:Date.now()}];P().program.progress={week:2,idx:3};save();render()"); await pg.click('.card.hl [data-a=startSession]'); await W(); print((await pg.inner_text('#modal')).replace('\n',' | ')); await pg.click('[data-a=startLight]'); await W(); print('light', await J("DB.draft.light")); await J("DB.draft=null;UI.sessionOpen=false;save();render();renderSession();UI.tab='suivi';UI.suivi='muscles';render()"); await pg.click('[data-a=mpt][data-v=mol] ellipse >> nth=0'); await pg.screenshot(path='shots/v21_c.png'); print(await pg.inner_text('#cap-map'))
    print('ERRORS',errs); await b.close()
asyncio.run(main())
