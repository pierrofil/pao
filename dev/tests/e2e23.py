import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page(); J=pg.evaluate
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000)
    async def W(t=200): await pg.wait_for_timeout(t)
    await pg.goto('http://localhost:8765/index.html'); await W(300)
    await J("(()=>{const p=P();p.info.bw=75;pushE1(p,'squat_barre',100,'test');p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2});save();render()})()")
    await pg.click('[data-a=ciOpen]'); await W(); print('check-in', await pg.locator('[data-a=saveCheckin]').count())
    # recherche
    await pg.click('header [data-a=find]'); await pg.fill('#findQ','kettlebell'); await W(); print('recherche', (await pg.locator('#findL b').all_inner_texts())[:3]); await pg.fill('#findQ','pompes genoux'); await W(); print((await pg.locator('#findL b').all_inner_texts())[:3]); await pg.fill('#findQ','sauvegarde'); await W(); await pg.screenshot(path='shots/v30a.png'); await pg.locator('#findL [data-a=findGo]').first.click(); await W(); print('ouvre', await J("[UI.tab,document.querySelector('[data-fold=prof-save]').open]")); await pg.screenshot(path='shots/v30b.png')
    print('toutes', await J("(()=>{const bad=[];FIND.forEach((f,i)=>{try{A.findGo({dataset:{v:i}});closeModal();UI.wiz=null}catch(e){bad.push(f.t+' '+e.message)}});return [FIND.length,bad]})()"))
    await W(); await J("closeModal()") # « Coller une séance reçue » attend le presse-papiers
    # profil : tout est rangé, sections, tout déplier
    await J("UI.tab='prof';UI.open={};render()"); print('orphelins', await J("[...document.querySelectorAll('#view .wrap>.card')].map(titleOf)")); await pg.click('[data-fold=prof-look]>summary'); await W(); await pg.click('[data-a=look][data-v=light]'); await W(); print('reste ouvert', await J("document.querySelector('[data-fold=prof-look]').open")); await pg.screenshot(path='shots/v30c.png'); await pg.click('[data-a=look][data-v=dark]'); await pg.check('[data-flat]'); await W(); print('déplié', await J("document.querySelectorAll('.fold').length")); await pg.uncheck('[data-flat]'); await W(); print('replié', await J("document.querySelectorAll('.fold').length"))
    await J("UI.tab='prog';render()"); await W(); await pg.locator('.fold.sess>summary').nth(2).click(); await W(); print('séances ouvertes', await J("[...document.querySelectorAll('.fold.sess')].map(d=>d.open)"))
    # séance guidée
    await pg.locator('.fold.sess').nth(0).locator('[data-a=startSession]').click(); await W(); print('série active', await J("[curSet(DB.draft),document.querySelectorAll('.srow.cur').length]"))
    k0=await J("DB.draft.exercises[0].sets[0].kg"); await pg.click('.stp[data-k=kg] >> nth=1'); await pg.click('.stp[data-k=reps] >> nth=0'); print('réglage', k0, await J("[DB.draft.exercises[0].sets[0].kg,DB.draft.exercises[0].sets[0].reps]"))
    n=await J("DB.draft.exercises[0].sets.length")
    for _ in range(n): await pg.click('.srow.cur [data-a=setDone]'); await W(80)
    await W(500); print('replié', await J("[document.querySelectorAll('.exc.mini').length,curSet(DB.draft)]"), (await pg.inner_text('.exc.mini')).replace('\n',' | ')); await pg.screenshot(path='shots/v30d.png')
    print('nom visible', await J("(c=>c.top>=document.querySelector('#session .shead').getBoundingClientRect().bottom)(document.querySelector('.exc.now').getBoundingClientRect())"))
    print('visible', await J("(r=>r.top>100&&r.bottom<innerHeight-60)(document.querySelector('.srow.cur').getBoundingClientRect())")); await pg.click('[data-a=exReopen]'); await W(); print('rouvert', await J("document.querySelectorAll('.exc.mini').length"))
    # supersérie : alternance
    await J("(()=>{const s=DB.draft;s.exercises[1].ss=true;renderSession()})()"); seq=[]
    for _ in range(4): seq.append(await J("curSet(DB.draft).ei")); await pg.click('.srow.cur [data-a=setDone]'); await W(80)
    print('alternance', seq)
    while await J("!!curSet(DB.draft)"): await J("(c=>setDone(c.ei,c.si))(curSet(DB.draft))")
    await W(); await pg.screenshot(path='shots/v30e.png'); await pg.click('[data-a=finishSession]'); await pg.click('[data-a=finSave]'); await W()
    # contraste et débordement
    print('contraste', await J("""(()=>{const L=c=>{const a=c.match(/[\\d.]+/g).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]},R=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)},out=[];for(const th of ['dark','light']){DB.settings.theme=th;applyLook();const el=document.createElement('div');document.body.append(el);const c=v=>{el.style.color=`var(${v})`;return getComputedStyle(el).color};for(const t of ['--tx2','--tx3'])for(const b of ['--s1','--s2'])out.push(th+t+b+' '+R(c(t),c(b)).toFixed(1));el.remove()}DB.settings.theme='dark';applyLook();return out})()"""))
    for w in (320,360):
      await pg.set_viewport_size({'width':w,'height':700}); r=[]
      for t in ('home','prog','suivi','tools','prof'): await J(f"closeModal();UI.tab='{t}';UI.tool=null;render()"); r.append(await J("document.documentElement.scrollWidth-innerWidth"))
      print('débordement',w,r)
    print('ERRORS',errs); await b.close()
asyncio.run(main())
