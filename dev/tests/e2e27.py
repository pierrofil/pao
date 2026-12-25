import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page(); J=pg.evaluate; W=pg.wait_for_timeout
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await W(400)
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    # calcul : exemple de l'article (somme 10, moyenne 2 = intermédiaire) et bornes
    S=lambda a,sx='M',bw=80: J("([a,s,b])=>{const r=nvScore(a,s,b);return [r.lv,r.raw,Math.round(r.mean*100)/100,r.act]}",[a,sx,bw])
    e={'dc_barre':40,'squat_barre':60,'sdt':70}
    r=await S({'time':1,'stop':4,'past':2,'tech':2,'e1':e,'act':0,'sport':0}); print(r); ck('exemple article', r[0]==2 and r[2]==2)
    ck('bornes hommes', await J("[47.9,48,79.9,80,96,96.1].map(k=>nvForce({e1:{dc_barre:k}},'M',80).pt).join()")=='1,2,2,3,3,4'); ck('bornes femmes', await J("[35.9,36,59.9,60,78,78.1].map(k=>nvForce({e1:{squat_barre:k}},'F',60).pt).join()")=='1,2,2,3,3,4')
    ck('jamais', (await S({'time':0,'act':2,'sport':2}))[0]==1); ck('très avancé -> 3', (await S({'time':4,'stop':4,'past':4,'tech':4,'e1':{'squat_barre':130}}))[:2]==[3,4]); ck('sans force', (await S({'time':3,'stop':4,'past':3,'tech':3,'e1':{}},'',None))[0]==3)
    # parcours débutant complet, au doigt
    await pg.screenshot(path='shots/v34a.png'); await pg.click('[data-a=nvGo]'); await W(100); await pg.screenshot(path='shots/v34b.png')
    async def pick(v): await pg.click(f'.nvo [data-v="{v}"]'); await W(60)
    await pick(0); await pick(1); await pick(0); ck('questions sautées', 'pompe' in await pg.inner_text('#modal h2')); await pg.screenshot(path='shots/v34c.png'); await pg.click('[data-a=nvBack]'); ck('retour', 'muscu' in await pg.inner_text('#modal h2')); await pick(0)
    await pick('pompes_genoux'); await pg.click('[data-a=nvNumNo]'); await pick('tractions_assist'); await pick('squat_chaise'); await pick('box_montee'); await pg.screenshot(path='shots/v34d.png'); await pick(1); await W(100); await pg.screenshot(path='shots/v34e.png')
    ck('alerte santé', 'médecin' in await pg.inner_text('#modal')); await pg.click('[data-a=nvApply]'); await W(150); await pg.screenshot(path='shots/v34f.png')
    r=await J("[P().info.level,P().info.public,P().lvTest,vSub(P(),'pompes'),vSub(P(),'tractions'),vSub(P(),'squat_goblet'),vSub(P(),'box_jump'),UI.wiz.level,UI.wiz.public]"); print(r); ck('appliqué', r[0]==1 and r[1]=='sante' and r[3:7]==['pompes_genoux','tractions_assist','squat_chaise','box_montee'] and r[7]==1 and r[8]=='sante')
    ck('santé non enregistrée', await J("!/\"sante\":1|nvSante/.test(localStorage.getItem('pao_db_v1'))&&!('sante' in P().lvTest)"))
    # parcours confirmé avec charges
    await J("P().info.public='standard';A.nvGo()"); 
    for v in (2,2,3,4,3,3): await pick(v)
    await W(80); await pg.screenshot(path='shots/v34g.png'); await pg.fill('[data-nk=squat_barre]','100'); await pg.click('[data-a=nvForm]'); await W(60); ck('reps exigées', await pg.locator('[data-nk]').count()==3); await pg.fill('[data-nr=squat_barre]','5'); await pg.click('[data-a=nvForm]'); ck('sexe et poids exigés', await pg.locator('[data-nk]').count()==3)
    await pg.select_option('#nvSex','M'); await pg.fill('#nvBw','80'); await pg.click('[data-a=nvForm]'); await W(60); await pg.click('[data-a=nvBack]'); ck('saisie gardée', await pg.input_value('[data-nk=squat_barre]')=='100'); await pg.click('[data-a=nvForm]')
    for v in ('pompes','tractions'): await pick(v); await pg.click('[data-a=nvNumNo]')
    for v in ('squat_goblet','box_jump',0): await pick(v)
    await W(100); await pg.screenshot(path='shots/v34h.png'); await J("document.querySelector('.sheet').scrollTop=9999"); await pg.click('[data-a=nvApply]'); await W(100)
    r=await J("[P().info.level,P().info.bw,currentE1(P(),'squat_barre'),vSub(P(),'pompes'),vSub(P(),'box_jump'),P().lvTest]"); print(r); ck('avancé', r[0]==3 and r[1]==80 and r[2]>110 and r[3]=='pompes' and r[4]=='box_jump')
    # recommencer : le 1RM connu est repris, rien n'est ajouté en double
    n=await J("P().e1rm.squat_barre.length"); await J("A.nvGo()")
    for v in (2,2,3,4,3,3): await pick(v)
    ck('1RM connu', '1RM connu' in await pg.inner_text('#modal')); await pg.click('[data-a=nvForm]')
    for v in ('pompes','tractions'): await pick(v); await pg.click('[data-a=nvNumNo]')
    for v in ('squat_goblet','box_jump',0): await pick(v)
    await pg.click('[data-a=nvApply]'); ck('pas de doublon', await J(f"P().e1rm.squat_barre.length==={n}"))
    # profil, coach, écrans étroits
    await J("UI.tab='prof';UI.open={'prof-fiche':true};render()"); await W(100); await pg.screenshot(path='shots/v34i.png'); ck('carte profil', 'Avancé' in await pg.inner_text('[data-fold=prof-fiche]'))
    ck('coach', await J("(()=>{const d=syncRead(JSON.stringify(syncPayload(P(),{})));const q=newProfile('C');syncMerge(q,d);return q.lvTest.lv===3&&q.lvTest.act===2})()"))
    ck('coach piégé', await J("(()=>{const d=syncRead(JSON.stringify({...syncPayload(P(),{}),lvTest:{d:'2026-01-01',lv:'<b>',raw:9,act:77}}));const q=newProfile('C');syncMerge(q,d);return !q.lvTest})()"))
    await J("P().lvTest.d='2026-01-01';render()"); ck('re-test après 3 mois', 'plus de 3 mois' in await pg.inner_text('[data-fold=prof-fiche]'))
    for w in (320,360):
      await pg.set_viewport_size({'width':w,'height':640}); o=[]
      for i in range(0,14): await J(f"UI.nv={{i:{i},a:{{time:3,tech:3,e1:{{}},pu:'pompes_hautes',tr:'tractions',ch:'squat_goblet',saut:'box_montee',act:1,sport:1,stop:4,past:3,sante:1}},had:{{}},sex:'F',bw:60}};nvDraw()"); o.append(await J("document.querySelector('.sheet').scrollWidth-document.querySelector('.sheet').clientWidth"))
      await J("UI.nv.i=99;nvDraw()"); o.append(await J("document.querySelector('.sheet').scrollWidth-document.querySelector('.sheet').clientWidth")); ck(f'débordement {w} {max(o)}', max(o)<=0)
    print('ERRORS',errs); await b.close()
asyncio.run(main())
