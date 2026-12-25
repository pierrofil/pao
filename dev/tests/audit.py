import asyncio,sys
from playwright.async_api import async_playwright
pre=sys.argv[1]
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5)).new_page(); J=pg.evaluate
    pg.on('pageerror',lambda e:print('ERR',e)); pg.set_default_timeout(5000)
    await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(300)
    await J("""()=>{const p=P();p.info.bw=75;pushE1(p,'squat_barre',100,'test');pushE1(p,'dc_barre',80,'test');pushE1(p,'sdt',130,'test');
     p.program=generateProgram(p,{...defaultWiz(),goal:'hypertrophie',days:3,level:2,weekdays:[0,2,4]});p.program.weekdays=[0,2,4];p.program.cardio={course:[1],natation:[],velo:[5]};p.program.mobility=[3];p.program.progress={week:3,idx:1};DB.lastBackup=Date.now();
     for(let k=20;k>=2;k-=2){const d=addDaysISO(todayISO(),-k);p.sessions.push({id:uid(),d,end:Date.parse(d),name:'Full body A',min:55,srpe:7,exercises:['squat_barre','dc_barre','rowing_barre','planche'].filter(x=>EX[x]).map((ex,i)=>({ex,role:i<2?'main':'sec',presc:ex==='planche'?{unit:'s'}:{},sets:[1,2,3].map(()=>({type:'work',done:true,kg:ex==='planche'?null:60+(20-k)/2,reps:ex==='planche'?30:8,rpe:8}))}))})}
     p.cardio.push({id:uid(),d:addDaysISO(todayISO(),-1),type:'course',min:45,dist:8,rpe:5});sortSessions(p);save();render()}""")
    async def full(n):
      await pg.wait_for_timeout(200); h=await J("document.documentElement.scrollHeight"); print(n,h)
      await pg.add_style_tag(content='nav{position:static!important}#toast{display:none!important}') if n=='home' else None
      await pg.screenshot(path=f'shots/{pre}_{n}.png',full_page=True)
    for t in ('home','prog','suivi','tools','prof'): await J(f"UI.tab='{t}';UI.tool=null;render();scrollTo(0,0)"); await full(t)
    await J("A.startSession({dataset:{v:'1'}})"); await pg.wait_for_timeout(300); print('modal', await J("document.querySelector('#modal').classList.contains('open')")); await J("closeModal()")
    if await J("!DB.draft"): await J("launch?0:0")
    await pg.wait_for_timeout(200); await pg.screenshot(path=f'shots/{pre}_sess.png'); print('hauteur séance', await J("document.querySelector('#session').scrollHeight"))
    await b.close()
asyncio.run(main())
