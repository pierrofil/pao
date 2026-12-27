import asyncio
from playwright.async_api import async_playwright
# mercredi 13/01/2027, 10 h : mode vélo et course
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    cx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris',accept_downloads=True); pg=await cx.new_page(); J=pg.evaluate; W=pg.wait_for_timeout
    await pg.clock.install(time='2027-01-13T10:00:00+01:00')
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await W(400)
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    over=lambda: J("document.querySelector('#modal .sheet').scrollWidth<=document.querySelector('#modal .sheet').clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1")
    await J("""(()=>{const p=P();p.info.bw=70;p.program=generateProgram(p,{...defaultWiz(),goal:'force',days:2,level:2});p.program.weekdays=[1,3];p.program.duration=60;p.program.cardio={course:[],natation:[0],velo:[]};save();UI.tab='home';render()})()""")
    # sans le mode : rien ne change
    ck('mode coupé : accueil intact', await pg.locator('[data-a=enPlan]').count()==0 and await J("JSON.stringify(planFor(P(),'2027-01-11').cardio)")=='{"course":[],"natation":[0],"velo":[]}' and await J("enHome(P())===''"))
    # activation par l'interrupteur du profil
    await J("UI.tab='prof';render()"); await pg.click('[data-fold=prof-endu] summary'); await pg.locator('[data-entog]').click(); await W(80)
    ck('réglage ouvert', 'Tes objectifs' in await pg.inner_text('#modal')); await pg.click('[data-a=enGAdd][data-v=lux]'); await W(60); await pg.click('[data-a=enGAdd][data-v=stage]'); await W(60)
    await pg.screenshot(path='shots/v311a.png'); ck('étape 1 sans débordement', await over())
    await pg.click('[data-a=enFwd]'); ck('date exigée', 'date' in (await pg.inner_text('#toast')).lower())
    f=lambda k,v: pg.fill(f'[data-en="{k}"]',v)
    await f('goals.1.n','Dolomites'); await f('goals.1.d','2027-07-05'); await f('goals.1.dp','2500'); await pg.click('[data-a=enFwd]'); await W(60)
    ck('étape 2', 'Où tu en es' in await pg.inner_text('#modal')); await f('b0','40'); await f('r0','20'); await f('lb0','50'); await f('lr0','10'); await f('vb','24'); await f('vr','10'); await pg.locator('[data-en=ht]').check(); await pg.screenshot(path='shots/v311b.png')
    await pg.click('[data-a=enFwd]'); await W(60); ck('natation reprise du programme', await J("UI.en.e.fx.length===1&&UI.en.e.fx[0].k==='natation'")); await pg.click('[data-a=enFAdd][data-v=vma]'); await W(60); ck('VMA ajoutée', await J("(f=>f.hard&&f.k==='course'&&f.d===2)(UI.en.e.fx[1])")); await pg.screenshot(path='shots/v311c.png'); ck('étape 3 sans débordement', await over())
    await pg.click('[data-a=enFwd]'); await W(60)
    for _ in range(4): await pg.click('[data-a=enStep][data-k="av.5"][data-d="15"]')
    for _ in range(4): await pg.click('[data-a=enStep][data-k="av.4"][data-d="-15"]')
    await pg.click('[data-a=enAlt2][data-v="5"]'); await W(40); ck('un samedi sur deux', await J("UI.en.e.av[5]===240&&UI.en.e.av[4]===0&&UI.en.e.alt[5]===Math.abs(wkIdx('2027-01-11'))%2")); await pg.screenshot(path='shots/v311d.png'); ck('étape 4 sans débordement', await over())
    await pg.click('[data-a=enFwd]'); await W(60); await pg.screenshot(path='shots/v311e.png'); ck('écart annoncé','144 conseillés' in await pg.inner_text('#modal')); ck('aperçu', 'Semaine du' in await pg.inner_text('#modal') and await J("!enOn(P())")); await pg.click('[data-a=enSave]'); await W(120)
    ck('mode activé', await J("enOn(P()).goals.length===2&&P().program.cardio.natation.join()==='0'&&P().program.weekdays.join()==='1,3'")); await pg.screenshot(path='shots/v311f.png')
    ck('carte en premier un jour de course', await J("document.querySelector('#view .card h3').textContent.includes('T24')")); ck('virgule', not __import__('re').search(r'\d\.\d+ km', await pg.inner_text('#view'))); ck('compte à rebours', 'J-136' in await pg.inner_text('#view'))
    # règles du plan
    r=await J("""(()=>{const p=P(),S=enSim(p),K=Object.keys(S),o={};let lr=10;o.long=K.every(w=>{const W=enWeek(p,w),L=W.s.find(x=>x.k==='course'&&x.kind==='long');if(!L)return true;const ok=L.km<=lr*1.1+.01;if(S[w].ph.up)lr=Math.max(lr,L.km);return ok});
      o.av=K.every(w=>[0,1,2,3,4,5,6].every(i=>{const W=enWeek(p,w),t=W.s.filter(x=>x.d===i).reduce((a,x)=>a+x.min,0);return !t||t+([1,3].includes(i)?60:0)<=enAv(p.endu,w,i)}));
      o.sat=K.filter(w=>enWeek(p,w).s.some(x=>x.d===5)).every(w=>Math.abs(wkIdx(w))%2===p.endu.alt[5]); o.rest=K.every(w=>{const W=enWeek(p,w);return new Set([1,3,...W.s.map(x=>x.d)]).size<7});
      const T=enWeek(p,'2027-05-24'),R=enWeek(p,'2027-05-31'); o.vma=!T.s.some(x=>x.hard)&&!R.s.some(x=>x.hard)&&R.s.every(x=>x.d>=3); o.veille=T.s.every(x=>x.d<4); o.aff=enWeek(p,'2027-05-17').b<enSim(p)['2027-05-03'].b*.62;
      o.adj=K.every(w=>{const W=enWeek(p,w),v=W.s.filter(x=>x.hard).map(x=>x.d);return !W.s.some(x=>x.k==='course'&&x.kind==='long'&&v.some(d=>Math.abs(d-x.d)===1))}); o.ph=K.map(w=>S[w].ph.k).join(); o.top=Math.max(...K.map(w=>enWeek(p,w).b)); return o})()"""); print(r)
    ck('longue course +10 % au plus', r['long']); ck('disponibilités respectées', r['av']); ck('samedi alterné', r['sat']); ck('un jour sans rien par semaine', r['rest']); ck('pas de VMA autour de l’épreuve', r['vma'] and r['veille']); ck('affûtage', r['aff']); ck('longue loin de la VMA', r['adj'])
    # fiche : autre idée, home trainer, dehors
    vk=await J("(W=>{const x=W.s.find(x=>x.k==='velo'&&x.kind==='court');return addDaysISO(W.ws,x.d)+'|velo'})(enWeek(P(),'2027-01-18'))||''") if await J("!!enWeek(P(),'2027-01-18').s.find(x=>x.k==='velo'&&x.kind==='court')") else await J("(W=>addDaysISO(W.ws,W.s.find(x=>x.k==='velo'&&x.kind==='court').d)+'|velo')(enWeek(P(),'2027-01-25'))"); print(vk)
    await J(f"enSheet('{vk}')"); await W(60); await pg.screenshot(path='shots/v311g.png'); t0=await pg.inner_text('#modal h2'); await pg.click('[data-a=enAlt]'); await W(60); ck('autre idée', t0!=await pg.inner_text('#modal h2') and '🏠' in t0)
    await pg.click('[data-a=enHT]'); await W(60); ck('dehors', '🚴' in await pg.inner_text('#modal h2')); await pg.click('[data-a=enSkip]'); await W(60); d0=vk[:10]; ck('retirée', await J(f"!enFind(P(),'velo','{d0}')")); await pg.click('#undo [data-a=mvUndo]'); await W(60); ck('remise', await J(f"!!enFind(P(),'velo','{d0}')"))
    # course -> vélo
    rk=await J("(()=>{const p=P();for(const w of Object.keys(enSim(p))){const W=enWeek(p,w),x=W.s.find(x=>!x.fx&&x.k==='course'&&!W.s.some(y=>y.k==='velo'&&y.d===x.d));if(x&&w>'2027-01-11')return addDaysISO(w,x.d)+'|course'}})()"); await J(f"enSheet('{rk}')"); await pg.click('[data-a=enBike]'); await W(60); ck('remplacée par du vélo', await J(f"!!enFind(P(),'velo','{rk[:10]}')&&!enFind(P(),'course','{rk[:10]}')")); await pg.click('[data-a=enBike]'); await W(60); ck('course remise', await J(f"!!enFind(P(),'course','{rk[:10]}')")); await J("closeModal()")
    # déplacer : la fiche suit
    nx=await J("(x=>[x.d,x.from,x.k].join())(planLeft(P(),'2027-01-18').find(x=>x.k==='velo'))"); d,fr,_=nx.split(','); to=await J(f"[4,5,6,3,2,1].map(i=>addDaysISO('2027-01-18',i)).find(t=>t!=='{d}'&&!mvWhy(P(),planOn(P(),'{d}').find(x=>x.k==='velo'),t))"); await J(f"enSheet('{fr}|velo')"); await pg.click('[data-a=enMove]'); await W(60); await pg.click(f'[data-a=mvTo][data-v="{to}"]'); await W(80); ck('déplacée avec son contenu', await J(f"(x=>!!x&&!!x.en&&x.from==='{fr}')(planOn(P(),'{to}').find(x=>x.k==='velo'))")); ck('pas de « chaque semaine »', await pg.locator('#undo [data-a=mvEver]').count()==0); await pg.click('#undo [data-a=mvUndo]'); await W(60)
    # calendrier et jour
    await J("UI.tab='home';render()"); await J(f"dayModal('{d}')"); await W(60); ck('voir depuis le jour', await pg.locator('[data-a=enSee]').count()>=1); await pg.screenshot(path='shots/v311h.png'); await J("closeModal()")
    # plan
    await pg.click('#view [data-a=enPlan]'); await W(120); await pg.screenshot(path='shots/v311i.png'); ck('plan sans débordement', await over()); await J("document.querySelector('#modal .sheet').scrollTop=520"); await pg.screenshot(path='shots/v311j.png')
    await pg.click('#modal [data-a=enWk][aria-label="Semaine suivante"]'); await W(60); ck('semaine suivante', '18 janv' in await pg.inner_text('#modal')); await pg.click('#modal [data-a=enWk][aria-label="Semaine suivante"]'); await W(60); b0=await J("enWeek(P(),'2027-01-25').b"); await pg.click('[data-a=enEz]'); await W(60); ck('semaine allégée', await J("enWeek(P(),'2027-01-25').b")<b0*.8); await pg.click('[data-a=enEz]'); await W(60); ck('retour normal', abs(await J("enWeek(P(),'2027-01-25').b")-b0)<.01)
    async with pg.expect_download(timeout=20000) as dl: await pg.click('[data-a=enIcs]')
    ics=open(await (await dl.value).path(),encoding='utf8').read(); ck('agenda', ics.count('BEGIN:VEVENT')>=8 and 'VALUE=DATE' in ics and 'Muscu' not in ics)
    for s in await pg.locator('#modal details summary').all(): await s.click()
    await W(60); tx=await pg.inner_text('#modal'); ck('explications', '184 triathlètes' in tx and '144 km' in tx and '40 km' in tx and 'Janvier 2027' in tx); await pg.screenshot(path='shots/v311k.png'); print(tx[tx.index('Kilomètres par mois'):][:1500]); await J("closeModal()")
    # fait : prérempli, coché
    await J("P().endu.fx[1].d=2;save();render()"); await pg.click('#view .enr'); await W(60); await pg.screenshot(path='shots/v311l.png'); await pg.click('[data-a=enDone]'); await W(60); ck('prérempli', await J("UI.cardio.min==='60'||UI.cardio.min===60")); await pg.click('[data-a=cdRPE][data-v="7"]'); await pg.click('[data-a=saveCardio]'); await W(100); ck('comptée', await J("P().cardio.some(c=>c.d==='2027-01-13'&&c.type==='course')&&!planLeft(P(),'2027-01-11').some(x=>x.k==='course'&&x.d==='2027-01-13')"))
    # objectifs de la semaine : lignes gérées ailleurs masquées, rien de perdu
    await J("A.weekGoals()"); await W(60); ck('lignes masquées', 'Natation :' not in await pg.inner_text('#modal') and 'mode « Vélo et course »' in await pg.inner_text('#modal')); await pg.click('[data-a=wkSave]'); await W(60); ck('programme gardé', await J("P().program.cardio.natation.join()==='0'"))
    # le plan se recale sur le réel : 4 semaines plus tard, peu de vélo
    a=await J("""(()=>{const p=P();window._t0=JSON.stringify(p);const plan=enSim(p)['2027-02-08'].b;return plan})()"""); await pg.clock.set_fixed_time('2027-02-10T10:00:00+01:00')
    r=await J("""(()=>{const p=P();['2027-01-16','2027-01-23','2027-01-30','2027-02-06'].forEach((d,i)=>p.cardio.push({id:'k'+i,type:'velo',d,min:60,dist:22,rpe:3},{id:'r'+i,type:'course',d:addDaysISO(d,1),min:60,dist:11,rpe:3},{id:'s'+i,type:'course',d:addDaysISO(d,-2),min:75,dist:12,rpe:3}));save();render();const S=enSim(p)['2027-02-08'],W=enWeek(p,'2027-02-08');return [S.b,S.r,S.adj,(W.s.find(x=>x.k==='course'&&x.kind==='long')||{}).km]})()"""); print(a,r); ck('recalé sur le réel', r[0]<a*.6 and r[2]==1 and r[1]>18 and (r[3] or 0)<=12*1.1+.01)
    ck('semaines gardées', await J("Object.keys(P().endu.hist).includes('2027-01-11')")); await J("A.enPlan()"); ck('message', 'repart de ce que tu fais' in await pg.inner_text('#modal')); await pg.screenshot(path='shots/v311m.png')
    await J("document.querySelector('#modal [data-a=enOff]').click()"); await W(80); ck('mode coupé', await J("!enOn(P())&&P().endu.goals.length===2&&planFor(P(),'2027-02-08').cardio.natation.join()==='0'") and await pg.locator('#view [data-a=enPlan]').count()==0)
    await J("A.enGo()"); await W(60); await pg.click('[data-a=enBackOn]'); await W(80); ck('réactivé', await J("!!enOn(P())"))
    # vacances, sauvegarde, coach
    ck('vacances prioritaires', await J("(()=>{const p=P();p.vacs=[{id:'v',from:'2027-02-15',to:'2027-02-21',eq:[],weekdays:[0],cardio:{course:[2],natation:[],velo:[]},mobility:[],dur:30,mode:'pause'}];save();const w=planFor(p,'2027-02-15');const r=w.cardio.course.join()==='2'&&!w.cardio.velo.length;p.vacs=[];save();return r})()"))
    # sans programme de muscu ni épreuve
    await J("(()=>{const p=P();p.program=null;p.week=null;p.moves=[];p.endu=Object.assign(p.endu,{goals:[],fb:60,fr:25,d0:'2027-02-10',fx:[]});save();UI.tab='home';render()})()"); await W(60); ck('sans épreuve ni muscu', await J("(W=>W&&W.s.length>1&&Object.keys(enSim(P())).length===12)(enWeek(P(),'2027-02-15'))") and await pg.locator('#view [data-a=enPlan]').count()==1); await J("UI.tab='suivi';UI.suivi='cal';render()"); ck('calendrier', await pg.locator('.cday i.pl').count()>=3)
    # petits écrans et thème clair
    for w in (320,360):
      await pg.set_viewport_size({'width':w,'height':700}); await J("UI.tab='home';render()"); await W(40); ck(f'accueil {w}', await J("document.documentElement.scrollWidth<=innerWidth+1")); await J("A.enPlan()"); await W(40); ck(f'plan {w}', await over())
      for i in range(5): await J(f"enOpen({i})"); await W(30); ck(f'réglage {i+1} à {w}', await over())
      await pg.screenshot(path=f'shots/v311n{w}.png'); await J("closeModal()")
    print('ERRORS',errs); await b.close()
asyncio.run(main())
