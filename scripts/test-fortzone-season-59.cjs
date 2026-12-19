'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os'),http=require('node:http'),vm=require('node:vm');
const root=path.resolve(process.argv[2]||'games/battle-royale'),serverRoot=path.resolve(process.argv[3]||path.join(root,'../fortzone-season-server'));
const {createPassStore}=require(path.join(serverRoot,'store.cjs')),{createHandler}=require(path.join(serverRoot,'http.cjs')),config=require(path.join(root,'fortzone-season-config.js'));
const start='2027-01-01T00:00:00Z',startMs=Date.parse(start),DAY=86400000,tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fz-pass-')),dbFile=path.join(tmp,'pass.db');
let now=startMs+1000,store,server;
const secret='trusted-test-authority-token-0123456789';
const accountFromRequest=req=>req.headers.authorization==='Bearer a'?'alice':req.headers.authorization==='Bearer b'?'bob':null;
const result=(match,kills=5,placement=1,seconds=600,mode='normal')=>({matchId:match,kills,placement,seconds,mode,endedAt:now});
(async()=>{
 try{
  assert.equal(config.rewards.length,100);assert.equal(new Set(config.rewards.map(r=>r.id)).size,100);
  store=createPassStore(dbFile,{startsAt:start,now:()=>now});
  server=http.createServer(createHandler({store,resolveAccount:accountFromRequest,matchCredential:secret}));await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+'/api/games/fortzone-season';
  const call=(suffix='',token,payload,priv)=>fetch(base+suffix,{method:payload?'POST':'GET',headers:{...(token?{authorization:'Bearer '+token}:{}),...(priv?{'x-fz-match-token':priv}:{}),...(payload?{'content-type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{})});
  assert.equal((await call()).status,401);
  assert.equal((await call('/internal/result','a',{account:'alice',result:result('forged')})).status,403);
  assert.equal((await call('/claim','a',{level:1})).status,409);
  assert.equal((await call('/claim','a',{level:1,account:'bob',xp:50000})).status,400);
  let res=await call('/internal/result',null,{account:'alice',result:result('match1')},secret);assert.equal(res.status,200);
  let s=(await res.json()).state;assert.equal(s.xp,925);assert.equal(s.level,1); // 725 + 200 daily kills
  res=await call('/internal/result',null,{account:'alice',result:result('match1')},secret);assert.equal((await res.json()).duplicate,true);assert.equal(store.snapshot('alice').xp,925);
  assert.equal((await call('/internal/result',null,{account:'alice',result:result('match1',6)},secret)).status,409);
  res=await call('/claim','a',{level:1});let claim=await res.json();assert.equal(claim.state.owned.length,1);assert.equal(claim.reward.id,config.rewards[0].id);
  assert.equal((await (await call('/claim','a',{level:1})).json()).duplicate,true);
  assert.equal((await (await call('','b')).json()).xp,0);assert.equal((await call('/claim','b',{level:1})).status,409);
  assert.equal((await call('/internal/result',null,{account:'alice',result:result('training',0,1,60,'training')},secret)).status,400);
  now+=DAY;store.record('alice',result('match2',0,20,100));s=store.snapshot('alice');assert.equal(s.xp,975);assert.equal(s.missions.find(m=>m.id==='daily-kills').progress,0);
  store.record('alice',result('match3',5));assert.equal(store.snapshot('alice').xp,2100);
  now=startMs+8*DAY;assert.equal(store.snapshot('alice').missions.find(m=>m.id==='weekly-matches').progress,0);
  for(let i=0;i<100;i++)store.record('alice',result('cap'+i,75,1,600,'ranked'));
  assert.equal(store.snapshot('alice').xp,50000);assert.equal(store.snapshot('alice').level,100);
  now=startMs+60*DAY;assert.equal(store.snapshot('alice').active,false);assert.throws(()=>store.record('alice',result('late')),/fora/);
  // Already earned unclaimed rewards remain claimable; ownership persists.
  assert.equal(store.claim('alice',100).reward.level,100);
  await new Promise(resolve=>server.close(resolve));server=null;store.close();store=null;
  store=createPassStore(dbFile,{startsAt:start,now:()=>now});assert.equal(store.snapshot('alice').owned.length,2);assert.equal(store.snapshot('alice').xp,50000);assert.equal(store.snapshot('bob').owned.length,0);
  const ctx=vm.createContext({console,window:{},globalThis:{},Object,Set,Map});ctx.window=ctx;ctx.globalThis=ctx;
  for(const n of ['fortzone-season-config.js','fortzone-skins.js','arena-content.js','fortzone-season.js'])vm.runInContext(fs.readFileSync(path.join(root,n),'utf8'),ctx);
  assert.equal(vm.runInContext("FortzoneSeason.sanitize({glovesSkin:'fz-s01-001'}).glovesSkin",ctx),'original');
  assert.equal(vm.runInContext("fortzoneSkin('gloves','fz-s01-001').id",ctx),'fz-s01-001');
  assert.equal(vm.runInContext("battleCosmeticId('fz-s01-005')",ctx),'fz-s01-005');
  console.log('PASS 100 cosmetic levels, account isolation, server authority, deductions rejected, daily/weekly boundaries, unique match/claim, 50k cap, expiry and durable SQLite persistence');
 }finally{if(server)await new Promise(resolve=>server.close(resolve));store?.close();fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
