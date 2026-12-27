import asyncio,json
from playwright.async_api import async_playwright
# mode vélo et course : étapes de stage, part du relais, épreuve d'étape, fichier de réglages
ST=[(83,2500),(104,2020),(87,2030),(106,3200),(94,2530),(127,2920),(71,1700)]
F={"type":"pao-endu","v":1,"goals":[{"t":"course","n":"Trail","d":"2027-05-08","km":42,"dp":1386},{"t":"t24","n":"T24 Luxembourg","d":"2027-05-29","team":2,"pb":50,"pr":60},{"t":"stage","n":"Montagne","d":"2027-07-18","days":7,"st":[{"km":a,"dp":b} for a,b in ST]}],"b0":70,"r0":30,"lb0":50,"lr0":14,"ht":True,"fx":[{"k":"natation","d":1,"min":60,"n":"Natation"},{"k":"course","d":2,"min":60,"km":8,"hard":True,"n":"VMA"}]}
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    cx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris',accept_downloads=True); pg=await cx.new_page(); J=pg.evaluate; W=pg.wait_for_timeout
    await pg.clock.install(time='2026-12-28T10:00:00+01:00')
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await W(400)
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    over=lambda: J("document.querySelector('#modal .sheet').scrollWidth<=document.querySelector('#modal .sheet').clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1")
    # fichier reçu : rien d'enregistré avant la fin
    await J("t=>handleImport(t,'sync')",json.dumps(F)); await W(80); ck('réglages reçus', 'Réglages reçus' in await pg.inner_text('#modal') and await J("!P().endu&&UI.en.st===1&&UI.en.e.b0===70&&UI.en.e.lr0===14&&UI.en.e.ht===true"))
    await J("UI.en.st=0;enWiz()"); await W(60); await pg.locator('[data-a=enSt]').scroll_into_view_if_needed(); await pg.screenshot(path='shots/v312a.png'); ck('7 étapes', await pg.locator('.enst tr').count()==8 and await pg.input_value('[data-en="goals.2.st.3.dp"]')=='3200')
    await pg.fill('[data-en="goals.2.days"]','8'); await pg.locator('[data-en="goals.2.days"]').blur(); await W(80); ck('le nombre de lignes suit', await pg.locator('.enst tr').count()==9); await pg.fill('[data-en="goals.2.st.7.km"]','50'); ck('étape ajoutée', await J("UI.en.e.goals[2].st[7].km==='50'")); await pg.fill('[data-en="goals.2.days"]','7'); await pg.locator('[data-en="goals.2.days"]').blur(); await W(80)
    for w in (320,390):
      await pg.set_viewport_size({'width':w,'height':844}); await W(40); ck(f'étapes sans débordement {w}', await over())
    for _ in range(4): await pg.click('[data-a=enFwd]'); await W(60)
    ck('dernière étape', 'Ton plan' in await pg.inner_text('#modal') and await J("!P().endu")); await pg.click('[data-a=enSave]'); await W(120); ck('activé', await J("enOn(P()).goals.length===3"))
    r=await J("""(()=>{const p=P(),S=enSim(p),K=Object.keys(S),o={};let lg=14;o.run=K.every(w=>{const m=Math.max(0,...enWeek(p,w).s.filter(x=>x.k==='course').map(x=>x.km)),ok=m<=lg*1.1+.01;if(S[w].ph.up)lg=Math.max(lg,m);return ok});o.lg=lg;
      o.need=[S['2027-04-19'].n.lr,S['2027-04-19'].n.r].map(Math.round).join();o.avant=S['2027-04-26'].ph.k;const T=enWeek(p,'2027-05-03');o.trail=T.ph.k==='etape'&&!T.s.some(x=>x.hard||x.kind==='long')&&T.s.every(x=>x.d<4);const R=enWeek(p,'2027-05-10');o.rec=R.ph.k==='recup'&&!R.s.some(x=>x.hard)&&R.s.filter(x=>x.k==='course').every(x=>x.km<=6&&x.d>=3);
      const L=K.filter(w=>w<'2027-05-29'&&S[w].ph.k==='constr').map(w=>S[w].dk);o.dk=Math.min(...L);o.dk2=S['2027-06-21'].dk;o.vma=enWeek(p,'2027-01-04').s.find(x=>x.hard).km;o.max=enNeed(p.endu,p.endu.goals[1]).kr;const A=stAvg(p.endu.goals[2]);o.st=[A.n,A.tk,A.td,A.hard].join();o.two=['2027-06-14','2027-06-21','2027-06-28'].some(w=>enWeek(p,w).s.some(x=>x.kind==='long2'));return o})()"""); print(r)
    ck('+10 % sur toutes les courses', r['run'] and r['lg']>=24); ck('trail pris en compte avant le T24', r['need']=='32,48' and r['avant']=='affut'); ck('semaine du trail', r['trail']); ck('récupération', r['rec']); ck('dénivelé préparé tôt', r['dk']>12.5 and r['dk2']>23); ck('km réels de la VMA', r['vma']==8); ck('part du relais', abs(r['max']-8*.6*9.5)<.1); ck('étapes', r['st']=='7,672,16900,3'); ck('deux jours de suite', r['two'])
    await J("UI.enW='2027-07-19';enPlanModal(1)"); await W(80); t=await pg.inner_text('#modal'); ck('étapes dans la semaine', 'J4 · 106 km' in t and 'J7 · 71 km' in t); await pg.screenshot(path='shots/v312b.png'); ck('plan', await over())
    for s in await pg.locator('#modal details summary').all(): await s.click()
    t=await pg.inner_text('#modal'); ck('explication du stage', '7 étapes' in t and 'jour 4' in t); print(t[t.index('Trail :'):][:900])
    # envoi au binôme : parts complétées, volumes non transmis
    async with pg.expect_download(timeout=20000) as dl: await pg.click('[data-a=enSend]')
    x=json.loads(open(await (await dl.value).path(),encoding='utf8').read()); ck('fichier du binôme', x['type']=='pao-endu' and x['mate']==1 and 'b0' not in x and 'av' not in x and len(x['goals'])==3)
    await J("closeModal();DB.profiles.z=newProfile('Z');DB.profiles.z.id='z';DB.active='z';save();render()"); await J("t=>handleImport(t,'sync')",json.dumps(x)); await W(60); ck('part inversée', await J("UI.en.st===0&&UI.en.e.goals.find(g=>g.t==='t24').pr===40&&UI.en.e.goals.find(g=>g.t==='t24').pb===50&&UI.en.e.b0===30")); await J("closeModal()")
    # fichier piégé
    bad={"type":"pao-endu","goals":[{"t":"stage","n":"<img src=x onerror=window.X=1>","d":"2027-07-18","days":9e9,"st":[{"km":"<b>","dp":-5},{"km":60}]},{"t":"__proto__","d":"2027-01-01"},{"t":"course","d":"pas une date"}],"fx":[{"k":"constructor","d":1},{"k":"course","d":99}],"av":[1,2],"alt":{"5":7},"b0":-4,"vb":9999}
    await J("t=>handleImport(t,'sync')",json.dumps(bad)); await W(100); ck('fichier piégé neutralisé', await J("window.X===undefined&&UI.en.e.goals.length===1&&UI.en.e.goals[0].days===60&&UI.en.e.fx.length===0&&UI.en.e.av.length===7&&UI.en.e.b0===0&&UI.en.e.vb===50&&!Object.keys(UI.en.e.alt).length")); await J("closeModal()")
    await J("handleImport('{\"type\":\"pao-endu\"','sync')"); ck('fichier cassé', 'illisible' in await pg.inner_text('#toast'))
    print('ERRORS',errs); await b.close()
asyncio.run(main())
