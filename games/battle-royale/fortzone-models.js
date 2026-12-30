/* Original FORTZONE gear and viewmodel hands. Geometry is owned by each item. */
const FortzoneModels=(()=>{
const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const mat=(c,rough=.75,metal=0)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
function put(parent,geom,material,p=V(),scale=V(1,1,1)){const o=new T.Mesh(geom,material);o.position.copy(p);o.scale.copy(scale);parent.add(o);return o}
const ell=(p,m,x,y,z,a,b,c)=>put(p,new T.SphereGeometry(1,20,14),m,V(x,y,z),V(a,b,c));
function roundedBox(w,h,d,r=.025){r=Math.min(r,w/2-.0001,h/2-.0001,d/2-.0001);const a=w/2-r,b=h/2-r;const s=new T.Shape();s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:2,steps:1});g.translate(0,0,-(d-2*r)/2);g.computeVertexNormals();return g}
function box(p,m,x,y,z,w,h,d,r=.012){return put(p,roundedBox(w,h,d,r),m,V(x,y,z))}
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
// 2.4.8: coletes de verdade, do pacote enviado pelo jogador. Ficam no lugar
// do colete procedural quando carregam; se o GLB falhar, o procedural
// continua valendo e nada no jogo quebra.
const coletesGLB=new Map();let coldreGLB=null;
// Caixa que o colete procedural ocupa no corpo: x +-0,21, y 1,088 a 1,47.
const CAIXA_COLETE={alturaAlvo:.385,centroY:1.292,centroZ:.012};
function normaliza(raiz,alvo){
 raiz.updateMatrixWorld(true);
 const peças=[];raiz.traverse(o=>{if(o.isMesh)peças.push(o);});
 if(!peças.length)return null;
 const caixa=new T.Box3().setFromObject(raiz);
 const tam=caixa.getSize(V()),centro=caixa.getCenter(V());
 if(!(tam.y>1e-5))return null;
 const k=alvo.alturaAlvo/tam.y;
 const M=new T.Matrix4().makeTranslation(0,alvo.centroY,alvo.centroZ)
   .multiply(new T.Matrix4().makeScale(k,k,k))
   .multiply(new T.Matrix4().makeTranslation(-centro.x,-centro.y,-centro.z));
 return peças.map(o=>({
  geometry:o.geometry,material:o.material,
  transform:M.clone().multiply(o.matrixWorld)
 }));
}
const kitPronto=(async()=>{
 if(typeof BattleGLTF==='undefined')return false;
 const L=new BattleGLTF.GLTFLoader(),base='assets/costa/';
 // Dois modelos por nivel, do mais leve ao mais pesado. Dois para que dois
 // jogadores do mesmo nivel nao usem o mesmo colete. O 'fz25colete2' ficou
 // de fora: tem 'FBI' escrito na textura, que nao e coisa deste jogo.
 const PORNIVEL={1:['fz25colete6','fz25colete4'],2:['fz25colete5','fz25colete1'],3:['fz25colete3','fz25colete1']};
 const porArquivo=new Map();
 try{
  await Promise.all([...new Set(Object.values(PORNIVEL).flat())].map(async arq=>{
   const cena=(await L.loadAsync(base+arq+'.glb')).scene;
   const peças=normaliza(cena,CAIXA_COLETE);
   if(peças)porArquivo.set(arq,peças);
  }).concat([(async()=>{
   const cena=(await L.loadAsync(base+'fz25coldre.glb')).scene;
   coldreGLB=normaliza(cena,{alturaAlvo:.30,centroY:1.16,centroZ:-.02});
  })()]));
 }catch(e){console.warn('Coletes 3D indisponiveis, usando os procedurais',e);return false;}
 for(const [nivel,arquivos] of Object.entries(PORNIVEL)){
  const op=arquivos.map(a=>porArquivo.get(a)).filter(Boolean);
  if(op.length)coletesGLB.set(+nivel,op);
 }
 gearCache.clear();
 return true;
})();
// Escolhe qual dos modelos do nivel este jogador usa, pela skin dele, para
// que a escolha seja sempre a mesma para a mesma skin.
function somaDoTexto(t){let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return Math.abs(h);}
function vesteGLB(g,peças,base,tom){
 for(const peça of peças){
  const material=peça.material.clone();
  material.color=new T.Color(base).lerp(new T.Color(0xffffff),tom);
  material.userData.fzTinto=true;
  const o=new T.Mesh(peça.geometry,material);
  o.applyMatrix4(peça.transform);
  g.add(o);
 }
}
function buildVest(g,level,[m,accent,trim],id,variante=0){
 const opções=coletesGLB.get(level);
 if(opções){
  const peças=opções[(somaDoTexto(String(id))+variante)%opções.length];
  // A skin ainda manda no tom: a cor multiplica a textura do colete.
  vesteGLB(g,peças,m.color.getHex(),.52);
  // Coldre a partir do nivel 2, que e quando o jogador ja carrega pistola.
  if(level>=2&&coldreGLB)vesteGLB(g,coldreGLB,trim.color.getHex(),.46);
  return;
 }
 const extra=level===3?.018:0;
 for(const s of [-1,1]){
  box(g,m,s*.095,1.292,.133,.183+extra,.32+extra,.093+extra,.026);
  box(g,m,s*.095,1.292,-.128,.183+extra,.30+extra,.07,.025);
  box(g,trim,s*.145,1.462,.002,.072,.083,.253,.018);
  box(g,trim,s*.188,1.18,0,.052,.11,.235,.014);
  line(g,accent,[V(s*.15,1.43,.185),V(s*.172,1.36,.186),V(s*.17,1.20,.188)],.005);
 }
 const pockets=level===1?2:3;
 // Reinforced fabric channels, attachment webbing and closures distinguish the tiers.
 for(const side of [-1,1]){
  for(let row=0;row<level+1;row++){
   const y=1.34-row*.044;
   box(g,trim,side*.097,y,-.168,.15,.018,.009,.003);
   for(let col=0;col<3;col++)box(g,accent,side*.097+(col-1)*.047,y,-.176,.004,.021,.004,.001);
  }
  box(g,accent,side*.187,1.185,.113,.046,.055,.028,.008);
  line(g,trim,[V(side*.07,1.43,.18),V(side*.103,1.45,.17),V(side*.15,1.44,.163)],.004);
 }
 if(level>=2){box(g,trim,0,1.47,-.155,.145,.035,.046,.009);box(g,accent,0,1.47,-.182,.095,.012,.008,.003);}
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
/* variante 1 = mochila largada no chao. A alca de carregar desenha o arco
   que passa pelo ombro e desce pelo peito; sem um torso dentro, no chao, os
   dois arcos ficam no ar que nem perna de aranha. Na variante do chao a alca
   encosta nas costas da mochila, que e como ela cai. */
function buildPack(g,level,[m,accent,trim],id,variante=0){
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
  if(variante===1)
   line(g,trim,[V(s*w*.35,y+h*.44,-.142),V(s*w*.40,y+h*.30,-.108),V(s*w*.42,y+h*.02,-.099),V(s*w*.43,y-h*.30,-.118),V(s*w*.43,y-h*.40,-.145)],.017);
  else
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
const gearCache=new Map();
function gear(kind,level,skin='original',center=true,variante=0){
 const imported=FieldKit.gear(kind,level,skin,center);if(imported)return imported;
 if(![1,2,3].includes(level))throw Error('Nível inválido');
 const k=kind==='backpack'?'pack':kind,entry=fortzoneSkin(kind,skin),key=[kind,level,entry.id,center,variante].join(':'),cached=gearCache.get(key);if(cached)return cached.clone(true);const palette=entry.colors||gearDefaults[k][level],g=new T.Group();
 const materials=[mat(palette[0],.65,.12),mat(palette[1],.83,.03),mat(palette[2],.92)];
 ({helmet:buildHelmet,vest:buildVest,pack:buildPack})[k](g,level,materials,entry.id,variante);
 // The authored coordinates are relative to the anatomy, not the loot bounds.
 const anchor=kind==='helmet'?V():kind==='vest'?V(0,1.292,0):V(0,1.34,0);
 g.position.sub(anchor);const group=new T.Group();group.add(g);
 if(center){group.updateMatrixWorld(true);g.position.sub(new T.Box3().setFromObject(group).getCenter(V()));}
 group.userData.equipmentSkin=entry.id;group.userData.equipmentKind=kind;group.userData.equipmentLevel=level;
 group.traverse(o=>{if(o.isMesh){o.userData.sharedBattleGeometry=true;o.userData.sharedBattleMaterial=true;}});gearCache.set(key,group);return group.clone(true);
}
// Some GLBs have two or three meshes below a joint named magazine.
// Resolve the joint on the equipped clone and cache its rest transform once.
function magazineTrack(held){
 let node=held.getObjectByName('FZ_magazine');
 if(!node)held.traverse(o=>{if(!node&&/^magazine(?:-compact)?$/i.test(o.name))node=o;});
 if(!node)return null;
 held.updateWorldMatrix(true,true);
 const inverse=held.matrixWorld.clone().invert(),bounds=new T.Box3();
 node.traverse(o=>{
  if(!o.isMesh)return;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  bounds.union(o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)));
 });
 if(bounds.isEmpty())return null;
 const rest=node.position.clone(),center=bounds.getCenter(V()),height=bounds.max.y-bounds.min.y;
 const space=new T.Matrix4().copy(node.parent.matrixWorld).invert().multiply(held.matrixWorld);
 const axis=new T.Matrix3().setFromMatrix4(space);
 // During extraction the hand stays at the base. Move only once it has closed.
 const socket=V(center.x,bounds.min.y+Math.min(.042,.22*height),center.z);
 return {node,rest,socket,height,
 // 2.5: o pente segue a curva medida no pacote do M4. 'k' leva centimetros do
 // pacote para as unidades desta arma.
 gesto(g,k){
  const v=g.pente.clone().multiplyScalar(k);
  node.quaternion.copy(g.penteGiro);
  // Gira em torno da boca do pente, nao da origem da arma.
  const boca=V(center.x,bounds.max.y,center.z);
  const giro=boca.clone().sub(boca.clone().applyQuaternion(g.penteGiro));
  node.position.copy(rest).add(v.clone().add(giro).applyMatrix3(axis));
  return socket.clone().sub(boca).applyQuaternion(g.penteGiro).add(boca).add(v);
 },move(p,lowered){
  const step=T.MathUtils.smoothstep;
  const travel=step(p,.21,.44)*(1-step(p,.56,.79));
  const sweep=step(p,.37,.49)*(1-step(p,.52,.65));
  const overhead=center.y>0;
  const offset=V((.062+height*.29)*sweep,(overhead?1:-1)*(height+.045)*travel-.018*sweep,-.031*sweep);
  // Long and compact magazines clear the housing on the same beat, then
  // arc through the support palm instead of disappearing off-screen.
  if(lowered)offset.lerp(lowered.clone().sub(socket),step(p,.32,.46)*(1-step(p,.54,.68)));
  node.position.copy(rest).add(offset.clone().applyMatrix3(axis));
  return socket.clone().add(offset);
 }};
}
function sightCenter(held,box,item){
 const lens=held.children.find(o=>o.name==='Vidro'&&o.userData.fzAcessorio);
 if(lens)return new T.Box3().setFromObject(lens).getCenter(V());
 // Find barrel centre from the muzzle section, then clear the rear housing too.
 const muzzle=held.getObjectByName('FZ_muzzle')?.position;
 const v=V(),body=[];
 held.traverse(o=>{if(o.isMesh&&!o.userData.fzAcessorio&&o.name!=='Pente')body.push(o)});
 function scan(cb){
  for(const o of body){
   const a=o.geometry.attributes.position;
   for(let i=0;i<a.count;i++)cb(v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));
  }
 }
 let end=-Infinity;
 scan(p=>{end=Math.max(end,p.z)});
 let lo=Infinity,hi=-Infinity;
 scan(p=>{if(p.z>=end-.018){lo=Math.min(lo,p.x);hi=Math.max(hi,p.x)}});
 const x=Number.isFinite(lo+hi)?(lo+hi)/2:0;
 const tip=V(x,-Infinity,0);
 scan(p=>{if(Math.abs(p.x-x)<.034&&p.y>tip.y)tip.set(x,p.y,p.z)});
 if(!Number.isFinite(tip.y))tip.set(x,box.max.y,muzzle?.z||0);
 tip.y+=.001;
 return tip;
}
function viewHands(group,held,item,prefs,characterId){
 const h=new T.Group();h.userData.viewHands=true;group.add(h);
 const actor=pilotArms(prefs);
 const smooth=T.MathUtils.smoothstep,mix=T.MathUtils.lerp;
 h.add(actor.group);h.actor=actor;
 const weapon=item?.kind==='weapon',grenade=item?.kind==='grenade';
 const cls=weapon&&(typeof weaponClass==='function'?weaponClass(item):item.typeId);
 const short=cls==='pistola'||cls==='revolver';
 const imported=held.userData.importedWeapon;
 // Work in model units until the complete assembly is placed in camera space.
 held.position.set(0,0,0);held.quaternion.identity();held.scale.setScalar(1);
 held.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(held),size=box.getSize(V());
 const grip=held.getObjectByName('FZ_grip')?.position.clone()||box.getCenter(V());
 const sight=weapon&&cls!=='melee'?sightCenter(held,box,item):null;
 const track=weapon?magazineTrack(held):null;
 const scale=grenade?(item.id===3?.415:.49):weapon?(held.userData.vista||(short?.48:.555)):.48;
 const gripRadius=grenade?(item.id===3?.040:.035):short?.019:.018;
 const anchor=v=>v.clone().sub(grip).multiplyScalar(scale).applyQuaternion(held.quaternion).add(pivot);
 const pivot=V();
 h.cuff=.054;
 h.magazine=track;
 let time=0,guard=0;
 function relaxed(sign,run,step){
  const phase=time*1.74+sign*.38;
  const close=Math.pow(.5+.5*Math.cos(time*1.28+sign*.41),7);
  return [.025,.08,.105,.145,.19].map((v,i)=>v+run*.34+step*.035+
   .026*Math.sin(phase+i*.49)+(.06+.024*i)*close);
 }
 function socket(wrist,facing,normal,curl,axis,lock=true,spread=0){
  facing.normalize();normal.projectOnPlane(facing).normalize();
  return {wrist,facing,normal,curl,axis:axis.normalize(),lock,spread};
 }
 function free(side,sign,o,blend){
  const p=1-T.MathUtils.clamp((o.punch||0)/.32,0,1);
  const strike=blend*(o.punchSide===(side==='R'?1:2)?smooth(p,0,.425)*(1-smooth(p,.5,1)):0);
  const step=(o.kiq?o.gait:+!!o.moving)*Math.sin(o.step)*sign;
  const breath=.0016*Math.sin(1.92*time+.5*sign);
  const wrist=V(sign*mix(.195,.146,blend)-sign*.075*strike,
   mix(-.168,-.152,blend)+breath+.009*step+.018*strike,
   mix(-.348,-.298,blend)-.21*strike-.012*step);
  const stride=o.kiq?(.022+.017*o.pace):o.running?.074:.037;
  wrist.y+=stride*step-(o.crouch?.036:0)-(o.prone?.039:0);
  wrist.z-=stride*step+(o.prone?.073:0);
  if(o.air){wrist.y+=.043*Math.tanh((o.vy||0)/4);wrist.x+=sign*.033;}
  if(o.swimming){
   const angle=o.stroke+sign*Math.PI*.5;
   wrist.set(sign*(.173+.085*Math.abs(Math.sin(angle))),-.15-.129*Math.sin(angle),-.405-.16*Math.cos(angle));
   return socket(wrist,V(-sign*.19,-.15,-1),V(0,-1,.2),[.21,.06,.09,.12,.16],V(-sign*.4,.32,-1));
  }
  if(o.ledge)wrist.lerp(V(sign*.18,-.102,-.51),o.ledge.weight);
  // Keep a forward strike in the lower half of the lens even at full reach.
  wrist.y-=.132*strike;
  const forward=V(-sign*((o.kiq?.28:.57)-.14*blend),(o.kiq?.20:.58)+.19*blend+.28*strike,-.65-.54*strike);
  const inward=V(-sign*.86,-.57,mix(-.48,.05,blend));
  const curl=relaxed(sign,Number(!!o.running),step).map((v,i)=>mix(o.kiq?v*.74:v,i===0?.93:1,blend));
  return socket(wrist,forward,inward,curl,forward.clone(),strike>0,(o.kiq?.58:1)*(1-blend));
 }
 function equip(o,pose){
  const p=weapon&&o.reload>0?T.MathUtils.clamp(1-o.reload/1.3,0,1):0;
  // 2.5: gestos medidos no pacote do M4, valem para toda arma de fogo.
  const fogo=weapon&&cls!=='melee',gesto=fogo&&p>0?FZ2Gestos.le(o.secou?'vazia':'recarga',p):null;
  const saca=item&&pose.saca<1?FZ2Gestos.le('saca',pose.saca):null,tiro=fogo&&pose.tiro<1?FZ2Gestos.le('tiro',pose.tiro):null;
  const mostra=gesto?smooth(p,0,.15)*(1-smooth(p,.84,1)):0;
  const swing=cls==='melee'?Math.sin(Math.PI*T.MathUtils.clamp((o.swing||0)/.36,0,1)):0;
  const change=mostra,contact=track&&gesto?gesto.mao:0;
  const aim=weapon?(pose.ads||0)*(1-change):0;
  const origin=grenade?V(.141,-.132,-.345):weapon?V(short?.132:.146,short?-.145:-.17,short?-.362:-.42):V(0,-.151,-.393);
  // Sight line and the visible backstrap share one reference point.
  const top=Number.isFinite(box.max.y)?(box.max.y-grip.y)*scale:.087;
  pivot.copy(origin).lerp(V(0,-top-.011,short?-.323:-.369),aim);
  pivot.lerp(V(.112,short?-.098:-.112,-.40),change);
  const passo=.0165,desloca=(g,k)=>{if(g)pivot.addScaledVector(g.pos,passo*k);};
  desloca(gesto,.8);desloca(saca,.62);desloca(tiro,(pose.coice||1)*(1-.45*aim));
  // Interpolate the common weapon frame before computing either wrist.
  const carry=weapon&&cls!=='melee'?(h.carry||0)*(1-aim)*(1-change):0;
  if(weapon&&cls!=='melee'){
   pivot.lerp(V(short?.045:-.051,short?-.172:-.198,short?-.34:-.336),carry);
   pivot.x+=.006*Math.sin(o.step)*carry;
   pivot.y+=.004*Math.cos(2*o.step)*carry;
  }
  pivot.x+=pose.bob||0;pivot.y+=(pose.lift||0);
  if(swing){pivot.x-=.166*swing;pivot.z-=.138*swing;pivot.y+=.054*swing;}
  const turn=new T.Quaternion().setFromEuler(new T.Euler(
    ((short?-.12:-.235)*carry+.067*(1-aim)-.53*swing*(1-aim)+.21*change),((short?.67:1.12)*carry+.061*(1-aim)+.93*change+.84*swing),-.065*carry-.77*change-.65*swing+(pose.tilt||0),'YXZ'));
  if(gesto)turn.premultiply(gesto.giro);
  if(saca)turn.premultiply(new T.Quaternion().slerp(saca.giro,.85));
  if(tiro)turn.premultiply(new T.Quaternion().slerpQuaternions(new T.Quaternion(),tiro.giro,Math.min(1,(pose.coice||1)*(1-.5*aim))));
  held.quaternion.copy(turn).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI));
  if(cls==='melee'&&item.typeId!=='pan')held.rotateY(item.typeId==='karambit'?-1.17:-.78);
  if(sight&&aim>0&&!gesto&&!saca){
   const point=anchor(sight);
   const weight=aim*aim*(3-2*aim);
   pivot.x-=point.x*weight;
   pivot.y-=point.y*weight;
  }
  held.scale.setScalar(scale);held.position.copy(anchor(V()));
  const unidade=.0165*.62/scale;
  const mag=track?anchor(gesto?track.gesto(gesto,unidade):track.move(0)):null;
  if(track&&!gesto)track.node.quaternion.identity();
  const ferrolho=held.getObjectByName('FZ_ferrolho');
  if(ferrolho)ferrolho.position.z=-ferrolho.userData.curso*Math.max(pose.ferrolho||0,o.secou&&gesto?gesto.ferrolho:0);
  // The hand and the housing turn about the same point. Camera-space X is right.
  const offset=(x,y,z)=>V(x,y,z).applyQuaternion(turn);
  const grasp=(sign,r,at,curl)=>{
   const facing=offset(-sign*.03,.32,-1),normal=offset(-sign,.04,.03);
   const wrist=at.clone().add(offset(sign*(r+.013),-.043,.078));
   return socket(wrist,facing,normal,curl,V(-sign*.35,.64,-.73));
  };
  const R=grasp(1,gripRadius,pivot,weapon?[.74,.56,.81,.85,.87]:[.62,.46,.54,.57,.61]);
  if(grenade){
   R.wrist.copy(pivot).add(V(.085,-.034,.043));
   R.facing.set(-.93,.4,.15).normalize();
   R.normal.set(-.29,-.12,-1).projectOnPlane(R.facing).normalize();
   R.axis.set(-.52,.69,-.5).normalize();
   const L=free('L',-1,o,0);L.wrist.y-=.042;
   return {R,L};
  }
  if(cls==='melee')return {R,L:free('L',-1,o,0)};
  if(!weapon)return {R,L:grasp(-1,Math.min(.085,size.x*scale*.5),pivot,[.49,.38,.43,.49,.51])};
  const front=T.MathUtils.clamp(size.z*scale*.23,.083,.129);
  const mount=held.getObjectByName('FZ_support');
  const support=short?pivot.clone().add(offset(-.014,-.02,.024)):mount?anchor(mount.position):pivot.clone().add(offset(0,.037,-front));
  const wrist=support.clone().add(offset(short?-.048:-.030,short?-.036:-.066,short?.046:.024));
  const facing=short?offset(.34,.26,-1):offset(.40,.42,-.81);
  const normal=short?offset(1,.25,.16):offset(.60,.73,.30);
  const curl=short?[.66,.59,.64,.68,.7]:[.49,.72,.79,.83,.85];
  if(mag){
   // Reach, wrap, extract, seat, release and return. The measured socket
   // remains rigid relative to the fingers even at an irregular frame rate.
   const pickup=mag.clone().add(V(-.048,-.047,.072));
   wrist.lerp(pickup,contact);
   // A mao nao vai em linha reta do guarda-mao ao pente: desce e volta.
   if(gesto)wrist.add(offset(-gesto.desvio.x,gesto.desvio.y,-gesto.desvio.z).multiplyScalar(.0165*.62));
   facing.lerp(V(.20,.49,-.88),contact);
   normal.lerp(V(.97,.24,.18),contact);
   const close=smooth(contact,.75,1);
   for(let i=0;i<5;i++)curl[i]=mix(curl[i],mix(.16,[.76,.69,.71,.75,.8][i],close),contact);
  }
  if(!mag&&change>0){
   // Sem pente para trocar, a munição entra uma a uma pela janela.
   const vezes=3,ida=.5-.5*Math.cos(p*vezes*2*Math.PI),porta=V(-.035,-.055,.085);
   wrist.lerp(anchor(porta).add(offset(-.045,-.055,.05)).add(offset(-.03,-.115,.045).multiplyScalar(1-ida)),change*.94);
   facing.lerp(V(.24,.76,-.69),change);
   for(let i=0;i<5;i++)curl[i]=mix(curl[i],mix(.55,.8,ida),change);
  }
  // Ferrolho manual: a mao direita sai do punho, puxa e devolve.
  if(ferrolho&&cls==='sniper'&&pose.puxa>0){
   const alvo=anchor(V(.045,.01,-.02-ferrolho.userData.curso*(pose.ferrolho||0)+(ferrolho.userData.z||0))).add(offset(.045,-.03,.075));
   R.wrist.lerp(alvo,pose.puxa);
  }
  return {R,L:socket(wrist,facing,normal,curl,V(.53,.61,-.67))};
 }
 h.animate=(o={})=>{
  const dt=T.MathUtils.clamp(o.dt??0,0,.1);time+=dt;
  if(o.kiq){
   const sprint=o.running&&o.moving&&!o.air&&!o.crouch&&!o.prone&&!o.swimming&&!o.ledge&&!o.aim&&!(performance.now()<(o.atirouAte||0));
   o.pace=h.pace=mix(h.pace||0,+!!sprint,1-Math.exp(-(sprint?9:16)*dt));
   o.gait=h.gait=mix(h.gait||0,+!!o.moving,1-Math.exp(-15*dt));
  }
  h.step=o.stridePhase??(h.step||0)+dt*(o.prone?5:o.crouch?7:o.running?14:9);o.step=h.step;
  const sprintCarry=weapon&&o.moving&&o.running&&!o.aim&&!o.reload&&!o.crouch&&!o.prone&&!o.air&&!o.swimming&&!o.ledge&&!o.pickup;
  h.carry=mix(h.carry||0,+!!sprintCarry,1-Math.exp(-(o.aim?32:15)*dt));
  h.stroke=(h.stroke||0)+dt*(o.moving?o.running?5.95:4.42:2.05);o.stroke=h.stroke;
  guard=mix(guard,Number(!item&&(!!o.guard||(!!o.kiq&&!!o.punch))),dt?1-Math.exp(-27*dt):1);
  const sockets=item?equip(o,o.pose||{}):{R:free('R',1,o,guard),L:free('L',-1,o,guard)};
  if(o.kiq&&o.pickup&&!o.cast&&!o.reload)sockets.L.wrist.lerp(V(-.074,-.244,-.59),o.pickup);
  if(o.cast&&item?.kind==='heal'){
   const t=T.MathUtils.clamp(1-o.cast.left/(o.cast.total||item.castTime),0,1),act=Math.sin(t*Math.PI),a=4*Math.PI*t;
   const wrap=item.id==='bandagem',drink=item.stat==='shield';
   const point=V(.16-.19*act,-.17+(drink?.21*act:wrap?.096*Math.cos(a):.08*act),-.385+(drink?.16*act:wrap?.086*Math.sin(a):0));
   held.position.copy(point);held.rotation.set(drink?1.12*act:0,0,wrap?1.57:.27);

   sockets.R.wrist.copy(point).add(V(.068,-.029,.045));sockets.L.wrist.set(-.013,-.185,-.463);
   if(wrap){
    const L=sockets.L,R=sockets.R,len=actor.rig.L.hand.position.length();
    L.axis.set(1,.16,-.29).normalize();L.facing.copy(L.axis);L.normal.set(0,-1,0);
    L.wrist.set(.055,-.133,-.475);
    const radial=V(0,1,0).projectOnPlane(L.axis).normalize().applyAxisAngle(L.axis,a);
    const center=L.wrist.clone().addScaledVector(L.axis,(-.545+.37*t)*len);
    held.scale.set(.85-t*.37,.85,.85-t*.37);
    held.quaternion.setFromUnitVectors(V(0,1,0),L.axis);
    held.position.copy(center).addScaledVector(radial,.221*len+.042*held.scale.x);
    R.wrist.copy(center).addScaledVector(radial,.124).addScaledVector(L.axis,.095);
    R.facing.copy(L.axis).negate();R.normal.copy(radial).negate();
    R.axis.set(-.65,.11,-.8).normalize();
   }
  }
  h.contacts=sockets;
  actor.viewPose(sockets,dt,o.cast);
 };
 h.animate({dt:0});h.traverse(o=>{if(o.isMesh)o.renderOrder=1000;});
 return h;
}
return {gear,viewHands,sightCenter,roundedBox,magazineTrack,kitPronto};
})();
