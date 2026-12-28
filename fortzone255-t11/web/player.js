// paraquedas/asa-delta
// Original ram-air canopy: inflated fabric cells, seam lines, intakes and suspension.
function makeGlider(colorHex,skin='original') {
 const g=new THREE.Group(),id=battleCosmeticId(skin),pal=BATTLE_COSMETIC_PALETTES[id],cells=12,across=4,chord=12;
 const main=id==='original'?colorHex:pal.canopy;
 const materials=[new THREE.MeshLambertMaterial({color:main,side:THREE.DoubleSide}),new THREE.MeshLambertMaterial({color:pal.stripe,side:THREE.DoubleSide}),new THREE.MeshLambertMaterial({color:new THREE.Color(main).multiplyScalar(.68),side:THREE.DoubleSide}),new THREE.MeshLambertMaterial({color:0x151c23,side:THREE.DoubleSide})];
 const pattern=c=>id==='neon'?[0,1,10,11].includes(c)?1:0:id==='urban'?[0,3,8,11].includes(c)?1:0:id==='sand'?[1,4,7,10].includes(c)?1:0:[0,5,6,11].includes(c)?1:0;
 const shape=(c,f,v,top)=>{
  const u=(c+f)/cells*2-1,arch=3.42+.56*(1-u*u),inflation=Math.sin(Math.PI*f),thick=(.17+.16*Math.sin(Math.PI*v))*(1-.78*v);
  return new THREE.Vector3(u*2.30,arch+.12*Math.sin(Math.PI*v)+(top?thick+.045*inflation:-.08-.035*inflation),(0.5-v)*1.70-.13*u*u);
 };
 const pos=[],sections=[[],[],[],[]],seams=[],cords=[];
 const vertex=v=>{const n=pos.length/3;pos.push(v.x,v.y,v.z);return n;};
 const quad=(a,b,c,d,m)=>{const n=[a,b,c,d].map(vertex);sections[m].push(n[0],n[1],n[2],n[0],n[2],n[3]);};
 const line=(arr,a,b)=>arr.push(a.x,a.y,a.z,b.x,b.y,b.z);
 for(let c=0;c<cells;c++){
  for(let i=0;i<across;i++)for(let j=0;j<chord;j++){
   const f=i/across,h=(i+1)/across,v=j/chord,w=(j+1)/chord,m=pattern(c);
   quad(shape(c,f,v,true),shape(c,h,v,true),shape(c,h,w,true),shape(c,f,w,true),m);
   quad(shape(c,f,w,false),shape(c,h,w,false),shape(c,h,v,false),shape(c,f,v,false),m===1?1:2);
  }
  for(let i=0;i<across;i++){const f=i/across,h=(i+1)/across;
   // Dark recessed cell mouths, fabric lips and closed trailing edge.
   quad(shape(c,f,0,false),shape(c,h,0,false),shape(c,h,0,true),shape(c,f,0,true),3);
   quad(shape(c,f,1,true),shape(c,h,1,true),shape(c,h,1,false),shape(c,f,1,false),pattern(c));
  }
  for(let j=0;j<chord;j++){const v=j/chord,w=(j+1)/chord;line(seams,shape(c,0,v,true),shape(c,0,w,true));line(seams,shape(c,0,v,false),shape(c,0,w,false));
   if(c===0||c===cells-1){const f=c===0?0:1;quad(shape(c,f,v,true),shape(c,f,w,true),shape(c,f,w,false),shape(c,f,v,false),pattern(c));}}
  line(seams,shape(c,0,0,true),shape(c,0,0,false));
  if(c===cells-1){for(let j=0;j<chord;j++)line(seams,shape(c,1,j/chord,true),shape(c,1,(j+1)/chord,true));}
  if(c%2===0||c===cells-1){const side=c<cells/2?-1:1,riser=new THREE.Vector3(side*.24,1.79,.09);for(const v of [.08,.5,.92])line(cords,shape(c,.5,v,false),riser);line(cords,riser,new THREE.Vector3(side*.21,1.63,.10));}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(sections.flat());let offset=0;sections.forEach((indices,i)=>{if(indices.length)geo.addGroup(offset,indices.length,i);offset+=indices.length;});geo.computeVertexNormals();const canopy=new THREE.Mesh(geo,materials);canopy.name='ram-air-fabric';g.add(canopy);
 const lines=(name,points,color)=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));const obj=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color}));obj.name=name;g.add(obj);};
 lines('fabric-seams',seams,new THREE.Color(main).multiplyScalar(.55));lines('suspension-lines',cords,0x303944);g.userData.cells=cells;g.userData.skin=id;return g;
}
function animateGlider(g,dt){if(!g||g.userData.deploy===undefined)return;const progress=Math.min(1,g.userData.deploy+Math.max(0,dt)/.65);g.userData.deploy=progress;const t=1-Math.pow(1-progress,3);g.scale.set(.15+.85*t,1,.35+.65*t);}

function makeNameTag(name) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 64;
  const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(1.75, 0.44, 1);
  sprite.position.y = 2.45;

  let lastFrac = -1;
  function redraw(frac) {
    c.clearRect(0, 0, 256, 64);
    c.font = 'bold 26px sans-serif';
    c.textAlign = 'center';
    c.lineWidth = 6;
    c.strokeStyle = 'rgba(0,0,0,0.7)';
    c.strokeText(name, 128, 26);
    c.fillStyle = '#fff';
    c.fillText(name, 128, 26);
    c.fillStyle = 'rgba(0,0,0,0.6)';
    c.fillRect(48, 38, 160, 14);
    c.fillStyle = frac > 0.5 ? '#5ad65a' : frac > 0.25 ? '#ffcc4a' : '#ff5a5a';
    c.fillRect(48, 38, 160 * Math.max(0, frac), 14);
    tex.needsUpdate = true;
  }
  redraw(1);
  return {
    sprite,
    update(frac) {
      if (Math.abs(frac - lastFrac) > 0.01) {
        lastFrac = frac;
        redraw(frac);
      }
    },
  };
}

// Soft projected skeletal silhouette, matching the actual light direction
// (100,180,80). One small dynamic geometry / draw per character; one texture
// shared across the match. No expensive whole-map shadow pass for 75 bots.
let fzContactTexture=null;
function makeBlobShadow(scene) {
  if(!fzContactTexture){
    const n=64,rgba=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,falloff=Math.max(0,1-u*u-v*v);
      rgba[(y*n+x)*4+3]=Math.round(255*Math.pow(falloff,.65));
    }
    fzContactTexture=new THREE.DataTexture(rgba,n,n,THREE.RGBAFormat);
    fzContactTexture.minFilter=fzContactTexture.magFilter=THREE.LinearFilter;
    fzContactTexture.needsUpdate=true;
  }
  const g=new THREE.BufferGeometry(),count=13,positions=new Float32Array(count*12),uv=new Float32Array(count*8),indices=[];
  for(let i=0;i<count;i++){uv.set([0,0,1,0,1,1,0,1],i*8);indices.push(i*4,i*4+2,i*4+1,i*4,i*4+3,i*4+2);}
  g.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(indices);g.setDrawRange(0,0);
  const material=new THREE.MeshBasicMaterial({map:fzContactTexture,color:0x000000,transparent:true,opacity:.27,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const m=new THREE.Mesh(g,material);m.userData.fzContactShadow=true;
  m.frustumCulled=false;m.visible=false;scene.add(m);return m;
}
function updateContactShadow(entity,ground,yaw=0){
  const shadow=entity.shadow;if(!shadow)return;
  const h=entity.pos.y-ground,eligible=entity.alive&&entity.phase==='playing'&&Number.isFinite(ground)&&Number.isFinite(h)&&h>=-.24&&h<1.8;
  shadow.userData.contactVisible=eligible;shadow.visible=eligible;if(!eligible)return;
  const t=Math.max(0,h)/1.8,fade=(1-t)*(1-t),spread=1+.22*t;
  shadow.position.set(entity.pos.x,ground+.027,entity.pos.z);
  const p=shadow.geometry.attributes.position;let count=0;
  // Estimate a local receiving plane on the terrain. Elevated floors and roofs
  // stay flat. Cache the gradient over small movements, including idle actors.
  const u=shadow.userData,{x:ox,z:oz}=entity.pos;
  if(typeof terrainHeight==='function'&&(!Number.isFinite(u.ox)||Math.abs(ox-u.ox)+Math.abs(oz-u.oz)>.24||Math.abs(ground-u.ground)>.14)){
   u.ox=ox;u.oz=oz;u.ground=ground;u.gx=u.gz=0;
   const center=terrainHeight(ox,oz);
   if(Math.abs(center-ground)<.05){
    const dx=(terrainHeight(ox+.48,oz)-terrainHeight(ox-.48,oz))/.96;
    const dz=(terrainHeight(ox,oz+.48)-terrainHeight(ox,oz-.48))/.96;
    if(Number.isFinite(dx)&&Number.isFinite(dz)&&Math.hypot(dx,dz)<1.45){u.gx=dx;u.gz=dz;}
   }
  }
  const gx=u.gx||0,gz=u.gz||0;
  const vertex=(i,x,z)=>p.setXYZ(i,x,gx*x+gz*z,z);
  const segment=(a,b,r)=>{
   if(!a||!b||!a.every(Number.isFinite)||!b.every(Number.isFinite))return;
   let dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
   if(len<.001){dx=0;dz=1;len=1;}else{dx/=len;dz/=len;}
   r*=spread;const x=-dz*r,z=dx*r,bx=b[0]+dx*r,bz=b[1]+dz*r,ax=a[0]-dx*r,az=a[1]-dz*r;
   const i=count++*4;
   vertex(i,ax-x,az-z);vertex(i+1,ax+x,az+z);vertex(i+2,bx+x,bz+z);vertex(i+3,bx-x,bz-z);
  };
  const rig=entity.char?.rig,hips=entity.char?.deformationBones?.[0];
  if(rig&&hips&&rig.head&&rig.spine&&rig.L?.foot&&rig.R?.foot){
   const origin=entity.pos,point=bone=>{
    const v=bone.getWorldPosition(new THREE.Vector3()),x=v.x-origin.x,z=v.z-origin.z;
    const t=Math.max(0,v.y-ground-x*gx-z*gz)/Math.max(.40,1-(100*gx+80*gz)/180);
    return [x-t*(100/180),z-t*(80/180)];
   };
   const pelvis=point(hips),chest=point(rig.spine),head=point(rig.head);
   segment(pelvis,chest,.29);segment(chest,head,.20);segment(head,[head[0]-.065,head[1]-.05],.18);
   for(const side of ['L','R']){
    const r=rig[side],upper=point(r.upper),fore=point(r.fore),hand=point(r.hand),thigh=point(r.thigh),calf=point(r.calf),foot=point(r.foot);
    segment(upper,fore,.135);segment(fore,hand,.11);
    segment(thigh,calf,.16);segment(calf,foot,.13);segment(foot,[foot[0]+Math.sin(yaw||0)*.15,foot[1]+Math.cos(yaw||0)*.15],.12);
   }
   shadow.material.opacity=.24*fade;
  }else{
   // Simplified fallback for distant/proxy actors without the anatomical rig.
   const a=Number.isFinite(yaw)?yaw:0,d=entity.prone?.62:.20;
   segment([0,0],[-Math.sin(a)*d-.18,-Math.cos(a)*d-.14],entity.prone?.44:.35);
   shadow.material.opacity=.32*fade;
  }
  p.needsUpdate=true;shadow.geometry.setDrawRange(0,count*6);
}

// Weapon slots are reserved; storage combines the backpack tier and intact vest.
function battleInventoryCapacity(bag,vest){return BATTLE_BAG_CAPACITY[bag]+([0,2,5,6][vest]||0);}
// Sweep along the facing direction, then validate a complete capsule path.
// Shared clearance for the primary actor: sample upper body, not only the camera.
function primaryLeanLimit(p,side,yaw,list,solid){
 if(!side)return 0;
 const prone=!!p.prone,extent=prone?.13:.23,r=prone?.13:.18;
 const heights=prone?[.32,.46]:p.crouching?[.90,1.27]:[1.32,1.68];
 const ux=Math.cos(yaw),uz=-Math.sin(yaw);
 let safe=0;
 for(let n=1;n<=6;n++){
  const k=n/6,x=p.pos.x+ux*side*extent*k,z=p.pos.z+uz*side*extent*k;
  if(heights.some(h=>solid(x,z,p.pos.y+h,r)||nearbyColliders(list,x,z,r).some(a=>!a.removed&&!a.supportOnly&&p.pos.y+h>=((a.bottom??-Infinity)-r)&&p.pos.y+h<coastContact(a,x,z,r)+r&&circleRectOverlapXZ(x,z,r,a))))break;
  safe=k;
 }
 return side*safe;
}
function planLedge(p,yaw,list,ground){
 const x=Math.sin(yaw),z=Math.cos(yaw),from=p.pos.clone();
 const at=d=>from.clone().addScaledVector(new THREE.Vector3(x,0,z),d);
 const obstacles=nearbyColliders(list,from.x,from.z,3.6).filter(a=>!a.removed&&!a.supportOnly);
 let edge,lip;
 for(let d=.32;d<=1.15;d+=.04){
  const q=at(d);
  edge=obstacles.find(a=>(a.bottom??-Infinity)<from.y+2.05&&a.top>from.y+.56&&circleRectOverlapXZ(q.x,q.z,.02,a));
  if(edge){lip=d;break;}
 }
 const primary=!!p.char?.kiq;
 if(!edge)return null;
 const car=edge.vehicleId!=null;
 if(car&&(!primary||Math.abs(game.vehicles[edge.vehicleId]?.speed??Infinity)>.05))return null;
 if(edge.surfaceY&&!(primary&&(edge.rock||edge.mineRoof||edge.coastRock)))return null;
 const surface=q=>edge.surfaceY?edge.surfaceY(clamp(q.x,edge.minX,edge.maxX),clamp(q.z,edge.minZ,edge.maxZ)):edge.top;
 const top=surface(at(lip+.57));
 if(!Number.isFinite(top)||top-from.y<.56||top-from.y>(primary||edge.cargoRoof?3.06:1.92))return null;
 const rise=top-from.y;
 let exit=lip;
 while(exit<lip+1.25&&circleRectOverlapXZ(from.x+x*exit,from.z+z*exit,.02,edge))exit+=.05;
 const vault=!car&&rise<=1.32&&exit<lip+1.25;
 const dist=vault?exit+.58:lip+.57,end=at(dist);
 end.y=ground(end.x,end.z,top);
 if(!Number.isFinite(end.y)||end.y<from.y-.65||end.y>top+.08||(!vault&&Math.abs(end.y-top)>.08))return null;
 const smooth=THREE.MathUtils.smoothstep;
 function sample(t){
  if(primary){
   if(vault){
    // Keep forward momentum while the trailing foot clears the far side.
    const approach=Math.max(0,lip-.43);
    const q=at(approach*smooth(t,0,.30)+(dist-approach)*smooth(t,.19,1));
    const crest=top+.115;
    q.y=from.y+(crest-from.y)*smooth(t,0,.53)+(end.y-crest)*smooth(t,.72,1);
    return q;
   }
   // Reach the rim first, clear it vertically, then transfer weight onto the deck.
   const advance=Math.max(0,lip-.54),peak=top+(vault?.16:0);
   const q=at(advance*smooth(t,0,.25)+(dist-advance)*smooth(t,.49,.98));
   q.y=from.y+(peak-from.y)*smooth(t,0,.54)+(end.y-peak)*smooth(t,.74,1);
   return q;
  }
  const d=dist*smooth(t,rise>2?.43:.35,.88),q=at(d),peak=top+.13;
  q.y=from.y+(peak-from.y)*smooth(t,.06,.47)+(end.y-peak)*smooth(t,.78,1);
  return q;
 }
 const centre=car?[edge.minX,edge.minZ]:null;
 const blocked=q=>(car&&(Math.abs(edge.minX-centre[0])+Math.abs(edge.minZ-centre[1])>.06||Math.abs(edge.top-top)>.06))||obstacles.some(a=>!a.removed&&a!==edge&&q.y<a.top-.03&&(a.bottom??-Infinity)<q.y+(vault&&q.y>from.y+.12?1.12:2)&&circleRectOverlapXZ(q.x,q.z,.5,a));
 for(let i=0;i<=32;i++)if(blocked(sample(i/32)))return null;
 if(vault&&end.y<top-.03&&circleRectOverlapXZ(end.x,end.z,.5,edge))return null;
 return {sample,blocked,edge,top,from,yaw,lip,time:0,duration:vault?.68:rise>2?1.32:1.02,kind:vault?'vault':'climb'};
}
class Player {
  constructor(scene, x, y, z, characterId='anime-pilot') {
    this.name = 'Você';
    this.scene = scene;
    this.pos = new THREE.Vector3(x, y, z);
    this.vy = 0;
    this.onGround = false;
    this.radius = 0.5;
    this.height = 2.0;
    this.speed = 6.5;
    this.hp = 100;
    this.maxHp = 100;
    this.shield = 0;      // barra azul, máx 100 (mini escudos até 50)
    this.maxShield = 100;
    this.alive = true;
    this.flash = 0;
    this.animT = 0;
    this.crouching = false;this.prone=false;
    this.lookYaw=this.lookPitch=this.lookX=this.lookY=this.lean=this.rollT=this.kickT=this.launchT=0;
    this.eyeHeight=1.55;this.rollDir=this.kickSide=1;this.kickYaw=0;
    this.running=false;this.moveBlend=0;this.matchStats=BattleResults.fresh();

    this.phase = 'bus'; // 'bus' | 'freefall' | 'glider' | 'playing'
    this.glider = null;
    this.gliderCut = false;

    // dois acessos de arma; demais espaços são armazenamento
    this.backpackLevel=0;this.armor={helmet:null,vest:null};this.armorVisual=null;this.armorKey='';
    this.slots = Array(BATTLE_BAG_CAPACITY[0]).fill(null);
    this.firstPerson=AnimePilot.preference()==='first';this.vehicleFirstPerson=true;
    this.vehicleId=-1;this.vehicleSeat=-1;this.nCoinCollected=0;
    this.activeSlot = -1;
    this.fireCooldown = 0;
    this.swingT = 0;
    this.fistGuard=false;this.punchT=0;this.punchSide=0;this.punchCooldown=0;
    this.healing = null; // { left, total, item }

    characterId=Object.hasOwn(BATTLE_CHARACTERS,characterId)?characterId:'anime-pilot';this.characterId=characterId;this.cosmetics=battleCosmetics(battlePreferences());
    const char = buildImportedCharacter(characterId);
    this.char = char;char.setCosmetics?.(this.cosmetics);
    this.mesh = char.group;
    this.mesh.position.copy(this.pos);
    scene.add(this.mesh);

    this.shadow = makeBlobShadow(scene);
    this.refreshHeld();
  }

  setCharacter(id){
    if(!Object.hasOwn(BATTLE_CHARACTERS,id)||id===this.characterId)return;
    const old=this.char;for(const o of this.armorParts||[]){o.removeFromParent();disposeScene(o);}this.armorParts=[];this.scene.remove(this.mesh);
    old.group.traverse(o=>{if(o.geometry&&!o.userData.sharedBattleGeometry)o.geometry.dispose();if(o.isSkinnedMesh)o.skeleton.dispose();});old.mats.forEach(m=>m.dispose());
    this.char=buildImportedCharacter(id);this.char.setCosmetics?.(this.cosmetics);this.mesh=this.char.group;this.mesh.position.copy(this.pos);this.scene.add(this.mesh);this.characterId=id;this.refreshHeld();this.refreshArmor();
  }

  // activeSlot -1 = mãos livres
  get item() {
    if(this.activeSlot>=2&&!this.quickKit().includes(this.activeSlot))this.activeSlot=-1;
    return BattleEvents.equipped(this)?null:this.activeSlot >= 0 ? this.slots[this.activeSlot] : null;
  }
  get weapon() {
    const it = this.item;
    return it && it.kind === 'weapon' ? it : null;
  }

  selectUnarmed() {
    if (this.activeSlot === -1&&!BattleEvents.equipped(this)) return;
    BattleEvents.stow(this);
    this.activeSlot = -1;
    this.healing = null;
    this.refreshHeld();
  }

  setCosmetics(value){const next=battleCosmetics(value),old=this.cosmetics||{};if(Object.keys(next).every(k=>next[k]===old[k]))return false;this.cosmetics=next;this.char.setCosmetics?.(next);this.refreshArmor();if(old.weaponSkin!==next.weaponSkin||old.weaponPaint!==next.weaponPaint)this.refreshHeld();if(this.glider&&old.gliderSkin!==next.gliderSkin){this.mesh.remove(this.glider);disposeScene(this.glider);this.glider=makeGlider(0x3fa7ff,next.gliderSkin);this.mesh.add(this.glider);}return true;}
  playEmote(){return false;}
  visualItem(){
    const cast=this.healing||(!this.cancelCastPending&&this.remoteCast);
    if(cast?.item)return cast.item.kind?cast.item:{...cast.item,kind:'heal'};
    return BattleEvents.heldItem(this)||this.item;
  }
  visualHeldKey(){const it=this.visualItem();return it?JSON.stringify([it.kind,it.id,it.typeId,it.attachments,it.rarity?.idx,this.cosmetics?.weaponSkin,this.cosmetics?.weaponPaint]):'empty';}
  refreshHeld() {
    while (this.char.gunMount.children.length) {
      const old=this.char.gunMount.children[0];this.char.gunMount.remove(old);disposeScene(old);
    }
    const it = this.visualItem();this.heldVisualKey=this.visualHeldKey();
    if(it){
      const prop=it.kind==='weapon'?buildGunMesh(it,this.cosmetics?.weaponSkin,true,this.cosmetics?.weaponPaint):it.kind==='heal'?buildHealMesh(it,true):buildItemMesh(it);
      if(this.char.pilot&&it.kind==='weapon'){
        prop.updateMatrixWorld(true);
        prop.userData.pilotSight=FortzoneModels.sightCenter(prop,new THREE.Box3().setFromObject(prop),it).toArray();
      }
      this.char.gunMount.add(prop);
    }
  }

  // Cosmetic third-person animation follows the authoritative reload timer.
  // The original hand socket and gameplay state are not moved.
  updateHeldVisual(dt=.016){
    if(this.char.pilot)return;
    const mesh=this.char.gunMount.children[0],weapon=this.weapon;
    if(!mesh||!weapon||this.visualItem()?.kind!=='weapon'){
      this.magazineOwner=null;this.magazineMotion=null;return;
    }
    const state=mesh.userData.heldMotion??={base:mesh.quaternion.clone(),position:mesh.position.clone(),blend:0};
    const remaining=Number.isFinite(weapon.reload)?weapon.reload:0;
    const progress=remaining>0?Math.max(0,Math.min(1,1-remaining/1.3)):0;
    const target=remaining>0?Math.sin(Math.PI*progress):0;
    state.blend+=(target-state.blend)*(1-Math.exp(-Math.max(0,Math.min(.1,dt))*20));
    if(Math.abs(state.blend)<.0001)state.blend=0;
    mesh.quaternion.copy(state.base).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.18*state.blend,weaponClass(weapon)==='melee'?1.05*Math.sin(Math.PI*Math.max(0,this.swingT)/.36):0,.22*state.blend)));
    mesh.position.copy(state.position);
    if(this.magazineOwner!==mesh){
      this.magazineOwner=mesh;
      this.magazineMotion=FortzoneModels.magazineTrack(mesh);
    }
    if(this.magazineMotion&&(remaining>0||state.socket)){
      const socket=this.magazineMotion.move(progress);
      state.socket=remaining>0?socket:null;
    }
  }

  gearKey(item){
    if(item?.kind!=='weapon')return -1;
    const cls=weaponClass(item);
    return cls==='melee'?3:['pistola','revolver'].includes(cls)?2:-1;
  }
  quickKit(){
    const find=types=>this.slots.findIndex((it,i)=>i>=2&&it?.kind==='weapon'&&types.includes(weaponClass(it)));
    return [0,1,find(['pistola','revolver']),find(['melee'])];
  }
  selectSlot(i) {
    if(i===2||i===3){
      const slot=this.quickKit()[i];
      if(slot<0)return;
      if(slot===this.activeSlot&&!BattleEvents.equipped(this))return this.selectUnarmed();
      BattleEvents.stow(this);this.activeSlot=slot;this.healing=null;this.refreshHeld();return;
    }

    if (!Number.isInteger(i)||i<0||i>1) return;
    if (!this.slots[i] || (i===this.activeSlot&&!BattleEvents.equipped(this))) {this.selectUnarmed();return;}
    BattleEvents.stow(this);
    if(this===game.player&&this.activeSlot!==i)AudioSys.play("gear");
    this.activeSlot = i;
    this.healing = null;
    this.refreshHeld();
  }

  pickupItem(item,to=null) {
    const gear=this.gearKey(item);
    if(gear>=0){
      const held=this.quickKit()[gear];
      const slot=held>=0?held:this.slots.findIndex((v,i)=>i>=2&&!v);
      if(slot<0)return false;
      if(held>=0)this.dropInventoryItem(this.slots[held]);
      this.slots[slot]=item;
      this.activeSlot=slot;this.healing=null;BattleEvents.stow(this);
      this.refreshHeld();this.montarCarregadorDaBolsa();
      return true;
    }
    if(item.kind==="resource")return FZ22Survival.take(this,item);
    /* 2.4.9: o 'to!=null' aqui barrava justamente o caso de apanhar do chao,
       que e quando o jogador nao escolheu destino nenhum. O resto deste bloco
       sempre esteve escrito para esse caso -- a lista de tentativas comeca
       pela arma na mao, e o 'if(previous&&to===null)continue' existe para nao
       trocar sozinho a mira que ja esta montada. So a guarda nao deixava
       chegar ate aqui, e por isso o carregador caia na bolsa e era preciso
       arrastar ate a arma no TAB. Agora encaixa sozinho; se nenhuma das duas
       armas aceita, segue para a bolsa como antes. */
    if(item.kind==='attachment'&&to!=='bag'){
      const bit=attachmentBit(item.id),a=this.activeSlot===1?1:0;
      const choices=to===null?[a,1-a]:[to];
      for(const i of choices){
        if(i<0||!this.quickKit().includes(i))return false;
        const w=this.slots[i];if(!bit||w?.kind!=='weapon'||(w.attachments&bit))continue;
        const previous=(bit&opticMask)?opticID(w.attachments):null;
        if(previous&&to===null)continue;
        const next=(previous?w.attachments&~opticMask:w.attachments)|bit;
        if(!validParts(w,next))continue;
        if(previous)this.dropInventoryItem(makeAttachment(previous));
        w.attachments=next;this.refreshHeld();return true;
      }
      if(to!==null)return false;
    }
    if(item.kind==='ammo'){
      if(!ARMORY.get(item.id)?.cap||!Number.isInteger(item.usesLeft)||item.usesLeft<1||item.usesLeft>AMMO_STACK)return false;
      const dest=this.slots.findIndex((s,i)=>i>=2&&s?.kind==='ammo'&&compatibleAmmo(s.id,item.id)&&s.usesLeft+item.usesLeft<=AMMO_STACK);
      if(dest>=0){this.slots[dest]=makeAmmo(item.id,this.slots[dest].usesLeft+item.usesLeft);return true;}
    }
    if(item.kind==='grenade')return BattleEvents.grant(this,item.id);
    if(['helmet','vest'].includes(item.kind)){
      const old=this.armor[item.kind];
      if(![1,2,3].includes(item.level)||!(item.durability>0))return false;
      if(old&&old.durability>0&&(old.level>item.level||(old.level===item.level&&old.durability>=item.durability)))return false;
      if(old&&old.durability>0)this.dropInventoryItem(old);
      this.armor[item.kind]=item;if(item.kind==='vest')this.resizeInventory();this.refreshArmor();return true;
    }
    if(item.kind==='backpack'){
      if(![1,2,3].includes(item.level)||item.level<=this.backpackLevel)return false;
      const previous=this.backpackLevel;this.backpackLevel=item.level;
      this.resizeInventory();
      if(previous)this.dropInventoryItem(makeBackpack(previous));
      this.refreshArmor();return true;
    }
    const idx=this.slots.findIndex((s,i)=>!s&&(i>=2||item.kind==='weapon'));
    if(idx<0)return false;
    this.slots[idx]=item;
    if(idx<2){this.activeSlot=idx;this.healing=null;this.refreshHeld();}
    // Apanhou a arma e ja tinha o carregador na bolsa: monta na hora.
    if(item.kind==='weapon')this.montarCarregadorDaBolsa();
    return true;
  }
  /* Encaixa sozinho um carregador que ja esteja na bolsa numa arma que esteja
     sem. Chamado ao apanhar a arma e na recarga: pegar a arma e o carregador
     tem de bastar, sem passar pelo TAB. Devolve true se montou alguma coisa. */
  montarCarregadorDaBolsa(){
    let montou=false;
    for(const i of [this.activeSlot===1?1:0,this.activeSlot===1?0:1]){
      const w=this.slots[i];
      if(w?.kind!=='weapon'||!w.looseMag||(w.attachments&2))continue;
      const j=this.slots.findIndex((s,k)=>k>=2&&s?.kind==='attachment'&&attachmentBit(s.id)===2);
      if(j<0)continue;
      if(!validParts(w,w.attachments|2))continue;
      w.attachments|=2;this.slots[j]=null;montou=true;
    }
    if(montou)this.refreshHeld();
    return montou;
  }
  refreshArmor(){
    if(this.char.pilot)return;
    const kinds=['helmet','vest','backpack'],levels=kinds.map(k=>this.equipmentLevel(k)),key=JSON.stringify([this.characterId,...levels,...kinds.map((k,i)=>fortzoneGearSkin(this.cosmetics,k,levels[i]))]);
    if(key===this.armorKey&&this.armorVisual?.parent===this.mesh)return;
    for(const part of this.armorParts||[]){part.removeFromParent();disposeScene(part);}
    if(this.armorVisual){this.armorVisual.removeFromParent();disposeScene(this.armorVisual);}
    this.char.setHelmet?.(0);this.armorParts=[];this.armorVisual=new THREE.Group();this.armorKey=key;this.mesh.add(this.armorVisual);
    for(let i=0;i<kinds.length;i++){const part=attachCharacterEquipment(this.char,kinds[i],levels[i],this.cosmetics);if(part)this.armorParts.push(part);}
  }
  armorDamage(damage,head){
    const k=head?'helmet':'vest',a=this.armor[k];if(!a||a.durability<=0)return damage;
    const absorbed=Math.min(a.durability,damage*[0,.2,.35,.5][a.level]);
    a.durability=Math.max(0,a.durability-absorbed);if(k==='vest'&&a.durability===0)this.resizeInventory();this.refreshArmor();return damage-absorbed;
  }
  equipmentLevel(kind){
    if(kind==='backpack')return this.backpackLevel;
    return ['helmet','vest'].includes(kind)&&this.armor[kind]?.durability>0?this.armor[kind].level:0;
  }
  dropInventoryItem(item){
    if(item?.kind==='weapon')item.reload=0;
    // Spread overflow on the current floor, with distinct pickup coordinates.
    let x,z,y;for(let i=0;i<96;i++){const angle=game.camYaw+i*2.399963229728653,r=1.2+.12*Math.floor(i/12);x=this.pos.x+Math.sin(angle)*r;z=this.pos.z+Math.cos(angle)*r;y=groundAt(x,z,this.pos.y);if(!game.pickups.some(pk=>Math.abs(pk.baseY-y)<.3&&Math.hypot(pk.x-x,pk.z-z)<.12))break;}
    spawnPickup(game,x,z,item,y);
  }
  resizeInventory(){
    const capacity=battleInventoryCapacity(this.backpackLevel,this.equipmentLevel('vest'));
    if(this.slots.length>capacity){
      const held=this.slots.slice(0,2),stored=this.slots.slice(2).filter(Boolean);
      for(const item of stored.slice(capacity-2))this.dropInventoryItem(item);
      this.slots=held.concat(stored.slice(0,capacity-2));this.healing=null;
    }
    while(this.slots.length<capacity)this.slots.push(null);
  }
  canDropEquipment(kind){
    if(!this.equipmentLevel(kind))return false;
    return true;
  }
  inventoryAction(action){
    if(!this.alive||this.phase!=='playing'||!action)return false;
    if(action.kind==='cargo253'||action.kind==='lift253')return FZ253.action(this,action);
    if(action.kind==='unarmed'){this.selectUnarmed();return true;}
    if(action.kind==='cancelHeal'){if(!this.healing)return false;this.healing=null;return true;}
    if(action.kind==='dropEquipment'){
      const kind=action.equipment,level=this.equipmentLevel(kind);
      if(!['helmet','vest','backpack'].includes(kind)||!Number.isInteger(action.level)||level!==action.level||!this.canDropEquipment(kind))return false;
      const item=kind==='backpack'?makeBackpack(level):this.armor[kind];
      this.dropInventoryItem(item);
      this.healing=null;
      if(kind==='backpack'){
        this.backpackLevel=0;
      }else this.armor[kind]=null;
      this.resizeInventory();
      this.refreshArmor();return true;
    }
    if(!Number.isInteger(action.from)||action.from<0||action.from>=this.slots.length)return false;
    const from=action.from;
    if(action.kind==='detach'){
      const w=this.slots[from],bit=attachmentBit(action.id);
      if(!this.quickKit().includes(from)||w?.kind!=='weapon'||!bit||!(w.attachments&bit))return false;
      const to=action.to===undefined?this.slots.findIndex((item,i)=>i>=2&&!item):action.to;
      if(action.ground===true&&action.to!==undefined)return false;
      const ground=action.ground===true||(action.to===undefined&&to===-1);
      if(!ground&&(!Number.isInteger(to)||to<2||to>=this.slots.length||this.slots[to]))return false;
      if(bit===2){
        const limit=w.looseMag?0:ARMORY.get(w.typeId).cap;if(w.looseMag)w.reload=0;
        if(w.ammo>limit){
          const extra=makeAmmo(w.typeId,w.ammo-limit);
          const dest=this.slots.findIndex((v,i)=>i>=2&&i!==to&&!v);
          if(dest<0)this.dropInventoryItem(extra);else this.slots[dest]=extra;w.ammo=limit;
        }
      }
      const part=makeAttachment(action.id);if(ground)this.dropInventoryItem(part);else this.slots[to]=part;
      w.attachments&=~bit;w.ammo=Math.min(w.ammo,magazineSize(w));this.refreshHeld();return true;
    }else if(action.kind==='attach'){
      const part=this.slots[from],to=action.to,w=this.slots[to];
      if(from<2||part?.kind!=='attachment'||!Number.isInteger(to)||to<0||!this.quickKit().includes(to))return false;
      const plan=attachmentPlan(w,part.id);
      if(!plan)return false;
      // Reuse the incoming part's slot even if the backpack is full.
      this.slots[from]=plan.replaced?makeAttachment(plan.replaced):null;
      w.attachments=plan.bits;this.refreshHeld();return true;
    }else if(action.kind==='equipArmor'){
      const item=this.slots[from];if(from<2||!item||!['helmet','vest'].includes(item.kind)||![1,2,3].includes(item.level)||!(item.durability>0))return false;
      const old=this.armor[item.kind];this.armor[item.kind]=item;this.slots[from]=old?.durability>0?old:null;this.healing=null;if(item.kind==='vest')this.resizeInventory();this.refreshArmor();return true;
    }else if(action.kind==='useHeal'){
      const item=this.slots[from];if(item?.kind!=='heal'||this.healing||item.usesLeft<=0)return false;
      const cur=item.stat==='shield'?this.shield:this.hp;if(cur>=item.cap)return false;
      this.healing={left:item.castTime,total:item.castTime,item,slot:from};return true;
    }else if(action.kind==='swap'){
      const to=action.to;if(!Number.isInteger(to)||to<0||to>=this.slots.length||to===from)return false;
      if((to<2&&this.gearKey(this.slots[from])>=0)||(from<2&&this.gearKey(this.slots[to])>=0))return false;
      if((to<2&&this.slots[from]&&this.slots[from].kind!=='weapon')||(from<2&&this.slots[to]&&this.slots[to].kind!=='weapon'))return false;
      [this.slots[from],this.slots[to]]=[this.slots[to],this.slots[from]];
    }else if(action.kind==='drop'){
      if(!this.slots[from])return false;
      this.dropInventoryItem(this.slots[from]);this.slots[from]=null;
    }else return false;
    this.healing=null;this.refreshHeld();return true;
  }

  // --- fases aéreas ---
  startFreefall() {
    this.gliderCut=false;
    this.phase = 'freefall';
    this.vy = -2;this.airVX=0;this.airVZ=0;this.airTilt=0;this.airBoost=false;this.airMoving=false;
  }

  deployGlider() {
    if (this.phase !== 'freefall' || this.gliderCut) return;
    this.phase = 'glider';
    this.glider = makeGlider(0x3fa7ff,this.cosmetics?.gliderSkin);this.glider.userData.deploy=0;animateGlider(this.glider,0);
    this.mesh.add(this.glider);
    AudioSys.play('glider',this.pos);
  }

  cutGlider(){
    if(this.phase!=='glider')return false;
    if(this.glider){this.mesh.remove(this.glider);disposeScene(this.glider);this.glider=null;}
    this.phase='freefall';this.gliderCut=true;this.vy=Math.min(this.vy,-24);
    return true;
  }

  land() {
    recoverLandingOverlap(this,game.frameColliders||game.worldColliders);
    this.gliderCut=false;
    this.phase = 'playing';this.onGround=true;
    if (this.glider) {
      this.mesh.remove(this.glider);disposeScene(this.glider);
      this.glider = null;
    }
    this.mesh.rotation.x = 0;this.mesh.rotation.z=0;this.airVX=0;this.airVZ=0;
  }

  freeLookHeld(){
    return ['playing','glider','freefall'].includes(this.phase)&&this.vehicleId<0&&this.alive&&!invOpen&&!bigMapOpen&&heldBind('freeLook');
  }
  lookingAway(){
    return this.freeLookHeld()||Math.abs(this.lookYaw)+Math.abs(this.lookPitch)>.028;
  }
  lookAround(dx,dy){
    if(!this.freeLookHeld())return false;
    const cap=(this.prone?85:115)*Math.PI/180;
    this.lookX=clamp(this.lookX+dx,-cap,cap);
    this.lookY=clamp(this.lookY+dy,Math.max(-.82,-1.22-game.camPitch),Math.min(.66,1.35-game.camPitch));
    return true;
  }
  canKick(){
    return this.alive&&this.phase==='playing'&&this.prone&&this.onGround&&!this.visualItem()&&!this.healing&&
     this.vehicleId<0&&!invOpen&&!bigMapOpen&&!game.matchEnded;
  }
  tickPose(dt,predict){
    const enabled=this.phase==='playing'&&this.vehicleId<0&&!invOpen&&!bigMapOpen&&!(true&&this.pos.y<-.87);
    const free=this.freeLookHeld(),cap=(this.prone?85:115)*Math.PI/180;
    if(!free)this.lookX=this.lookY=0;
    this.lookX=clamp(this.lookX,-cap,cap);
    const approach=(x,target,k)=>Math.abs(x-target)<.0005?target:x+(target-x)*(1-Math.exp(-dt*k));
    this.lookYaw=approach(this.lookYaw,this.lookX,free?24:12);
    this.lookPitch=approach(this.lookPitch,this.lookY,free?24:12);
    const right=heldBind('interact');
    if(!heldBind('interact'))this.usedInteract=false;
    const side=enabled?Number(heldBind('leanLeft'))-Number(right):0;
    const roll=side&&this.prone&&heldBind('sprint')&&this.onGround;
    if(roll&&!this.rollLatch&&!this.kickT&&!this.rollT){this.rollDir=side;this.rollT=.84;}
    this.rollLatch=!!roll;
    if(!this.prone||!enabled)this.rollT=0;
    if(this.rollT>0){
      const distance=t=>.96*(.5+.5*Math.cos(Math.PI*t/.84));
      const before=distance(this.rollT);this.rollT=Math.max(0,this.rollT-dt);
      const step=(distance(this.rollT)-before)*this.rollDir;
      resolveMovement3D(this,Math.cos(game.camYaw)*step,-Math.sin(game.camYaw)*step,game.frameColliders);
    }
    const requested=this.rollT||this.kickT?0:side;
    const safe=(this.char.kiq||this.char.pilot)?primaryLeanLimit(this,requested,game.camYaw,game.frameColliders||game.worldColliders,(x,z,y,r)=>BattleAssets.solidAt(x,z,y,r)):requested;
    this.lean=approach(this.lean,safe,11);
    if((this.char.kiq||this.char.pilot)&&requested&&Math.abs(this.lean)>Math.abs(safe))this.lean=safe;
    this.eyeHeight=approach(this.eyeHeight,this.prone?.52:this.crouching?1.2:1.55,this.prone?6:8);
    if(input.kickQueued&&this.canKick()&&!this.kickT&&!this.rollT){
      this.kickT=1.06;this.kickSide=Math.abs(this.lean)>.1?Math.sign(this.lean):-this.kickSide;this.kickYaw=game.camYaw;
    }
    input.kickQueued=false;
    if(!this.canKick())this.kickT=0;
    if(this.kickT>0){
      const prior=this.kickT;this.kickT=Math.max(0,prior-dt);
      if(prior>.48&&this.kickT<=.48&&!predict){
        let target=null,range=1.9;
        for(const other of livingEntities()){
          if(other===this||other.phase!=='playing'||other.vehicleId>=0||Math.abs(other.pos.y-this.pos.y)>.65)continue;
          const x=other.pos.x-this.pos.x,z=other.pos.z-this.pos.z,d=Math.hypot(x,z);
          if(d<.01||d>=range||-(x*Math.sin(this.kickYaw)+z*Math.cos(this.kickYaw))<.72*d||!botLineClear(this.pos,other.pos))continue;
          target=other;range=d;
        }
        if(target)damageEntity(target,18,this,true,'kick',false,this.pos);
      }
    }
  }
  canGuard(){
    return !!(this.alive&&this.phase==='playing'&&!this.visualItem()&&!this.prone&&!invOpen&&this.vehicleId<0&&!game.matchEnded);
  }
  tickFists(dt,predictionOnly=false){
    this.fistGuard=this.canGuard()&&!!input.keys.Mouse2;
    this.punchCooldown=Math.max(0,(this.punchCooldown||0)-dt);
    this.punchT=this.fistGuard?Math.max(0,(this.punchT||0)-dt):0;
    if(!input.punchQueued)return;
    input.punchQueued=false;
    if(!this.fistGuard||this.punchCooldown>0)return;
    this.punchSide=this.punchSide===1?2:1;this.punchT=.32;this.punchCooldown=.46;
    if(predictionOnly)return;
    // Only the host resolves gameplay; no client-provided target or damage.
    this.contactHit(12,'fist',1.85);
  }
  contactHit(damage,id,range){
    let nearest=null,best=range;
    const fx=Math.sin(game.camYaw),fz=Math.cos(game.camYaw);
    for(const target of livingEntities()){
      if(target===this||target.phase!=='playing'||target.vehicleId>=0)continue;
      const dx=target.pos.x-this.pos.x,dz=target.pos.z-this.pos.z,d=Math.hypot(dx,dz);
      if(d>=best||d<.001||Math.abs(target.pos.y-this.pos.y)>.8||(dx*fx+dz*fz)/d<.64||!botLineClear(this.pos,target.pos))continue;
      nearest=target;best=d;
    }
    if(nearest)damageEntity(nearest,damage,this,true,id,false,this.pos);
  }
  tickHealing(dt){
    if(this.energyLeft>0&&this.alive&&!this.downed){
      const gain=Math.min(dt,this.energyLeft);
      this.hp=Math.min(100,this.hp+gain);
      this.energyLeft-=gain;
    }
    // One authoritative timer, including both vehicle seats.
    if (this.healing) {
      const h = this.healing;
      if (this.slots[h.slot??this.activeSlot] !== h.item) {
        this.healing = null;
      } else {
        h.left -= dt;
        if (h.left <= 0) {
          if (h.item.stat === 'shield') {
            this.shield = Math.min(h.item.cap, this.shield + h.item.heal);
            this.energyLeft=Math.min(30,(this.energyLeft||0)+h.item.heal*.4);
          } else {
            this.hp = Math.min(h.item.cap, this.hp + h.item.heal);
          }
          h.item.usesLeft--;this.matchStats.heals++;
          AudioSys.play('heal',this.pos);
          if (h.item.usesLeft <= 0) {
            this.slots[h.slot??this.activeSlot] = null;
            this.refreshHeld();
          }
          this.healing = null;
        }
      }
    }

  }
  update(dt, predictionOnly = false) {
    if (!this.alive) return;
    this.tickFists(dt,predictionOnly);
    if(BattleVehicles.drive(this,dt,predictionOnly)){
      if(!predictionOnly)this.tickHealing(dt);
      if(this.heldVisualKey!==this.visualHeldKey())this.syncMesh(false,dt);return;
    }

    const yaw = game.camYaw;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    // direita = forward × up
    const rxv = -fz;
    const rzv = fx;

    let mx = 0;
    let mz = 0;
    if (heldBind('moveForward')) { mx += fx;  mz += fz; }
    if (heldBind('moveBack')) { mx -= fx;  mz -= fz; }
    if (heldBind('moveRight')) { mx += rxv; mz += rzv; }
    if (heldBind('moveLeft')) { mx -= rxv; mz -= rzv; }
    const len = Math.hypot(mx, mz) || 1;
    mx /= len;
    mz /= len;
    const hasMove = Math.hypot(mx, mz) > 0.01 && (heldBind('moveForward') || heldBind('moveLeft') || heldBind('moveBack') || heldBind('moveRight'));

    // ---------- NO ÔNIBUS ----------
    if (this.phase === 'bus') {
      this.pos.copy(game.bus.group.position).add(new THREE.Vector3(0, -3.2, 0));
      if (input.jumpQueued) {
        input.jumpQueued = false;
        this.startFreefall();
      }
      this.syncMesh(false,dt);
      return;
    }

    if(this.phase==='glider'||this.phase==='freefall')this.tickPose(dt,predictionOnly);
    // ---------- SOLTAR PARAQUEDAS ----------
    if(input.cutGliderQueued){input.cutGliderQueued=false;this.cutGlider();}
    if(this.phase==='freefall'&&this.gliderCut){
      input.jumpQueued=false;
      const priorY=this.pos.y,blend=1-Math.exp(-dt*5);
      this.airVX=(this.airVX||0)+(mx*8-(this.airVX||0))*blend;
      this.airVZ=(this.airVZ||0)+(mz*8-(this.airVZ||0))*blend;
      resolveMovement3D(this,this.airVX*dt,this.airVZ*dt,game.frameColliders);
      const ground=groundAt(this.pos.x,this.pos.z,priorY);
      this.vy=Math.max(-38,this.vy-22*dt);this.pos.y=priorY+this.vy*dt;
      if(this.pos.y<=ground){this.pos.y=ground;this.vy=0;this.land();this.onGround=true;}
      this.syncMesh(false,dt);return;
    }

    // ---------- QUEDA LIVRE ----------
    if (this.phase === 'freefall') {
      const priorY=this.pos.y;
      const dive=hasMove?Math.max(0,Math.min(1,-game.camPitch/1.1)):0;
      const boost=heldBind('sprint')&&!!hasMove;this.airBoost=boost;this.airMoving=!!hasMove;
      const terminal=hasMove?-16-38*dive-(boost?12:0):-26,forward=hasMove?(34-19*dive)*(boost?1.28:1):0;
      this.vy+=(terminal-this.vy)*(1-Math.exp(-dt*1.8));
      const blend=1-Math.exp(-dt*3.5);
      this.airVX=(this.airVX||0)+(mx*forward-(this.airVX||0))*blend;
      this.airVZ=(this.airVZ||0)+(mz*forward-(this.airVZ||0))*blend;
      resolveMovement3D(this,this.airVX*dt,this.airVZ*dt,game.frameColliders);
      const ground = groundAt(this.pos.x, this.pos.z, priorY);
      this.pos.y = Math.max(ground,priorY+this.vy*dt);
      this.airTilt=(this.airTilt||0)+((hasMove?(boost?1.66+.25*dive:1.48+.18*dive):1.10)-(this.airTilt||0))*(1-Math.exp(-dt*5));this.mesh.rotation.x=this.airTilt;this.mesh.rotation.z+=( (heldBind('moveLeft')?.22:heldBind('moveRight')?-.22:0)-this.mesh.rotation.z)*(1-Math.exp(-dt*4));
      if (input.jumpQueued) {
        input.jumpQueued = false;
        this.deployGlider();
      } else if (this.pos.y - ground < 32) {
        this.deployGlider(); // abre sozinho perto do chão
      }
      this.syncMesh(false,dt);
      return;
    }

    // ---------- PLANANDO ----------
    if (this.phase === 'glider') {
      input.jumpQueued = false; // evita pular sozinho ao pousar
      this.mesh.rotation.x+=((hasMove?.22:.05)-this.mesh.rotation.x)*(1-Math.exp(-dt*5));this.mesh.rotation.z+=((heldBind('moveLeft')?.16:heldBind('moveRight')?-.16:0)-this.mesh.rotation.z)*(1-Math.exp(-dt*4));
      this.vy += ((hasMove?-3.8:-5.5) - this.vy) * Math.min(1, dt * 5);
      const priorY=this.pos.y;
      const blend=1-Math.exp(-dt*2.5);this.airVX=(this.airVX||0)+(mx*20-(this.airVX||0))*blend;this.airVZ=(this.airVZ||0)+(mz*20-(this.airVZ||0))*blend;resolveMovement3D(this,this.airVX*dt,this.airVZ*dt,game.frameColliders);
      const ground = groundAt(this.pos.x, this.pos.z, priorY);
      this.pos.y=priorY+this.vy*dt;
      if (this.pos.y <= ground) {
        this.pos.y = ground;
        this.vy = 0;
        this.land();
      }
      this.syncMesh(false,dt);
      return;
    }

    // ---------- JOGANDO ----------
    if(this.traversal){
      const v=this.traversal,t=Math.min(1,(v.time+=dt)/v.duration),q=v.sample(t);
      input.jumpQueued=false;this.vy=0;this.running=false;
      if(v.edge.removed||v.blocked(q)){
        this.pos.copy(v.from);this.traversal=this.ledge=null;this.onGround=false;
      }else{
        this.pos.copy(q);this.onGround=t===1;
        const weight=this.char.kiq?THREE.MathUtils.smoothstep(t,0,.16)*(1-THREE.MathUtils.smoothstep(t,.30,.49)):THREE.MathUtils.smoothstep(t,0,.12)*(1-THREE.MathUtils.smoothstep(t,.24,.48));
        this.ledge={t,weight,kind:v.kind,y:(v.top??v.edge.top)-q.y,z:v.lip-Math.hypot(q.x-v.from.x,q.z-v.from.z)};
        if(this.onGround)this.traversal=this.ledge=null;
      }
      this.syncMesh(false,dt);return;
    }
    // A conservative horizontal collision footprint prevents the lying mesh
    // from being inserted through a wall. Releasing X stands only when clear.
    const blockedStance=(radius,height)=>BattleAssets.blockedAt(this.pos.x,this.pos.z,this.pos.y,radius,height)||nearbyColliders(game.frameColliders,this.pos.x,this.pos.z,radius).some(a=>!a.removed&&!a.supportOnly&&this.pos.y<a.top-.2&&(!Number.isFinite(a.bottom)||this.pos.y+height>=a.bottom)&&circleRectOverlapXZ(this.pos.x,this.pos.z,radius,a));
    const afloat=true&&this.pos.y<-.87;
    const wantsProne=!afloat&&(this.downed||heldBind('prone'))&&this.onGround&&!invOpen;
    this.prone=this.prone?(wantsProne||blockedStance(.5,1.45)):wantsProne&&!blockedStance(1.06,.68);
    const solo=!friendBattle&&!predictionOnly,fresh=!solo||FZ2Combat.stamina(this,dt,hasMove),sliding=solo&&!afloat&&!this.downed&&FZ2Combat.slide(this,dt,mx,mz);
    const wantsCrouch=!afloat&&(heldBind('crouch')||sliding);
    this.crouching=!this.prone&&(wantsCrouch||(this.crouching||this.height<2)&&blockedStance(.5,2));
    this.radius=this.prone?1.06:.5;this.height=this.prone?.68:this.crouching?1.45:2;
    this.running = !this.prone&&!this.crouching&&heldBind('sprint')&&!!hasMove&&!invOpen&&fresh&&!this.downed&&!(solo&&(input.mouseDown&&this.weapon||standardAiming()||sniperAiming()||this.weapon?.reload>0));
    if(afloat)this.prone=this.crouching=false;
    this.tickPose(dt,predictionOnly);
    const targetSpeed=afloat?(this.running?4.4:2.85):this.prone?this.speed*.24:this.crouching?(this.char.kiq?1.55:this.speed*.5):this.running?this.speed*1.55:input.keys.ControlLeft&&!Object.values(binds).includes('ControlLeft')?1.7:this.speed;
    const load=solo&&!afloat&&this.weapon?FZ2Combat.stats(this.weapon).weight*(standardAiming()||sniperAiming()?.62:1):1;
    const pace=solo&&!afloat&&!sliding?(heldBind('moveBack')?.76:heldBind('moveForward')?1:.89):1;
    this.moveBlend+=((hasMove?targetSpeed*load*pace:0)-this.moveBlend)*(1-Math.exp(-dt*(hasMove?15:25)));
    const oldX=this.pos.x,oldZ=this.pos.z;
    if(solo&&!afloat&&!sliding&&hasMove)[mx,mz]=Campo.motion(this,mx,mz,dt);
    else this.dirX=this.dirZ=0;
    let speed=this.moveBlend;
    if(sliding){const k=this.slideT/.72;speed=4+8.6*k*k**.4;resolveMovement3D(this,this.slideX*speed*dt,this.slideZ*speed*dt,game.frameColliders);}

    if (hasMove && !invOpen&&!this.kickT&&!this.rollT&&!sliding) {
      resolveMovement3D(this, mx * speed * dt, mz * speed * dt, game.frameColliders);
    }

    // gravidade / pulo (chão dinâmico: terreno, pisos, rampas, telhados)
    let ground = groundAt(this.pos.x, this.pos.z, this.pos.y);
    if(afloat&&ground<-.87){
      const floor=terrainHeight(this.pos.x,this.pos.z);
      const vertical=Number(heldBind('jump'))-Number(heldBind('crouch'));
      this.diveVelocity=((this.diveVelocity||0)-vertical*2.35)*Math.exp(-dt*10)+vertical*2.35;
      ground=clamp(this.pos.y+this.diveVelocity*dt,Math.min(-1.12,floor+.38),-1.12);
      this.pos.y=ground;this.vy=0;
      this.swimPitch=-this.diveVelocity*.145;
    }else{this.diveVelocity=0;this.swimPitch=0;}
    if(this.char.kiq&&!predictionOnly){
      const underwater=afloat&&this.pos.y<-1.50;
      this.oxygen=clamp((this.oxygen??100)+dt*(underwater?-4:28),0,100);
      if(underwater&&this.oxygen===0)damageEntity(this,dt*8,'drowning',false);
      if(!this.alive)return;
    }
    this.vy -= 22 * dt;
    const nextY=this.pos.y+this.vy*dt;
    if(this.vy>0){
      const ceiling=BattleAssets.ceilingAt(this.pos.x,this.pos.z,this.pos.y,this.pos.y+this.height,nextY+this.height,this.radius);
      if(Number.isFinite(ceiling)){this.pos.y=Math.max(this.pos.y,ceiling-this.height-.08);this.vy=0;}
      else this.pos.y=nextY;
    }else this.pos.y=nextY;
    if (this.pos.y <= ground || (this.onGround&&this.vy<=0&&this.pos.y-ground<.29)) {
      this.pos.y = ground;
      if(solo&&this.vy<-9&&!this.onGround){FZ2Combat.landed(this,this.vy);if(!this.alive)return;}
      this.vy = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }
    if (input.jumpQueued) {
      input.jumpQueued = false;
      if (this.onGround && !this.crouching&&!this.prone&&!afloat&&!this.downed) {
        if(!this.launchT&&(!hasMove||mx*fx+mz*fz>.55)&&!this.kickT&&!this.rollT&&!invOpen){
          this.traversal=planLedge(this,yaw,game.frameColliders,groundAt);
          if(this.traversal){this.onGround=false;this.vy=0;
          if(this.char.kiq){const v=this.traversal;this.ledge={t:0,weight:0,kind:v.kind,y:v.top-this.pos.y,z:v.lip};}this.syncMesh(false,dt);return;}
        }
        if(!this.launchT)this.launchT=.105;
      }
    }
    if(this.launchT>0){
      const can=this.onGround&&!this.prone&&!this.crouching&&!afloat;
      this.launchT=can?Math.max(0,this.launchT-dt):0;
      if(can&&!this.launchT){
        this.vy=8.5;this.onGround=false;AudioSys.play('jump',this.pos);
      }
    }

    if(true&&this.pos.y<-.87){
      this.crouching=this.prone=false;this.swing=0;
      input.punchQueued=false;
      this.syncMesh(hasMove,dt);return;
    }
    // O convidado prevê só movimento. Dano, loot, cura e construção ficam no host.
    if (predictionOnly) { this.syncMesh(hasMove && this.onGround, dt); return; }

    // ---------- clique esquerdo: atirar / curar ----------
    this.fireCooldown -= dt;
    for(const w of this.slots)if(w?.kind==='weapon'&&w.reload>0){const was=w.reload;w.reload=Math.max(0,was-dt*FZ2Gestos.ritmo(w));
      if(w.reload===0)finishLoad(this,w);
      if(this===game.player&&this.weapon===w&&typeof AudioSys!=='undefined'){
        for(const beat of [1.3,.96,.38,.11])if(was>=beat&&w.reload<beat)AudioSys.reloadSound?.(w.typeId,beat);
      }}
    if (this.swingT > 0) this.swingT -= dt;

    if (input.mouseDown && !invOpen && !this.healing&&!this.downed&&!BattleEvents.equipped(this)) {
      const it = this.item;
      if (it?.kind === 'weapon') {
        if(weaponClass(it)==='melee'){
          if(this.fireCooldown<=0){
            this.swingT=.36;this.fireCooldown=it.fireRate;
            if(!predictionOnly){this.contactHit(it.damage,it.typeId,it.typeId==='pan'?2.04:1.92);AudioSys.shot(it.typeId,this===game.player?null:this.pos);}
          }
        }else{
        if(it.ammo<=0&&!it.reload&&this.fireCooldown<=0){
          this.fireCooldown=.35;
          if(this===game.player&&typeof AudioSys!=='undefined')AudioSys.play('empty');
        }
        if (this.fireCooldown <= 0 && it.ammo>0 && !it.reload&&FZ2Combat.mayFire(this,it)) {
          const aimPoint = aimRaycast(); // ponto exato sob a mira
          const muzzle=this.pos.clone();muzzle.y+=this.eyeHeight??1.55;
          const ray=aimPoint.clone().sub(muzzle),distance=ray.length();
          ray.normalize();
          for(let d=.05;d<Math.min(.71,distance);d+=.05){
            const q=muzzle.clone().addScaledVector(ray,d),r=.055;
            if(BattleAssets.solidAt(q.x,q.z,q.y,r)||nearbyColliders(game.worldColliders,q.x,q.z,r).some(a=>!a.removed&&!a.supportOnly&&!a.glass&&q.y<coastContact(a,q.x,q.z,r)+r&&q.y>=(a.bottom??-Infinity)-r&&circleRectOverlapXZ(q.x,q.z,r,a))){this.fireCooldown=.09;break;}
          }
          if(distance<.71)this.fireCooldown=.09;
          if(this.fireCooldown>0){if(this===game.player)FZ2HUD.toast('Cano obstruído');}
          else
          if(it.typeId==='flare'&&!BattleEvents.requestSupply(this,muzzle,aimPoint)){
            this.fireCooldown=.35;
          }else{
            it.ammo--;this.fireCooldown=it.fireRate;this.shotAt=performance.now();this.shotSeq=(this.shotSeq||0)+1;
            fireWeapon(this,muzzle,aimPoint.sub(muzzle).normalize(),it,FZ2Combat.spread(this));FZ2Combat.fired(this,it);
          }
          
        }
        }
      } else if (it?.kind === 'heal' && !this.healing) {
        const cur = it.stat === 'shield' ? this.shield : this.hp;
        if (cur < it.cap) this.healing = { left: it.castTime, total: it.castTime, item: it };
      }
    }

    this.tickHealing(dt);


    // Alternar a arma: a segunda pressão guarda sem descartar.
    if (input.slotQueued >= 0) {
      this.selectSlot(input.slotQueued);
      input.slotQueued = -1;
    }
    this.syncMesh(hasMove && this.onGround && Math.hypot(this.pos.x-oldX,this.pos.z-oldZ)>.0005, dt);
  }

  syncMesh(walking, dt = 0.016) {
    this.refreshArmor();if(this.heldVisualKey!==this.visualHeldKey())this.refreshHeld();this.walking=!!walking;animateGlider(this.glider,dt);
    const vehicle=BattleVehicles.current(this);if(vehicle){BattleVehicles.sync(this,vehicle);return;}
    const swimming=true&&this.phase==='playing'&&this.pos.y<-.87;
    this.char.gunMount.visible=this.phase==='playing'&&!swimming;
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.order='YXZ';
    const angle=this.traversal?this.traversal.yaw:this.kickT?this.kickYaw:game.camYaw;
    if(this.traversal||this.bodyYaw===undefined||this.phase!=='playing'||swimming)this.bodyYaw=angle;
    const delta=Math.atan2(Math.sin(angle-this.bodyYaw),Math.cos(angle-this.bodyYaw));
    this.bodyYaw=angle-clamp(delta*Math.exp(-dt*(this.prone?6:13)),-.72,.72);
    this.mesh.rotation.y=this.bodyYaw;
    if(this.char.kiq&&this.phase==='playing'){this.mesh.rotation.x=0;this.mesh.rotation.z=0;}
    const turn=angle-this.bodyYaw;
    const floor=(x,z)=>{
      const c=Math.cos(this.bodyYaw),s=Math.sin(this.bodyYaw);
      const h=groundAt(this.pos.x+c*x+s*z,this.pos.z-s*x+c*z,this.pos.y+.18)-this.pos.y;
      return Number.isFinite(h)?clamp(h,-.32,.32):0;
    };

    // Physical crouch height, separate from articulated mesh pose.
    this.mesh.scale.y=1;
    this.height=this.phase==='playing'?(this.prone?.68:this.crouching?1.45:2):2;this.radius=this.phase==='playing'&&this.prone?1.06:.5;

    const emote=this.phase==='playing'&&!walking&&!this.running&&this.onGround&&!this.crouching&&!this.prone&&(!input.mouseDown||this!==game.player)&&performance.now()<(this.emoteUntil||0)?(this.char.kiq&&this.currentGesture||this.cosmetics?.emote):null;
    if(!emote)this.emoteUntil=0;
    if(emote)this.char.gunMount.visible=false;
    this.updateHeldVisual(dt);
    this.pickupT=Math.max(0,(this.pickupT||0)-dt);
    if(this.traversal||this.remoteLedge)this.char.gunMount.visible=false;
    this.char.animate?.({fatigue:1-Math.max(0,Math.min(100,this.stamina??100))/100,gestureTime:emote?4-(this.emoteUntil-performance.now())/1000:0,swimPitch:this.swimPitch,submerged:swimming&&this.pos.y<-1.55,cast:this.healing||this.remoteCast,ledge:this.ledge||this.remoteLedge,recoil:Math.max(0,1-(performance.now()-(this.shotAt??-1e5))/140),aim:this.friendRemote?(this.char.kiq&&this.remoteAiming!==undefined?this.remoteAiming:!!input.remoteScope):(typeof scopeHeld!=='undefined'&&scopeHeld),pickup:!this.prone&&this.onGround&&!this.traversal?Math.sin(Math.PI*this.pickupT/.52):0,lookYaw:this.lookYaw,lookPitch:this.lookPitch,turn,lean:this.lean,
      rollT:this.rollT,rollDir:this.rollDir,kickT:this.kickT,kickSide:this.kickSide,launchT:this.launchT,
      floor:this.onGround&&!swimming?floor:null,swimming,moving:walking&&!this.rollT&&!this.kickT,running:this.running,grounded:this.onGround,vy:this.vy,dt,phase:this.phase,airBoost:this.airBoost,airMoving:this.airMoving,pitch:game.camPitch,crouch:this.crouching,swing:this.swingT,guard:this.fistGuard&&this.canGuard(),punch:this.punchT,punchSide:this.punchSide,weapon:!emote&&(this.visualItem()?.kind==='weapon'||BattleEvents.equipped(this)),heldKind:this.visualItem()?.kind,reload:this.weapon?.reload||0,prone:this.prone,emote});

    // 2.4.8: mesma divisao dos bots -- perna do clipe, tronco do procedural.
    // So entra no passo simples; rolamento, chute, borda, emote e nado
    // continuam inteiros no codigo, que e quem sabe faze-los.
    this.passoClipe(walking&&!this.rollT&&!this.kickT,swimming,dt,emote);
    if(!this.char.pilot&&!this.char.kiq&&(swimming||this.boia))boiar(this,swimming,walking,dt);

    const ground = this.phase === 'playing'
      ? groundAt(this.pos.x, this.pos.z, this.pos.y)
      : terrainHeight(this.pos.x, this.pos.z);
    updateContactShadow(this,ground,game.camYaw);if(swimming)this.shadow.visible=false;

    if (this.flash > 0) this.flash -= dt;
    const f2 = Math.max(0, this.flash / 0.12) * 0.9;
    for (const m of this.char.mats) m.emissive?.setRGB(f2, f2, f2);
  }

  passoClipe(moving,swimming,dt,emote){
    if(this.char.pilot)return;
    const ok=typeof OperatorAnim!=='undefined'&&OperatorAnim.pronto&&this.char?.group;
    if(!ok)return;
    if(Number.isInteger(this.vehicleId)&&this.vehicleId>=0){
      this.pernaNome=null;this.pernaPeso=0;
      this.clipeT=(this.clipeT||0)+Math.max(0,dt);
      this.clipeDir=Math.min(1,(this.clipeDir||0)+Math.max(0,dt)*5);
      OperatorAnim.pose(this.char,'Driving_Loop',this.clipeT,this.clipeDir);
      return;
    }
    this.clipeT=0;this.clipeDir=0;
    const anda=moving&&this.onGround&&!swimming&&!emote&&!this.prone&&
      !this.traversal&&!this.ledge&&!this.remoteLedge&&!this.swingT&&!this.punchT&&this.phase==='playing';
    if(!anda){
      if(this.pernaNome&&(this.pernaPeso||0)>0){
        this.pernaPeso=Math.max(0,this.pernaPeso-Math.max(0,dt)*6);
        this.pernaT=(this.pernaT||0)+Math.max(0,dt);
        if(this.pernaPeso>0)OperatorAnim.pose(this.char,this.pernaNome,this.pernaT,this.pernaPeso,{partes:'pernas'});
        else this.pernaNome=null;
      }
      return;
    }
    const antes=this.posAnt||(this.posAnt=this.pos.clone());
    const v=dt>0?Math.hypot(this.pos.x-antes.x,this.pos.z-antes.z)/dt:0;
    antes.copy(this.pos);
    let nome=this.crouching?'Crouch_Fwd_Loop':this.running?(v>(this.pernaNome==='Sprint_Loop'?4.8:5.6)?'Sprint_Loop':'Jog_Fwd_Loop'):'Walk_Loop';
    if(!OperatorAnim.tem(nome))nome='Walk_Loop';
    if(!OperatorAnim.tem(nome))return;
    const ref=nome==='Sprint_Loop'?6.2:nome==='Jog_Fwd_Loop'?3.6:nome==='Crouch_Fwd_Loop'?1.3:1.5;
    if(this.pernaNome!==nome){this.pernaNome=nome;this.pernaPeso=0;}
    this.pernaT=(this.pernaT||0)+Math.max(0,dt)*Math.max(.55,Math.min(1.9,(v||ref)/ref));
    this.pernaPeso=Math.min(1,(this.pernaPeso||0)+Math.max(0,dt)*6);
    OperatorAnim.pose(this.char,nome,this.pernaT,this.pernaPeso,{partes:'pernas'});
  }

  die() {
    BattleVehicles.leave(this,true);
    this.alive = false;
    // 2.4.8: o corpo do jogador tambem cai com a animacao do pacote em vez de
    // sumir no ar. Quem assiste em terceira pessoa ve a queda.
    const temClipe=!this.char.pilot&&typeof OperatorAnim!=='undefined'&&OperatorAnim.pronto&&
      this.char?.group&&OperatorAnim.tem('Death01');
    if(this.char?.pilot)this.corpo={t:0,dur:2.37,some:11};else if(temClipe)this.corpo={t:0,dur:OperatorAnim.duracao('Death01')||1.6,some:11};
    this.mesh.visible = !!this.corpo;
    this.shadow.visible = false;
  }

  // Mesmo passo de corpo caido dos bots.
  corpseStep(dt){
    const c=this.corpo;if(!c)return;
    c.t+=Math.max(0,dt);
    if(this.char?.gunMount)this.char.gunMount.visible=false;
    if(this.char?.pilot){this.char.firstPerson(false);this.char.animate({death:c.t,dt,grounded:true,phase:'dead'});}else OperatorAnim.pose(this.char,'Death01',Math.min(c.t,c.dur-.02),1);
    this.mesh.rotation.x=0;
    this.mesh.position.set(this.pos.x,groundAt(this.pos.x,this.pos.z,this.pos.y+1),this.pos.z);
    if(c.t>c.some){
      const f=Math.max(0,1-(c.t-c.some));
      for(const m of this.char.mats){m.transparent=true;m.opacity=f;}
      if(f<=0){this.corpo=null;this.mesh.visible=false;
        for(const m of this.char.mats){m.transparent=false;m.opacity=1;}}
    }
  }
}



