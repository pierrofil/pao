import asyncio,csv
from playwright.async_api import async_playwright
H=["Activity ID","Activity Date","Activity Name","Activity Type","Activity Description","Elapsed Time","Distance","Moving Time","Elevation Gain","Elevation Loss"]
with open('/tmp/up.csv','w',newline='') as f:
  w=csv.writer(f); w.writerow(H); w.writerow(["1","Dec 20, 2026, 8:00:00 AM","Trail","Run","","5400","12.0","5200","612.4","610"]); w.writerow(["2","Dec 19, 2026, 8:00:00 AM","Piscine","Swim","","2400","1500","2300","3",""])
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page()
    await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror',lambda e:errs.append(str(e))); pg.set_default_timeout(5000); J=pg.evaluate
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    await J("A.logCardio({dataset:{v:'course'}})"); await pg.fill('[data-k=min]','80'); await pg.fill('[data-k=dist]','12'); await pg.fill('[data-k=dplus]','450'); await pg.click('[data-a=cdRPE][data-v="6"]'); await pg.screenshot(path='shots/v21_d.png'); await pg.click('[data-a=saveCardio]')
    print(await J("P().cardio[0]")); print('quad/ischio', await J("(()=>{const f=()=>recoveryState(P());const a=f();P().cardio[0].dplus=null;const b=f();P().cardio[0].dplus=450;return [a.quad,b.quad,a.isch,b.isch]})()"))
    await J("A.logCardio({dataset:{v:'natation'}})"); print('natation D+', await pg.locator('[data-k=dplus]').count()); await J("closeModal()")
    await J("P().cardio.push({id:'z',sid:'1',src:'strava',type:'course',d:'2026-12-20',min:87,dist:12,rpe:5,note:'Trail'});save();A.stravaBox()"); await pg.set_input_files('#svFile','/tmp/up.csv'); await pg.wait_for_timeout(300); await pg.click('[data-a=svGo]'); await pg.wait_for_timeout(150)
    print('import', await J("P().cardio.map(c=>[c.sid,c.type,c.dplus])"))
    await J("P().cardio.find(c=>c.sid==='1').dplus=null;A.stravaBox()"); await pg.set_input_files('#svFile','/tmp/up.csv'); await pg.wait_for_timeout(300); print(await pg.inner_text('[data-a=svGo]')); await pg.click('[data-a=svGo]'); print(await J("P().cardio.find(c=>c.sid==='1').dplus"))
    await pg.click('nav [data-tab=suivi]'); await pg.click('[data-a=suivi][data-v=hist]'); print((await pg.inner_text('#histList')).replace('\n',' | ')[-330:]); await pg.click('#histList [data-a=editCardio] >> nth=0'); await pg.fill('[data-ce=dplus]','500'); await J("closeModal()"); await pg.click('[data-a=suivi][data-v=comp]'); await pg.wait_for_timeout(100); print([x for x in (await pg.inner_text('#view')).split('\n') if 'D+' in x or 'km' in x])
    print('ERRORS',errs); await b.close()
asyncio.run(main())
