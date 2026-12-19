/* Browser contract test: real UI + SQLite service; simulated authenticated
 * account and trusted result producer, not a live Jarvis or P2P match. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'battle-package'),backend=path.resolve(process.argv[3]||'games/fortzone-season-server'),{createPassStore}=require(path.join(backend,'store.cjs')),{createHandler}=require(path.join(backend,'http.cjs'));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fz-pass-ui-')),now=Date.parse('2027-01-01T00:05:00Z');
const db=createPassStore(path.join(tmp,'pass.db'),{startsAt:'2027-01-01T00:00:00Z',now:()=>now});
db.record('alice',{matchId:'trusted-result-1',mode:'normal',endedAt:now,kills:5,seconds:600,placement:1});
const original=fs.readFileSync(path.join(root,'index.html'),'utf8'),panel=original.match(/<section id="fortzoneSeasonPanel"[\s\S]*?<\/section>/)?.[0];
assert(panel);
const handler=createHandler({store:db,resolveAccount:req=>req.headers.cookie==='fz-test=alice'?'alice':null,matchCredential:'test-only-server-credential-012345678'});
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(p.startsWith('/api/games/fortzone-season'))return handler(req,res);
 if(p==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/style.css"><main>'+panel.replace(' hidden>','>')+'</main><script src="/fortzone-season-config.js"></script><script src="/fortzone-season.js"></script><script>FortzoneSeason.mount(r=>{window.equipped=r.id},s=>{window.actualState=s})</script>');}
 const file=path.join(root,p.slice(1));if(!['/style.css','/fortzone-season-config.js','/fortzone-season.js'].includes(p)){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':'text/css');return fs.createReadStream(file).pipe(res);
});
(async()=>{let browser;try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});const context=await browser.newContext({viewport:{width:1280,height:800}});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.getByText('Entre na conta JARVIS',{exact:false}).waitFor();assert.equal(await page.locator('.fzPassReward').count(),0);
 await context.addCookies([{name:'fz-test',value:'alice',url}]);await page.getByRole('button',{name:'ATUALIZAR'}).click();
 await page.getByText('Progresso validado pelo servidor.').waitFor();assert.equal(await page.locator('.fzPassReward').count(),100);
 const first=page.locator('.fzPassReward').first();await first.getByRole('button',{name:'Resgatar'}).click();await first.getByRole('button',{name:'Equipar'}).waitFor();await first.getByRole('button',{name:'Equipar'}).click();
 assert.equal(await page.evaluate(()=>window.equipped),'fz-s01-001');
 await page.screenshot({path:'fortzone-season-ui-59.png'});
 await page.reload();await first.getByRole('button',{name:'Equipar'}).waitFor();
 await context.clearCookies();await page.getByRole('button',{name:'ATUALIZAR'}).click();await page.getByText('Entre na conta JARVIS',{exact:false}).waitFor();
 assert.equal(await page.locator('.fzPassReward').count(),0);assert.equal(await page.evaluate(()=>FortzoneSeason.allowed('fz-s01-001','gloves')),false);assert.deepEqual(errors,[]);
 console.log('PASS live browser + SQLite test account: 100 rewards, claim, equip, reload, unauthenticated fail-closed');
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));db.close();fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
