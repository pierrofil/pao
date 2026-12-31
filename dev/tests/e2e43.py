import asyncio
from datetime import datetime
from playwright.async_api import async_playwright
# v3.21 : mois et année en bref, mots expliqués, série de semaines gardée quand l’objectif change
FILL="""(wd)=>{const p=P();p.info.bw=75;DB.lastBackup=Date.now();p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:wd.length,level:2,weekdays:wd});p.program.weekdays=wd;p.program.createdAt=addDaysISO(todayISO(),-90);p.program.progress={week:3,idx:1};
 let n=0;for(let k=84;k>=0;k--){const d=addDaysISO(todayISO(),-k),w=(new Date(d+'T12:00').getDay()+6)%7;if(!wd.includes(w)||k===0)continue;const kg=50+Math.floor(n/6)*2.5;n++;
  p.sessions.push({id:'s'+k,d,start:Date.parse(d+'T18:00'),end:Date.parse(d+'T18:50'),name:'Full body A',min:50,srpe:6,exercises:[{ex:'dc_barre',role:'main',presc:{rpe:8},sets:[1,2,3].map(()=>({type:'work',done:true,kg,reps:8,rpe:8}))},{ex:'planche',role:'core',presc:{unit:'s',rpe:7},sets:[{type:'work',done:true,kg:null,reps:20+n,rpe:7}]}]});pushE1(p,'dc_barre',kg*1.33,'seance',d)}
 p.cardio.push({id:'c1',d:'2026-12-20',type:'course',min:50,dist:8.5,rpe:5});sortSessions(p);save();render()}"""
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def phone(day='2027-01-02',w=390,h=844,theme='dark'):
      cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris',locale='fr-FR'); pg=await cx.new_page(); pg.set_default_timeout(9000); pg.on('pageerror',lambda e:errs.append('JS '+str(e)))
      await pg.clock.set_fixed_time(datetime.fromisoformat(day+'T12:00:00+01:00')); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300); await pg.evaluate(f"(DB.settings.theme='{theme}',save(),render())"); return pg
    over=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet')].map(x=>x.scrollWidth))<=innerWidth")
    small=lambda pg,sel: pg.evaluate("s=>[...document.querySelectorAll(s)].filter(x=>x.offsetParent&&x.getBoundingClientRect().height<38).map(x=>x.textContent)",sel)
    nb=lambda t:t.replace('\u00a0',' ').replace('\u202f',' ')

    # === débutant : mots expliqués sur la carte de la séance, puis plus rien après 6 séances
    a=await phone(); J=a.evaluate
    ck('accueil vide : pas de bilan', await a.locator('.rcard').count()==0 and '0 semaine' not in await a.inner_text('#view'))
    await J("(()=>{const p=P();p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:1});save();render()})()")
    t=await a.inner_text('.motb'); print(t); ck('bouton du débutant', 'RPE' in t and 'adaptation anatomique' in t)
    y1=await J("document.querySelector('.motb').getBoundingClientRect().top>=document.querySelector('[data-a=startSession]').getBoundingClientRect().bottom"); ck('sous « Démarrer », qui ne bouge pas', y1); await J("scrollTo(0,90)"); await a.wait_for_timeout(200); await a.screenshot(path='shots/v321a.png'); await J("scrollTo(0,0)")
    await a.click('.motb'); t=(await a.inner_text('#modal')).replace('\u00a0',' '); ck('définitions', 'aurais pu faire encore 2 reps' in t and 'Les premières semaines' in t and 'Zourdos' in t); await a.wait_for_timeout(300); await a.screenshot(path='shots/v321b.png'); ck('largeur', await over(a))
    await a.click('#modal [data-a=motsAll]'); t=await a.inner_text('#view'); ck('page des mots', all(x in t for x in ('Décharge','1RM','Courbatures','Supersérie','EMOM'))); ck('sources des mots', 'Hotfiel' in t and 'Rogerson' in t); ck('mots sans doublon ni source manquante', await J("(()=>{const l=MOTS.flatMap(x=>x[1]);return l.length===new Set(l.map(m=>m[0])).size&&l.every(m=>m[1]&&m[2]&&(!m[4]||SOURCES[m[4]]))})()"))
    await a.click('[data-a=tool][data-v=""]'); ck('tuile dans Outils', 'Les mots de la muscu' in await a.inner_text('#view')); await a.click('[data-a=tool][data-v=mots]'); ck('ouverte par la tuile', await a.locator('.mot').count()>25)
    ck('recherche', await J("findRows('décharge').includes('C’est quoi : Décharge')&&findRows('lexique').includes('Les mots de la muscu')&&!findRows('').includes('C’est quoi')&&findRows('rpe').includes('C’est quoi : RPE')"))
    ck('chaque phase a son mot', await J("Object.keys(PHASES).every(k=>MOT[PH_MOT[k]||k])"))
    ck('programme aussi', await J("(UI.tool=null,UI.tab='prog',render(),!!document.querySelector('.motb'))"))
    ck('tous les objectifs', await J("(()=>{const p=P(),k=p.program;let ok=true;for(const g of Object.keys(GOALS))for(const per of Object.keys(PERIODS)){p.program=generateProgram(p,{...defaultWiz(),goal:g,days:3,periodization:per});for(let i=0;i<p.program.weeks;i++){const h=motsBtn(p,i,0);if(!h||/undefined/.test(h))ok=false}}p.program=k;return ok})()"))
    await J("(()=>{for(let i=0;i<6;i++)P().sessions.push({id:'z'+i,d:addDaysISO(todayISO(),-i),name:'x',min:5,srpe:5,exercises:[]});save();UI.tab='home';render()})()"); ck('disparaît après 6 séances', await a.locator('.motb').count()==0)

    # === habitué : le mois en bref
    c=await phone(); J=c.evaluate; await J(FILL,[0,2,4]); t=nb(await c.inner_text('.rcard')); print(t); ck('carte du mois', 'Ton mois de décembre en bref' in t and 'Mon année 2026' in t)
    n=await J("P().sessions.filter(s=>s.d.startsWith('2026-12')).length"); ton=await J("P().sessions.filter(s=>s.d.startsWith('2026-12')).reduce((a,s)=>a+s.exercises[0].sets.reduce((b,x)=>b+x.kg*x.reps,0),0)")
    await c.evaluate("scrollTo(0,document.querySelector('.rcard').offsetTop-80)"); await c.wait_for_timeout(200); await c.screenshot(path='shots/v321c.png')
    await c.click('.rcard [data-a=recap][data-v="2026-12"]'); await c.wait_for_timeout(300); t=nb(await c.inner_text('#modal')); print(t.replace('\n',' | ')); await c.screenshot(path='shots/v321d.png')
    r=await J("(()=>{const r=recapOf(P(),'2026-12');return [r.n,Math.round(r.ton),r.min,r.rec,r.gains.map(g=>[g.ex,g.a,g.b]),r.tro.map(x=>x.k)]})()"); print(r)
    ck('séances et kilos', r[0]==n and abs(r[1]-ton)<1 and str(n) in t); ck('temps : muscu et course', r[2]==n*50+50); ck('course', 'Course 8,5 km' in t)
    # records recomptés à la main : 1RM qui monte + planche qui dure plus longtemps, une fois par exercice et par séance
    ck('records', r[3]==await J("(()=>{let top=0,n=0,pl=0;P().sessions.forEach(s=>{const d=s.d.startsWith('2026-12'),k=s.exercises[0].sets[0].kg,q=s.exercises[1].sets[0].reps;if(top&&k>top&&d)n++;if(pl&&q>pl&&d)n++;top=Math.max(top,k);pl=Math.max(pl,q)});return n})()"))
    ck('progrès : avant → après', any(g[0]=='dc_barre' for g in r[4]) and any(g[0]=='planche' for g in r[4]) and '1RM estimé' in t); ck('Noël', 'znoel' in r[5] if await J("P().sessions.some(s=>['12-24','12-25','12-26'].includes(s.d.slice(5)))") else True)
    ck('les trophées du mois ne changent pas le total', await J("(()=>{const a=trophyOn(P()).length;recapOf(P(),'2026-12');return trophyOn(P()).length===a})()")); ck('pas de comparaison ni de poids', 'de moins' not in t and 'bien-être' not in t.lower() and '75 kg' not in t)
    ck('mois qui s’additionnent', await J("['2026-10','2026-11','2026-12'].map(m=>recapOf(P(),m)).reduce((a,r)=>a+(r?r.n:0),0)===recapOf(P(),'2026').n&&Math.abs(['2026-10','2026-11','2026-12'].map(m=>recapOf(P(),m)).reduce((a,r)=>a+(r?r.ton:0),0)-recapOf(P(),'2026').ton)<1"))
    ck('zones tactiles', not await small(c,'#modal .btn,.rcard .btn')); await c.click('#modal [data-v="2026"]'); await c.wait_for_timeout(300); t=await c.inner_text('#modal'); ck('année', 'Année 2026' in t and 'par mois' in t); await c.screenshot(path='shots/v321e.png')
    ck('image', await J("(()=>{const i=recapImage(P(),'2026-12');return i.width===1080&&i.height===1350})()"))
    async with c.expect_download() as dl: await c.click('#modal [data-a=recapShare]')
    ck('fichier image', (await dl.value).suggested_filename=='PAO-2026.png'); await J("closeModal()")
    await c.click('[data-a=recapHide]'); ck('masqué', await c.locator('.rcard').count()==0); await c.reload(); await c.wait_for_timeout(300); ck('reste masqué', await c.locator('.rcard').count()==0)
    await J("(UI.tab='suivi',UI.suivi='cal',UI.calMonth='2026-12',render())"); t=await c.inner_text('#view'); ck('retrouvé sous le calendrier', 'Décembre en bref' in t and 'Année 2026 en bref' in t)
    await c.click('#view [data-a=recap][data-v="2026-12"]'); ck('ouvert du calendrier', 'Décembre 2026' in await c.inner_text('#modal')); await J("closeModal()")
    ck('noms des mois', await J("rcOf('2026-04')+rcOf('2026-08')+rcOf('2026-10')+rcOf('2026-03')")=='mois d’avrilmois d’aoûtmois d’octobremois de mars')
    # quand la carte ne se montre pas
    d=await phone('2027-01-08'); await d.evaluate(FILL,[0,2,4]); ck('plus rien après le 7', await d.locator('.rcard').count()==0)
    d=await phone(); await d.evaluate(FILL,[0,2,4]); ck('pas sur la fiche reçue d’un coaché', await d.evaluate("(P().syncAt=Date.now(),recapCard(P())==='')")); ck('masquable dans Apparence', await d.evaluate("(P().syncAt=0,DB.settings.homeHide=['mois'],recapCard(P())==='')&&(DB.settings.homeHide=[],recapCard(P())!=='')"))
    ck('une baisse n’est pas montrée', await d.evaluate("(()=>{const p=P();p.e1rm={};p.sessions=[['2026-11-20',80],['2026-12-10',70]].map(([x,kg],i)=>({id:'q'+i,d:x,name:'x',min:30,exercises:[{ex:'dc_barre',presc:{rpe:8},sets:[{type:'work',done:true,kg,reps:15,rpe:8}]}]}));save();const r=recapOf(p,'2026-12');return r.gains.length===0&&r.rec===0})()"))
    ck('une série bien trop dure ne compte pas', await d.evaluate("(()=>{const p=P();p.sessions[1].exercises[0].sets[0].kg=90;p.sessions[1].exercises[0].sets[0].rpe=10;save();return recapOf(p,'2026-12').gains.length===0})()"))

    # === série de semaines : créer un programme avec plus de jours ne l’efface plus
    s=await phone('2027-01-01'); J=s.evaluate; await J(FILL,[0,2,4]); n0=(await J("streakInfo(P())"))['n']; await J("(P().sessions=P().sessions.filter(x=>x.d<weekStartISO(todayISO())),save())"); n1=(await J("streakInfo(P())"))['n']; print('série',n0,n1)
    await J("(UI.tab='prog',A.newProgram({dataset:{}}))"); await s.wait_for_timeout(200); await s.click('#view [data-a=wizDay][data-k=weekdays] >> nth=1'); await s.click('[data-a=wizGo]'); await s.click('#modal .btn:has-text("Remplacer")'); await s.wait_for_timeout(200)
    r=await J("[P().program.weekdays.length,streakInfo(P()),P().goalLog]"); print(r); ck('4 jours : la série reste', r[0]==4 and r[1]['n']==n1 and n1>=10 and r[1]['goal']==4)
    await J("(P().goalLog[0].until='2026-12-21',save())"); ck('la nouvelle règle compte ensuite', (await J("streakInfo(P())"))['n']==0)
    t=nb(await J("(UI.tab='home',render(),document.querySelector('.wkbar').closest('.card').innerText)")); print(t.replace('\n',' | ')); ck('après une pause : pas de zéro, la plus longue série reste', '🔥' not in t and 'plus longue série' in t and 'sur 4' in t)
    await J("scrollTo(0,document.querySelector('.wkbar').closest('.card').offsetTop-80)"); await s.wait_for_timeout(200); await s.screenshot(path='shots/v321f.png')
    # profil d’avant la v3.21 : série déjà perdue, retrouvée grâce au programme archivé
    ck('série retrouvée', await J("(()=>{const p=P();delete p.goalNow;delete p.goalLog;p.archives=[{...p.archives[0],weekdays:[0,2,4],archivedAt:'2026-12-28'}];const a=streakInfo(p).n;save();return [a,streakInfo(p).n]})()")==[0,n1])
    ck('jamais raccourcie', await J("(()=>{const p=P();delete p.goalNow;delete p.goalLog;p.program.weekdays=[0,2];p.archives[0].weekdays=[0,1,2,4];const a=streakInfo(p).n;save();return streakInfo(p).n>=a&&a>0})()"))
    ck('vacances', await J("(()=>{const p=P();const h=streakHead({n:0,cur:0,goal:0});return h.includes('Pas de muscu prévue')})()"))
    ck('la plus longue série suit la même règle', await J("goalBest(P())>=streakInfo(P()).n"))

    # === 320 px et clair
    e=await phone('2027-01-02',320,640,'light'); await e.evaluate(FILL,[0,2,4]); ck('320 px accueil', await over(e)); await e.evaluate("scrollTo(0,document.querySelector('.rcard').offsetTop-70)"); await e.wait_for_timeout(200); await e.screenshot(path='shots/v321g.png')
    for i,k in enumerate(('2026-12','2026')): await e.evaluate(f"recapModal('{k}')"); await e.wait_for_timeout(300); ck('320 px '+k, await over(e)); await e.screenshot(path=f'shots/v321h{i}.png')
    await e.evaluate("(closeModal(),A.motsAll())"); await e.wait_for_timeout(200); ck('320 px mots', await over(e)); await e.screenshot(path='shots/v321i.png')
    await b.close(); print('ERR' if errs else 'TOUT OK',errs)
    if errs: raise SystemExit(1)
asyncio.run(main())
