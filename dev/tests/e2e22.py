import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page(); J=pg.evaluate
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000)
    async def W(): await pg.wait_for_timeout(150)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    print('échelles', await J("LADDERS.map(f=>f.k+' '+f.top.length+'/'+f.l.length).join(', ')"), await J("LADDERS.flatMap(f=>[f.deb,f.fac].filter(x=>!f.l.includes(x)))"))
    await J("(()=>{const p=P();p.info.bw=60;p.equip=['halteres','banc','box','traction','elastiques'];p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2});save();render()})()")
    prog="P().program.templates.map((t,i)=>weekSlots(P().program,P().program.plan[0],i,P()).map(s=>s.ex+(s.vs?'<'+s.vs:'')).join(', '))"
    print('avant', await J(prog)); await J("UI.tab='tools';A.tool({dataset:{v:'niveaux'}})"); await W(); await pg.screenshot(path='shots/v29a.png',full_page=True)
    await pg.select_option('[data-lv=pompes]','pompes_genoux'); print('réglé', await J("[vSub(P(),'pompes'),vSub(P(),'pompes_declinees'),vSub(P(),'pompes_mur'),vSub(P(),'dc_halteres')]"))
    await pg.click('[data-a=lvAll][data-v=deb]'); await W(); print('débutant', await J(prog)); print('sans matériel', await J("(()=>{const p=P(),e=p.equip;p.equip=[];const r=['tractions','nordic','t2b','box_jump'].map(i=>vSub(p,i));p.equip=e;return r})()"))
    await pg.click('[data-a=lvAll][data-v=fac]'); await W(); print('douceur', await J("LADDERS.map(f=>(f.top[0]||f.l[0])+'→'+vSub(P(),f.top[0]||f.l[0])).join(', ')")); 
    print('hyrox', await J("hyxSteps({cat:'fo',st:ALL8,run:400,pct:50},P()).filter(s=>s.lvl||s.k==='run').slice(0,3).map(s=>s.n+' '+hyxQ(s))")); await J("UI.tool='hyrox';render()"); await W(); await J("UI.tool='duo';render()"); await W(); await pg.screenshot(path='shots/v29d.png',full_page=True)
    print('duo', await J("duoExercises(duoGet('sapin'),duoRounds(duoGet('sapin')),false,P()).map(e=>e.ex).join(', ')")); await pg.click('[data-a=duoGo]'); await W(); await pg.click('[data-a=duoQuit]'); await W()
    await J("(()=>{const p=P();LADDERS.forEach(f=>setLv(p,f.k,null));p.equip=EQUIP.map(e=>e[0]);DB.customSessions=[{id:'c',name:'T',notes:'',items:[{ex:'pompes',role:'sec',sets:3,rMin:8,rMax:10,rpe:8,rest:60},{ex:'planche',role:'core',sets:2,rMin:20,rMax:30,rpe:null,rest:60}]}];save();A.csStart({dataset:{v:'c'}})})()"); await W(); await pg.screenshot(path='shots/v29b.png')
    await pg.fill('#session [data-set="0.0"][data-k=reps]','4'); await pg.click('#session [data-a=setDone][data-v="0.0"]'); await pg.click('#session [data-a=lvPick] >> nth=0'); await W(); await pg.screenshot(path='shots/v29c.png'); await pg.click('#modal [data-v=pompes_genoux]'); await W(); await pg.click('[data-a=lvKeep]'); await W()
    print('en séance', await J("DB.draft.exercises.map(e=>[e.ex,e.sets.length,e.sets.filter(x=>x.done).length])"), await J("P().vlv.pompes")); await pg.click('#session [data-a=setDone][data-v="1.0"]'); await pg.click('[data-a=finishSession]'); await pg.click('[data-a=finSave]'); await W(); await J("closeModal()"); print('1RM', await J("Object.keys(P().e1rm).map(k=>k+' '+Math.round(P().e1rm[k].slice(-1)[0].v))"))
    await J("A.csStart({dataset:{v:'c'}})"); print('séance suivante', await J("DB.draft.exercises.map(e=>e.ex)")); await J("(()=>{DB.draft=null;UI.sessionOpen=false;const p=P();for(let i=0;i<2;i++)p.sessions.push({id:uid(),d:todayISO(),end:Date.now(),name:'x',min:30,srpe:6,exercises:[{ex:'pompes_genoux',role:'sec',presc:{rMax:12},sets:[1,2,3].map(()=>({type:'work',done:true,reps:12,rpe:7}))}]});UI.tab='home';UI.tool=null;render()})()"); await W(); await pg.screenshot(path='shots/v29e.png'); print('conseil', (await pg.locator('.alert.info').last.inner_text()).replace('\n',' ')); await pg.click('[data-a=lvUp]'); print(await J("P().vlv.pompes"))
    await J("A.exInfo({dataset:{v:'squat_barre'}})"); await pg.click('[data-a=swFrom]'); await W(); await pg.fill('[data-q=pick]','presse'); await W(); await pg.locator('#pkList [data-a]').first.click(); await W(); print('permanent', await J("[P().swap,vSub(P(),'squat_barre')]"))
    print('partage', await J("(()=>{const p=P();setLv(p,'pompes','pompes_mur');const q=programFromPayload(JSON.parse(JSON.stringify(programPayload(p))),p);const c={equip:[],program:q};return [vSub(c,'pompes'),vSub(c,'squat_barre')]})()"))
    await J("UI.tab='prof';render()"); await W(); await J("UI.tab='tools';A.tool({dataset:{v:'niveaux'}})"); await W(); await pg.click('[data-a=swDel]'); print('retiré', await J("P().swap"))
    print('auto', await J("(()=>{const p=P();LADDERS.forEach(f=>setLv(p,f.k,null));p.swap={};const r=[];for(let s=1;s<25;s++){UI.mg=Object.assign(mgInit(),{pid:p.id,sel:['pec','dos','quad','tronc'],fmt:s%2?'circuit':'classique',dur:30,seed:s});mgPlan();UI.mg.items.forEach(i=>{if(EASY.has(i.ex))r.push(i.ex)})}UI.mg=null;return r})()"))
    print('ERRORS',errs); await b.close()
asyncio.run(main())
