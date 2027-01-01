import asyncio
from datetime import datetime
from playwright.async_api import async_playwright
# v3.25 : accueil et séance plus simples, sans rien retirer ; petites animations, coupées si le téléphone le demande
FILL="""(n)=>{const p=P();p.info.bw=75;DB.lastBackup=Date.now();p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2,weekdays:[0,2,4]});p.program.weekdays=[0,2,4];p.program.cardio={course:[1],natation:[3],velo:[]};p.program.mobility=[5];
 for(let i=0;i<n;i++){const d=addDaysISO(todayISO(),-2*(n-i));p.sessions.push({id:'s'+i,d,start:Date.parse(d+'T18:00'),end:Date.parse(d+'T18:50'),name:'Full body A',min:50,srpe:6,exercises:[{ex:'dc_barre',role:'main',presc:{rpe:8},sets:[{type:'work',done:true,kg:60,reps:8,rpe:8}]}]})}
 p.cardio.push({id:'c',d:weekStartISO(todayISO()),type:'velo',min:60,dist:25,rpe:4});sortSessions(p);save();UI.tab='home';render()}"""
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def phone(w=390,h=844,theme='dark',**k):
      cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris',locale='fr-FR',**k); pg=await cx.new_page(); pg.set_default_timeout(9000); pg.on('pageerror',lambda e:errs.append('JS '+str(e)))
      await pg.clock.set_fixed_time(datetime.fromisoformat('2027-01-20T12:00:00+01:00')); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300); await pg.evaluate(f"(DB.settings.theme='{theme}',save(),render())"); return pg
    over=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet,#session')].map(x=>x.scrollWidth))<=innerWidth")
    c=await phone(); J=c.evaluate; await J(FILL,10)
    # === rien ne manque sur l’accueil
    acts=await J("[...new Set([...document.querySelectorAll('#view [data-a]')].map(x=>x.dataset.a))]"); print(acts)
    ck('toutes les actions sont là', all(x in acts for x in ('startSession','pickSession','express','seaSend','weekGoals','gymPick','funTotal','vacNew','dayOpen','logCardio','ciOpen','exInfo')))
    ck('5 activités sur une ligne', await J("(()=>{const l=[...document.querySelectorAll('.logr .btn')];return l.length===5&&new Set(l.map(x=>Math.round(x.getBoundingClientRect().top))).size===1&&l.every(x=>x.getBoundingClientRect().height>=48&&x.getAttribute('aria-label'))})()"))
    ck('courte et envoyer côte à côte', await J("(()=>{const r=document.querySelector('.duo2').children;return r.length===2&&r[0].getBoundingClientRect().top===r[1].getBoundingClientRect().top&&r[0].getBoundingClientRect().height>=44})()"))
    ck('une seule carte pour la régularité et les kilos', await J("!!document.querySelector('.wkbar').closest('.card').querySelector('.tonhome')&&document.querySelectorAll('.tonhome').length===1"))
    ck('« Ma salle » sur la ligne du titre', await J("(()=>{const r=document.querySelector('.sth');return Math.abs(r.children[0].getBoundingClientRect().top-r.children[1].getBoundingClientRect().top)<6})()")); ck('« 2/3 » écrit une fois', await J("!/Muscu \\d\\/\\d/.test(document.querySelector('.days7').closest('.card').innerText)&&/Course 0\\/1/.test(document.querySelector('.days7').closest('.card').innerText)"))
    # === la semaine : dessins, fait / prévu
    t=await J("[...document.querySelectorAll('.day')].map(d=>[...d.querySelectorAll('.tag')].map(x=>x.textContent+(x.classList.contains('done')?'✓':'')).join())"); print(t); ck('dessins', t[0]=='🏋️✓,🚴✓' and t[2]=='🏋️' and t[3]=='🏊' and t[5]=='🧘')
    ck('lu par un lecteur d’écran', 'faite' in await J("document.querySelector('.day').getAttribute('aria-label')")); ck('mode d’emploi retiré après 6 séances', 'Touche un jour' not in await c.inner_text('#view')); n=await phone(); await n.evaluate(FILL,2); ck('mode d’emploi gardé au début', 'Touche un jour pour voir ou déplacer' in await n.inner_text('#view'))
    await c.click('.logr [data-v=natation]'); ck('ajouter une nage', 'atation' in await c.inner_text('#modal')); await J("closeModal()"); await c.click('.day >> nth=0'); ck('jour', 'Déplacer' in await c.inner_text('#modal')); await J("closeModal()"); await c.click('.tonhome'); ck('kilos', 'Tout ce que tu as soulevé' in await c.inner_text('#modal')); await J("closeModal()")
    ck('carte des kilos seule si la régularité est masquée', await J("(()=>{DB.settings.homeHide=['streak'];render();const k=document.querySelector('.tonhome'),r=k&&k.classList.contains('card')&&/Muscu \\d/.test(document.querySelector('.days7').closest('.card').innerText);DB.settings.homeHide=[];render();return r})()"))
    # === animations : une fois par écran, jamais pendant la saisie
    await J("A.tab({dataset:{v:'suivi'}})"); ck('changement d’écran animé', await J("document.querySelector('#view').classList.contains('fxin')")); await c.wait_for_timeout(1250); ck('puis plus rien', await J("!document.querySelector('#view').classList.contains('fxin')&&[...document.querySelectorAll('#view .wrap>*')].every(x=>getComputedStyle(x).opacity==='1')"))
    await J("render()"); ck('pas de nouvel effet sur le même écran', await J("!document.querySelector('#view').classList.contains('fxin')")); await J("(A.tab({dataset:{v:'home'}}),render())"); ck('deux affichages de suite : rien ne reste invisible', await J("[...document.querySelectorAll('#view .wrap>*')].every(x=>getComputedStyle(x).opacity==='1')"))
    await J("A.trophies()"); ck('fenêtre qui monte', await J("document.querySelector('#modal').classList.contains('fxm')")); await c.wait_for_timeout(500); await J("A.trophies()"); ck('mise à jour sans effet', await J("!document.querySelector('#modal').classList.contains('fxm')")); await J("closeModal()")
    # === séance
    await J("A.startSession({dataset:{v:'0'}})"); await c.wait_for_timeout(200); ck('matériel sorti de l’en-tête', await J("!document.querySelector('.shead .gear')&&!!document.querySelector('#session .gear')&&document.querySelector('.shead').getBoundingClientRect().height<125")); await c.click('#session .gear'); ck('détail du matériel', await J("document.querySelector('#modal').classList.contains('open')")); await J("closeModal()")
    i=await J("DB.draft.exercises[0].sets.findIndex(x=>x.type==='work')"); await J(f"DB.draft.exercises[0].sets.forEach((x,k)=>{{if(x.type==='work'&&!x.kg)x.kg=50}})"); await J(f"(setDone(0,{i}),stopTimer())"); ck('coche animée', await J("!!document.querySelector('.srow.fxok')")); await c.wait_for_timeout(1000); ck('coche au repos', await J("!document.querySelector('.srow.fxok')")); ck('barre de la séance', await J("parseFloat(document.querySelector('.shead .prog i').style.width)>0")); ck('bande vide retirée', await J("document.querySelector('.shead').getBoundingClientRect().height<125"))
    await J(f"setDone(0,{i})"); ck('décocher : pas d’effet', await J("!document.querySelector('.srow.fxok')"))
    await J("(DB.settings.big=true,UI.bigList=false,renderSession())"); ck('grand format intact', await over(c)); await J("(DB.settings.big=false,DB.draft=null,UI.sessionOpen=false,save(),render())")
    # === « réduire les animations »
    r=await phone(reduced_motion='reduce'); await r.evaluate(FILL,10); await r.evaluate("A.tab({dataset:{v:'suivi'}})"); ck('animations coupées', await r.evaluate("!document.querySelector('#view').classList.contains('fxin')")); await r.evaluate("A.trophies()"); ck('fenêtre sans effet', await r.evaluate("!document.querySelector('#modal').classList.contains('fxm')"))
    # === 320 px, tous les écrans, et « Tout déplier »
    e=await phone(320,568,'light'); await e.evaluate(FILL,10)
    for v in ('home','prog','suivi','tools','prof'): await e.evaluate(f"A.tab({{dataset:{{v:'{v}'}}}})"); ck('320 '+v, await over(e))
    await e.evaluate("A.tab({dataset:{v:'home'}})"); ck('320 titre de la semaine', await e.evaluate("document.querySelector('.wkh').getBoundingClientRect().height<50")); ck('320 activités lisibles', await e.evaluate("[...document.querySelectorAll('.logr .btn span')].every(x=>x.scrollWidth<=x.parentElement.clientWidth)"))
    await e.evaluate("(DB.settings.flat=true,render())"); ck('tout déplié', await over(e))
    await b.close(); print('ERR' if errs else 'TOUT OK',errs)
    if errs: raise SystemExit(1)
asyncio.run(main())
