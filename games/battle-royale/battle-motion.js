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
 return {pose,wrap};
})();
