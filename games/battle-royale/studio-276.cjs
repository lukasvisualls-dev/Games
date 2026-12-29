const fs=require('fs'),read=n=>fs.readFileSync(n,'utf8').replaceAll('\r\n','\n');
function change(s,a,b){if(!s.includes(a))throw Error('Missing '+a);return s.replace(a,()=>b)}
let d=read('costa-districts.js');
const part=(a,b)=>{let i=d.indexOf(a),j=d.indexOf(b,i);if(i<0||j<0)throw Error(a);return d.slice(i,j)};
const factory=`
 function studioFactory(o,kit){
 const {piece,solid,prop,root}=kit,doors=[],lootSpots=[],buildings=[],houses=[],containers=[],counts={},details={},random=()=>.45;
 const site={x:0,z:0,y:0,f:1,kind:o.t,serial:o.v,city:0,custom:true};
 ${part('function gate(', 'function animate(')}
 ${part('function shutter(', 'const counts=')}
 ${part('function building(', 'const spire=').replace("if((home||kind==='shop')&&typeof FZ2Casas","if(false&&typeof FZ2Casas")}
 ${part('function cargo(', 'if(game?.training')}
 ${part('function service(', 'for(const b of buildings)').replace('env.scene.add(forecourt)','root.add(forecourt)')}
 if(o.t==='station')service(o.v,site);else if(o.t==='cargo')cargo(0,0,0,o.v,1,true);else building(site);
 return {doors,lootSpots,buildings,houses,containers,site};
 }
`;
d=change(d,'CostaStudio.populate(env,building,cargo,reserve,stations);','CostaStudio.populate(env,studioFactory,{buildings,houses,containers,stations,reserve});'+factory);
fs.writeFileSync('costa-districts.js',d);
let v=read('battle-vehicles.js');
v=change(v,"if(o.t.endsWith('25'))","if(!CostaStudio.inEditor&&o.t.endsWith('25'))");
v=change(v,'v.fuel=o.v;', 'CostaStudio.paint(v.group,o.color);v.fuel=o.v;');
v=change(v,'return {farol,setPose','return {studioCar:id=>instantiate(have(id),0,0).group,farol,setPose');
fs.writeFileSync('battle-vehicles.js',v);

fs.writeFileSync('game.js',change(read('game.js'),'if(CostaStudio.editing)return false;', 'if(CostaStudio.editing&&!CostaStudio.walking)return false;'));
