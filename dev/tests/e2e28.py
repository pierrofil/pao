import asyncio
from playwright.async_api import async_playwright
# vendredi 25/12/2026, 18 h ; plan lun/mer/ven
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    cx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris'); pg=await cx.new_page(); J=pg.evaluate; W=pg.wait_for_timeout
    await pg.clock.install(time='2026-12-25T18:00:00+01:00')
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await W(400)
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    ck('date', await J("todayISO()")=='2026-12-25')
    await J("""(()=>{const p=P();p.info.bw=80;pushE1(p,'squat_barre',100,'test','2026-12-01');p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2});p.program.weekdays=[0,2,4];p.program.cardio={course:[1],natation:[],velo:[]};p.program.mobility=[];p.lastWiz={weekdays:[0,2,4],cardio:{course:[1],natation:[],velo:[]},mobility:[]};
      window.mk=(id,d,kg)=>({id,d,start:Date.parse(d+'T17:00:00+01:00'),end:Date.parse(d+'T18:00:00+01:00'),min:60,srpe:7,name:'Séance '+id,exercises:[{ex:'squat_barre',role:'main',presc:{},sets:[{kg,reps:5,rpe:9,done:true,type:'work'}]}]});
      p.sessions.push(mk('A','2026-12-21',100),mk('B','2026-12-24',104));replayE1(p,['squat_barre']);p.cardio.push({id:'c1',type:'course',d:'2026-12-22',min:40,dist:8,rpe:5,end:Date.parse('2026-12-22T19:00:00+01:00')});save();UI.tab='home';render()})()"""); await W(100)
    day=lambda d:f'.days7 [data-day="{d}"]'
    ck('semaine', await J("[...document.querySelectorAll('.days7 [data-day]')].map(n=>n.textContent.replace(/\\D*\\d+/,'')+(n.querySelector('.done')?'+':'')).join('|')")=='MU+|CO+||MU+|MU||'); print(await J("[...document.querySelectorAll('.days7 [data-day]')].map(n=>n.getAttribute('aria-label'))"))
    ck('mercredi manqué remplacé par jeudi', await J("planLeft(P(),'2026-12-21').map(x=>x.d).join()")=='2026-12-25')
    await J("document.querySelector('.days7').scrollIntoView({block:'center'})"); await pg.screenshot(path='shots/v35a.png')
    # vrai appui long au doigt : séance B du jeudi au mercredi
    cdp=await cx.new_cdp_session(pg)
    async def touch(a,b_,hold=350,shot=None):
      f=await pg.locator(a).bounding_box(); t=await pg.locator(b_).bounding_box(); P=lambda q:(q['x']+q['width']/2,q['y']+q['height']/2); (x,y),(u,v)=P(f),P(t)
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]}); await pg.clock.run_for(hold); await W(60)
      for i in range(1,9): await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+(u-x)*i/8,'y':y+(v-y)*i/8}]}); await W(12)
      if shot: await pg.screenshot(path=shot)
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); await W(80); await pg.clock.run_for(500)
    e0=await J("JSON.stringify(P().e1rm.squat_barre)"); await touch(day('2026-12-24'),day('2026-12-23'),shot='shots/v35b.png'); await W(80)
    r=await J("(s=>[s.d,new Date(s.start).toISOString(),new Date(s.end).toISOString(),P().sessions.map(x=>x.id).join('')])(P().sessions.find(x=>x.id==='B'))"); print(r); ck('glissée au doigt', r[0]=='2026-12-23' and r[1]=='2026-12-23T16:00:00.000Z' and r[2]=='2026-12-23T17:00:00.000Z'); ck('1RM à la bonne date', await J("P().e1rm.squat_barre.filter(h=>h.src==='seance').map(h=>h.d).join()")=='2026-12-21,2026-12-23'); ck('aucune fenêtre ouverte', await J("!document.querySelector('#modal.open')"))
    await pg.screenshot(path='shots/v35c.png'); await pg.click('#undo [data-a=mvUndo]'); ck('annulé', await J("P().sessions.find(x=>x.id==='B').d")=='2026-12-24' and await J("JSON.stringify(P().e1rm.squat_barre)")==e0)
    # balayage rapide = défilement, rien ne bouge ; futur refusé pour une faite
    await touch(day('2026-12-24'),day('2026-12-21'),hold=0); ck('balayage sans effet', await J("P().sessions.find(x=>x.id==='B').d")=='2026-12-24'); await J("document.querySelector('.days7').scrollIntoView({block:'center'})")
    await touch(day('2026-12-24'),day('2026-12-26')); ck('futur refusé', await J("P().sessions.find(x=>x.id==='B').d")=='2026-12-24' and 'futur' in await pg.inner_text('#toast'))
    # prévue du vendredi au dimanche, puis chaque semaine
    await touch(day('2026-12-25'),day('2026-12-27')); ck('prévue déplacée', await J("JSON.stringify(P().moves)")=='[{"k":"weekdays","from":"2026-12-25","to":"2026-12-27"}]' and await J("planLeft(P(),'2026-12-21').map(x=>x.d).join()")=='2026-12-27'); ck('objectif inchangé', await J("weeklyGoal(P())")==3); ck('planning habituel intact', await J("P().program.weekdays.join()")=='0,2,4')
    await pg.screenshot(path='shots/v35d.png'); await pg.click('#undo [data-a=mvEver]'); ck('chaque semaine', await J("[P().program.weekdays.join(),P().lastWiz.weekdays.join(),P().moves.length].join('/')")=='0,2,6/0,2,6/0')
    await J("P().program.weekdays=[0,2,4];P().lastWiz.weekdays=[0,2,4];save();render()")
    # en deux touches
    await pg.click(day('2026-12-25')); await W(80); await pg.screenshot(path='shots/v35e.png'); ck('nom de la séance', await J("P().program.templates[0].name") in await pg.inner_text('#modal')); await pg.click('[data-a=mvPick]'); await W(80); await pg.screenshot(path='shots/v35f.png'); ck('passé bloqué', await pg.locator('#modal [data-day],#modal .cday:disabled').count()>=24); await pg.click('#modal .row [data-a=mvTo]:has-text("Demain")'); ck('demain', await J("P().moves[0].to")=='2026-12-26')
    # déjà déplacée : on la redéplace, puis retour au jour d'origine
    await J("mvDo(planOn(P(),'2026-12-26'),'2026-12-29')"); ck('semaine suivante', await J("[P().moves.length,P().moves[0].from,P().moves[0].to,weeklyGoal(P(),'2026-12-21'),weeklyGoal(P(),'2026-12-28')].join()")=='1,2026-12-25,2026-12-29,2,4'); await J("mvDo(planOn(P(),'2026-12-29').filter(x=>x.k==='weekdays'),'2026-12-25')"); ck('retour = effacé', await J("P().moves.length")==0)
    ck('doublon refusé', 'déjà prévue' in await J("mvWhy(P(),planOn(P(),'2026-12-25')[0],'2026-12-28')"))
    # calendrier du mois
    await J("undoHide();UI.tab='suivi';UI.suivi='cal';render()"); await W(80); await pg.screenshot(path='shots/v35g.png'); ck('prévu visible', await pg.locator('.cday i.pl').count()==4); ck('rien de prévu avant cette semaine', await J("!document.querySelector('[data-day=\"2026-12-16\"] i')"))
    await J("P().sessions.push(mk('C','2026-12-22',90));save();render()"); await touch('.calg [data-day="2026-12-22"]','.calg [data-day="2026-12-19"]'); await W(60); ck('choix si plusieurs', await pg.locator('[data-a=mvSome]').count()==3); await pg.screenshot(path='shots/v35h.png'); await pg.click('[data-a=mvSome][data-v=all]'); ck('tout déplacé', await J("doneOn(P(),'2026-12-19').length")==2 and await J("new Date(P().cardio[0].end).toISOString()")=='2026-12-19T18:00:00.000Z'); await pg.click('#undo [data-a=mvUndo]'); ck('tout annulé', await J("doneOn(P(),'2026-12-22').length")==2)
    # souris
    m=await (await b.new_context(viewport={'width':900,'height':900})).new_page(); m.on('pageerror',lambda e:errs.append(str(e))); await m.goto('http://localhost:8765/index.html'); await m.wait_for_timeout(300)
    await m.evaluate("(()=>{const p=P();p.sessions.push({id:'z',d:addDaysISO(todayISO(),-1),min:30,srpe:5,name:'Z',exercises:[]});save();UI.tab='suivi';UI.suivi='cal';render()})()"); y,t=await m.evaluate("[addDaysISO(todayISO(),-1),todayISO()]")
    if y[:7]==t[:7]:
      f=await m.locator(f'.calg [data-day="{y}"]').bounding_box(); g=await m.locator(f'.calg [data-day="{t}"]').bounding_box(); await m.mouse.move(f['x']+20,f['y']+20); await m.mouse.down(); await m.mouse.move(f['x']+40,f['y']+22); await m.mouse.move(g['x']+20,g['y']+20,steps=5); await m.mouse.up(); await m.wait_for_timeout(100); ck('souris', await m.evaluate("P().sessions[0].d===todayISO()&&!document.querySelector('#modal.open')"))
    # depuis la fiche, et ajout à une date
    await J("A.viewSession({dataset:{v:'A'}})"); await pg.click('[data-a=mvSess]'); await pg.click('#modal .cday[data-v="2026-12-20"]'); ck('depuis la fiche', await J("P().sessions[0].d")=='2026-12-20')
    await J("undoHide()"); await pg.click('.calg [data-day="2026-12-18"]'); await pg.click('[data-a=mvAdd]'); await pg.click('[data-a=logCardio][data-v=natation]'); ck('date reprise', await pg.input_value('#modal input[type=date]')=='2026-12-18'); await J("Object.assign(UI.cardio,{min:'30',rpe:4});A.saveCardio()"); ck('ajout au bon jour', await J("P().cardio.some(c=>c.type==='natation'&&c.d==='2026-12-18')")); await J("A.logCardio({dataset:{v:'velo'}})"); ck('date du jour ensuite', await J("UI.cardio.d")=='2026-12-25')
    await J("closeModal();UI.pastD=null;A.pastNew();UI.pastD='2026-12-17';A.pastGo({dataset:{k:'vide',v:''}})"); ck('séance oubliée', await J("UI.se.s.d")=='2026-12-17')
    # vacances + déplacement ; coach
    ck('vacances', await J("(()=>{closeModal();const p=P();p.vacs=[{id:'v',from:'2026-12-28',to:'2027-01-03',eq:[],weekdays:[1],cardio:{course:[],natation:[],velo:[]},mobility:[],mode:'pause'}];p.moves=[{k:'weekdays',from:'2026-12-29',to:'2026-12-31'}];const r=[planFor(p,'2026-12-28').weekdays.join(),weeklyGoal(p,'2026-12-28')].join('/');p.vacs=[];p.moves=[];save();return r})()")=='3/1')
    ck('coach : date changée', await J("(()=>{const p=P(),q=newProfile('C');syncMerge(q,syncRead(JSON.stringify(syncPayload(p,{}))));p.coach={on:true,sent:Date.now()+1};const a=syncTodo(p);mvDo(doneOn(p,'2026-12-24'),'2026-12-23');p.sessions.find(s=>s.id==='B').mvAt+=10;const n=syncTodo(p);syncMerge(q,syncRead(JSON.stringify(syncPayload(p,{}))));return a===0&&n===1&&q.sessions.length===p.sessions.length&&q.e1rm.squat_barre.filter(h=>h.src==='seance').length===p.e1rm.squat_barre.filter(h=>h.src==='seance').length&&!q.e1rm.squat_barre.some(h=>h.d==='2026-12-24')})()"))
    for w in (320,360):
      await pg.set_viewport_size({'width':w,'height':640}); o=[]
      for q in ("UI.tab='home';render()","UI.tab='suivi';UI.suivi='cal';render()"): await J("closeModal();"+q); o.append(await J("document.documentElement.scrollWidth-innerWidth"))
      await J("dayModal('2026-12-23')"); o.append(await J("document.querySelector('.sheet').scrollWidth-document.querySelector('.sheet').clientWidth")); await J("UI.mvL&&mvOpen(UI.mvL,UI.mvD)"); o.append(await J("document.querySelector('.sheet').scrollWidth-document.querySelector('.sheet').clientWidth")); ck(f'débordement {w} {o}', max(o)<=0)
    print('ERRORS',errs); await b.close()
asyncio.run(main())
