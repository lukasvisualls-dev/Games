/* Original FORTZONE gear and viewmodel hands. Geometry is owned by each item. */
const FortzoneModels=(()=>{
const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const mat=(c,rough=.75,metal=0)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
function put(parent,geom,material,p=V(),scale=V(1,1,1)){const o=new T.Mesh(geom,material);o.position.copy(p);o.scale.copy(scale);parent.add(o);return o}
const ell=(p,m,x,y,z,a,b,c)=>put(p,new T.SphereGeometry(1,20,14),m,V(x,y,z),V(a,b,c));
function roundedBox(w,h,d,r=.025){r=Math.min(r,w/2-.0001,h/2-.0001,d/2-.0001);const a=w/2-r,b=h/2-r;const s=new T.Shape();s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:2,steps:1});g.translate(0,0,-(d-2*r)/2);g.computeVertexNormals();return g}
function box(p,m,x,y,z,w,h,d,r=.012){return put(p,roundedBox(w,h,d,r),m,V(x,y,z))}
function loft(parent,material,points,radii,steps=36,segments=32,axis=V(0,0,1)){
 const curve=new T.CatmullRomCurve3(points),pos=[],uv=[],idx=[];
 for(let i=0;i<=steps;i++){const t=i/steps,c=curve.getPoint(t),tangent=curve.getTangent(t).normalize(),u=(Math.abs(axis.dot(tangent))>.98?V(1,0,0):axis.clone()).cross(tangent).normalize(),v=tangent.clone().cross(u).normalize(),k=t*(radii.length-1),n=Math.min(radii.length-2,Math.floor(k)),f=k-n,rx=T.MathUtils.lerp(radii[n][0],radii[n+1][0],f),rz=T.MathUtils.lerp(radii[n][1],radii[n+1][1],f);
 for(let j=0;j<=segments;j++){const a=j/segments*2*Math.PI,point=c.clone().addScaledVector(u,Math.cos(a)*rx).addScaledVector(v,Math.sin(a)*rz);pos.push(point.x,point.y,point.z);uv.push(j/segments,t);if(i<steps&&j<segments){const k=i*(segments+1)+j;idx.push(k,k+1,k+segments+1,k+1,k+segments+2,k+segments+1)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return put(parent,g,material)
}
function line(p,m,points,r=.004){return put(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),12,r,6,false),m)}
const gearDefaults={
 helmet:[null,[0x17191c,0x131518,0x1d2023],[0x526244,0x35452d,0x283323],[0x9b4c2d,0xc66b36,0x673229]],
 vest:[null,[0x16191b,0x202325,0x101213],[0x4f6141,0x697b51,0x34422e],[0x995233,0xbb7540,0x67372b]],
 pack:[null,[0x546747,0x3b4936,0x202829],[0x465665,0x667a89,0x26333d],[0x82734e,0xa79769,0x524831]]
};


// Original curved ballistic face guard, rounded around both temples with a dipped nose cover.
function faceGuard(g,frame,trim){
 const rows=12,cols=36;const data=[],idx=[];
 function point(t,v){const a=(t-.5)*2.58, bottom=-.009+.030*Math.pow(Math.abs(t-.5)*2,1.7), top=.100+.019*Math.cos(a);return V(Math.sin(a)*.142,bottom+(top-bottom)*v,.003+Math.cos(a)*(.145+.004*Math.sin(Math.PI*v)))}
 for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){const p=point(c/cols,r/rows);data.push(p.x,p.y,p.z);if(r<rows&&c<cols){const a=r*(cols+1)+c;idx.push(a,a+1,a+cols+1,a+1,a+cols+2,a+cols+1)}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data,3));geo.setIndex(idx);geo.computeVertexNormals();const glass=mat(0x201b1b,.32,.30);glass.side=T.DoubleSide;put(g,geo,glass);
 for(const v of [0,1])line(g,frame,Array.from({length:17},(_,i)=>point(i/16,v)),.009);
 for(const t of [0,1])line(g,trim,Array.from({length:8},(_,i)=>point(t,i/7)),.009);
 // Small brow rail and external pivots, without copying another game's asset.
 for(const t of [0.05,.95]){const p=point(t,.65);ell(g,trim,p.x,p.y,p.z,.014,.016,.014)}
}
function buildHelmet(g,level,[m,accent,trim],id){
 const large=level===3, mid=level===2, x=large?.135:.124, y=large?.137:.128, z=large?.129:.116;
 put(g,new T.SphereGeometry(1,48,28,0,Math.PI*2,0,large?1.92:mid?1.82:1.71),m,V(0,.094,-.013),V(x,y,z));
 const ring=put(g,new T.TorusGeometry(1,.035,8,48),trim,V(0,mid?.063:.075,-.013),V(x*.985,z*.99,.115));ring.rotation.x=Math.PI/2;
 for(const s of [-1,1]){
  if(level===1)ell(g,m,s*.105,.043,-.011,.033,.069,.074);
  else box(g,m,s*(large?.128:.117),.045,-.024,.029,large?.112:.082,.095,.012);
  box(g,trim,s*(large?.137:.125),.054,-.020,.016,.046,.061,.007);
  line(g,trim,[V(s*.112,.052,.003),V(s*.095,-.042,.032),V(s*.052,-.080,.041),V(0,-.086,.03)],.006);
  if(id!=='original'){
   const stripe=Array.from({length:17},(_,i)=>{const a=.18+i*.075;return V(s*x*Math.sin(a),.094+y*Math.cos(a)+.002,-.013+.006)});
   line(g,accent,stripe,.0048);
   ell(g,accent,s*(x+.001),.052,-.009,.010,.020,.023);
  }
 }
 if(mid){box(g,accent,0,.103,.104,.072,.040,.026,.006);box(g,trim,0,.104,.120,.035,.02,.015,.004);line(g,trim,[V(-.107,.077,.064),V(-.065,.065,.104),V(0,.063,.124),V(.065,.065,.104),V(.107,.077,.064)],.009)}
 if(large){for(const s of [-1,1])box(g,accent,s*.132,.077,-.031,.025,.04,.082,.005);faceGuard(g,accent,trim)}
}
function buildVest(g,level,[m,accent,trim],id){
 const extra=level===3?.018:0;
 for(const s of [-1,1]){
  box(g,m,s*.095,1.292,.133,.183+extra,.32+extra,.093+extra,.026);
  box(g,m,s*.095,1.292,-.128,.183+extra,.30+extra,.07,.025);
  box(g,trim,s*.145,1.462,.002,.072,.083,.253,.018);
  box(g,trim,s*.188,1.18,0,.052,.11,.235,.014);
  line(g,accent,[V(s*.15,1.43,.185),V(s*.172,1.36,.186),V(s*.17,1.20,.188)],.005);
 }
 const pockets=level===1?2:3;
 for(let i=0;i<pockets;i++){const x=(i-(pockets-1)/2)*.105;box(g,m,x,1.239,.208,.091,.137,.069,.014);box(g,accent,x,1.293,.245,.089,.032,.015,.005);box(g,trim,x,1.237,.247,.024,.045,.007,.004)}
 if(level>1)box(g,accent,0,1.395,.187,.27,.046,.035,.005);
 if(level>2){box(g,m,0,1.088,.169,.30,.081,.061,.018);box(g,accent,0,1.423,.192,.29,.073,.036,.008);for(const s of [-1,1])box(g,trim,s*.193,1.30,.112,.053,.20,.10,.013)}
 if(id!=='original'){for(const s of [-1,1])box(g,accent,s*.096,1.335,.188,.115,.021,.014,.003);box(g,trim,0,1.353,.203,.079,.035,.012,.003)}
 // Front plates sit over clothing and the chest instead of intersecting it.
 for(const o of g.children){o.geometry.computeBoundingBox();const center=o.geometry.boundingBox.getCenter(V()).add(o.position);if(center.z>.09)o.position.z+=.044;}
}
function softShell(g,m,x,y,z,w,h,d,taper=0,round=.50){
 const geo=new T.SphereGeometry(1,36,26),pos=geo.attributes.position;
 const signed=(a,p)=>Math.sign(a)*Math.pow(Math.abs(a),p);
 for(let i=0;i<pos.count;i++){
  const px=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i);
  pos.setXYZ(i,signed(px,round)*w*.5*(1-taper*Math.max(0,py)),signed(py,round)*h*.5,signed(pz,round)*d*.5*(1-.07*Math.max(0,py)));
 }
 geo.computeVertexNormals();return put(g,geo,m,V(x,y,z));
}
function buildPack(g,level,[m,accent,trim],id){
 const w=[0,.255,.335,.41][level],h=[0,.35,.44,.53][level],d=[0,.142,.193,.245][level], y=1.34,z=-.145-d*.48;
 m.roughness=.92;accent.roughness=.88;
 softShell(g,m,0,y,z,w,h,d,level===1?.24:level===2?.10:.04,level===1?.75:.50);
 // Curved padded back, binding, prominent zipper, shoulder harness.
 softShell(g,trim,0,y,-.148,w*.84,h*.91,.035,.05,.65);
 const rear=z-d*.5;
 const pocketH=h*(level===1?.43:.50);
 softShell(g,accent,0,y-h*.19,rear-.025,w*.84,pocketH,.075,.06,.57);
 for(const s of [-1,1]){
  line(g,trim,[V(s*w*.44,y-h*.40,rear-.011),V(s*w*.48,y-h*.13,rear-.009),V(s*w*.48,y+h*.25,rear+.006),V(s*w*.35,y+h*.45,rear+.021)],.008);
  line(g,trim,[V(s*w*.35,y+h*.44,-.14),V(s*.14,1.53,.035),V(s*.153,1.39,.15),V(s*.147,1.17,.13),V(s*w*.43,y-h*.40,-.145)],.017);
  if(level>1){box(g,trim,s*w*.37,y-h*.21,rear-.059,.028,h*.37,.018,.005);box(g,accent,s*w*.37,y-h*.12,rear-.07,.041,.025,.01,.004)}
  if(level===3){softShell(g,m,s*w*.52,y-h*.16,z,.087,h*.46,d*.79,.04,.59);box(g,accent,s*w*.55,y-h*.07,z-.02,.081,.052,d*.72,.01)}
 }
 const topY=y+h*.50;
 line(g,trim,[V(-w*.15,topY,-.21),V(-w*.13,topY+.035,-.211),V(w*.13,topY+.035,-.211),V(w*.15,topY,-.21)],.009);
 line(g,trim,[V(-w*.31,y-.06,rear-.065),V(0,y-.035,rear-.066),V(w*.31,y-.06,rear-.065)],.005);
 box(g,trim,w*.27,y-.064,rear-.072,.011,.028,.009,.003);
 if(level===3){line(g,trim,[V(-w*.39,y+h*.35,rear+.020),V(0,y+h*.40,rear+.004),V(w*.39,y+h*.35,rear+.020)],.013);softShell(g,accent,0,y+h*.12,rear-.017,w*.74,.062,.052,.07,.6)}
 if(id!=='original'){for(const s of [-1,1])line(g,accent,[V(s*w*.32,y+h*.27,rear-.013),V(s*w*.22,y+h*.1,rear-.019),V(s*w*.18,y+h*.05,rear-.020)],.008);box(g,trim,0,y-h*.14,rear-.066,w*.27,.037,.009,.006);box(g,accent,0,y-h*.14,rear-.073,w*.19,.009,.008,.003)}
}
function hand(parent,position,basis,grip=false,scale=1,colors){const {worn,main,pad,gloveTrim}=colors;const h=new T.Group();h.position.copy(position);h.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(...basis));h.scale.setScalar(scale);parent.add(h);
 ell(h,main,0,.015,0,.034,.050,.019);ell(h,main,-.019,.018,-.008,.023,.030,.018);
 ell(h,pad,0,.024,-.015,.028,.029,.008);if(worn)box(h,gloveTrim,0,-.018,0,.064,.029,.039,.008);
 const digits=[],xs=[-.024,-.008,.009,.025],lens=[.052,.063,.058,.044];
 function digit(x,y,z,len,r,thumb=false){
  let parent=h;const chain=[];
  for(let k=0;k<3;k++){const part=new T.Group(),l=len*[.43,.32,.25][k];part.name='FZ_viewFinger_'+digits.length+'_'+k;part.position.set(k?0:x,k?len*[.43,.32][k-1]:y,k?0:z);parent.add(part);
   if(!k&&thumb)part.rotation.z=.64;
   const width=r*[1,.88,.70][k];ell(part,main,0,l*.48,0,width,l*.64,width*.89);chain.push(part);parent=part;
  }
  digits.push(chain);
 }
 digit(-.026,.004,-.005,.054,.011,true);
 for(let i=0;i<4;i++){const y=.048-Math.abs(i-1.5)*.004;digit(xs[i],y,0,lens[i],.010);ell(h,pad,xs[i],y+.004,-.008,.009,.012,.006);}
 h.userData.fingerJointCount=15;let curls=[0,0,0,0,0];
 h.setGrip=(value,dt=0)=>{const alpha=dt?1-Math.exp(-Math.min(dt,.1)*24):1;
  for(let i=0;i<5;i++){const target=Array.isArray(value)?value[i]:value;curls[i]+=(target-curls[i])*alpha;digits[i].forEach((j,k)=>{j.rotation.x=curls[i]*(i===0?[.55,.85,.65][k]:[.85,1.15,.75][k]);});}
 };
 h.setGrip(grip?.82:.14);
 return h
}

const gearCache=new Map();
function gear(kind,level,skin='original',center=true){
 if(![1,2,3].includes(level))throw Error('Nível inválido');
 const k=kind==='backpack'?'pack':kind,entry=fortzoneSkin(kind,skin),key=[kind,level,entry.id,center].join(':'),cached=gearCache.get(key);if(cached)return cached.clone(true);const palette=entry.colors||gearDefaults[k][level],g=new T.Group();
 const materials=[mat(palette[0],.65,.12),mat(palette[1],.83,.03),mat(palette[2],.92)];
 ({helmet:buildHelmet,vest:buildVest,pack:buildPack})[k](g,level,materials,entry.id);
 // The authored coordinates are relative to the anatomy, not the loot bounds.
 const anchor=kind==='helmet'?V():kind==='vest'?V(0,1.292,0):V(0,1.34,0);
 g.position.sub(anchor);const group=new T.Group();group.add(g);
 if(center){group.updateMatrixWorld(true);g.position.sub(new T.Box3().setFromObject(group).getCenter(V()));}
 group.userData.equipmentSkin=entry.id;group.userData.equipmentKind=kind;group.userData.equipmentLevel=level;
 group.traverse(o=>{if(o.isMesh){o.userData.sharedBattleGeometry=true;o.userData.sharedBattleMaterial=true;}});gearCache.set(key,group);return group.clone(true);
}
function viewHands(group,held,item,prefs,characterId){
 const worn=!!(prefs.clothesMask&4),pal=fortzoneSkin('gloves',prefs.glovesSkin).colors;
 const skin=mat(characterId==='soldier-female'?0xc79c80:0xbe9378,.78),main=worn?mat(pal[0],.88):skin,pad=worn?mat(pal[1],.73):skin,gloveTrim=worn?mat(pal[2]||pal[0],.94):skin;
 const sleeve=prefs.clothesMask&1?mat(fortzoneSkin('shirt',prefs.shirtSkin).colors[0],.92):skin,colors={worn,main,pad,gloveTrim};
 held.updateMatrixWorld(true);const b=new T.Box3().setFromObject(held),s=b.getSize(V()),c=b.getCenter(V());
 const h=new T.Group();h.userData.viewHands=true;group.add(h);
 const grip=item?V(c.x+s.x*.12, b.min.y+s.y*.28,b.max.z-s.z*.27):V(.24,-.31,-.48);
 const support=item?V(c.x-s.x*.23,c.y-s.y*.25,b.min.z+s.z*.43):V(-.24,-.31,-.48);
 const scale=.69,openBasis=[V(1,0,0),V(0,.6,-.8),V(0,.8,.6)];
 const right=hand(h,grip,item?[V(0,1,0),V(0,0,-1),V(-1,0,0)]:openBasis,!!item,scale,colors);
 const left=hand(h,support,item?[V(0,0,-1),V(1,0,0),V(0,-1,0)]:openBasis,!!item,scale,colors);left.scale.x=-scale;
 const arms=[right,left].map((hand,i)=>{const base=V(i?-.32:.36,-.52,-.12);
  const sleeveMesh=loft(h,sleeve,[V(0,0,0),V(0,.35,0),V(0,.75,0),V(0,1,0)],[[.066,.065],[.056,.055],[.037,.039],[.025,.026]],16,12);
  return {hand,base,sleeveMesh,rest:hand.position.clone(),q:hand.quaternion.clone()};
 });
 const mag=held.getObjectByName('FZ_magazine')||(()=>{let found=null;held.traverse(o=>{if(!found&&o.isMesh&&/^(magazine|mag|clip)([_. -]|$)/i.test(o.name))found=o;});return found;})();
 const magRest=mag?.position.clone(),magRotation=mag?.quaternion.clone();
 // Imported models may have a fused magazine; never cut or deform their mesh.
 const cls=item?.kind==='weapon'&&(typeof weaponClass==='function'?weaponClass(item):item.typeId);
 const compatible=['fuzil','smg','lmg','pistola','sniper'].includes(cls);
 const spare=!mag&&compatible?box(h,mat(0x303941,.5,.35),0,0,0,.040,.115,.055,.004):null;if(spare)spare.visible=false;
 let phase=0,blend=0;
 h.animate=(state={})=>{const dt=state.dt??0;phase+=dt*(state.running?11:7);const reloading=state.reload>0&&item?.kind==='weapon',t=reloading?Math.max(0,Math.min(1,1-state.reload/1.3)):0,reaching=reloading?Math.sin(Math.PI*t):0;
  blend+=(reaching-blend)*(dt?1-Math.exp(-dt*19):1);
  for(const [i,a]of arms.entries()){const move=state.moving&&!item?Math.sin(phase+i*Math.PI)*.032:0;a.hand.position.copy(a.rest);a.hand.position.y+=move;
   if(i&&item?.kind==='weapon'){a.hand.position.y-=blend*.18;a.hand.position.z+=blend*.10;a.hand.position.x-=blend*.04;}
   if(item?.kind==='heal'){a.hand.position.y+=Math.sin(phase*.5)*.012;a.hand.position.z+=.025;}
   a.hand.quaternion.copy(a.q);a.hand.setGrip(!item?(state.running?.35:.14):item.kind==='weapon'?(i?.75:[.72,.32,.85,.87,.9]):.7,dt);
   const end=a.hand.position,dir=end.clone().sub(a.base);a.sleeveMesh.position.copy(a.base);a.sleeveMesh.quaternion.setFromUnitVectors(V(0,1,0),dir.clone().normalize());a.sleeveMesh.scale.y=dir.length();
  }
  if(mag){mag.position.copy(magRest);mag.position.y-=blend*.24;mag.quaternion.copy(magRotation).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),blend*.22));}
  if(spare){spare.visible=reloading&&t>.19&&t<.90;spare.position.copy(left.position).add(V(.018,.021,-.015));}
 };
 h.animate({dt:0});
 h.traverse(o=>{if(o.isMesh)o.renderOrder=1000;});return h;
}
return {gear,viewHands,roundedBox};
})();
