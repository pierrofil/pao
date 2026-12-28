import asyncio,re
from urllib.parse import unquote
from playwright.async_api import async_playwright
# envoyer une séance par WhatsApp, la recevoir chez le coaché
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    async def phone(**k):
      cx=await b.new_context(**{'viewport':{'width':390,'height':844},'device_scale_factor':1.5,'has_touch':True,'is_mobile':True,'timezone_id':'Europe/Paris','permissions':['clipboard-read','clipboard-write'],**k}); pg=await cx.new_page(); pg.set_default_timeout(5000); pg.on('pageerror',lambda e:errs.append(str(e))); await pg.route('https://wa.me/**',lambda r:r.fulfill(body='wa')); await cx.route('https://wa.me/**',lambda r:r.fulfill(body='wa')); return pg
    U='http://localhost:8765/index.html'
    over=lambda pg: pg.evaluate("(m=>(!m||m.scrollWidth<=m.clientWidth+1)&&document.documentElement.scrollWidth<=innerWidth+1)(document.querySelector('#modal .sheet'))")
    # ---------- coach
    c=await phone(); await c.goto(U); await c.wait_for_timeout(400); J=c.evaluate
    await J("""(()=>{const p=P();p.info.bw=80;p.program=generateProgram(p,{...defaultWiz(),goal:'force',days:3,level:2});DB.customEx={cx_t:{id:'cx_t',n:'Pont du coach',p:'hinge',t:'comp',load:'poids',m:['fess'],s:[],eq:[],cues:['Serre les fessiers']}};registerCustomEx();
      DB.customSessions=[{id:'a1',name:'Haut du corps *express*',notes:'',items:[{ex:'dc_barre',role:'main',sets:4,rMin:6,rMax:8,rpe:8,rest:150,ss:false},{ex:'rowing_barre',role:'acc',sets:3,rMin:10,rMax:12,rpe:8,rest:90,ss:true},{ex:'planche',role:'core',sets:3,rMin:30,rMax:45,rpe:null,rest:90,ss:false},{ex:'cx_t',role:'acc',sets:2,rMin:12,rMax:12,rpe:null,rest:90,ss:false}]}];save();UI.tab='home';render()})()""")
    ex=await J("DB.customSessions[0].items.map(i=>!!EX[i.ex]).join()"); print('exos',ex)
    if 'false' in ex:
      await J("(()=>{const f=(t,l)=>Object.values(EX).find(x=>x.t===t&&x.load===l&&!x.custom).id,I=DB.customSessions[0].items;I[0].ex='dc_barre' in EX?'dc_barre':f('comp','barre');I[1].ex='rowing_barre' in EX?'rowing_barre':f('comp','halteres');I[2].ex='planche' in EX?'planche':Object.values(EX).find(x=>x.t==='core'&&x.timed).id;save()})()")
    ck('bouton sur la séance du jour', await c.locator('#view [data-a=seaSend]').count()==1); await c.screenshot(path='shots/v318a.png')
    await J("A.tool({dataset:{v:'seances'}})"); await c.click('[data-a=seaSend][data-v="c|a1"]'); await c.wait_for_timeout(200)
    await c.fill('[data-sea=by]','Coach'); await c.fill('[data-sea=no]','Va doucement & souffle <b>bien</b>'); await c.wait_for_timeout(500); await c.screenshot(path='shots/v318b.png'); ck('fenêtre d’envoi', await over(c))
    h=await c.get_attribute('#seaWA','href'); t=unquote(h.split('text=',1)[1]); print(t); ck('lien WhatsApp', h.startswith('https://wa.me/?text=') and '&' not in h.split('text=',1)[1])
    ck('message lisible', t.startswith('💪 *Haut du corps express* (de Coach)') and '4 × 6-8, RPE 8' in t and '2A.' in t and '2B.' in t and '30-45 s' in t and 'Pont du coach' in t)
    async with c.context.expect_page() as np: await c.click('#seaWA')
    ck('WhatsApp s’ouvre', (await np.value).url.startswith('https://wa.me/?text='))
    link=re.search(r'https?://\S+#r=[\w-]+',t).group(0); code=link.split('#r=')[1]; print('longueur du lien',len(link)); ck('lien court', len(link)<1200)
    raw=await J("c=>unpackCode(c).then(d=>JSON.stringify(d))",code); ck('ni charge ni historique', not re.search(r'"kg"|e1rm|sessions|"bw"',raw))
    # autres départs
    for k in ("p|0","p|1"): await J(f"seaSend('{k}')"); ck('programme '+k, await J("UI.sea.it.length>=3&&UI.sea.it.every(i=>i.sets>0&&i.rMin>0&&i.rest>=0)"))
    await J("closeModal();A.startSession({dataset:{v:0}})"); await J("A.sessionMenu()"); await c.click('#modal [data-a=seaSend]'); ck('séance en cours', await J("UI.sea.it.length===DB.draft.exercises.length")); await J("closeModal();DB.draft.exercises.forEach(e=>e.sets.forEach(x=>{x.kg=x.kg||40;x.reps=x.reps||8;x.done=true}));save();finishSession();UI.fin.srpe=7;finSave()"); await c.wait_for_timeout(80)
    await J("A.viewSession({dataset:{v:P().sessions[0].id}})"); await c.click('#modal [data-a=seaSend]'); ck('séance faite', await J("UI.sea.it.length===P().sessions[0].exercises.length")); await J("closeModal();A.seaPick()"); ck('choix', await c.locator('#modal [data-a=seaSend]').count()>=5 and await over(c)); await c.screenshot(path='shots/v318c.png')
    await J("closeModal();UI.tab='home';render();A.muscles&&0"); 
    # ---------- coaché, lien ouvert depuis WhatsApp
    a=await phone(); await a.goto(U); await a.wait_for_timeout(300); A=a.evaluate; await A("(()=>{const p=P();p.info.bw=60;p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:1});save()})()")
    await a.goto('about:blank'); await a.goto(U+'#r='+code); await a.wait_for_timeout(700); m=await a.inner_text('#modal'); ck('reçue au clic sur le lien', 'Envoyée par Coach' in m and 'Va doucement' in m and '<b>' not in m and 'Pont du coach' in m and '4 × 6-8' in m); ck('adresse nettoyée', '#r=' not in a.url); await a.screenshot(path='shots/v318d.png'); ck('fenêtre reçue', await over(a))
    n0=await A("weekSlots(P().program,P().program.plan[0],P().program.progress.idx,P()).length"); await a.click('[data-a=seaAdd]'); await a.wait_for_timeout(80); ck('ajoutée à la prévue', 'de Coach' in await a.inner_text('.seaadd')); await a.screenshot(path='shots/v318e.png')
    await a.click('#view .card.hl [data-a=startSession]'); await a.wait_for_timeout(80); r=await A("[DB.draft.exercises.length,DB.draft.exercises.slice(-4).map(e=>e.sets.filter(x=>x.type==='work').length+'x'+e.presc.rMin+'-'+e.presc.rMax).join(),DB.draft.notes,DB.draft.fromNext,DB.draft.exercises.slice(-5)[0].ss]"); print(n0,r); ck('exercices à la fin', r[0]>=n0+4 and r[1]=='4x6-8,3x10-12,3x30-45,2x12-12' and 'Coach' in r[2] and r[3] is True and not r[4])
    await A("(()=>{DB.draft.exercises.forEach(e=>e.sets.forEach(x=>{x.reps=x.reps||8;x.done=true}));finishSession();UI.fin.srpe=6;finSave()})()"); await a.wait_for_timeout(80); ck('ajout consommé, programme avancé', await A("!P().addOn&&P().program.progress.idx===1")); await A("closeModal()")
    # appli déjà ouverte : seul le # change
    await A(f"location.hash='r={code}'"); await a.wait_for_timeout(300); ck('appli déjà ouverte', 'Haut du corps' in await a.inner_text('#modal')); await a.click('[data-a=seaKeep]'); await a.wait_for_timeout(80); ck('gardée pour aujourd’hui', await a.locator('#view [data-a=seaInGo]').count()==1); await a.screenshot(path='shots/v318f.png')
    await A(f"receiveCode('{code}')"); await a.wait_for_timeout(150); await a.click('[data-a=seaKeep]'); ck('pas de doublon', await A("P().inbox.length===1"))
    for w in (320,390): await a.set_viewport_size({'width':w,'height':800}); await a.wait_for_timeout(30); ck(f'accueil {w}', await over(a))
    await a.click('[data-a=seaInGo]'); await a.wait_for_timeout(80); ck('démarrée', await A("DB.draft.exercises.length===4&&DB.draft.name==='Haut du corps *express*'&&DB.draft.exercises[1].ss===true"))
    await A(f"receiveCode('{code}')"); await a.wait_for_timeout(150); ck('séance en cours chez lui', 'séance en cours' in await a.inner_text('#modal') and await a.locator('#modal [data-a=seaStart]').count()==0); await A("closeModal()")
    await A("(()=>{DB.draft.exercises.forEach(e=>e.sets.forEach(x=>{x.reps=x.reps||8;x.done=true}));finishSession();UI.fin.srpe=6;finSave()})()"); await a.wait_for_timeout(80); await A("closeModal()"); ck('retirée de l’accueil', await A("P().inbox.length===0&&P().sessions.length===2&&P().program.progress.idx===1"))
    await A(f"receiveCode('{code}')"); await a.wait_for_timeout(150); ck('déjà faite', 'déjà fait' in await a.inner_text('#modal')); await a.click('[data-a=seaLib]'); ck('rangée', await A("DB.customSessions.length===1&&DB.customSessions[0].items.length===4")); await A("A.csStart({dataset:{v:DB.customSessions[0].id}})"); ck('réutilisable', await A("DB.draft.exercises.length===4")); await A("DB.draft=null;UI.sessionOpen=false;save();render()")
    # contenu piégé, exercice inconnu, programme par QR toujours lu
    await A("""(async()=>{const c=await packCode({type:'pao-seance',v:1,id:'x"><img src=x onerror=window.X=1>',n:'<img src=x onerror=window.X=1>',by:'<svg onload=window.X=1>',no:'<script>window.X=1</script>',it:[['squat_inconnu','main',3,8,8,8,90,0],['__proto__','main',3,8,8,8,90,0],['zz','acc',9e9,-5,1e9,99,-4,1],['zy','acc',3,8,8,8,60,0]],cx:{zz:{n:'<b>Pié"gé</b>',t:'comp',p:Object.values(EX)[0].p,load:'poids',m:['<i>','fess'],s:'x',eq:{a:1},cues:'a'},zy:{n:'Faux',t:'comp',p:'nimporte',load:'fusée'},constructor:{n:'x',t:'comp',load:'poids'}}});await receiveCode(c)})()"""); await a.wait_for_timeout(250)
    ck('piège neutralisé', await A("window.X===undefined&&UI.seaIn.it.length===1&&UI.seaIn.it[0].sets===20&&UI.seaIn.it[0].rest===0&&UI.seaIn.it[0].rpe===null&&UI.seaIn.miss===3&&EX.zz.m.join()==='fess'&&!('zy' in EX)&&!document.querySelector('#modal img,#modal svg,#modal script')")); await a.click('[data-a=seaStart]'); await a.wait_for_timeout(60); ck('jouable quand même', await A("DB.draft.exercises.length===1")); await A("DB.draft=null;UI.sessionOpen=false;save();render();receiveCode('P0abc')"); await a.wait_for_timeout(100); ck('code cassé', 'illisible' in await a.inner_text('#toast'))
    await A("(async()=>{const c=await packCode(programPayload(P()));await receiveCode(c)})()"); await a.wait_for_timeout(200); ck('programme par lien toujours lu', 'Programme reçu' in await a.inner_text('#modal'))
    # nouveau venu sans programme
    n=await phone(); await n.goto(U+'#r='+code); await n.wait_for_timeout(700); ck('nouveau venu', await n.locator('#modal [data-a=seaStart]').count()==1 and await n.locator('#modal [data-a=seaAdd]').count()==0); await n.click('[data-a=seaStart]'); await n.wait_for_timeout(80); ck('séance sans programme', await n.evaluate("DB.draft.exercises.length===4"))
    # iPhone, appli sur l'écran d'accueil : on colle le message
    i=await phone(user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1'); await i.goto(U+'#r='+code); await i.wait_for_timeout(700); ck('iPhone dans Safari', 'écran d’accueil' in await i.inner_text('#modal') and await i.locator('#modal [data-a=incomingCopy]').count()==1); await i.click('#modal [data-a=incomingCopy]'); await i.wait_for_timeout(80); cp=await i.evaluate("navigator.clipboard.readText()"); ck('copie depuis Safari', cp.endswith('#r='+code))
    await i.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true})"); await i.goto(U); await i.reload(); await i.wait_for_timeout(500); await i.evaluate("t=>navigator.clipboard.writeText(t)",t); await i.click('#view [data-a=seaPaste]'); await i.wait_for_timeout(300); ck('message collé en entier', 'Haut du corps' in await i.inner_text('#modal') and 'écran d’accueil' not in await i.inner_text('#modal')); await i.screenshot(path='shots/v318g.png')
    await i.evaluate("closeModal();navigator.clipboard.writeText('bonjour')"); await i.wait_for_timeout(60); await i.click('#view [data-a=seaPaste]'); await i.wait_for_timeout(200); ck('rien à coller', await i.locator('#codeBox').count()==1)
    print('ERRORS',errs); await b.close()
asyncio.run(main())
