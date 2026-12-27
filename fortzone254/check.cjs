const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:8031/');
  await p.waitForFunction(()=>window.__jarvisGameReady===true,null,{timeout:180000});
  await p.waitForTimeout(1500);
  const result=await p.evaluate(()=>({pilot:AnimePilot.ready,error:AnimePilot.error,disabled:document.querySelector('[data-character-id="anime-pilot"]').disabled,cameraHidden:document.getElementById('animePilotPerspective').hidden,other:[...document.querySelectorAll('[data-character-id]')].filter(x=>x.dataset.characterId!=='anime-pilot'&&!x.disabled).length}));
  assert.equal(errors.length,0,errors.join(';'));assert.equal(result.pilot,false);assert.equal(result.disabled,true);assert.equal(result.cameraHidden,true);assert.ok(result.other>0);
  console.log('BASE TEST OK — modelo ausente; Anime Pilot bloqueada, outras opções disponíveis',result);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
