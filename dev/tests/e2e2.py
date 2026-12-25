import asyncio, json, os
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':390,'height':844}, accept_downloads=True)
        pg = await ctx.new_page(); errs=[]
        await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://'+os.path.abspath('dist/index.html')); await pg.wait_for_timeout(300)
        await pg.click('[data-tab="prog"]'); await pg.click('[data-a="wiz"][data-k="goal"][data-v="puissance"]'); await pg.click('[data-a="wiz"][data-k="periodization"][data-v="blocs"]'); await pg.click('[data-a="wizGo"]')
        await pg.click('[data-tab="prof"]')
        async with pg.expect_download() as d: await pg.click('[data-a="exportProfile"]')
        dl = await d.value; path = await dl.path(); data=json.load(open(path)); print('export ok', data['type'], data['profile']['program']['goal'], dl.suggested_filename)
        # import as new device
        ctx2 = await b.new_context(viewport={'width':390,'height':844}); pg2 = await ctx2.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e)))
        await pg2.goto('http://localhost:8765/index.html'); await pg2.click('[data-tab="prof"]')
        await pg2.set_input_files('#fileIn', path) if False else None
        await pg2.evaluate("document.getElementById('fileIn').dataset.mode='profile'")
        await pg2.set_input_files('#fileIn', path); await pg2.wait_for_timeout(400)
        print('after import:', await pg2.inner_text('#pchip'))
        await pg2.click('[data-tab="home"]'); await pg2.screenshot(path='shots/20_imported.png', full_page=True)
        # session flow with plyo + power
        await pg2.click('[data-a="startSession"]'); await pg2.wait_for_timeout(200); await pg2.screenshot(path='shots/21_power_session.png')
        print('ERR', errs); await b.close()
asyncio.run(main())
