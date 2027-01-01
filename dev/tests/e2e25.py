import asyncio, json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    async def dev():
      pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,accept_downloads=True,permissions=['clipboard-read','clipboard-write'])).new_page()
      pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(500); await pg.evaluate("navigator.canShare=undefined"); return pg
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    A=await dev(); C=await dev(); J=A.evaluate; K=C.evaluate; W=lambda t=250:A.wait_for_timeout(t)
    # dessins : un par exercice, aucune valeur invalide, tout au-dessus du sol
    r=await J("""(()=>{const bad=[];Object.values(EX).forEach(e=>{if(!FIG[e.id]){bad.push('absent '+e.id);return}for(let i=0;i<20;i++){const h=figSvg(e,i/20,'');if(/NaN|undefined|Infinity/.test(h)){bad.push('NaN '+e.id);break}}const F=FIG[e.id];for(let i=0;i<20;i++){const o=figFrame(F,i/20);const y=F.f?[o.al.e,o.ar.e,o.ll.e,o.lr.e]:[o.arm.e,o.leg.e,o.leg2.e,o.leg.j];if(y.some(v=>v[1]>101)){bad.push('sous le sol '+e.id);break}}});return bad})()"""); print('dessins', r); ck('dessins',not r)
    await J("""(()=>{const p=P();p.name='Test A';p.info.bw=80;['squat_barre','dc_barre','sdt'].forEach(x=>pushE1(p,x,120,'test'));p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2});
      window.mk=(id,d,kg,n)=>({id,d,start:Date.parse(d)-3e6,end:Date.parse(d+'T12:00'),min:45,srpe:7,name:'Jambes',week:1,ti:0,exercises:[{ex:'squat_barre',role:'main',presc:{},sets:Array.from({length:n},()=>({kg,reps:10,rpe:8,done:true,type:'work'}))}]});
      p.sessions.push(mk('s1',addDaysISO(todayISO(),-9),100,3));save();UI.tab='home';render()})()"""); await W()
    ck('accueil', '3 000 kg' in (await A.inner_text('.tonhome')).replace('\u202f',' ').replace('\xa0',' ')); await J("document.querySelector('.tonhome').scrollIntoView({block:'center'})"); await A.screenshot(path='shots/v32a.png'); ck('vignettes accueil', await A.locator('.exline .figt').count()>2)
    await A.click('.tonhome'); await W(2200); await A.screenshot(path='shots/v32b.png'); ck('compteur fini', (await A.inner_text('#scT .skg')).replace('\u202f',' ').replace('\xa0',' ')=='3 000 kg')
    await A.click('[data-a=trophies]'); await W(); await A.screenshot(path='shots/v32c.png'); await J("UI.troAll=Object.fromEntries(trophyList(P()).map(f=>[f.k,1]));trophiesModal()"); ck('trophées', await A.locator('.tro.on').count()==await J("trophyOn(P()).length"))
    await J("closeModal()"); await A.click('[data-a=startSession]'); await W(300); ck('dessin en séance', await A.locator('#session .now svg[data-fig]').count()==1); h1=await J("document.querySelector('#session .figs g').innerHTML"); await W(400); ck('il bouge', h1!=await J("document.querySelector('#session .figs g').innerHTML")); await A.screenshot(path='shots/v32d.png')
    await J("(()=>{const e=DB.draft.exercises[0];e.sets.forEach(x=>{x.kg=100;x.reps=10;x.rpe=8;x.done=true;x.type='work'})})()"); await J("renderSession()"); await A.click('[data-a=finishSession]'); await W(); await A.click('[data-a=finSave]'); await W(700); await A.screenshot(path='shots/v32e.png'); await W(1800); await A.screenshot(path='shots/v32f.png'); ck('récap de fin', await A.locator('#scS').count()==1)
    ck('nouveau trophée', await A.locator('.newtro').count()==1)
    async with A.expect_download(timeout=20000) as dl: await A.click('#modal [data-a=funShare]')
    await (await dl.value).save_as('shots/v32img.png')
    await J("closeModal();A.exInfo({dataset:{v:'box_jump'}})"); await W(300); await A.screenshot(path='shots/v32g.png'); ck('animation fiche', await A.locator('.schema svg[data-fig]').count()==1)
    # sans animation
    await A.emulate_media(reduced_motion='reduce'); await J("closeModal();A.exInfo({dataset:{v:'tractions'}})"); await W(200); a=await J("document.querySelector('.schema g').innerHTML"); await W(300); ck('mouvement réduit', a==await J("document.querySelector('.schema g').innerHTML")); await A.emulate_media(reduced_motion='no-preference')
    # mise à jour du programme : C est le coach
    t=await J("JSON.stringify(syncPayload(P(),{}))"); await K("t=>{save();handleImport(t,'sync')}",t); await C.click('[data-a=syncTo][data-v=new]'); await C.click('[data-a=syncOpen]'); await K("UI.tab='prog';render()"); await C.wait_for_timeout(150)
    ck('carte en bas si rien changé', await K("!progChanged(P())&&!!document.querySelector('#progShare:not(.hl)')"))
    await K("(()=>{const s=P().program.templates[0].slots;s[s.length-1]={ex:'swing',role:'acc'};P().program.templates[0].name='Séance A bis';save();render()})()"); ck('modifié signalé', await C.locator('#progShare.hl').count()==1); await C.screenshot(path='shots/v32h.png')
    await C.click('#progShare [data-a=progSend]')
    async with C.expect_download() as dl: await C.click('[data-a=progFile]')
    f=open(await (await dl.value).path()).read(); print('fichier',len(f)); ck('plus signalé après envoi', await K("render(),!progChanged(P())"))
    # il n'a pas encore ouvert : sa séance n'écrase pas la nouvelle version
    await J("P().program.progress.week=3;save()"); t=await J("JSON.stringify(syncPayload(P(),{}))"); await K("t=>handleImport(t,'sync')",t); ck('version du coach gardée', await K("P().program.templates[0].name==='Séance A bis'&&P().program.progress.week===3")); ck('message', 'pas encore ouvert' in await C.inner_text('#modal'))
    n=await J("P().sessions.length"); await J("closeModal()"); await J("t=>handleImport(t,'sync')",f); await W(); await A.screenshot(path='shots/v32i.png'); ck('diff', 'swing' in (await A.inner_text('#modal')).lower()); await A.click('[data-a=progApply]'); await W()
    ck('appliqué, progression gardée', await J(f"P().program.templates[0].name==='Séance A bis'&&P().program.progress.week===3&&P().sessions.length==={n}&&!!P().e1rm.squat_barre.length")); await J("nextSessionCard(P())")
    t=await J("JSON.stringify(syncPayload(P(),{}))"); await K("closeModal()"); await K("t=>handleImport(t,'sync')",t); ck('retour propre', 'pas encore' not in await C.inner_text('#modal') and await K("!progChanged(P())"))
    # code iPhone
    await K("closeModal();P().program.templates[1].name='Séance B bis';save();A.progSend()"); await C.click('[data-a=progCode]'); await C.wait_for_timeout(300); code=await K("navigator.clipboard.readText()"); print('code',len(code)); await J("c=>receiveCode(c)",code); await W(300); await A.click('[data-a=progApply]'); ck('par code', await J("P().program.templates[1].name==='Séance B bis'"))
    bad=json.loads(f); bad['program']['templates'][0]['name']='<img src=x onerror=window.X=1>'; bad['coach']='<img src=x onerror=window.X=1>'; await J("t=>handleImport(t,'sync')",json.dumps(bad)); await W(); ck('piégé', await J("window.X===undefined&&!document.querySelector('#modal img')")); bad['program']['plan']='x'; await J("t=>handleImport(t,'sync')",json.dumps(bad))
    # listes et largeurs
    await J("closeModal();A.find()"); await A.fill('#findQ','pompes'); await W(); ck('vignettes recherche', await A.locator('#findL .figt').count()>3); await A.screenshot(path='shots/v32j.png')
    for w in (320,360):
      await A.set_viewport_size({'width':w,'height':700}); r=[]
      for q in ("UI.tab='home';render()","UI.tab='prog';render()"): await J("closeModal();"+q); r.append(await J("document.documentElement.scrollWidth-innerWidth"))
      for q in ("A.funTotal()","trophiesModal()","A.find()","A.exInfo({dataset:{v:'rameur'}})"): await J("closeModal();"+q); r.append(await J("document.querySelector('.sheet').scrollWidth-document.querySelector('.sheet').clientWidth"))
      ck(f'débordement {w} {r}', max(r)<=0)
    # objets : phrases
    print(await J("[80,169,500,1300,2400,9000,61000,300000,8e6].map(k=>objPhrase(objFor(k)))"))
    print('ERRORS',errs); await b.close()
asyncio.run(main())
