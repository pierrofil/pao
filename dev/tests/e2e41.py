import asyncio
from playwright.async_api import async_playwright
# mon niveau : variante, reps et RPE ; la séance prévue s’adapte, sur la carte et en séance
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def phone(w=390):
      cx=await b.new_context(viewport={'width':w,'height':844},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris'); pg=await cx.new_page(); pg.set_default_timeout(9000); pg.on('pageerror',lambda e:errs.append('JS '+str(e))); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300); return pg
    over=lambda pg: pg.evaluate("(m=>(!m||m.scrollWidth<=m.clientWidth+1)&&document.documentElement.scrollWidth<=innerWidth+1)(document.querySelector('#modal .sheet'))")
    # programme où la prochaine séance prévoit 3 × 10-12 tractions
    SET="""(o=>{const p=P();Object.assign(p,{e1rm:{},best:{},maxR:null,sessions:[],bwMode:{},vlv:{},lvPerf:{}});DB.draft=null;p.info.bw=o.bw;p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:3});const pr=p.program;
      const w0=pr.plan[0];pr.progress.idx=0;const s=pr.templates[0].slots;s.length=Math.min(s.length,4);s[0]={...s[0],ex:o.ex||'tractions',role:'acc'};delete s[0].alt;delete s[0].alts;save();UI.tab='home';render();return JSON.stringify(prescribe(pr,w0,0,weekSlots(pr,w0,0,p)[0],p))})"""
    RX="(()=>{const pr=P().program,sl=weekSlots(pr,pr.plan[0],0,P())[0],ps=prescribe(pr,pr.plan[0],0,sl,P());return {ex:sl.ex,s:ps.sets,a:ps.rMin,b:ps.rMax,kg:ps.kg||0,rpe:ps.rpe,neg:!!ps.neg,note:ps.note||''}})()"
    c=await phone(); J=c.evaluate; z=await J(SET+"({bw:75})"); print(z)
    r0=await J(RX); print(r0); ck('avant : trop de reps', r0['a']>=10)
    ck('question sur la carte', await c.locator('#view .card.hl .pfq').count()>=1); await c.screenshot(path='shots/v319a.png')
    await c.click('#view .card.hl .pfq'); await c.wait_for_timeout(100); t=await c.inner_text('#modal'); ck('fenêtre ouverte', 'Tractions : mon niveau' in t and 'Lestées' in t and 'Assistées' in t and 'Poids du corps' in t)
    await c.fill('[data-pf=reps]','6 ou 7'); await c.select_option('[data-pf=rpe]','9'); t=await c.inner_text('#pfP'); print(t); ck('aperçu avant / après', '7 d’affilée' in t and 'Avant' in t); await c.screenshot(path='shots/v319b.png'); ck('largeur', await over(c))
    await c.click('[data-a=pfSave]'); await c.wait_for_timeout(100); r=await J(RX); print(r); ck('6 reps à RPE 9 : séances faisables', r['ex']=='tractions' and r['b']<=6 and r['a']>=3)
    ck('carte à jour, question partie', await c.locator('#view .pfq').count()==0 and f"{r['s']} × " in await c.inner_text('#view .card.hl')); await c.screenshot(path='shots/v319c.png')
    await J("A.startSession({dataset:{v:0}})"); w=await J("DB.draft.exercises[0].sets.filter(x=>x.type==='work').map(x=>x.reps)"); print(w); ck('séance = carte', all(r['a']<=x<=r['b'] for x in w)); await c.screenshot(path='shots/v319d.png'); await J("DB.draft=null;UI.sessionOpen=false;save();render()")
    # page Niveaux
    await J("A.tool({dataset:{v:'niveaux'}})"); await c.wait_for_timeout(80); t=await c.inner_text('#view'); ck('page Niveaux', '6 reps à RPE 9' in t and await c.locator('#view [data-a=pfOpen]').count()>=3); await c.screenshot(path='shots/v319e.png',full_page=True); ck('largeur Niveaux', await over(c))
    async def lvl(fam,var,kg,reps,rpe,bw=None):
      await J("A.pfOpen({dataset:{v:'%s'}})"%fam); await c.locator('.pfo button',has_text=var).first.click()
      if kg is not None: await c.fill('[data-pf=kg]',kg)
      if bw: await c.fill('[data-pf=bw]',bw)
      await c.fill('[data-pf=reps]',reps); await c.select_option('[data-pf=rpe]',rpe); t=await c.inner_text('#pfP'); await c.click('[data-a=pfSave]'); await c.wait_for_timeout(60); return t
    # lesté : la charge est calculée pour rester dans la zone, ou les reps baissent si le lest ne passe pas
    await J(SET+"({bw:75})"); print(await lvl('tractions','Lestées','20','8','9')); r=await J(RX); print('lesté',r); ck('lesté', r['ex']=='tractions' and r['kg']>=0 and await J("P().bwMode.tractions==='lest'&&P().maxR.tractions.n>=12"))
    await J("A.startSession({dataset:{v:0}})"); print(await J("DB.draft.exercises[0].sets.filter(x=>x.type==='work').map(x=>x.kg+'x'+x.reps).join()+' '+DB.draft.exercises[0].presc.note")); ck('séance lestée', await J("DB.draft.exercises[0].bwMode==='lest'")); await J("DB.draft=null;UI.sessionOpen=false;save();render()")
    await J(SET+"({bw:75})"); print(await lvl('tractions','Lestées','10','3','9')); r=await J(RX); print('lesté lourd',r); await J("A.startSession({dataset:{v:0}})"); q=await J("(e=>[e.bwMode,e.sets.filter(x=>x.type==='work').map(x=>[x.kg||0,x.reps]),e.presc.note])(DB.draft.exercises[0])"); print(q); ck('zone hors de portée : sans lest', all(k==0 and r['a']<=n<=r['b'] for k,n in q[1]) and 'Sans lest' in q[2]); await J("DB.draft=null;UI.sessionOpen=false;save();render()")
    # assisté machine : l’aide est calculée
    await J(SET+"({bw:75})"); print(await lvl('tractions','Assistées','25','8','8')); r=await J(RX); print('aide',r); ck('aide calculée', r['ex']=='tractions_assist' and r['kg']<0 and r['a']>=10)
    # élastique : reps calées sur le nombre donné
    await J(SET+"({bw:75})"); print(await lvl('tractions','Assistées','','8','9')); r=await J(RX); print('élastique',r); ck('élastique', r['ex']=='tractions_assist' and r['kg']==0 and r['b']<=8); await J("A.startSession({dataset:{v:0}})"); w=await J("(e=>[e.bwMode,...e.sets.filter(x=>x.type==='work').map(x=>x.reps),e.presc.note])(DB.draft.exercises[0])"); print(w); ck('séance élastique', w[0]=='assist' and w[1]<=7); await J("DB.draft=null;UI.sessionOpen=false;save();render()")
    # sans poids de corps : demandé pour le lest, pas pour les reps seules
    await J(SET+"({bw:null})"); await J("A.pfOpen({dataset:{v:'tractions'}})"); await c.fill('[data-pf=reps]','6'); ck('poids non demandé au poids du corps', await c.locator('[data-pf=bw]').count()==0); await c.locator('.pfo button',has_text='Lestées').click(); await c.fill('[data-pf=kg]','5'); await c.click('[data-a=pfSave]'); await c.wait_for_timeout(50); ck('poids réclamé', await c.locator('#modal [data-a=pfSave]').count()==1 and await J("!P().lvPerf.tractions")); await c.fill('[data-pf=bw]','70'); ck('reps gardées', await c.input_value('[data-pf=reps]')=='6'); await c.click('[data-a=pfSave]'); ck('poids enregistré', await J("P().info.bw===70&&P().lvPerf.tractions.kg===5"))
    # dips et pompes
    await J(SET+"({bw:75,ex:'dips'})"); print(await lvl('dips','Poids du corps',None,'6','10')); r=await J(RX); print('dips',r); ck('dips', r['ex']=='dips' and 3<=r['a']<=r['b']<=6)
    await J(SET+"({bw:75,ex:'pompes'})"); print(await lvl('pompes','Poids du corps',None,'9','9')); r=await J(RX); print('pompes',r); ck('pompes', r['ex']=='pompes' and r['b']<=10)
    await J(SET+"({bw:75,ex:'pompes'})"); print(await lvl('pompes','genoux',None,'10','9')); r=await J(RX); print('genoux',r); ck('pompes à genoux', r['ex']=='pompes_genoux' and r['b']<=10)
    # assez fort : le programme ne change pas
    await J(SET+"({bw:75})"); await lvl('tractions','Poids du corps',None,'20','10'); r=await J(RX); print('fort',r); ck('fort : zone du programme gardée', r['a']==r0['a'] and r['b']==r0['b'])
    # progrès : les séances suivantes remontent toutes seules
    await J(SET+"({bw:75})"); await lvl('tractions','Poids du corps',None,'9','10'); h=[]
    for k in range(4):
      await J("A.startSession({dataset:{v:0}})"); (None if await J("!!DB.draft") else await c.click('#modal [data-a=startSession]')); h.append(await J("DB.draft.exercises[0].sets.filter(x=>x.type==='work').map(x=>x.reps).join('/')")); await J("(()=>{DB.draft.exercises.forEach(e=>e.sets.forEach(x=>{x.reps=(x.reps||8)+(e.ex==='tractions'?1:0);x.rpe=7;x.done=true}));finishSession();UI.fin.srpe=6;finSave();P().program.progress.idx=0;P().program.progress.week=1;save()})()"); await c.wait_for_timeout(40)
    print(h); ck('ça progresse', int(h[-1].split('/')[0])>int(h[0].split('/')[0]))
    # séance ouverte : l’exercice pas commencé suit
    await J(SET+"({bw:75})"); await J("A.startSession({dataset:{v:0}})"); await c.locator('#session .exc').first.wait_for(); n=await c.locator('#session [data-a=pfOpen]').count(); ck('bouton en séance', n>=1); await lvl('tractions','Poids du corps',None,'6','10'); w=await J("DB.draft.exercises[0].sets.filter(x=>x.type==='work').map(x=>x.reps)"); print(w); ck('séance ouverte recalée', max(w)<=4); await J("DB.draft=null;UI.sessionOpen=false;save();render()")
    # saisies bizarres
    await J("A.pfOpen({dataset:{v:'tractions'}})")
    for v in ('','abc','0','999','<img src=x onerror=alert()>'): await c.fill('[data-pf=reps]',v); await c.click('[data-a=pfSave]'); await c.wait_for_timeout(30)
    ck('saisies refusées', await c.locator('#modal [data-a=pfSave]').count()==1 and await J("P().lvPerf.tractions.reps===6")); await J("closeModal()")
    # petit écran + clair
    d=await phone(320); await d.evaluate(SET+"({bw:75})"); await d.evaluate("A.pfOpen({dataset:{v:'tractions'}})"); await d.locator('.pfo button',has_text='Lestées').click(); await d.fill('[data-pf=kg]','12,5'); await d.fill('[data-pf=reps]','5'); await d.screenshot(path='shots/v319f.png'); ck('320 px', await over(d)); await d.evaluate("closeModal();A.tool({dataset:{v:'niveaux'}})"); await d.wait_for_timeout(80); ck('320 px Niveaux', await over(d)); await d.screenshot(path='shots/v319g.png')
    # rechargement : tout est gardé
    await c.reload(); await c.wait_for_timeout(300); ck('gardé après fermeture', await J("P().lvPerf.tractions.n===6"))
    await b.close(); print('ERR' if errs else 'TOUT OK',errs)
    if errs: raise SystemExit(1)
asyncio.run(main())
