import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); errs=[]
        for goal in ['hypertrophie','sport']:
            pg = await (await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)).new_page()
            await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
            await pg.evaluate("const p=P(); p.e1rm={dc_halteres:[{d:'2026-12-01',v:30}],squat_barre:[{d:'2026-12-01',v:100}],dc_barre:[{d:'2026-12-01',v:80}],rowing_h_uni:[{d:'2026-12-01',v:35}],fente_bulgare:[{d:'2026-12-01',v:30}],goblet:[{d:'2026-12-01',v:30}]}; save()")
            await pg.click('[data-tab="prog"]'); await pg.click(f'[data-a="wiz"][data-k="goal"][data-v="{goal}"]'); await pg.click('[data-a="wizGo"]'); await pg.wait_for_timeout(300)
            await pg.screenshot(path=f'shots/92_prog_{goal}.png', full_page=True)
            await pg.click('[data-tab="home"]'); await pg.click('[data-a="startSession"]'); await pg.wait_for_timeout(300)
            print(goal, '->', (await pg.inner_text('.gear')).replace('\n',' '))
            print('  blocs:', [ (await x.inner_text()) for x in await pg.query_selector_all('#session .blk')], '|', [(await x.inner_text()) for x in await pg.query_selector_all('#session .sshead')])
            await pg.screenshot(path=f'shots/90_gear_{goal}.png')
            await pg.click('.gear'); await pg.wait_for_timeout(100); await pg.screenshot(path=f'shots/91_gear_{goal}.png'); await pg.evaluate("closeModal()")
            await pg.evaluate("document.querySelector('#session .sshead')?.scrollIntoView({block:'center'})"); await pg.wait_for_timeout(100); await pg.screenshot(path=f'shots/93_ss_{goal}.png')
        print('ERRORS', errs); await b.close()
asyncio.run(main())
