'use strict';
const {DatabaseSync}=require('node:sqlite');
const config=require('../battle-royale/fortzone-season-config.js');
const DAY=86400000,MAX=config.levels*config.xpPerLevel;
class PassError extends Error{constructor(status,message){super(message);this.status=status;}}
const requireThat=(ok,status,message)=>{if(!ok)throw new PassError(status,message)};
const idOk=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
function createPassStore(file,{startsAt,now=Date.now}={}){
 const start=Date.parse(startsAt),end=start+config.days*DAY;
 requireThat(typeof startsAt==='string'&&Number.isFinite(start)&&start%DAY===0,500,'Início da temporada deve ser meia-noite UTC.');
 const db=new DatabaseSync(file);db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS seasons(id TEXT PRIMARY KEY,start INTEGER NOT NULL,end INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS progress(account TEXT NOT NULL,season TEXT NOT NULL,xp INTEGER NOT NULL CHECK(xp BETWEEN 0 AND 50000),PRIMARY KEY(account,season));
 CREATE TABLE IF NOT EXISTS results(account TEXT NOT NULL,match TEXT NOT NULL,season TEXT NOT NULL,ended INTEGER NOT NULL,kills INTEGER NOT NULL,seconds INTEGER NOT NULL,placement INTEGER NOT NULL,mode TEXT NOT NULL,xp INTEGER NOT NULL,PRIMARY KEY(account,match));
 CREATE INDEX IF NOT EXISTS results_period ON results(account,season,ended);
 CREATE TABLE IF NOT EXISTS missions(account TEXT NOT NULL,season TEXT NOT NULL,mission TEXT NOT NULL,period INTEGER NOT NULL,PRIMARY KEY(account,season,mission,period));
 CREATE TABLE IF NOT EXISTS rewards(account TEXT NOT NULL,season TEXT NOT NULL,level INTEGER NOT NULL,reward TEXT NOT NULL,claimed INTEGER NOT NULL,PRIMARY KEY(account,season,level),UNIQUE(account,reward));`);
 db.prepare('INSERT OR IGNORE INTO seasons VALUES(?,?,?)').run(config.id,start,end);
 const dates=db.prepare('SELECT * FROM seasons WHERE id=?').get(config.id);
 requireThat(dates.start===start&&dates.end===end,500,'Datas existentes não podem ser alteradas.');
 const tx=f=>{db.exec('BEGIN IMMEDIATE');try{const result=f();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}};
 const xpOf=a=>db.prepare('SELECT xp FROM progress WHERE account=? AND season=?').get(a,config.id)?.xp||0;
 const accountOk=a=>requireThat(idOk(a),401,'Conta inválida.');
 const addXp=(a,xp)=>db.prepare('INSERT INTO progress VALUES(?,?,?) ON CONFLICT(account,season) DO UPDATE SET xp=min(50000,progress.xp+excluded.xp)').run(a,config.id,Math.min(MAX,xp));
 const bounds=(t,m)=>{const span=(m.period==='daily'?1:7)*DAY,first=start+Math.floor((t-start)/span)*span;return [first,Math.min(end,first+span)]};
 const missionProgress=(a,m,t)=>{
  const [first,last]=bounds(t,m),r=db.prepare('SELECT count(*) AS matches,coalesce(sum(kills),0) AS kills FROM results WHERE account=? AND season=? AND ended>=? AND ended<?').get(a,config.id,first,last);
  return {...m,progress:Math.min(m.target,r[m.metric]),completed:!!db.prepare('SELECT 1 FROM missions WHERE account=? AND season=? AND mission=? AND period=?').get(a,config.id,m.id,first),periodStart:first,periodEnd:last};
 };
 function snapshot(a){
  accountOk(a);const t=now(),xp=xpOf(a);
  return {season:config.id,startsAt:start,endsAt:end,serverTime:t,active:t>=start&&t<end,xp,level:Math.floor(xp/config.xpPerLevel),levels:config.levels,xpPerLevel:config.xpPerLevel,
    missions:t>=start&&t<end?config.missions.map(m=>missionProgress(a,m,t)):[],
    claimed:db.prepare('SELECT level FROM rewards WHERE account=? AND season=? ORDER BY level').all(a,config.id).map(r=>r.level),
    owned:db.prepare('SELECT reward FROM rewards WHERE account=? ORDER BY reward').all(a).map(r=>r.reward)};
 }
 function record(a,r){
  accountOk(a);const t=now();
  requireThat(r&&idOk(r.matchId)&&['normal','ranked','rivals'].includes(r.mode)&&Number.isSafeInteger(r.endedAt)&&Number.isInteger(r.kills)&&r.kills>=0&&r.kills<=75&&Number.isInteger(r.seconds)&&r.seconds>=0&&r.seconds<=7200&&Number.isInteger(r.placement)&&r.placement>=1&&r.placement<=76,400,'Resultado inválido.');
  return tx(()=>{
   const prior=db.prepare('SELECT * FROM results WHERE account=? AND match=?').get(a,r.matchId);
   if(prior){requireThat(prior.season===config.id&&prior.ended===r.endedAt&&prior.kills===r.kills&&prior.seconds===r.seconds&&prior.placement===r.placement&&prior.mode===r.mode,409,'Resultado duplicado divergente.');return {duplicate:true,state:snapshot(a)};}
   requireThat(t>=start&&t<end&&r.endedAt>=start&&r.endedAt<end&&r.endedAt<=t&&t-r.endedAt<=DAY,409,'Partida fora da temporada ou do prazo.');
   const xp=50+25*r.kills+(r.seconds>=600?100:0)+(r.placement<=10?150:0)+(r.placement===1?300:0);
   db.prepare('INSERT INTO results VALUES(?,?,?,?,?,?,?,?,?)').run(a,r.matchId,config.id,r.endedAt,r.kills,r.seconds,r.placement,r.mode,xp);
   addXp(a,xp);
   for(const m of config.missions){const status=missionProgress(a,m,r.endedAt);
    if(status.progress>=m.target&&!status.completed){db.prepare('INSERT INTO missions VALUES(?,?,?,?)').run(a,config.id,m.id,status.periodStart);addXp(a,m.xp);}}
   return {duplicate:false,state:snapshot(a)};
  });
 }
 function claim(a,level){
  accountOk(a);requireThat(Number.isInteger(level)&&level>=1&&level<=config.levels,400,'Nível inválido.');
  return tx(()=>{const reward=config.rewards[level-1];const prior=db.prepare('SELECT 1 FROM rewards WHERE account=? AND reward=?').get(a,reward.id);
    if(!prior){requireThat(xpOf(a)>=level*config.xpPerLevel,409,'Nível ainda bloqueado.');
    db.prepare('INSERT INTO rewards VALUES(?,?,?,?,?)').run(a,config.id,level,reward.id,now());}
    return {duplicate:!!prior,reward,state:snapshot(a)};
  });
 }
 return {snapshot,record,claim,close:()=>db.close()};
}
module.exports={createPassStore,PassError};
