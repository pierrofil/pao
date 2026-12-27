import asyncio
from playwright.async_api import async_playwright
# v3.13 : difficulté de la séance notée en un appui ou le lendemain, création de programme raccourcie, RPE expliqué en séance
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def new(w=390,flat=False,theme='dark'):
      pg=await (await b.new_context(viewport={'width':w,'height':844},timezone_id='Europe/Paris',has_touch=True,is_mobile=True)).new_page()
      await pg.clock.install(time='2026-12-26T18:00:00+01:00')
      if flat: await pg.add_init_script('window.PAO_FLAT=1')
      pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(200)
      await pg.evaluate("t=>{DB.settings.theme=t;DB.lastBackup=Date.now();save();render()}",theme); return pg
    fits=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet,#session')].map(x=>x.scrollWidth))<=innerWidth")
    # --- créer un programme : nouveau
    pg=await new(); J=pg.evaluate; ck('accueil : pas de mot « RPE » pour un nouveau','RPE' not in await pg.inner_text('#view .card.hl'))
    await pg.click('nav [data-tab=prog]'); h=await J("document.documentElement.scrollHeight"); print('hauteur',h)
    ck('nouveau : réglages fins repliés', await J("[...document.querySelectorAll('#view .fold')].map(d=>d.dataset.fold+d.open).join()")=='wiz-sportfalse,wiz-finefalse'); ck('au moins un quart plus court', h<2200)
    t=await pg.inner_text('#view'); ck('résumé','3 séances de 60 min : lun, mer, ven · 12 semaines' in t and 'Par phases · 12 semaines · décharge toutes les 4 semaines' in t); await pg.screenshot(path='shots/v313a.png',full_page=True)
    await pg.click('[data-fold=wiz-sport] summary'); await pg.wait_for_timeout(50); await pg.click('[data-a=wizDay][data-k=course][data-v="1"]'); ck('reste ouvert après un choix', await J("document.querySelector('[data-fold=wiz-sport]').open") and 'Course 1 j' in await pg.inner_text('[data-fold=wiz-sport] summary'))
    await pg.click('[data-fold=wiz-fine] summary'); await pg.wait_for_timeout(50); await pg.click('[data-k=periodization][data-v=lineaire]'); ck('réglage fin pris en compte','Linéaire · 12' in await pg.inner_text('[data-fold=wiz-fine] summary'))
    for d in (0,2,4): await pg.click(f'[data-a=wizDay][data-k=weekdays][data-v="{d}"]')
    ck('aucun jour : pas de résumé, bouton bloqué', await pg.locator('#wizSum').count()==0 and await pg.is_disabled('[data-a=wizGo]'))
    for d in (1,3): await pg.click(f'[data-a=wizDay][data-k=weekdays][data-v="{d}"]')
    await pg.click('[data-a=wizGo]'); ck('programme conforme', await J("(p=>p.weekdays.join()==='1,3'&&p.cardio.course.join()==='1'&&p.periodization==='lineaire'&&p.weeks===12)(P().program)"))
    await J("(()=>{UI.open={};UI.wiz=defaultWiz();render()})()"); ck('habitué : tout reste ouvert', await J("[...document.querySelectorAll('#view .fold')].filter(d=>/^wiz/.test(d.dataset.fold)&&d.open).length")==2)
    await pg.wait_for_timeout(50); await pg.click('[data-fold=wiz-fine] summary'); await pg.wait_for_timeout(50); await J("render()"); ck('sauf s’il replie', not await J("document.querySelector('[data-fold=wiz-fine]').open"))
    pg=await new(); J=pg.evaluate; await pg.click('nav [data-tab=prog]'); await pg.click('[data-k=goal][data-v=hyrox]'); ck('HYROX : les jours de sport restent visibles', await J("document.querySelector('[data-fold=wiz-sport]').open") and await pg.locator('[data-k=hyrox][data-a=wizDay]').count()==7)
    pg=await new(flat=True); await pg.click('nav [data-tab=prog]'); ck('« Tout déplier » respecté', await pg.locator('#view .fold').count()==0 and await pg.locator('#wizSum').count()==1)
    # --- RPE expliqué
    pg=await new(320,theme='light'); J=pg.evaluate; await pg.click('nav [data-tab=prog]'); ck('320 px : création', await fits(pg)); await pg.click('[data-k=level][data-v="1"]'); await pg.click('[data-a=wizGo]'); await pg.click('nav [data-tab=home]'); await pg.click('text=Démarrer la séance')
    n=await pg.locator('#session [data-a=rpeHelp].btn').count(); ck('rappel sur l’exercice en cours seulement', n==1 and 'RPE 6 = 4 reps en réserve' in await pg.inner_text('#session [data-a=rpeHelp].btn')); ck('320 px : séance', await fits(pg))
    r=await J("(()=>{const x=document.querySelector('.rph').getBoundingClientRect();return [x.width,x.height]})()"); print(r); ck('zone tactile', r[0]>=38 and r[1]>=38)
    await pg.click('.rph >> nth=0'); t=await pg.inner_text('#modal'); ck('explication', 'combien de reps propres' in t and 'vise RPE 6, soit environ 4 reps' in t and await J("document.querySelector('.rpt tr.on b').textContent")=='5 et 6'); ck('320 px : explication', await fits(pg)); await pg.screenshot(path='shots/v313b.png'); await pg.click('#modal [data-a=closeModal]'); ck('la séance est toujours là', await J("UI.sessionOpen&&!!DB.draft"))
    # --- fin de séance sans note, puis accueil
    val="(()=>{const e=DB.draft.exercises;DB.draft.start-=50*6e4;e.forEach((x,i)=>x.sets.forEach((s,j)=>{if(!s.done){if(!isBW(EX[x.ex]))s.kg=40;setDone(i,j)}}));stopTimer()})()"
    await J(val); await pg.click('[data-a=finishSession]'); ck('fin : tout tient sans défiler', await J("(()=>{const s=document.querySelector('#modal .sheet');return s.scrollHeight<=s.clientHeight+1})()") and await fits(pg)); ck('11 notes, pouce', await J("[...document.querySelectorAll('.rb')].length===11&&[...document.querySelectorAll('.rb')].every(x=>x.getBoundingClientRect().width>=38&&x.getBoundingClientRect().height>=38)")); await pg.screenshot(path='shots/v313c.png')
    await pg.click('#modal input[value="8"]'); ck('mot affiché','8 : très dur +' in await pg.inner_text('#finRPEl')); ck('note retenue', await J("UI.fin.srpe")==8)
    await pg.click('#modal [data-a=closeModal]'); await pg.click('[data-a=finishSession]'); await pg.click('[data-a=finSave]'); await J("closeModal()"); ck('sans note : enregistrée quand même', await J("P().sessions.length===1&&P().sessions[0].srpe===null"))
    ck('l’accueil demande','aujourd’hui · 50 min' in await pg.inner_text('#rpeCard')); ck('320 px : accueil', await fits(pg)); await pg.click('nav [data-tab=suivi]'); await pg.clock.fast_forward('15:00:00'); await pg.reload(); ck('encore le lendemain','hier' in await pg.inner_text('#rpeCard'))
    await J("(()=>{P().coach={on:1,sent:Date.now()};save();render()})()"); a=await J("syncTodo(P())"); await pg.click('#rpeCard [data-v="7"]'); s=await J("JSON.parse(localStorage.getItem(STORE_KEY)).profiles[DB.active].sessions[0]"); ck('note enregistrée', s['srpe']==7 and s['min']==50); ck('repart chez le coach', a==0 and await J("(P().sessions[0].mvAt=Date.now()+1,syncTodo(P()))")==1)
    ck('confirmation et charge','7 : très dur' in await pg.inner_text('#rpeCard') and 'charge 350' in await pg.inner_text('#rpeCard')); await pg.screenshot(path='shots/v313d.png'); await pg.click('#rpeCard [data-v="6"]'); ck('correction en un appui', await J("P().sessions[0].srpe")==6)
    await pg.click('#rpeCard [data-a=rpeSkip]'); ck('OK range la carte', await pg.locator('#rpeCard').count()==0 and await J("P().sessions[0].srpe")==6); await J("render()"); ck('comptée dans la charge', await J("(UI.tab='suivi',UI.suivi='load',render(),/300/.test(document.querySelector('#view').innerText))"))
    # --- quand ne pas demander
    see="o=>{UI.tab='home';UI.rpeOk=null;const p=P();p.syncAt=o.sync;DB.settings.homeHide=o.hide?['rpe']:[];DB.settings.rpeSkip=null;p.sessions=[{id:'z',d:addDaysISO(todayISO(),-(o.ago||0)),end:Date.now(),name:'Z',min:'min' in o?o.min:40,srpe:'r' in o?o.r:null,express:o.ex,exercises:[]}];render();return !!document.querySelector('#rpeCard')}"
    for n,o,w in (('hier',{'ago':1},True),('avant-hier',{'ago':2},False),('déjà notée',{'r':5},False),('notée 0',{'r':0},False),('séance express',{'ex':{'fmt':'emom'}},False),('sans durée',{'min':None},False),('fiche d’un coaché reçue',{'sync':1},False),('bloc masqué',{'hide':1},False)): ck('demander : '+n, await J(see,o)==w)
    await J(see,{}); await pg.click('[data-a=rpeSkip]'); await pg.reload(); ck('« Passer » : plus demandée', await pg.locator('#rpeCard').count()==0 and await J("P().sessions[0].srpe")is None)
    await J(see,{}); ck('nom sûr', await J("(P().sessions[0].name='<img src=x onerror=window.X=1>',render(),!window.X&&!document.querySelector('#rpeCard img'))"))
    # --- habitué : plus de rappel écrit, l’aide reste sur le titre ; recherche
    await J("(()=>{const p=P();p.sessions=[1,2,3,4,5,6].map(i=>({id:'h'+i,d:addDaysISO(todayISO(),-i),end:Date.now()-i*864e5,name:'H',min:40,srpe:6,exercises:[]})).reverse();save();A.startSession({dataset:{v:'0'}})})()"); ck('habitué : titre seulement', await pg.locator('#session [data-a=rpeHelp].btn').count()==0 and await pg.locator('.rph').count()>=1)
    await J("(()=>{DB.draft=null;UI.sessionOpen=false;closeModal();render();A.find()})()"); await pg.fill('#findQ','rpe'); await pg.click('#findL >> text=C’est quoi, le RPE ?'); ck('par la recherche','Le RPE, c’est quoi' in await pg.inner_text('#modal'))
    print('ERREURS',errs); await b.close()
    if errs: raise SystemExit(1)
asyncio.run(main())
