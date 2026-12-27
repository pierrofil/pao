import asyncio
from playwright.async_api import async_playwright
# v3.14 : record annoncé dès la série validée (même règle que le bilan), mes séries dans la fiche d’un exercice
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def new(w=390):
      pg=await (await b.new_context(viewport={'width':w,'height':844},timezone_id='Europe/Paris',has_touch=True,is_mobile=True)).new_page()
      pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(200)
      await pg.evaluate("""()=>{window.ses=(ago,ex,sets,o)=>{const d=addDaysISO(todayISO(),-ago),p=P(),s={id:uid(),d,start:Date.parse(d+'T17:00'),end:Date.parse(d+'T18:00'),name:'S',min:60,srpe:6,exercises:[{ex,role:'main',presc:(o||{}).presc||{rpe:8},sets:sets.map(([kg,reps,rpe,type])=>({type:type||'work',done:true,kg,reps,rpe:rpe===undefined?8:rpe}))}],...(o||{}).s};p.sessions.push(s);sortSessions(p);replayE1(p,[ex]);return s};
        window.go=(ids,o)=>{closeModal();const p=P();DB.draft={id:uid(),d:todayISO(),start:Date.now(),name:'T',week:1,notes:'',exercises:ids.map(ex=>({ex,role:'main',presc:{sets:3,rest:90,rpe:8,rTarget:8,...(o||{})},sets:[1,2,3].map(()=>({type:'work',kg:80,reps:8,trep:8,rpe:8,done:false}))}))};UI.sessionOpen=true;renderSession()};
        window.put=(ei,si,kg,reps,rpe)=>{Object.assign(DB.draft.exercises[ei].sets[si],{kg,reps,trep:reps,rpe});$('#toast').textContent='';setDone(ei,si);return $('#toast').textContent};
        P().info.bw=75;DB.lastBackup=Date.now();save()}"""); return pg
    fits=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet,#session')].map(x=>x.scrollWidth))<=innerWidth")
    pg=await new(320); J=pg.evaluate
    # --- record en direct
    await J("(ses(9,'squat_barre',[[100,5],[100,5]]),ses(4,'squat_barre',[[102.5,5]]),save(),go(['squat_barre','dc_barre']))")
    t=await J("put(0,0,100,5,8)"); ck('pas de record : rien', 'Record' not in t and await pg.locator('.recl').count()==0)
    t=await J("put(0,1,107.5,5,8)"); ck('record annoncé', t=='🏆 Record : Squat arrière (barre) !'); ck('ligne sous la bonne série', await J("document.querySelector('.recl').previousElementSibling.querySelector('[data-a=setDone]').dataset.v")=='0.1')
    await pg.wait_for_timeout(500); r=await J("(()=>{const r=document.querySelector('.recl').getBoundingClientRect();return [r.top,r.bottom,innerHeight]})()"); ck('visible à l’écran', r[0]>60 and r[1]<r[2]-60); ck('320 px : séance', await fits(pg)); await pg.screenshot(path='shots/v314a.png')
    live=await J("(x=>[x.v,x.old])(liveRec(DB.draft.exercises[0]))")
    await J("setDone(0,1)"); ck('série dévalidée : la ligne part', await pg.locator('.recl').count()==0); await J("setDone(0,1)")
    t=await J("put(0,2,110,5,8)"); ck('une seule annonce par exercice, ligne à jour', 'Record' not in t and await J("document.querySelector('.recl,.rect')!==null") and '🏆 record' in await pg.inner_text('#session .exc.mini'))
    t=await J("put(1,0,60,8,8)"); ck('exercice jamais fait : pas de record', 'Record' not in t and await pg.locator('.recl').count()==0)
    await J("(finishSession(),finSave())"); t=await pg.inner_text('#modal'); ck('bilan identique', 'Records de la séance' in t and await J("(()=>{const s=P().sessions.slice(-1)[0],r=sessRecords(s,P());return r.length===1&&r[0].ex==='squat_barre'})()"))
    # même règle que le bilan, sur 300 séries au hasard, avec tests, haltères, poids du corps, tempo
    bad=await J("""(()=>{let bad=0,n=0,rec=0,x=7;const R=()=>(x=x*16807%2147483647)/2147483647,ids=['squat_barre','tractions','dc_halteres','bulgare'].filter(i=>EX[i]);pushE1(P(),'bulgare',30,'test');
      for(let k=60;k>0;k-=3)ids.forEach(i=>ses(k,i,[[i==='tractions'?null:20+Math.round(R()*30)*2.5,3+Math.floor(R()*12),6+Math.floor(R()*5)]]));
      for(let t=0;t<25;t++){go(ids);const base=JSON.stringify(P().e1rm);ids.forEach((id,ei)=>[0,1,2].forEach(si=>{put(ei,si,id==='tractions'?(R()>.6?10:null):20+Math.round(R()*36)*2.5,2+Math.floor(R()*12),6+Math.floor(R()*9)/2);n++;const l=liveRec(DB.draft.exercises[ei]),m=sessRecords(DB.draft,P()).find(r=>r.ex===id);if(!!l!==!!m||l&&(Math.abs(l.v-m.v)>1e-6||Math.abs(l.old-m.old)>1e-6||l.si<0))bad++;if(l)rec++}));P().e1rm=JSON.parse(base)}DB.draft=null;UI.sessionOpen=false;stopTimer();renderSession();return [bad,n,rec]})()""")
    print(bad); ck('direct = bilan', bad[0]==0 and bad[1]==300 and bad[2]>10)
    ms=await J("(()=>{const p=P();for(let k=900;k>100;k-=2)ses(k,'dc_barre',[[60,8],[60,8],[60,8]]);go(['dc_barre','squat_barre']);const t=performance.now();for(let i=0;i<10;i++)renderSession();return (performance.now()-t)/10})()"); print('ms par affichage',ms); ck('rapide avec 480 séances', ms<60)
    # --- mes séries
    pg=await new(320); J=pg.evaluate; sheet="id=>{closeModal();A.exInfo({dataset:{v:id}});const m=document.querySelector('.exm');return m?m.innerText.replace(/\\u00a0|\\u202f/g,' '):''}"
    ck('jamais fait : fiche comme avant', await J(sheet,'squat_barre')=='' )
    await J("(ses(400,'squat_barre',[[60,12,7]]),ses(20,'squat_barre',[[20,10,null,'warm'],[90,8,9],[95,6,9],[200,1,9,'drop']]),ses(10,'squat_barre',[[90,8,8]]),ses(8,'squat_barre',[[300,3]],{s:{express:{fmt:'emom'}}}),ses(6,'squat_barre',[[80,9]]),ses(3,'squat_barre',[[100,3,8]]),ses(2,'squat_barre',[[70,5,6]]))")
    t=await J(sheet,'squat_barre'); print(t); L=t.split('Tes dernières')[0]
    ck('meilleures séries', all(x in L for x in ('3 reps et +\t100 kg × 3','5 reps et +\t95 kg × 6','8 reps et +\t90 kg × 8','12 reps et +\t60 kg × 12')) and '1 rep et +' not in L); ck('ni échauffement, ni dégressif, ni WOD', '200' not in L and '300' not in t and '20 kg' not in t); ck('égalité : la plus récente', await J("fdate(addDaysISO(todayISO(),-10))") in L)
    ck('année si ancienne', await J("addDaysISO(todayISO(),-400).slice(0,4)") in L); ck('3 dernières, le reste plié', await pg.locator('.exm>.exh').count()==3 and 'Voir plus ancien (3)' in t); ck('320 px : fiche', await fits(pg)); await pg.screenshot(path='shots/v314b.png')
    await pg.click('.exm [data-a=exCurve]'); ck('courbe du bon exercice', await J("UI.tab==='suivi'&&UI.suiviEx==='squat_barre'") and await pg.locator('#modal.open').count()==0)
    await pg.click('.recb >> text=Squat arrière'); ck('record → fiche', await pg.locator('.exm').count()==1)
    await J("(ses(5,'tractions',[[null,9],[null,7]]),ses(4,'tractions',[[10,4]]),ses(5,'planche',[[null,45,7]],{presc:{unit:'s'}}))"); t=await J(sheet,'tractions'); ck('poids du corps et lest', '9 reps' in t and '+10 kg × 4' in t); t=await J(sheet,'planche'); ck('temps', '45 s' in t and 'reps et +' not in t)
    await J("go(['squat_barre'])"); await J(sheet,'squat_barre'); ck('en séance : pas de bouton qui fait quitter', await pg.locator('.exm [data-a=exCurve]').count()==0); await J("closeModal()"); ck('la séance est toujours là', await J("UI.sessionOpen&&!!DB.draft"))
    print('ERREURS',errs); await b.close()
    if errs: raise SystemExit(1)
asyncio.run(main())
