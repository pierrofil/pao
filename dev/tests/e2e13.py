import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page()
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); J=pg.evaluate
    async def W(): await pg.wait_for_timeout(120)
    async def shot(n,f=False): await pg.screenshot(path=f'shots/v20_{n}.png',full_page=f)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    print('blocs', await J("""()=>{const f=l=>l.map(x=>x.n+(x.ss?'+':'')).join(' '),mk=s=>s.split(' ').map(x=>({n:x[0],ss:x.endsWith('+')}));const r=[];
      for(const [s,i,d] of [['a b+ c d',0,1],['a b+ c d',3,-1],['a b+ c d',1,1],['a b+ c d',1,-1],['a b+ c d',2,1],['a+ b+ c d',1,1],['a+ b',0,-1],['a+ b',1,1]]){const l=mk(s);moveEx(l,i,d);r.push(s+' ['+i+','+d+'] => '+f(l))}
      const l=mk('a b+ c d');removeAt(l,2);r.push('retire c => '+f(l));const m=mk('a b+ c d');moveBlock(m,1,-1);r.push('bloc haut => '+f(m));
      // invariant : 5000 coups au hasard, jamais de perte, et bouger ne casse que le bloc de l’exercice déplacé
      let bad=0;for(let n=0;n<5000;n++){const l=['a','b','c','d','e','f'].map((n,i)=>({n,ss:i<5&&Math.random()<.4}));const i=Math.floor(Math.random()*6),x=l[i],B0=toBlocks(l).filter(b=>!b.includes(x)).map(b=>b.map(y=>y.n).join('')).sort().join();moveEx(l,i,Math.random()<.5?-1:1);const B1=toBlocks(l).filter(b=>!b.includes(x)).map(b=>b.map(y=>y.n).join('')).filter(Boolean);const all=B0.split(',').filter(Boolean);if(l.length!==6||l[5].ss||!all.every(k=>B1.includes(k)))bad++}r.push('invariant cassé: '+bad);return r}"""))
    # vieux programme façon utilisateur : sport 3 séances, tractions en C
    await J("""()=>{const p=P();p.program=generateProgram(p,{goal:'sport',periodization:'blocs',days:3,public:'standard',level:2,duration:60,weeks:12,deloadEvery:4,weekdays:[0,2,4],sports:['course','velo','natation']});window.NEWC=p.program.templates[2].slots.map(s=>EX[s.ex].n+(s.ss?'+':''));
      const s=p.program.templates[2].slots.find(x=>x.ex==='dc_barre');s.ex='tractions';s.slot='pullVA';save();render()}""")
    print('nouvelle seance 3', await J("NEWC")); await pg.click('nav [data-tab=prog]'); await W(); print('manque', await J("missingMuscles(P().program)")); await shot('prog',True)
    await pg.click('[data-a=org] >> nth=2'); await W(); await shot('org')
    i=await J("P().program.templates[2].slots.findIndex(x=>x.ex==='tractions')"); await pg.click(f'[data-a=orgRep][data-v="{i}"]'); await W(); await shot('rep')
    print((await pg.inner_text('#modal')).replace('\n',' | ')[:700])
    f=lambda: J("P().program.templates[2].slots.map(s=>s.ex+':'+s.role+(s.ss?'+':''))")
    await pg.click('[data-a=repGo][data-v=dc_barre]'); await W(); print(await f(), 'manque', await J("missingMuscles(P().program)"))
    await pg.click('[data-a=orgMv][data-v="0"][data-d="1"]'); await W(); print('mv', await f()); await pg.click('[data-a=orgLink] >> nth=0'); await W(); print('lien', await f()); await shot('org2')
    await pg.click('[data-a=orgUndo]'); await W(); print('undo', await f()); await pg.click('[data-a=orgAuto][data-v="0"]'); await pg.click('[data-a=orgAuto][data-v="1"]'); await W(); print('auto', await f())
    await pg.click('[data-a=orgAdd]'); await pg.click('[data-a=pkMus][data-v=tri]'); await W(); await shot('pick'); await pg.click('#pkList [data-a=pkGo] >> nth=0'); await W(); print('ajout', await f()); await pg.click('#modal [data-a=closeModal]')
    await pg.click('[data-a=addQuick] >> nth=0'); await pg.fill('[data-q=pick]','pompes'); await pg.click('#pkList [data-a=pkGo] >> nth=0'); await W(); await pg.click('#modal [data-a=closeModal]')
    await pg.click('[data-a=slotMenu] >> nth=0'); await W(); await pg.click('[data-a=slotRole][data-v=acc]'); await W()
    # séance
    await pg.click('nav [data-tab=home]'); await pg.click('[data-a=startSession] >> nth=0'); await W(); await pg.click('[data-a=sessionMenu]'); await pg.click('[data-a=org][data-v=draft]'); await W()
    g=lambda: J("DB.draft.exercises.map(s=>s.ex+(s.ss?'+':''))"); print('draft',await g()); await pg.click('[data-a=orgMv][data-v="1"][data-d="1"]'); await pg.click('[data-a=orgRep][data-v="0"]'); await W(); await pg.click('[data-a=repGo] >> nth=0'); await W(); print('draft',await g()); await pg.click('[data-a=orgUndo]'); await W(); print('undo',await g())
    await pg.click('#modal [data-a=closeModal]'); await pg.click('[data-a=exMenu] >> nth=0'); await W(); await pg.click('[data-a=repAll]'); await pg.click('[data-a=pkCancel]'); await J("DB.draft=null;UI.sessionOpen=false;save();render();renderSession()")
    # carte
    await J("""()=>{const p=P(),mk=(h,l)=>({id:uid(),d:todayISO(),end:Date.now()-h*36e5,start:Date.now()-h*36e5,min:50,name:'x',exercises:l.map(([ex,n])=>({ex,role:'main',presc:{},sets:Array.from({length:n},()=>({type:'work',done:true,kg:50,reps:8,rpe:8}))}))});p.sessions=[mk(2,[['squat_barre',5],['leg_curl',3]]),mk(26,[['dc_barre',4]]),mk(40,[['rowing_barre',4]])];save();UI.tab='suivi';UI.suivi='muscles';render()}"""); await W(); await pg.click('[data-a=mpt][data-v=quad] >> nth=0',force=True); await shot('rec'); await pg.click('[data-a=mapMode][data-v=vol]'); await W(); await shot('vol')
    print('ERRORS',errs); await b.close()
asyncio.run(main())
