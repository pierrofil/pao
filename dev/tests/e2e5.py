import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)
        pg = await ctx.new_page(); errs=[]
        await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror', lambda e: errs.append(str(e)))
        # ancien programme simulé (v1.2) pour tester la migration
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
        await pg.evaluate("""()=>{const p=P();p.program=generateProgram(p,{goal:'sport',periodization:'lineaire',days:2,public:'standard',level:2,duration:60,weeks:12,deloadEvery:5,weekdays:[0,3]});delete p.program.engine;p.program.plan.forEach(w=>{delete w.plyo;delete w.power;delete w.tt});save();}""")
        await pg.reload(); await pg.wait_for_timeout(300)
        await pg.click('[data-tab="prog"]'); await pg.wait_for_timeout(200)
        print('banner', 'ancienne version' in await pg.inner_text('#view'))
        await pg.click('[data-a="regenProgram"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-a="wizSport"][data-v="natation"]')
        await pg.click('[data-a="wiz"][data-k="periodization"][data-v="blocs"]')
        await pg.screenshot(path='shots/50_wiz_sport.png', full_page=True)
        await pg.click('[data-a="wizGo"]'); await pg.wait_for_timeout(200)
        if await pg.query_selector('[data-a="confirmOk"]'): await pg.click('[data-a="confirmOk"]')
        await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/51_prog_sport.png', full_page=True)
        await pg.click('[data-a="progWeek"][data-v="11"]'); await pg.wait_for_timeout(150)
        await pg.screenshot(path='shots/52_prog_sport_w12.png', full_page=True)
        await pg.click('[data-tab="home"]'); await pg.click('[data-a="startSession"]'); await pg.wait_for_timeout(300)
        print('session ex:', await pg.evaluate("DB.draft.exercises.map(e=>EX[e.ex].n+(e.ss?' ⇄':'')).join(' | ')"))
        await pg.screenshot(path='shots/53_session_sport.png')
        print('ERR', errs); await b.close()
asyncio.run(main())
