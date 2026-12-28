import asyncio
from playwright.async_api import async_playwright
# v3.17 : Suivi en 4 onglets, disques sous la série en cours, trophées « Records » pour les charges et les reps
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def new(w=320,h=844,th='dark'):
      pg=await (await b.new_context(viewport={'width':w,'height':h},timezone_id='Europe/Paris',locale='fr-FR',has_touch=True,is_mobile=True,device_scale_factor=2)).new_page()
      pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(200)
      await pg.evaluate("""th=>{window.ses=(ago,ex,sets,o)=>{const d=addDaysISO(todayISO(),-ago),p=P(),s={id:uid(),d,start:Date.parse(d+'T17:00'),end:Date.parse(d+'T18:00'),name:'S',min:60,srpe:6,exercises:[{ex,role:'main',presc:(o||{}).presc||{rpe:6},sets:sets.map(([kg,reps,rpe,type])=>({type:type||'work',done:true,kg,reps,rpe:rpe===undefined?6:rpe})),...(o||{}).e}],...(o||{}).s};p.sessions.push(s);sortSessions(p);replayE1(p,[ex]);return s};
        window.raz=()=>{const p=P();p.sessions=[];p.e1rm={};p.best={};save()};
        window.go=(ids,o)=>{closeModal();const p=P();DB.draft={id:uid(),d:todayISO(),start:Date.now(),name:'T',week:1,notes:'',exercises:ids.map(ex=>({ex,role:'main',presc:{sets:3,rest:90,rpe:8,rTarget:8},sets:[1,2,3].map(()=>({type:'work',kg:62.5,reps:8,trep:8,rpe:8,done:false}))}))};UI.sessionOpen=true;renderSession()};
        window.rec=()=>{TOT_C={rev:(TOT_C.rev||0)+1};return troStats(P()).rec};
        DB.settings.theme=th;applyLook();P().info.bw=75;DB.lastBackup=Date.now();save()}""",th); return pg
    fits=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet,#session')].map(x=>x.scrollWidth))<=innerWidth")
    # --- Suivi : 4 onglets
    pg=await new(); J=pg.evaluate; await J("(ses(9,'squat_barre',[[60,5,8]]),ses(2,'squat_barre',[[62.5,5,8]]),save())"); await pg.click('nav [data-tab=suivi]')
    ck('4 onglets, 2 vues', await pg.locator('.sv4 button').count()==4 and await pg.locator('.svsub button').count()==2); ck('une seule ligne', await J("new Set([...document.querySelectorAll('.sv4 button')].map(x=>Math.round(x.getBoundingClientRect().top))).size===1"))
    ck('explication pour les habitués', 'Rien n’a disparu' in await pg.inner_text('#view')); await pg.screenshot(path='shots/v317a.png'); await pg.click('[data-a=svOK]'); ck('une seule fois', await pg.locator('.svtip').count()==0 and await J("JSON.parse(localStorage.getItem(STORE_KEY)).settings.sv4===1"))
    seen=set()
    for g in range(4):
      await pg.locator('.sv4 button').nth(g).click()
      for k in range(2):
        await pg.locator('.svsub button').nth(k).click(); v=await J("UI.suivi"); seen.add(v); ck(f'{v} : ouvert, onglet marqué, 320 px', await J(f"document.querySelectorAll('.sv4 .on').length===1&&document.querySelectorAll('.sv4 button')[{g}].classList.contains('on')&&document.querySelectorAll('.svsub button')[{k}].classList.contains('on')&&document.querySelectorAll('#view .card').length>0") and await fits(pg))
    ck('les 8 vues', seen=={'prog','comp','hist','cal','muscles','load','body','well'})
    await pg.locator('.sv4 button').nth(0).click(); ck('dernière vue retrouvée', await J("UI.suivi")=='comp'); ck('zones tactiles', await J("[...document.querySelectorAll('.sv4 button,.svsub button')].every(x=>{const r=x.getBoundingClientRect();return r.height>=38&&r.width>=38})"))
    await J("A.findSuivi({dataset:{v:'load'}})"); ck('recherche : ouvre la bonne vue', await J("document.querySelector('.svsub .on').textContent")=='Charge')
    await J("(DB.settings.flat=true,render())"); ck('tout déplier : 8 onglets comme avant', await pg.locator('.segw button').count()==8 and await pg.locator('.sv4').count()==0); await J("DB.settings.flat=false")
    ck('nouveau : pas d’explication', await J("(raz(),delete DB.settings.sv4,render(),!document.querySelector('.svtip'))"))
    # --- disques
    L="document.querySelector('.plq').innerText.replace(/[\\u00a0\\u202f]/g,' ').replace(/\\s+/g,' ').trim()"
    await J("go(['dc_barre','dc_halteres'])"); t=await J(L); print(t); ck('62,5 kg', t=='Par côté 20 + 1,25 (barre 20 kg)'); ck('320 px : séance', await fits(pg)); await pg.screenshot(path='shots/v317b.png')
    await pg.click('.steps [data-k=kg] >> nth=1'); t=await J(L); ck('suit le bouton +2,5', t.startswith('Par côté 20 + 2,5'))
    i=pg.locator('#session .srow.cur input[data-k=kg]'); await i.fill('140'); ck('suit la saisie, disques groupés', (await J(L)).startswith('Par côté 2 × 25 + 10')); await i.fill('20'); ck('barre seule', await J(L)=='Barre seule (20 kg)'); await i.fill('15'); ck('trop léger', 'Plus léger que ta barre de 20 kg' in await J(L)); await i.fill('63'); t=await J(L); ck('impossible : on le dit', '= 62,5 kg, il manque 0,5 kg' in t); await i.fill(''); ck('vide : rien', not await pg.locator('.plq').first.is_visible()); await i.blur()
    t=await J("(()=>{const p=P(),k=JSON.stringify(p.plates);p.plates.bar=15;p.plates.list=[10,5];DB.draft.exercises[0].sets[0].kg=65;renderSession();const t="+L+";p.plates=JSON.parse(k);return t})()"); print(t); ck('barre et disques du profil', t=='Par côté 2 × 10 + 5 (barre 15 kg)')
    ck('calcul exact sur 200 charges', await J("Array.from({length:200},(_,i)=>20+i*2.5).every(k=>{const r=platesFor(k,P());return r.ok&&Math.abs(20+2*r.side.reduce((a,b)=>a+b,0)-k)<1e-6})"))
    ck('haltères : rien', await J("(go(['dc_halteres']),!document.querySelector('.plq'))")); ck('masquable', await J("(DB.settings.sessHide=['plates'],go(['dc_barre']),!document.querySelector('.plq'))")); await J("DB.settings.sessHide=[]")
    await J("(DB.settings.big=true,go(['dc_barre']))"); ck('grand format', 'Par côté' in await J(L.replace(".plq","#bigv .plq"))); await pg.fill('#bigv input[data-k=kg]','100'); ck('grand format : suit la saisie', '25 + 15' in await J(L.replace(".plq","#bigv .plq"))); await pg.click('#bigv .bgo'); ck('pendant le repos : série suivante', await pg.locator('.bgnx .plq').count()==1); await pg.screenshot(path='shots/v317c.png'); await J("(stopTimer(),DB.draft=null,UI.sessionOpen=false,DB.settings.big=false,renderSession())")
    # --- trophées : records
    ck('première fois : rien', await J("(raz(),ses(20,'presse',[[40,14]]),rec())")==0); ck('charge', await J("(ses(18,'presse',[[45,14]]),rec())")==1); ck('reps au même poids', await J("(ses(16,'presse',[[45,16]]),rec())")==2); ck('pareil ou moins : rien', await J("(ses(14,'presse',[[45,16],[40,14]]),rec())")==2)
    ck('forcé : rien', await J("(ses(12,'presse',[[60,14,9]]),rec())")==2); ck('un seul par séance', await J("(ses(10,'presse',[[62.5,14],[65,14],[70,12]]),rec())")==3); ck('temps', await J("(ses(9,'planche',[[null,30]],{presc:{unit:'s'}}),ses(8,'planche',[[null,40]],{presc:{unit:'s'}}),rec())")==4)
    ck('WOD ignoré', await J("(ses(7,'presse',[[200,20]],{s:{express:{fmt:'emom'}}}),rec())")==4); ck('1RM : pas compté deux fois', await J("(raz(),ses(9,'squat_barre',[[60,5,8]],{presc:{rpe:8}}),ses(5,'squat_barre',[[70,5,8]],{presc:{rpe:8}}),rec())")==1); ck('calcul répété : stable', await J("[troStats(P()).rec,troStats(P()).rec,rec()].join()")=='1,1,1')
    r=await J("""(()=>{const o=[];let x=3;const R=()=>(x=x*16807%2147483647)/2147483647;raz();for(let k=200;k>0;k-=2)['presse','tractions','planche'].forEach(ex=>ses(k,ex,[1,2].map(()=>[ex==='presse'?40+Math.round(R()*20)*2.5:ex==='tractions'&&R()>.7?5:null,(ex==='planche'?20:6)+Math.round(R()*14),5+Math.round(R()*4)]),{presc:ex==='planche'?{unit:'s',rpe:7}:{rpe:7}}));
      const p=P(),e1=new Set();Object.entries(p.e1rm).forEach(([id,l])=>{let t=0;l.forEach(h=>{if(t&&h.v>t+.05)e1.add(id+h.d);t=Math.max(t,h.v)})});const bil=p.sessions.flatMap(s=>sessProgress(s,p).filter(r=>!e1.has(r.ex+s.d))).length+0,base=troStats(p).recE1;return [progCount(p),bil,base]})()"""); print(r); ck('même règle que le bilan (à l’écart des séances déjà record de 1RM)', r[1]<=r[0]<=r[1]+r[2]+20 and r[0]>5)
    ms=await J("(()=>{raz();for(let k=1800;k>0;k-=2)['presse','squat_barre','dc_barre','planche','tractions'].forEach(ex=>P().sessions.push({id:uid(),d:addDaysISO(todayISO(),-k),start:k,name:'S',min:50,exercises:[{ex,role:'main',presc:{},sets:[1,2,3].map(()=>({type:'work',done:true,kg:ex==='planche'||ex==='tractions'?null:50+k%40,reps:15,rpe:6}))}]}));const t=performance.now();progCount(P());return performance.now()-t})()"); print('ms',ms); ck('rapide avec 4 500 séances', ms<400)
    await J("(raz(),ses(9,'presse',[[40,14]]),ses(5,'presse',[[45,14]]),TOT_C={rev:99},A.trophies())"); ck('visible en sport santé', 'Premier record' in await pg.inner_text('#modal') and 'charge, reps, temps ou distance' in await pg.inner_text('#modal')); ck('320 px : trophées', await fits(pg))
    print('ERREURS',errs); await b.close()
    if errs: raise SystemExit(1)
asyncio.run(main())
