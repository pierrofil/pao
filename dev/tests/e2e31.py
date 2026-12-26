import asyncio
from playwright.async_api import async_playwright
# v3.9 : séance oubliée ouverte, mémoire pleine, rien ne dépasse à 320 px
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def new(w=390,clock=True):
      pg=await (await b.new_context(viewport={'width':w,'height':844 if w==390 else 568},timezone_id='Europe/Paris',has_touch=True,is_mobile=True)).new_page()
      if clock: await pg.clock.install(time='2026-12-26T18:00:00+01:00')
      pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(200)
      await pg.evaluate("()=>{const p=P();p.info.bw=75;pushE1(p,'squat_barre',100,'test');p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2,weekdays:[0,2,4]});DB.lastBackup=Date.now();save();render()}"); return pg
    async def sets(pg,n,step='03:00'):
      for _ in range(n): await pg.click('#session .srow.cur [data-a=setDone]'); await pg.clock.fast_forward(step)
    LAST="(s=>({min:s.min,end:new Date(s.end).toISOString().slice(0,16),d:s.d,mv:!!s.mvAt,x:'lastAt' in s||'lastEl' in s}))(P().sessions[P().sessions.length-1])"
    # séance normale : rien ne change
    pg=await new(); J=pg.evaluate; await pg.click('text=Démarrer la séance'); await sets(pg,4); await pg.clock.fast_forward('10:00')
    await pg.click('[data-a=finishSession]'); ck('normale : durée complète', await pg.input_value('[data-f=finMin]')=='22' and 'Dernière série' not in await pg.inner_text('#modal'))
    await pg.click('#modal input[value="7"]'); await pg.click('[data-a=finSave]'); r=await J(LAST); print(r); ck('normale : fin = maintenant', r=={'min':22,'end':'2026-12-26T17:22','d':'2026-12-26','mv':False,'x':False})
    # en pause puis oubliée : la fin est l’heure de la pause
    pg=await new(); J=pg.evaluate; await pg.click('text=Démarrer la séance'); await sets(pg,4); await pg.click('[data-a=sessPause]'); await pg.clock.fast_forward('14:00:00'); await pg.click('[data-a=finishSession]'); await pg.click('[data-a=finSave]'); r=await J(LAST); ck('pause oubliée', r['min']==12 and r['end']=='2026-12-26T17:12')
    # oubliée jusqu’au lendemain, appli rouverte
    pg=await new(); J=pg.evaluate; await pg.click('text=Démarrer la séance'); await sets(pg,5); await J("P().coach={on:true,sent:Date.now()+36e5}"); await J("save()"); await pg.clock.fast_forward('14:00:00'); await pg.reload(); await pg.wait_for_timeout(200)
    h=await pg.inner_text('#view'); ck('accueil : prévenu', 'Séance pas terminée' in h and 'hier à 18:12' in h and not await pg.locator('#sessfloat').is_visible()); await pg.screenshot(path='shots/v39a.png')
    await pg.click('#view [data-a=finishSession]'); ck('durée arrêtée à la dernière série', await pg.input_value('[data-f=finMin]')=='12' and 'hier à 18:12' in await pg.inner_text('#modal')); await pg.screenshot(path='shots/v39b.png')
    await pg.click('#modal input[value="7"]'); await pg.click('[data-a=finSave]'); r=await J(LAST); print(r); ck('fin et date de la veille', r=={'min':12,'end':'2026-12-26T17:12','d':'2026-12-26','mv':True,'x':False}); ck('charge juste', await J("weeklyLoads(P(),1)[0].muscu")==84); ck('toujours à envoyer au coach', await J("syncTodo(P())")==1)
    # reprise après une longue coupure : comptée en pause ; coupure courte : comptée
    pg=await new(); J=pg.evaluate; await pg.click('text=Démarrer la séance'); await sets(pg,2); await pg.clock.fast_forward('40:00'); await sets(pg,1); ck('40 min : gardées', abs(await J("sessElapsed(DB.draft)")/6e4-49)<.2)
    await pg.clock.fast_forward('05:00:00'); await sets(pg,1); ck('5 h : retirées', abs(await J("sessElapsed(DB.draft)")/6e4-49)<.2); ck('plus rien d’oublié', not await J("sessForgot(DB.draft)"))
    ck('séance d’une version précédente', await J("(delete DB.draft.lastAt,delete DB.draft.lastEl,!sessForgot(DB.draft))"))
    # mémoire pleine : prévenu, puis tout repart dès qu’il y a de la place
    pg=await new(clock=False); J=pg.evaluate
    await J("()=>{const o=Storage.prototype.setItem;window.full=true;Storage.prototype.setItem=function(k,v){if(window.full)throw new DOMException('x','QuotaExceededError');return o.call(this,k,v)};P().name='Un';save();render()}")
    ck('message clair', 'Mémoire pleine' in await pg.inner_text('#view') and await pg.locator('#view .alert.bad [data-a=exportAll]').count()==1); await pg.screenshot(path='shots/v39c.png')
    await J("(()=>{DB.draft=buildSession(0);DB.draft.start=Date.now();UI.sessionOpen=true;renderSession();setDone(0,0);finishSession()})()"); await pg.click('[data-a=finSave]'); ck('pas de faux « enregistrée »', 'pas encore enregistrée' in await pg.inner_text('#modal h2')); await J("closeModal()")
    ck('réessaie ensuite', await J("(()=>{window.full=false;save();render();return JSON.parse(localStorage.getItem(STORE_KEY)).profiles[DB.active].sessions.length===1&&!/Mémoire/.test(document.querySelector('#view').textContent)})()"))
    # presque pleine : mesurée pour de vrai (limite du navigateur), bloc d’essai effacé
    ck('petite base : pas de mesure', not await J("(memCheck(),UI.memLow)"))
    await J("()=>{P().sessions[0].notes='x'.repeat(1.2e6);save();memCheck()}"); ck('de la place : rien', not await J("UI.memLow"))
    await J("()=>{localStorage.setItem('autre','x'.repeat(3.7e6));memCheck();render()}"); ck('presque pleine : prévenu', 'presque pleine' in await pg.inner_text('#view')); ck('bloc d’essai effacé, données intactes', await J("localStorage.getItem(PROBE)===null&&JSON.parse(localStorage.getItem(STORE_KEY)).profiles[DB.active].sessions.length===1")); await J("P().sessions[0].notes='';save()")
    # 320 px
    pg=await new(320,False); J=pg.evaluate
    await J("""()=>{const p=P();for(let k=50;k>0;k-=3){const d=addDaysISO(todayISO(),-k);p.sessions.push({id:uid(),d,end:Date.parse(d+'T18:00'),name:'Full body A',min:58,srpe:7,exercises:[{ex:'squat_barre',role:'main',presc:{},sets:[1,2,3].map(()=>({type:'work',done:true,kg:100,reps:k>28?33:112,rpe:8}))}]});p.wellness.push({d,sleep:3,stress:3,fatigue:4,doms:4,pain:0})}sortSessions(p);save()}""")
    OV="(q=>{const W=innerWidth;return [...document.querySelectorAll(q+' *')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width||r.right<=W+1)return false;for(let n=e.parentElement;n&&n.id!=='modal';n=n.parentElement)if(['auto','scroll'].includes(getComputedStyle(n).overflowX)&&!n.classList.contains('sheet'))return false;return !e.closest('svg')}).length})"
    for t in ('comp','load','well'):
      await J(f"UI.tab='suivi';UI.suivi='{t}';render();document.querySelectorAll('#view details').forEach(d=>d.open=true)"); n=await J(OV+"('#view')"); c=await J("[...document.querySelectorAll('#view .card')].every(c=>[...c.querySelectorAll(':scope>table')].every(t=>t.getBoundingClientRect().right<=c.getBoundingClientRect().right-8))"); ck(f'320 px, {t} : {n} dépasse', n==0 and c)
      if t=='comp': ck('« Maintenant » en entier', await J("[...document.querySelectorAll('#view th')].every(e=>e.getBoundingClientRect().height<40)")); ck('tonnage sur une ligne', await J("[...document.querySelectorAll('#view td')].filter(e=>/kg$/.test(e.textContent)).every(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects().length===1})")); await pg.screenshot(path='shots/v39e.png',full_page=True)
    await pg.screenshot(path='shots/v39d.png'); await J("A.vacNew({dataset:{}})"); ck('320 px, vacances', await J(OV+"('#modal')")==0); await J("closeModal();A.logCardio({dataset:{v:'course'}})"); ck('RPE assez large', await J("[...document.querySelectorAll('#modal .scale button')].every(b=>{const r=b.getBoundingClientRect();return r.width>=38&&r.height>=38})"))
    print('ERREURS',errs); await b.close()
    if errs: raise SystemExit(1)
asyncio.run(main())
