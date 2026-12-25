import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,timezone_id='Europe/Paris'); pg=await ctx.new_page()
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); J=pg.evaluate
    async def W(): await pg.wait_for_timeout(150)
    async def shot(n,f=False): await pg.screenshot(path=f'shots/v25_{n}.png',full_page=f)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    print('données', await J("""(()=>{const e=[];Object.values(EX).forEach(x=>{x.alt.forEach(a=>{if(!EX[a])e.push(x.id+' alt '+a)});x.eq.flat().forEach(k=>{if(!EQUIP.some(q=>q[0]===k)||!GEAR_L[k])e.push(x.id+' eq '+k)});[...x.m,...x.s].forEach(m=>{if(!MUSCLES[m])e.push(x.id+' m '+m)});if(!PATTERN_LABEL[x.p])e.push(x.id+' p')});Object.entries(SLOTS).forEach(([k,l])=>l.forEach(i=>{if(!EX[i])e.push(k+' '+i)}));return [Object.keys(EX).length,e,P().equip.length]})()"""))
    print('migration', await J("""(()=>{const p=P();delete DB.eqV;p.equip=p.equip.slice(0,11);DB.gyms[0].equip=p.equip.slice();DB.gyms[1].equip=['halteres'];eqUpgrade();return [p.equip.slice(11),DB.gyms[0].equip.length,DB.gyms[1].equip]})()"""))
    await J("(()=>{const p=P();p.info.bw=75;pushE1(p,'squat_barre',100,'test');pushE1(p,'sdt',120,'test');save()})()")
    await pg.click('nav [data-tab=prog]'); await W(); await pg.click('[data-a=wiz][data-v=hyrox]'); await W()
    await J("(()=>{const i=document.querySelector('[data-hyxrace]');i.value=addDaysISO(todayISO(),80);i.dispatchEvent(new Event('change',{bubbles:true}))})()"); await W(); print('semaines', await J("UI.wiz.weeks")); await pg.click('[data-a=wizDay][data-k=hyrox][data-v="5"]'); await shot('wiz',True)
    await pg.click('[data-a=wizGo]'); await W(); await shot('prog',True)
    print(await J("P().program.templates.map((t,i)=>t.name+' '+t.estMin+'min : '+t.slots.map(s=>EX[s.ex].n).join(', '))")); print('plan', await J("P().program.plan.map(w=>w.label+(w.deload?'*':''))"))
    print('charges', await J("[1,6,10,11,12].map(w=>{const pr=P().program,wk=pr.plan[w-1];return w+': '+pr.templates.flatMap((t,i)=>weekSlots(pr,wk,i,P()).filter(s=>s.role==='cond').map(s=>s.ex+' '+rxText(prescribe(pr,wk,i,s,P()),s.ex).replace(/<[^>]+>/g,' '))).join(' | ')})"))
    print('semaines hyrox', await J("P().program.plan.map((w,i)=>{const c=hyxWeek(P().program,i+1,P()),l=hyxSteps(c,P());return (i+1)+' '+c.n+' '+c.st.map(x=>x+1).join('')+' '+c.run+'m '+c.pct+'% '+hyxMin(l)+'min'})")); print(await J("hyxRunTip(P().program,1)+' / '+hyxRunTip(P().program,6)"))
    await pg.click('nav [data-tab=home]'); await W(); await shot('home',True)
    # séance avec traîneau
    await J("A.startSession({dataset:{v:'0'}})"); await W(); 
    if await pg.locator('#modal [data-a]').count() and await pg.locator('#modal').is_visible(): print('modal?', (await pg.inner_text('#modal'))[:80])
    ei=await J("DB.draft.exercises.findIndex(e=>e.ex==='sled_push')"); print('sled', await J(f"(e=>[e.role,e.presc.unit,e.presc.kg,e.sets.length,e.sets[0].reps])(DB.draft.exercises[{ei}])"))
    await pg.fill(f'#session [data-set="{ei}.0"][data-k=reps]','15'); await pg.click(f'#session [data-a=setDone][data-v="{ei}.0"]'); await W(); print('adapt', await J(f"DB.draft.exercises[{ei}].sets.map(x=>x.reps)"), await pg.locator('#session .adj').all_inner_texts()); await pg.locator(f'#session [data-a=setDone][data-v="{ei}.0"]').scroll_into_view_if_needed(); await shot('sess')
    await pg.click('[data-a=finishSession]'); await pg.click('[data-a=finSave]'); await W(); await pg.click('#modal [data-a=closeModal]'); print('1RM pas pollué', await J("[P().e1rm.sled_push||null,sessStats(P().sessions[0],P()).ton,sessTUT(P().sessions[0]).tot,loggedVolume(P().sessions,'2000-01-01','2099-01-01').quad]")); await J("A.viewSession({dataset:{v:P().sessions[0].id}})"); print((await pg.inner_text('#modal'))[:260].replace('\n',' ')); await J("closeModal()")
    # simulation
    await J("A.tool({dataset:{v:'hyrox'}})"); await W(); await shot('tool',True); await pg.click('[data-a=hyxSet][data-v=mini]'); await pg.click('[data-a=hyxGo]'); await W(); await shot('pre')
    n=await J("DB.hyx.steps.length")
    for k in range(n):
      await J("(()=>{const H=DB.hyx;H.t0=Date.now()-(H.laps.reduce((a,b)=>a+b,0)+90+H.i*7)*1000-H.paused;H._pre=false})()"); await J("hyxDraw()")
      if k==3: await shot('run'); await pg.click('[data-a=hyxPause]'); await pg.wait_for_timeout(300); await pg.click('[data-a=hyxPause]'); await pg.click('[data-a=hyxMin]'); await pg.reload(); await pg.wait_for_timeout(300); await pg.click('[data-a=hyxResume]')
      await pg.click('[data-a=hyxNext]')
    await W(); await pg.click('[data-a=hyxRPE][data-v="8"]'); await shot('end'); await pg.click('[data-a=hyxSave]'); await W()
    print('enreg', await J("(c=>[c.type,c.min,c.dist,c.rpe,c.hyx.steps.map(s=>s.t)])(P().cardio[0])"), await J("[weeklyLoads(P(),1)[0].wod,recoveryState(P()).quad.toFixed(2),weekProgress(P()).replace(/<[^>]+>/g,' ')]"))
    await J("A.hyxView({dataset:{v:P().cardio[0].id}})"); await W(); await J("closeModal()")
    for v in ('hist','muscles','cal','load','comp'): await J(f"(()=>{{UI.tab='suivi';UI.suivi='{v}';render()}})()")
    # sans matériel
    print('sans matériel', await J("(()=>{const p=P(),e=p.equip;p.equip=['barre','halteres'];const r=hyxSteps({cat:'mo',st:ALL8,run:0,pct:100},p).map(s=>s.n+' '+hyxQ(s));p.equip=[];const q=hyxSteps({cat:'fo',duo:true,st:ALL8,run:0,pct:100},p).map(s=>s.n+' '+hyxQ(s));const pr=generateProgram(p,{...defaultWiz(),goal:'hyrox',days:3}).templates.map(t=>t.slots.map(s=>s.ex).join(','));p.equip=e;return [r,q,pr]})()"))
    print('publics', await J("['standard','sante','senior'].flatMap(pu=>[1,2,3].flatMap(lv=>[1,2,3].map(d=>{const g=generateProgram(P(),{...defaultWiz(),goal:'hyrox',public:pu,level:lv,days:d,duration:45});return pu+lv+d+':'+g.templates.map(t=>t.slots.length+'/'+t.estMin).join(' ')+' '+missingMuscles(g).join('')}))).join(' ; ')"))
    print('partage', await J("(()=>{const q=programFromPayload(JSON.parse(JSON.stringify(programPayload(P()))),P());return [q.hyx,q.plan[q.weeks-1].label]})()"))
    print('circuits', await J("[1,2,3,4,5,6].map(s=>{UI.mg=Object.assign(mgInit(),{pid:P().id,sel:['quad','dos','epa','tronc'],fmt:'circuit',dur:20,seed:s});mgPlan();return UI.mg.items.map(i=>EX[i.ex].n).join(', ')})")); await J("A.tool({dataset:{v:'muscles'}})"); await W(); await J("(()=>{UI.mg.fmt='classique';UI.mg.items=[mgItem('rameur'),mgItem('sled_pull'),mgItem('leg_curl_swiss'),mgItem('fente_disque')];render()})()"); await shot('mg',True); await pg.click('[data-a=mgGo]'); await W(); print('mg', await J("DB.draft.exercises.map(e=>[e.ex,e.presc.unit||'reps',e.sets[0].reps])")); await J("(()=>{DB.draft=null;UI.sessionOpen=false;render()})()")
    await J("A.printProgram&&0"); await J("A.vacNew()"); await W(); await J("closeModal()"); await J("A.weekGoals()"); print('ligne HYROX', 'Séance HYROX' in await pg.inner_text('#modal'))
    print('ERRORS',errs); await b.close()
asyncio.run(main())
