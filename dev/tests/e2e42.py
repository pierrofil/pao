import asyncio
from playwright.async_api import async_playwright
# v3.20 : la barre se charge dans l’ordre, on n’enlève pas de disques pour en remettre d’autres
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def phone(w=390,h=844):
      cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris'); pg=await cx.new_page(); pg.set_default_timeout(9000); pg.on('pageerror',lambda e:errs.append('JS '+str(e))); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
      await pg.evaluate("""(()=>{window.go=(W,o)=>{o=o||{};closeModal();stopTimer();const p=P(),ps={sets:4,rest:120,rpe:8,rTarget:5,rMin:4,rMax:6,kg:W,...(o.ps||{})},ex=o.ex||'squat_barre',w=o.nowarm?[]:warmupSets(W,EX[ex],p,ps).map(x=>({type:'warm',kg:x.kg,reps:x.reps,rpe:null,done:false}));
        DB.draft={id:uid(),d:todayISO(),start:Date.now(),name:'T',week:1,ti:0,notes:'',exercises:[{ex,role:'main',presc:ps,sets:[...w,...Array.from({length:ps.sets},()=>({type:'work',kg:W,reps:5,trep:5,rpe:8,done:false,tkg:W}))]}]};UI.sessionOpen=true;renderSession()};
        window.E=()=>DB.draft.exercises[0];window.val=(rpe,reps)=>{const e=E(),i=e.sets.findIndex(x=>!x.done),x=e.sets[i];if(rpe&&x.type==='work'){x.rpe=rpe;x.rpeSet=true}if(reps)x.reps=reps;setDone(0,i);stopTimer();return i};
        window.nxt=()=>(E().sets.find(x=>!x.done)||{}).kg;window.L=()=>{const q=document.querySelector('#session .plq');return q?q.innerText.replace(/[\\u00a0\\u202f]/g,' ').replace(/\\s+/g,' ').trim():''};DB.lastBackup=Date.now();save()})()"""); return pg
    over=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet,#session')].map(x=>x.scrollWidth))<=innerWidth")
    c=await phone(); J=c.evaluate
    # --- toutes les charges : jamais un disque enlevé pendant la montée, dernier palier entre 65 et 93 %, paliers croissants
    r=await J("""(()=>{const p=P(),bad=[],k0=JSON.stringify(p.plates);let n=0,t0=performance.now();const CF=[[20,[25,20,15,10,5,2.5,1.25]],[20,[20,10,5,2.5,1.25]],[15,[10,5,2.5,1.25]],[20,[25,20,15,10,5,2.5,2,1.25,1,0.5]],[20,[10,5]],[20,[20]]];
      for(const [bar,list] of CF){p.plates.bar=bar;p.plates.list=list;for(let W=bar;W<=(list[0]<20?120:260);W+=2*Math.min(...list))for(const ps of [{rpe:8,rTarget:8},{rpe:9,rTarget:3}]){n++;const w=warmupSets(W,EX.squat_barre,p,ps),L=[...w.map(x=>x.kg),W],S=pilePath(L,[],p),tag=bar+' '+list[0]+' '+W+' : '+L.join('>');let q=[];
        S.forEach((s,i)=>{if(q.length-keepN(q,s))bad.push('enlève '+tag);if(!sameKg(pileKg(s,p),L[i]))bad.push('poids '+tag);if(s.some((x,j)=>j&&x>s[j-1]))bad.push('ordre '+tag);q=s});
        if(L.some((x,i)=>i&&x<=L[i-1]))bad.push('croissant '+tag);if(list.length>4&&W>=bar+20&&(w[w.length-1].kg/W<.65||w[w.length-1].kg/W>.96))bad.push('dernier palier '+tag);if(list.length>4&&W>=bar+20)L.forEach((x,i)=>{if(i&&(x-L[i-1])/W>.5)bad.push('saut '+tag)});if(w.some(x=>!(x.reps>0)))bad.push('reps '+tag)}}
      p.plates=JSON.parse(k0);return [n,bad.length,bad.slice(0,12),Math.round(performance.now()-t0)]})()"""); print(r); ck('montée : on ne fait qu’ajouter', r[0]>800 and r[1]==0); ck('rapide', r[3]<6000)
    ck('haltères : rien ne change', await J("JSON.stringify(warmupSets(30,EX.dc_halteres,P(),{rpe:8,rTarget:8}))===JSON.stringify([[.4,5],[.6,3],[.8,2]].map(([a,b])=>({kg:roundLoad(30*a,EX.dc_halteres,P()),reps:b})))"))
    # --- 100 kg, la montée à l’écran
    await J("go(100)"); print(await J("E().sets.map(x=>x.kg).join()")); ck('100 kg : 20, 60, 80', await J("E().sets.filter(x=>x.type==='warm').map(x=>x.kg).join()")=='20,60,80')
    T=[await J("L()")]
    for _ in range(4): await J("val()"); T.append(await J("L()"))
    print(T); ck('texte de chaque série', T[0].startswith('Barre seule') and T[1].startswith('Par côté 20 (') and 'Ajoute 10 de chaque côté' in T[2] and 'Par côté 20 + 10 (' in T[2] and 'Ajoute 10 de chaque côté' in T[3] and '20 + 2 × 10' in T[3] and 'Même barre' in T[4]); await c.screenshot(path='shots/v320a.png'); ck('largeur', await over(c))
    # --- après une série notée
    async def after(W,rpe,reps=None):
      await J(f"go({W},{{nowarm:1}})"); await J(f"val({rpe or 'null'},{reps or 'null'})"); return await J("[nxt(),L()]")
    a=await after(100,8); print('RPE 8',a); ck('comme prévu : même barre', a[0]==100 and 'Même barre' in a[1])
    a=await after(100,8.5); print('RPE 8,5',a); ck('petit écart : même barre', a[0]==100 and 'Même barre' in a[1])
    a=await after(100,7); print('RPE 7',a); ck('trop facile : on ajoute sans enlever', a[0]>100 and 'Ajoute' in a[1])
    a=await after(100,10); print('RPE 10',a); ck('trop dur : on baisse', 90<=a[0]<=95)
    a=await after(100,None,3); print('3 reps sur 5',a); ck('reps manquées : on baisse', a[0]<=95)
    # sécurité : jamais plus de 3,5 % au-dessus du calcul, jamais moins de 7 %, et jamais plus lourd après une série trop dure
    r=await J("""(()=>{const p=P(),bad=[];let n=0,keep=0,b0=0,b1=0;for(let W=30;W<=200;W+=2.5)for(const rpe of [6,6.5,7,7.5,8,8.5,9,9.5,10])for(const reps of [3,5,6]){go(W,{nowarm:1});const e=E();e.sets[0].reps=reps;e.sets[0].trep=reps;e.presc.rTarget=reps;e.sets[0].rpe=rpe;e.sets[0].rpeSet=true;const raw=loadFor(e1rm(W,reps,rpe),reps,8),old=roundLoad(raw,EX.squat_barre,p);setDone(0,0);stopTimer();const k=e.sets[1].kg,S=e.onBar,T=pilePath([k],S,p)[0],G=platesFor(W,p).side,H=platesFor(old,p).side;n++;b0+=G.length-keepN(G,H);b1+=S.length-keepN(S,T);if(k===W&&old!==W)keep++;
      if(k>raw*1.036&&k>20&&k>old)bad.push([W,rpe,reps,raw.toFixed(1),k]);if(k<raw*.925&&k<old)bad.push(['bas',W,rpe,reps,raw.toFixed(1),k]);if(rpe>=8&&k>W)bad.push(['monte',W,rpe,k]);if(rpe<=8&&k<W)bad.push(['descend',W,rpe,k])}DB.draft=null;return [n,bad.length,bad.slice(0,8),keep,b0,b1]})()"""); print('ajustements',r); ck('ajustements sûrs', r[1]==0); ck('moins de disques enlevés qu’avant', r[5]<r[4]/2)
    # --- série dégressive : on enlève au bout
    await J("(go(100),E().sets.filter(x=>x.type==='work')[0].kind='D',val(),val(),val(),val())"); d=await J("[E().sets.find(x=>x.type==='drop').kg,L()]"); print('dégressive',d); ck('dégressive : juste enlever', d[0]==80 and 'Enlève 10 de chaque côté' in d[1] and 'mets' not in d[1]); await J("val()"); ck('puis on remet', 'Ajoute 10' in await J("L()"))
    # --- saisie à la main, annulation, fermeture de l’appli
    await J("go(100)"); await J("(val(),val())"); await c.locator('#session .srow.cur input[data-k=kg]').fill('90'); t=await J("L()"); print(t); ck('suit la saisie', 'Ajoute 15 de chaque côté' in t or 'Ajoute 10 + 5' in t); await c.reload(); await c.wait_for_timeout(300); ck('la barre est retenue', await J("DB.draft.exercises[0].onBar.join()")=='20')
    c2=await phone(); J=c2.evaluate; await J("go(100)"); await J("(val(),val())"); await J("(setDone(0,1),stopTimer())"); ck('série annulée : même barre', 'Même barre' in await J("L()"))
    # --- menu Disques : toute la montée
    await J("go(120)"); await c2.click('#session [data-a=exMenu]'); await c2.click('#modal [data-a=platesFor]'); t=await c2.inner_text('#modal'); print(t.replace('\n',' | ')); ck('montée complète', 'Barre seule' in t and 'Mets 25 de chaque côté' in t and t.count('Ajoute')>=2 and 'Enlève' not in t); ck('largeur du menu', await over(c2)); await c2.wait_for_timeout(300); await c2.screenshot(path='shots/v320b.png'); await J("closeModal()")
    # --- vraie séance d’un programme
    r=await J("(()=>{const p=P(),k=JSON.stringify([p.program,p.e1rm]);p.info.bw=75;['squat_barre','dc_barre','sdt','sdt_roumain','hip_thrust','dm_barre','rowing_barre','squat_avant'].forEach((id,i)=>pushE1(p,id,[140,97,170,130,160,63,92,118][i],'test'));const o=[];for(const goal of ['force','hypertrophie'])for(let w=1;w<=8;w++){p.program=generateProgram(p,{...defaultWiz(),goal,days:3,level:3});p.program.progress.week=w;p.program.templates.forEach((t,ti)=>buildSession(ti).exercises.forEach(e=>{if(!isBar(EX[e.ex],p))return;let q=[],bad=0;const f={...e};e.sets.forEach((x,i)=>{if(!(x.kg>0))return;const S=barAt(f,i,0,p);bad+=q.length-keepN(q,S);f.onBar=q=S});if(e.sets.some(x=>x.type==='warm'))o.push([e.ex,bad,e.sets.map(x=>x.kg).join('>')])}))}[p.program,p.e1rm]=JSON.parse(k);return [o.length,o.filter(x=>x[1]).length,o.filter((x,i)=>i%25===0).map(x=>x[0]+' '+x[2])]})()"); print(r); ck('vraies séances : aucun disque enlevé', r[0]>20 and r[1]==0)
    ck('landmine : pas de « par côté »', await J("(()=>{const e=E(),k=e.ex;e.ex='landmine';const t=barLine(0,0,60);e.ex=k;return t===''})()"))
    # --- rien de plus dans l’historique
    await J("(()=>{const e=E();e.sets.forEach(x=>{x.done=true});finishSession();UI.fin.srpe=6;finSave()})()"); await c2.wait_for_timeout(80); ck('historique propre', await J("!JSON.stringify(P().sessions).includes('onBar')")); await J("closeModal()")
    # --- réglage : couper la nouveauté rend la montée d’avant
    ck('réglage', await J("(()=>{warmCfg().grow=false;const a=warmupSets(100,EX.squat_barre,P(),{rpe:8,rTarget:6}).map(x=>x.kg).join();warmCfg().grow=true;const b=warmupSets(100,EX.squat_barre,P(),{rpe:8,rTarget:6}).map(x=>x.kg).join();return a==='20,40,60,80'&&b==='20,60,80'})()"))
    # --- grand format et 320 px
    d=await phone(320,640); K=d.evaluate; await K("(DB.settings.big=true,go(100),val(),val())"); await d.wait_for_timeout(80); t=await d.inner_text('#bigv'); ck('grand format', 'Ajoute 10 de chaque côté' in t.replace('\u00a0',' ')); ck('320 px', await over(d)); await d.screenshot(path='shots/v320c.png'); await K("(E().sets[2].done||setDone(0,2))"); await d.wait_for_timeout(80); await d.screenshot(path='shots/v320d.png')
    await b.close(); print('ERR' if errs else 'TOUT OK',errs)
    if errs: raise SystemExit(1)
asyncio.run(main())
