// world.js — terreno 3D, montanhas, cidades e objetos QUEBRÁVEIS que dão material:
// árvores → madeira · pedras → pedra · carros → ferro · prédios → pedra

let WORLD_SIZE=8000,HALF_WORLD=4000;
const CITIES=[],MOUNTAINS=[];
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function smooth01(t) { return t * t * (3 - 2 * t); }

// altura do terreno em qualquer ponto — função analítica
function terrainHeight(x,z){return arenaHeight(x,z);}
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
// ---------- construção do mundo ----------
// One transparent text sprite for every named place, shared by all maps.
function addBattleLocationLabel(scene,text,x,z,height=12){
 const cv=document.createElement('canvas');cv.width=512;cv.height=96;const ctx=cv.getContext('2d');
 ctx.clearRect(0,0,cv.width,cv.height);ctx.font='700 34px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='rgba(12,23,32,.82)';ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
 ctx.strokeText(String(text),256,48,484);ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle='#ffffff';ctx.fillText(String(text),256,48,484);
 const texture=new THREE.CanvasTexture(cv),material=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}),sprite=new THREE.Sprite(material);
 sprite.name='battle-location-label';sprite.userData.locationName=String(text);sprite.userData.ownedLocationTexture=true;sprite.visible=false;sprite.position.set(x,terrainHeight(x,z)+height,z);sprite.scale.set(20,3.75,1);scene.add(sprite);return sprite;
}
function buildWorld(scene){return FortzoneCoast.build(scene);}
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

