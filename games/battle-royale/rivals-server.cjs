// Optional trusted LAN queue. First peer hosts the authoritative simulation.
const {WebSocketServer}=require('ws'),{randomUUID}=require('node:crypto');
const port=Number(process.env.PORT||8791),host=process.env.HOST||'127.0.0.1';
const wss=new WebSocketServer({port,host,path:'/fortzone',maxPayload:2**21,perMessageDeflate:false});
const waiting=new Map();
wss.on('connection',(s,req)=>{
 const url=new URL(req.url,'http://local'),key=url.searchParams.get('queue');
 if(wss.clients.size>32||!/^3\.0\.0:[\w-]{1,32}$/.test(key||''))return s.close(1008);
 let start=Date.now(),count=0;s.live=true;s.on('pong',()=>s.live=true);
 s.on('error',()=>s.terminate());
 s.on('close',()=>{if(waiting.get(key)===s)waiting.delete(key);if(s.peer?.readyState===1)s.peer.close(1000,'Fim da partida')});
 s.on('message',(raw,binary)=>{
  if(Date.now()-start>1000){count=0;start=Date.now()}
  if(binary||!s.peer||++count>120||s.peer.bufferedAmount>4e6)return s.close(1008);
  let p;try{p=JSON.parse(raw)}catch{return s.close(1007)}
  if(p?.room!==s.room||p.kind!==s.kind||typeof p.body!=='object'||(p.kind==='input'&&raw.length>16384))return s.close(1008);
  if(s.peer.readyState===1)s.peer.send(raw,{binary:false});
 });
 const first=waiting.get(key);
 if(!first||first.readyState!==1){waiting.set(key,s);return}
 waiting.delete(key);const room=randomUUID();
 for(const [a,b,role,kind] of [[first,s,'host','state'],[s,first,'guest','input']]){
  Object.assign(a,{peer:b,room,kind});a.send(JSON.stringify({role,room}))
 }
});
setInterval(()=>{for(const s of wss.clients){if(!s.live)s.terminate();else{s.live=false;s.ping()}}},30000).unref();
module.exports=wss;
