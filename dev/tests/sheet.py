import asyncio,sys
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await (await b.new_context(viewport={'width':1500,'height':1400})).new_page()
    pg.on('pageerror',lambda e:print('ERR',e)); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(400)
    ids=await pg.evaluate("Object.keys(EX)"); print(len(ids),'sans dessin:',await pg.evaluate("Object.keys(EX).filter(i=>!FIG[i])"),'inconnus:',await pg.evaluate("Object.keys(FIG).filter(i=>!EX[i])"))
    want=sys.argv[1:]; ids=want or ids; n=36
    for p in range(0,len(ids),n):
      await pg.evaluate("""l=>{document.body.innerHTML='<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px">'+l.map(i=>{const F=FIG[figId(EX[i])],n=F.k.length;const ph=F.cyc?(n>4?[0,1/n,2/n,3/n,4/n]:n>2?[0,1/n,2/n,3/n].slice(0,n):[0,.5]):[0,.5];return '<div style="background:var(--s2)"><div style="font-size:11px">'+i+'</div><div style="display:flex">'+ph.map(x=>figSvg(EX[i],x,'')).join('')+'</div></div>'}).join('')+'</div>'}""",ids[p:p+n])
      await pg.screenshot(path=f'shots/sheet{p//n}.png',full_page=True)
    await b.close()
asyncio.run(main())
