import asyncio,json,re
from playwright.async_api import async_playwright
# v3.10 : iPhone (installer, sauvegarder, restaurer), comparaison juste, séances enregistrées plus légères
IP='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1'
AN='Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36'
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def new(ua=None,app=False,w=390):
      cx=await b.new_context(viewport={'width':w,'height':844},timezone_id='Europe/Paris',has_touch=True,is_mobile=True,**({'user_agent':ua} if ua else {}))
      if app: await cx.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true})")
      pg=await cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(250); return pg
    home=lambda pg: pg.inner_text('#view')
    # --- iPhone
    pg=await new(AN); ck('Android : pas de carte iPhone', 'écran d’accueil' not in await home(pg))
    pg=await new(IP,w=320); J=pg.evaluate; h=await home(pg); ck('iPhone, première ouverture : installer d’abord', 'D’abord, installe PAO' in h and '7 jours' in h and 'Sauvegarder' not in h); await pg.screenshot(path='shots/v310a.png'); ck('320 px', await J("document.documentElement.scrollWidth")==320)
    await J("(()=>{const p=P();p.program=generateProgram(p,{...defaultWiz(),goal:'force',days:3,level:2});p.sessions.push({id:'a',d:todayISO(),end:Date.now(),name:'A',min:50,srpe:7,exercises:[]});save();render()})()")
    h=await home(pg); ck('avec des séances : sauvegarder puis installer', 'Protège tes séances' in h and 'elle démarre vide' in h); ck('pas deux cartes de sauvegarde', await pg.locator('#view [data-a=exportAll]').count()==1); await pg.screenshot(path='shots/v310b.png')
    await J("(()=>{download=(n,o)=>{window.bk=JSON.stringify(o)}})()"); await pg.click('#view [data-a=exportAll]'); ck('étape cochée', '✓ Sauvegardé' in await home(pg)); bk=await J("bk")
    await pg.click('[data-a=iosLater]'); ck('plus tard', 'Protège' not in await home(pg)); await J("DB.settings.iosSnooze=Date.now()-1;render()"); ck('revient après 7 jours', 'Protège' in await home(pg))
    pg=await new(IP,True); J=pg.evaluate; ck('appli installée vide : restaurer', 'Restaurer ma sauvegarde' in await home(pg)); await pg.screenshot(path='shots/v310c.png')
    async with pg.expect_file_chooser() as fc: await pg.click('[data-a=iosRestore]')
    await (await fc.value).set_files({'name':'PAO.json','mimeType':'application/json','buffer':bk.encode()}); await pg.click('[data-a=confirmOk]'); ck('restaurée', await J("P().sessions.length===1&&!!P().program") and 'Restaurer' not in await home(pg) and 'Protège' not in await home(pg))
    pg=await new(IP,True); await pg.click('[data-a=iosNew]'); ck('débutant : carte enlevée', 'Restaurer' not in await home(pg))
    # --- comparer
    pg=await new(); J=pg.evaluate
    await J("""()=>{window.seed=(from,step,car)=>{const p=P();p.sessions=[];p.cardio=[];for(let k=from;k>=0;k-=step){const d=addDaysISO(todayISO(),-k);p.sessions.push({id:uid(),d,end:Date.parse(d+'T18:00'),name:'A',min:60,srpe:7,exercises:[{ex:'squat_barre',role:'main',presc:{},sets:[1,2,3].map(()=>({type:'work',done:true,kg:100,reps:5,rpe:8}))}]})}
      for(let k=car||-1;k>=0;k-=3)p.cardio.push({id:uid(),d:addDaysISO(todayISO(),-k),type:'course',min:40,dist:7,rpe:5});UI.tab='suivi';UI.suivi='comp';UI.cmp=null;render();return document.querySelector('#view').innerText}}""")
    t=await J("seed(31,2)"); ck('32 jours : 16 contre 16', '16 jours à 16 jours' in t and re.search(r'Séances muscu\s+8\s+8\s+0',t)); await pg.screenshot(path='shots/v310d.png')
    ck('8 sem. demandées : même coupe', await J("(A.cmpP({dataset:{v:'56'}}),UI.cmp.p===56&&UI.cmp.len===16)"))
    t=await J("seed(80,2)"); ck('historique complet : comme avant', 'jours à' not in t and 'trompeur' not in t and await J("UI.cmp.len")==28)
    t=await J("seed(9,2)"); ck('10 jours : pas de %', 'trompeur' in t and '%' not in t.split('Entraînement')[1])
    t=await J("seed(20,2,90)"); ck('muscu récente, course ancienne', 'séance de muscu' in t and re.search(r'Course \(km\)[^\n]*%',t) and not re.search(r'Tonnage[^\n]*%',t))
    await J("(()=>{UI.cmp={p:0,a1:addDaysISO(todayISO(),-60),a2:addDaysISO(todayISO(),-31),b1:addDaysISO(todayISO(),-30),b2:todayISO()};seed.x=1;render()})()"); ck('dates choisies gardées', await J("UI.cmp.a1===addDaysISO(todayISO(),-60)"))
    ck('aucune séance', 'Aucune séance' in await J("seed(-1,1)"))
    # --- séances allégées : mêmes résultats avant et après
    r=await J("""()=>{const p=P();p.sessions=[];p.cardio=[];p.info.bw=75;p.maxR={tractions:{n:6,d:todayISO()}};p.tempoHyp=1;pushE1(p,'squat_barre',110,'test');p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:4,level:2,weekdays:[0,1,3,4]});
      for(let k=60;k>=2;k-=2){const pr=p.program;if(pr.progress.week>pr.weeks)break;DB.draft=buildSession(pr.progress.idx);const s=DB.draft;s.d=addDaysISO(todayISO(),-k);s.exercises.forEach((e,ei)=>{for(let si=0;si<e.sets.length;si++){const x=e.sets[si];if(x.kg==null&&!isBW(EX[e.ex]))x.kg=20+ei;x.reps=Math.max(1,(x.reps||8)-(k+si)%3%2);if(k%6===0&&si===1)x.kind='F';setDone(ei,si);if(k%4===0&&ei===0&&si===0){e.tempo='3-1-1-0'}}if(k%4===0&&ei===0)e.sets[e.sets.length-1].tempo=''});
        s.start=Date.parse(s.d+'T18:00');delete s.lastAt;delete s.lastEl;s.end=s.start+36e5;s.min=60;s.srpe=7;updateE1FromSession(p,s);p.sessions.push(s);advanceProg(pr)}DB.draft=null;stopTimer();closeModal();
      const strip=h=>h.replace(/id="[^"]*"/g,''),snap=()=>{const q=P(),keep=JSON.stringify([q.e1rm,q.best]);const o={rec:q.sessions.map(s=>strip(recapHTML(s,q))),next:q.program.templates.map((_,i)=>{const s=buildSession(i);return JSON.stringify([s.exercises])}),tut:q.sessions.map(s=>JSON.stringify(sessTUT(s))),vol:JSON.stringify(loggedVolume(q.sessions,'2000-01-01','2100-01-01')),fat:Object.keys(recoveryState(q)).length,cmp:JSON.stringify(periodStats(q,'2000-01-01','2100-01-01')),max:curMax(q,'tractions'),tro:JSON.stringify(trophyOn(q).map(x=>x.k)),stall:JSON.stringify(stallCheck(q))};
        replayE1(q,Object.keys(EX));o.replay=JSON.stringify([q.e1rm,q.best]);[q.e1rm,q.best]=JSON.parse(keep);UI.cmp=null;UI.svLast=null;for(const v of ['prog','hist','comp','muscles','cal','load']){UI.tab='suivi';UI.suivi=v;render();o['v_'+v]=strip(document.querySelector('#view').innerHTML)}return o};
      const saisi=()=>JSON.stringify(P().sessions.map(s=>[s.id,s.d,s.start,s.end,s.name,s.min,s.srpe,s.notes,s.exercises.map(e=>[e.ex,e.role,!!e.ss,setTempo(e),e.bwMode,e.bwkg,e.presc.rpe,e.presc.unit,e.sets.map(x=>[x.type,x.kg,x.reps,x.rpe,x.done,x.kind,setTempo(e,x)])])]));
      const n=JSON.stringify(P().sessions).length,A=snap(),a=saisi(),c=thinAll(),B=snap(),m=JSON.stringify(P().sessions).length;return {n:P().sessions.length,diff:Object.keys(A).filter(k=>JSON.stringify(A[k])!==JSON.stringify(B[k])),same:a===saisi(),gain:Math.round((1-m/n)*100),par:Math.round(m/P().sessions.length),av:Math.round(n/P().sessions.length),again:thinAll(),free:P().sessions.some(s=>s.exercises.some(e=>e.tempo&&e.sets.some(x=>x.tempo==='')))}}""")
    print(r); ck('mêmes écrans et mêmes calculs', r['n']>=25 and r['diff']==[]); ck('rien de saisi n’est perdu', r['same'] and r['free']); ck('au moins 25 % plus léger', r['gain']>=25); ck('stable la 2e fois', r['again']==0)
    # vraie fin de séance, puis correction depuis l’historique
    await J("(()=>{DB.draft=buildSession(0);UI.sessionOpen=true;renderSession();DB.draft.exercises.forEach((e,i)=>e.sets.forEach((x,j)=>setDone(i,j)));finishSession();UI.fin.srpe=7;finSave()})()"); ck('allégée dès l’enregistrement', await J("(()=>{const s=JSON.parse(localStorage.getItem(STORE_KEY)).profiles[DB.active].sessions.slice(-1)[0];return s.exercises.every(e=>!('open' in e)&&!('note' in e.presc)&&e.sets.every(x=>!('tkg' in x)))})()"))
    ck('correction toujours possible', await J("(()=>{closeModal();const s=P().sessions.slice(-1)[0];A.seOpen({dataset:{v:s.id}});return document.querySelectorAll('#modal input').length>5})()"))
    await J("(()=>{closeModal();P().sessions[0].exercises[0].open=true;save()})()"); await pg.reload(); await pg.wait_for_timeout(2000); ck('anciennes séances allégées au démarrage', await J("!('open' in JSON.parse(localStorage.getItem(STORE_KEY)).profiles[DB.active].sessions[0].exercises[0])"))
    print('ERREURS',errs); await b.close()
    if errs: raise SystemExit(1)
asyncio.run(main())
