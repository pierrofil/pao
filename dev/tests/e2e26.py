import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,timezone_id='Europe/Paris')).new_page(); J=pg.evaluate; W=pg.wait_for_timeout
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await W(400)
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    ck('objets croissants', await J("OBJ.every((o,i)=>!i||o.kg>OBJ[i-1].kg)&&new Set(OBJ.map(o=>o.id)).size===OBJ.length")); print(await J("[OBJ.length,trophyList(P()).flatMap(f=>f.l).length,trophyList(P()).length]"))
    ck('vide', await J("trophyOn(P()).length===0&&trophyNear(P()).length===0")); await J("trophiesModal()"); await pg.screenshot(path='shots/v33a.png')
    # valeurs exactes
    r=await J("""(()=>{closeModal();const p=P();p.info.bw=80;const S=(id,d,h,o)=>({id,d,start:new Date(d+'T'+h).getTime(),end:new Date(d+'T'+h).getTime()+36e5,min:60,srpe:7,name:'S',exercises:[{ex:'squat_barre',presc:{},sets:[{kg:60,reps:10,done:true,type:'warm'},{kg:100,reps:10,done:true,type:'work'},{kg:100,reps:10,done:false,type:'work'}]}],...o});
      p.sessions=[S('a','2025-11-02','06:30:00'),S('b','2025-12-25','21:30:00'),S('c','2026-01-01','12:00:00',{light:true}),S('d','2026-11-05','12:00:00',{exercises:Object.values(EX).filter(e=>!e.timed&&!e.contacts&&e.t!=='cond').map(e=>({ex:e.id,presc:{},sets:[{kg:10,reps:5,done:true,type:'work'}]}))})];
      p.cardio=[{id:'1',type:'course',d:'2026-11-03',min:60,dist:42.2,dplus:400},{id:'2',type:'velo',d:'2026-11-04',min:120,dist:60,dplus:0},{id:'3',type:'natation',d:'2026-11-06',min:30,dist:1.5},{id:'4',type:'mobilite',d:'2026-11-06',min:10}];
      p.e1rm.squat_barre=[{d:'2025-11-02',v:100,src:'test'},{d:'2025-12-25',v:105,src:'seance'},{d:'2026-01-01',v:104,src:'seance'},{d:'2026-11-05',v:112,src:'seance'},{d:'2026-11-06',v:130,src:'manuel'}];
      p.wellness=Array.from({length:7},(_,i)=>({d:addDaysISO('2026-11-01',i),sleep:3,stress:3,fatigue:3,doms:3,pain:0}));p.archives=[{id:'z',weeks:4,progress:{week:5,idx:0}},{id:'y',weeks:4,progress:{week:2,idx:0}}];save();const r=troStats(p);return r})()"""); print(r)
    ck('records 2, gain 30', r['rec']==2 and abs(r['gain']-30)<.01); ck('distances', r['run']==42.2 and r['bike']==60 and r['swim']==1.5 and r['up']==400); ck('semaine', r['full']==1 and r['tri']==1 and r['mix']==1); ck('reps sans échauffement', r['reps']==30+5*(r['ex']-1)+5); ck('divers', r['mob']==1 and r['chk']==7 and r['light']==1 and r['prog']==1 and round(r['h'],2)==round(4+220/60,2))
    ck('surprises', sorted(r['sup'])==['an','dim','noel','nuit','retour','tot','unan'])
    n=await J("trophyOn(P()).map(x=>x.t)"); print(len(n)); ck('marathon', 'Un marathon' in n and 'La tour Eiffel' in n)
    await J("trophiesModal()"); await W(100); await pg.screenshot(path='shots/v33b.png'); print('presque', await J("trophyNear(P()).map(x=>[x.x.t,Math.round(x.r*100)])"))
    await J("document.querySelector('.sheet').scrollTop=900"); await pg.screenshot(path='shots/v33c.png'); c=await pg.locator('.tro').count(); await pg.locator('[data-a=troAll]').first.click(); ck('voir tout', await pg.locator('.tro').count()>c); await J("[...document.querySelectorAll('.trosec')].pop().scrollIntoView()"); await pg.screenshot(path='shots/v33d.png')
    # trophée hors séance
    await J("closeModal();P().cardio=[];save();UI.tab='home';render();A.logCardio({dataset:{v:'natation'}})"); await J("Object.assign(UI.cardio,{min:'30',dist:'1,2',rpe:4});A.saveCardio()"); await W(1900); await pg.screenshot(path='shots/v33e.png'); ck('annonce natation', '1 km' in await J("document.querySelector('#toast,.toast').textContent"))
    ck('pas d’annonce répétée', await J("(()=>{const a=trophyOn(P()).length;A.logCardio({dataset:{v:'natation'}});Object.assign(UI.cardio,{min:'5',dist:'0,1',rpe:4});document.querySelectorAll('.confetti').forEach(x=>x.remove());A.saveCardio();return trophyOn(P()).length===a&&!document.querySelector('.confetti')})()"))
    ck('4 au plus', await J("(()=>{const t=document.createElement('div');t.innerHTML=newTro(trophyOn(P()));return t.querySelectorAll('.newtro>div').length===4&&/autres/.test(t.textContent)})()"))
    print(await J("[50,300,2700,9e5,3e6,6e7].map(k=>objPhrase(objFor(k)))"), await J("OBJ.map(objUn).join(', ')"))
    for w in (320,360):
      await pg.set_viewport_size({'width':w,'height':700}); await J("UI.troAll={};trophiesModal()"); ck(f'débordement {w}', await J("document.querySelector('.sheet').scrollWidth<=document.querySelector('.sheet').clientWidth"))
    print('ERRORS',errs); await b.close()
asyncio.run(main())
