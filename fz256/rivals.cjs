const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']});try{
const p=await b.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:8822/test-rivals.html');
const f=p.frames()[1];await f.waitForFunction(()=>document.querySelector('#menu')?.dataset.ready==='true',null,{timeout:100000});
await f.evaluate(()=>{document.querySelector('[data-lobby-mode="duo"]').click();document.querySelector('#playBtn').click()});
await f.waitForSelector('#friends23:not([hidden])');assert(await f.evaluate(()=>!window.MatchLoad.busy&&document.querySelector('#friends23').textContent.includes('convite')));assert.deepEqual(errors,[]);console.log('PASS: Rivais abre painel sem espera local');
}finally{await b.close()}})()