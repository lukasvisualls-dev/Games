/* FORTZONE 3.0.11: pure geometry and match rules. No renderer dependencies. */
const FZ311=(()=>{
 'use strict';
 const CONFIG=Object.freeze({roadCell:20,roadDepthBias:1,botNear:140,botFar:300,botLimit:110,hotDropFraction:.26,hotDropMin:65,hotDropMax:190,respawnSeconds:25,captureSeconds:25,captureRadius:15});
 const EPS=1e-7, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
 function uniqueRoads(roads){
  const seen=new Set();
  return roads.filter(r=>{
   if(!r?.a||!r.b||!Number.isFinite(r.a.x+r.a.z+r.b.x+r.b.z)||Math.hypot(r.b.x-r.a.x,r.b.z-r.a.z)<.05)return false;
   const key=[r.a,r.b].map(p=>p.x.toFixed(3)+','+p.z.toFixed(3)).sort().join('|');
   if(seen.has(key))return false;seen.add(key);return true;
  });
 }
 // Clip a convex polygon against another convex polygon, returning the
 // non-overlapping remainder. Coordinates include height and UV attributes.
 const cross=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
 const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[2]-b[0]*a[2]},0)*.5;
 const interpolate=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 function split(poly,a,b,sign){
  const inside=[],outside=[];
  for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length],d=cross(a,b,p)*sign,e=cross(a,b,q)*sign,on=d>=-EPS;
   (on?inside:outside).push(p);
   if(on!==(e>=-EPS)){const v=interpolate(p,q,clamp(d/(d-e),0,1));inside.push(v);outside.push(v);}
  }
  return [inside,outside];
 }
 function subtract(poly,clip){
  const sign=Math.sign(area(clip));if(!sign)return [poly];let inner=poly;const out=[];
  for(let i=0;i<clip.length&&inner.length>=3;i++){
   const [yes,no]=split(inner,clip[i],clip[(i+1)%clip.length],sign);
   if(no.length>=3&&Math.abs(area(no))>EPS)out.push(no);inner=yes;
  }
  return out;
 }
 // Each span is the actual four-vertex asphalt strip between two samples.
 // Separate roads may meet or cross but only one surface owns each XZ point.
 // Same-road neighboring strips are intentionally not subtracted.
 function roadSurface(spans){
  const cells=new Map(),size=CONFIG.roadCell,position=[],uv=[],marking=[],index=[];
  function keys(pad,poly){
   const result=[],xs=poly.map(a=>a[0]),zs=poly.map(a=>a[2]);
   for(let i=Math.floor((Math.min(...xs)-pad)/size);i<=Math.floor((Math.max(...xs)+pad)/size);i++)
    for(let j=Math.floor((Math.min(...zs)-pad)/size);j<=Math.floor((Math.max(...zs)+pad)/size);j++)result.push(i+':'+j);
   return result;
  }
  for(const span of spans){
   const k=keys(0,span.poly);for(const a of k){if(!cells.has(a))cells.set(a,[]);cells.get(a).push(span);}
  }
  const distance=(p,a,b)=>{const x=b[0]-a[0],z=b[2]-a[2],t=clamp(((p[0]-a[0])*x+(p[2]-a[2])*z)/(x*x+z*z||1),0,1);return Math.hypot(p[0]-a[0]-t*x,p[2]-a[2]-t*z)};
  for(let si=0;si<spans.length;si++){
   const span=spans[si],near=new Set(keys(8,span.poly).flatMap(k=>cells.get(k)||[]));
   const candidate=[...near].filter(o=>o.road!==span.road);
   for(const tri of span.triangles){
    let parts=[tri];
    for(const other of candidate){if(other.order>=span.order)continue;parts=parts.flatMap(p=>subtract(p,other.poly));if(!parts.length)break;}
    for(const p of parts){
     const n=position.length/3;
     for(const v of p){
      position.push(v[0],v[1],v[2]);uv.push(v[3],v[4]);
      let fade=v[5];for(const o of candidate){
       // Remove stripes near junctions, including perpendicular intersections.
       const d=distance(v,o.centerA,o.centerB);fade=Math.min(fade,clamp((d-5)/6,0,1));
      }
      marking.push(fade);
     }
     for(let i=1;i<p.length-1;i++)if(Math.abs(area([p[0],p[i],p[i+1]]))>EPS)index.push(n,n+i,n+i+1);
    }
   }
  }
  return {position,uv,marking,index};
 }
 // Farthest-point selection on one representative loot site per cell.
 // Updating cached nearest distances is O(points * centers), not O(points * centers²).
 function landingCenters(pool,count,first=0){
  const cells=new Map();for(const p of pool){if(!Number.isFinite(p.x+p.z))continue;const k=Math.floor(p.x/64)+','+Math.floor(p.z/64);if(!cells.has(k))cells.set(k,p);}
  const sites=[...cells.values()],result=[];if(!sites.length||count<1)return result;
  const nearest=new Float64Array(sites.length);nearest.fill(Infinity);let chosen=Math.abs(Math.floor(first))%sites.length;
  for(let i=0;i<count;i++){
   const site=sites[chosen];result.push(site);let far=-1,next=chosen;
   for(let j=0;j<sites.length;j++){const p=sites[j];nearest[j]=Math.min(nearest[j],(p.x-site.x)**2+(p.z-site.z)**2);if(nearest[j]>far){far=nearest[j];next=j;}}
   chosen=far>0?next:(chosen+1)%sites.length;
  }return result;
 }
 function botCount(defaultCount,rules,training=false){
  if(training)return 8;if(Number.isFinite(rules?.bots))return rules.bots;
  return Math.min(CONFIG.botLimit,Math.max(defaultCount,Math.round(defaultCount*1.25)));
 }
 function botInterval(distance,phase,engaged,index){
  return phase==='air'||engaged||distance<CONFIG.botNear?0:distance<CONFIG.botFar?.09+(index%5)*.012:.20+(index%7)*.01;
 }
 // Deterministic furnishing layout. Reserve an uninterrupted central aisle,
 // stair bay, door swing and existing objects. Reject any intersecting AABB.
 function furnish({x,z,y,w,d,f=1,seed=0,floor=0,items,blocked=()=>false}){
  const placed=[],occupied=[];let state=(Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(z*100),19349663)^seed^Math.imul(floor+1,83492791))>>>0;
  const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  for(const item of items){
   if(!item||item.width<=0||item.depth<=0)continue;
   for(let i=0;i<18;i++){
    const yaw=(i%2)*Math.PI/2,hw=(i%2?item.depth:item.width)/2+.17,hd=(i%2?item.width:item.depth)/2+.17;
    const side=i%4<2?-1:1,u=side*(w-hw-.42-rng()*Math.min(1.2,w*.14)),v=(rng()*2-1)*(d-hd-.5);
    // A floor's center stays walkable, and the right wall is reserved for stairs.
    if(w-hw<1||d-hd<1||Math.abs(u)-hw<.95||floor>0&&u>0||u>0&&w>4.5&&Math.abs(u)+hw>w-2.25)continue;
    const a={minX:x+u-hw,maxX:x+u+hw,minZ:z+f*v-hd,maxZ:z+f*v+hd};
    if(occupied.some(b=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ)||blocked(a,y,item.height))continue;
    occupied.push(a);placed.push({...item,x:x+u,y,z:z+f*v,yaw});break;
   }
  }
  return placed;
 }
 // Match rules are isolated so the game can integrate them without relying
 // on rendering, elapsed wall-clock time or generating duplicate vehicles.
 function territory({captureSeconds=CONFIG.captureSeconds,respawnSeconds=CONFIG.respawnSeconds,radius=CONFIG.captureRadius,bases=[{x:-150,z:0},{x:150,z:0}],frota=['tank','tank','tank','jet','jet','helicopter']}={}){
  const slots=[0,1].flatMap(team=>frota.map((kind,i)=>({id:team+':'+i,team,kind,state:'empty',due:0,vehicle:null})));
  const objectives=bases.map((p,team)=>({...p,team,progress:0,contested:false,attackers:0,defenders:0}));
  let winner=null,time=0;
  function tick(dt,entities,spawn,clear){
   if(winner!==null)return winner;
   time+=Math.max(0,dt);
   for(const o of objectives){
    const inside=entities.filter(e=>e.alive&&!e.downed&&e.phase==='playing'&&e.vehicleId<0&&Math.abs(e.pos.y-(o.y??e.pos.y))<4&&Math.hypot(e.pos.x-o.x,e.pos.z-o.z)<=radius);
    o.attackers=inside.filter(e=>e.team===1-o.team).length;o.defenders=inside.filter(e=>e.team===o.team).length;o.contested=!!(o.attackers&&o.defenders);
    if(o.attackers&&!o.defenders)o.progress=clamp(o.progress+dt/captureSeconds,0,1);
    else if(!o.attackers)o.progress=clamp(o.progress-dt/captureSeconds*.5,0,1);
   }
   // Simultaneous completion is contested: do not choose a team by array order.
   if(objectives.every(o=>o.progress>=1)){objectives.forEach(o=>o.progress=.99);}
   else for(const o of objectives)if(o.progress>=1){winner=1-o.team;return winner;}
   for(const s of slots){
    if(s.state==='active'&&s.vehicle?.destroyed){s.state='waiting';s.due=time+respawnSeconds;}
    if((s.state==='empty'||s.state==='waiting')&&time>=s.due&&clear(s)){
     const vehicle=spawn(s);if(vehicle){s.vehicle=vehicle;s.state='active';}
    }
   }
   return winner;
  }
  return {slots,objectives,tick,get winner(){return winner},get time(){return time}};
 }
 return {CONFIG,uniqueRoads,area,subtract,roadSurface,landingCenters,botCount,botInterval,furnish,territory};
})();
if(typeof module!=='undefined')module.exports=FZ311;
