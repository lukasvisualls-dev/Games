// FORTZONE: convert joint directions, not source bone lengths or root travel.
const PilotMotion=(()=>{
 const titles={
 Idle_crouching:'Agachar',Walk_crouched_forwards:'Andar agachada',Reference_crouch_back:'Recuar agachada',
 prone:'Deitar',crawl:'Rastejar',rise:'Levantar do chão',Action_pick_up_from_a_table:'Pegar equipamento',reload:'Recarregar',
 Move_climb_up_1_m:'Escalar muro',vault:'Transpor janela',Reference_swat_walk:'Caminhada tática',Reference_walk_back:'Andar para trás',Reference_turn_forward:'Virar',
 fists:'Socos alternados',Punch_cross_right_2:'Direto',Punch_jab_left_2:'Jab',Punch_hook_right_2:'Gancho',
 Hit_to_the_chest:'Impacto no peito',Hit_to_the_head:'Impacto na cabeça',Hit_knockback:'Recuar com impacto',Death_fall_backwards:'Queda ao morrer',
 Action_dance:'Dançar',Action_interact:'Interagir',Action_sit_down:'Sentar',Action_stand_up_from_sitting:'Levantar da cadeira',
 Idle_sitting:'Sentada',Idle_arms_folded_waiting:'Braços cruzados',Idle_relaxed:'Relaxar',Idle_talking:'Conversar',Walk_carrying:'Caminhar com carga',
 Walk_formal:'Passo formal',Dodge_roll:'Rolamento',Move_get_up_from_the_ground:'Levantar de costas',
 Block_with_the_sword:'Bloqueio',Idle_with_a_sword:'Postura de espada',Sword_slash:'Golpe de espada',
 Idle_zombie:'Infectado parado',Walk_zombie_forwards:'Andar de infectado',Strike_zombie_scratch:'Ataque de infectado',
 Walk_forwards:'Passo KinemIQ',Run_jog_forwards:'Trote KinemIQ',Run_sprint:'Sprint KinemIQ',Jump_take_off:'Impulso KinemIQ',Jump_in_the_air:'No ar KinemIQ',Jump_landing:'Pouso KinemIQ'};
 const T=THREE,V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),{clamp,smoothstep:ss}=T.MathUtils;
 // Shared vertex indices: retain extreme vertices for each skinning region.
 // Sampling the deformed geometry (not the ankle bone) accounts for the
 // actual heel, toe, boots, bent knees and differently rotated limbs.
 const surfaceCache=new WeakMap();
 function surfaceIndices(mesh,kind){
  const g=mesh.geometry;if(surfaceCache.has(g))return surfaceCache.get(g);
  const p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
  const groups=new Map(),dirs=[];
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)if(x||y||z)dirs.push([x,y,z]);
  const access=['getX','getY','getZ','getW'];
  for(let j=0;j<p.count;j++){
   let weight=0,name='';
   for(const a of access){const w=sw[a](j);if(w>weight){weight=w;name=mesh.skeleton.bones[si[a](j)]?.name||'';}}
   const match=/^(foot|ball|calf|thigh|knee)_([lr])/.exec(name);
   const key=kind==='legs'?(match?match[1]+'_'+match[2]:name==='pelvis'?'body':null):/^(pelvis|spine_0[123])$/.test(name)?'body':null;
   if(!key)continue;
   let bins=groups.get(key);if(!bins){bins=dirs.map(()=>[-Infinity,-1]);groups.set(key,bins);}
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
   for(let k=0;k<dirs.length;k++){const d=dirs[k],v=x*d[0]+y*d[1]+z*d[2];if(v>bins[k][0])bins[k]=[v,j];}
  }
  const out=new Map([...groups].map(([k,b])=>[k,[...new Set(b.map(a=>a[1]).filter(i=>i>=0))]]));
  surfaceCache.set(g,out);return out;
 }
 function bind(model,group,bone){
  const names=['pelvis','spine_01','spine_02','spine_03','neck_01','Head',''];
  for(const side of ['l','r'])for(const part of ['thigh','calf','foot','ball','upperarm','lowerarm','hand','middle_01','index_01','pinky_01'])names.push(part+'_'+side);
  const bones=names.map(n=>n?bone(n):null),links=[0,1,2,3,4,7,8,9,17,18,19,11,12,13,21,22,23];
  const base=links.map(i=>bones[i].quaternion.clone()),previous=base.map(q=>q.clone());
  const pose=names.map(V),turn=Q(),inv=Q(),axis=V(),dst=V(),local=V(),last=V(),orig=model.position.clone();
  const left=Q(),right=Q();
  let active=false,prior='',elapsed=0,locomotionPhase=0,weight=0,down=0,hit=0,hitName='',load=0,back=false,preview='',timer=0;
  const beforeLean=Q(),rollAxis=V();let swimWeight=0,swimTime=0,swimPace=0,swimLift=0;const swimDirs=links.map(V);
  let tilted=false,stanceName='',stanceElapsed=0,stanceDuration=0,stanceFrom=null,lastPose=null;
  const capture={y:0,q:links.map(()=>Q())},transition={y:0,q:links.map(()=>Q())};
  const copyPose=(to,from)=>{to.y=from.y;to.q.forEach((q,i)=>q.copy(from.q[i]));return to;};
  // Contact anchors are in world coordinates, not in the moving model.
  const contacts=[{plant:false,anchor:V(),prev:V(),valid:false},{plant:false,anchor:V(),prev:V(),valid:false}];
  const legRest=[7,17].map(i=>{
   const foot=bones[i+2],ball=bones[i+3];
   foot.updateWorldMatrix(true,true);
   const direction=ball.getWorldPosition(V()).sub(foot.getWorldPosition(V())).normalize();
   const up=V().set(0,1,0),q=foot.getWorldQuaternion(Q()),right=V().crossVectors(up,direction).normalize();
   const flat=V().crossVectors(right,up).normalize();
   const frame=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,flat));
   return frame.invert().multiply(q);
  });
  const clearContacts=()=>{flowing=false;transfer=lead=lift=0;contacts.forEach(c=>{c.plant=c.valid=false});};
  const isGround=o=>o.phase==='playing'&&o.grounded!==false&&!o.swimming&&!o.ledge&&!o.rollT&&o.death==null&&!o.preview;
  function stance(o,dt,seated){
   if(seated||!isGround(o)){stanceName='';stanceFrom=lastPose=null;clearContacts();return;}
   const name=o.prone?'prone':o.crouch?'crouch':'stand';
   if(name!==stanceName){clearContacts();stanceDuration=name==='prone'||stanceName==='prone'?.78:.34;stanceElapsed=0;stanceFrom=lastPose?copyPose(transition,lastPose):null;stanceName=name;}
   if(!stanceFrom)return;
   stanceElapsed+=dt;const t=ss(stanceElapsed,0,stanceDuration);
   if(t>=1){stanceFrom=null;return;}
   if(!active){links.forEach((i,j)=>base[j].copy(bones[i].quaternion));active=true;}
   for(const [j,i] of links.entries())bones[i].quaternion.slerp(stanceFrom.q[j],1-t);
   model.position.y=stanceFrom.y+(model.position.y-stanceFrom.y)*t;
  }
  // Resolve foot contact after the clip and lean, using the actual terrain
  // height under each foot. The torso is the support in a prone pose.
  const world=n=>n.getWorldPosition(V()),worldQ=n=>n.getWorldQuaternion(Q());
  function orient(n,q){n.quaternion.copy(worldQ(n.parent).invert().multiply(q));}
  function point(n,next,target){const p=world(n),from=world(next).sub(p),to=target.clone().sub(p);if(from.lengthSq()>1e-9&&to.lengthSq()>1e-9)orient(n,Q().setFromUnitVectors(from.normalize(),to.normalize()).multiply(worldQ(n)));}
  const floorRoot=V(),floorLocal=V(),floorInverse=new T.Matrix4(),floorMemo=new Map();
  function floorAt(o,p){
   const root=floorRoot;
   const key=Math.round((p.x-root.x)*20)+','+Math.round((p.z-root.z)*20);
   if(floorMemo.has(key))return floorMemo.get(key);
   if(o.floor){const q=floorLocal.copy(p).applyMatrix4(floorInverse),h=o.floor(q.x,q.z),y=root.y+(Number.isFinite(h)?h:0);floorMemo.set(key,y);return y;}
   if(typeof game!=='undefined'&&game?.world&&typeof groundAt==='function'){
    const h=groundAt(p.x,p.z,root.y+.18);
    if(Number.isFinite(h)&&Math.abs(h-root.y)<.65){floorMemo.set(key,h);return h;}
   }
   return root.y;
  }
  function saveGroundPose(){
   if(!active){links.forEach((i,j)=>base[j].copy(bones[i].quaternion));active=true;}
  }
  function footPose(i,target,flat,blend,prone){
   const hip=bones[i],knee=bones[i+1],foot=bones[i+2],ball=bones[i+3];
   const a=world(hip),k=world(knee),f=world(foot),l1=a.distanceTo(k),l2=k.distanceTo(f);
   const diff=target.clone().sub(a),len=diff.length();if(len<.001||l1<.001||l2<.001)return;
   const dir=diff.divideScalar(len),d=clamp(len,Math.abs(l1-l2)+.006,l1+l2-.006);
   const x=(l1*l1-l2*l2+d*d)/(2*d),middle=a.clone().addScaledVector(dir,x);
   const forward=V().set(0,0,1).applyQuaternion(worldQ(group));
   // Prevent sideways/reversed knees while respecting the original bend.
   const pole=k.clone().sub(a).addScaledVector(dir,-k.clone().sub(a).dot(dir));
   const guide=forward.clone().addScaledVector(dir,-forward.dot(dir));
   if(!prone&&guide.lengthSq()>.00001){guide.normalize();if(pole.lengthSq()<.00001||pole.normalize().dot(guide)<.12)pole.copy(guide);else pole.lerp(guide,.24);}
   if(pole.lengthSq()<.00001)pole.set(i===7?1:-1,0,0).addScaledVector(dir,-(i===7?1:-1)*dir.x);
   pole.normalize();
   const e=middle.addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-x*x)));
   const h0=hip.quaternion.clone(),k0=knee.quaternion.clone(),fq=worldQ(foot);
   point(hip,knee,e);point(knee,foot,a.clone().addScaledVector(dir,d));
   hip.quaternion.slerp(h0,1-blend);knee.quaternion.slerp(k0,1-blend);
   // Keep the animated foot world rotation when not planted; flatten only
   // the actual support boot and retain the natural toe-off in the swing.
   if(flat&&!prone){
    const n=V().set(0,1,0),toe=world(ball).sub(world(foot));toe.y=0;
    if(toe.lengthSq()<.001||toe.normalize().dot(forward)<.55)toe.copy(forward);
    const side=V().crossVectors(n,toe).normalize(),front=V().crossVectors(side,n).normalize();
    const q=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(side,n,front)).multiply(legRest[i===7?0:1]);
    fq.slerp(q,blend);
   }
   orient(foot,fq);
  }
  const skinLegs=model.getObjectByName('Legs'),skinTorso=model.getObjectByName('Torso');
  const shape=(mesh,kind)=>mesh?.isSkinnedMesh?surfaceIndices(mesh,kind):new Map();
  const legShape=shape(skinLegs,'legs'),torsoShape=shape(skinTorso,'torso'),skinPoint=V();
  const footSamples=['l','r'].map(side=>['foot','ball'].flatMap(n=>legShape.get(n+'_'+side)||[]));
  const legSamples=['l','r'].map(side=>['foot','ball','calf','thigh','knee'].flatMap(n=>legShape.get(n+'_'+side)||[]));
  const bodySamples=torsoShape.get('body')||[];
  function meshGap(mesh,indices,o){
   let low=Infinity;
   for(const i of indices){
    skinPoint.fromBufferAttribute(mesh.geometry.attributes.position,i);
    if(mesh.applyBoneTransform)mesh.applyBoneTransform(i,skinPoint);
    else if(mesh.boneTransform)mesh.boneTransform(i,skinPoint);
    else continue;
    skinPoint.applyMatrix4(mesh.matrixWorld);
    low=Math.min(low,skinPoint.y-floorAt(o,skinPoint));
   }
   return low;
  }
  // Follow the mixed clip, including reversals and fades. Never start a second
  // oscillator for the pelvis: the passing foot and knee define its phase.
  const gaitJoints=[7,8,9,17,18,19],filtered=gaitJoints.map(()=>Q());
  let flowing=false,transfer=0,lead=0,lift=0;
  function stride(o,dt,pad,footGap,shift){
   saveGroundPose();
   const speed=o.locomotionSpeed||0,run=ss(speed,2,6.8),amount=ss(speed,.25,1.45);
   const smoothing=1-Math.exp(-(32+run*14)*dt);
   for(let j=0;j<gaitJoints.length;j++){
    const q=bones[gaitJoints[j]].quaternion;
    if(!flowing)filtered[j].copy(q);
    else q.copy(filtered[j].slerp(q,smoothing));
   }
   group.updateMatrixWorld(true);
   const feet=[world(bones[9]),world(bones[19])],rot=[worldQ(bones[9]),worldQ(bones[19])];
   const gaps=[footGap(0),footGap(1)],low=Math.min(...gaps);
   const frame=worldQ(group),forward=V().set(0,0,1).applyQuaternion(frame);
   const across=V().set(1,0,0).applyQuaternion(frame);
   const side=Math.sign(world(bones[7]).sub(world(bones[17])).dot(across))||1;
   const load=side*Math.tanh((gaps[1]-gaps[0])/(.07+.10*run));
   const split=world(bones[8]).sub(world(bones[18])).dot(forward);
   const response=1-Math.exp(-dt*(18+run*9));
   transfer+=(load*amount-transfer)*response;
   lead+=(side*Math.tanh(split/.32)*amount-lead)*response;
   // Let the stance hip take weight, leave room for knee flexion, and
   // preserve a brief flight interval in faster clips.
   const flight=run*clamp(low-pad,0,.055);
   const offset=clamp(pad+flight-low,-.38,.38);
   lift=flowing?lift+(offset-lift)*response:offset;
   const spine=worldQ(bones[1]),hip=worldQ(bones[0]);
   const twist=Q().setFromAxisAngle(V().set(0,1,0),-lead*(.044+.018*run));
   const roll=Q().setFromAxisAngle(forward,transfer*(.035-.011*run));
   orient(bones[0],twist.multiply(roll).multiply(hip));
   orient(bones[1],worldQ(bones[1]).slerp(spine,.88));
   model.position.x+=transfer*(.014-.006*run);
   // Absorb impact most at mid-stance and extend as the feet separate.
   const compression=amount*(.006+.009*transfer*transfer+.004*run)*(1-.55*Math.abs(lead));
   shift(lift+(offset-lift)*.62-compression);
   for(const [j,i] of [7,17].entries()){
    const foot=feet[j],c=contacts[j],h=gaps[j]-low;
    const support=(1-ss(h,.006,.105))*(1-ss(flight,0,.045));
    // A yielding anchor releases progressively on toe-off. Bounding the
    // correction smoothly avoids a position reset at a fixed travel distance.
    if(!flowing||!c.valid||c.prev.distanceToSquared(foot)>.64)c.anchor.copy(foot);
    c.prev.copy(foot);c.valid=true;c.plant=false;
    const delta=c.anchor.sub(foot);delta.y=0;
    const radius=.055+run*.027;
    delta.multiplyScalar(support*Math.exp(-dt*3)/Math.sqrt(1+delta.lengthSq()/(radius*radius)));
    c.anchor.add(foot);
    const target=c.anchor.clone();
    target.y+=offset+floorAt(o,target)-floorAt(o,foot);
    // Lower the trailing heel slightly at speed without dragging the toe.
    const rear=-foot.clone().sub(floorRoot).dot(forward);
    target.y-=run*.062*ss(h,.15,.46)*ss(rear,.08,.42);
    footPose(i,target,false,1,false);
    orient(bones[i+2],rot[j]);
   }
   group.updateMatrixWorld(true);
   const final=Math.min(footGap(0),footGap(1));
   shift(clamp(pad+flight-final,-.22,.35));
   flowing=true;
  }
  function ground(o,seated,dt=.016){
   if(seated||!isGround(o)||o.emote||o.pickup>.1){clearContacts();return;}
   group.updateMatrixWorld(true);
   floorRoot.setFromMatrixPosition(group.matrixWorld);floorInverse.copy(group.matrixWorld).invert();floorMemo.clear();
   const pad=.027; // pavement is rendered 2.5 cm above the collision surface
   const gap=(i,r)=>{const p=world(bones[i]);return p.y-r-floorAt(o,p);};
   const footGap=j=>{const g=meshGap(skinLegs,footSamples[j],o);return Number.isFinite(g)?g:Math.min(gap(j?19:9,.075),gap(j?20:10,.025));};
   const bodyGap=()=>{const g=meshGap(skinTorso,bodySamples,o);return Number.isFinite(g)?g:Math.min(gap(0,.11),gap(1,.115),gap(2,.12),gap(3,.12));};
   const lowLegs=()=>Math.min(...legSamples.map(ids=>meshGap(skinLegs,ids,o)),...footSamples.map((_,j)=>footGap(j)));
   const shift=dy=>{if(Math.abs(dy)>.0001){model.position.y+=dy;group.updateMatrixWorld(true);}};
   const changing=!!stanceFrom;
   if(o.prone&&!changing){
    const body=bodyGap();
    if(Number.isFinite(body))shift(clamp(pad-body,-.75,.75));
    saveGroundPose();
    for(const [j,i] of [7,17].entries()){
     const target=world(bones[i+2]),g=footGap(j);
     target.y+=clamp(pad-g,-.28,.24);
     footPose(i,target,false,1,true);
    }
    group.updateMatrixWorld(true);
    // Correct a low boot on its own before raising the entire torso.
    for(const [j,i] of [7,17].entries()){
     const gap=footGap(j);
     if(gap<pad-.003){
      const ankle=world(bones[i+2]);ankle.y+=Math.min(.12,pad-gap);
      footPose(i,ankle,false,1,true);group.updateMatrixWorld(true);
     }
    }
    const low=Math.min(bodyGap(),lowLegs());
    if(low<pad)shift(Math.min(.30,pad-low));
    clearContacts();return;
   }
   if(changing&&(o.prone||stanceDuration>.5)){
    const low=Math.min(bodyGap(),lowLegs());
    if(Number.isFinite(low))shift(clamp(pad-low,-.75,.75));clearContacts();return;
   }
   if(!changing&&!o.crouch&&!o.prone&&o.moving&&!back&&swimWeight<.02){
    stride(o,dt,pad,footGap,shift);return;
   }
   if(flowing)clearContacts();
   const lowest=Math.min(footGap(0),footGap(1));
   if(Number.isFinite(lowest))shift(clamp(pad-lowest,-.65,.65));
   saveGroundPose();
   const feet=[world(bones[9]),world(bones[19])];
   const heights=feet.map((_,j)=>footGap(j)),min=Math.min(...heights);
   for(const [j,i] of [7,17].entries()){
    const p=feet[j],c=contacts[j],h=heights[j];
    const planted=!o.moving||h<Math.max(.045,min+.03);
    const span=o.crouch?.13:o.running?.24:.18;
    if(!planted||p.distanceTo(c.anchor)>span||changing)c.plant=false;
    if(planted&&!c.plant){c.anchor.copy(p);c.plant=true;}
    const target=p.clone(),blend=o.moving?(o.crouch?.97:.91):1;
    if(c.plant){
     target.x=c.anchor.x;target.z=c.anchor.z;
     target.y+=pad-h+floorAt(o,target)-floorAt(o,p);
    }else if(h<pad)target.y+=pad-h;
    if(c.plant||h<pad)footPose(i,target,c.plant,blend,false);
    c.prev.copy(p);c.valid=true;
   }
   // Flattening/rotating the foot changes its lowest visible vertex.
   // Resolve the rendered mesh a second time, after the final knee/ankle IK.
   group.updateMatrixWorld(true);
   const final=Math.min(footGap(0),footGap(1),o.crouch?lowLegs():Infinity);
   if(Number.isFinite(final))shift(clamp(pad-final,-.20,.35));
  }
  function remember(o,seated){if(!seated&&isGround(o)){capture.y=model.position.y;capture.q.forEach((q,j)=>q.copy(bones[links[j]].quaternion));lastPose=capture;}}

  function lean(o){
   const amount=clamp(o.lean||0,-1,1);
   if(!amount||o.phase!=='playing'||o.swimming||o.ledge||o.rollT||o.death!=null)return;
   const root=bones[1];
   beforeLean.copy(root.quaternion);tilted=true;
   const pitch=clamp(o.pitch||0,-1.45,1.45);
   rollAxis.set(0,Math.sin(pitch),Math.cos(pitch))
     .applyQuaternion(group.getWorldQuaternion(turn))
     .applyQuaternion(root.parent.getWorldQuaternion(inv).invert());
   root.quaternion.premultiply(turn.setFromAxisAngle(rollAxis,-amount*(o.prone?.23:.39)));
  }
  function reset(){
   if(tilted){bones[1].quaternion.copy(beforeLean);tilted=false}
   if(active)links.forEach((i,j)=>bones[i].quaternion.copy(base[j]));
   model.position.copy(orig);active=false;
  }
  function impact(head,power){hit=.38;hitName=head?'Hit_to_the_head':power>=35?'Hit_knockback':'Hit_to_the_chest'}
  function swim(o,dt,seated){
   const wet=!!o.swimming&&!seated&&o.phase==='playing';swimWeight+=(Number(wet)-swimWeight)*(1-Math.exp(-dt*(wet?7:10)));
   if(swimWeight<.012&&!wet){swimWeight=swimLift=0;return false;}
   swimPace+=(Number(!!o.moving&&wet)-swimPace)*(1-Math.exp(-dt*4));
   swimTime+=dt*(2.1+swimPace*2.8+(o.running?.55:0));
   const w=swimWeight,pace=swimPace,t=swimTime,tilt=pace*1.18+.10+(o.swimPitch||0)*.45;
   for(const [j,i] of links.entries()){
    const s=i>=17?-1:1,q=t+s*Math.PI*.5,c=Math.cos(q),a=Math.sin(q),kick=Math.sin(t*2.1+s*Math.PI*.5);
    let d=swimDirs[j];
    if(i<4)d.set(0,Math.cos(tilt),Math.sin(tilt));
    else if(i===4)d.set(0,.91,.24);
    else if(i===7||i===17)d.set(s*.08,-(1-pace)*.70-.15-.21*kick*pace,-pace*.96);
    else if(i===8||i===18)d.set(s*.05,-(1-pace)*.85-.12-.34*Math.sin(t*2.1+s*Math.PI*.5-.55)*pace,-pace*.96);
    else if(i===9||i===19)d.set(s*.05,-.24-.11*c,-.94);
    else if(i===11||i===21)d.set(s*(.58*(1-pace)+pace*(.19+.24*Math.abs(a))),-.42*(1-pace)+pace*(.48*a-.18),.16*(1-pace)+pace*.92*c);
    else if(i===12||i===22)d.set(s*(.27*(1-pace)+pace*.15),-.50*(1-pace)+pace*(-.30+.30*Math.sin(q-.55)),.32*(1-pace)+pace*.86*Math.cos(q-.55));
    else d.set(s*.05,-.22+.18*a*pace,.45+.37*c*pace);
    if(i<4)d.x=.025*Math.sin(t*.5);
    d.normalize();
   }
   active=true;links.forEach((i,j)=>base[j].copy(bones[i].quaternion));group.updateWorldMatrix(true,true);
   for(const [j,i] of links.entries()){
    const node=bones[i];node.parent.getWorldQuaternion(inv).invert();
    dst.copy(swimDirs[j]).applyQuaternion(group.getWorldQuaternion(turn)).applyQuaternion(inv);
    axis.copy(bones[i+1].position).normalize().applyQuaternion(node.quaternion);
    turn.setFromUnitVectors(axis,dst).multiply(node.quaternion);
    node.quaternion.slerp(turn,w);
   }
   group.updateMatrixWorld(true);
   const headY=bones[5].getWorldPosition(dst).y,groupY=group.getWorldPosition(local).y;
   const targetY=groupY<-1.55?groupY+1.05:.16+.035*Math.sin(t*.65);
   swimLift+=(clamp(targetY-headY,-.75,1.55)*(wet?1:0)-swimLift)*(1-Math.exp(-dt*6));
   model.position.y+=swimLift*w;group.updateMatrixWorld(true);return true;
  }
  function update(o,dt,armed,seated){
   if(swim(o,dt,seated))return;
   const bank=KinemIQ.samples;if(!bank)return;
   local.copy(group.position).sub(last).applyQuaternion(inv.copy(group.quaternion).invert());last.copy(group.position);
   if(local.lengthSq()>.000001)back=local.z<-.33*local.length();
   const test=o.previewClip?.startsWith('extra:')?o.previewClip.slice(6):'';
   if(test!==preview){preview=test;timer=0;weight=0;prior='';hit=load=0}
   timer+=dt;hit=Math.max(0,hit-dt);
   if(!test&&!o.prone&&(prior==='prone'||prior==='crawl')){weight=0;prior='';}
   if(o.reload>0)load=Math.max(load,o.reload);else load=0;
   let key='',phase=-1,low=false,reach=0,mag=0,dead=false;
   if(test){
    key=test;
    if(key==='fists'){key=Math.floor(timer/.62)%2?'Punch_cross_right_2':'Punch_jab_left_2';phase=timer%.62/.62}
    if(key==='reload'){mag=Math.sin(Math.PI*(timer%1.65)/1.65);key='Reference_swat_walk';phase=.35}
    if(key==='rise'){low=true;reach=1-ss(timer%2, .48,1.45);key='prone'}
   }else if(o.death!=null){key='Death_fall_backwards';phase=Math.min(1,o.death*30/(bank[key].length-1));dead=true}
   else if(!seated&&!o.preview&&!o.swimming&&o.phase==='playing'){
    if(o.rollT>0){key="Dodge_roll";phase=1-o.rollT/.84}
    else if(o.ledge){key=o.ledge.kind==='vault'?'vault':'Move_climb_up_1_m';phase=clamp(o.ledge.t,0,1)}
    else if(o.prone){key=o.moving?'crawl':'prone';low=true;reach=1}
    else if(o.punch>0){key=o.punchSide===1?'Punch_cross_right_2':'Punch_jab_left_2';phase=1-o.punch/.32}
    else if(o.pickup>.01){key='Action_pick_up_from_a_table';phase=.54*o.pickup}
    else if(o.emote==='dance')key='Action_dance';
    else if(o.grounded!==false){
     if(o.crouch)key=o.moving?back?'Reference_crouch_back':'Walk_crouched_forwards':'Idle_crouching';
     else if(o.moving&&back)key='Reference_walk_back';
    }
   }
   if(!dead&&!seated&&!o.preview&&load)mag=Math.sin(Math.PI*clamp(o.reload/load,0,1));
   if(!key&&!mag&&!hit&&!weight)return;
   const chosen=key;
   if(key!==prior&&key){elapsed=0;prior=key}
   elapsed+=dt;
   weight=dead?1:clamp(weight+(key?1:-1)*dt*9,0,1);
   if(!key&&weight)key=prior;
   if(!key)key='Idle_relaxed';
   if(key==='crawl'||key==='prone'){low=true;if(test!=='rise')reach=1}
   const vault=key==='vault';
   const clip=bank[vault?'Jump_in_the_air':low?'Idle_crouching':key]||bank.Idle_relaxed;
   if(phase<0){
    const locomotion=['Reference_swat_walk','Reference_walk_back','Walk_crouched_forwards','Reference_crouch_back','crawl'].includes(key);
    const nominal=key.includes('crouch')?1.5:key==='crawl'?.8:2.25;
    if(locomotion){locomotionPhase=(locomotionPhase+dt*30*clamp((o.locomotionSpeed||nominal)/nominal,.55,1.65)/(clip.length-1))%1;phase=locomotionPhase;}
    else phase=(elapsed*30/(clip.length-1))%1;
   }
   const t=clamp(phase,0,1)*(clip.length-1),a=clip[Math.floor(t)],b=clip[Math.ceil(t)];
   for(let i=0;i<27;i++)pose[i].fromArray(a,i*3).lerp(dst.fromArray(b,i*3),t%1).multiplyScalar(.001);
   if(key==='Idle_crouching'&&!test){
    // A balanced low squat: both knees forward, both soles available for
    // support. The source idle clip is a one-knee kneel.
    for(const i of [7,17]){
     const sign=i===7?1:-1;
     pose[i+1].copy(pose[i]).add(dst.set(sign*.095,-.29,.29));
     pose[i+2].copy(pose[i+1]).add(dst.set(-sign*.035,-.35,-.15));
     pose[i+3].copy(pose[i+2]).add(dst.set(0,-.045,.135));
    }
   }
   let height=pose[0].y*.985-.90;
   if(key==='Move_climb_up_1_m'||vault)height=-.22*Math.sin(Math.PI*phase);
   if(key==='Action_pick_up_from_a_table'){const bend=Math.sin(phase*Math.PI);height-=bend*.26;pose[3].z+=bend*.23;pose[23].y-=bend*.43;pose[23].z+=bend*.12}
   if(low){
    const wave=key==='crawl'?Math.sin(elapsed*7):0;
    height=-.80+.012*Math.abs(wave);
    for(let i=0;i<5;i++)pose[i+1].copy(pose[i]).add(dst.set(0,i===4?.12:.018,i===4?.035:.15));
    for(const i of [7,17]){
     const sign=i===7?1:-1,s=wave*sign;
     pose[i+1].copy(pose[i]).add(dst.set(sign*(.065+.105*Math.max(0,s)),-.036,-.39+.10*s));
     pose[i+2].copy(pose[i+1]).add(dst.set(-sign*.035,.025,-.42));
     pose[i+3].copy(pose[i+2]).add(dst.set(0,-.050,-.125));
     pose[i+5].copy(pose[i+4]).add(dst.set(sign*.10,-.21,.105-.085*s));
     pose[i+6].copy(pose[i+5]).add(dst.set(-sign*.075,.012,.25+.06*s));
     pose[i+7].copy(pose[i+6]).add(dst.set(-sign*.023,-.009,.10));
    }
   }
   const w=weight*(low?reach:1),useArms=!armed||key==='Action_pick_up_from_a_table'||dead||o.ledge;
   links.forEach((i,j)=>base[j].copy(bones[i].quaternion));
   if(armed&&low){bones[11].getWorldQuaternion(left);bones[21].getWorldQuaternion(right)}
   active=true;model.position.y+=height*w;
   group.updateWorldMatrix(true,true);
   for(const [j,i] of links.entries()){
    const node=bones[i],arm=i>=21||i>=11&&i<=13;
    let blend=w;
    if(arm&&!useArms){
     blend=0;
     if(low&&(i===11||i===21))node.quaternion.copy(node.parent.getWorldQuaternion(inv).invert()).multiply(i===11?left:right);
    }
    if(i<5&&armed&&!low&&!dead)blend*=.13;
    dst.subVectors(pose[i+1],pose[i]);
    if(i===4&&(low||key.includes('crouch')))dst.set(0,.14,.035);
    if(hit>0&&!dead&&i<5&&!low){
      const rows=bank[hitName],r=rows[Math.floor((1-hit/.38)*(rows.length-1))];
      dst.fromArray(r,i*3+3).sub(axis.fromArray(r,i*3));blend=Math.sin(Math.PI*hit/.38)*.85;
    }
    if(mag>0&&(i===21||i===22||i===11||i===12)){
     const support=i>=21;
     dst.set(support?.12:-.09,i===21?-.27:i===22?.12:i===11?-.19:.04,i===21?.09:.28);
     blend=mag*(support?.94:.56);
    }
    if(blend>.001&&dst.lengthSq()>1e-9){
     node.parent.getWorldQuaternion(inv).invert();
     dst.normalize().applyQuaternion(group.getWorldQuaternion(turn)).applyQuaternion(inv);
     axis.copy(bones[i+1].position).normalize().applyQuaternion(node.quaternion);
     turn.setFromUnitVectors(axis,dst).multiply(node.quaternion);
     node.quaternion.slerp(turn,blend);
    }
    if(weight&&elapsed<.095&&!dead&&chosen)node.quaternion.slerp(previous[j],Math.exp(-dt*32));
    previous[j].copy(node.quaternion);
   }
   if(dead||test&&(key.includes("crouch")||low)){
    let floor=Infinity;
    const groundY=group.getWorldPosition(dst).y;
    const crouched=key.includes("crouch");
    for(const i of crouched?[9,10,19,20]:[9,10,19,20,7,17,0,3,5]){
     const bottom=bones[i].getWorldPosition(dst).y-groundY-(i===10||i===20?.025:i===9||i===19?.075:.105);
     floor=Math.min(floor,bottom);
    }
    const origin=model.getWorldPosition(dst);
    origin.y-=(crouched?floor:clamp(floor,-.22,.22))*w;
    model.position.copy(group.worldToLocal(origin));
   }
   group.updateMatrixWorld(true);
  }
  return {reset,update,stance,ground,remember,lean,impact,get action(){return weight?prior:null}};
 }
 return {bind,titles};
})();
