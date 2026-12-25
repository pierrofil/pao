import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await (await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)).new_page(); errs=[]
        await pg.add_init_script('window.PAO_FLAT=1'); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
        await pg.click('[data-tab="prog"]'); await pg.click('[data-a="wiz"][data-k="goal"][data-v="sante"]'); await pg.click('[data-a="wizGo"]')
        await pg.click('[data-tab="home"]'); await pg.click('[data-a="startSession"]'); await pg.wait_for_timeout(2300)
        print('chrono', await pg.inner_text('#session [data-chrono]'))
        await pg.screenshot(path='shots/30_chrono.png')
        await pg.click('[data-a="sessPause"]'); t1=await pg.inner_text('#session [data-chrono]'); await pg.wait_for_timeout(1500); t2=await pg.inner_text('#session [data-chrono]'); print('pause', t1, t2)
        await pg.click('[data-a="sessPause"]')
        go = await pg.query_selector('[data-a="workTimer"]')
        print('timed button', bool(go))
        if go:
            await pg.evaluate("document.querySelector('[data-a=workTimer]').closest('.srow').querySelector('input').value=2; document.querySelector('[data-a=workTimer]').closest('.srow').querySelector('input').dispatchEvent(new Event('input',{bubbles:true}))")
            await pg.click('[data-a="workTimer"]'); await pg.wait_for_timeout(1000); await pg.screenshot(path='shots/31_effort.png')
            await pg.wait_for_timeout(4800)
            print('timerbar after effort:', await pg.inner_text('#timerbar'))
            print('done rows', len(await pg.query_selector_all('#session .srow.done')))
        await pg.click('[data-a="sessionHide"]'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='shots/32_float.png')
        print('float visible', await pg.is_visible('#sessfloat'))
        print('ERR', errs); await b.close()
asyncio.run(main())
