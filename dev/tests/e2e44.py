import asyncio
from playwright.async_api import async_playwright
# v3.22 : trophées intermédiaires
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def phone(w=390,h=844,th='dark'):
      cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris'); pg=await cx.new_page(); pg.set_default_timeout(9000); pg.on('pageerror',lambda e:errs.append('JS '+str(e))); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
      await pg.evaluate("""th=>{window.cum=(t,w,km,o)=>{const p=P();p.cardio=Array.from({length:w},(_,i)=>({id:t+i,type:t,d:addDaysISO(todayISO(),-7*(w-i)),min:30,dist:km,rpe:4,...o}));TOT_C={rev:(TOT_C.rev||0)+1}};window.fam=k=>trophyList(P()).find(f=>f.k===k);DB.settings.theme=th;applyLook();DB.lastBackup=Date.now();save()}""",th); return pg
    fits=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet')].map(x=>x.scrollWidth))<=innerWidth")
    c=await phone(); J=c.evaluate
    r=await J("""(()=>{const L=trophyList(P()),all=L.flatMap(f=>f.l),bad=[];L.forEach(f=>{if(f.sup)return;f.l.forEach((x,i)=>{if(i&&!(x.g>f.l[i-1].g))bad.push('ordre '+f.k+' '+x.g);if(!x.e||!x.t)bad.push('vide '+x.k)});const t=f.l.map(x=>x.t);if(new Set(t).size!==t.length)bad.push('doublon '+f.k)});if(new Set(all.map(x=>x.k)).size!==all.length)bad.push('clés');return [all.length,bad,L.map(f=>f.k+' '+f.l.length).join(', ')]})()"""); print(r); ck('liste saine', not r[1] and r[0]>220)
    old={'sess':[1,10,25,50,100,200,365],'week':[2,4,8,12,26,52],'rec':[1,5,10,25,50,100,250,500],'gain':[5,10,20,35,50],'reps':[500,1000,5000,10000,25000],'h':[5,24,50,100,168],'ex':[10,25,50,100],'bal':[1,5],'mix':[1,4],'care':[1,10,30],'chk':[7,30,100],'light':[1,5],'prog':[1,3],'run':[10,42.195,100,500,1000],'bike':[50,250,1000,3333],'swim':[1,5,10,33],'up':[330,4807,8849],'tri':[1,5,12],'endu':[1,4,12]}
    ck('aucun ancien trophée retiré', await J("o=>Object.entries(o).every(([k,l])=>l.every(g=>fam(k).l.some(x=>x.g===g&&x.k===k+g)))",old))
    # attente la plus longue entre deux trophées, à rythme constant
    w=await J("""(()=>{const o={};[['run',5],['run',30],['bike',30],['bike',70],['swim',2],['up',150]].forEach(([k,v])=>{let m=0,a=0;fam(k).l.filter(x=>x.g<=v*52*2).forEach(x=>{m=Math.max(m,Math.ceil(x.g/v)-Math.ceil(a/v));a=x.g});o[k+' '+v+'/sem']=m});return o})()"""); print('attente max en semaines sur 2 ans',w); ck('jamais plus de 20 semaines d’attente', all(v<=20 for v in w.values()))
    # course : 200 km cumulés
    await J("cum('course',40,5)"); t=await J("fam('run').l.filter(x=>x.on).map(x=>x.t)"); print(t); ck('200 km', t[-1]=='La longueur du GR20' and 'Un semi-marathon' in t and 'Un marathon' in t and len(t)==11); ck('le prochain', await J("fam('run').l.find(x=>!x.on).g")==210)
    await J("trophiesModal()"); await c.wait_for_timeout(350); S=c.locator('.trosec',has=c.locator('h3',has_text='Course à pied')); ck('replié : 5 gagnés et le prochain', await S.locator('.tro.on').count()==5 and await S.locator('.tro').count()==6); await S.scroll_into_view_if_needed(); await c.screenshot(path='shots/v322a.png'); await S.locator('[data-a=troAll]').click(); ck('déplié : tout', await S.locator('.tro').count()==await J("fam('run').l.length")); await S.scroll_into_view_if_needed(); await S.evaluate("n=>n.scrollIntoView()"); await c.screenshot(path='shots/v322b.png'); ck('largeur', await fits(c)); await J("closeModal();UI.troAll={}")
    # annonce à l’enregistrement d’une sortie
    await J("cum('course',20,10);UI.tab='home';render();A.logCardio({dataset:{v:'course'}});Object.assign(UI.cardio,{min:'60',dist:'10',rpe:4});A.saveCardio()"); await c.wait_for_timeout(1900); t=await J("document.querySelector('#toast,.toast').textContent"); print(t); ck('annonce', '210 km' in t)
    # autres familles
    await J("cum('velo',26,50,{dplus:500})"); ck('vélo et D+', await J("fam('bike').l.filter(x=>x.on).pop().t==='Paris – Brest – Paris'&&fam('up').l.filter(x=>x.on).pop().t==='Les montées du GR20'")); await J("cum('natation',2,2)"); ck('natation', await J("fam('swim').l.filter(x=>x.on).pop().t==='Nage d’un Ironman'"))
    # profil vide : toujours lisible ; petits écrans, clair
    for w,th in ((320,'dark'),(390,'light')):
      d=await phone(w,700,th); ck(f'vide {w}', await d.evaluate("trophyOn(P()).length===0")); await d.evaluate("cum('course',30,30,{dplus:300});trophiesModal();document.querySelectorAll('.sheet details').forEach(x=>x.open=true)"); await d.wait_for_timeout(350); ck(f'largeur {w}', await fits(d)); ck(f'mots coupés {w}', await d.evaluate("[...document.querySelectorAll('.tro b')].every(x=>x.scrollWidth<=x.parentElement.clientWidth)"))
      await d.evaluate("UI.troAll={run:1,bike:1,swim:1,up:1};UI.troOff=1;trophiesModal()"); ck(f'tout déplié {w}', await fits(d) and await d.evaluate("[...document.querySelectorAll('.tro b')].every(x=>x.scrollWidth<=x.parentElement.clientWidth)")); await d.evaluate("[...document.querySelectorAll('.trosec')].find(x=>/Course à pied/.test(x.textContent)).scrollIntoView()"); await d.screenshot(path=f'shots/v322c{w}.png')
    await b.close(); print('ERR' if errs else 'TOUT OK',errs)
    if errs: raise SystemExit(1)
asyncio.run(main())
