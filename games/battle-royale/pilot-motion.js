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
 function bind(model,group,bone){
  const names=['pelvis','spine_01','spine_02','spine_03','neck_01','Head',''];
  for(const side of ['l','r'])for(const part of ['thigh','calf','foot','ball','upperarm','lowerarm','hand','middle_01','index_01','pinky_01'])names.push(part+'_'+side);
  const bones=names.map(n=>n?bone(n):null),links=[0,1,2,3,4,7,8,9,17,18,19,11,12,13,21,22,23];
  const base=links.map(i=>bones[i].quaternion.clone()),previous=base.map(q=>q.clone());
  const pose=names.map(V),turn=Q(),inv=Q(),axis=V(),dst=V(),local=V(),last=V(),orig=model.position.clone();
  const left=Q(),right=Q();
  let active=false,prior='',elapsed=0,weight=0,down=0,hit=0,hitName='',load=0,wasLow=false,rise=0,back=false,preview='',timer=0;
  const beforeLean=Q(),rollAxis=V();let swimWeight=0,swimTime=0,swimPace=0,swimLift=0;const swimDirs=links.map(V);
  let tilted=false;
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
   swimTime+=dt*(2.3+swimPace*3.0+(o.running?.65:0));
   const w=swimWeight,pace=swimPace,t=swimTime,tilt=pace*.94+.09;
   for(const [j,i] of links.entries()){
    const s=i>=17?-1:1,q=t+s*Math.PI*.5,c=Math.cos(q),a=Math.sin(q);
    let d=swimDirs[j];
    if(i<4)d.set(0,Math.cos(tilt),Math.sin(tilt));
    else if(i===4)d.set(0,.91,.24);
    else if(i===7||i===17)d.set(s*.12,-(1-pace)*.65-.16-.16*a*pace,-pace*.92);
    else if(i===8||i===18)d.set(s*.06,-(1-pace)*.85-.12-.24*c*pace,-pace*.91);
    else if(i===9||i===19)d.set(s*.05,-.24-.11*c,-.94);
    else if(i===11||i===21)d.set(s*(.61+.22*c),-.48+.37*a*pace,.22+.63*c*pace);
    else if(i===12||i===22)d.set(s*(.28+.20*c),-.55-.20*a,.33+.50*c*pace);
    else d.set(s*.06,-.36,.77);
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
   if(test!==preview){preview=test;timer=0;weight=0;prior='';hit=rise=load=0}
   timer+=dt;hit=Math.max(0,hit-dt);rise=Math.max(0,rise-dt);
   if(wasLow&&!o.prone&&o.grounded&&!seated)rise=.57;
   wasLow=!!o.prone;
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
    else if(o.prone||rise>0){key=o.moving&&!rise?'crawl':'prone';low=true;reach=rise?ss(rise,0,.57):1}
    else if(o.punch>0){key=o.punchSide===1?'Punch_cross_right_2':'Punch_jab_left_2';phase=1-o.punch/.32}
    else if(o.pickup>.01){key='Action_pick_up_from_a_table';phase=.54*o.pickup}
    else if(o.emote==='dance')key='Action_dance';
    else if(o.grounded!==false){
     if(o.crouch)key=o.moving?back?'Reference_crouch_back':'Walk_crouched_forwards':'Idle_crouching';
     else if(o.moving&&back)key='Reference_walk_back';
     else if(o.moving&&!o.running&&o.weapon)key='Reference_swat_walk';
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
   if(key==='crawl'||key==='prone'){low=true;if(test!=='rise'&&!rise)reach=1}
   const vault=key==='vault';
   const clip=bank[vault?'Jump_in_the_air':low?'Idle_crouching':key]||bank.Idle_relaxed;
   if(phase<0)phase=(elapsed*30/(clip.length-1))%1;
   const t=clamp(phase,0,1)*(clip.length-1),a=clip[Math.floor(t)],b=clip[Math.ceil(t)];
   for(let i=0;i<27;i++)pose[i].fromArray(a,i*3).lerp(dst.fromArray(b,i*3),t%1).multiplyScalar(.001);
   let height=pose[0].y*.985-.90;
   if(key==='Move_climb_up_1_m'||vault)height=-.22*Math.sin(Math.PI*phase);
   if(key==='Action_pick_up_from_a_table'){const bend=Math.sin(phase*Math.PI);height-=bend*.26;pose[3].z+=bend*.23;pose[23].y-=bend*.43;pose[23].z+=bend*.12}
   if(low){
    const wave=key==='crawl'?Math.sin(elapsed*7):0;
    height=-.73+.018*Math.abs(wave);
    for(let i=0;i<5;i++)pose[i+1].copy(pose[i]).add(dst.set(0,i===4?.12:.018,i===4?.035:.15));
    for(const i of [7,17]){
     const sign=i===7?1:-1,s=wave*sign;
     pose[i+1].copy(pose[i]).add(dst.set(sign*(.065+.105*Math.max(0,s)),-.08,-.39+.10*s));
     pose[i+2].copy(pose[i+1]).add(dst.set(-sign*.035,.015,-.42));
     pose[i+3].copy(pose[i+2]).add(dst.set(0,-.035,-.125));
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
   if(key.includes("crouch")||low||dead||key==="Death_fall_backwards"){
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
  return {reset,update,lean,impact,get action(){return weight?prior:null}};
 }
 return {bind,titles};
})();
