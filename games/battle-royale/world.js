// world.js — terreno 3D, montanhas, cidades e objetos QUEBRÁVEIS que dão material:
// árvores → madeira · pedras → pedra · carros → ferro · prédios → pedra

let WORLD_SIZE = 800;
let HALF_WORLD = WORLD_SIZE / 2;

const MOUNTAINS = [
  { x: -240, z: -260, r: 130, h: 70 },
  { x: 280,  z: -180, r: 100, h: 52 },
  { x: 240,  z: 280,  r: 140, h: 80 },
  { x: -300, z: 230,  r: 95,  h: 45 },
  { x: 40,   z: -330, r: 110, h: 58 },
];

const CITIES = [
  { x: 30,   z: 40,   r: 60 },
  { x: -230, z: -60,  r: 48 },
  { x: 200,  z: -240, r: 45 },
  { x: -160, z: 230,  r: 42 },
  { x: 270,  z: 110,  r: 40 },
];

const CLASSIC_MOUNTAINS=MOUNTAINS.map(v=>({...v})),CLASSIC_CITIES=CITIES.map(v=>({...v}));
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function smooth01(t) { return t * t * (3 - 2 * t); }

// altura do terreno em qualquer ponto — função analítica
function classicBaseHeight(x, z) {
  let h =
    3.5 +
    2.2 * Math.sin(x * 0.02) * Math.cos(z * 0.023) +
    0.85 * Math.sin(x * 0.035 + 1.7) * Math.sin(z * 0.030 + 0.6);

  for (const m of MOUNTAINS) {
    const d2 = (x - m.x) * (x - m.x) + (z - m.z) * (z - m.z);
    h += m.h * Math.exp(-d2 / (m.r * m.r * 0.5));
  }

  for (const c of CITIES) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.r + 48) {
      const t = smooth01(clamp01((d - c.r) / 48));
      h = h * t + 1.2 * (1 - t);
    }
  }
  return h;
}

// Exactly the same triangle interpolation as the rendered classic terrain.
function terrainHeight(x,z){
 if(activeMapId!=='classic')return arenaHeight(x,z);
 const step=WORLD_SIZE/170,gx=(x+HALF_WORLD)/step,gz=(z+HALF_WORLD)/step,ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz;
 const sample=(i,j)=>classicBaseHeight(i*step-HALF_WORLD,j*step-HALF_WORLD);
 const a=sample(ix,iz),b=sample(ix+1,iz),c=sample(ix,iz+1),d=sample(ix+1,iz+1);
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
function isInCity(x, z) {
  return CITIES.some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
}

function isBlockedAt(x, z, r, colliders) {
  return colliders.some((a) => circleRectOverlapXZ(x, z, r, a));
}

// ---------- texturas procedurais ----------
const _texCache = {};

function makeWindowTexture(baseColor) {
  if (_texCache[baseColor]) return _texCache[baseColor];
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = baseColor;
  c.fillRect(0, 0, 128, 256);
  // sujeira/sombreamento leve para dar realismo
  for (let i = 0; i < 160; i++) {
    c.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`;
    c.fillRect(Math.random() * 128, Math.random() * 256, 6, 6);
  }
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 4; col++) {
      const lit = Math.random() < 0.25;
      c.fillStyle = lit ? '#f5e6a8' : '#18222e';
      c.fillRect(10 + col * 30, 12 + row * 30, 18, 20);
      c.fillStyle = 'rgba(255,255,255,0.18)';
      c.fillRect(10 + col * 30, 12 + row * 30, 18, 4); // reflexo do vidro
    }
  }
  c.fillStyle = 'rgba(0,0,0,0.35)';
  c.fillRect(0, 244, 128, 12);
  const tex = new THREE.CanvasTexture(cv);
  _texCache[baseColor] = tex;
  return tex;
}

// Keep the finished floor above the full ground footprint, not just its center.
function battleFoundationTop(x,z,w,d,heightAt){
 let high=heightAt(x,z);
 const nx=Math.max(1,Math.ceil(w/.75)),nz=Math.max(1,Math.ceil(d/.75));
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)high=Math.max(high,heightAt(x-w/2+w*i/nx,z-d/2+d*j/nz));
 return high+.08;
}
// Sample the complete footprint, including the interior, rather than just nine points.
function battleFoundationBottom(x,z,w,d,base,heightAt){
 let low=base-.12;
 const nx=Math.max(1,Math.ceil(w/1.5)),nz=Math.max(1,Math.ceil(d/1.5));
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)low=Math.min(low,heightAt(x-w/2+w*i/nx,z-d/2+d*j/nz)-.12);
 return low;
}
// A visible solid approach, with the same surface for movement and rendering.
function battleDoorApproach(scene,x,z,floor,heightAt,colliders,owned){
 const width=2.6,near=z-.04;
 let far=z+3,outer=heightAt(x,far);
 for(let i=0;i<8&&Math.abs(floor-outer)>(far-near)*.35;i++){far+=1.5;outer=heightAt(x,far);}
 if(Math.abs(floor-outer)<.12)return null;
 const length=far-near,verts=[],indices=[],n=Math.ceil(length/.25);
 for(let i=0;i<=n;i++){
  const t=i/n,zz=near+t*length,y=floor+(outer-floor)*t;
  for(const side of [-1,1]){const xx=x+side*width/2;verts.push(xx,y,zz,xx,Math.min(y-.1,heightAt(xx,zz)-.1),zz);}
  if(i<n){const a=i*4,b=a+4;indices.push(a,b,a+2,a+2,b,b+2,a,a+1,b,a+1,b+1,b,a+2,b+2,a+3,a+3,b+2,b+3);}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:0x82776a,side:THREE.DoubleSide}));scene.add(mesh);
 const a={minX:x-width/2,maxX:x+width/2,minZ:near,maxZ:far,bottom:Math.min(floor,outer)-.15,top:Math.max(floor,outer),supportOnly:true,doorApproach:true,surfaceY:(xx,zz)=>floor+(outer-floor)*clamp01((zz-near)/length)};
 colliders.push(a);owned.push(a);return mesh;
}
// Shared door and breakable window assemblies, deterministic order per map.
const BattleHouseParts=(()=>{
 function add(parts,scene,colliders,owned,kind,x,z,y,w,h,axis='x'){
  const group=new THREE.Group(),door=kind==='door',thick=door?.14:.08;
  const panel=new THREE.Mesh(new THREE.BoxGeometry(w-.06,h-.04,thick),new THREE.MeshLambertMaterial(door?{color:0x72533c}:{color:0x83c9e1,transparent:true,opacity:.42,depthWrite:false}));
  const frameMat=new THREE.MeshLambertMaterial({color:door?0x4a392b:0x4b6269});
  group.position.set(x,y,z);group.rotation.y=axis==='z'?Math.PI/2:0;
  const hinge=new THREE.Group();hinge.position.x=-w/2;panel.position.set(w/2,h/2,0);hinge.add(panel);group.add(hinge);
  if(door){const knob=new THREE.Mesh(new THREE.SphereGeometry(.065,8,6),new THREE.MeshLambertMaterial({color:0xc5a96b}));knob.position.set(w-.18,h*.48,.12);hinge.add(knob);}
  for(const side of [-1,1]){const frame=new THREE.Mesh(new THREE.BoxGeometry(.075,h,.18),frameMat);frame.position.set(side*w/2,h/2,0);group.add(frame);}
  const header=new THREE.Mesh(new THREE.BoxGeometry(w+.075,.075,.18),frameMat);header.position.y=h;group.add(header);
  if(!door){const sill=new THREE.Mesh(new THREE.BoxGeometry(w+.075,.075,.18),frameMat);group.add(sill);}
  scene.add(group);
  const a={minX:x-(axis==='x'?w:thick)/2,maxX:x+(axis==='x'?w:thick)/2,minZ:z-(axis==='x'?thick:w)/2,maxZ:z+(axis==='x'?thick:w)/2,bottom:y,top:y+h};
  const part={id:parts.length,kind,x,z,y,w,h,axis,group,hinge,collider:a,open:door,broken:false,removed:false};a.housePart=part;
  parts.push(part);owned.push(a);
  if(!door)colliders.push(a);else hinge.rotation.y=-Math.PI/2;
  return part;
 }
 function set(part,value,colliders,reindex=true){if(part.removed)return false;const door=part.kind==='door';if(door?part.open===value:part.broken===value)return false;if(!door&&part.broken&&!value)return false;
  if(door){part.open=value;part.hinge.rotation.y=value?-Math.PI/2:0;}else{part.broken=value;part.hinge.visible=!value;}
  const i=colliders.indexOf(part.collider);if(value){if(i>=0)colliders.splice(i,1);}else if(i<0)colliders.push(part.collider);
  if(reindex)prepareWorldCollisionIndex(colliders);return true;
 }
 function remove(part,colliders){if(part.removed)return;part.removed=true;const i=colliders.indexOf(part.collider);if(i>=0)colliders.splice(i,1);part.group.removeFromParent();disposeScene(part.group);}
 function nearby(p){let best=null,d=2.8;for(const a of game.world.houseParts||[]){if(a.removed||a.kind!=='door'||Math.abs(p.pos.y-a.y)>1.5)continue;const dist=Math.hypot(p.pos.x-a.x,p.pos.z-a.z);if(dist<d){best=a;d=dist;}}return best;}
 function toggle(p,part){if(!part||part.removed)return false;if(part.open&&livingEntities().some(e=>e.pos.y<part.collider.top&&e.pos.y+e.height>part.y&&circleRectOverlapXZ(e.pos.x,e.pos.z,e.radius+.05,part.collider)))return false;return set(part,!part.open,game.worldColliders);}
 function smash(part){if(!part||part.kind!=='window'||part.removed||part.broken)return false;if(!set(part,true,game.worldColliders))return false;spawnParticles(part.x,part.y+.5,part.z,0x9cd7ed,12,5);AudioSys.play('break');return true;}
 function melee(x,y,z){for(const a of game.world.houseParts||[]){if(a.kind==='window'&&!a.removed&&!a.broken&&y>=a.y-.35&&y<=a.y+a.h+.35&&circleRectOverlapXZ(x,z,1.1,a.collider))return smash(a);}return false;}
 function wire(){return (game.world.houseParts||[]).filter(a=>!a.removed&&(a.kind==='door'?!a.open:a.broken)).map(a=>a.id);}
 function receive(ids){const parts=game.world.houseParts||[];if(!Array.isArray(ids)||ids.length>parts.length||!ids.every(i=>Number.isInteger(i)&&i>=0&&i<parts.length))return false;const changed=new Set(ids);let dirty=false;for(const a of parts)if(!a.removed)dirty=set(a,a.kind==='door'?!changed.has(a.id):changed.has(a.id),game.worldColliders,false)||dirty;if(dirty)prepareWorldCollisionIndex(game.worldColliders);return true;}
 return {add,set,remove,nearby,toggle,smash,melee,wire,receive};
})();
// ---------- construção do mundo ----------
function buildWorld(scene) {
  if(activeMapId!=='classic')return buildArenaWorld(scene);
  const colliders = [];
  const harvestables = [];
  const chestSpots = [];
  const lootSpots = [],houseParts=[];

  // --- terreno com cores por altura ---
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 170, 170);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = classicBaseHeight(x, z);
    pos.setY(i, y);

    let r, g, b;
    const jitter = (Math.random() - 0.5) * 0.05;
    if (isInCity(x, z)) {
      r = 0.55; g = 0.56; b = 0.58;
    } else if (y > 46) {
      r = 0.93; g = 0.94; b = 0.97;
    } else if (y > 27) {
      r = 0.47; g = 0.45; b = 0.43;
    } else {
      r = 0.3 + jitter; g = 0.62 + jitter; b = 0.28;
    }
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })));

  // --- mar ao redor ---
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(3000, 3000),
    new THREE.MeshLambertMaterial({ color: 0x3f7fca })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.6;
  scene.add(water);

  // --- prédios (quebráveis: dão PEDRA) ---
  const palettes = ['#d9b8a3', '#c46a4f', '#9fb4c7', '#e0d6b8', '#b8a3d9'];
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x3c4148 });

  for (const city of CITIES) {
    const count = Math.round(city.r / 3.2); // cidades mais densas
    for (let i = 0; i < count+3; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 10 + Math.random() * (city.r * 0.82 - 10);
      const bx = city.x + Math.cos(a) * d;
      const bz = city.z + Math.sin(a) * d;
      const openHouse=i%3===0||i>=count;
      const w = (openHouse?10:6) + Math.random() * (openHouse?3:7);
      const dep = (openHouse?11:6) + Math.random() * (openHouse?3:7);
      let h = 8 + Math.random() * 16;
      if (Math.random() < 0.15) h *= 1.7;

      const test = {
        minX: bx - w / 2 - 1.5, maxX: bx + w / 2 + 1.5,
        minZ: bz - dep / 2 - 1.5, maxZ: bz + dep / 2 + 1.5,
      };
      if (colliders.some((c2) =>
        c2.minX < test.maxX && c2.maxX > test.minX &&
        c2.minZ < test.maxZ && c2.maxZ > test.minZ
      )) continue;

      const baseY = battleFoundationTop(bx,bz,w,dep,terrainHeight);
      const baseBottom=battleFoundationBottom(bx,bz,w,dep,baseY,terrainHeight);
      if(openHouse){
        const group=new THREE.Group(),walls=[],height=4.25,paint=new THREE.MeshLambertMaterial({color:palettes[i%palettes.length]}),roof=new THREE.MeshLambertMaterial({color:0x555553}),floor=new THREE.MeshLambertMaterial({color:0x92816e});
        const box=(x,y,z,ww,hh,dd,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(ww,hh,dd),mat);m.position.set(x,y,z);group.add(m);};
        const solid=(x,z,ww,dd,low,high,supportOnly=false)=>{const a={minX:x-ww/2,maxX:x+ww/2,minZ:z-dd/2,maxZ:z+dd/2,bottom:low,top:high,supportOnly};walls.push(a);colliders.push(a);};
        const houseOwned=[];const wall=(x,z,ww,dd,low=0,high=height)=>{box(x,baseY+(low+high)/2,z,ww,high-low,dd,paint);solid(x,z,ww,dd,baseY+low,baseY+high);};
        const windowWall=(x)=>{const gap=1.8,seg=(dep-gap)/2;for(const side of [-1,1])wall(x,bz+side*(gap/2+seg/2),.32,seg);wall(x,bz,.32,gap,0,.85);wall(x,bz,.32,gap,2.5,height);houseOwned.push(BattleHouseParts.add(houseParts,scene,colliders,walls,'window',x,bz,baseY+.85,gap,1.65,'z'));};
        if(baseY-baseBottom>.12)box(bx,(baseY+baseBottom)/2,bz,w,baseY-baseBottom,dep,floor);
        windowWall(bx-w/2);windowWall(bx+w/2);wall(bx,bz-dep/2,w,.32);
        const gap=2.8,seg=(w-gap)/2;
        for(const side of [-1,1])wall(bx+side*(gap/2+seg/2),bz+dep/2,seg,.32);
        box(bx,baseY+height-.55,bz+dep/2,gap,1.1,.32,paint);solid(bx,bz+dep/2,gap,.32,baseY+height-1.1,baseY+height);houseOwned.push(BattleHouseParts.add(houseParts,scene,colliders,walls,'door',bx,bz+dep/2,baseY,gap,height-1.1));
        box(bx,baseY+height+.16,bz,w+.7,.3,dep+.7,roof);solid(bx,bz,w+.7,dep+.7,baseY+height,baseY+height+.31,true);
        box(bx,baseY-.04,bz,w-.32,.14,dep-.32,floor);solid(bx,bz,w-.32,dep-.32,baseY-.11,baseY+.03,true);
        const approach=battleDoorApproach(scene,bx,bz+dep/2,baseY+.03,terrainHeight,colliders,walls);if(approach)group.add(approach);
        scene.add(group);chestSpots.push({x:bx,z:bz-1.5});lootSpots.push({x:bx+1.5,z:bz+1});
        harvestables.push({kind:'building',aabb:{minX:bx-w/2,maxX:bx+w/2,minZ:bz-dep/2,maxZ:bz+dep/2,top:baseY+height},meshes:[group],hp:600,material:'stone',yield:10,cx:bx,cz:bz,cy:baseY+height/2,onDestroy(){for(const part of houseOwned)BattleHouseParts.remove(part,colliders);for(const a of walls){const j=colliders.indexOf(a);if(j>=0)colliders.splice(j,1);}}});
        continue;
      }
      const winMat = new THREE.MeshLambertMaterial({
        map: makeWindowTexture(palettes[Math.floor(Math.random() * palettes.length)]),
      });
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h+baseY-baseBottom, dep),
        [winMat, winMat, roofMat, roofMat, winMat, winMat]
      );
      mesh.position.set(bx, (baseY+h+baseBottom)/2, bz);
      scene.add(mesh);

      const collider = {
        minX: bx - w / 2, maxX: bx + w / 2,
        minZ: bz - dep / 2, maxZ: bz + dep / 2,
        top: baseY + h,
      };
      colliders.push(collider);
      harvestables.push({
        kind: 'building', aabb: collider, collider, meshes: [mesh],
        hp: 600, material: 'stone', yield: 10,
        cx: bx, cz: bz, cy: baseY + h / 2,
      });
    }

    for (let i = 0; i < 5; i++) {
      const s = randomSpotInCircle(city.x, city.z, city.r * 0.8, colliders);
      if (s) chestSpots.push(s);
    }
    for (let i = 0; i < 8; i++) {
      const s = randomSpotInCircle(city.x, city.z, city.r * 0.85, colliders);
      if (s) lootSpots.push(s);
    }
  }

  for (let i = 0; i < 10; i++) {
    const s = randomSpotInCircle(0, 0, HALF_WORLD * 0.85, colliders, true);
    if (s) chestSpots.push(s);
  }
  for (let i = 0; i < 14; i++) {
    const s = randomSpotInCircle(0, 0, HALF_WORLD * 0.85, colliders, true);
    if (s) lootSpots.push(s);
  }

  // --- árvores (dão MADEIRA) ---
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4a2a });
  for (let i = 0; i < 220; i++) {
    const x = (Math.random() - 0.5) * WORLD_SIZE * 0.92;
    const z = (Math.random() - 0.5) * WORLD_SIZE * 0.92;
    const y = terrainHeight(x, z);
    if (y > 26 || isInCity(x, z)) continue;
    const s = 0.8 + Math.random() * 0.7;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 1.8 * s+.3, 6), trunkMat);
    trunk.position.set(x, y + 0.9 * s-.15, z);
    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(1.6 * s, 3.4 * s, 8),
      new THREE.MeshLambertMaterial({ color: Math.random() < 0.5 ? 0x2e7d3a : 0x3c8f45 })
    );
    leaves.position.set(x, y + 1.8 * s + 1.6 * s, z);
    scene.add(trunk);
    scene.add(leaves);
    const solid={minX:x-.35*s,maxX:x+.35*s,minZ:z-.35*s,maxZ:z+.35*s,bottom:y-.3,top:y+1.8*s,tree:true};colliders.push(solid);
    harvestables.push({
      kind: 'tree', x, z, r: 1.2, collider:solid, meshes: [trunk, leaves],
      hp: 150, material: 'wood', yield: 10, cy: y + 2,
    });
  }

  // --- pedras (dão PEDRA) ---
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x8a8f96 });
  for (let i = 0; i < 70; i++) {
    const x = (Math.random() - 0.5) * WORLD_SIZE * 0.92;
    const z = (Math.random() - 0.5) * WORLD_SIZE * 0.92;
    if (isInCity(x, z)) continue;
    const s = 0.7 + Math.random() * 1.6;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
    const y = terrainHeight(x, z);
    rock.position.set(x, y + s * 0.4, z);
    rock.rotation.set(Math.random(), Math.random() * Math.PI, Math.random());
    scene.add(rock);
    harvestables.push({
      kind: 'rock', x, z, r: s + 0.5, meshes: [rock],
      hp: 200, material: 'stone', yield: 10, cy: y + s * 0.4,
    });
  }

  return { colliders, harvestables, chestSpots, lootSpots, houseParts };
}

function randomSpotInCircle(cx, cz, r, colliders, grassOnly = false) {
  for (let tries = 0; tries < 12; tries++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * r;
    const x = cx + Math.cos(a) * d;
    const z = cz + Math.sin(a) * d;
    if (Math.abs(x) > HALF_WORLD - 8 || Math.abs(z) > HALF_WORLD - 8) continue;
    if (grassOnly && (terrainHeight(x, z) > 26 || isInCity(x, z))) continue;
    if (!isBlockedAt(x, z, 1.2, colliders)) return { x, z };
  }
  return null;
}
