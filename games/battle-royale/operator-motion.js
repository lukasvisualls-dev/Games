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
  function reach(side,sign,target,low){
   const r=rig[side],shoulder=pos(r.upper),l=r.fore.position.length(),m=r.hand.position.length();
   const dir=target.clone().sub(shoulder),d=limit(dir.length(),Math.abs(l-m)+.001,l+m-.0002);dir.normalize();
   const v=V((.28+1.09*low)*sign,-.87,-.92+.91*low).projectOnPlane(dir);
   if(v.lengthSq()<.00001)v.set(sign,0,0).projectOnPlane(dir);
   const x=(l*l-m*m+d*d)/(2*d),joint=shoulder.clone().addScaledVector(dir,x);
   const radius=Math.sqrt(Math.max(0,l*l-x*x));
   v.normalize();
   if(low>.5&&!view&&radius>.001){
    // A prone elbow moves on the IK circle, never through the receiving plane.
    const up=V(0,1,0).projectOnPlane(dir),height=up.length();
    if(height>.001){
     const dy=limit(((data.sex==='female'?.044:.061)-joint.y)/(radius*height),-1,1);
     up.normalize();
     const support=up.clone().cross(dir).multiplyScalar(sign*Math.sqrt(1-dy*dy)).addScaledVector(up,dy);
     v.lerp(support,T.MathUtils.smoothstep(low,.50,.95)).normalize();
    }
   }
   joint.addScaledVector(v,radius);
   orient(r.upper,r.fore,joint);orient(r.fore,r.hand,shoulder.addScaledVector(dir,d));
   r.hand.quaternion.identity();
   return dir.multiplyScalar(d).add(pos(r.upper)).sub(joint).normalize();
  }
  function pointPalm(side,direction){
   const palm=fingers[side][2][0].bone.position.clone().normalize();
   setWorld(rig[side].hand,Q().setFromUnitVectors(palm,direction.normalize()));
  }
  // Align both segments using the same roll. Pointing only the hand at a
  // world direction would twist the wrist when the elbow changes angle.
  function alignWrist(side,axis,normal,aim=axis,direct=false){
   const {palm,inward,forearm}=a.palms[side],r=rig[side];
   const direction=aim.normalize();
   const desired=normal.projectOnPlane(direction);
   if(desired.lengthSq()<1e-6)return;
   const swing=Q().setFromUnitVectors(palm,direction);
   const from=inward.clone().applyQuaternion(swing);
   const roll=Math.atan2(direction.dot(from.clone().cross(desired)),from.dot(desired));
   const q=swing.premultiply(Q().setFromAxisAngle(direction,roll));
   const fore=Q().setFromUnitVectors(direction,axis).multiply(q).multiply(Q().setFromUnitVectors(forearm,palm));
   if(direct){r.fore.quaternion.copy(fore);r.hand.quaternion.copy(fore.invert().multiply(q));}
   else{setWorld(r.fore,fore);setWorld(r.hand,q);}
  }
  function digits(side,value,dt,lock){
   const factor=dt&&!lock?1-Math.exp(-dt*29):1;
   for(let i=0;i<5;i++){
    const target=limit(Array.isArray(value)?value[i]:value,0,1);
    const amount=curl[side][i]+=(target-curl[side][i])*factor;
    fingers[side][i].forEach(({bone,folded},j)=>{
     // Proximal joints lead. The thumb folds over the fingers last.
     const flex=amount*(1+(1-amount)*(i===0?-.32:.22-.19*j));
     bone.quaternion.identity().slerp(folded,flex);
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
  function updateTwists(){
   for(const t of twists){
    const q=t.end.quaternion,axis=t.axis,dot=q.x*axis.x+q.y*axis.y+q.z*axis.z;
    // q and -q must yield the same twist when passing between poses.
    const angle=2*Math.atan2(q.w<0?-dot:dot,Math.abs(q.w));
    t.roll.quaternion.setFromAxisAngle(axis,limit(angle,-1.14,1.14)*.45);
   }
  }
  function animate(opt={}){
   if(typeof poseBandage==="function")poseBandage(rig.L,opt.cast,false);
   const {moving=false,running=false,grounded=true,phase='playing',crouch=false,prone=false,swimming=false,seated=false,weapon=false,heldKind=null,guard=false,emote=null,detail=true}=opt;
   const dt=limit(opt.dt??0,0,.1),pitch=limit(opt.pitch||0,-1.13,1.23);
   time+=dt;
   state.stroke=(state.stroke||0)+dt*(moving?running?5.95:4.42:2.05);
   const lerp=(k,v,speed=15)=>state[k]=T.MathUtils.lerp(state[k]??0,Number(v),dt?1-Math.exp(-dt*speed):1);
   const chute=phase==='glider'||phase==='parachute',dive=phase==='freefall',flown=chute||dive;
   const stand=!flown&&!swimming&&!seated;
   const walk=lerp('walk',moving&&stand&&grounded),run=lerp('run',moving&&running&&grounded&&stand&&!crouch&&!prone),duck=lerp('duck',stand&&crouch&&!prone);
   const low=opt.poseLow??lerp('prone',prone&&stand,10),air=lerp('air',stand&&!grounded);
   if(stand&&grounded&&wasFalling)impact=0;
   wasFalling=!grounded||flown;impact+=dt;
   const landing=impact<.29?Math.sin(impact*Math.PI/.29):0;
   if(!moving&&walk<.001)gait=0;
   else gait=(gait+dt*(7.54+run*3.66-duck*1.85-low*2.9))%(2*Math.PI);
   // Visual direction from real movement in the actor's frame (including
   // backward and diagonal steps). Never write to the collision capsule.
   const dx=group.position.x-(state.x??group.position.x),dz=group.position.z-(state.z??group.position.z);
   state.x=group.position.x;state.z=group.position.z;
   const dist=Math.hypot(dx,dz),yaw=group.rotation.y;
   const directed=moving&&stand&&dist>.00001&&dist<2&&dt>0;
   const sideStep=lerp('side',directed?(dx*Math.cos(yaw)-dz*Math.sin(yaw))/dist:0,18);
   if(state.forward===undefined)state.forward=1;
   const forward=lerp('forward',directed?(dx*Math.sin(yaw)+dz*Math.cos(yaw))/dist:1,18);
   const wave=Math.sin(gait)*walk;
   a.uniforms.effort.value=run;
   const motion=gestures.includes(emote)?emote:null;
   if(lastEmote!==motion){lastEmote=motion;gestureTime=0;}
   gestureTime+=dt;
   const u=gestureTime,signal=motion==='signal',palm=motion==='halt',rally=motion==='rally',flex=motion==='flex';
   const gesture=motion&&stand&&grounded&&!moving&&!guard;
   const pulse=.5-.5*Math.cos(2*Math.PI*u/1.28);
   const breathe=Math.sin(time*1.95),squat=duck*.267+landing*.136;
   const guardBlend=lerp('guard',guard,26);
   const elapsed=1-limit((opt.punch||0)/.32,0,1);
   const strike=guard?T.MathUtils.smoothstep(elapsed,0,.425)*(1-T.MathUtils.smoothstep(elapsed,.50,1)):0;
   const swivel=strike*(opt.punchSide===1?1:-1);
   by.Pelvis.position.copy(idle);
   by.Pelvis.position.y+=-squat+walk*(.014+.015*run)*Math.cos(2*gait)-.045*air;
   by.Pelvis.position.x+=.026*Math.cos(gait)*walk+.006*breathe*(1-walk);
   by.Pelvis.position.z+=-.128*duck-.053*landing;
   by.Pelvis.rotation.set(low*1.47+(swimming?(moving?1.27:.51)+(opt.swimPitch||0):0),-.105*wave*forward+.13*swivel+.12*sideStep,.038*walk*Math.cos(gait)-.08*sideStep+(swimming?.16*Math.sin(state.stroke):0));
   if(low||swimming)by.Pelvis.position.y=T.MathUtils.lerp(by.Pelvis.position.y,swimming?.58:(data.sex==='female'?.114:.158),swimming?1:low);
   if(seated)by.Pelvis.position.y=.80;
   const lean=.038+.24*run+.305*duck+.178*landing+.05*walk+.16*air+.064*guardBlend;
   by.Lumbar.rotation.set(lean*.16,.026*wave,-.009*wave);
   by.Spine.rotation.set(lean*.28,.039*wave,-.013*wave);
   by.Spine1.rotation.set(lean*.27+.012*breathe,.079*wave+.13*swivel,0);
   by.Spine2.rotation.set(lean*.29-.15*pitch-.18*low,.051*wave+.11*swivel,gesture&&motion==='dance'?.123*Math.sin(5*u):-.02*wave);
   by.Neck.rotation.x=-.16*lean-.08*pitch;
   by.Nape.rotation.x=-.11*lean-.06*pitch;
   rig.head.rotation.set(-.6*lean-.42*pitch-.68*low+(dive?.11:0),-.065*wave+.033*Math.sin(time*1.11)-.27*swivel,-.017*wave);
   for(const [side,sign] of sides){
    const r=rig[side],cycle=gait+(sign<0?Math.PI:0);
    const step=Math.sin(cycle),liftFoot=Math.max(0,Math.cos(cycle));
    // Keep the shoulder below the near plane of the first-person camera,
    // including during follow-through. A world-space pose can expose a cut edge.
    if(view){
     const rest=points[side+' UpperArm'];
     r.upper.position.copy(rest).sub(points[side+' Clavicle']);
     r.upper.position.x+=sign*.034;
     r.upper.position.y-=.069*guardBlend;
     r.upper.position.z-=.052*guardBlend;
    }
    r.clavicle.rotation.set(.012*breathe,view?0:-sign*(.15*guardBlend+.17*Math.max(0,-sign*swivel)),sign*(.019*breathe+.072*guardBlend+.055*run*step));
    let knee=.054+walk*(.15+.18*run+(.515+.52*run)*liftFoot**1.6)+1.49*duck+.98*landing;
    let hip=-.026-step*walk*(.33+.243*run)*(1-duck*.53)-.125*walk-.875*duck-.52*landing;
    let toe=liftFoot*.4*walk+run*Math.max(0,-step)*.38;
    if(air){const high=sign*Math.tanh((opt.vy||0)*.38);hip-=air*(.51+.367*high);knee+=air*(.76+.254*high);}
    if(chute){const sway=Math.sin(time*2.15+sign*.62);hip=-.36+.11*sign+.095*sway-(opt.airMoving?.12:0);knee=.64+.115*sign+.094*Math.sin(time*2.15+sign*.62-.6);}
    if(dive){hip=.065+.08*sign*Math.sin(time*2.8); knee=(opt.airBoost?.095:.33)+Math.sin(time*3.3+sign)*.055;}
    if(seated){hip=-1.38;knee=1.44;}
    if(low>0){hip=T.MathUtils.lerp(hip,.029-.048*wave*sign,low);knee=T.MathUtils.lerp(knee,.128+Math.max(0,sign*wave)*.27,low);}
    if(swimming){hip=.235*sign*Math.sin(state.stroke*2);knee=.27+.205*Math.cos(state.stroke*2)*sign;}
    r.thigh.rotation.set(hip,0,sign*(.033+.145*duck+(.117+.23*Math.max(0,step)*walk)*low));
    r.calf.rotation.x=knee;
    r.foot.rotation.set(-hip-knee+toe+air*.49+low*.11,sign*low*.52,-sign*.033);
    r.toe.rotation.x=-toe*.61;
   }
   // Solve both ankles against one floor. Lower the pelvis only as far
   // as the shorter available reach requires. Swing alternates with stance.
   if(stand&&grounded&&low<.68&&!view){
    const blend=(1-T.MathUtils.smoothstep(low,0,.68))*(1-air);
    const legs=[];
    let sink=0;
    for(const [side,sign] of sides){
     const r=rig[side],root=pos(r.thigh),rest=points[side+' Foot'];
     const front=sign*Math.sin(gait),swing=Math.max(0,sign*Math.cos(gait));
     const stride=walk*(.31+.162*run-.167*duck);
     const pitchFoot=walk*((.19+.49*run)*swing-.21*Math.max(0,front)**4)*(1-.66*duck);
     const lift=swing**1.55*walk*(.098+.14*run-.04*duck);
     const ankle=V(rest.x+sign*(.009+.048*duck)+front*Math.min(.113,stride*.49)*sideStep,
      rest.y+lift+Math.max(.127*Math.sin(pitchFoot),-.074*Math.sin(pitchFoot)),
      rest.z+front*stride*forward-.048*run);
     const l=r.calf.position.length(),m=r.foot.position.length(),max=l+m-.002;
     const drop=Math.sqrt(Math.max(0,max*max-(root.x-ankle.x)**2-(root.z-ankle.z)**2));
     sink=Math.max(sink,root.y-ankle.y-drop);
     legs.push({r,sign,ankle,pitchFoot,l,m});
    }
    by.Pelvis.position.y-=sink*blend;
    for(const {r,sign,ankle,pitchFoot,l,m} of legs){
     const root=pos(r.thigh),d=ankle.clone().sub(root),len=limit(d.length(),Math.abs(l-m)+.001,l+m-.0001);
     d.normalize();
     const pole=V(sign*(.105+.23*duck)+.22*sideStep,0,1).projectOnPlane(d).normalize();
     const projection=(l*l-m*m+len*len)/(2*len);
     const knee=root.addScaledVector(d,projection).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-projection*projection)));
     const old=[r.thigh,r.calf,r.foot].map(b=>b.quaternion.clone());
     orient(r.thigh,r.calf,knee);orient(r.calf,r.foot,ankle);
     setWorld(r.foot,Q().setFromEuler(new T.Euler(pitchFoot,.06*sign+.10*sideStep,0)));
     [r.thigh,r.calf,r.foot].forEach((b,i)=>b.quaternion.slerp(old[i],1-blend));
     r.toe.rotation.x=-Math.max(0,pitchFoot)*.64;
    }
   }
   const chest=pos(rig.spine),y=chest.y,z=chest.z;
   const reload=opt.reload>0?Math.sin(Math.PI*limit(opt.reload/1.3,0,1)):0;
   const heal=heldKind==='heal',grenade=heldKind==='grenade';
   for(const [side,sign] of sides){
    const right=sign<0,step=sign*wave*forward;
    let target=V(sign*(.263+.028*run),y-.394+.186*run+.086*duck+.105*Math.max(0,-step)+.008*breathe,z+.072-step*(.194+.125*run)+.067*run+.129*duck);
    let grip=[.12,.21,.26,.29,.35].map((v,i)=>v+.28*run+.052*step+.035*Math.sin(time*1.82+i*.27));
    let dir=null;
    if(view){
     target=V(sign*.233,1.306-.023*step+.005*breathe,.41-.04*step);
     grip=[.16,.11,.135,.166,.22].map(v=>v+.35*run);
    }
    if(air>.001&&!weapon&&!heldKind&&!guard){
     const rise=Math.tanh((opt.vy||0)*.38);
     target.lerp(V(sign*(.29-.037*rise),y-.22+.085*rise+.06*sign,z+.16+.153*sign*rise),air);
    }
    if(swimming){
     const stroke=state.stroke+sign*Math.PI*.5;
     const sweep=Math.sin(stroke),drive=Math.cos(stroke);
     target=V(sign*(.264+.14*Math.abs(sweep)),y-.037-(moving?.248:.08)*sweep,z+.082+(moving?.49:.184)*drive);
     dir=V(sign*.14,-.36-.46*drive,.85);grip=.085;
    }else if(chute){target=V(sign*.23/scale,1.73/scale-.065+.012*Math.sin(time*2.15+sign),.095/scale);grip=.91;dir=V(0,1,.16);}
    else if(dive){const back=opt.airBoost?.85:opt.airMoving?.63:.04;target=V(sign*(.65-.3*back),y-.35*back,z-.18-.21*back+.054*Math.sin(time*3.1+sign));grip=.075;}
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
     const lead=right?0:1;
     target=view?V(sign*(.168-.094*k),1.412+.008*breathe+.060*k+.012*lead,.263+.032*lead+.17*k):
      V(sign*(.145-.093*k),y+.185+.039*lead-.04*k+.008*breathe,z+.205+.054*lead+.518*k);
     grip=1;
    }else if(heal){
     const h=opt.cast,t=h?limit(1-h.left/(h.total||h.item.castTime),0,1):0;
     const apply=Math.sin(t*Math.PI),wrap=h?.item?.id==='bandagem',bottle=h?.item?.stat==='shield';
     const arc=t*4*Math.PI;
     target=right?V(-.19+.23*apply,y-.19+apply*(bottle?.43:wrap?.05+.097*Math.cos(arc):.14),z+.34+(wrap?.105*Math.sin(arc):bottle?-.16*apply:0)):
      wrap?V(-.089,y-.074,z+.317):V(.018,y-.135,z+.44);
     grip=right?.67:.24;
    }
    else if(grenade&&right){target=V(-.305,y+.085,z+.321);grip=[.66,.51,.55,.59,.62];}
    else if(weapon){
     const aim=view?0:pitch;
     target=opt.lobbyPose?V(right?-.176:.224,y-(right?.068:.191),z+.269):
      V(right?-.156:.038+.105*reload,y+.068+aim*(right?.226:.346)-(right?.034:.021+reload*.265)-run*.098,z+(right?.356:.596-reload*.218)-.078*run);
     if(gunMount.children[0]?.userData.melee&&!view&&!opt.lobbyPose){
      const phase=Math.sin(Math.PI*limit((opt.swing||0)/.36,0,1));
      target=right?V(-.239+.26*phase,y+.015+.074*phase,z+.316+.31*phase):V(.22,y-.059,z+.249);
     }
     if(view)target=right?V(-.267,1.254,.489):V(-.169,1.231-reload*.14,.696-.156*reload);
     grip=right?[.78,.36,.93,.95,.95]:[.63,.77,.78,.8,.82].map(v=>v*(1-.86*reload));
     dir=right?V(.095,.96,.15):V(-.38,.28,1);
    }else if(low>.2){
     target=view?V(sign*.206,1.339+.025*step,.407+.068*step):
      V(sign*.224,.059+.061*Math.max(0,step),z+.386+.102*step);
     grip=.022;
    }else if(air){target.x+=sign*.143*air;target.y+=.175*air;grip=.11;}
    if(opt.cross)grip=right?[.18,.16,.19,.21,.24]:[.15,.10,.12,.15,.19];
    if(opt.ledge)grip=.32*opt.ledge.weight;
    if(!state[side])state[side]=target.clone();
    state[side].lerp(target,dt&&opt.cast?.item?.id!=="bandagem"?1-Math.exp(-dt*(strike?39:21)):1);
    const axis=reach(side,sign,state[side],low);
    if(guard){
     const k=opt.punchSide===(right?1:2)?strike:0;
     alignWrist(side,axis,V(-sign*(.72-.57*k),-1,-.05*(1-k)));
    }else if(grenade&&right)alignWrist(side,axis,V(1,.1,0),V(.05,.54,1));
    else if(dir)pointPalm(side,dir);
    else if(!gesture&&!swimming&&!seated&&!dive&&!heal&&!grenade){
     if(low>.2&&!view)alignWrist(side,axis,V(0,-1,0),V(-sign*.19,.071,1));
     else alignWrist(side,axis,V(-sign,view?-.75:-.24,view?-.08:.19));
    }
    digits(side,grip,dt,guard&&strike>0);
   }
   // Fit the roll relative to the solved forearm, including sleeves and body scale.
   let gauze=null;
   if(heal&&opt.cast?.item?.id==='bandagem'&&!view){
    const t=limit(1-opt.cast.left/(opt.cast.total||opt.cast.item.castTime),0,1);
    const L=rig.L,e=pos(L.fore),axis=pos(L.hand).sub(e),length=axis.length();
    const middle=e.addScaledVector(axis,.455+.37*t);
    axis.normalize();
    const radial=V(0,1,0).projectOnPlane(axis).normalize().applyAxisAngle(axis,t*4*Math.PI);
    const wrist=middle.clone().addScaledVector(radial,.129).addScaledVector(axis,.072);
    const right=reach('R',-1,wrist,low);
    gauze=middle.addScaledVector(radial,length*.221+.044/scale);
    alignWrist('R',right,radial.clone().negate(),axis.clone().negate());
   }
   updateTwists();
   if(!view){
    face(dt,run,wave,air+Number(dive),landing,detail);
    const palm=s=>pos(rig[s].hand).lerp(pos(fingers[s][2][0].bone),.62);
    const center=gauze||palm('R');if(heal&&!gauze)center.add(V(0,.016,.022));
    if(grenade)center.addScaledVector(a.palms.R.inward.clone().applyQuaternion(orientation(rig.R.hand)),.034);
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
     const socket=prop.userData.heldMotion?.socket;
     const front=prop.getObjectByName('FZ_support');
     if(weapon&&front&&!prop.userData.melee&&!opt.reload&&!opt.lobbyPose&&!seated&&!swimming&&!flown&&!gesture){
      const goal=front.position.clone().applyMatrix4(prop.matrix).applyQuaternion(gunMount.quaternion)
       .add(gunMount.position).divideScalar(scale).add(V(.039,-.064,-.066));
      const axis=reach('L',1,goal,low);
      alignWrist('L',axis,V(-1,.27,.22),V(-.34,.54,1));
      updateTwists();
     }
     if(weapon&&socket&&opt.reload>0&&!seated&&!swimming&&!flown&&!gesture){
      const p=limit(1-opt.reload/1.3,0,1),smooth=T.MathUtils.smoothstep;
      const weight=smooth(p,.02,.20)*(1-smooth(p,.8,.99));
      const goal=socket.clone().applyMatrix4(prop.matrix).applyQuaternion(gunMount.quaternion)
       .add(gunMount.position).divideScalar(scale).add(V(.046,-.046,-.067));
      const axis=reach('L',1,pos(rig.L.hand).lerp(goal,weight),low);
      alignWrist('L',axis,V(-1,.15,.18),V(-.29,.48,1));
      digits('L',[.7,.63,.68,.74,.77].map(v=>v*weight+(1-weight)*.64),dt,true);
      updateTwists();
     }
    }
   }
   group.updateMatrixWorld(true);
   result.animationState=swimming?'swim':seated?'seated':flown?phase:guard?(strike?'punch':'guard'):gesture?motion:prone?(moving?'prone-crawl':'prone'):!grounded?(opt.vy>0?'jump':'fall'):crouch?(moving?'crouch-walk':'crouch'):moving?(running?'run':'walk'):weapon?'aim':'idle';
  }
  // First person is posed in metres in the camera frame. Position the hidden
  // elbow from the wrist and a constant bind length. No animated scaling.
  function viewPose(sockets,dt,cast){
   if(typeof poseBandage==='function')poseBandage(rig.L,cast,true);
   for(const [side,sign] of sides){
    const r=rig[side],socket=sockets[side];
    const turn=v=>V(-v.x,v.y,-v.z);
    const axis=turn(socket.axis).normalize(),foreLen=r.hand.position.length();
    const elbow=turn(socket.wrist).add(V(0,1.54,0)).addScaledVector(axis,-foreLen);
    r.fore.position.copy(elbow).sub(points[side+' UpperArm']);
    alignWrist(side,axis,turn(socket.normal),turn(socket.facing),true);
    digits(side,socket.curl,dt,socket.lock);
    if(socket.spread)for(let i=1;i<=4;i++){
     const b=fingers[side][i][0].bone;
     b.quaternion.premultiply(Q().setFromAxisAngle(a.palms[side].inward,
       sign*[0,.119,.034,-.037,-.137][i]*socket.spread));
    }
   }
   updateTwists();
  }
  const result={group,model,gunMount,rig,characterId:id,anatomical:true,bakedArmor:false,bones,deformationBones:bones,fingerBones:fingers,nativeClips:[],mats:a.mats,
   source:data.name,surfaces:meshes,...gear,setHelmet,setCosmetics,animate,updateTwists,
   legL:rig.L.thigh,legR:rig.R.thigh,armL:rig.L.upper,armR:rig.R.upper,
   setWeather(rain,effort){
    a.uniforms.wetness.value=limit(rain||0,0,1);
    a.uniforms.effort.value=limit(effort||0,0,1);
   }};
  setCosmetics(OperatorKit.defaults(id));
  if(!view&&OperatorKit.variants[id]){
   return KinemIQ.bind(result,{by,points,scale,pos,orient,setWorld,reach,alignWrist,digits,
    faceStep(dt,run,wave,air,land){time+=dt;face(dt,run,wave,air,land,true);}});
  }
  if(view)result.viewPose=viewPose;
  else animate();
  return result;
 }
 return {create,gestures};
})();
