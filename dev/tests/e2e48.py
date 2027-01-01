import asyncio
from datetime import datetime
from playwright.async_api import async_playwright
# v3.26 : aménager l’accueil (glisser, monter, masquer), Profil à une section ouverte, doses de mobilité entières
FILL="""(n)=>{const p=P();p.info.bw=75;DB.lastBackup=Date.now();DB.customSessions=[{id:'a1',name:'Renfo',items:[]}];p.objs=[{id:'a',ex:'dc_barre',kg:100,n:1,from:60,d:'2026-12-01'}];p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2,weekdays:[0,2,4]});p.program.weekdays=[0,2,4];
 for(let i=0;i<n;i++){const d=addDaysISO(todayISO(),-2*(n-i));p.sessions.push({id:'s'+i,d,start:Date.parse(d+'T18:00'),end:Date.parse(d+'T18:50'),name:'Full body A',min:50,srpe:6,exercises:[{ex:'dc_barre',role:'main',presc:{rpe:8},sets:[{type:'work',done:true,kg:60,reps:8,rpe:8}]}]})}
 sortSessions(p);save();UI.tab='home';render()}"""
KEYS="[...new Set([...document.querySelectorAll('#view .wrap>[data-hb]')].map(n=>n.dataset.hb))].join()"
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def phone(w=390,h=844,theme='dark',day='2027-01-20',**k):
      cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5,has_touch=True,is_mobile=True,timezone_id='Europe/Paris',locale='fr-FR',**k); pg=await cx.new_page(); pg.set_default_timeout(9000); pg.on('pageerror',lambda e:errs.append('JS '+str(e)))
      await pg.clock.set_fixed_time(datetime.fromisoformat(day+'T12:00:00+01:00')); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300); await pg.evaluate(f"(DB.settings.theme='{theme}',save(),render())"); return pg
    over=lambda pg: pg.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.sheet')].map(x=>x.scrollWidth))<=innerWidth")
    async def drag(pg,key,dy,steps=14): # vrai geste tactile
      bb=await pg.locator(f'#hbList [data-k={key}] .hbh').bounding_box(); x=bb['x']+20; y=bb['y']+22; s=await pg.context.new_cdp_session(pg); T=lambda t,p: s.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':p})
      await T('touchStart',[{'x':x,'y':y}])
      for i in range(1,steps+1): await T('touchMove',[{'x':x,'y':y+dy*i/steps}]); await pg.wait_for_timeout(20)
      await T('touchEnd',[]); await pg.wait_for_timeout(280)
    c=await phone(); J=c.evaluate; ck('nouveau : pas de bouton', await c.locator('.hbgo').count()==0); await J(FILL,8)
    k0=await J(KEYS); print(k0); ck('ordre d’origine', k0=='seance,objs,streak,custom,week,checkin' and not await J("'homeOrder' in DB.settings")); ck('chaque carte reconnue', await J("[...document.querySelectorAll('#view .wrap>.card')].every(n=>n.dataset.hb)"))
    await c.click('.hbgo'); await c.wait_for_timeout(450); ck('8 blocs', await c.locator('#hbList .hbr').count()==8); ck('zones tactiles', await J("[...document.querySelectorAll('#hbList button,#hbList .hbsw input')].every(x=>{const r=x.getBoundingClientRect();return r.height>=40&&r.width>=40})")); ck('largeur', await over(c)); await c.screenshot(path='shots/v326a.png')
    # glisser au doigt, vers le haut puis vers le bas
    await drag(c,'week',-330); o=await J("DB.settings.homeOrder.join()"); print(o); ck('glisser vers le haut', o.index('week')<o.index('objs') and 'drag' not in await J("document.querySelector('#hbList').innerHTML")); ck('l’accueil suit', (await J(KEYS)).startswith('seance,week'))
    await drag(c,'seance',150); o=await J("DB.settings.homeOrder"); print(o); ck('glisser vers le bas', o.index('seance')>=2); ck('lignes et réglage d’accord', await J("[...document.querySelectorAll('#hbList .hbr')].map(n=>n.dataset.k).join()===DB.settings.homeOrder.join()")); ck('la fenêtre n’a pas défilé', await J("document.querySelector('#modal .sheet').scrollTop")==0)
    # monter d’un cran, clavier
    i=o.index('checkin'); await c.click('#hbList [data-k=checkin] .hbu'); await c.wait_for_timeout(250); ck('monter', (await J("DB.settings.homeOrder")).index('checkin')==i-1); await c.focus('#hbList [data-k=checkin] .hbh'); await c.keyboard.press('ArrowDown'); ck('clavier', (await J("DB.settings.homeOrder")).index('checkin')==i and await J("document.activeElement.closest('.hbr').dataset.k")=='checkin')
    # masquer, réafficher
    await c.click('#hbList [data-k=checkin] .hbsw'); ck('masquer', 'checkin' not in await J(KEYS) and await J("DB.settings.homeHide.includes('checkin')")); await c.click('#hbList [data-k=checkin] .hbsw'); ck('réafficher', 'checkin' in await J(KEYS)); ck('la séance ne se masque pas', await c.locator('#hbList [data-k=seance] input').count()==0)
    await c.click('#modal summary'); await c.click('#modal [data-hbk=tons]',force=True); ck('kilos masqués', await c.locator('.tonhome').count()==0); await c.click('#modal [data-hbk=tons]',force=True)
    o=await J("DB.settings.homeOrder.join()"); await J("closeModal()"); await c.reload(); await c.wait_for_timeout(300); k=await J(KEYS); print(k); ck('gardé après fermeture', [x for x in o.split(',') if x in k.split(',')]==k.split(',')); await c.screenshot(path='shots/v326b.png',full_page=True)
    # toutes les actions sont encore là ; alertes et cartes de passage à leur place
    ck('actions', await J("(()=>{const a=new Set([...document.querySelectorAll('#view [data-a]')].map(x=>x.dataset.a));return ['startSession','express','seaSend','objOpen','weekGoals','funTotal','csStart','dayOpen','logCardio','ciOpen'].every(x=>a.has(x))})()"))
    ck('alerte en bas, sauvegarde en haut', await J("(()=>{const p=P();p.wellness=[3,2,1].map(k=>({d:addDaysISO(todayISO(),-k),sleep:3,stress:3,fatigue:3,doms:3,pain:5,zone:'x'}));DB.lastBackup=1;render();const L=[...document.querySelector('#view .wrap').children],a=L.findLastIndex(n=>n.classList.contains('alert')),h=L.map(n=>!!n.dataset.hb),r=a>h.lastIndexOf(true)&&h[0]===false;p.wellness=[];DB.lastBackup=Date.now();render();return r})()"))
    ck('séance en cours en haut', await J("(()=>{A.startSession({dataset:{v:'0'}});UI.sessionOpen=false;render();const r=!!document.querySelector('#view .wrap').firstElementChild.querySelector('[data-a=resumeSession]')&&!document.querySelector('.hbgo');DB.draft=null;save();render();return r})()"))
    ck('réglage abîmé ou ancien', await J("(()=>{const k=DB.settings.homeOrder;DB.settings.homeOrder=['week','zzz','week','seance'];const o=hbOrder();DB.settings.homeOrder=k;return o.length===8&&new Set(o).size===8&&o[0]==='week'&&o.indexOf('objs')>o.indexOf('seance')})()"))
    ck('objectif : « non merci » annulé si on réaffiche', await J("(()=>{const p=P(),o=p.objs;p.objs=[];p.objNo=1;homeSet();const i=document.querySelector('[data-hbk=objs]');i.click();i.click();const r=!p.objNo&&!!document.querySelector('#objAsk');p.objs=o;save();render();closeModal();return r})()"))
    # autres entrées, remise à zéro
    await J("A.findProf({dataset:{v:'look'}})"); await c.click('[data-fold=prof-look] [data-a=homeSet]'); ck('depuis Apparence', 'Aménager' in await c.inner_text('#modal')); await J("closeModal()"); ck('recherche', await J("findRows('organiser').includes('Aménager')"))
    await J("(UI.tab='home',render(),homeSet())"); await c.click('[data-a=hbReset]'); await c.click('#modal .btn.danger, #modal .btn.primary'); ck('comme au début', await J(KEYS)==k0 and not await J("'homeOrder' in DB.settings"))
    # bilan du mois pris en compte
    m=await phone(day='2027-01-03'); await m.evaluate(FILL,8); await m.evaluate("(DB.settings.homeOrder=['week','mois','seance','objs','endu','streak','custom','checkin'],save(),render())"); ck('bilan du mois', (await m.evaluate(KEYS)).startswith('week,mois,seance'))
    # === Profil : une section à la fois, le titre reste sous le doigt
    await J("(UI.open={},A.tab({dataset:{v:'prof'}}))"); await c.wait_for_timeout(1200); await c.click('[data-fold=prof-mouv]>summary'); await c.wait_for_timeout(100); y=await J("(scrollTo(0,document.querySelector('[data-fold=prof-salle]>summary').getBoundingClientRect().top+scrollY-300),document.querySelector('[data-fold=prof-salle]>summary').getBoundingClientRect().top)"); await c.click('[data-fold=prof-salle]>summary'); await c.wait_for_timeout(150)
    r=await J("[[...document.querySelectorAll('.fold[open]')].map(x=>x.dataset.fold).join(),document.querySelector('[data-fold=prof-salle]>summary').getBoundingClientRect().top]"); print(y,r); ck('une seule ouverte', r[0]=='prof-salle'); ck('titre à la même place', abs(r[1]-y)<3); await c.click('[data-fold=prof-salle]>summary'); await c.wait_for_timeout(80); ck('se referme', await c.locator('.fold[open]').count()==0)
    await J("A.findProf({dataset:{v:'look'}})"); await J("A.findProf({dataset:{v:'save'}})"); ck('recherche : une seule ouverte', await J("[...document.querySelectorAll('.fold[open]')].length")==1)
    # === mobilité : doses entières
    for w,th in ((390,'dark'),(320,'light')):
      e=await phone(w,640,th); await e.evaluate(FILL,8); await e.evaluate("(UI.tab='tools',UI.tool='mobi',render())"); await e.wait_for_timeout(1200); ck(f'doses {w}', await e.evaluate("[...document.querySelectorAll('.mobl .chip')].every(x=>{const r=x.getBoundingClientRect(),c=x.closest('.card').getBoundingClientRect();return r.right<=c.right-8&&x.scrollWidth<=x.clientWidth+1})")); await e.screenshot(path=f'shots/v326m{w}.png')
    await e.evaluate("(UI.tab='home',UI.tool=null,render(),homeSet())"); await e.wait_for_timeout(450); ck('320 px', await over(e)); await e.screenshot(path='shots/v326c.png')
    r=await phone(reduced_motion='reduce'); await r.evaluate(FILL,8); await r.evaluate("homeSet()"); await r.click('#hbList [data-k=week] .hbu'); ck('sans animation : déplacé quand même', (await r.evaluate("DB.settings.homeOrder")).index('week')==5)
    await b.close(); print('ERR' if errs else 'TOUT OK',errs)
    if errs: raise SystemExit(1)
asyncio.run(main())
