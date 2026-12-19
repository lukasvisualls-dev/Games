'use strict';
const http=require('node:http'),{timingSafeEqual}=require('node:crypto'),{PassError,createPassStore}=require('./store.cjs');
const prefix='/api/games/fortzone-season';
const json=(res,code,body)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body))};
async function body(req){if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw new PassError(415,'Envie JSON.');let size=0,parts=[];for await(const chunk of req){size+=chunk.length;if(size>4096)throw new PassError(413,'Corpo grande demais.');parts.push(chunk)}try{return JSON.parse(Buffer.concat(parts).toString())}catch{throw new PassError(400,'JSON inválido.');}}
function equalSecret(got,want){const a=Buffer.from(got||''),b=Buffer.from(want||'');return b.length>=32&&a.length===b.length&&timingSafeEqual(a,b)}
function createHandler({store,resolveAccount,matchCredential}){
 if(typeof resolveAccount!=='function'||typeof matchCredential!=='string'||matchCredential.length<32)throw Error('Autenticação e credencial do servidor de partidas obrigatórias.');
 return async(req,res)=>{
  try{
   const route=new URL(req.url,'http://localhost').pathname;
   if(req.method==='POST'&&route===prefix+'/internal/result'){
    if(!equalSecret(req.headers['x-fz-match-token'],matchCredential))throw new PassError(403,'Somente a autoridade de partidas pode registrar resultados.');
    const data=await body(req);return json(res,200,store.record(data.account,data.result));
   }
   if(!((req.method==='GET'&&route===prefix)||(req.method==='POST'&&route===prefix+'/claim')))throw new PassError(404,'Rota inexistente.');
   const account=await resolveAccount(req);if(!account)throw new PassError(401,'Conta JARVIS autenticada necessária.');
   if(req.method==='GET')return json(res,200,store.snapshot(account));
   // The authenticated account is authoritative; never take account or XP from the request.
   const data=await body(req);
   if(!data||Object.keys(data).length!==1||!Object.hasOwn(data,'level'))throw new PassError(400,'Somente o nível pode ser enviado.');
   return json(res,200,store.claim(account,data.level));
  }catch(e){return json(res,e instanceof PassError?e.status:500,{error:e instanceof PassError?e.message:'Serviço temporariamente indisponível.'})}
 };
}
function supabaseAccount({url,anonKey}){
 const origin=new URL(url);if(origin.protocol!=='https:'||!anonKey)throw Error('Supabase HTTPS e chave pública obrigatórios.');
 return async req=>{
  const token=req.headers.authorization;if(typeof token!=='string'||!/^Bearer [^\s]+$/.test(token))return null;
  const r=await fetch(new URL('/auth/v1/user',origin),{headers:{Authorization:token,apikey:anonKey},signal:AbortSignal.timeout(5000)});
  if(!r.ok)return null;const u=await r.json();return typeof u.id==='string'?u.id:null;
 };
}
if(require.main===module){
 const store=createPassStore(process.env.FZ_PASS_DB||'fortzone-pass.sqlite',{startsAt:process.env.FZ_SEASON_START});
 const handler=createHandler({store,resolveAccount:supabaseAccount({url:process.env.SUPABASE_URL,anonKey:process.env.SUPABASE_ANON_KEY}),matchCredential:process.env.FZ_MATCH_CREDENTIAL});
 const server=http.createServer(handler);server.listen(Number(process.env.PORT)||8080,'127.0.0.1',()=>console.log('FORTZONE pass service ready on loopback; use authenticated HTTPS reverse proxy.'));
}
module.exports={createHandler,supabaseAccount};
