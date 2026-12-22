// Shared procedural locomotion for skinned and segmented characters.
const BattleMotion=(()=>{
 const mix=(a,b,t)=>a+(b-a)*t;
 function pose(state,opt={}){
  const {dt=.016,moving=false,running=false,crouch=false,prone=false,grounded=true,vy=0,phase='playing',pitch=0,weapon=false,swing=0}=opt;
  const step=Math.max(0,Math.min(dt,.1)),alpha=dt===0?1:1-Math.exp(-step*13);
  const look=phase==='playing'?Math.max(-1.15,Math.min(1.3,Number.isFinite(pitch)?pitch:0)):0;
  const blend=(k,v)=>state[k]=mix(state[k]??0,v,alpha);
  const walk=blend('walk',moving&&phase==='playing'&&grounded?1:0),run=blend('run',moving&&running&&!crouch&&grounded&&phase==='playing'?1:0),duck=blend('duck',crouch&&phase==='playing'?1:0),air=blend('air',phase==='playing'&&!grounded?1:0);
  state.t=(state.t||0)+step*(7+run*5-duck*2);
  const stride=Math.sin(state.t)*walk*(.36+run*.32)*(1-duck*.4)*(prone?.25:1),lift=Math.cos(state.t),rise=vy>0?.24:.05;
  const landed=phase==='playing'&&grounded&&state.wasAir;state.wasAir=phase==='playing'&&!grounded||phase==='glider'||phase==='freefall';
  state.impact=landed?1:Math.max(0,(state.impact||0)-step*4.5);const absorb=Math.sin(Math.PI*Math.min(1,state.impact))*.42;
  const leg=(sign)=>({hip:sign*stride-.73*duck-air*(.28+sign*rise)-absorb*.55,knee:Math.max(0,-sign*lift)*walk*(.52+run*.36)*(prone?.25:1)+duck*1.25+air*.48+absorb,foot:-duck*.48-sign*stride*.2-absorb*.45});
  const strike=swing>0?Math.sin(Math.max(0,1-swing/.4)*Math.PI)*.45:0;
  return {L:leg(1),R:leg(-1),duck,run,walk,air,spine:.30*run+.23*duck-.07*look,head:Math.max(-.55,Math.min(.55,-look*.55+.10*run)),bob:Math.abs(lift)*walk*(.018+run*.025),drop:.39*duck+absorb*.18,stride,strike,weapon,pitch,state:phase!=='playing'?phase:!grounded?(vy>0?'jump':'fall'):crouch?(moving?'crouch-walk':'crouch'):running&&moving?'run':moving?'walk':weapon?'aim':'idle'};
 }
 function rigid(char,options){
  const {group,legL,legR,armL,armR,gunMount}=char;
  const p=pose(char.motion??={},options),alpha=1-Math.exp(-Math.max(.016,Math.min(options.dt??.016,.1))*18);
  const smooth=(obj,axis,v)=>{if(obj)obj.rotation[axis]=mix(obj.rotation[axis],v,alpha);};
  for(const [side,leg,arm] of [['L',legL,armL],['R',legR,armR]]){
   const v=p[side],sign=side==='L'?1:-1,knee=leg.userData.knee||char['calf'+side],elbow=arm.userData.elbow||char['fore'+side];
   smooth(leg,'x',v.hip);smooth(knee,'x',v.knee);
   smooth(arm,'x',p.weapon?-1.12-p.pitch*.5:(side==='R'?-1.12-p.strike:sign*p.stride*.7));smooth(elbow,'x',p.weapon?-.50:side==='R'?-.4:-.16);
   smooth(arm,'z',0);
  }
  if(char.visual){char.visual.position.y=-p.drop+p.bob;smooth(char.visual,'x',p.spine*.35);}
  if(char.head?.isObject3D)smooth(char.head,'x',p.head);
  if(char.torso?.isObject3D)smooth(char.torso,'x',p.spine);
  const fore=armR.userData.elbow||char.foreR;
  if(fore){group.updateMatrixWorld(true);const hand=fore.localToWorld(new THREE.Vector3(0,-.29,0));gunMount.position.copy(group.worldToLocal(hand));}
  gunMount.rotation.x=-p.pitch-p.strike;char.animationState=p.state;
 }
 function wrap(char){
  const visual=new THREE.Group();for(const child of [...char.group.children])if(child!==char.gunMount)visual.add(child);char.group.add(visual);char.visual=visual;
  char.animate=options=>rigid(char,options||{});
  const oldSeat=char.seatPose;char.seatPose=steer=>{visual.position.y=0;visual.rotation.x=0;oldSeat?.(steer);};
  return char;
 }
 // Layer in actor coordinates so a heading change never changes the IK targets.
 function articulate(actor){
  const T=THREE,{group,model,rig}=actor,Q=()=>new T.Quaternion(),V=(...a)=>new T.Vector3(...a);
  const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),{clamp,smoothstep:s,lerp:mix}=T.MathUtils;
  const operator=!!actor.source,find=k=>group.getObjectByName(operator?'Operator_'+k:k);
  const hips=find(operator?'Pelvis':'Hips'),neck=find(operator?'Neck':'neck');
  const back=(operator?['Spine','Spine1','Spine2']:['Spine02','Spine01','Spine']).map(find).filter(Boolean);
  const sides=[['L',1],['R',-1]],rot=(axis,a)=>Q().setFromAxisAngle(axis,a);
  const pos=b=>group.worldToLocal(b.getWorldPosition(V()));
  const attitude=b=>group.getWorldQuaternion(Q()).invert().multiply(b.getWorldQuaternion(Q()));
  const place=(b,q)=>b.quaternion.copy(attitude(b.parent).invert().multiply(q));
  const turn=(b,axis,r)=>place(b,rot(axis,r).multiply(attitude(b)));
  function point(b,end,dest){
   const origin=pos(b),from=pos(end).sub(origin).normalize(),to=dest.clone().sub(origin).normalize();
   if(to.lengthSq())place(b,Q().setFromUnitVectors(from,to).multiply(attitude(b)));
  }
  function solve(root,mid,end,target,pole){
   const a=pos(root),b=pos(mid),c=pos(end),u=a.distanceTo(b),v=b.distanceTo(c);
   const line=target.clone().sub(a),d=clamp(line.length(),Math.abs(u-v)+.002,u+v-.001);
   if(line.lengthSq()<1e-10)return;
   line.normalize();pole.projectOnPlane(line);
   if(pole.lengthSq()<1e-6)pole.copy(X).projectOnPlane(line);
   const x=(u*u+d*d-v*v)/(2*d);
   const joint=a.clone().addScaledVector(line,x).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,u*u-x*x)));
   point(root,mid,joint);point(mid,end,a.addScaledVector(line,d));
  }
  const base=actor.animate,rootBind=pos(hips),rest={},state={},last=group.position.clone();
  const waist=find('Waist'),lumbar=find('Lumbar');
  const links=[waist,lumbar,...back,neck,hips,rig.head,model,actor.gunMount];
  for(const [key] of sides){
   const r=rig[key];
   links.push(r.heel,r.thigh,r.calf,r.foot,r.upper,r.fore,r.hand);
   rest[key]={ankle:pos(r.foot),q:attitude(r.foot)};
  }
  const memory=links.filter(Boolean).map(b=>({b,p:V(),q:Q()}));
  let saved=false,low=0,cycle=0,elapsed=0,air=false,land=1;
  function ground(flat){
   // Sample each visible layer in its current deformed pose, including hands and boots.
   group.updateWorldMatrix(true,true);
   const inv=group.matrixWorld.clone().invert(),v=V();let min=Infinity;
   group.traverseVisible(o=>{
    if(!o.isSkinnedMesh||!(o.userData.anatomicalLayer||o.name.startsWith('RB_')))return;
    const m=inv.clone().multiply(o.matrixWorld),a=o.geometry.attributes.position;
    for(let i=0,di=Math.max(1,Math.floor(a.count/170));i<a.count;i+=di){
     o.boneTransform(i,v.fromBufferAttribute(a,i));min=Math.min(min,v.applyMatrix4(m).y);
    }
   });
   if(Number.isFinite(min))model.position.y+=clamp(.011-min,-.42,.55)*s(flat,.1,.62);
  }
  actor.animate=(o={})=>{
   // Restore the previous unlayered pose for the native clip mixer.
   if(saved)for(const {b,q,p} of memory){b.position.copy(p);b.quaternion.copy(q);}
   saved=false;
   const dt=clamp(o.dt||0,0,.1),grounded=o.grounded!==false;
   const delta=group.position.clone().sub(last).applyQuaternion(group.quaternion.clone().invert());last.copy(group.position);
   const strideLen=Math.hypot(delta.x,delta.z);
   if(o.detail===false||o.emote||o.swimming||o.seated||(o.phase&&o.phase!=='playing')){
    low=0;air=false;return base(o);
   }
   low=dt?clamp(low+(o.prone?dt/.67:-dt/.76),0,1):Number(!!o.prone);
   const flat=s(low,.12,1),plant=Math.sin(Math.PI*low)**2;
   base({...o,poseLow:flat});
   for(const {b,q,p} of memory){p.copy(b.position);q.copy(b.quaternion);}
   saved=true;elapsed+=dt;
   const blend=(k,target,rate=13)=>state[k]=mix(state[k]??Number(target),Number(target),dt?1-Math.exp(-dt*rate):1);
   const walk=blend('walk',grounded&&(!!o.moving||strideLen>.001&&strideLen<1.8)),run=blend('run',!!o.running&&!!o.moving&&grounded&&!o.prone&&!o.crouch);
   const duck=blend('duck',!!o.crouch&&!o.prone),cross=blend('cross',!!o.cross,5.2);
   const forward=blend('forward',strideLen>.0001?delta.z/strideLen:1),strafe=blend('strafe',strideLen>.0001?delta.x/strideLen:0);
   const cadence=7.25+run*3.67-duck*1.45-flat*2.97;
   const span=.34+.116*run-.096*duck-.127*flat;
   const advance=strideLen>.0001&&strideLen<2?Math.PI*strideLen/(2*span):dt*cadence;
   cycle=(cycle+(strideLen>.0001?Math.min(advance,dt*cadence*2.45):0)*walk)%(2*Math.PI);
   const phase=Math.sin(cycle)*walk,lean=o.lean||0,yaw=o.lookYaw||0,pitch=o.lookPitch||0,twist=o.turn||0;
   const roll=o.rollT?-o.rollDir*2*Math.PI*s(1-o.rollT/.84,0,1):0;
   const kt=o.kickT?1-o.kickT/1.06:0,wind=s(kt,0,.37)*(1-s(kt,.69,1)),strike=s(kt,.35,.54)*(1-s(kt,.56,.73));
   const bank=flat*(roll-1.2*lean*(1-wind)-2.83*(o.kickSide||1)*wind);
   const supine=(1-Math.cos(bank))*.5,lateral=Math.abs(Math.sin(bank)),turned=Math.min(1,supine+lateral);
   if(air&&grounded)land=0;
   air=!grounded;land+=dt;
   const compress=.13*Math.sin(Math.PI*(o.launchT||0)/.105)+.15*Math.sin(Math.PI*Math.min(1,land/.31));
   const handStart=pos(rig.R.hand);
   model.position.y+=mix(rootBind.y-.35*duck-.23*plant-compress+.018*walk*Math.cos(cycle*2),.22+.045*wind,flat)-pos(hips).y;
   model.position.z-=(.134*duck+.143*plant)*(1-flat);
   turn(hips,Y,twist*.16-.078*phase*forward*(1-flat));
   turn(hips,Z,.032*walk*Math.cos(cycle)*(1-flat));
   model.position.x+=.019*Math.cos(cycle)*walk*(1-flat);
   const bend=lean*(1-flat);
   if(waist&&lumbar){
    turn(waist,Z,-.203*bend);turn(lumbar,Z,-.157*bend);
    turn(waist,X,.09*duck+.035*run);
    model.position.x+=.048*bend+.035*phase*flat;
   }
   back.forEach((b,i)=>{
    turn(b,Y,(twist*.65+yaw*(.26-.13*flat))*[.25,.34,.41][i] +.04*phase*forward*(1-flat));
    turn(b,Z,-lean*(1-flat)*(waist?[.069,.037,.015]:[.155,.165,.115])[i]);
    turn(b,X,(1-flat)*(.075*duck+.039*run)+plant*.115+.005*Math.sin(elapsed*1.74)+flat*((operator?.215:.164)*supine-.037*(1-supine)));
   });
   turn(neck,Y,.20*yaw);turn(rig.head,Y,.39*yaw);
   turn(neck,X,-.26*pitch-(1-flat)*(.094*duck+.048*run)+flat*((operator?-.175:-.33)*(1-supine)+.19*supine));
   turn(rig.head,X,-.46*pitch-(1-flat)*(.083*duck+.031*run)+flat*((operator?-.19:-.51)*(1-supine)+(operator?.92:.54)*supine));
   const legs=[];let sink=0;
   if(grounded)for(const [key,sign] of sides){
    const r=rig[key],step=sign*phase,lift=Math.max(0,sign*Math.cos(cycle))*walk;
    const angle=cycle+(sign<0?Math.PI:0);
    // Linear stance, smooth recovery through the swing phase.
    const stance=Math.cos(angle)<=0;
    const travel=stance?Math.asin(Math.sin(angle))*2/Math.PI:Math.sin(angle);
    const stride=span*travel*walk,pitchFoot=(.22*Math.max(0,travel)**4-lift*(.29+.34*run))*forward*walk*(1-.6*duck);
    if(r.heel)r.heel.rotation.x=-pitchFoot*.21*(1-flat);
    const target=rest[key].ankle.clone();
    target.x+=sign*(.004+.012*duck)+clamp(.66*stride*strafe,-.115,.115);
    target.z+=stride*forward-.085*run;
    target.y+=(o.floor?.(target.x,target.z)||0)+(.105+.131*run-.032*duck)*lift**1.5+.118*Math.abs(pitchFoot);
    const origin=pos(r.thigh),knee=pos(r.calf),max=origin.distanceTo(knee)+knee.distanceTo(pos(r.foot))-.002;
    const pull=Math.max(0,-step)*1.22,kick=sign===o.kickSide?strike:0;
    const extension=(.985-.021*lateral-.09*kick)*max-(.34*wind+.15*pull+.055*supine)*(1-kick);
    target.lerp(V(sign*(.138+.047*pull-.095*turned),mix(.144+.074*pull,.225-.31*kick,supine),origin.z-extension),flat);
    sink=Math.max(sink,(origin.distanceTo(target)-max)*(1-flat));
    const grade=o.floor?clamp(Math.atan((o.floor(target.x,target.z-.09)-o.floor(target.x,target.z+.09))/.18),-.47,.47):0;
    legs.push({key,r,sign,target,pull,kick,pitchFoot:pitchFoot+grade*(1-lift)*(1-flat)});
   }
   model.position.y-=Math.min(.22,sink);
   for(const {key,r,sign,target,pull,kick,pitchFoot} of legs){
    const knee=V(sign*(.103+.083*duck)+.18*strafe,0,1).lerp(V(sign*(1.45+.34*pull)*(1-.90*supine),-.22-1.25*supine,.28),flat);
    solve(r.thigh,r.calf,r.foot,target,knee);
    const proneQ=rot(Z,sign*1.34*(1-supine)).multiply(rot(X,1.82-.45*supine-.36*kick));
    place(r.foot,rot(X,pitchFoot).multiply(rot(Y,sign*.065)).slerp(proneQ,flat).multiply(rest[key].q));
   }
   if(!o.weapon&&!o.heldKind&&!o.guard&&!o.punch&&!o.swing&&grounded)for(const [key,sign] of sides){
    const r=rig[key],chest=pos(back.at(-1)),arm=-sign*phase*forward,push=Math.max(0,arm);
    const ready=V(chest.x+sign*(.245-.023*run-.022*duck),chest.y-.55+.192*run+.144*push+.176*duck,chest.z+.058+(.203+.106*run)*arm+.14*run+.252*duck);
    // Use the opposite shoulder as a moving anchor, with room for the sleeve.
    const other=pos(rig[key==='L'?'R':'L'].upper);
    const width=Math.abs(pos(r.upper).x-other.x);
    ready.lerp(V(other.x+sign*width*(sign<0?.36:.285),other.y-.184+sign*.059,
      chest.z+(sign<0?.19:.193)),cross);
    ready.z+=Math.sin(Math.PI*cross)*.167+.19*plant;ready.y-=.25*plant;
    const crawl=V(sign*(.255+.045*arm),.075+.087*push,chest.z+.405+arm*.147).lerp(V(sign*.166,chest.y-.215,chest.z+.126),turned);
    const elbow=V(sign*(.21+.73*cross),-.87+cross*(.23+sign*.12),-.75+1.29*cross).lerp(V(sign*(.74-.4*lateral),-.63+.88*supine,-.25),flat);
    solve(r.upper,r.fore,r.hand,ready.lerp(crawl,flat),elbow);
    const palm=pos(r.hand).sub(pos(r.fore)).normalize().lerp(V(-sign,sign<0?.39:.23,sign<0?-.68:-.42),cross).lerp(V(-sign*.22,.055,1),flat);
    const digits=actor.fingerBones[key],origin=pos(r.hand);
    point(r.hand,digits[2][0].bone,origin.clone().add(palm));
    if(cross>0){
     // Roll around the middle finger until the palm faces the other biceps.
     const axis=palm.normalize();
     const radial=pos(digits[1][0].bone).sub(pos(digits[4][0].bone));
     const normal=axis.clone().cross(radial).multiplyScalar(sign).normalize();
     const contact=V(sign*.35,-.26,-1).projectOnPlane(axis).normalize();
     turn(r.hand,axis,cross*Math.atan2(axis.dot(normal.clone().cross(contact)),normal.dot(contact)));
    }
   }
   if(o.ledge||o.pickup){
    const grab=o.ledge,weight=grab?grab.weight:o.pickup;
    turn(waist,X,(grab?clamp(1.36-grab.y,.18,1.13):.79)*weight);
    model.position.y-=(grab?.04:.18)*weight;
    if(grab){
     // Bring the shoulders into reach before locking both wrists to the lip.
     const shoulder=pos(rig.L.upper).lerp(pos(rig.R.upper),.5);
     const offset=V(0,grab.y+.043,grab.z-.065).sub(shoulder);
     const reach=Math.min(...sides.map(([key])=>{
      const r=rig[key];return pos(r.upper).distanceTo(pos(r.fore))+pos(r.fore).distanceTo(pos(r.hand));
     }))-.055;
     model.position.addScaledVector(offset,weight*Math.max(0,1-reach/Math.max(.001,offset.length())));
     for(const [key,sign] of sides){
      const r=rig[key],lift=weight*(sign>0?1:.54);
      turn(r.thigh,X,-1.08*lift);turn(r.calf,X,1.28*lift);
     }
    }
    for(const [key,sign] of sides){
     if(!grab&&key==='R')continue;
     const r=rig[key],wrist=pos(r.hand);
     const goal=grab?V(sign*.222,grab.y+.043,grab.z-.065):V(.15,.22,.45);
     solve(r.upper,r.fore,r.hand,wrist.lerp(goal,weight),V(sign*.46,-.76,-.4));
     const finger=actor.fingerBones[key][2][0].bone;
     point(r.hand,finger,pos(finger).lerp(pos(r.hand).add(V(0,grab?-.015:-.1,.104)),weight));
    }
   }
   if(bank){
    const pivot=pos(hips);model.quaternion.premultiply(rot(Z,bank));
    model.position.add(pivot.sub(pos(hips)));
    for(const b of back)turn(b,Z,-Math.sin(bank)*.064);
   }
   actor.updateTwists?.();
   if(flat>.1)ground(flat);
   if(o.weapon||o.heldKind)actor.gunMount.position.add(pos(rig.R.hand).sub(handStart));
   group.updateMatrixWorld(true);
   if(o.ledge)actor.animationState=o.ledge.kind;
   else if(o.pickup)actor.animationState='pickup';
   else if(o.rollT)actor.animationState='roll';
   else if(o.kickT)actor.animationState='kick';
   else if(cross>.5)actor.animationState='arms-crossed';
   else if(Math.abs(lean)>.1)actor.animationState=flat>.6?'prone-side':'lean';
  };
  return actor;
 }
 return {pose,wrap,articulate};
})();
