/* Tactical gait and gestures authored in metres and seconds. No imported clips. */
const OperatorMotion=(()=>{
 const T=THREE,V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion(),limit=T.MathUtils.clamp;
 const gestures=['hands','wave','dance','signal','halt','rally','flex'];
 const sides=[['L',1],['R',-1]];
 function create(id,view=false){
  const data=OperatorSurface.lib[id];if(!data)throw Error('Operador ausente '+id);
  const group=new T.Group(),model=new T.Group(),gunMount=new T.Group();group.add(model,gunMount);
  const a=OperatorRig.create(data,model,view),{points,rig,by,bones,twists,fingers,meshes,eye}=a;
  const height=Math.max(...data.parts.head[0].map(v=>v[1])),scale=view?1:2.15/height;
  const gear=view?{}:OperatorGear.mount(a,model,data);
  model.scale.setScalar(scale);
  const idle=points.Pelvis.clone();
  let helmet=0,held=null,props={},lastEmote='',wasFalling=false;
  let time=0,gait=0,gestureTime=0,impact=1,sway=0,vel=0,lift=0,up=0,clock=0;
  let blinkAt=1+data.file.charCodeAt(0)%7*.19,blink=0;
  const state={},curl={L:[0,0,0,0,0],R:[0,0,0,0,0]};
  const pos=b=>model.worldToLocal(b.getWorldPosition(V()));
  const orientation=b=>model.getWorldQuaternion(Q()).invert().multiply(b.getWorldQuaternion(Q()));
  const setWorld=(b,q)=>b.quaternion.copy(orientation(b.parent).invert().multiply(q));
  function orient(b,child,t){
   const dir=child.position.clone().normalize(),toward=t.clone().sub(pos(b)).normalize();
   setWorld(b,Q().setFromUnitVectors(dir,toward));
  }
  // Two-bone analytic solve. Constrain the reach and choose an outward elbow pole.
  function reach(side,sign,target,bend=1){
   const r=rig[side],shoulder=pos(r.upper),l=r.fore.position.length(),m=r.hand.position.length();
   const dir=target.clone().sub(shoulder),d=limit(dir.length(),Math.abs(l-m)+.001,l+m-.0002);dir.normalize();
   const v=V(.22*sign,-.81*bend,-.98).projectOnPlane(dir);
   if(v.lengthSq()<.00001)v.set(sign,0,0).projectOnPlane(dir);
   const x=(l*l-m*m+d*d)/(2*d),joint=shoulder.clone().addScaledVector(dir,x).addScaledVector(v.normalize(),Math.sqrt(Math.max(0,l*l-x*x)));
   orient(r.upper,r.fore,joint);orient(r.fore,r.hand,shoulder.addScaledVector(dir,d));
   r.hand.quaternion.identity();
  }
  function pointPalm(side,direction){
   const palm=fingers[side][2][0].bone.position.clone().normalize();
   setWorld(rig[side].hand,Q().setFromUnitVectors(palm,direction.normalize()));
  }
  function digits(side,value,dt){
   const factor=dt?1-Math.exp(-dt*23):1;
   for(let i=0;i<5;i++){
    const target=limit(Array.isArray(value)?value[i]:value,0,1);
    const amount=curl[side][i]+=(target-curl[side][i])*factor;
    fingers[side][i].forEach(({bone,axis},j)=>{
     bone.quaternion.setFromAxisAngle(axis,(i?[1.05,1.38,.86]:[.64,.78,.57])[j]*amount);
    });
   }
  }
  function setCosmetics(value){
   props=fortzoneCosmetics(value);
   const cut=a.shape(props);gear.update?.(props,cut);gear.setHelmet?.(helmet);
  }
  function setHelmet(level){helmet=level;gear.setHelmet?.(level);}
  function face(dt,run,wave,air,landing,detail){
   clock+=dt;
   if(clock>blinkAt+.215){blinkAt=clock+2.2+1.97*(.5+.5*Math.sin(clock*9.8));}
   const t=clock-blinkAt;
   blink=detail?T.MathUtils.smoothstep(t,0,.072)*(1-T.MathUtils.smoothstep(t,.103,.215)):0;
   meshes.head.morphTargetInfluences[0]=blink;
   if(meshes.opacity)meshes.opacity.morphTargetInfluences[0]=blink;
   by.MJaw.rotation.x=.028*(.5+.5*Math.sin(time*1.84))*(1+run);
   by.LEye.rotation.y=by.REye.rotation.y=Math.sin(time*.71)*.038;
   const angle=group.rotation.y,delta=state.lastAngle===undefined?0:angle-state.lastAngle;state.lastAngle=angle;
   const turn=limit(Math.atan2(Math.sin(delta),Math.cos(delta))/Math.max(dt,.02),-4,4);
   const wind=(.02*Math.sin(time*2.81)+.01*Math.sin(time*4.7)+.115*wave-.04*turn);
   const goal=.09*run+.12*air+.16*landing+.011*Math.sin(time*3.4);
   const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
   for(let i=0;i<n;i++){
    vel+=((wind-sway)*112-13.7*vel)*h;sway+=vel*h;
    up+=((goal-lift)*127-15*up)*h;lift+=up*h;
   }
   if(!detail||helmet){sway=vel=lift=up=0;}
   a.hair.rotation.set(lift*.55,sway*.6,sway*.32);
   a.tail.rotation.set(lift+up*.041,sway,sway+.021*vel);
  }
  function animate(opt={}){
   const {moving=false,running=false,grounded=true,phase='playing',crouch=false,prone=false,swimming=false,seated=false,weapon=false,heldKind=null,guard=false,emote=null,detail=true}=opt;
   const dt=limit(opt.dt??0,0,.1),pitch=limit(opt.pitch||0,-1.13,1.23);
   time+=dt;
   const lerp=(k,v,speed=15)=>state[k]=T.MathUtils.lerp(state[k]??0,Number(v),dt?1-Math.exp(-dt*speed):1);
   const chute=phase==='glider'||phase==='parachute',dive=phase==='freefall',flown=chute||dive;
   const stand=!flown&&!swimming&&!seated;
   const walk=lerp('walk',moving&&stand&&grounded),run=lerp('run',moving&&running&&grounded&&stand&&!crouch&&!prone),duck=lerp('duck',stand&&crouch&&!prone);
   const low=lerp('prone',prone&&stand,10),air=lerp('air',stand&&!grounded);
   if(stand&&grounded&&wasFalling)impact=0;
   wasFalling=!grounded||flown;impact+=dt;
   const landing=impact<.29?Math.sin(impact*Math.PI/.29):0;
   gait+=dt*(7.54+run*3.66-duck*1.85-low*2.9);
   const wave=Math.sin(gait)*walk;
   const motion=gestures.includes(emote)?emote:null;
   if(lastEmote!==motion){lastEmote=motion;gestureTime=0;}
   gestureTime+=dt;
   const u=gestureTime,signal=motion==='signal',palm=motion==='halt',rally=motion==='rally',flex=motion==='flex';
   const gesture=motion&&stand&&grounded&&!moving&&!guard;
   const pulse=.5-.5*Math.cos(2*Math.PI*u/1.28);
   const breathe=Math.sin(time*1.95),squat=duck*.315+landing*.156;
   const strike=guard&&opt.punch>0?Math.sin(Math.PI*limit(opt.punch/.32,0,1))**1.45:0;
   const swivel=strike*(opt.punchSide===1?1:-1);
   by.Pelvis.position.copy(idle);
   by.Pelvis.position.y+=-squat+walk*(.017+.019*run)*Math.cos(2*gait)-.045*air;
   by.Pelvis.position.x+=.022*wave+.014*breathe*(1-walk);
   by.Pelvis.position.z+=-.128*duck-.053*landing;
   by.Pelvis.rotation.set(low*1.47+(swimming?1.10:0),-.107*wave+.16*swivel,.025*wave);
   if(low||swimming)by.Pelvis.position.y=T.MathUtils.lerp(by.Pelvis.position.y,swimming?.58:.231,swimming?1:low);
   if(seated)by.Pelvis.position.y=.80;
   const lean=.045+.29*run+.365*duck+.178*landing+.062*walk+.16*air;
   by.Spine.rotation.set(lean*.44,.065*wave,-.022*wave);
   by.Spine1.rotation.set(lean*.27+.012*breathe,.079*wave+.148*swivel,0);
   by.Spine2.rotation.set(lean*.29-.15*pitch-.18*low,.051*wave+.115*swivel,gesture&&motion==='dance'?.123*Math.sin(5*u):-.02*wave);
   by.Neck.rotation.x=-.27*lean-.14*pitch;
   rig.head.rotation.set(-.6*lean-.42*pitch-.48*low+(dive?.11:0),-.065*wave+.045*Math.sin(time*1.11),-.017*wave);
   for(const [side,sign] of sides){
    const r=rig[side],cycle=gait+(sign<0?Math.PI:0);
    const step=Math.sin(cycle),liftFoot=Math.max(0,Math.cos(cycle));
    let knee=.054+walk*(.15+.18*run+(.515+.52*run)*liftFoot**1.6)+1.49*duck+.98*landing;
    let hip=-.026-step*walk*(.33+.243*run)*(1-duck*.53)-.125*walk-.875*duck-.52*landing;
    let toe=liftFoot*.4*walk+run*Math.max(0,-step)*.38;
    if(air){const high=sign*((opt.vy||0)>0?1:-1);hip-=air*(.51+.367*high);knee+=air*(.76+.254*high);}
    if(chute){hip=-.43+.097*sign;knee=.58+.12*sign;}
    if(dive){hip=.065; knee=(opt.airBoost?.095:.33)+Math.sin(time*3.3+sign)*.055;}
    if(seated){hip=-1.38;knee=1.44;}
    if(low>0){hip=T.MathUtils.lerp(hip,.086-.085*wave*sign,low);knee=T.MathUtils.lerp(knee,.18+Math.max(0,sign*wave)*.32,low);}
    if(swimming){hip=.14*sign*Math.sin(time*6);knee=.29+.15*Math.cos(time*6)*sign;}
    r.thigh.rotation.set(hip,0,sign*(.033+.145*duck+.075*low));
    r.calf.rotation.x=knee;
    r.foot.rotation.set(-hip-knee+toe+(air+low)*.49,0,-sign*.033);
    r.toe.rotation.x=-toe*.61;
   }
   // Pin the stance foot in model space. The physics capsule remains untouched.
   if(stand&&grounded&&low<.08&&!view){
    let floor=Infinity;
    for(const side of ['L','R']){
     const r=rig[side];
     floor=Math.min(floor,pos(r.toe).y-.003,pos(r.foot).y-.097);
    }
    by.Pelvis.position.y+=limit(-floor+.008,-.20,.31);
   }
   const chest=pos(rig.spine),y=chest.y,z=chest.z;
   const reload=opt.reload>0?Math.sin(Math.PI*limit(opt.reload/1.3,0,1)):0;
   const heal=heldKind==='heal',grenade=heldKind==='grenade';
   for(const [side,sign] of sides){
    const right=sign<0,step=sign*wave;
    let target=V(sign*(.263+.028*run),y-.356+.169*run+.092*Math.max(0,step),z+.091+step*(.202+.143*run)+.063*run);
    let grip=[.12,.21,.26,.29,.35].map((v,i)=>v+.28*run+.052*step+.035*Math.sin(time*1.82+i*.27));
    let dir=null;
    if(view){
     target=V(sign*.249,1.32+.04*step,.435+.043*step);
    }
    if(swimming){
     const stroke=time*(moving?4.18:2.35)+sign*Math.PI*.5;
     target=V(sign*(.32+.16*Math.sin(stroke)),y+.216*Math.sin(stroke),z+.147+.42*Math.cos(stroke));grip=.09;
    }else if(chute){target=V(sign*.23/scale,1.73/scale-.065,.095/scale);grip=.91;dir=V(0,1,.16);}
    else if(dive){const back=opt.airBoost?.85:opt.airMoving?.63:.04;target=V(sign*(.65-.3*back),y-.35*back,z-.18-.21*back);grip=.075;}
    else if(seated&&!heal){target=V(sign*.218,y+sign*.086*(opt.steer||0),z+.46);grip=.78;}
    else if(gesture){
     if(motion==='hands'||motion==='wave'&&right){
      target=V(sign*(.41+.131*Math.sin(5*u)),y+.376,z+.16);dir=V(.33*Math.sin(5*u),1,.18);grip=.02;
     }else if(motion==='dance'){target=V(sign*(.31+.12*Math.cos(u*5)),y+.22*Math.sin(u*5)*sign,z+.30);grip=pulse*.76;}
     else if((signal||palm||rally||flex)&&right){
      target=V(-.212+.11*Number(signal)*pulse,y+(rally?.34:.13)+.076*pulse,z+(palm?.395:.28));
      dir=signal?V(.32,.09,.94):V(0,1,.25);
      grip=signal?[.76,.025,.91,.98,.98]:palm?.01:rally?[.56,.12+.83*pulse,.12+.83*pulse,.12+.83*pulse,.12+.83*pulse]:pulse;
     }else if(flex){target=V(.22,y+.08,z+.30);grip=pulse;dir=V(0,1,.28);}
    }else if(guard){
     const k=opt.punchSide===(right?1:2)?strike:0;
     target=V(sign*(.183-.10*k),y+.157-.052*k,z+.249+.292*k);grip=[.95,1,1,1,1];dir=V(0,.817-k,.72+k);
    }else if(heal){target=V(sign*.098,y-.015+.025*Math.sin(6*time),z+.356);grip=.59;}
    else if(grenade&&right){target=V(-.305,y+.085,z+.321);grip=.82;}
    else if(weapon){
     const aim=view?0:pitch;
     target=opt.lobbyPose?V(right?-.176:.224,y-(right?.068:.191),z+.269):
      V(right?-.156:.038+.105*reload,y+.068+aim*(right?.226:.346)-(right?.034:.021+reload*.265)-run*.098,z+(right?.356:.596-reload*.218)-.078*run);
     if(view)target=right?V(-.267,1.254,.489):V(-.169,1.231-reload*.14,.696-.156*reload);
     grip=right?[.78,.36,.93,.95,.95]:[.63,.77,.78,.8,.82].map(v=>v*(1-.86*reload));
     dir=right?V(.095,.96,.15):V(-.38,.28,1);
    }else if(low>.2){
     target=V(sign*.24,.105,z+.364+.146*step);grip=.137;
    }else if(air){target.x+=sign*.143*air;target.y+=.175*air;grip=.11;}
    if(!state[side])state[side]=target.clone();
    state[side].lerp(target,dt?1-Math.exp(-dt*(strike?39:21)):1);
    reach(side,sign,state[side]);
    if(dir)pointPalm(side,dir);
    digits(side,grip,dt);
   }
   for(const t of twists){
    const q=t.end.quaternion,axis=t.axis,dot=q.x*axis.x+q.y*axis.y+q.z*axis.z;
    t.roll.quaternion.setFromAxisAngle(axis,limit(2*Math.atan2(dot,q.w),-1.14,1.14)*.45);
   }
   if(!view){
    face(dt,run,wave,air+Number(dive),landing,detail);
    const palm=s=>pos(rig[s].hand).lerp(pos(fingers[s][2][0].bone),.62);
    const center=palm('R');if(heal)center.lerp(palm('L'),.5);
    gunMount.position.copy(center.multiplyScalar(scale));
    gunMount.quaternion.setFromUnitVectors(V(0,0,1),opt.lobbyPose?V(.87,-.4,.31).normalize():V(0,Math.sin(pitch),Math.cos(pitch)));
    const prop=gunMount.children[0];
    if(prop&&(weapon||heal||grenade)){
     if(held!==prop){
      held=prop;
      const socket=prop.getObjectByName('FZ_grip');
      if(socket)state.anchor=prop.worldToLocal(socket.getWorldPosition(V()));
      else{const b=new T.Box3().setFromObject(prop);state.anchor=b.isEmpty()?V():prop.worldToLocal(b.getCenter(V()));}
     }
     prop.updateMatrix();gunMount.position.sub(state.anchor.clone().applyMatrix4(prop.matrix).applyQuaternion(gunMount.quaternion));
    }
   }
   group.updateMatrixWorld(true);
   result.animationState=swimming?'swim':seated?'seated':flown?phase:guard?(strike?'punch':'guard'):gesture?motion:prone?(moving?'prone-crawl':'prone'):!grounded?(opt.vy>0?'jump':'fall'):crouch?(moving?'crouch-walk':'crouch'):moving?(running?'run':'walk'):weapon?'aim':'idle';
  }
  const result={group,model,gunMount,rig,characterId:id,anatomical:true,bakedArmor:false,bones,deformationBones:bones,fingerBones:fingers,nativeClips:[],mats:a.mats,
   source:data.name,surfaces:meshes,...gear,setHelmet,setCosmetics,animate,
   legL:rig.L.thigh,legR:rig.R.thigh,armL:rig.L.upper,armR:rig.R.upper,
   setWeather(rain,effort){for(const m of a.mats)m.roughness=.79-.29*limit(rain||0,0,1)-.069*(effort||0);}};
  setCosmetics(OperatorKit.defaults(id));animate();return result;
 }
 function viewHands(group,held,item,prefs,id){
  const actor=create(id,true);
  actor.setCosmetics(prefs);actor.group.position.set(0,-1.54,0);actor.group.rotation.y=Math.PI;
  actor.surfaces.body.renderOrder=1000;group.add(actor.group);
  return {actor,animate(o){actor.animate({...o,weapon:item?.kind==='weapon',heldKind:item?.kind});}};
 }
 return {create,viewHands,gestures};
})();
