/* Costa Boreal • layout and construction kit. The collision, stairs, loot and
 * render batches are all emitted by the same seeded plan on both peers. */
function buildCoastDistricts(env){
 const {towns,roads,random,roadDistance,piece,solid,prop,cottage,tree,wall,oak,tile,trim,slate,
   mats,wedge,mtx,doors,houses,details,lootSpots,streams,assets,invalidate}=env;
 const ground=arenaMeshHeight, S=[-1,1], flat=(x,z,w,d)=>{
  const y=ground(x,z);
  if(y<(env.theme?.minBuild??4))return false;
  for(const dx of [-w,0,w])for(const dz of [-d,0,d])if(Math.abs(ground(x+dx,z+dz)-y)>.21)return false;
  return true;
 };
 const grid=new Map(),districts=[],buildings=[],containers=[],stations=[],gardens=[],lanes=[],animations=new Set();
 function cell(x,z){return Math.floor(x/24)+4096*Math.floor(z/24);}
 function reserve(x,z,w,d){
  const box={x,z,w,d};
  for(let i=Math.floor((x-w)/24);i<=Math.floor((x+w)/24);i++)for(let j=Math.floor((z-d)/24);j<=Math.floor((z+d)/24);j++){
   const k=i+j*4096;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(box);
  }
 }
 function occupied(x,z){return grid.get(cell(x,z))?.some(b=>Math.abs(x-b.x)<b.w&&Math.abs(z-b.z)<b.d);}
 if(!env.theme){reserve(-2100,-1750,35,28);reserve(-1300,-236,9,14);}
 if(game?.training)for(const z of [CAMP_NORTH,CAMP_SOUTH])reserve(0,z,140,100);
 function rural(w,d,nearRoad=false){
  for(let i=0;i<40000;i++){
   const x=Math.round(random()*6500-3250),z=Math.round(random()*6170-3050);
   const gap=roadDistance(x,z);
   if(gap<19||nearRoad&&gap>125||towns.some(c=>Math.hypot(c.x-x,c.z-z)<195)||!flat(x,z,w,d))continue;
   if([-w,0,w].some(a=>[-d,0,d].some(b=>occupied(x+a,z+b))))continue;
   reserve(x,z,w+3,d+3);return {x,z,y:ground(x,z),f:1};
  }
  throw Error('Não foi possível assentar o lote rural');
 }
 // Each city gets its own mix and frontage. Keep through streets and the
 // intersection at the bus route clear, including both sides of bridges.
 for(const c of env.theme?[]:towns){
  const slots=[],idx=c.id;
  for(let row=-2;row<=2;row++){
   const z0=c.z+row*47;
   for(const f of S)for(let col=-5;col<=5;col++){
    const x=c.x+col*20+Math.round(random()*2-1),z=z0-f*(11+random()*1.6);
    if(col===0||roadDistance(x,z)<18||Math.hypot(x-c.x,z-c.z)>126||!flat(x,z,8,9))continue;
    slots.push({x,z,y:ground(x,z),f,row,col,city:idx,rank:Math.hypot(x-c.x,z-c.z)*.002+random()});
   }
  }
  slots.sort((a,b)=>a.rank-b.rank);
  const fuel=slots.splice(slots.findIndex(s=>Math.abs(s.col)>1),1)[0];
  stations.push(fuel);reserve(fuel.x,fuel.z,10,11);
  districts.push({c,slots,used:[],weight:({town:1.65,harbor:1.24,village:.82,factory:1.16,observatory:.64})[c.type]||1});
 }
 function place(kind,n,prefer=()=>1,max=Infinity){
  for(let i=0;i<n;i++){
   let dest=null,min=Infinity;
   for(const d of districts){
    const same=d.used.filter(s=>s.kind===kind).length;
    if(!d.slots.length||same>=max)continue;
    const score=(d.used.length+same+random())/(prefer(d.c)*d.weight);
    if(score<min){dest=d;min=score;}
   }
   if(!dest)throw Error('Faltam lotes para '+kind+' '+i);
   const site=dest.slots.shift();
   Object.assign(site,{kind,serial:i});dest.used.push(site);reserve(site.x,site.z,9.1,9.8);
  }
 }
 const industrial=c=>['factory','harbor','shipyard','dockyard'].includes(c.type)?5:1;
 const civic=c=>c.type==='town'?3:1;
 if(!env.theme){
 place('church',12,()=>1,1);place('ruin',8,()=>1,1);
 place('school',10,civic,1);place('clinic',8,civic,1);
 place('factory',20,industrial);place('apartments',60,civic);
 place('workshop',30,industrial);place('shop',80,civic);place('warehouse',80,industrial);
 place('house',850);
 for(const d of districts){
  const n=d.c.type==='village'?12:6;
  for(const site of d.slots.splice(0,n)){
   Object.assign(site,{kind:'house',serial:850+site.city*128+d.used.length});d.used.push(site);reserve(site.x,site.z,9.1,9.8);
  }
 }
 }
 const residential=[],special=[];
 for(const {c,used} of districts){
  addBattleLocationLabel(env.scene,c.name,c.x,c.z,21);
  for(const s of used)(s.kind==='house'?residential:special).push(s);
  // Local access streets, pavements and verges at the urban grade.
  for(let row=-2;row<=2;row++){
   const lots=used.filter(s=>s.row===row).concat(stations.filter(s=>s.city===c.id&&s.row===row));
   if(!lots.length)continue;
   const a=Math.min(c.x,...lots.map(s=>s.x))-6,b=Math.max(c.x,...lots.map(s=>s.x))+6;
   lanes.push({a,b,z:c.z+row*47});
   for(let X=a;X<b;X+=3){
    const x=X+1.5,z=c.z+row*47;
    if(roadDistance(x,z)<4||Math.abs(ground(x,z)-7)>.02)continue;
    piece(mats[6],x,7.017,z,3.01,.042,5.4);
    if(c.type!=='village'&&Math.floor((X-a)/3)%2===0)piece(0xe1d8aa,x,7.044,z,2.06,.009,.101);
    if(c.type==='village')for(const side of S)piece(mats[2],x,7.016,z+side*3.76,3,.034,1.4);
    for(const side of S)if(roadDistance(x,z+side*3.1)>7)piece(0x777465,x,7.038,z+side*3.1,2.98,.08,.79);
    reserve(x,z,1.6,4);
   }
  }
  for(let j=-94;j<=94;j+=2){
   const x=c.x,z=c.z+j;if(roadDistance(x,z)<4)continue;
   piece(mats[6],x,7.021,z,5.4,.044,2.01);reserve(x,z,3.6,1.1);
  }
 }
 const tinted=(mat,colors)=>colors.map(hex=>{const m=mat.clone();m.vertexColors=false;m.color.setHex(hex);return m;});
 // Paletas 2.4: 14 rebocos, 12 telhados e 8 madeiras. Antes eram 6/6/4 e as
 // casas de um mesmo povoado saiam quase todas iguais.
 const plaster=tinted(mats[9],[0xc7be9f,0x718b86,0x9b6954,0x89785c,0x70818f,0xaca388,
  0xd4cbb4,0x6d7f6a,0xa8705a,0x8a93a0,0xb9a271,0x5f6b72,0xc2a58b,0x7d8b7e]);
 const roofs=tinted(tile,[0x964736,0x535e69,0x44655a,0x784730,0x37404c,0x586e84,
  0x6b3f33,0x4a5550,0x2f3a44,0x8a5340,0x3f5b55,0x635a4e]);
 const siding=tinted(oak,[0x724138,0x4a6557,0x788086,0x7b674b,0x5c4a3d,0x66756a,0x8d7f6c,0x3f4f58]);
 const rock=tinted(mats[7],[0x857f70])[0];
 const metal=[0x724134,0x3b5963,0x6c7750,0x9d793d,0x424954,0x425748].map(color=>{
  const m=mats[9].clone();m.color.setHex(color);m.metalness=.39;m.roughness=.74;m.normalScale.set(.14,.14);
  m.userData.paintedSteel=true;
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuse,.68);
   `);
  };
  return m;
 });
 function gate(x,y,z,f,span,H,material,side=-1,cargo=false){
  const pivot=x+side*span/2;
  const leaf=piece(material,x,y+H/2,z,span,H,.105);
  const closed=solid(x,y,z,span,H,.14),open=solid(pivot,y,z+f*span/2,.14,H,span,{removed:true});
  const parts=[[leaf,0,0,span,H,.105]],handle=-side*(span*.5-.13);
  const add=(X,Y,Z,w,h,d,m)=>parts.push([piece(m,x+X,y+Y,z+f*Z,w,h,d),X,Z,w,h,d,Y]);
  if(cargo){
   for(const k of S){
    add(.31*k,H/2,.084,.042,H-.13,.044,0x908c7d);
    add(.31*k,.86,.13,.25,.053,.065,slate);
    add(0,H/2+k*.88,.06,span-.07,.09,.04,material);
   }
  }else{
   add(handle,1.07,.091,.19,.065,.11,0xa39879);
   if(H>3){
    for(const k of S){
     add(k*(span/2-.081),H/2,.067,.115,H,.051,trim);
     add(0,H/2+k*(H/2-.092),.073,span-.12,.12,.061,trim);
     add(side*(span/2-.17),H/2+k*.98,.109,.28,.094,.046,slate);
    }
    add(0,H/2,.073,span-.13,.117,.062,trim);
   }
  }
  const visual=env.doorArt&&!cargo&&H<3?env.doorArt(x,y,z,span,H,f<0?Math.PI:0):null;
  if(visual)for(const [s] of parts)s.gone=true;
  const d={x,y,z,f,open:false,angle:0,cargo,set(value){
   if(value===this.open)return;
   if(typeof AudioSys!=='undefined')AudioSys.play(value?'doorOpen':'doorShut',this);
   this.open=value;animations.add(this);invalidate();
  },tick(dt){
   this.angle=Math.min(1,Math.max(0,this.angle+(this.open?1:-1)*dt*4.4));
   const a=this.angle*Math.PI*.5*side*f,C=Math.cos(a),T=Math.sin(a);
   for(const [s,X,Z,w,h,b,Y=H/2] of parts){
    const u=X-side*span/2,v=Z*f;
    s.mat=mtx(pivot+C*u+T*v,y+Y,z-T*u+C*v,w,h,b,0,a);
   }
   if(visual)visual.move(pivot+C*(-side*span/2),z-T*(-side*span/2),a+(f<0?Math.PI:0));
   closed.removed=this.angle>.88;open.removed=this.angle<.12;
   if(this.angle===+this.open)animations.delete(this);
  }};
  registerDestructibleDoor(d,[closed,open],visual?[visual.spot]:parts.map(p=>p[0]),visual?[]:doorDamageMarks(piece,mtx,x,y,z,[leaf,leaf]),invalidate,animations,cargo||H>3?"metal":"wood",cargo?240:H>3?180:100);
  doors.push(d);return d;
 }
 function animate(dt){if(animations.size){for(const d of animations)d.tick(dt);invalidate();}}
 // A single synchronized rolling shutter leaves the entire aisle clear.
 function shutter(x,y,z,span,H,raised){
  const barrier=solid(x,y,z,span,H,.15,{removed:raised});
  const slats=[];
  for(let j=0;j<12;j++)slats.push(piece(j===0?trim:metal[1],x,y+(j+.5)*H/12,z,span,H/12-.008,.135));
  const d={x,y,z,garage:span/2,open:raised,angle:+raised,set(value){
   if(value===this.open)return;
   this.open=value;barrier.removed=value;animations.add(this);invalidate();
   AudioSys.play(value?'doorOpen':'doorShut',this);
  },tick(dt){
   this.angle=Math.max(0,Math.min(1,this.angle+(this.open?1:-1)*dt*1.6));
   const h=Math.max(.025,H*(1-this.angle));
   slats.forEach((s,j)=>s.mat=mtx(x,y+H-h+(j+.5)*h/12,z,span,h*.082,.135));
   if(this.angle===+this.open)animations.delete(this);
  }};
  d.tick(0);registerDestructibleDoor(d,[barrier],slats,doorDamageMarks(piece,mtx,x,y,z,[slats[4],slats[8]]),invalidate,animations,"metal",240);doors.push(d);return d;
 }
 const counts={};
 function building(site){if(!site.custom&&CostaStudio.omit(site))return;
  const {x,z,f,kind,serial:i,city=0}=site;
  const y=site.y+.19,t=(i+city*7)%24,home=kind==='house'||kind==='cabin',barn=kind==='barn',
   hall=barn||['warehouse','factory','workshop'].includes(kind),church=['church','ruin'].includes(kind),
   ruined=kind==='ruin',tower=kind==='apartments',school=kind==='school',clinic=kind==='clinic',
   roofAccess=tower||school||clinic,up=home?(t%6===4?3:t%6>=2?2:1):tower?2+i%3:school||clinic?2:1;
  const w=hall?7.6:roofAccess?7.2:church?5:home?5.5+(t%4)*.57:5.8,d=hall?7.3:roofAccess?6.55:church?6.6:5.1;
  const h=hall?5.6:church?5:3.2,H=up*h,front=z+f*d,style=(t+3*city)%6;
  const skin=church?rock:barn||kind==='cabin'?siding[(t*3+city)%siding.length]:hall?metal[style]:(env.fachadas||plaster)[(Math.imul(i*31+t*7+city*13+5,0x9E3779B1)>>>16)%(env.fachadas||plaster).length];
  const roof=roofs[(city*2+t*7+i*3)%roofs.length],frame=siding[(city+t*5)%siding.length];
  const siteInfo={x,y,z,kind,city,model:t,storeys:up,width:2*w,depth:2*d,height:H+(roofAccess?1:2),f,porch:t%2?'varanda':'alpendre',roofAccess};
  buildings.push(siteInfo);if(home)houses.push(siteInfo);
  const doorPoint={x,y,z:front,f};
  function draw(m,X,Y,Z,W,B,D,rx=0,rz=0){return piece(m,x+X,y+Y,z+f*Z,W,B,D,f*rx,0,rz);}
  function panel(m,X,Y,Z,W,B,D,supportOnly=false){
   draw(m,X,Y+B/2,Z,W,B,D);
   return solid(x+X,y+Y,z+f*Z,W,B,D,{supportOnly,botDoor:doorPoint,arcadeMaterial:m===oak||siding.includes(m)?"wood":metal.includes(m)?"metal":"stone"});
  }
  panel(rock,0,-.52,0,w*2+.24,.52,d*2+.24,true);
  draw(oak,0,.004,0,w*2,.018,d*2);
  const opening=hall?5.8:1.62;
  const entry=hall?4.05:2.42;
  if(hall){
   siteInfo.door=shutter(x,y,front,opening,entry,false);
  }else siteInfo.door=gate(x,y,front,f,opening,entry,frame);
  for(const side of S){
   draw(trim,side*(opening/2+.057),entry/2,d,.112,entry,.35);
   for(const sign of S)draw(frame,w*side,H/2,sign*d,.34,H+.1,.34);
   if(roofAccess||home){
    // Side windows open onto the first room. Keep a solid stair wall.
    if(side>0&&up>1)panel(skin,side*w,0,0,.23,H,d*2);
    else{
     const mid=1.85;
     for(const sign of S){
      const edge=mid+sign*1.02;
      panel(skin,side*w,0,(sign*d+edge)*.5,.23,H,Math.abs(sign*d-edge));
      draw(frame,side*w,H*.5,edge,.32,H,.11);
     }
     for(let k=0;k<up;k++){
      if(tower&&side<0){
       panel(skin,side*w,k*h+2.42,mid,.23,h-2.42,2.04);
       draw(0xffb025,side*w,k*h+.025,mid,.32,.05,2.04);continue;
      }
      panel(skin,side*w,k*h,mid,.23,1.06,2.04);
      panel(skin,side*w,k*h+2.42,mid,.23,h-2.42,2.04);
      draw(trim,side*w,k*h+1.03,mid,.43,.123,2.34);
      if(env.windowArt)env.windowArt(x+side*w,y+k*h+1.06,z+f*mid,2.04,1.36,side*Math.PI/2);else draw(slate,side*w,k*h+1.73,mid,.095,1.36,.056);
      draw(frame,side*w,k*h+2.47,mid,.31,.107,2.28);
     }
    }
   }else if(!ruined||side<0)panel(skin,side*w,0,0,.23,H,d*2);
   else{panel(skin,w,0,-3.4,.23,H,6.4);panel(skin,w,0,3,.23,1.2,6.4);}
  }
  draw(frame,0,entry+.06,d,opening+.32,.12,.38);
  draw(oak,0,-.09,d+.39,opening+.38,.18,.74);
  // Independent architectural silhouettes and abandoned façades.
  if(home&&t%4===0){draw(rock,w*.69,H+.92,-d*.7,.72,1.84,.8);draw(trim,w*.69,H+1.85,-d*.7,.9,.18,.98);}
  if(home&&t%5===1){draw(frame,0,.18,d+1.14,w*1.75,.18,1.95);for(const s of S)draw(frame,s*w*.77,1.45,d+1.87,.19,2.9,.19);draw(roof,0,2.9,d+1.14,w*1.84,.16,2.2);}
  if(home&&t%4===2){const sign=i%2?1:-1;prop('fz22boards',x+sign*(opening/2+(w-opening/2)/2),y+1,z+f*(d+.18),1.45,f<0?Math.PI:0,false);}
  if(home&&t%9===3){prop('fz22cache',x-w*.72,y,z+f*(d-1.1),.51,0,false);}
  if(home&&t%13===4){const X=x+w+2.6,Z=z-f*d*.63;if(roadDistance(X,Z)>7){const k='carcaca'+(i%4),c=env.models[k];if(c)prop(k,X,site.y-.05,Z,c.size.y,Math.PI/2+(i%5-2)*.12,true);}}

  for(let k=0;k<up;k++){
   const b=k*h;
   for(const side of S){
    const Z=side*d,margin=opening/2,span=w-margin;
    const entrance=side===1&&!k?entry:0;
    panel(skin,0,b+entrance,Z,opening,h-entrance,.24);
    for(const sign of S){
     const X=sign*(margin+span/2),win=church?1.25:2.12,sill=hall?3.86:1.01,top=church?3.93:hall?5:2.44;
     panel(skin,X,b,Z,span,sill,.24);panel(skin,X,b+top,Z,span,h-top,.24);
     for(const edge of S){
      panel(skin,X+edge*(span+win)/4,b+sill,Z,(span-win)/2,top-sill,.24);
      draw(trim,X+edge*win/2,b+(top+sill)/2,Z,.09,top-sill,.32);
      draw(frame,X,b+(edge<0?sill:top),Z,win+.37,.104,.43);
      if(home&&style%2)draw(frame,X+edge*(win*.5+.32),b+(top+sill)/2,Z+side*.16,.48,top-sill,.08);
     }
     if(env.windowArt)env.windowArt(x+X,y+b+sill,z+f*Z,win,top-sill,side*f<0?Math.PI:0);else{draw(slate,X,b+(sill+top)*.5,Z,.045,top-sill,.09);draw(slate,X,b+top-.4,Z,win,.046,.08);}
    }
   }
   if(!church&&!hall){
    panel(skin,-w*.58,b,-.83,w*.84,h-.05,.16);
    panel(skin,2.24,b,-.83,2.46,h-.05,.16);
    if(k||roofAccess)panel(skin,-1.7,b,-d*.62,.16,h-.06,d*.76);
    const furnishings=school?'WoodenTable_01':clinic||k||home&&t%4===0?'GothicBed_01':kind==='shop'?'Shelf_01':home&&t%4===1?'WoodenTable_01':'sofa_02';
    prop(furnishings,x-w*.58,y+b,z+f*1.04,school?.84:clinic||k?1.37:kind==='shop'?2:1.03,f<0?Math.PI:0);
    prop(k?'drawer_cabinet':'electric_stove',x-w*.64,y+b,z-f*(d-1.02),.95,f<0?Math.PI:0);
    prop('WoodenChair_01',x-w*.73,y+b,z+f*(d-1.36),.92,1.47);
    if(school||kind==='shop')for(let j=0;j<3;j++)prop(school?'WoodenChair_01':'Shelf_01',x+2.03,y+b,z+f*(.3+j*1.47),school?.97:1.87,Math.PI/2);
   }
   if(k+1<up||roofAccess){
    const Y=b+h;
    panel(oak,-1,Y-.16,0,2*w-2,.16,2*d,true);
    for(const sign of S)panel(oak,w-1,Y-.16,sign*(d+2.56)/2,2,.16,d-2.56,true);
    for(let j=0;j<16;j++)Object.assign(panel(oak,w-1,b+j*.2,2.4-j*.32,1.94,.2,.323),{stair:true});
    draw(slate,w-2,b+2.44,0,.075,.075,6.03,.559);
   }
   lootSpots.push({x:x+.24,z:z+f*2.28,y:y+b+.03});
   if(home&&!k){
    // Decoração junto da parede, preservando o eixo da porta e da escada.
    draw(frame,2.22,1.68,-.72,1.24,.83,.07);
    draw(style%2?0x527682:0x9b7848,2.22,1.68,-.674,1.10,.69,.03);
    draw(oak,2.22,.045,2.17,2.42,.024,1.82);
    for(const sign of S)draw(slate,2.22+sign*1.08,.06,2.17,.06,.012,1.78);
    if(i%3===0){
     panel(oak,2.32,.02,-.35,1.68,.76,.61);
     draw(frame,2.32,.80,-.35,1.74,.06,.65);
     for(const sign of S)draw(slate,2.32+sign*.38,.5,-.034,.21,.035,.04);
    }
    if(i%2===0)lootSpots.push({x:x+2.25,z:z+f*2.1,y:y+.083});
    if(i%4===1)lootSpots.push({x:x+.32,z:z-f*3.08,y:y+.032});
   }
  }
  if(roofAccess){
   for(const sign of S){
    panel(rock,w*sign,H,0,.24,.93,2*d);
    panel(rock,0,H,d*sign,2*w,.93,.24);
   }
   for(const sign of S){
    draw(slate,w*sign,H+.95,0,.48,.13,2*d+.5);
    draw(slate,0,H+.95,d*sign,2*w+.28,.13,.48);
    for(let k=1;k<=up;k++){
     draw(trim,w*sign,k*h-.11,0,.36,.23,2*d+.3);
     draw(trim,0,k*h-.11,d*sign,2*w+.38,.23,.36);
    }
   }
   // Covered entrance, with steel ties and a contrasting lintel.
   draw(metal[style],0,2.89,d+1.01,4.68,.21,2.34);
   for(const sign of S){
    draw(slate,sign*1.91,3.32,d+1,.067,.062,2.24,.401);
    draw(metal[style],sign*(w-.44),H*.5,d+.138,.42,H,.2);
   }
   for(const X of [-w+1.4,-w+3.3]){
    panel(metal[3],X,H,-d+1.6,1.31,.93,1.5);
    for(let j=0;j<5;j++)draw(slate,X,H+.19+j*.123,-d+2.37,1.09,.055,.05);
   }
   lootSpots.push({x:x-2,y:y+H+.03,z});
  }else{
   const pitch=church?.57:hall?.21:.28+t%3*.059,rise=(d+.39)*Math.tan(pitch);
   for(const side of S){
    if(!ruined||side<0){
     draw(roof,0,H+rise/2,side*(d+.39)/2,w*2+.9,.18,(d+.45)/Math.cos(pitch),side*pitch);
     if(env.snow)draw(env.snow,0,H+rise/2+.17,side*(d+.39)/2,w*2+.7,.17,(d+.38)/Math.cos(pitch),side*pitch);
     draw(slate,0,H,side*(d+.39),2*w+.91,.133,.17);
     const cap=solid(x,y+H-.13,z+side*f*(d+.39)/2,2*w+.9,rise+.28,d+.39,{supportOnly:true});
     cap.surfaceY=(_,Z)=>y+H+.11+rise-Math.abs(Z-z)*Math.tan(pitch);
    }
    piece(skin,x+side*w,y+H,z,d*2,rise,1,0,Math.PI/2,0,wedge);
   }
   if(!ruined)draw(slate,0,H+rise,0,w*2+.9,.18,.21);
   if(home&&t%3!==1){
    draw(wall,-w+.94,H+rise-.08,.95,.82,2.53,.78);
    draw(slate,-w+.94,H+rise+1.23,.95,1.06,.19,1.02);
   }
  }
  if((home||kind==='shop')&&typeof FZ2Casas!=='undefined'&&env.fachadas){
   const vaoX=opening/2+(w-opening/2)/2,pitch=.28+t%3*.059;
   FZ2Casas.enfeita(env.casa,{x,y,z,f,w,d,H,h,up,rise:(d+.39)*Math.tan(pitch),pitch,semente:t*5+i*3+city*2,parede:skin,telha:roof,moldura:frame,janela:{x:vaoX,larg:2.12,alto:2.44,baixo:1.01}});
  }
  if(home||kind==='shop'||clinic){
   const span=home&&t%2?4.72:1.78;
   draw(roof,0,2.82,d+1.1,span*2+.35,.14,2.5,.16);
   for(const sign of S){
    panel(frame,sign*span,0,d+2,.19,2.68,.19);
    draw(frame,sign*(span-.29),2.28,d+2,.105,.98,.105,0,sign*-.72);
    if(span>3){
     draw(frame,sign*3,.86,d+2,3.5,.115,.13);
     for(let j=0;j<9;j++)draw(frame,sign*(1.36+j*.39),.41,d+2,.056,.87,.065);
    }
   }
  }
  if(church){
   for(const sign of S)for(let k=-2;k<=2;k++)panel(oak,sign*2.56,0,1.86*k,2.51,.58,.45);
   const steeple=ruined?2.4:6.25;
   for(const side of S)draw(rock,side*1.14,H+steeple/2,d-1.32,.47,steeple,2.9);
   if(!ruined){
    draw(rock,0,H+steeple-1,d-1.32,2.75,2,2.9);
    piece(roof,x,y+H+steeple+1.62,front-f*1.32,2.12,3.5,2.12,0,.785,0,spire);
    draw(slate,0,H+steeple+3.62,d-1.32,.12,1.74,.12);draw(slate,0,H+steeple+3.93,d-1.32,1.03,.12,.12);
   }else for(let j=0;j<9;j++)draw(rock,3.85+random(),.18,random()*5,.65,.36,.76,random(),.23);
  }
  if(hall){
   draw(frame,0,entry+.19,d+.04,opening+.69,.18,.51);
   for(const side of S){
    draw(frame,side*(w-.32),H/2,d+.16,.22,H,.21);
    draw(slate,0,H-.09,side*(d+.37),2*w+.93,.138,.19);
    if(barn){
     draw(trim,side*(w-.24),H/2,-d-.16,.2,H,.14);
     draw(trim,side*w,.31,0,.34,.22,d*2+.1);
     for(let k=-3;k<=3;k++)draw(frame,side*w,H/2,k*2,.34,H,.16);
    }
    for(let k=-3;k<=3;k++){
     draw(slate,side*(w-.26),H/2,k*2,.19,H,.21);
     // The roof pitches across Z. Keep horizontal ties below the
     // underside of both slopes even at the last row near the eaves.
     const underside=H+(d+.39-Math.abs(k*2))*Math.tan(.21)-.31;
     draw(slate,side*(w*.5),underside,k*2,w,.17,.18);
    }
    for(let j=0;j<3;j++)prop(j===0?'Barrel_02':'wooden_crate_01',x+side*(w-1.85),y,z+f*(2.9-j*3.75),1.2);
   }
   if(kind==='factory'){
    for(const side of S){
     const X=side*3.4;
     panel(slate,X,0,-2,2,1.1,3);
     draw(trim,X,1.14,-2,2.12,.12,3.14);
     for(const sign of S)draw(0xce8721,X+sign*.79,1.97,-2,.21,1.65,1.2);
     draw(slate,X,2.82,-2,2.13,.36,1.48);
     piece(trim,x+X,y+2.18,z-2*f,.32,1.13,.32,0,0,0,cylinder);
     draw(0x384449,X,1.56,-2,1.24,.23,1.03);
     solid(x+X,y+1,z-2*f,2,2,1.45);
     for(let j=0;j<6;j++)draw(trim,X,.83,.3+j*.35,1.2,.12,.27);
     panel(slate,X,0,1,1.28,.76,2);
     lootSpots.push({x:x+X,z:z+f,y:y+1});
    }
   }
   if(kind==='factory')for(const X of [-4,-1]){
    piece(wall,x+X,y+H+3,z-f*5,.89,9,.89,0,0,0,stack);
    for(let k=0;k<3;k++)piece(trim,x+X,y+H+7-k,z-f*5,.92,.36,.92,0,0,0,stack);
   }
   if(barn||kind==='warehouse'){
    panel(oak,-w+1.25,3,-1.45,2.45,.2,2*d-3,true);
    for(let j=0;j<16;j++)Object.assign(panel(oak,-w+3.38,j*.2,3.8-j*.32,1.7,.2,.323),{stair:true});
    panel(oak,-w+3.38,3,-2.18,1.95,.2,1.68,true);
    lootSpots.push({x:x-w+1.3,z:z-f*2,y:y+3.23});
   }
  }
  if(clinic)for(const a of S)draw(0xac332c,0,H-.81,d+.18,a>0?.31:1.46,a>0?1.46:.31,.08);
  if(kind==='school')for(let i=-3;i<=3;i++)draw(metal[i+3===6?1:i+3],i*1.48,H+.42,d,1.47,.63,.3);
 }
 const spire=new THREE.ConeGeometry(1,1,4),stack=new THREE.CylinderGeometry(.68,1,1,12);
 const cylinder=new THREE.CylinderGeometry(1,1,1,24);
 if(!env.theme){
 const classic=residential.filter(s=>s.f===1&&s.y===7).slice(0,116);
 if(classic.length!==116)throw Error('Lotes tradicionais');
 for(const [i,site] of classic.entries()){if(CostaStudio.omit(site))continue;
  cottage(site.x,site.z,i<60,site.city*11+i*7,7,roofs[(site.city*5+i*7)%roofs.length]);
  const h=houses.at(-1);Object.assign(h,{kind:'house',city:site.city,classic:true,f:1});buildings.push(h);
 }
 for(const site of residential)if(!classic.includes(site))building(site);
 for(let i=0;i<166;i++)building({...rural(9,9,i%3===0),kind:'cabin',serial:i});
 for(const s of special)building(s);
 for(let i=0;i<46;i++)building({...rural(10,10,true),kind:'barn',serial:i});
 building({x:-2115,z:-1750,y:209,kind:'barn',serial:46,f:1});
 building({x:-2086,z:-1750,y:209,kind:'cabin',serial:167,f:1});
 }
 const stationLight=new THREE.MeshBasicMaterial({color:0xffedca});
 const cap=new THREE.CylinderGeometry(.2,1,1,24);
 function fence(x,z){
  const y=ground(x,z);
  for(let k=-2;k<=2;k++)piece(oak,x+k*2,y+.55,z,.12,1.12,.14);
  for(const h of [.44,.97])piece(oak,x,y+h,z,8,.115,.09);
  solid(x,y,z,8.12,1.1,.145,{fence:true});
 }
 const kit={env,S,flat,ground,buildings,houses,containers,stations,gardens,lanes,occupied,reserve,building,gate,shutter,fence,plaster,roofs,siding,rock,metal,trim,slate,cylinder,stack,spire,cap,stationLight,tinted,cargo,service,doors};
 if(!env.theme)fence(-2086,-1737);else env.theme.plan(kit);
 for(const b of env.theme?[]:buildings){
  if(b.kind==='cabin'&&b.model%3===0)fence(b.x,b.z-7);
  if(b.kind==='warehouse'||b.kind==='factory'){
   const x=b.x+4.5,z=b.z,y=b.y+6.65;
   piece(slate,x,y,z,3.45,.22,3.45);
   for(const k of S)for(const f of S)piece(slate,x+k*1.5,y-.58,z+f*1.5,.15,1.2,.15);
   piece(metal[b.city%6],x,y+1.23,z,1.51,2.28,1.51,0,0,0,cylinder);
   for(const t of [.25,1.25,2.28])piece(trim,x,y+t,z,1.54,.068,1.54,0,0,0,cylinder);
   piece(slate,x,y+2.58,z,1.6,.49,1.6,0,0,0,cap);
   solid(x,y,z,3,2.82,3);
  }
 }
 if(!env.theme){
 const tube=new THREE.CylinderGeometry(1,1,1,32,1,true);
 piece(mats[2],-1300,.32,-236,1.53,9,1.53,Math.PI/2,0,0,tube);
 for(const k of S){piece(mats[7],-1300+k*1.55,.32,-236,.32,2.8,9);solid(-1300+k*1.55,-1.08,-236,.32,2.8,9);}
 for(let k=-4;k<=4;k++)piece(slate,-1300+k*.31,.32,-237,.064,2*Math.sqrt(2.25-(k*.31)**2),.065);
 solid(-1300,-1.15,-237,2.98,2.98,.08);
 solid(-1300,1.64,-236,2.8,.22,9);
 }
 for(let i=0;i<(env.theme?0:300);i++){
  const city=[1,5,6,9,11,15,23,24][i%8],c=towns[city];
  let site;
  for(let tries=0;tries<3500;tries++){
   const x=c.x+Math.round((random()-.5)*400),z=c.z+Math.round((random()-.5)*400);
   if(roadDistance(x,z)<12||!flat(x,z,4,5))continue;
   if([-4,0,4].some(a=>[-6,-2,2,6].some(b=>occupied(x+a,z+b))))continue;
   site={x,z,y:ground(x,z)};reserve(x,z,4,6);break;
  }
  const {x,z,y:base}=site||rural(5,7,true);cargo(x,z,base,i,i%3===1?-1:1);
 }
 function cargo(x,z,base,i=0,f=1,closed=false){
  const y=base+.14,coat=metal[i%6];
  const box=(X,Y,Z,W,H,D,m,supportOnly=false)=>{
   piece(m,x+X,y+Y+H/2,z+Z,W,H,D);solid(x+X,y+Y,z+Z,W,H,D,{supportOnly,cargoRoof:!supportOnly,arcadeMaterial:m===coat?"metal":"wood"});
  };
  box(0,-.4,0,2.6,.4,6.1,oak,true);box(0,2.58,0,2.62,.12,6.15,coat,true);
  box(0,0,-3*f,2.6,2.7,.1,coat);
  const leaves=[];
  for(const a of S){
   box(1.25*a,0,0,.105,2.7,6,coat);
   for(let j=0;j<20;j++)piece(coat,x+1.31*a,y+1.29,z-2.82+j*.294,.082,2.26,.135);
   for(const k of S){
    piece(slate,x+a*1.25,y+1.34,z+k*3,.16,2.76,.18);
    piece(slate,x+a*1.31,y+1.35+k*1.22,z,.16,.13,6.12);
    piece(slate,x,y+1.35+a*1.27,z+k*3,2.64,.13,.16);
   }
   leaves.push(gate(x+a*.59,y,z+3*f,f,1.17,2.57,coat,a,true));
  }
  lootSpots.push({x,z,y:y+.03},{x,z:z+.8,y:y+2.73});
  containers.push({x,z,y,f,leaves});return leaves;
 }
 if(game?.training&&!env.theme){
  for(const [x,z] of [[70,CAMP_NORTH],[-60,CAMP_SOUTH]]){
   stations.push({x,z,y:ground(x,z),f:1,city:-1,training:true});
  }
 }
 if(!env.theme)CostaStudio.populate(env,studioFactory,{buildings,houses,containers,stations,reserve});
 function studioFactory(o,kit){
 const {piece,solid,prop,root}=kit,doors=[],lootSpots=[],buildings=[],houses=[],containers=[],counts={},details={},random=()=>.45;
 const site={x:0,z:0,y:0,f:1,kind:o.t,serial:o.v,city:0,custom:true};
 function gate(x,y,z,f,span,H,material,side=-1,cargo=false){
  const pivot=x+side*span/2;
  const leaf=piece(material,x,y+H/2,z,span,H,.105);
  const closed=solid(x,y,z,span,H,.14),open=solid(pivot,y,z+f*span/2,.14,H,span,{removed:true});
  const parts=[[leaf,0,0,span,H,.105]],handle=-side*(span*.5-.13);
  const add=(X,Y,Z,w,h,d,m)=>parts.push([piece(m,x+X,y+Y,z+f*Z,w,h,d),X,Z,w,h,d,Y]);
  if(cargo){
   for(const k of S){
    add(.31*k,H/2,.084,.042,H-.13,.044,0x908c7d);
    add(.31*k,.86,.13,.25,.053,.065,slate);
    add(0,H/2+k*.88,.06,span-.07,.09,.04,material);
   }
  }else{
   add(handle,1.07,.091,.19,.065,.11,0xa39879);
   if(H>3){
    for(const k of S){
     add(k*(span/2-.081),H/2,.067,.115,H,.051,trim);
     add(0,H/2+k*(H/2-.092),.073,span-.12,.12,.061,trim);
     add(side*(span/2-.17),H/2+k*.98,.109,.28,.094,.046,slate);
    }
    add(0,H/2,.073,span-.13,.117,.062,trim);
   }
  }
  const d={x,y,z,open:false,angle:0,cargo,set(value){
   if(value===this.open)return;
   if(typeof AudioSys!=='undefined')AudioSys.play(value?'doorOpen':'doorShut',this);
   this.open=value;closed.removed=value;open.removed=!value;animations.add(this);invalidate();
  },tick(dt){
   this.angle=Math.min(1,Math.max(0,this.angle+(this.open?1:-1)*dt*4.4));
   const a=this.angle*Math.PI*.5*side*f,C=Math.cos(a),T=Math.sin(a);
   for(const [s,X,Z,w,h,b,Y=H/2] of parts){
    const u=X-side*span/2,v=Z*f;
    s.mat=mtx(pivot+C*u+T*v,y+Y,z-T*u+C*v,w,h,b,0,a);
   }
   if(this.angle===+this.open)animations.delete(this);
  }};
  registerDestructibleDoor(d,[closed,open],parts.map(p=>p[0]),doorDamageMarks(piece,mtx,x,y,z,[leaf,leaf]),invalidate,animations,cargo||H>3?"metal":"wood",cargo?240:H>3?180:100);
  doors.push(d);return d;
 }
 
 function shutter(x,y,z,span,H,raised){
  const barrier=solid(x,y,z,span,H,.15,{removed:raised});
  const slats=[];
  for(let j=0;j<12;j++)slats.push(piece(j===0?trim:metal[1],x,y+(j+.5)*H/12,z,span,H/12-.008,.135));
  const d={x,y,z,garage:span/2,open:raised,angle:+raised,set(value){
   if(value===this.open)return;
   this.open=value;barrier.removed=value;animations.add(this);invalidate();
   AudioSys.play(value?'doorOpen':'doorShut',this);
  },tick(dt){
   this.angle=Math.max(0,Math.min(1,this.angle+(this.open?1:-1)*dt*1.6));
   const h=Math.max(.025,H*(1-this.angle));
   slats.forEach((s,j)=>s.mat=mtx(x,y+H-h+(j+.5)*h/12,z,span,h*.082,.135));
   if(this.angle===+this.open)animations.delete(this);
  }};
  d.tick(0);registerDestructibleDoor(d,[barrier],slats,doorDamageMarks(piece,mtx,x,y,z,[slats[4],slats[8]]),invalidate,animations,"metal",240);doors.push(d);return d;
 }
 
 function building(site){if(!site.custom&&CostaStudio.omit(site))return;
  const {x,z,f,kind,serial:i,city=0}=site;
  const y=site.y+.19,t=(i+city*7)%24,home=kind==='house'||kind==='cabin',barn=kind==='barn',
   hall=barn||['warehouse','factory','workshop'].includes(kind),church=['church','ruin'].includes(kind),
   ruined=kind==='ruin',tower=kind==='apartments',school=kind==='school',clinic=kind==='clinic',
   roofAccess=tower||school||clinic,up=home?(t%6===4?3:t%6>=2?2:1):tower?2+i%3:school||clinic?2:1;
  const w=hall?7.6:roofAccess?7.2:church?5:home?5.5+(t%4)*.57:5.8,d=hall?7.3:roofAccess?6.55:church?6.6:5.1;
  const h=hall?5.6:church?5:3.2,H=up*h,front=z+f*d,style=(t+3*city)%6;
  const skin=church?rock:barn||kind==='cabin'?siding[(t*3+city)%siding.length]:hall?metal[style]:(env.fachadas||plaster)[(Math.imul(i*31+t*7+city*13+5,0x9E3779B1)>>>16)%(env.fachadas||plaster).length];
  const roof=roofs[(city*2+t*7+i*3)%roofs.length],frame=siding[(city+t*5)%siding.length];
  const siteInfo={x,y,z,kind,city,model:t,storeys:up,width:2*w,depth:2*d,height:H+(roofAccess?1:2),f,porch:t%2?'varanda':'alpendre',roofAccess};
  buildings.push(siteInfo);if(home)houses.push(siteInfo);
  const doorPoint={x,y,z:front,f};
  function draw(m,X,Y,Z,W,B,D,rx=0,rz=0){return piece(m,x+X,y+Y,z+f*Z,W,B,D,f*rx,0,rz);}
  function panel(m,X,Y,Z,W,B,D,supportOnly=false){
   draw(m,X,Y+B/2,Z,W,B,D);
   return solid(x+X,y+Y,z+f*Z,W,B,D,{supportOnly,botDoor:doorPoint,arcadeMaterial:m===oak||siding.includes(m)?"wood":metal.includes(m)?"metal":"stone"});
  }
  panel(rock,0,-.52,0,w*2+.24,.52,d*2+.24,true);
  draw(oak,0,.004,0,w*2,.018,d*2);
  const opening=hall?5.8:1.62;
  const entry=hall?4.05:2.42;
  if(hall){
   siteInfo.door=shutter(x,y,front,opening,entry,false);
  }else siteInfo.door=gate(x,y,front,f,opening,entry,frame);
  for(const side of S){
   draw(trim,side*(opening/2+.057),entry/2,d,.112,entry,.35);
   for(const sign of S)draw(frame,w*side,H/2,sign*d,.34,H+.1,.34);
   if(roofAccess||home){
    // Side windows open onto the first room. Keep a solid stair wall.
    if(side>0&&up>1)panel(skin,side*w,0,0,.23,H,d*2);
    else{
     const mid=1.85;
     for(const sign of S){
      const edge=mid+sign*1.02;
      panel(skin,side*w,0,(sign*d+edge)*.5,.23,H,Math.abs(sign*d-edge));
      draw(frame,side*w,H*.5,edge,.32,H,.11);
     }
     for(let k=0;k<up;k++){
      if(tower&&side<0){
       panel(skin,side*w,k*h+2.42,mid,.23,h-2.42,2.04);
       draw(0xffb025,side*w,k*h+.025,mid,.32,.05,2.04);continue;
      }
      panel(skin,side*w,k*h,mid,.23,1.06,2.04);
      panel(skin,side*w,k*h+2.42,mid,.23,h-2.42,2.04);
      draw(trim,side*w,k*h+1.03,mid,.43,.123,2.34);
      draw(slate,side*w,k*h+1.73,mid,.095,1.36,.056);
      draw(frame,side*w,k*h+2.47,mid,.31,.107,2.28);
     }
    }
   }else if(!ruined||side<0)panel(skin,side*w,0,0,.23,H,d*2);
   else{panel(skin,w,0,-3.4,.23,H,6.4);panel(skin,w,0,3,.23,1.2,6.4);}
  }
  draw(frame,0,entry+.06,d,opening+.32,.12,.38);
  draw(oak,0,-.09,d+.39,opening+.38,.18,.74);
  // Independent architectural silhouettes and abandoned façades.
  if(home&&t%4===0){draw(rock,w*.69,H+.92,-d*.7,.72,1.84,.8);draw(trim,w*.69,H+1.85,-d*.7,.9,.18,.98);}
  if(home&&t%5===1){draw(frame,0,.18,d+1.14,w*1.75,.18,1.95);for(const s of S)draw(frame,s*w*.77,1.45,d+1.87,.19,2.9,.19);draw(roof,0,2.9,d+1.14,w*1.84,.16,2.2);}
  if(home&&t%4===2){const sign=i%2?1:-1;prop('fz22boards',x+sign*(opening/2+(w-opening/2)/2),y+1,z+f*(d+.18),1.45,f<0?Math.PI:0,false);}
  if(home&&t%9===3){prop('fz22cache',x-w*.72,y,z+f*(d-1.1),.51,0,false);}
  if(home&&t%13===4){const X=x+w+2.6,Z=z-f*d*.63;if(roadDistance(X,Z)>7){const k='carcaca'+(i%4),c=env.models[k];if(c)prop(k,X,site.y-.05,Z,c.size.y,Math.PI/2+(i%5-2)*.12,true);}}

  for(let k=0;k<up;k++){
   const b=k*h;
   for(const side of S){
    const Z=side*d,margin=opening/2,span=w-margin;
    const entrance=side===1&&!k?entry:0;
    panel(skin,0,b+entrance,Z,opening,h-entrance,.24);
    for(const sign of S){
     const X=sign*(margin+span/2),win=church?1.25:2.12,sill=hall?3.86:1.01,top=church?3.93:hall?5:2.44;
     panel(skin,X,b,Z,span,sill,.24);panel(skin,X,b+top,Z,span,h-top,.24);
     for(const edge of S){
      panel(skin,X+edge*(span+win)/4,b+sill,Z,(span-win)/2,top-sill,.24);
      draw(trim,X+edge*win/2,b+(top+sill)/2,Z,.09,top-sill,.32);
      draw(frame,X,b+(edge<0?sill:top),Z,win+.37,.104,.43);
      if(home&&style%2)draw(frame,X+edge*(win*.5+.32),b+(top+sill)/2,Z+side*.16,.48,top-sill,.08);
     }
     draw(slate,X,b+(sill+top)*.5,Z,.045,top-sill,.09);
     draw(slate,X,b+top-.4,Z,win,.046,.08);
    }
   }
   if(!church&&!hall){
    panel(skin,-w*.58,b,-.83,w*.84,h-.05,.16);
    panel(skin,2.24,b,-.83,2.46,h-.05,.16);
    if(k||roofAccess)panel(skin,-1.7,b,-d*.62,.16,h-.06,d*.76);
    const furnishings=school?'WoodenTable_01':clinic||k?'GothicBed_01':kind==='shop'?'Shelf_01':'sofa_02';
    prop(furnishings,x-w*.58,y+b,z+f*1.04,school?.84:clinic||k?1.37:kind==='shop'?2:1.03,f<0?Math.PI:0);
    prop(k?'drawer_cabinet':'electric_stove',x-w*.64,y+b,z-f*(d-1.02),.95,f<0?Math.PI:0);
    prop('WoodenChair_01',x-w*.73,y+b,z+f*(d-1.36),.92,1.47);
    if(school||kind==='shop')for(let j=0;j<3;j++)prop(school?'WoodenChair_01':'Shelf_01',x+2.03,y+b,z+f*(.3+j*1.47),school?.97:1.87,Math.PI/2);
   }
   if(k+1<up||roofAccess){
    const Y=b+h;
    panel(oak,-1,Y-.16,0,2*w-2,.16,2*d,true);
    for(const sign of S)panel(oak,w-1,Y-.16,sign*(d+2.56)/2,2,.16,d-2.56,true);
    for(let j=0;j<16;j++)Object.assign(panel(oak,w-1,b+j*.2,2.4-j*.32,1.94,.2,.323),{stair:true});
    draw(slate,w-2,b+2.44,0,.075,.075,6.03,.559);
   }
   lootSpots.push({x:x+.24,z:z+f*2.28,y:y+b+.03});
   if(home&&!k){
    // Decoração junto da parede, preservando o eixo da porta e da escada.
    draw(frame,2.22,1.68,-.72,1.24,.83,.07);
    draw(style%2?0x527682:0x9b7848,2.22,1.68,-.674,1.10,.69,.03);
    draw(oak,2.22,.045,2.17,2.42,.024,1.82);
    for(const sign of S)draw(slate,2.22+sign*1.08,.06,2.17,.06,.012,1.78);
    if(i%3===0){
     panel(oak,2.32,.02,-.35,1.68,.76,.61);
     draw(frame,2.32,.80,-.35,1.74,.06,.65);
     for(const sign of S)draw(slate,2.32+sign*.38,.5,-.034,.21,.035,.04);
    }
    if(i%2===0)lootSpots.push({x:x+2.25,z:z+f*2.1,y:y+.083});
    if(i%4===1)lootSpots.push({x:x+.32,z:z-f*3.08,y:y+.032});
   }
  }
  if(roofAccess){
   for(const sign of S){
    panel(rock,w*sign,H,0,.24,.93,2*d);
    panel(rock,0,H,d*sign,2*w,.93,.24);
   }
   for(const sign of S){
    draw(slate,w*sign,H+.95,0,.48,.13,2*d+.5);
    draw(slate,0,H+.95,d*sign,2*w+.28,.13,.48);
    for(let k=1;k<=up;k++){
     draw(trim,w*sign,k*h-.11,0,.36,.23,2*d+.3);
     draw(trim,0,k*h-.11,d*sign,2*w+.38,.23,.36);
    }
   }
   // Covered entrance, with steel ties and a contrasting lintel.
   draw(metal[style],0,2.89,d+1.01,4.68,.21,2.34);
   for(const sign of S){
    draw(slate,sign*1.91,3.32,d+1,.067,.062,2.24,.401);
    draw(metal[style],sign*(w-.44),H*.5,d+.138,.42,H,.2);
   }
   for(const X of [-w+1.4,-w+3.3]){
    panel(metal[3],X,H,-d+1.6,1.31,.93,1.5);
    for(let j=0;j<5;j++)draw(slate,X,H+.19+j*.123,-d+2.37,1.09,.055,.05);
   }
   lootSpots.push({x:x-2,y:y+H+.03,z});
  }else{
   const pitch=church?.57:hall?.21:.28+t%3*.059,rise=(d+.39)*Math.tan(pitch);
   for(const side of S){
    if(!ruined||side<0){
     draw(roof,0,H+rise/2,side*(d+.39)/2,w*2+.9,.18,(d+.45)/Math.cos(pitch),side*pitch);
     if(env.snow)draw(env.snow,0,H+rise/2+.17,side*(d+.39)/2,w*2+.7,.17,(d+.38)/Math.cos(pitch),side*pitch);
     draw(slate,0,H,side*(d+.39),2*w+.91,.133,.17);
     const cap=solid(x,y+H-.13,z+side*f*(d+.39)/2,2*w+.9,rise+.28,d+.39,{supportOnly:true});
     cap.surfaceY=(_,Z)=>y+H+.11+rise-Math.abs(Z-z)*Math.tan(pitch);
    }
    piece(skin,x+side*w,y+H,z,d*2,rise,1,0,Math.PI/2,0,wedge);
   }
   if(!ruined)draw(slate,0,H+rise,0,w*2+.9,.18,.21);
   if(home&&t%3!==1){
    draw(wall,-w+.94,H+rise-.08,.95,.82,2.53,.78);
    draw(slate,-w+.94,H+rise+1.23,.95,1.06,.19,1.02);
   }
  }
  if(false&&typeof FZ2Casas!=='undefined'&&env.fachadas){
   const vaoX=opening/2+(w-opening/2)/2,pitch=.28+t%3*.059;
   FZ2Casas.enfeita(env.casa,{x,y,z,f,w,d,H,h,up,rise:(d+.39)*Math.tan(pitch),pitch,semente:t*5+i*3+city*2,parede:skin,telha:roof,moldura:frame,janela:{x:vaoX,larg:2.12,alto:2.44,baixo:1.01}});
  }
  if(home||kind==='shop'||clinic){
   const span=home&&t%2?4.72:1.78;
   draw(roof,0,2.82,d+1.1,span*2+.35,.14,2.5,.16);
   for(const sign of S){
    panel(frame,sign*span,0,d+2,.19,2.68,.19);
    draw(frame,sign*(span-.29),2.28,d+2,.105,.98,.105,0,sign*-.72);
    if(span>3){
     draw(frame,sign*3,.86,d+2,3.5,.115,.13);
     for(let j=0;j<9;j++)draw(frame,sign*(1.36+j*.39),.41,d+2,.056,.87,.065);
    }
   }
  }
  if(church){
   for(const sign of S)for(let k=-2;k<=2;k++)panel(oak,sign*2.56,0,1.86*k,2.51,.58,.45);
   const steeple=ruined?2.4:6.25;
   for(const side of S)draw(rock,side*1.14,H+steeple/2,d-1.32,.47,steeple,2.9);
   if(!ruined){
    draw(rock,0,H+steeple-1,d-1.32,2.75,2,2.9);
    piece(roof,x,y+H+steeple+1.62,front-f*1.32,2.12,3.5,2.12,0,.785,0,spire);
    draw(slate,0,H+steeple+3.62,d-1.32,.12,1.74,.12);draw(slate,0,H+steeple+3.93,d-1.32,1.03,.12,.12);
   }else for(let j=0;j<9;j++)draw(rock,3.85+random(),.18,random()*5,.65,.36,.76,random(),.23);
  }
  if(hall){
   draw(frame,0,entry+.19,d+.04,opening+.69,.18,.51);
   for(const side of S){
    draw(frame,side*(w-.32),H/2,d+.16,.22,H,.21);
    draw(slate,0,H-.09,side*(d+.37),2*w+.93,.138,.19);
    if(barn){
     draw(trim,side*(w-.24),H/2,-d-.16,.2,H,.14);
     draw(trim,side*w,.31,0,.34,.22,d*2+.1);
     for(let k=-3;k<=3;k++)draw(frame,side*w,H/2,k*2,.34,H,.16);
    }
    for(let k=-3;k<=3;k++){
     draw(slate,side*(w-.26),H/2,k*2,.19,H,.21);
     // The roof pitches across Z. Keep horizontal ties below the
     // underside of both slopes even at the last row near the eaves.
     const underside=H+(d+.39-Math.abs(k*2))*Math.tan(.21)-.31;
     draw(slate,side*(w*.5),underside,k*2,w,.17,.18);
    }
    for(let j=0;j<3;j++)prop(j===0?'Barrel_02':'wooden_crate_01',x+side*(w-1.85),y,z+f*(2.9-j*3.75),1.2);
   }
   if(kind==='factory'){
    for(const side of S){
     const X=side*3.4;
     panel(slate,X,0,-2,2,1.1,3);
     draw(trim,X,1.14,-2,2.12,.12,3.14);
     for(const sign of S)draw(0xce8721,X+sign*.79,1.97,-2,.21,1.65,1.2);
     draw(slate,X,2.82,-2,2.13,.36,1.48);
     piece(trim,x+X,y+2.18,z-2*f,.32,1.13,.32,0,0,0,cylinder);
     draw(0x384449,X,1.56,-2,1.24,.23,1.03);
     solid(x+X,y+1,z-2*f,2,2,1.45);
     for(let j=0;j<6;j++)draw(trim,X,.83,.3+j*.35,1.2,.12,.27);
     panel(slate,X,0,1,1.28,.76,2);
     lootSpots.push({x:x+X,z:z+f,y:y+1});
    }
   }
   if(kind==='factory')for(const X of [-4,-1]){
    piece(wall,x+X,y+H+3,z-f*5,.89,9,.89,0,0,0,stack);
    for(let k=0;k<3;k++)piece(trim,x+X,y+H+7-k,z-f*5,.92,.36,.92,0,0,0,stack);
   }
   if(barn||kind==='warehouse'){
    panel(oak,-w+1.25,3,-1.45,2.45,.2,2*d-3,true);
    for(let j=0;j<16;j++)Object.assign(panel(oak,-w+3.38,j*.2,3.8-j*.32,1.7,.2,.323),{stair:true});
    panel(oak,-w+3.38,3,-2.18,1.95,.2,1.68,true);
    lootSpots.push({x:x-w+1.3,z:z-f*2,y:y+3.23});
   }
  }
  if(clinic)for(const a of S)draw(0xac332c,0,H-.81,d+.18,a>0?.31:1.46,a>0?1.46:.31,.08);
  if(kind==='school')for(let i=-3;i<=3;i++)draw(metal[i+3===6?1:i+3],i*1.48,H+.42,d,1.47,.63,.3);
 }
 
 function cargo(x,z,base,i=0,f=1,closed=false){
  const y=base+.14,coat=metal[i%6];
  const box=(X,Y,Z,W,H,D,m,supportOnly=false)=>{
   piece(m,x+X,y+Y+H/2,z+Z,W,H,D);solid(x+X,y+Y,z+Z,W,H,D,{supportOnly,cargoRoof:!supportOnly,arcadeMaterial:m===coat?"metal":"wood"});
  };
  box(0,-.4,0,2.6,.4,6.1,oak,true);box(0,2.58,0,2.62,.12,6.15,coat,true);
  box(0,0,-3*f,2.6,2.7,.1,coat);
  const leaves=[];
  for(const a of S){
   box(1.25*a,0,0,.105,2.7,6,coat);
   for(let j=0;j<20;j++)piece(coat,x+1.31*a,y+1.29,z-2.82+j*.294,.082,2.26,.135);
   for(const k of S){
    piece(slate,x+a*1.25,y+1.34,z+k*3,.16,2.76,.18);
    piece(slate,x+a*1.31,y+1.35+k*1.22,z,.16,.13,6.12);
    piece(slate,x,y+1.35+a*1.27,z+k*3,2.64,.13,.16);
   }
   leaves.push(gate(x+a*.59,y,z+3*f,f,1.17,2.57,coat,a,true));
  }
  lootSpots.push({x,z,y:y+.03},{x,z:z+.8,y:y+2.73});
  containers.push({x,z,y,f,leaves});return leaves;
 }
 
 function service(idx,s){
  const {x,z,f}=s,y=s.y+.11;
  const finish=metal[idx%6];
  piece(mats[6],x,y-.085,z,17,.12,20);
  piece(finish,x,y+4.18,z,14,.42,8);
  piece(trim,x,y+3.96,z,13.86,.085,7.85);
  piece(metal[0],x,y+4.12,z+f*4.02,14,.25,.1);
  for(const a of [-4,0,4])piece(stationLight,x+a,y+3.9,z,1.7,.055,.32);
  for(const a of [-2,2])piece(0xe9c46a,x+a,y-.018,z,.1,.012,8.4);
  s.pumps=[];s.store=true;s.style=idx%8;
  const forecourt=FleetArt.station(s.style);forecourt.position.set(x,y,z);forecourt.rotation.y=f>0?0:Math.PI;
  s.art=forecourt;root.add(forecourt);
  for(const side of S){
   const X=x+side*4;
   solid(X,y-.1,z+f*.26,1.45,2.3,1.81,{pump:true});
   solid(X,y+2.2,z,.37,1.82,.37);
   piece(slate,X,y+2,z,.37,4,.37);
   s.pumps.push({x:X,z:z+f*.26});
  }
  if(s.store){
   const Z=z-f*7;
   for(const side of S){
    piece(wall,x+side*5,y+1.53,Z,.25,3.2,4);solid(x+side*5,y,Z,.25,3.2,4);
    piece(plaster[idx%6],x+side*2.92,y+1.53,Z+f*2,4.19,3.2,.22);solid(x+side*2.92,y,Z+f*2,4.19,3.2,.22);
    prop('Shelf_01',x+side*3,y,Z-f*1.21,1.9,f<0?Math.PI:0);
   }
   piece(wall,x,y+1.53,Z-2*f,10,3.2,.24);solid(x,y,Z-2*f,10,3.2,.24);
   piece(finish,x,y+3.21,Z,10.67,.25,4.68);solid(x,y+3.09,Z,10.67,.25,4.68,{supportOnly:true});
   piece(finish,x,y+2.76,Z+2*f,1.7,.78,.25);
   s.door=gate(x,y,Z+f*2,f,1.63,2.4,siding[1]);lootSpots.push({x,z:Z,y});
  }
  s.nozzles=forecourt.children.filter(c=>c.name.startsWith('pump-')).map(c=>c.getObjectByName('nozzle'));
 }
 
 if(o.t==='station')service(o.v,site);else if(o.t==='cargo')cargo(0,0,0,o.v,1,true);else building(site);
 return {doors,lootSpots,buildings,houses,containers,site};
 }
if(!env.theme)Costa32.districts(env,kit);if(!env.theme)for(const [idx,s] of stations.entries())service(idx,s);
 function service(idx,s){
  const {x,z,f}=s,y=s.y+.11;
  const finish=metal[idx%6];
  piece(mats[6],x,y-.085,z,17,.12,20);
  piece(finish,x,y+4.18,z,14,.42,8);
  piece(trim,x,y+3.96,z,13.86,.085,7.85);
  piece(metal[0],x,y+4.12,z+f*4.02,14,.25,.1);
  for(const a of [-4,0,4])piece(stationLight,x+a,y+3.9,z,1.7,.055,.32);
  for(const a of [-2,2])piece(0xe9c46a,x+a,y-.018,z,.1,.012,8.4);
  s.pumps=[];s.store=true;s.style=idx%8;
  const forecourt=FleetArt.station(s.style);forecourt.position.set(x,y,z);forecourt.rotation.y=f>0?0:Math.PI;
  s.art=forecourt;env.scene.add(forecourt);
  for(const side of S){
   const X=x+side*4;
   solid(X,y-.1,z+f*.26,1.45,2.3,1.81,{pump:true});
   solid(X,y+2.2,z,.37,1.82,.37);
   piece(slate,X,y+2,z,.37,4,.37);
   s.pumps.push({x:X,z:z+f*.26});
  }
  if(s.store){
   const Z=z-f*7;
   for(const side of S){
    piece(wall,x+side*5,y+1.53,Z,.25,3.2,4);solid(x+side*5,y,Z,.25,3.2,4);
    piece(plaster[idx%6],x+side*2.92,y+1.53,Z+f*2,4.19,3.2,.22);solid(x+side*2.92,y,Z+f*2,4.19,3.2,.22);
    prop('Shelf_01',x+side*3,y,Z-f*1.21,1.9,f<0?Math.PI:0);
   }
   piece(wall,x,y+1.53,Z-2*f,10,3.2,.24);solid(x,y,Z-2*f,10,3.2,.24);
   piece(finish,x,y+3.21,Z,10.67,.25,4.68);solid(x,y+3.09,Z,10.67,.25,4.68,{supportOnly:true});
   piece(finish,x,y+2.76,Z+2*f,1.7,.78,.25);
   s.door=gate(x,y,Z+f*2,f,1.63,2.4,siding[1]);lootSpots.push({x,z:Z,y});
  }
  s.nozzles=forecourt.children.filter(c=>c.name.startsWith('pump-')).map(c=>c.getObjectByName('nozzle'));
 }
 for(const b of buildings){
  if(env.theme&&!env.theme.gardens){counts[b.kind]=(counts[b.kind]||0)+1;continue;}
  counts[b.kind]=(counts[b.kind]||0)+1;
  const X=b.x-8.58,Z=b.z-(b.f||1)*3.6;
  if(roadDistance(X,Z)>9&&b.width<15)tree(X,Z,true);
  for(let j=0;j<3;j++){
   const x=b.x+8.27,z=b.z-3+j*1.52;
   details.shrubs++;env.bosque.planta(env.bosque.escolhe('moita',x,z),x,ground(x,z)-.03,z,.65+random()*.72,{yaw:random()*6,moita:true});
  }
  gardens.push({x:b.x,z:b.z,s:b.f,d:b.depth/2});
 }
 // Rural planted rows follow the actual terrain, with ragged edges.
 for(let i=0;i<(env.theme?0:10);i++){
  const {x,z}=rural(16,12,true);details.farms++;
  for(const dx of [-10,-4,7]){
   const X=x+dx,Z=z+dx*.5,Y=ground(X,Z);
   piece(0xb69a58,X,Y+.73,Z,.77,1.46,.77,Math.PI/2,0,0,cylinder);
   solid(X,Y,Z,1.42,1.46,1.46);
  }
  for(let row=-10;row<=10;row++){
   const Z=z+row*.87;
   for(let j=-18;j<=18;j++){
    const X=x+j*.7+random()*.12;if(random()<.07)continue;
    prop('tuft'+(3+(j+18)%3),X,ground(X,Z)-.025,Z,.67+random()*.42,row*.36,false);details.grass++;
   }
  }
 }
 env.fillValleys?.();Object.assign(details,{counts,cargo:containers.length,service:stations.length,stores:stations.filter(s=>s.store).length});
 const byCell=new Map();
 if(game?.training){buildCostaCamp(env,buildings,shutter);for(const x of [-75,-69]){cargo(x,CAMP_NORTH+33,ground(x,CAMP_NORTH+33),1,1);for(const d of containers.at(-1).leaves)d.set(true);}}
 for(const d of doors)for(const x of [-4,0,4])for(const z of [-4,4]){
  const k=cell(d.x+x,d.z+z);
  if(!byCell.has(k))byCell.set(k,[]);
  if(!byCell.get(k).includes(d))byCell.get(k).push(d);
 }
 const doorsAt=(x,z)=>byCell.get(cell(x,z))||[];
 return {buildings,stations,containers,gardens,occupied,reserve,animate,lanes,doorsAt};
}
