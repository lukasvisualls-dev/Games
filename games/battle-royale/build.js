// build.js — construção estilo Fortnite: parede, rampa, piso e pirâmide,
// em 3 materiais (madeira/pedra/ferro), com superfícies onde dá para andar/subir

const BUILD_GRID = 3;
const PIECE_H = 3;

const MATERIALS = {
  wood:  { name: 'Madeira', hp: 150, icon: '🪵' },
  stone: { name: 'Pedra',   hp: 250, icon: '🪨' },
  metal: { name: 'Ferro',   hp: 400, icon: '⚙️' },
};

// ---------- texturas por material ----------
const _structTex = {};
function makeStructTexture(mat) {
  if (_structTex[mat]) return _structTex[mat];
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const c = cv.getContext('2d');

  if (mat === 'wood') {
    c.fillStyle = '#9a6632';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? '#8a5a2b' : '#a06c36';
      c.fillRect(0, i * 32, 128, 30);
      c.fillStyle = 'rgba(60,36,12,0.5)';
      c.fillRect(0, i * 32 + 30, 128, 2);
      // veios da madeira
      for (let v = 0; v < 6; v++) {
        c.strokeStyle = 'rgba(70,45,18,0.35)';
        c.beginPath();
        const y = i * 32 + 4 + Math.random() * 24;
        c.moveTo(0, y);
        c.bezierCurveTo(40, y + 3, 90, y - 3, 128, y);
        c.stroke();
      }
    }
  } else if (mat === 'stone') {
    c.fillStyle = '#8d9096';
    c.fillRect(0, 0, 128, 128);
    // blocos de pedra desencontrados
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 21 : 0;
      for (let col = -1; col < 4; col++) {
        const shade = 120 + Math.random() * 40;
        c.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
        c.fillRect(col * 42 + off + 2, row * 32 + 2, 38, 28);
      }
    }
  } else {
    c.fillStyle = '#7d8792';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = 'rgba(255,255,255,0.1)';
    c.fillRect(0, 0, 128, 10);
    c.strokeStyle = 'rgba(30,40,50,0.6)';
    c.lineWidth = 3;
    c.strokeRect(6, 6, 116, 116);
    c.beginPath();
    c.moveTo(6, 64); c.lineTo(122, 64);
    c.moveTo(64, 6); c.lineTo(64, 122);
    c.stroke();
    // rebites
    c.fillStyle = '#4a545e';
    for (const px of [14, 114]) for (const pz of [14, 56, 72, 114]) {
      c.beginPath();
      c.arc(px, pz, 4, 0, Math.PI * 2);
      c.fill();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  _structTex[mat] = tex;
  return tex;
}

class BuildSystem {
  constructor(scene) {
    this.scene = scene;
    this.structures = [];
    this.cost = 10; // custo por peça
  }

  // escolhe automaticamente o material disponível (madeira → pedra → ferro)
  pickMaterial() {
    for (const m of ['wood', 'stone', 'metal']) {
      if (game.materials[m] >= this.cost) return m;
    }
    return null;
  }

  // opts.free = construção grátis (usada pelos bots)
  tryPlace(kind, px, py, pz, yaw, entities, opts = {}) {
    const mat = opts.free ? 'wood' : this.pickMaterial();
    if (!mat) return false;

    const dirI = Math.round(yaw / (Math.PI / 2));
    const a = dirI * (Math.PI / 2);
    const dx = Math.round(Math.sin(a));
    const dz = Math.round(Math.cos(a));

    const cx = Math.round((px + dx * BUILD_GRID) / BUILD_GRID) * BUILD_GRID;
    const cz = Math.round((pz + dz * BUILD_GRID) / BUILD_GRID) * BUILD_GRID;
    if (Math.abs(cx) > HALF_WORLD - 2 || Math.abs(cz) > HALF_WORLD - 2) return false;

    // alinhamento vertical: TUDO encaixa em andares de 3 m (grade absoluta),
    // então paredes/rampas/pisos empilham sempre retinhos
    const support = kind === 'floor' ? py : groundAt(cx, cz, py + 1.5);
    const level = Math.round(support / PIECE_H);
    const baseY = level * PIECE_H;
    const topY = kind === 'floor' ? baseY : kind === 'pyramid' ? baseY + 1.4 : baseY + PIECE_H;

    const facingX = dx !== 0;
    // uma construção por "vaga": parede por (célula + orientação + andar),
    // piso/rampa/pirâmide por (célula + andar)
    const key = kind === 'wall'
      ? `wall|${cx}|${cz}|${level}|${facingX ? 'x' : 'z'}`
      : `cell|${cx}|${cz}|${level}`;
    if (this.structures.some((s) => s.key === key)) return false;

    let aabb;
    if (kind === 'wall') {
      aabb = facingX
        ? { minX: cx - 0.2, maxX: cx + 0.2, minZ: cz - 1.5, maxZ: cz + 1.5, top: topY }
        : { minX: cx - 1.5, maxX: cx + 1.5, minZ: cz - 0.2, maxZ: cz + 0.2, top: topY };
      if (entities.some((e) => e.alive && circleRectOverlapXZ(e.pos.x, e.pos.z, e.radius + 0.2, aabb) && e.pos.y < topY)) {
        return false;
      }
    } else {
      aabb = { minX: cx - 1.5, maxX: cx + 1.5, minZ: cz - 1.5, maxZ: cz + 1.5, top: topY };
    }

    // nenhuma peça pode ATRAVESSAR outra: rejeita se os volumes se cruzam
    // (tocar de leve nas bordas/topo é permitido, para encaixar peças vizinhas)
    const newBase = kind === 'floor' ? baseY - 0.25 : baseY;
    for (const s of this.structures) {
      const sBase = s.kind === 'floor' ? s.baseY - 0.25 : s.baseY;
      const yOverlap = newBase < s.aabb.top - 0.15 && topY > sBase + 0.15;
      if (!yOverlap) continue;
      const xzOverlap =
        aabb.minX < s.aabb.maxX - 0.1 && aabb.maxX > s.aabb.minX + 0.1 &&
        aabb.minZ < s.aabb.maxZ - 0.1 && aabb.maxZ > s.aabb.minZ + 0.1;
      if (xzOverlap) return false;
    }

    const tex = makeStructTexture(mat);
    const material = new THREE.MeshLambertMaterial({ map: tex });
    let mesh;

    if (kind === 'wall') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(facingX ? 0.4 : 3, PIECE_H, facingX ? 3 : 0.4), material);
      mesh.position.set(cx, baseY + PIECE_H / 2, cz);
    } else if (kind === 'floor') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(3, 0.25, 3), material);
      mesh.position.set(cx, baseY - 0.125, cz);
    } else if (kind === 'ramp') {
      // rampa: tábua inclinada 45° subindo na direção da câmera
      const g = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(3, 0.25, Math.SQRT2 * 3), material);
      slab.rotation.x = -Math.PI / 4;
      g.add(slab);
      g.position.set(cx, baseY + PIECE_H / 2, cz);
      g.rotation.y = Math.atan2(dx, dz);
      mesh = g;
    } else {
      // pirâmide (teto baixo)
      mesh = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.4, 4), material);
      mesh.rotation.y = Math.PI / 4;
      mesh.position.set(cx, baseY + 0.7, cz);
    }
    this.scene.add(mesh);

    const struct = {
      kind, key, aabb, mesh, material,
      baseY, topY,
      dirX: dx, dirZ: dz,
      hp: MATERIALS[mat].hp,
      maxHp: MATERIALS[mat].hp,
      mat,
      // altura da superfície onde dá para pisar
      surfaceY(x, z) {
        if (this.kind === 'ramp') {
          const t = clamp01((((x - (this.aabb.minX + this.aabb.maxX) / 2) * this.dirX +
                              (z - (this.aabb.minZ + this.aabb.maxZ) / 2) * this.dirZ) + 1.5) / 3);
          return this.baseY + t * PIECE_H;
        }
        if (this.kind === 'pyramid') {
          const lx = Math.abs(x - (this.aabb.minX + this.aabb.maxX) / 2);
          const lz = Math.abs(z - (this.aabb.minZ + this.aabb.maxZ) / 2);
          return this.baseY + 1.4 * (1 - clamp01(Math.max(lx, lz) / 1.5));
        }
        return this.topY;
      },
      // teste de acerto de projétil/picareta
      hitTest(x, y, z) {
        if (!circleRectOverlapXZ(x, z, 0.2, this.aabb)) return false;
        if (this.kind === 'wall') return y >= this.baseY - 0.3 && y <= this.topY + 0.3;
        if (this.kind === 'floor') return Math.abs(y - this.topY) < 0.5;
        if (this.kind === 'ramp') return Math.abs(y - this.surfaceY(x, z)) < 0.6;
        return y >= this.baseY - 0.3 && y <= this.surfaceY(x, z) + 0.4;
      },
    };
    this.structures.push(struct);
    if (!opts.free) game.materials[mat] -= this.cost;
    return true;
  }

  damageStructure(s, dmg) {
    s.hp -= dmg;
    const frac = Math.max(0, s.hp / s.maxHp);
    s.material.color.setScalar(0.45 + 0.55 * frac);
  }

  removeDestroyed(onBreak) {
    for (let i = this.structures.length - 1; i >= 0; i--) {
      if (this.structures[i].hp <= 0) {
        const s = this.structures.splice(i, 1)[0];
        this.scene.remove(s.mesh);
        if (onBreak) onBreak(s);
      }
    }
  }
}

// Broad phase: immutable tree bounds indexed once per world; dynamic objects stay live.
const treeColliderIndexes=new WeakMap(),treeColliderNonTrees=new WeakMap();
function registerTreeCollider(list,a){
 let grid=treeColliderIndexes.get(list);if(!grid){grid=new Map();treeColliderIndexes.set(list,grid);}
 for(let x=Math.floor(a.minX/16);x<=Math.floor(a.maxX/16);x++)for(let z=Math.floor(a.minZ/16);z<=Math.floor(a.maxZ/16);z++){const key=x+','+z;let cell=grid.get(key);if(!cell)grid.set(key,cell=[]);cell.push(a);}
}
function nearbyColliders(list,x,z,r=0){
 if(!list)return [];
 const grid=treeColliderIndexes.get(list);
 if(!grid)return list;
 const out=(treeColliderNonTrees.get(list)||list).filter(a=>a.minX<=x+r&&a.maxX>=x-r&&a.minZ<=z+r&&a.maxZ>=z-r),seen=new Set();
 for(let gx=Math.floor((x-r)/16);gx<=Math.floor((x+r)/16);gx++)for(let gz=Math.floor((z-r)/16);gz<=Math.floor((z+r)/16);gz++){
  const cell=grid.get(gx+','+gz);if(cell)for(const a of cell)if(!a.removed&&!seen.has(a)){seen.add(a);out.push(a);}
 }
 return out;
}
function prepareWorldCollisionIndex(list){if(!treeColliderIndexes.has(list))for(const a of list)if(a.tree||a.rock||a.coastStatic)registerTreeCollider(list,a);treeColliderNonTrees.set(list,list.filter(a=>!a.tree&&!a.rock&&!a.coastStatic));}
function frameCollisionList(world,structures){const list=(treeColliderNonTrees.get(world)||world).concat(structures.filter(s=>s.kind==='wall').map(s=>s.aabb));const grid=treeColliderIndexes.get(world);if(grid)treeColliderIndexes.set(list,grid);return list;}
// The ground support of a rock is its actual upper triangles, not the top
// of its bounding box. Bake once at creation; no raycaster per actor/frame.
function rockSurfaceCollider(geometry,matrix){
 const points=geometry.attributes.position,index=geometry.index,tri=[],v=new THREE.Vector3(),box=new THREE.Box3();
 const count=index?index.count:points.count;
 for(let i=0;i<count;i+=3){
  const a=[];for(let k=0;k<3;k++){v.fromBufferAttribute(points,index?index.getX(i+k):i+k).applyMatrix4(matrix);box.expandByPoint(v);a.push(v.clone());}
  const [p,q,r]=a,den=(q.z-r.z)*(p.x-r.x)+(r.x-q.x)*(p.z-r.z);
  if(Math.abs(den)>1e-8)tri.push({p,q,r,den});
 }
 return {rock:true,minX:box.min.x,maxX:box.max.x,minZ:box.min.z,maxZ:box.max.z,bottom:box.min.y,top:box.max.y,surfaceY(x,z){
  let y=-Infinity;for(const {p,q,r,den}of tri){
   const u=((q.z-r.z)*(x-r.x)+(r.x-q.x)*(z-r.z))/den,v=((r.z-p.z)*(x-r.x)+(p.x-r.x)*(z-r.z))/den,w=1-u-v;
   if(u>=-1e-6&&v>=-1e-6&&w>=-1e-6)y=Math.max(y,u*p.y+v*q.y+w*r.y);
  }return y;
 }};
}
// ---------- chão dinâmico: terreno + estruturas + telhados ----------
// retorna a altura do "chão" sob (x,z) considerando tudo em que dá para pisar
function groundAt(x, z, curY) {
  let g = activeMapId==='serra'?BattleAssets.groundAt(x,z,curY):terrainHeight(x, z);
  // The swimming capsule is supported by the waterline. Bridges and
  // player-built platforms still take precedence over buoyancy.
  if(activeMapId==='costa')g=Math.max(g,-1.12);
  for (const a of nearbyColliders(game.worldColliders,x,z)) {
    if (!a.removed && x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ) {
      const top=typeof a.surfaceY==='function'?a.surfaceY(x,z):a.top;
      if (top <= curY + 0.6 && top > g) g = top;
    }
  }
  for (const s of game.build.structures) {
    if (x < s.aabb.minX || x > s.aabb.maxX || z < s.aabb.minZ || z > s.aabb.maxZ) continue;
    const top = s.surfaceY(x, z);
    if (top <= curY + 0.6 && top > g) g = top;
  }
  return g;
}

// ---------- colisão no plano XZ ----------
function circleRectOverlapXZ(x, z, r, aabb) {
  const nx = Math.max(aabb.minX, Math.min(x, aabb.maxX));
  const nz = Math.max(aabb.minZ, Math.min(z, aabb.maxZ));
  const dx = x - nx;
  const dz = z - nz;
  return dx * dx + dz * dz < r * r;
}

// move uma entidade resolvendo colisão eixo a eixo (permite deslizar)
function resolveMovement3D(ent, dx, dz, colliders) {
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.24)),sx=dx/steps,sz=dz/steps;
  const edge=HALF_WORLD-1;
  const tryMove=(x,z)=>{
    const p=ent.pos,oldY=p.y;
    const playing=ent.phase==='playing';
    const grounded=playing&&Math.abs(oldY-groundAt(p.x,p.z,oldY))<.24&&!(ent.vy>.1);
    const nextGround=playing?groundAt(x,z,oldY):oldY;
    if(ent.phase==='playing'&&nextGround>oldY+.6+1e-6)return;
    const feet=grounded?Math.max(oldY,nextGround):oldY;
    if(activeMapId==='serra'){
      const before=BattleAssets.walkContacts(p.x,p.z,oldY,ent.radius,ent.height);
      const after=BattleAssets.walkContacts(x,z,feet,ent.radius,ent.height);
      if(!BattleAssets.canWalk(before,after))return;
    }
    // Allow an already overlapping capsule to escape, never enter a new solid.
    const penetration=(px,pz,py,a)=>{
      let top=a.rock&&a.surfaceY?a.surfaceY(Math.max(a.minX,Math.min(px,a.maxX)),Math.max(a.minZ,Math.min(pz,a.maxZ))):a.top;if(!Number.isFinite(top)){
       if(a.coastRock)return 0;
       top=a.top;
      }
      if(a.removed||a.supportOnly||py>=top-.2||(Number.isFinite(a.bottom)&&py+ent.height<a.bottom))return 0;
      const ex=Math.max(a.minX-px,0,px-a.maxX),ez=Math.max(a.minZ-pz,0,pz-a.maxZ);
      if(ex||ez)return Math.max(0,ent.radius-Math.hypot(ex,ez));
      return ent.radius+Math.min(px-a.minX,a.maxX-px,pz-a.minZ,a.maxZ-pz);
    };
    for(const a of nearbyColliders(colliders,x,z,ent.radius)){
      const after=penetration(x,z,feet,a);
      if(after>0&&after>penetration(p.x,p.z,oldY,a)+1e-7)return;
    }
    p.x=x;p.z=z;
    // Step onto accessible surfaces before testing the following substep.
    if(grounded&&feet>oldY)p.y=feet;
  };
  for(let i=0;i<steps;i++){
    const x=Math.max(-edge,Math.min(edge,ent.pos.x+sx)),z=Math.max(-edge,Math.min(edge,ent.pos.z+sz));
    if(sx)tryMove(x,ent.pos.z);
    if(sz)tryMove(ent.pos.x,z);
  }
}

 
// Recover a landing capsule only if it is already overlapping solid geometry.
function recoverLandingOverlap(ent,colliders){
 const p=ent.pos,r=ent.radius,h=ent.height,edge=HALF_WORLD-1;
 const blocked=(x,z,y)=>BattleAssets.blockedAt(x,z,y,r,h)||nearbyColliders(colliders,x,z,r).some(a=>!a.removed&&!a.supportOnly&&y<a.top-.2&&(!Number.isFinite(a.bottom)||y+h>=a.bottom)&&circleRectOverlapXZ(x,z,r,a));
 if(!blocked(p.x,p.z,p.y))return false;
 const ox=p.x,oz=p.z,oy=p.y;
 for(let d=.15;d<=4.2+1e-6;d+=.15){
  for(let i=0;i<32;i++){
   const angle=i*Math.PI/16,x=ox+Math.cos(angle)*d,z=oz+Math.sin(angle)*d;
   if(Math.abs(x)>edge||Math.abs(z)>edge)continue;
   const y=groundAt(x,z,oy);
   if(Math.abs(y-oy)>.8||blocked(x,z,y))continue;
   p.x=x;p.z=z;p.y=y;return true;
  }
 }
 return false;
}


