import asyncio, csv, io, os, zipfile
from playwright.async_api import async_playwright
# faux export Strava (données inventées), recréé à chaque lancement
os.makedirs('/tmp/sv', exist_ok=True); _f=io.StringIO(); _w=csv.writer(_f)
_w.writerow(["Activity ID","Activity Date","Activity Name","Activity Type","Activity Description","Elapsed Time","Distance","Moving Time","Elevation Gain","Elevation Loss"])
_w.writerows([["11","Dec 20, 2026, 8:00:00 AM","Footing","Run","","3000","8.0","2900","60","60"],["12","Dec 18, 2026, 6:00:00 PM","Piscine","Swim","","2400","1500","2300","",""],["13","Dec 16, 2026, 9:00:00 AM","Sortie","Ride","","5400","40.0","5200","300","300"]])
open('/tmp/sv/activities.csv','w',newline='').write(_f.getvalue())
with zipfile.ZipFile('/tmp/sv/export_123.zip','w',zipfile.ZIP_DEFLATED) as _z: _z.writestr('export_123/activities.csv',_f.getvalue())
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)).new_page(); errs=[]
        await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
        await pg.click('[data-tab="suivi"]'); await pg.click('[data-a="suivi"][data-v="hist"]'); await pg.wait_for_timeout(100)
        await pg.click('[data-a="stravaBox"]'); await pg.wait_for_timeout(100)
        await pg.screenshot(path='shots/80_strava.png')
        await pg.set_input_files('#svFile', '/tmp/sv/export_123.zip'); await pg.wait_for_timeout(500)
        print('modal:', (await pg.inner_text('#modal')).replace('\n',' | ')[:600])
        await pg.screenshot(path='shots/81_strava_list.png')
        await pg.click('[data-a="svGo"]'); await pg.wait_for_timeout(200)
        print('cardio:', await pg.evaluate("JSON.stringify(P().cardio.map(c=>[c.type,c.d,c.min,c.dist,c.rpe,c.rpeEstime,c.note]))"))
        await pg.screenshot(path='shots/82_hist.png', full_page=True)
        # reimport csv -> doublons ignorés
        await pg.click('[data-a="stravaBox"]'); await pg.set_input_files('#svFile', '/tmp/sv/activities.csv'); await pg.wait_for_timeout(300)
        print('reimport:', await pg.inner_text('[data-a="svGo"]'))
        await pg.evaluate("closeModal()")
        await pg.click('[data-a="editCardio"]'); await pg.wait_for_timeout(100)
        await pg.click('[data-a="ceRPE"][data-v="3"]'); await pg.screenshot(path='shots/83_edit.png'); await pg.click('[data-a="closeModal"]')
        print('after edit:', await pg.evaluate("JSON.stringify(P().cardio.map(c=>[c.type,c.rpe,c.rpeEstime]))"))
        print('loads:', await pg.evaluate("JSON.stringify(weeklyLoads(P(),3))"))
        await pg.click('[data-tab="prof"]'); await pg.wait_for_timeout(100); print('profile btn:', await pg.locator('[data-a="stravaBox"]').count())
        print('ERRORS', errs); await b.close()
asyncio.run(main())
