import asyncio
from datetime import datetime
from playwright.async_api import async_playwright
# v3.24 : objectif personnel avec barre de progression ; messages en haut de l’écran pendant la séance
FILL="""(n)=>{const p=P();p.info.bw=75;DB.lastBackup=Date.now();p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2,weekdays:[0,2,4]});
 for(let i=0;i<n;i++){const d=addDaysISO(todayISO(),-3*(n-i)),kg=50+i*2.5;p.sessions.push({id:'s'+i,d,start:Date.parse(d+'T18:00'),end:Date.parse(d+'T18:50'),name:'Full body A',min:50,srpe:6,exercises:[{ex:'dc_barre',role:'main',presc:{rpe:8},sets:[{type:'work',done:true,kg,reps:8,rpe:8}]},{ex:'planche',role:'core',presc:{unit:'s',rpe:7},sets:[{type:'work',done:true,kg:null,reps:30+i,rpe:7}]},{ex:'tractions',role:'sec',presc:{rpe:8},sets:[{type:'work',done:true,kg:null,reps:5,rpe:8}]}]});pushE1(p,'dc_barre',e1rm(kg,8,8),'seance',d)}
 sortSessions(p);save();UI.tab='home';render()}"""
SESS="""(L)=>{const p=P();closeModal();DB.draft={id:uid(),d:todayISO(),start:Date.now(),name:'T',week:1,ti:0,notes:'',exercises:L.map(([ex,kg,reps,rpe,bw])=>({ex,role:'main',...(bw?{bwMode:bw}:{}),presc:{sets:2,rest:90,rpe:8,rTarget:reps,rMin:reps,rMax:reps,kg,...(EX[ex].timed?{unit:'s'}:{})},sets:[{type:'work',kg,reps,trep:reps,rpe,rpeSet:true,done:false},{type:'work',kg,reps,trep:reps,rpe,rpeSet:true,done:false}]}))};UI.sessionOpen=true;renderSession()}"""
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def phone(day='2027-01-20',w=390,h=844,theme='dark'):
      cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris',locale='fr-FR'); pg=await cx.new_page(); pg.set_default_timeout(9000); pg.on('pageerror',lambda e:errs.append('JS '+str(e)))
      await pg.clock.set_fixed_time(datetime.fromisoformat(day+'T12:00:00+01:00')); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300); await pg.evaluate(f"(DB.settings.theme='{theme}',save(),render())"); return pg
    over=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet,#session')].map(x=>x.scrollWidth))<=innerWidth")
    small=lambda pg,sel: pg.evaluate("s=>[...document.querySelectorAll(s)].filter(x=>x.offsetParent&&x.getBoundingClientRect().height<38).map(x=>x.textContent)",sel)
    nb=lambda t:t.replace('\u00a0',' ').replace('\u202f',' ')

    # === messages en haut pendant la séance : aucun bouton de saisie caché
    a=await phone(); J=a.evaluate; await J(FILL,1); ck('pas de proposition avant 3 séances', await a.locator('#objAsk').count()==0)
    await a.click('[data-a=startSession]'); await a.wait_for_timeout(200); q="(()=>{const t=document.querySelector('#toast'),r=t.getBoundingClientRect(),hit=[...document.querySelectorAll('#session button:not(.figb),#session input,#session select')].filter(x=>{const b=x.getBoundingClientRect();return b.width&&b.bottom>r.top&&b.top<r.bottom&&b.right>r.left&&b.left<r.right&&!x.closest('.shead')}).map(x=>x.dataset.a||x.dataset.k||x.textContent);return [t.classList.contains('on'),Math.round(r.top),Math.round(r.height),hit,r.left>=0&&r.right<=innerWidth]})()"
    r=await J(q); print(r); ck('message en haut, sur une ligne', r[0] and r[1]<260 and r[2]<50 and r[4]); ck('aucune zone de saisie cachée', not [x for x in r[3] if x in ('stepSet','kg','reps','rpe','setDone')]); await a.screenshot(path='shots/v324a.png')
    await J("toast('Un message bien plus long, par exemple quand la mémoire du téléphone est presque pleine')"); r=await J(q); ck('message long', r[4] and r[1]<260)
    await J("(finishSession(),toast('Essai'))"); r=await J(q); ck('fenêtre ouverte : en bas comme avant', r[1]>600); await J("(closeModal(),DB.draft=null,UI.sessionOpen=false,save(),render(),toast('Programme créé'))"); r=await J(q); ck('hors séance : en bas comme avant', r[1]>600 and r[2]<50)
    for w,h in ((320,568),(390,844)):
      e=await phone(w=w,h=h); await e.evaluate("DB.settings.big=true"); await e.evaluate(SESS,[['dc_barre',60,8,8]]); await e.evaluate("toast('Chrono lancé — bonne séance !')"); r=await e.evaluate(q); ck(f'grand format {w}', r[1]<200 and not [x for x in r[3] if x in ('kg','reps','bigOk')])

    # === proposition, puis création
    c=await phone(); J=c.evaluate; await J(FILL,8); ck('proposition', 'Un objectif en tête' in await c.inner_text('#objAsk')); await c.click('#objAsk [data-a=objNew]'); t=await c.inner_text('#modal'); print(t.replace('\n',' | ')); ck('exercices les plus faits', 'Développé couché' in t and 'Planche' in t and 'Tractions' in t)
    await c.click('#modal [data-v=dc_barre]'); best=await J("objVal(P(),{ex:'dc_barre',kg:1,n:1})"); t=nb(await c.inner_text('#modal')); print(best,t.replace('\n',' | ')); ck('meilleur affiché', str(best).replace('.',',') in t); ck('bouton coupé sans poids', await c.is_disabled('#objGo'))
    s=await J("objSug()"); ck('suggestions au-dessus et faisables', len(s)>=2 and all(best<x<=best*1.2 and (x*10)%25==0 for x in s)); await c.fill('#objKg','60'); ck('déjà atteint : refusé', await c.is_disabled('#objGo') and 'déjà là' in await c.inner_text('#objH'))
    await c.fill('#objKg','130'); t=nb(await c.inner_text('#objH')); print(t); ck('grand pas : une étape proposée', 'étape' in t and not await c.is_disabled('#objGo')); ck('largeur', await over(c)); ck('zones tactiles', not await small(c,'#modal button')); await c.wait_for_timeout(200); await c.screenshot(path='shots/v324b.png')
    await c.fill('#objKg','95,5'); ck('virgule', not await c.is_disabled('#objGo')); await c.fill('#objKg','100'); await c.click('#objGo'); t=nb(await c.inner_text('#objHome')); print(t.replace('\n',' | ')); ck('carte d’accueil', 'Développé couché' in t and '100 kg' in t and 'encore' in t); ck('départ noté', await J("P().objs[0].from")==best and await J("objPct(P().objs[0],objVal(P(),P().objs[0]))")==0)
    # reps, secondes, plusieurs reps
    await c.click('#objHome [data-a=objNew]'); ck('pas deux fois le même', await c.locator('#modal [data-v=dc_barre]').count()==0); await c.click('#modal [data-v=planche]'); ck('secondes', 'Secondes' in await c.inner_text('#modal')); await c.click('#objS button >> nth=0'); await c.click('#objGo')
    await c.click('#objHome [data-a=objNew]'); await c.click('#modal [data-v=tractions]'); await c.fill('#objN','8'); await c.click('#objGo'); ck('3 au plus', await c.locator('#objHome .objr').count()==3 and await c.locator('#objHome [data-a=objNew]').count()==0)
    ck('largeur accueil', await over(c)); await c.evaluate("scrollTo(0,document.querySelector('#objHome').offsetTop-76)"); await c.wait_for_timeout(2700); await c.screenshot(path='shots/v324c.png'); await J("objForm('squat_barre')"); ck('4e refusé', not await J("document.querySelector('#modal').classList.contains('open')"))

    # === une séance fait avancer, puis réussir
    await J(SESS,[['dc_barre',72.5,8,8],['planche',None,38,7],['tractions',None,9,8,'assist']]); await J("(()=>{DB.draft.exercises.forEach((e,i)=>e.sets.forEach((x,k)=>{setDone(i,k);stopTimer()}));finishSession();UI.fin.srpe=6;finSave()})()"); t=nb(await c.inner_text('#modal')); ck('le bilan montre l’avancée', await c.locator('.objup').count()==2 and 'encore' in await c.inner_text('.objup >> nth=0')); await c.wait_for_timeout(300); await c.screenshot(path='shots/v324d.png')
    ck('aide exclue', await J("!P().objs.find(o=>o.ex==='tractions').done")); v=await J("[objPct(P().objs[0],objVal(P(),P().objs[0])),objVal(P(),P().objs[0])]"); print(v); ck('la barre avance', 0<v[0]<100)
    await J(SESS,[['tractions',None,8,9]]); await J("(setDone(0,0),stopTimer())"); ck('annoncé tout de suite', 'Objectif réussi' in await c.inner_text('#toast')); ck('série annulée : pas encore réussi', await J("(setDone(0,0),save(),!P().objs.find(o=>o.ex==='tractions').done)")); await J("(setDone(0,0),stopTimer())"); await J("(finishSession(),UI.fin.srpe=6,finSave())"); ck('dans le bilan', 'Objectif réussi' in await c.inner_text('#objWin')); await c.wait_for_timeout(700); await c.screenshot(path='shots/v324e.png'); ck('trophée', 'Premier objectif' in await c.inner_text('#modal') and await J("trophyOn(P()).some(x=>x.k==='but1')")); await J("closeModal()")
    t=await c.inner_text('#objHome'); ck('réussi sur l’accueil', 'Réussi le' in t); await c.click('#objHome .objr >> nth=0'); await c.click('#modal [data-a=objNext]'); ck('viser plus haut', 'Tractions' in await c.inner_text('#modal')); await J("closeModal()"); ck('rangé', 'Réussi' not in await c.inner_text('#objHome'))
    await J("(UI.tab='suivi',UI.suivi='prog',render())"); t=await c.inner_text('#objSuivi'); ck('gardé dans Suivi', 'Réussis (1)' in t)
    ck('supprimer la séance ne retire pas la réussite', await J("(()=>{const p=P();p.sessions=p.sessions.filter(s=>!(s.d===todayISO()&&s.exercises[0].ex==='tractions'));save();return p.objs.find(o=>o.ex==='tractions').done===todayISO()&&trophyOn(p).some(x=>x.k==='but1')})()"))
    ck('bilan du mois', await J("rcTrophies(P(),'2027-01').some(x=>x.k==='but1')&&!rcTrophies(P(),'2026-12').some(x=>x.k==='but1')"))
    # 1 rep : le 1RM estimé suffit ; plusieurs reps : il faut la série
    ck('1 rep : 1RM estimé', await J("(()=>{const p=P();pushE1(p,'dc_barre',100,'seance');save();return !!p.objs[0].done})()")); ck('5 reps : « à ta portée » sans être réussi', await J("(()=>{const p=P();p.objs.push({id:'z',ex:'dc_barre',kg:85,n:5,from:70,d:todayISO()});save();const o=p.objs.find(x=>x.id==='z');return !o.done&&objNear(o,objVal(p,o))&&objRow(p,o).includes('à ta portée')})()"))
    ck('5 reps : réussi avec la série', await J("(()=>{const p=P();p.sessions.push({id:'y',d:todayISO(),name:'x',min:30,exercises:[{ex:'dc_barre',presc:{},sets:[{type:'work',done:true,kg:85,reps:5,rpe:9}]}]});save();return !!p.objs.find(x=>x.id==='z').done})()"))
    ck('la barre ne recule pas', await J("(()=>{const p=P(),o={ex:'dc_barre',kg:120,n:1,from:90,d:todayISO()},a=objPct(o,objVal(p,o));pushE1(p,'dc_barre',60,'seance');return objPct(o,objVal(p,o))===a&&a>0})()"))
    # fiche, modifier, supprimer, recherche, masquer
    await J("(closeModal(),A.exInfo({dataset:{v:'planche'}}))"); ck('dans la fiche', 'Mon objectif' in await c.inner_text('#modal')); await c.click('#modal [data-a=objOpen]'); await c.click('#modal [data-a=objEdit]'); await c.fill('#objN','90'); await c.click('#objGo'); ck('modifié', await J("P().objs.find(o=>o.ex==='planche').n")==90)
    await J("objOpen(P().objs.find(o=>o.ex==='planche').id)"); await c.wait_for_timeout(200); await c.screenshot(path='shots/v324f.png'); await c.click('#modal [data-a=objDel]'); await c.click('#modal .btn.danger, #modal .btn.primary'); ck('supprimé', await J("!P().objs.some(o=>o.ex==='planche')"))
    ck('recherche', await J("findRows('objectif').includes('Mon objectif personnel')")); ck('masquable', await J("(()=>{DB.settings.homeHide=['objs'];const h=objCard(P());DB.settings.homeHide=[];return h===''})()"))
    ck('exercices proposés valides', await J("Object.values(EX).every(e=>{const k=objKind(e,P());if(!k)return true;const o={ex:e.id,n:k==='k'?5:60,...(k==='k'?{kg:40}:{})};const t=objRow(P(),{...o,id:'q',d:todayISO()});return !/undefined|NaN/.test(t)})"))
    ck('fiches de tous les exercices', await J("Object.keys(EX).every(id=>!/undefined|NaN/.test(exInfoHTML(id)))"))
    d=await phone(); await d.evaluate(FILL,4); await d.click('#objAsk [data-a=objNo]'); await d.reload(); await d.wait_for_timeout(300); ck('« non merci » retenu', await d.locator('#objAsk').count()==0)
    ck('mois en bref d’abord', await (await phone('2027-01-03')).evaluate("("+FILL+")(4),document.querySelector('.rcard')&&!document.querySelector('#objAsk')"))
    n=await phone(); await n.evaluate("(()=>{const p=P();p.objs=[{id:'a',ex:'dc_barre',kg:60,n:1,from:0,d:todayISO()}];save();render()})()"); ck('sans repère', 'Commence par une séance' in await n.inner_text('#objHome')); await n.evaluate("(pushE1(P(),'dc_barre',50,'seance'),save(),render())"); ck('départ noté tout seul', await n.evaluate("P().objs[0].from===50"))
    # chaque résultat de la recherche ouvre quelque chose, depuis l’accueil ; et un fichier de coaché peut être choisi
    r=await n.evaluate("(()=>{const bad=[];for(let i=0;i<FIND.length;i++){closeModal();UI.tab='home';UI.tool=null;render();try{A.findGo({dataset:{v:String(i)}})}catch(e){bad.push(FIND[i].t+' : '+e.message)}}return bad})()"); print(r); ck('recherche : aucun résultat en panne', r==[])
    await n.evaluate("(closeModal(),UI.tab='home',render())")
    async with n.expect_file_chooser() as fc: await n.evaluate("A.findGo({dataset:{v:String(FIND.findIndex(f=>f.go[0]==='importPick'))}})")
    ck('fichier reçu : le choix s’ouvre', bool(await fc.value))
    ck('Tabata : plus de « null s »', await n.evaluate("!expressItemText({ex:'planche',reps:null,unit:'s'}).dose.includes('null')&&expressItemText({ex:'planche',reps:30,unit:'s'}).dose==='30 s'")); ck('disques : poids absurde', await n.evaluate("(UI.plateKg='999999',toolPlates().includes('Vérifie le poids'))&&(UI.plateKg='100',toolPlates().includes('Par côté'))"))
    # 320 px, clair
    e=await phone(w=320,h=640,theme='light'); K=e.evaluate; await K(FILL,8); await K("(()=>{const p=P();p.objs=[{id:'a',ex:'dc_barre',kg:100,n:5,from:60,d:todayISO()},{id:'b',ex:'dc_incline_h',kg:30,n:8,from:20,d:todayISO()},{id:'c',ex:'tractions',n:12,from:5,d:todayISO()}];save();render();scrollTo(0,document.querySelector('#objHome').offsetTop-70)})()"); ck('320 px', await over(e)); await e.wait_for_timeout(200); await e.screenshot(path='shots/v324g.png')
    await K("(P().objs.length=1,objForm('dc_incline_h'),A.objN({dataset:{v:'8'}}))"); await e.fill('#objKg','45'); ck('320 px choix', await over(e)); await e.wait_for_timeout(200); await e.screenshot(path='shots/v324h.png')
    await b.close(); print('ERR' if errs else 'TOUT OK',errs)
    if errs: raise SystemExit(1)
asyncio.run(main())
