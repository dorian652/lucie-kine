import { execSync } from 'child_process'; const execSync0=(c)=>execSync(c).toString().trim();
import { createRequire } from 'module'; const { chromium }=createRequire('/usr/')(execSync0('npm root -g')+'/playwright');  import http from 'http'; import fs from 'fs'; import path from 'path';
execSync('npx esbuild src/essai.js --bundle --outfile=test/essai.js --loader:.json=json --log-level=error',{stdio:'inherit'});
const T={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.json':'application/json'}; const srv=http.createServer((q,r)=>{const p=path.join('.',decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(p)]||'application/octet-stream'});r.end(d)})}).listen(8123);
const [,,vues,w='1200',h='750',nom='v']=process.argv; const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}); const p=await b.newPage({viewport:{width:+w,height:+h}});
p.on('console',m=>{if(m.type()!=='log'||/err/i.test(m.text()))console.log('[console]',m.text().slice(0,1500))}); p.on('pageerror',e=>console.log('[erreur]',e.message)); 
await p.goto('http://localhost:8123/test/essai.html?dpr=1'); await p.waitForFunction('window.pret||window.erreur',null,{timeout:120000}); const er=await p.evaluate('window.erreur'); if(er){console.log(er);process.exit(1)}
let n=0; for(const v of vues.split(',')){const [s,t='2',z='']=v.split(':'); const t0=Date.now(); const i=await p.evaluate(([s,t,z])=>{const i=voir(+s,+t,z||null);return {c:i.calls,t:i.triangles}},[s,t,z]); await p.screenshot({path:`test/${nom}${n++}.png`}); console.log(v,i,Date.now()-t0,'ms');}
await b.close(); srv.close();
