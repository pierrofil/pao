import asyncio, json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    async def dev():
      pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,accept_downloads=True)).new_page()
      pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(500); return pg
    def ck(n,v): print(n,'OK' if v else 'ERR'); (None if v else errs.append(n))
    A=await dev(); C=await dev(); J=A.evaluate; K=C.evaluate
    # coaché : une séance avec notes et douleur
    await J("""(()=>{const p=P();p.name='Test A';p.info.bw=80;p.notes='x';pushE1(p,'squat_barre',100,'test');pushE1(p,'tractions',95,'test');p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2});p.wellness.push({d:todayISO(),sleep:3,stress:3,fatigue:3,doms:3,pain:7,zone:'genou'});
      window.mk=(id,kg)=>({id,d:todayISO(),start:Date.now()-3e6,end:Date.now(),min:45,srpe:7,name:'Jambes',week:1,ti:0,notes:'SECRET',exercises:[{ex:'squat_barre',role:'main',presc:{},sets:[{kg,reps:5,rpe:8,done:true,type:'work'}]},{ex:'box_jump',role:'plyo',bwkg:80,presc:{unit:'contacts',plyo:true},sets:[{kg:null,reps:10,done:true,type:'work'}]}]});
      p.sessions.push(mk('s1',90));save();UI.tab='prof';render()})()""")
    ck('box jump 80 kg x .88 x 10', abs(await J("exTonnage(P().sessions[0].exercises[1],P())")-704)<.01)
    t0=await J("exTonnage(P().sessions[0].exercises[0],P())"); await J("DB.settings.bwAdd=true"); t1=await J("exTonnage(P().sessions[0].exercises[0],P())"); await J("DB.settings.bwAdd=false"); ck(f'option corps {t0}->{t1}', t0==450 and abs(t1-802)<.01)
    await A.click('[data-fold=prof-coach]>summary'); await A.check('[data-sync]'); await A.wait_for_timeout(200); await A.screenshot(path='shots/v31a.png')
    await A.click('#view [data-a=syncGo]'); await A.wait_for_timeout(150); await A.screenshot(path='shots/v31b.png')
    await J("navigator.canShare=undefined")
    async with A.expect_download() as dl: await A.click('[data-a=syncOK]')
    f=await (await dl.value).path(); txt=open(f).read(); print((await dl.value).suggested_filename, len(txt)); d=json.loads(txt)
    ck('rien de privé sans accord', not any(x in txt for x in ('SECRET','genou"','bwkg','"pain"')) and 'tractions' not in d['e1rm'] and 'bw' not in d and 'wellness' not in d)
    # coach : vrai passage par le partage Android (POST vers le service worker)
    await C.reload(); await C.wait_for_timeout(500); ck('service worker actif', await K("!!navigator.serviceWorker.controller")); act=await K("save(),DB.active")
    async def share(t):
      await K("""t=>{const f=document.createElement('form');f.method='POST';f.enctype='multipart/form-data';f.action='./recevoir';const i=document.createElement('input');i.type='file';i.name='f';const dt=new DataTransfer();dt.items.add(new File([t],'PAO.txt',{type:'text/plain'}));i.files=dt.files;f.append(i);document.body.append(f);setTimeout(()=>f.submit(),20)}""",t)
      await C.wait_for_timeout(1500)
    await share(txt); await C.screenshot(path='shots/v31c.png'); ck('demande la fiche', await C.locator('[data-a=syncTo]').count()==2)
    await C.click('[data-a=syncTo][data-v=new]'); await C.wait_for_timeout(200); await C.screenshot(path='shots/v31d.png')
    q="Object.values(DB.profiles).find(x=>x.name==='Test A')"
    ck('fiche créée, actif inchangé', await K(f"{q}.sessions.length===1&&DB.active==='{act}'&&{q}.program.templates.length===3"))
    # 2e envoi : santé + poids + notes ; fusion sans doublon, direct
    await J("(()=>{const p=P();p.coach.opt={health:true,weight:true,notes:true};const s=mk('s2',95);p.sessions.push(s);pushE1(p,'squat_barre',108,'séance');p.program.progress.week=2;save()})()")
    t2=await J("JSON.stringify(syncPayload(P(),P().coach.opt))"); await share(t2); await C.screenshot(path='shots/v31e.png')
    ck('fusion', await K(f"(p=>p.sessions.length===2&&p.info.bw===80&&p.wellness.length===1&&p.program.progress.week===2&&p.e1rm.squat_barre.length===2&&!!p.e1rm.tractions)({q})")); ck('record annoncé', '108' in await C.inner_text('#modal')); ck('douleur annoncée','7/10' in await C.inner_text('#modal'))
    await share(t2); ck('pas de doublon', await K(f"{q}.sessions.length===2&&{q}.e1rm.squat_barre.length===2"))
    # coach a modifié le programme : gardé
    await K(f"(p=>{{p.program.templates[0].name='MODIF';save()}})({q})"); await share(t2); ck('programme du coach gardé', await K(f"{q}.program.templates[0].name==='MODIF'"))
    # fichier piégé
    bad=json.loads(t2); bad['name']='<img src=x onerror=window.X=1>'; bad['from']='autre'; bad['sessions'][0]['name']='"><script>X=1</script>'; bad['sessions'][0]['srpe']='<img src=x onerror=window.X=1>'
    await share(json.dumps(bad)); await C.click('[data-a=syncTo][data-v=new]'); await C.wait_for_timeout(300); ck('fichier piégé neutralisé', await K("window.X===undefined")); await C.click('[data-a=syncOpen]'); 
    for t in ('home','prog','suivi','tools','prof'): await K(f"UI.tab='{t}';render()"); await C.wait_for_timeout(80)
    ck('toujours neutralisé', await K("window.X===undefined&&!document.querySelector('#view img[src=x]')"))
    await K("handleImport('nimporte','sync')"); await K("handleImport('{\"type\":\"pao-sync\",\"from\":\"zz\"}','sync')"); await C.wait_for_timeout(100)
    # propre envoi, tableau, écrans étroits
    await J("P().coach.sent=Date.now()+1e6"); await J("handleImport(JSON.stringify(syncPayload(P(),{})),'sync')"); ck('propre envoi', 'propre envoi' in await A.inner_text('#modal'))
    await J("closeModal();A.bwTable()"); await A.wait_for_timeout(100); await A.screenshot(path='shots/v31f.png'); print(await A.inner_text('#modal p.small'))
    print('sans coefficient', await J("Object.values(EX).filter(e=>e.load==='poids'&&!e.timed&&!tonCoef(e)).map(e=>e.id)"), 'inconnus', await J("Object.keys(BW_TON).filter(i=>!EX[i])"))
    await J("closeModal();openModal(exInfoHTML('box_jump'))"); ck('fiche exo', 'Poids compté : 88 %' in await A.inner_text('#modal'))
    await A.set_viewport_size({'width':320,'height':640}); await J("closeModal();A.bwTable()"); r=[await J("document.querySelector('.sheet').scrollWidth-document.querySelector('.sheet').clientWidth")]
    await J("closeModal();syncAsk()"); r.append(await J("document.querySelector('.sheet').scrollWidth-document.querySelector('.sheet').clientWidth"))
    for t in ('home','prof'): await J(f"closeModal();P().coach.sent=0;UI.tab='{t}';render()"); r.append(await J("document.documentElement.scrollWidth-innerWidth"))
    ck(f'débordement {r}', max(r)<=0); ck('rappel accueil', await J("UI.tab='home',render(),!!document.querySelector('#syncHome')"))
    print('orphelins', await J("UI.tab='prof',render(),[...document.querySelectorAll('#view .wrap>.card')].map(titleOf)"))
    print('ERRORS',errs); await b.close()
asyncio.run(main())
