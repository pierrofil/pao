import asyncio
from playwright.async_api import async_playwright
# v3.23 : trophées « plus longue sortie »
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def phone(w=390,h=844,th='dark'):
      cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris'); pg=await cx.new_page(); pg.set_default_timeout(9000); pg.on('pageerror',lambda e:errs.append('JS '+str(e))); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
      await pg.evaluate("""th=>{window.put=l=>{P().cardio=l.map(([type,ago,dist],i)=>({id:'c'+i,type,d:addDaysISO(todayISO(),-ago),min:30,dist,rpe:4}));TOT_C={rev:(TOT_C.rev||0)+1}};window.fam=k=>trophyList(P()).find(f=>f.k===k);window.won=k=>fam(k).l.filter(x=>x.on).map(x=>x.t);DB.settings.theme=th;applyLook();DB.lastBackup=Date.now();save()}""",th); return pg
    fits=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet')].map(x=>x.scrollWidth))<=innerWidth")
    c=await phone(); J=c.evaluate
    r=await J("(()=>{const L=trophyList(P()),all=L.flatMap(f=>f.l);return [all.length,new Set(all.map(x=>x.k)).size,L.filter(f=>!f.sup).every(f=>f.l.every((x,i)=>!i||x.g>f.l[i-1].g)),L.map(f=>f.k).join()]})()"); print(r); ck('liste saine', r[0]==r[1]==296 and r[2] and 'run,runL,bike,bikeL,swim,swimL' in r[3])
    ck('rien au départ', await J("trophyOn(P()).length===0") and 'reprends court' in await J("fam('runL').note"))
    await J("put([['course',40,16],['course',10,8],['course',3,6],['velo',5,92],['natation',4,1.5],['hyrox',2,30],['course',1,null]])")
    ck('la plus longue, pas le total', await J("fam('runL').v")==16 and (await J("won('runL')"))[-1]=='15 km d’un coup' and len(await J("won('runL')"))==6); ck('HYROX exclu', await J("fam('runL').v<30")); ck('vélo et nage', (await J("won('bikeL')"))[-1]=='90 km d’un coup' and (await J("won('swimL')"))[-1]=='1,5 km en une séance')
    t=(await J("fam('runL').note")).replace('\xa0',' '); print(t); ck('nombres jamais coupés', await J("trophyList(P()).every(f=>!/\\d (km|m|%|\\d{3})(?![a-zà-ÿ])/.test(f.note))")); ck('limite à +10 %', '8 km. ' in t and 'sous 8,8 km' in t); ck('pas dans « Presque ! »', await J("trophyNear(P()).every(x=>!LONGS[x.f.k])&&trophyNear(P()).length===3"))
    ck('GPS un peu court', await J("(put([['course',1,21.05]]),won('runL').includes('Un semi d’un coup'))") and await J("(put([['course',1,42.1]]),won('runL').pop()==='Un marathon d’un coup')") and not await J("(put([['course',1,20.9]]),won('runL').includes('Un semi d’un coup'))"))
    # enregistrer, corriger, effacer
    await J("put([['course',5,9]]);save();UI.tab='home';render();A.logCardio({dataset:{v:'course'}});Object.assign(UI.cardio,{min:'60',dist:'10',rpe:4});A.saveCardio()"); await c.wait_for_timeout(1900); t=await J("document.querySelector('#toast,.toast').textContent"); print(t); ck('annonce', 'Plus longue course' in t or 'autre' in t); ck('gagné', (await J("won('runL')"))[-1]=='10 km d’un coup')
    ck('sortie effacée : trophée retiré', await J("(P().cardio.pop(),save(),won('runL').pop()==='8 km d’un coup')"))
    for w,th in ((390,'dark'),(320,'light')):
      d=await phone(w,780,th); await d.evaluate("put([['course',12,12.4],['course',3,9],['velo',5,127],['natation',4,3.9]]);trophiesModal()"); await d.wait_for_timeout(350); ck(f'largeur {w}', await fits(d)); await d.evaluate("[...document.querySelectorAll('.trosec')].find(x=>/Plus longue course/.test(x.textContent)).scrollIntoView()"); await d.screenshot(path=f'shots/v323a{w}.png')
      await d.evaluate("UI.troAll={runL:1,bikeL:1,swimL:1};trophiesModal()"); ck(f'tout déplié {w}', await fits(d) and await d.evaluate("[...document.querySelectorAll('.tro b')].every(x=>x.scrollWidth<=x.parentElement.clientWidth)")); await d.evaluate("[...document.querySelectorAll('.trosec')].find(x=>/Plus longue nage/.test(x.textContent)).scrollIntoView()"); await d.screenshot(path=f'shots/v323b{w}.png')
    await b.close(); print('ERR' if errs else 'TOUT OK',errs)
    if errs: raise SystemExit(1)
asyncio.run(main())
