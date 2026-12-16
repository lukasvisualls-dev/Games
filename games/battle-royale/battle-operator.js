// Original FORTZONE Operator. Meshes and anatomical rig generated locally.
function buildBattleOperator(id='operator'){
 const group=new THREE.Group(),root=new THREE.Bone(),bones=[],rest=new Map(),mats=[],parts={};root.name='root';group.add(root);bones.push(root);
 const bone=(name,parent,x,y,z=0)=>{const b=new THREE.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);bones.push(b);return b;};
 const pelvis=bone('pelvis',root,0,.94),abdomen=bone('abdomen',pelvis,0,.15),spine=bone('spine',abdomen,0,.16),chest=bone('chest',spine,0,.18),neck=bone('neck',chest,0,.22),head=bone('head',neck,0,.15);
 const sides={};
 for(const [side,s]of [['L',-1],['R',1]]){
  const clav=bone(side+'_clavicle',chest,s*.15,.10),upper=bone(side+'_upper_arm',clav,s*.17,0),fore=bone(side+'_forearm',upper,s*.035,-.29),hand=bone(side+'_hand',fore,0,-.27),thigh=bone(side+'_thigh',pelvis,s*.145,-.04),calf=bone(side+'_calf',thigh,0,-.44),foot=bone(side+'_foot',calf,0,-.39),toe=bone(side+'_toe',foot,0,-.025,.14),fingers=[];
  for(let j=0;j<5;j++){const thumb=j===0;let parent=hand;const chain=[];for(let k=0;k<3;k++){parent=bone(side+'_'+['thumb','index','middle','ring','little'][j]+'_'+(k+1),parent,k===0?(j-2)*.028:0,k===0?-.075:-(thumb?.033:.043),k===0?(thumb?.035:0):0);chain.push(parent);}fingers.push(chain);}
  sides[side]={clav,upper,fore,hand,thigh,calf,foot,toe,fingers};
 }
 group.updateMatrixWorld(true);
 const skeleton=new THREE.Skeleton(bones);skeleton.calculateInverses();
 const at=b=>b.getWorldPosition(new THREE.Vector3()),point=(b,x,y,z)=>at(b).add(new THREE.Vector3(x,y,z));
 const palette=id==='operator-night'?[0x26313f,0x1c2531,0x486b7d]:id==='operator-sand'?[0x99866a,0x655c4d,0x93836a]:[0x324b42,0x39413c,0x59735c];
 const materials={skin:0xc8926d,shirt:palette[0],pants:palette[1],trim:palette[2],boot:0x242a2e,hair:0x332923,eye:0xe7e9e3,pupil:0x232b30};
 const bins={};
 function append(geo,material,b,next=null,weight=null){
  if(geo.index){const old=geo;geo=geo.toNonIndexed();old.dispose();}
  const d=bins[material]??={p:[],n:[],i:[],w:[]},a=geo.attributes.position,n=geo.attributes.normal,idx=bones.indexOf(b),jdx=next?bones.indexOf(next):idx;
  for(let i=0;i<a.count;i++){const v=new THREE.Vector3().fromBufferAttribute(a,i),w=next&&weight?Math.max(0,Math.min(1,weight(v))):0;d.p.push(v.x,v.y,v.z);d.n.push(n.getX(i),n.getY(i),n.getZ(i));d.i.push(idx,jdx,0,0);d.w.push(1-w,w,0,0);}geo.dispose();
 }
 function ell(b,offset,scale,mat,next=null,weight=null){const g=new THREE.SphereGeometry(1,16,12),p=point(b,...offset);g.scale(...scale);g.translate(p.x,p.y,p.z);append(g,mat,b,next,weight);}
 function limb(b,next,r1,r2,mat){const a=at(b),z=at(next),v=z.clone().sub(a),len=v.length(),mid=a.clone().addScaledVector(v,.5),axis=v.clone().normalize(),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis);const geo=new THREE.CylinderGeometry(r2,r1,len,12,5,false);geo.applyQuaternion(q);geo.translate(mid.x,mid.y,mid.z);append(geo,mat,b,next,p=>{const t=p.clone().sub(a).dot(axis)/len;return Math.max(0,(t-.65)/.35)*.5;});}
 // Separate garment meshes on one shared rig, without baked armour or backpack.
 ell(pelvis,[0,.02,0],[.255,.19,.155],'pants',abdomen,v=>Math.max(0,(v.y-.94)/.25)*.4);
 ell(abdomen,[0,.04,0],[.225,.19,.145],'shirt',spine,v=>Math.max(0,(v.y-1.13)/.2)*.5);
 ell(chest,[0,-.06,0],[.295,.225,.17],'shirt',spine,v=>Math.max(0,(1.39-v.y)/.25)*.5);
 ell(pelvis,[0,.10,0],[.26,.045,.16],'trim');
 if(id==='operator-night'){ell(chest,[0,-.045,.115],[.25,.19,.075],'trim',spine,v=>Math.max(0,(1.39-v.y)/.25)*.5);for(const s of [-1,1])ell(chest,[s*.13,.09,.12],[.048,.11,.05],'boot');}
 if(id==='operator-sand'){for(const s of [-1,1]){ell(pelvis,[s*.19,-.035,.08],[.073,.12,.063],'trim');ell(chest,[s*.13,-.10,.14],[.075,.085,.05],'trim');}}
 limb(neck,head,.072,.079,'skin');
 ell(head,[0,.055,0],[.139,.177,.13],'skin');
 ell(head,[0,.165,-.024],[.141,.075,.124],'hair');
 ell(head,[0,-.005,.123],[.026,.039,.034],'skin');
 for(const s of [-1,1]){ell(head,[s*.131,.04,0],[.025,.048,.025],'skin');ell(head,[s*.053,.075,.116],[.033,.017,.014],'eye');ell(head,[s*.053,.075,.129],[.012,.012,.006],'pupil');}
 ell(head,[0,-.04,.115],[.047,.009,.012],'hair');
 for(const side of ['L','R']){const r=sides[side];ell(r.upper,[0,-.018,0],[.109,.126,.105],'shirt');limb(r.upper,r.fore,.095,.078,'shirt');ell(r.fore,[0,0,0],[.08,.085,.08],'shirt');limb(r.fore,r.hand,.077,.051,'skin');ell(r.hand,[0,-.037,0],[.067,.087,.035],'skin');for(const chain of r.fingers){for(let j=0;j<3;j++){const b=chain[j];if(j<2)limb(b,chain[j+1],.015-j*.002,.013-j*.002,'skin');else ell(b,[0,-.015,0],[.011,.023,.013],'skin');}}ell(r.thigh,[0,-.03,0],[.137,.13,.132],'pants');limb(r.thigh,r.calf,.132,.095,'pants');ell(r.calf,[0,0,0],[.098,.105,.097],'pants');limb(r.calf,r.foot,.095,.063,'pants');ell(r.foot,[0,-.018,.068],[.09,.078,.168],'boot');ell(r.toe,[0,-.04,.01],[.085,.05,.083],'boot');ell(r.calf,[0,.005,.078],[.075,.10,.027],'trim');}
 for(const [name,d]of Object.entries(bins)){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(d.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(d.n,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(d.i,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(d.w,4));g.computeBoundingSphere();const mat=new THREE.MeshLambertMaterial({color:materials[name]});mats.push(mat);const mesh=new THREE.SkinnedMesh(g,mat);mesh.name='operator_'+name;mesh.frustumCulled=false;group.add(mesh);mesh.bind(skeleton,new THREE.Matrix4());parts[name]=mesh;}
 for(const b of bones)rest.set(b,b.quaternion.clone());
 const socket=(name)=>{const g=new THREE.Group();g.name=name;group.add(g);return g;};
 const gunMount=socket('hand_R_weapon'),helmetMount=socket('head_helmet'),vestMount=socket('chest_vest'),packMount=socket('spine_backpack');
 const motion={},q=new THREE.Quaternion(),worldQ=new THREE.Quaternion();
 function follow(socket,b,offset,rotate=true){const pos=b.localToWorld(new THREE.Vector3(...offset));socket.position.copy(group.worldToLocal(pos));if(rotate){b.getWorldQuaternion(q);group.getWorldQuaternion(worldQ);socket.quaternion.copy(worldQ.invert().multiply(q));}}
 function syncSockets(){group.updateMatrixWorld(true);follow(gunMount,sides.R.hand,[0,-.045,.025]);follow(helmetMount,head,[0,.075,0]);follow(vestMount,chest,[0,-.06,.14]);follow(packMount,spine,[0,.12,-.20]);}
 const result={group,bones,skeleton,mats,parts,gunMount,helmetMount,vestMount,packMount,characterId:id,rig:{head,neck,abdomen,spine,chest,pelvis,L:sides.L,R:sides.R},legL:sides.L.thigh,legR:sides.R.thigh,armL:sides.L.upper,armR:sides.R.upper,syncSockets,animate(opt={}){
 const dt=opt.dt??.016,p=BattleMotion.pose(motion,{...opt,dt}),dance=opt.emote==='dance',beat=Math.sin((motion.t||0)*1.1),sway=Math.cos((motion.t||0)*1.1);const alpha=1-Math.exp(-Math.max(.016,Math.min(.1,dt))*18);const rot=(b,x=0,y=0,z=0)=>{const target=rest.get(b).clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z)));b.quaternion.slerp(target,alpha);};
 root.position.y=-p.drop+p.bob;rot(abdomen,p.spine*.30,0,dance?beat*.09:0);rot(spine,p.spine*.35,dance?sway*.16:0);rot(chest,p.spine*.35,0,dance?beat*.13:0);rot(neck,p.head*.55,dance?sway*.18:0);rot(head,p.head*.45,dance?beat*.16:0);rot(pelvis,0,dance?sway*.13:0);
 for(const [side,s]of [['L',-1],['R',1]]){const r=sides[side],v=p[side],armed=opt.weapon||opt.phase==='glider',wave=opt.emote==='wave'&&side==='R',raise=opt.emote==='hands'||opt.phase==='glider';rot(r.thigh,opt.seated?-1.35:dance?s*beat*.35:v.hip);rot(r.calf,opt.seated?1.55:dance?.25+Math.max(0,s*beat)*.55:v.knee);rot(r.foot,v.foot);rot(r.toe,-v.foot*.2);rot(r.clav,0,0,s*(raise?.12:.025));rot(r.upper,dance?-1.05+s*beat*.65:wave?-2.25:raise?-2.3:opt.seated?-1.15:armed?-1.05-p.pitch*.5:(side==='R'?-1.1-p.strike:s*p.stride*.7),0,s*(dance?.75+sway*.35:wave?.45:raise?.23:armed?-.12:.04));rot(r.fore,dance?-.65+s*beat*.35:wave?-.65:raise?-.15:armed?-.75:opt.seated?-.55:-.15,0,wave?Math.sin((motion.t||0)*2)*.2:0);rot(r.hand,armed?.12:dance?s*beat*.25:0,0,dance?s*sway*.30:0);for(const [i,chain]of r.fingers.entries())for(const [j,b]of chain.entries())rot(b,armed||opt.seated?-(i===0?.3:.52+j*.08):-.10,0);}
 syncSockets();gunMount.rotation.set(-p.pitch-p.strike,0,0);result.animationState=opt.emote||p.state;
 },resetSeatPose(){this.animate({dt:.1});},seatPose(steer=0){this.animate({seated:true,steer,dt:.1});}};
 result.animate({dt:.1});return result;
}
