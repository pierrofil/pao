import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page(); J=pg.evaluate
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000)
    async def W(): await pg.wait_for_timeout(150)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    await J("(()=>{const p=P(),q=JSON.parse(JSON.stringify(p));q.id='lo';q.name='Partenaire';q.info.bw=60;q.sessions=[];DB.profiles.lo=q;pushE1(p,'squat_goblet',50,'test');save()})()")
    await J("UI.tab='outils';A.tool({dataset:{v:'duo'}})"); await W()
    await pg.fill('[data-duo=kg]','20'); await pg.locator('[data-duo=kg]').blur(); await W(); await pg.fill('[data-duo=kg2]','12'); await pg.locator('[data-duo=kg2]').blur(); await W(); await pg.fill('[data-duo=bw]','75'); await pg.locator('[data-duo=bw]').blur(); await W(); await pg.select_option('[data-duo=partner]','lo'); await W()
    await pg.screenshot(path='shots/v28a.png',full_page=True)
    print(await J("(()=>{const w=duoGet('sapin'),R=duoRounds(w),s=duoStats(w,R,false,P()),k=Object.keys(s.load).sort((a,b)=>s.load[b]-s.load[a]);return [R.length,w.items.map((it,i)=>EX[it.ex].n+' '+R.filter(r=>r.includes(i)).length+'x -> '+R.filter(r=>r.includes(i)).length*duoMine(it)),s.reps,s.bar,s.bw,k.map(m=>m+' '+s.load[m].toFixed(1)+' '+Math.round(s.fat[m]*100)+'%')]})()"))
    print('avec tour 4 refait', await J("(()=>{const w=duoGet('sapin');w.redo=[4];const s=duoStats(w,duoRounds(w),false,P());return [duoRounds(w).length,s.reps,s.bar]})()"))
    await pg.click('[data-a=duoGo]'); await W()
    for k in range(12):
      await J("(()=>{const H=DB.duo;H.t0=Date.now()-(H.laps.reduce((a,b)=>a+b,0)+60+H.i*30)*1000-H.paused;H._pre=false;duoDraw()})()")
      if k==7: await pg.click('[data-a=duoTick] >> nth=0'); await pg.screenshot(path='shots/v28b.png'); await pg.reload(); await pg.wait_for_timeout(300); await pg.screenshot(path='shots/v28c.png'); await pg.click('[data-a=duoResume]')
      await pg.click('[data-a=duoNext]')
    await W(); await pg.click('[data-a=duoRPE][data-v="9"]'); await pg.screenshot(path='shots/v28d.png'); await pg.click('[data-a=duoSave]'); await W()
    print('enreg', await J("['lo',DB.active].map(i=>{const p=DB.profiles[i],s=p.sessions[p.sessions.length-1],t=sessStats(s,p);return [p.name,s.min,t.reps,Math.round(t.ton),(p.e1rm.squat_goblet||[]).length]})"))
    await J("A.viewSession({dataset:{v:P().sessions[0].id}})"); await W(); await pg.screenshot(path='shots/v28e.png'); await J("closeModal()")
    # arrêt en cours de tour, retour, création
    await J("A.tool({dataset:{v:'duo'}})"); await J("(()=>{A.duoGo();const H=DB.duo;H.t0=Date.now()-60000;H._pre=false;duoDraw()})()"); await pg.click('[data-a=duoNext]'); await pg.click('[data-a=duoTick] >> nth=1'); print('partiel', await J("duoDone(DB.duo)")); await pg.click('[data-a=duoQuit]'); await pg.click('[data-a=duoBackTo]'); await W(); await pg.click('[data-a=duoQuit]'); await pg.click('[data-a=duoDrop]'); await W()
    await pg.click('[data-a=duoNew]'); await W(); await pg.fill('[data-dued=q]','30'); await pg.click('[data-a=duoAdd]'); await W(); await pg.click('#modal [data-a=pkCancel]'); await J("(()=>{UI.duoEd.items.push({ex:'wall_ball',q:20,u:'reps',sync:true,kg:6});render()})()"); await pg.screenshot(path='shots/v28f.png'); await pg.click('[data-a=duoSaveEd]'); await W(); print('créé', await J("(w=>[w.n,w.items.map(i=>[i.ex,i.q,i.sync]),duoStats(w,duoRounds(w),false,P()).reps])(duoGet(UI.duoId))"))
    for v in ('hist','muscles','cal','load','comp'): await J(f"(()=>{{UI.tab='suivi';UI.suivi='{v}';render()}})()")
    print('ERRORS',errs); await b.close()
asyncio.run(main())
