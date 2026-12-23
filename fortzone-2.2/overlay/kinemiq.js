// KinemIQ v1 CC0. Samples are joint positions in Y-up millimetres plus ten
// finger flexions. World translation belongs exclusively to the collision solver.
const KinemIQ=(()=>{
 const T=THREE,V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion(),{clamp,lerp,smoothstep:s}=T.MathUtils;
 const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
 let clips;
 function install(bank){
  if(bank.fps!==30||bank.keys.length!==27||Object.keys(bank.clips).length!==39||!bank.clips.Reference_crouch_back)throw Error('Pacote de animação incompatível');
  for(const rows of Object.values(bank.clips)){
   if(rows.length<2||rows.some(r=>r.length!==91||!r.every(Number.isFinite)))throw Error('Amostra inválida');
  }
  clips=bank.clips;
 }
 async function load(){
  const r=await fetch('assets/kiq/motion.gz');
  if(!r.ok)throw Error('Movimentos ausentes');
  const data=await r.arrayBuffer();
  const stream=new Blob([data]).stream();
  install(await new Response(new Uint8Array(data)[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream).json());
 }
 function bind(actor,tools){
  const {by,points,scale,pos,orient,setWorld,reach,alignWrist,digits,faceStep}=tools;
  const {model,rig,group,gunMount}=actor;
  const legs=['L','R'].map((key,i)=>{
   const r=rig[key],l=r.calf.position.length(),m=r.foot.position.length();
   return {key,i,r,l,m,sign:i?-1:1,rest:points[key+' Foot'],offset:7+i*10};
  });
  const pose=new Float32Array(91),last=V(),blend={},anchor=[null,null];
  const at=i=>V(pose[3*i],pose[3*i+1],pose[3*i+2]);
  const diff=(a,b)=>at(a).sub(at(b));
  const cycle=(name,time)=>time*30/(clips[name].length-1);
  // Align the displacement of each sample to its hip, preserving bob and lateral sway.
  function sample(name,t,w=1,loop=true){
   if(w<=0)return;
   const frames=clips[name],end=frames.length-1,u=(loop?t-Math.floor(t):clamp(t,0,1))*end;
   const a=frames[Math.floor(u)],b=frames[Math.ceil(u)],f=u%1;
   const x=lerp(frames[0][0],frames[end][0],u/end),z=lerp(a[2],b[2],f);
   for(let i=0;i<91;i++){
    const v=lerp(a[i],b[i],f);
    pose[i]=lerp(pose[i],i>=81?v*.01:(v-(i%3===0?x:i%3===2?z:0))*.001,w);
   }
  }
  let wasVault=false,impact=1,gettingUp=1,wasDown=false,time=0,phase=0,airTime=0,land=2,wasAir=false,ready=false,priorYaw=0,priorHeld=null,raise=0,backwards=false,turnForward=1;
  actor.kiq=true;actor.nativeClips=Object.keys(clips);
  actor.animate=function(o={}){
   const dt=clamp(o.dt??1/60,0,.1),smooth=(k,value,rate=15)=>blend[k]=lerp(blend[k]??+value,+value,dt?1-Math.exp(-dt*rate):1);
   time+=dt;
   const delta=group.position.clone().sub(last).applyQuaternion(group.quaternion.clone().invert());
   const travel=Math.hypot(delta.x,delta.z),yaw=group.rotation.y;
   const spin=ready?Math.atan2(Math.sin(yaw-priorYaw),Math.cos(yaw-priorYaw)):0;
   priorYaw=yaw;last.copy(group.position);
   const climb=o.ledge,swim=!!o.swimming,chute=o.phase==='glider'||o.phase==='parachute',fall=o.phase==='freefall';
   const air=o.grounded===false&&!swim&&!chute&&!fall&&!climb;
   const ground=!air&&!climb&&!swim&&!chute&&!fall&&!o.seated;
   const preview=!!o.preview||!dt,actual=ready&&travel<1.8&&dt>0&&!preview;
   const meters=actual?travel/dt:o.moving?(o.running?9:o.crouch?1.35:1.7):0;
   const moving=ground&&!!o.moving&&meters>.035;
   const speed=smooth('velocity',moving?meters:0,12);
   const walk=smooth('walk',moving,17),duck=smooth('duck',!!o.crouch&&!o.prone,12),low=s(blend.flat=ground?(dt?clamp((blend.flat??0)+(o.prone?dt/.51:-dt/.56),0,1):+!!o.prone):0,0,1);
   const run=s(speed,2.8,6.4)*(1-duck),sprint=s(speed,7.8,10.1)*(1-duck);
   const Swim=smooth('swim',swim,8),stroke=time*(o.running?7.1:5.5),dive=smooth('dive',!!o.submerged,7),swimMove=smooth('swimMove',swim&&!!o.moving,9);
   const swimTilt=lerp(.48,1.34,swimMove)+.19*dive+clamp(o.swimPitch||0,-.24,.24);
   const side=smooth('side',moving&&actual?delta.x/travel:0),forward=smooth('forward',moving&&actual?delta.z/travel:1);
   const reverse=forward<-.25?-1:1;
   const back=smooth('back',forward<-.25,14);
   const tactical=smooth('tactical',!!o.weapon&&!o.cast&&!o.emote&&!o.punch&&ground&&forward>-.25,12)*(1-duck)*(1-run);
   if(ground&&moving&&duck<.2&&run<.2){
    if(forward<-.6)backwards=true;
    if(forward>.55&&backwards){turnForward=0;backwards=false;}
   }else if(!ground||duck>.5||run>.5){backwards=false;turnForward=1;}
   turnForward=Math.min(1,turnForward+dt/.72);
   const turn=smooth('turn',clamp(spin/Math.max(.015,dt),-3,3),12);
   const stride=lerp(lerp(1.356,lerp(5.217,5.67,sprint),run),lerp(1.565,1.471,back),duck)*scale;
   const rate=clamp(speed/stride,.37,duck>.5?1.62:2.07);
   if(walk>.035)phase=(phase+reverse*dt*rate*walk+1)%1;
   actor.stridePhase=phase*Math.PI*2+Math.PI/2;
   actor.referenceMotion=ground&&moving?(duck>.5?(back>.5?'Reference_crouch_back':'Walk_crouched_forwards'):run>.5?(sprint>.5?'Run_sprint':'Run_jog_forwards'):turnForward<1?'Reference_turn_forward':back>.5?'Reference_walk_back':tactical>.5?'Reference_swat_walk':'Walk_forwards'):null;
   const step=Math.sin(actor.stridePhase);
   // Filter speed changes independently of frame rate. Keep the collision root fixed.
   const standing=ground&&!o.emote&&!o.cast&&!o.pickup&&!o.kickT&&!o.rollT&&!o.guard&&!o.punch;

   const load=standing?(1-low)*(1-.55*duck):0;
   // Carry the signed velocity through a stop. Braking must outlast the gait blend.
   const travelZ=moving?clamp(meters*forward,-10,10):0;
   const inertia=smooth('travelZ',travelZ,7);
   const impulse=smooth('impulse',clamp((travelZ-inertia)*.22,-1,1),15);
   const brace=smooth('brace',!!(o.weapon&&o.aim),19);
   const freeBody=load*(1-.85*brace);
   const leanSpeed=freeBody*(.135*impulse+forward*walk*(.067*run+.061*sprint));
   // Dampen only automatic lateral gait, before applying manual lean or roll.
   const gait=walk*(1-low)*(1-duck)*smooth('gaitBalance',standing&&!o.launchT&&!o.lobbyPose,18);
   const rollGain=1-gait*(.72+.08*run);
   const bankTurn=freeBody*walk*(.016*side+.009*turn*run);
   const shoulderLead=freeBody*walk*(.048*turn+.065*side-.065*run*step)*(1-.45*duck);
   const fold=4*low*(1-low);
   const settle=freeBody*.026*Math.abs(impulse);
   const transfer=load*walk*(.013+.008*duck-.005*run)*step;
   if(air&&!wasAir)airTime=0;
   if(!air&&wasAir&&!climb)land=0;
   airTime+=dt;land+=dt;wasAir=air;
   sample('Idle_relaxed',cycle('Idle_relaxed',time));
   sample('Walk_forwards',phase,walk);
   sample('Reference_swat_walk',phase,walk*tactical);
   sample('Reference_walk_back',-phase,back*walk*(1-duck)*(1-run));
   // A trimmed Mocap turn is applied in local space, never to the physical root.
   if(turnForward<1)sample('Reference_turn_forward',turnForward,
    .62*walk*(1-duck)*(1-run)*s(turnForward,0,.20)*(1-s(turnForward,.64,1)),false);
   sample('Run_jog_forwards',phase,run*walk);
   sample('Run_sprint',phase,sprint*walk);
   sample('Idle_crouching',cycle('Idle_crouching',time),duck);
   sample('Walk_crouched_forwards',phase,duck*walk);
   sample('Reference_crouch_back',-phase,duck*walk*back);
   if(wasDown&&!o.prone&&ground)gettingUp=.41;
   gettingUp+=dt*1.34;wasDown=!!o.prone;
   if(ground&&gettingUp<1&&!o.prone){
    const w=.48*s(gettingUp,.41,.56)*(1-s(gettingUp,.69,.97));
    sample('Move_get_up_from_the_ground',gettingUp,w,false);
   }
   if(o.lobbyPose)sample('Idle_arms_folded_waiting',cycle('Idle_arms_folded_waiting',time),1);
   const jump=smooth('jump',air,23),landing=ground&&!o.launchT?1-s(land,.10,.36):0;
   if(o.launchT)sample('Jump_take_off',clamp(1-o.launchT/.105,0,1)*.22,s(.105-o.launchT,0,.105),false);
   if(jump>.001){
    sample('Jump_take_off',airTime/.62,jump,false);
    sample('Jump_in_the_air',lerp(.25,.75,s(airTime,.10,.65)),jump*s(airTime,.1,.34),false);
   }
   if(landing)sample('Jump_landing',land/.39,landing*.74,false);
   const t=clamp(climb?.t??0,0,1);
   const vault=climb?.kind==='vault';
   if(wasVault&&ground)impact=0;
   wasVault=vault;impact+=dt;
   const absorb=ground?Math.sin(Math.PI*clamp(impact/.22,0,1))*(1-low):0;
   const tuckVault=vault?s(t,.08,.46)*(1-s(t,.62,.96)):0;
   if(vault)sample('Jump_in_the_air',t,.58*tuckVault,false);
   else if(climb)sample('Move_climb_up_1_m',t,s(t,0,.12)*(1-s(t,.79,1)),false);
   const seat=smooth('seat',!!o.seated,22);
   if(seat)sample('Idle_sitting',cycle('Idle_sitting',time),seat);
   const dance=smooth('dance',o.emote==='dance',10);
   sample('Action_dance',cycle('Action_dance',o.gestureTime??time),dance);
   const punch=o.punch?clamp(1-o.punch/.32,0,1):0;
   const strikeMix=s(punch,0,.15)*(1-s(punch,.80,1));
   if(punch)sample(o.punchSide===1?'Punch_cross_right_2':'Punch_jab_left_2',punch,strikeMix,false);
   const pick=o.pickup||0;
   const down=low*(1-seat),lean=smooth('lean',clamp(o.lean||0,-1,1),19)*(1-Swim)*(1-jump)*(1-seat)*(climb?0:1),angle=clamp(o.pitch||0,-1.12,1.14);
   const bank=down*(o.rollT?-(o.rollDir||1)*Math.PI*2*s(1-o.rollT/.84,0,1):-lean*.28);
   const hips=by.Pelvis;
   model.position.y=0;
   for(const bone of actor.bones)bone.quaternion.identity();
   const height=lerp(points.Pelvis.y+clamp((pose[1]-.91)*.72,-.32,.085),.16,down);
   hips.position.set((.40-.26*gait)*pose[0]+transfer*(1-.65*gait)+lean*.026*(1-down),height-settle-.065*absorb-pick*((actor.characterId.endsWith('f')?.54:.50)-.30*duck),points.Pelvis.z-.065*duck-.08*pick);
   if(climb)hips.position.y=points.Pelvis.y-(vault?.23:.32)*Math.sin(Math.PI*t);
   if(Swim>.001){
    const floatHeight=lerp(.88,1.12,swimMove)/scale;
    hips.position.y=lerp(hips.position.y,floatHeight+.018*Math.sin(stroke*2),Swim);
   }
   if(ground&&o.kickT)hips.position.y+=.08*Math.sin(Math.PI*o.kickT/1.06);
   if(seat)hips.position.y=lerp(hips.position.y,.74,seat);
   const hipAxis=diff(7,17),shoulderAxis=diff(11,21);
   const torso=diff(4,0),bend=clamp(Math.atan2(torso.z,torso.y),-.42,1.25);
   const twist=clamp(-Math.atan2(hipAxis.z,hipAxis.x),-.24,.24);
   hips.rotation.set(lerp(1.53*down,swimTilt,Swim),
    (twist*(1-down)+.14*side*walk+.035*turn)*(1-Swim),bank+rollGain*clamp(Math.atan2(hipAxis.y,hipAxis.x),-.10,.10)*(1-down)*(1-Swim)+.06*Swim*Math.sin(stroke),'ZXY');
   by.Waist.rotation.z=-.065*lean*(1-down);
   by.Lumbar.rotation.z=-.055*lean*(1-down);
   const chestYaw=clamp(-Math.atan2(shoulderAxis.z,shoulderAxis.x),-.31,.31);
   const chestBend=lerp(clamp(bend,-.12,.32)*(1-down)-.21*down+.23*fold+leanSpeed+1.03*pick-.10*angle+.31*(climb?.weight||0)+.20*tuckVault,-.10,Swim);
   for(const b of [by.Spine,by.Spine1,by.Spine2]){
    b.rotation.set(chestBend/3,(chestYaw-twist+shoulderLead+(o.lookYaw||0)*.43+(o.turn||0)*.42)/3,
     (rollGain*(clamp(Math.atan2(shoulderAxis.y,shoulderAxis.x),-.13,.13)-1.2*transfer)-.115*lean-(.020-.014*gait)*turn-bankTurn)*(1-down)*(1-Swim)/3);
   }
   const head=diff(6,5);
   by.Neck.rotation.x=-.29*chestBend-.35*leanSpeed-.19*angle;
   by.Head.rotation.set(lerp(clamp(.35*Math.atan2(head.z,head.y)-.38*chestBend-.46*angle-.73*down-.50*(o.lookPitch||0),-1,.65),-lerp(.40,.87,swimMove)*(1-.50*dive),Swim),.52*(o.lookYaw||0),0);
   // Solve the feet in actor space. Plant contact is held in world X/Z through
   // stance and released on swing, abrupt turns, teleports and support changes.
   if(climb&&climb.weight){
    // Intersect both reach spheres with the vertical line through the pelvis.
    let bottom=-Infinity,top=Infinity;
    for(const {r,sign} of legs){
     const d=V(sign*.222,climb.y+.043,climb.z-.065).divideScalar(scale).sub(pos(r.upper));
     const reach=r.fore.position.length()+r.hand.position.length()-.008;
     const half=Math.sqrt(Math.max(0,reach*reach-d.x*d.x-d.z*d.z));
     bottom=Math.max(bottom,d.y-half);top=Math.min(top,d.y+half);
    }
    hips.position.y+=clamp(0,bottom,top)*climb.weight;
   }
   let sink=0;
   for(const leg of legs){
    const {key,r,rest,offset:k,l,m,sign,i}=leg;
    const foot=at(k+2),toe=at(k+3),front=foot.z;
    const velocity=(front-(leg.lastFront??front))/Math.max(dt,.001);
    leg.lastFront=front;
    const early=1-s(-velocity*reverse/Math.max(.1,speed),.18,.48),late=s(-front,.39,.64);
    const release=walk*(1-down)*Math.max(early,run*late);
    const lift=Math.max(.060*release,0,Math.min(foot.y-.124,toe.y-.046,duck>.5?.17:run>.5?.28:.23));
    const pitch=clamp(Math.atan2(foot.y-toe.y,toe.z-foot.z)-.46,-.40,.95)*(ground?s(lift,0,.078):1);
    const goal=V(rest.x+clamp((foot.x-sign*.114)*.44,-.075,.075)+side*reverse*clamp(front,-.49,.49)*.21,
     rest.y+lift*.91+Math.max(.126*Math.sin(pitch),-.066*Math.sin(pitch)),
     rest.z+front*Math.max(.27,Math.abs(forward))*.91*walk+.016);
    if(vault){
     const liftLeg=i?s(t,.08,.40)*(1-s(t,.58,.88)):s(t,.18,.50)*(1-s(t,.70,.985));
     goal.y=rest.y+(i?.37:.30)*liftLeg;
     goal.z=rest.z+(i?.32:-.18)*liftLeg;
     goal.x=rest.x+sign*.075*liftLeg;
    }else if(climb){
     const lead=i?1:.65, tuck=s(t,.10,.45)*(1-s(t,.69,.97));
     goal.y=rest.y+lead*.40*tuck;goal.z=rest.z+.32*lead*tuck;
    }
    if(!moving&&ground)goal.y+=Math.min(.096,Math.abs(turn)*.035)*Math.max(0,Math.sin(13*time)*sign);
    if(fall||chute){
     const beat=Math.sin(time*2.8)*sign;
     goal.set(sign*.145,hips.position.y-.71+.08*beat,(chute?.19:-.23)+.16*beat);
    }
    if(Swim>.001){
     const beat=Math.sin(stroke*2)*sign;
     const legLen=l+m-.055;
     goal.lerp(V(sign*.13,hips.position.y-legLen*Math.cos(swimTilt)+.09*beat,-legLen*Math.sin(swimTilt)+.035*beat),Swim);
    }
    if(seat)goal.lerp(V(sign*.19,.15,.47),seat);
    goal.lerp(V(sign*(.116+.017*walk*Math.max(0,step*sign)),.112+.069*Math.max(0,sign*step)*walk,-.89+.125*walk*Math.max(0,sign*step)),down);
    if(o.kickT&&sign===(o.kickSide||1)){
     const kick=Math.sin(Math.PI*clamp(o.kickT/1.06,0,1));
     goal.lerp(V(.43*sign,.31+kick*.48,-.06),kick);
    }
    const lock=ground&&moving&&lift<.047&&down<.1&&Math.abs(turn)<1.7&&!preview;
    if(lock){
     const point=goal.clone().multiplyScalar(scale).applyQuaternion(group.quaternion).add(group.position);
     if(!anchor[i])anchor[i]=point.clone();
     const off=anchor[i].clone().sub(point);off.y=0;
     goal.add(off.applyQuaternion(group.quaternion.clone().invert()).divideScalar(scale).clampLength(0,lerp(.18,.32,run)));
    }else anchor[i]=null;
    // Bound stance after world foot locking, allowing each foot its own lane.
    if(ground&&!o.kickT&&!o.rollT&&down<.01&&walk>.01){
     const span=.226+.037*duck;
     const desired=sign*clamp(sign*goal.x,.047,span);
     const lane=leg.lane??desired;
     goal.x=leg.lane=lerp(lane,desired,1-Math.exp(-dt*32));
    }else leg.lane=null;
    const floor=(x,z)=>clamp((o.floor?.(x*scale,z*scale)||0)/scale,-.29,.29);
    if(ground)goal.y+=floor(goal.x,goal.z);
    leg.pitch=pitch-Math.atan2(floor(goal.x,goal.z+.118)-floor(goal.x,goal.z-.075),.193)*(1-down);
    leg.goal=goal;
    const root=pos(r.thigh);
    const drop=Math.sqrt(Math.max(0,(l+m-.002)**2-(root.x-goal.x)**2-(root.z-goal.z)**2));
    if(ground&&down<.1)sink=Math.max(sink,root.y-goal.y-drop);
   }
   // Smooth pelvis compression/recovery so a released foot cannot cause a vertical snap.
   if(ground&&down<.1)hips.position.y-=blend.sink=Math.max(Math.min(.23,sink),(blend.sink||0)*Math.exp(-dt*lerp(16,100,run)));
   else blend.sink=0;
   for(const {r,sign,l,m,goal,pitch,offset:k} of legs){
    const root=pos(r.thigh),dir=goal.clone().sub(root),len=clamp(dir.length(),Math.abs(l-m)+.001,l+m-.0001);
    dir.normalize();
    const pole=V(sign*(.10+.10*duck+.18*down)+.075*side*(1-down),-.058*down,1-down).lerp(V(sign*.05,-1,.12),Swim).projectOnPlane(dir).normalize();
    // Recover the knee plane from the original motion, rather than forcing every step into the same synthetic bend.
    if(ground&&down<.1&&!o.kickT){
     const reference=diff(k+1,k).projectOnPlane(diff(k+2,k).normalize()).projectOnPlane(dir);
     if(reference.lengthSq()>.0001&&reference.z>0){
      pole.lerp(reference.normalize(),walk*(1-run)*.6*(1-.8*Math.abs(side))).normalize();
     }
    }
    const along=(l*l-m*m+len*len)/(2*len);
    const knee=root.addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)));
    orient(r.thigh,r.calf,knee);orient(r.calf,r.foot,goal);
    setWorld(r.foot,Q().setFromEuler(new T.Euler(lerp(lerp(pitch,2.70,down),swimTilt,Swim),(.1*sign+.12*side)*(1-Swim),sign*down*.19)));
    r.toe.rotation.x=-Math.max(0,pitch)*.55;
   }
   const chest=pos(rig.spine),prop=gunMount.children[0];
   if(vault)raise=1;
   if(priorHeld!==prop){raise=1;priorHeld=prop;}
   raise*=Math.exp(-dt*10);
   const castActive=!!o.cast;
   const armed=o.weapon&&!castActive&&!climb&&!swim&&!chute&&!fall&&!o.emote;
   const weight=smooth('arm',!!armed,impact<.24?14:21),ads=smooth('aim',!!(o.aim&&armed),19);
   const reload=clamp(1-(o.reload||0)/1.3,0,1),mag=s(reload,0,.17)*(1-s(reload,.8,1));
   const carry=smooth('slingRun',!!(o.moving&&o.running&&armed),10)*(1-ads)*(1-mag)*(1-down)*(1-duck);
   const recoil=o.recoil||0,cast=o.cast,wrap=cast?.item?.id==='bandagem';
   if(typeof poseBandage==='function')poseBandage(rig.L,cast,false);
   const heal=cast?clamp(1-cast.left/(cast.total||cast.item.castTime||1),0,1):0;
   for(const {key,r,offset:k,sign,i} of legs){
    const upper=pos(r.upper),arm=diff(k+5,k+4).normalize(),fore=diff(k+6,k+5).normalize();
    if(!climb&&!o.emote&&!punch&&ground){const free=walk*(1-run);arm.x=clamp(arm.x,-.16-.13*free,.16+.13*free);arm.y=Math.min(arm.y,-.52+.19*free);arm.normalize();if(!armed&&!castActive&&!o.pickup){arm.lerp(V(sign*.09,-.98,0),walk*(.09+.13*run)*(1-down)).normalize();}}
    // Limit lateral swing of the forearm while keeping the mocap shoulder rhythm.
    if(standing&&!armed&&!o.heldKind){
     const pump=run*walk*(1-down);
     arm.lerp(V(sign*.08,-.91,clamp(arm.z,-.47,.47)),.48*pump).normalize();
     fore.lerp(V(-sign*.12,clamp(fore.y,-.28,.40),.94).normalize(),.64*pump).normalize();
    }
    const elbow=upper.clone().addScaledVector(arm,r.fore.position.length());
    const target=elbow.clone().addScaledVector(fore,r.hand.position.length());
    const palm=diff(k+7,k+6).normalize();
    let curl=Array.from(pose.slice(81+i*5,86+i*5)),normal=palm.clone().cross(diff(k+8,k+9)).multiplyScalar(sign).normalize();
    let control=0;
    const aim=(v,w=1)=>{target.lerp(v,w);control=Math.max(control,w);};
    if(o.guard||o.punch)aim(chest.clone().add(V(sign*.18,.16,.31)),1-strikeMix);
    if(fold&&!armed)aim(V(sign*.23,Math.max(.10,chest.y-.40),chest.z+.30),fold);
    if(down)aim(V(sign*.19,.095+.034*Math.max(0,sign*step)*walk,chest.z+.35-sign*.12*step*walk),down);
    if(jump>.001&&!climb&&!chute&&!fall){
     const swing=.13*Math.sin(Math.min(1,airTime/.6)*Math.PI)*sign;
     aim(chest.clone().add(V(sign*.21,-.25+.08*Math.sin(airTime*4),.24+swing)),jump);curl=.45;
    }
    if(chute||fall)aim(chute?V(sign*.27,1.72/scale,.17):V(sign*.53,1.34,.24));
    if(Swim>.001){const p=stroke+i*Math.PI;
     const movingHand=V(sign*(.19+.12*Math.sin(p)**2),chest.y+.19*Math.sin(p)-.045,chest.z+.43*Math.cos(p));
     const tread=V(sign*(.34+.07*Math.sin(p)),chest.y-.17,chest.z+.18*Math.cos(p));
     aim(tread.lerp(movingHand,swimMove),Swim);curl=.12;
    }
    if(seat&&!o.passenger)aim(V(sign*.215,1.18+sign*.09*(o.steer||0),.39),seat);
    if(o.emote&&o.emote!=='dance'&&(i||['hands','flex'].includes(o.emote))){
     const pulse=Math.sin((o.gestureTime??time)*8);
     aim(chest.clone().add(V(sign*(o.emote==='wave'?.28+.13*pulse:.34),o.emote==='halt'?0:.37+.08*pulse,o.emote==='signal'?.47:.18)));
     if(o.emote==='signal')aim(chest.clone().add(V(sign*.18,.095,.73)));
     if(o.emote==='rally')aim(chest.clone().add(V(sign*.25,.26+.12*pulse,.32-.18*pulse)));
     curl=o.emote==='signal'?[.5,.04,.95,.95,.95]:o.emote==='flex'?.5+.45*pulse:o.emote==='rally'?.53:.08;
    }
    if(weight>.001){
     const wrist=chest.clone().add(V((i?-.127:.055)+.026*step*carry,-.016-.075*run+.021*sprint-.15*raise+.018*step*walk*(1-ads)+.04*recoil,
       (i?.267:.49)-.08*sprint-.039*recoil));
     if(i){
      // Derive the rear grip from the actual eye, including crouch and prone.
      // The sight sits above the barrel while the palm closes below it.
      const sight=pos(by.REye).add(V(-.048,-.248+.018*recoil,.098-.038*recoil).applyAxisAngle(X,-angle).divideScalar(scale));
      wrist.lerp(sight,Math.max(ads,down*.94,duck*.44));
      wrist.y=Math.max(wrist.y,.098);
     }
     aim(wrist,weight);
     curl=i?[.72,.32,.86,.85,.83]:.64;
    }
    if(cast){
     aim(chest.clone().add(wrap?V(sign*.14,.01,.32):V(sign*.085,.19*Math.sin(Math.PI*heal),.32)));
     curl=.44;
    }
    if(vault)aim(upper.clone().add(V(sign*.13,-.32,.26)),tuckVault);
    if(climb){aim(V(sign*.222,climb.y+.043,climb.z-.065).divideScalar(scale),climb.weight);curl=.25;}
    if(pick&&!i)aim(V(.16,.095,.36),pick);
    if(control>.001){
     const axis=reach(key,sign,target,down);
     alignWrist(key,axis,V(-sign,-.35,.03),armed?V(i?.09:-.41,i?.9:.4,1):axis.clone());
    }else{
     orient(r.upper,r.fore,elbow);orient(r.fore,r.hand,target);
     alignWrist(key,fore,normal,palm);
    }
    digits(key,curl,dt,!!armed);
   }
   const hand=pos(rig.R.hand).lerp(pos(actor.fingerBones.R[2][0].bone),.62);
   if(wrap){
    const a=pos(rig.L.fore),b=pos(rig.L.hand),axis=b.clone().sub(a).normalize();
    const radius=Y.clone().projectOnPlane(axis).normalize().applyAxisAngle(axis,heal*Math.PI*4);
    hand.copy(a.lerp(b,.46+.34*heal)).addScaledVector(radius,.088);
    const dir=reach('R',-1,hand.clone().addScaledVector(radius,.048),down);
    alignWrist('R',dir,radius.negate(),axis);
   }
   gunMount.position.copy(hand.multiplyScalar(scale));
   gunMount.rotation.set(-angle-.045*recoil+.25*carry+.29*raise+.10*mag,-.145*carry+.031*carry*step,.019*step*walk*(1-ads)-.105*lean+.15*mag);
   if(prop&&armed){
    prop.updateMatrix();
    const socket=p=>p.clone().applyMatrix4(prop.matrix).applyQuaternion(gunMount.quaternion);
    const grip=prop.getObjectByName('FZ_grip'),support=prop.getObjectByName('FZ_support');
    if(grip)gunMount.position.sub(socket(grip.position));
    // The stock and grip are local to the weapon. Correct in actor space,
    // then solve both hands against the adjusted sockets.
    const butt=prop.getObjectByName('FZ_butt');
    if(butt&&grip&&!pick&&weight>.001){
     const rear=socket(butt.position).add(gunMount.position).divideScalar(scale);
     const shoulder=pos(rig.R.upper);
     const clearance=V(Math.min(0,shoulder.x+.049-rear.x),0,
       Math.max(0,Math.max(chest.z+.115,shoulder.z+.06)-rear.z));
     clearance.clampLength(0,.36).multiplyScalar(weight);
     if(clearance.lengthSq()>1e-9){
      const wrist=pos(rig.R.hand).add(clearance);
      const axis=reach('R',-1,wrist,down);
      alignWrist('R',axis,V(1,-.35,.03),V(.09,.9,1));
      gunMount.position.addScaledVector(clearance,scale);
     }
    }
    const second=support?.position||V(0,0,.23),load=prop.userData.heldMotion?.socket;
    const target=socket(second).lerp(load?socket(load):V(-.12,-.17,.16),mag).add(gunMount.position).divideScalar(scale);
    if(!prop.userData.melee&&!pick&&weight>.001){
     const wrist=pos(rig.L.hand).lerp(target.add(V(.039,-.054,-.063)),weight);
     const dir=reach('L',1,wrist,down);
     alignWrist('L',dir,V(-1,.27,.22),V(-.34,.54,1));
    }
   }
   actor.updateTwists();
   if(ground&&down>.04){
    // Account for hair, soles, knees and forearms while rolling or crawling.
    group.updateMatrixWorld(true);
    const inv=group.matrixWorld.clone().invert(),v=V();
    let floor=Infinity;const heights=new Map();
    const terrainAt=(x,z)=>{const ix=Math.round(x*5),iz=Math.round(z*5),key=ix+":"+iz;if(!heights.has(key))heights.set(key,clamp(o.floor?.(ix/5,iz/5)||0,-.25,.25));return heights.get(key);};
    for(const mesh of Object.values(actor.surfaces)){
     if(!mesh.visible||!mesh.isSkinnedMesh)continue;
     const p=mesh.geometry.attributes.position,m=inv.clone().multiply(mesh.matrixWorld);
     for(let j=0,di=Math.max(1,Math.floor(p.count/300));j<p.count;j+=di){
      mesh.boneTransform(j,v.fromBufferAttribute(p,j));v.applyMatrix4(m);
      const terrain=terrainAt(v.x,v.z);floor=Math.min(floor,v.y-terrain);
     }
    }
    model.position.y=Number.isFinite(floor)?clamp(.012-floor,-.12,.28)*s(down,.15,.92):0;
    gunMount.position.y+=model.position.y;
   }
   faceStep(dt,run,step*walk,jump,landing);
   actor.animationState=climb?climb.kind:swim?'swim':chute?'glider':fall?'freefall':o.seated?'seated':o.emote|| (cast?'heal':pick?'pickup':air?'jump':landing?'landing':o.prone?(moving?'crawl':'prone'):o.crouch?(moving?'crouch-walk':'crouch'):moving?(sprint>.5?'sprint':run>.5?'run':'walk'):armed?'aim':'idle');
   group.updateMatrixWorld(true);ready=true;
  };
  actor.animate({dt:0});
  return actor;
 }
 return {load,install,bind};
})();
