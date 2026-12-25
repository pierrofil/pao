import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)).new_page(); errs=[]
        await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
        await pg.click('[data-tab="prog"]'); await pg.click('[data-a="wiz"][data-k="goal"][data-v="sport"]'); await pg.click('[data-a="wizGo"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-tab="home"]'); await pg.wait_for_timeout(100)
        await pg.screenshot(path='shots/70_home.png', full_page=True)
        await pg.click('.card.hl [data-a="express"]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/71_express.png', full_page=True)
        await pg.click('[data-a="expSet"][data-k="dur"][data-v="10"]'); await pg.click('[data-a="expSwap"][data-v="1"]'); await pg.wait_for_timeout(100)
        print('express:', (await pg.inner_text('#modal'))[:500].replace('\n',' | '))
        await pg.click('[data-a="expGo"]'); await pg.evaluate("WOD.t0 -= 9500"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='shots/72_emom.png')
        await pg.evaluate("WOD.t0 -= 600*1000"); await pg.wait_for_timeout(600)
        await pg.click('[data-a="wodSave"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-a="expRPE"][data-v="7"]'); await pg.click('[data-a="expSave"]'); await pg.wait_for_timeout(200)
        print('sessions:', await pg.evaluate("P().sessions.map(s=>s.name+' sets='+s.exercises.map(e=>e.sets.length).join('/')).join(' ; ')"), 'progress', await pg.evaluate("JSON.stringify(P().program.progress)"))
        # séance normale : types de séries + note
        await pg.click('[data-a="startSession"]'); await pg.wait_for_timeout(300)
        if await pg.locator('#modal [data-a="startSession"]').count(): await pg.click('#modal [data-a="startSession"]'); await pg.wait_for_timeout(300)
        await pg.click('#session .exc:nth-of-type(2) [data-a="setKind"]'); await pg.wait_for_timeout(100)
        k = await pg.query_selector('#session [data-a="setKind"]')
        await pg.click('#session [data-a="exMenu"][data-v="1"]'); await pg.fill('[data-exnote]','Banc cran 3'); await pg.dispatch_event('[data-exnote]','input'); await pg.click('#modal'); 
        await pg.evaluate("closeModal()")
        btns = await pg.query_selector_all('#session [data-a="setKind"]'); await btns[0].click(); await pg.wait_for_timeout(80)
        sel = await pg.query_selector_all('#session [data-a="setDone"]')
        print('kind of first set:', await pg.evaluate("DB.draft.exercises.find(e=>e.sets.some(s=>s.kind))?.sets.find(s=>s.kind)?.kind"))
        await pg.screenshot(path='shots/73_kinds.png')
        await pg.click('[data-a="sessionHide"]')
        # muscles / calendrier
        await pg.click('[data-tab="suivi"]'); await pg.click('[data-a="suivi"][data-v="muscles"]'); await pg.wait_for_timeout(150); await pg.screenshot(path='shots/74_map.png', full_page=True)
        await pg.click('[data-a="mapMode"][data-v="rec"]'); await pg.wait_for_timeout(100); await pg.screenshot(path='shots/75_rec.png')
        await pg.click('[data-a="suivi"][data-v="cal"]'); await pg.wait_for_timeout(100); await pg.screenshot(path='shots/76_cal.png', full_page=True)
        # schéma
        await pg.click('[data-tab="tools"]'); await pg.click('[data-a="tool"][data-v="lib"]'); await pg.click('[data-a="exInfo"][data-v="squat_barre"]'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/77_schema.png'); await pg.evaluate("closeModal()")
        # salles : passage en poids du corps -> substitution
        await pg.click('[data-tab="prof"]'); await pg.wait_for_timeout(100); await pg.screenshot(path='shots/78_prof.png', full_page=True)
        gid = await pg.evaluate("DB.gyms[2].id"); await pg.click(f'[data-a="gymUse"][data-v="{gid}"]'); await pg.wait_for_timeout(100)
        await pg.click('[data-tab="home"]'); print('home after gym:', (await pg.inner_text('.card.hl'))[:300].replace('\n',' | '))
        print('ERR', errs); await b.close()
asyncio.run(main())
