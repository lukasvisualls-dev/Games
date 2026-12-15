import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright';
const root=path.resolve(process.argv[2]||'battle-package');
const types={'.js':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png'};
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/games/progress/')){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({snapshot:null,ok:true}));return}const f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep))throw Error('path');const b=await fs.readFile(f);res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(b)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;const errors=[];
try {
 browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>window.BattleAssets&&window.BattleMenu&&!document.querySelector('#playBtn').disabled,null,{timeout:120000});
 await page.locator('[data-map-id="serra"]').click();
 await page.waitForFunction(()=>BattleAssets.scans.length===18&&!document.querySelector('#playBtn').disabled,null,{timeout:240000});
 const checks=await page.evaluate(()=>{
  selectBattleMap('serra');
  return BattleAssets.scans.map(s=>{
   const b=new THREE.Box3().setFromObject(s.root),anchor=Math.abs(s.floorAnchor+s.base-s.groundBase)<1e-5;
   let floors=0,walls=0,support=0;
   for(let i=0;i<s.floors.length;i++){
    const x=s.x+((i%s.resolution+.5)/s.resolution-.5)*s.width,z=s.z+((Math.floor(i/s.resolution)+.5)/s.resolution-.5)*s.depth;
    if(s.floors[i].length&&floors<20){const y=s.base+s.floors[i][0];if(!BattleAssets.solidAt(x,z,y))throw Error('Piso sem colisão: '+s.id);floors++;}
    const w=s.walls[i].find(([a,b])=>b-a>1.5);
    if(w&&walls<20){if(!BattleAssets.blockedAt(x,z,s.base+w[0],.12,1.5))throw Error('Parede sem colisão: '+s.id);walls++;}
    if(support<20&&BattleAssets.supportAt(s,x,z)!==null)support++;
   }
   if(s.decorative&&(floors||walls))throw Error('Decoração sólida: '+s.id);
   return {id:s.id,decorative:s.decorative,floors,walls,support,anchor,boundsFinite:[b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite)};
  });
 });
 assert.equal(checks.filter(s=>!s.decorative).length,15);
 for(const s of checks){assert(s.anchor&&s.boundsFinite,s.id);if(!s.decorative)assert(s.floors||s.walls,'Cenário sem colisões: '+s.id);}
 console.log(JSON.stringify(checks));
 await page.locator('[data-character-id="classic"]').click();
 await page.locator('#playBtn').click();
 const roster=await page.evaluate(()=>game.bots.map(b=>b.name));
 assert.equal(roster.length,75);assert.equal(new Set(roster).size,75);assert(roster.every(n=>!/^bot\s*\d+$/i.test(n)&&n.length>1));
 assert(roster.every((n,i)=>n.endsWith(' '+(i+1))&&!/^bot\b/i.test(n)));
 const physics=await page.evaluate(()=>{
  const p=game.player;p.phase='playing';
  const s=BattleAssets.scans.find(x=>x.id==='city');
  const i=s.walls.findIndex(w=>w.some(([lo,hi])=>hi-lo>2));
  if(i<0)throw Error('No city wall');
  const [lo]=s.walls[i].find(([lo,hi])=>hi-lo>2),x=s.x+((i%s.resolution+.5)/s.resolution-.5)*s.width,z=s.z+((Math.floor(i/s.resolution)+.5)/s.resolution-.5)*s.depth;
  return {blocked:BattleAssets.blockedAt(x,z,s.base+lo,.5,2),solid:BattleAssets.solidAt(x,z,s.base+lo+1),bots:game.bots.length};
 });
 assert(physics.blocked&&physics.solid&&physics.bots===75);
 await page.screenshot({path:'battle-1.3.1-smoke.png'});
 assert.deepEqual(errors,[]);
 console.log('PASS: 18 modelos carregados, 15 cenários com dados de colisão, 75 nomes únicos, início de partida.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
