import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)).new_page(); errs=[]
        await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
        await pg.click('[data-tab="prof"]'); await pg.click('[data-a="equipPreset"][data-v="maison"]')
        await pg.click('[data-tab="tools"]'); await pg.click('[data-a="tool"][data-v="tests"]')
        await pg.screenshot(path='shots/60_tests_units.png')
        await pg.fill('[data-test="dc_halteres"][data-k="kg"]','24'); await pg.fill('[data-test="dc_halteres"][data-k="reps"]','8'); await pg.click('[data-a="saveTest"][data-v="dc_halteres"]')
        await pg.click('[data-tab="prog"]'); await pg.click('[data-a="wiz"][data-k="goal"][data-v="hypertrophie"]'); await pg.click('[data-a="wizGo"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-tab="home"]'); await pg.wait_for_timeout(100)
        print((await pg.inner_text('.card.hl'))[:400].replace('\n',' | '))
        await pg.click('[data-a="startSession"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/61_session_units.png')
        print('ERR', errs); await b.close()
asyncio.run(main())
