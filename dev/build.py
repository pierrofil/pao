import os, json, shutil
os.makedirs('dist', exist_ok=True)
css=open('src/style.css').read()
js='\n'.join(open(f'src/{f}').read() for f in ['vendor-qrcode.js','data.js','engine.js','ui.js','features.js','features2.js','features3.js','features4.js','features5.js','features6.js','features7.js','features8.js','features9.js','features10.js','features11.js','features12.js','features13.js','features14.js','features15.js','features16.js','features17.js','features18.js','features19.js','features20.js','features21.js','features22.js','features23.js','features24.js','features25.js','features26.js','features27.js','features28.js','features29.js','features30.js','features31.js','features32.js','features33.js','features34.js','features35.js','features36.js','features37.js','features38.js','features39.js','features40.js'])
html=open('src/shell.html').read().replace('/*CSS*/',css).replace('/*JS*/',js.replace('</script','<\\/script'))
open('dist/index.html','w').write(html)
manifest={"name":"PAO — Progress Adapt Overcome","short_name":"PAO","description":"Programmes de musculation personnalisés et autorégulés","start_url":"./","scope":"./","display":"standalone","orientation":"portrait","background_color":"#0b0d10","theme_color":"#0b0d10","lang":"fr","share_target":{"action":"./recevoir","method":"POST","enctype":"multipart/form-data","params":{"title":"title","text":"text","files":[{"name":"f","accept":["text/plain",".txt","application/json",".json"]}]}},"icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}
open('dist/manifest.webmanifest','w').write(json.dumps(manifest,ensure_ascii=False,indent=1))
sw="""const C='pao-v49';const F=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='pao-in').map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method==='POST'&&new URL(e.request.url).pathname.endsWith('/recevoir')){e.respondWith((async()=>{const d=await e.request.formData(),f=d.get('f'),t=f&&f.text?await f.text():(d.get('text')||'');const c=await caches.open('pao-in');await c.put('recu',new Response(t));return Response.redirect('./?recu=1',303)})());return}if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))))});
"""
open('dist/sw.js','w').write(sw)
# les icônes viennent de la racine : sans elles, le service worker ne s’installe pas en test
for n in (180,192,512):
    if os.path.exists(f'../icon-{n}.png'): shutil.copy(f'../icon-{n}.png', f'dist/icon-{n}.png')
print('built', len(html)//1024, 'KB')
