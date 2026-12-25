import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page()
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); J=pg.evaluate
    async def W(): await pg.wait_for_timeout(120)
    async def shot(n,f=False): await pg.screenshot(path=f'shots/v22_{n}.png',full_page=f)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    # balayage
    print(await J("""()=>{const p=P(),K=Object.keys(MUSCLES),R={n:0};const bad=(k,x)=>{(R[k]=R[k]||[]).length<6&&R[k].push(x);R['#'+k]=(R['#'+k]||0)+1};const eq0=p.equip;
     const sels=[...K.map(k=>[k]),...K.flatMap((a,i)=>K.slice(i+1).map(b=>[a,b])),GRP.haut,GRP.bas,['pec','dos','quad','isch'],K];
     for(const pre of Object.keys(EQUIP_PRESETS)){p.equip=EQUIP_PRESETS[pre].items.slice();for(const pub of ['standard','senior']){p.info.public=pub;for(const f of Object.keys(MG_FMT))for(const d of f==='classique'?[20,30,45,60,75]:[10,15,20,30])for(const goal of f==='classique'?Object.keys(MG_GOAL):['hypertrophie'])for(const sel of sels){
      UI.mg=Object.assign(mgInit(),{pid:p.id,sel:sel.slice(),dur:d,fmt:f,goal});R.n++;const tag=[pre,pub,f,d,goal,sel.join('+')].join(' ');let h;try{h=toolMuscles()}catch(e){bad('crash',tag+e.message);continue}
      const o=UI.mg;if(!o.items.length){bad('vide',tag);continue}if(/undefined|NaN/.test(h))bad('undef',tag);if(new Set(o.items.map(x=>x.ex)).size!==o.items.length)bad('double',tag);if(f==='classique'&&mgMinutes(o.items)>d+4&&o.items.length>1)bad('long',tag+' '+mgMinutes(o.items));if(o.items.some(x=>![...EX[x.ex].m,...EX[x.ex].s].some(m=>sel.includes(m))))bad('horsCible',tag);if(o.items[o.items.length-1].ss)bad('ss',tag);if((o.info.miss||[]).length&&sel.length<=2)bad('manque',tag)}}}
     p.equip=eq0;p.info.public='standard';UI.mg=null;return R}"""))
    await J("P().cardio=[{id:'a',type:'course',d:todayISO(),min:110,rpe:7,end:Date.now()-4*36e5}];pushE1(P(),'dc_barre',80,'test');save();render()")
    await pg.click('nav [data-tab=suivi]'); await pg.click('[data-a=suivi][data-v=muscles]'); await pg.click('[data-a=mgOpen]'); await W()
    await pg.click('#mgMap [data-v=pec] ellipse >> nth=0'); await pg.click('#mgMap [data-v=dos] path'); await W(); await shot('a',True)
    T=lambda: J("UI.mg.items.map(i=>EX[i.ex].n+' '+(i.sets||'')+(i.ss?'+':''))"); print(await T()); await pg.click('[data-a=mgNew]'); await W(); print('autre',await T()); await J("document.querySelector('[data-mgss]').click()"); await W(); print('ss',await T())
    await pg.click('[data-a=mgRep] >> nth=0'); await W(); await pg.click('#pkList [data-a=pkGo] >> nth=1'); await W(); print('remplacé',await T()); await pg.click('[data-a=mgKeep]')
    await pg.click('[data-a=mgQuick][data-v=frais]'); await W(); print('frais',await J("UI.mg.sel"),await T()); await pg.click('[data-a=mgTog][data-v=quad] >> nth=-1'); await W(); print(await pg.locator('#view .alert').all_inner_texts())
    await pg.click('[data-a=mgQuick][data-v=haut]'); await pg.click('[data-a=mgGo]'); await W(); await shot('b'); print('draft',await J("DB.draft.exercises.map(e=>[e.ex,e.presc.sets,e.presc.rMin,e.sets.filter(s=>s.type=='work').map(s=>s.kg)])"))
    await pg.click('#session [data-a=setDone] >> nth=-1'); await pg.click('[data-a=finishSession]'); await pg.click('[data-a=finSave]'); await W(); await pg.click('#modal [data-a=closeModal]')
    # tabata
    await pg.click('nav [data-tab=tools]'); await W()
    if not await pg.locator('#mgMap').count(): await pg.click('[data-a=tool][data-v=muscles]')
    await pg.click('[data-a=mgQuick][data-v=haut]'); await pg.click('[data-a=mgSet][data-v=tabata]'); await pg.click('[data-a=mgSet][data-v="15"]'); await W(); await shot('c',True); await pg.click('[data-a=mgGo]'); await W()
    P_=lambda: J("$('#wod .wphase').innerText+' | '+$('#wod .wbig').innerText+' | '+($('#wod .excur')||{innerText:''}).innerText.replace(/\\n/g,' / ')")
    for t in (5,25,232,250,305,835): await J(f"WOD.t0=Date.now()-{t}*1000;wodTick()"); print(t, await P_())
    await J("WOD.t0=Date.now()-250*1000;wodTick()"); await shot('d')
    await J("WOD.t0=Date.now()-845*1000;wodTick()"); await pg.click('[data-a=wodSave]'); await W(); await shot('e'); await pg.click('[data-a=expRPE][data-v="8"]'); await pg.click('[data-a=expSave]'); await W(); print(await J("(s=>[s.name,s.min,s.exercises.map(e=>e.ex+e.sets.length)])(P().sessions.find(s=>s.express))"))
    for f in ('emom','amrap','circuit','fortime'):
      if not await pg.locator('#mgMap').count(): await J("A.mgOpen()"); await W()
      await pg.click(f'[data-a=mgSet][data-v={f}]'); await W(); await pg.click('[data-a=mgGo]'); await W(); await J("WOD.t0=Date.now()-65*1000;wodTick()"); print(f, (await P_())[:90]); await J("clearInterval(WOD.iv);WOD=null;$('#wod').classList.remove('open')")
    print('ERRORS',errs); await b.close()
asyncio.run(main())
