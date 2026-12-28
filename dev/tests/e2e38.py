import asyncio
from playwright.async_api import async_playwright
# v3.16 : Suivi → Progrès dès la première séance (sans 1RM), période au choix, progrès dans le bilan
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def new(w=320,th='dark'):
      pg=await (await b.new_context(viewport={'width':w,'height':844},timezone_id='Europe/Paris',locale='fr-FR',has_touch=True,is_mobile=True,device_scale_factor=2)).new_page()
      pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(200)
      await pg.evaluate("""th=>{window.ses=(ago,ex,sets,o)=>{const d=addDaysISO(todayISO(),-ago),p=P(),s={id:uid(),d,start:Date.parse(d+'T17:00'),end:Date.parse(d+'T18:00'),name:'S',min:60,srpe:6,exercises:[{ex,role:'main',presc:(o||{}).presc||{rpe:6},sets:sets.map(([kg,reps,rpe,type])=>({type:type||'work',done:true,kg,reps,rpe:rpe===undefined?6:rpe})),...(o||{}).e}],...(o||{}).s};p.sessions.push(s);sortSessions(p);replayE1(p,[ex]);return s};
        window.raz=()=>{const p=P();p.sessions=[];p.e1rm={};p.best={};UI.suiviEx=null;UI.pgPer=0;UI.pgMode=null};window.voir=ex=>{closeModal();UI.tab='suivi';UI.suivi='prog';if(ex)UI.suiviEx=ex;save();render();scrollTo(0,0);return document.querySelector('#view').innerText.replace(/[\\u00a0\\u202f]/g,' ')};
        window.sim=(goal,lvl,pub,n)=>{const p=P();raz();p.program=generateProgram(p,{...defaultWiz(),goal,days:3,level:lvl,public:pub||'standard',weekdays:[0,2,4]});for(let k=0;k<n;k++){const s=buildSession(p.program.progress.idx,false);s.d=addDaysISO(todayISO(),(k-n)*2);s.end=Date.parse(s.d+'T18:00');s.start=s.end-36e5;s.min=55;s.srpe=6;s.exercises.forEach(e=>{const ex=EX[e.ex];e.sets.forEach(x=>{if(isLoadable(ex,p))x.kg=x.kg||30;x.done=true;x.reps=x.reps||10;x.rpe=x.rpe||e.presc.rpe})});updateE1FromSession(p,s);p.sessions.push(s);advanceProg(p.program)}return p};
        DB.settings.theme=th;applyLook();P().info.bw=75;DB.lastBackup=Date.now();save()}""",th); return pg
    fits=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet')].map(x=>x.scrollWidth))<=innerWidth")
    pg=await new(); J=pg.evaluate
    ck('vide : message d’avant', 'Pas encore de données' in await J("voir()"))
    # tous les objectifs : quelque chose à voir dès la première séance, et tous les exercices faits
    for g,l,u in (('hypertrophie',1,''),('hypertrophie',2,''),('sante',1,'sante'),('sante',1,'senior'),('endurance',2,''),('force',1,'')):
      for n in (1,12):
        r=await J(f"""(()=>{{const p=sim('{g}',{l},'{u}',{n});const t=voir(),ids=new Set(p.sessions.flatMap(s=>s.exercises.map(e=>e.ex)));return [t.includes('Pas encore'),[...ids].filter(i=>![...document.querySelectorAll('select[data-f=suiviEx] option')].some(o=>o.value===i)),!!document.querySelector('.chart')]}})()""")
        ck(f'{g} {l} {u} {n} séance(s) : courbe et tous les exercices {r[1]}', not r[0] and not r[1] and r[2])
    ck('320 px', await fits(pg)); await pg.screenshot(path='shots/v316a.png',full_page=True)
    # charge : la plus lourde de chaque séance, échauffement, dégressif et WOD exclus
    await J("(raz(),ses(20,'squat_barre',[[90,5,6,'warm'],[40,14],[40,14]]),ses(12,'squat_barre',[[45,14],[45,12],[80,8,9,'drop']]),ses(8,'squat_barre',[[200,20]],{s:{express:{fmt:'emom'}}}),ses(4,'squat_barre',[[42.5,15]]))")
    t=await J("voir('squat_barre')"); print(t[:400]); ck('la plus lourde', 'Ta série la plus lourde\n45 kg × 14' in t and '+5 kg depuis la première fois' in t); ck('3 points', await pg.locator('.chart [data-c=pg]').count()==3); ck('aucun 1RM inventé', await J("!(P().e1rm.squat_barre||[]).length"))
    await pg.locator('.chart [data-c=pg]').nth(1).click(force=True); ck('toucher un point', '45 kg' in await pg.inner_text('#cap-pg'))
    ck('1RM expliqué', await J("[...document.querySelectorAll('summary')].some(x=>x.textContent==='Et le 1RM ?')"))
    ck('baisse : pas de reproche', await J("(raz(),ses(9,'squat_barre',[[60,14]]),ses(2,'squat_barre',[[40,14]]),voir('squat_barre'),!document.querySelector('.chip.warn')&&!document.querySelector('.pgu'))"))
    ck('même poids, plus de reps', '+3 reps au même poids' in await J("(raz(),ses(9,'squat_barre',[[40,12,5]]),ses(2,'squat_barre',[[40,15]]),voir('squat_barre'))"))
    ck('haltères', '+2 kg par haltère' in await J("(raz(),ses(9,'dc_halteres',[[10,15]]),ses(2,'dc_halteres',[[12,15]]),voir('dc_halteres'))"))
    ck('poids jamais noté : on explique', 'Note le poids de tes séries' in await J("(raz(),ses(2,'squat_barre',[[null,15]]),voir())"))
    # sans charge : reps, secondes ; élastique d’aide à part
    t=await J("(raz(),ses(9,'planche',[[null,30]],{presc:{unit:'s',rpe:7}}),ses(2,'planche',[[null,45]],{presc:{unit:'s',rpe:7}}),voir('planche'))"); ck('temps', '45 s' in t and '+15 s depuis' in t)
    r=await J("(raz(),ses(9,'tractions',[[null,15]],{e:{bwMode:'assist'}}),ses(6,'tractions',[[null,5]]),ses(2,'tractions',[[null,7]]),(g=>[g.kg,g.L.map(o=>o.n)])(pgAll(P()).get('tractions')))"); print(r); ck('élastique non mélangé', r==[False,[5,7]])
    # avec 1RM : écran d’avant par défaut, charges en plus, période
    await J("(raz(),[800,500,300,200,100,60,20,3].forEach((k,i)=>ses(k,'squat_barre',[[60+i*5,5,8]])),ses(5,'planche',[[null,40]],{presc:{unit:'s'}}))")
    t=await J("voir()"); ck('1RM par défaut', '1RM estimé actuel' in t and '% depuis le début' in t and 'Records (1RM estimé)' in t); ck('année sur la courbe', await J("document.querySelector('.chart').textContent.includes(addDaysISO(todayISO(),-800).slice(0,4))"))
    await pg.screenshot(path='shots/v316b.png')
    await pg.click('[data-a=pgPer][data-v="91"]'); t=await J("document.querySelector('#view').innerText"); ck('3 mois', '% en 3 mois' in t and await pg.locator('.chart [data-c=e1]').count()==3)
    await pg.click('[data-a=pgMode][data-v=kg]'); t=await J("document.querySelector('#view').innerText"); ck('charges', '95' in t and 'Ta série la plus lourde' in t and '+10 kg en 3 mois' in t); await pg.click('[data-a=pgMode][data-v="1rm"]'); ck('retour au 1RM', '1RM estimé actuel' in await J("document.querySelector('#view').innerText"))
    await J("(ses(700,'presse',[[100,15]]),UI.pgPer=91,voir('presse'))"); ck('période vide', 'Pas de séance avec cet exercice sur cette période' in await J("document.querySelector('#view').innerText"))
    h=await J("Math.min(...[...document.querySelectorAll('.pgseg button,.recb')].map(x=>x.getBoundingClientRect().height))"); ck(f'zones tactiles {h}', h>=38); ck('320 px : périodes', await fits(pg))
    # fiche → courbe, recherche
    await J("(UI.pgPer=0,UI.tab='home',render(),A.exInfo({dataset:{v:'planche'}}))"); await pg.click('.exm [data-a=exCurve]'); ck('fiche → ma courbe', await J("UI.tab==='suivi'&&UI.suiviEx==='planche'&&!!document.querySelector('[data-c=pg]')"))
    # beaucoup de points : ligne lisible, dernier point visible
    await J("(raz(),Array.from({length:60},(_,i)=>ses(180-i*3,'squat_barre',[[40+i/2,14]])),voir('squat_barre'))"); ck('60 points : un seul rond', await J("document.querySelectorAll('.chart circle[r=\"4\"]').length===1&&document.querySelectorAll('.chart [data-a=pt]').length===60"))
    ms=await J("(()=>{raz();for(let k=900;k>0;k-=2)['squat_barre','dc_barre','presse','planche','tractions'].forEach(e=>ses0(k,e));sortSessions(P());const t=performance.now();for(let i=0;i<5;i++)voir();return (performance.now()-t)/5})()".replace('raz();','raz();const ses0=(k,ex)=>{const d=addDaysISO(todayISO(),-k);P().sessions.push({id:uid(),d,start:Date.parse(d),name:"S",min:50,exercises:[{ex,role:"main",presc:{},sets:[1,2,3].map(()=>({type:"work",done:true,kg:ex==="planche"||ex==="tractions"?null:50,reps:15,rpe:6}))}]})};')); print('ms',ms); ck('rapide avec 2250 séances', ms<400)
    # bilan
    rec="(()=>{const s=P().sessions.slice(-1)[0];return sessProgress(s,P()).map(r=>r.t.replace(/<[^>]*>|/g,'').replace(/\\u00a0/g,' '))})()"
    ck('première fois : rien', await J("(raz(),ses(5,'squat_barre',[[40,14]]))&&"+rec)==[])
    ck('plus lourd', await J("ses(3,'squat_barre',[[42.5,14]])&&"+rec)==['40 kg × 14 → 42,5 kg × 14'])
    ck('plus de reps', await J("ses(2,'squat_barre',[[42.5,16,5]])&&"+rec)==['42,5 kg × 14 → 16 reps'])
    ck('moins ou pareil : rien', await J("ses(1,'squat_barre',[[42.5,15]])&&"+rec)==[] )
    ck('forcé au-delà de la consigne : rien', await J("ses(0,'squat_barre',[[60,14,9]])&&"+rec)==[])
    r=await J("(raz(),ses(5,'squat_barre',[[60,5,8]],{presc:{rpe:8}}),(s=>[sessRecords(s,P()).length,sessProgress(s,P()).length])(ses(3,'squat_barre',[[70,5,8]],{presc:{rpe:8}})))"); ck('record de 1RM : pas de doublon', r==[1,0])
    t=await J("(raz(),ses(5,'squat_barre',[[40,14]]),A.viewSession({dataset:{v:ses(3,'squat_barre',[[45,14]]).id}}),document.querySelector('#modal').innerText)"); ck('dans le bilan', 'Tu as progressé' in t); ck('320 px : bilan', await fits(pg)); await pg.screenshot(path='shots/v316c.png')
    # semaine légère : pas de pourcentage orange dans le bilan
    r=await J("""(()=>{const p=sim('hypertrophie',2,'',15);p.program.createdAt=addDaysISO(todayISO(),-60);const f=i=>recapHTML(p.sessions[i],p),dl=p.program.plan.findIndex(w=>w.deload);const a=f(dl*3),b=f(dl*3+3),c=f(3);p.sessions[3].light=true;return [dl,a,b,c,f(3)].map(x=>typeof x==='number'?x:(x.match(/Même séance[^]*?<\\/div>/)||[''])[0].replace(/<[^>]*>/g,''))})()"""); print(r)
    ck('semaine légère', 'C’est une semaine légère : en faire moins, c’est prévu.' in r[1] and 'C’était une semaine légère' in r[2] and '%' in r[3] and 'C’est une séance allégée' in r[4] and not any('%' in x for x in (r[1],r[2],r[4])))
    ck('données : rien d’ajouté', await J("raz(),ses(1,'squat_barre',[[40,14]]),Object.keys(P().sessions[0].exercises[0]).sort().join()")=='ex,presc,role,sets')
    print('ERREURS',errs); await b.close()
    if errs: raise SystemExit(1)
asyncio.run(main())
