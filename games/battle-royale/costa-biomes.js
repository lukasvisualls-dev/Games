// Costa prototype: terrain masks, distant scenery and low-cost surface effects.
// Original integration; geometry data from the supplied MIT libraries.
const Costa = (() => {
 const clamp=(v)=>Math.max(0,Math.min(1,v)), smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
 const weights=(x,z,h)=>{const nx=x/h,nz=z/h;const wobble=.025*Math.sin(nx*9+nz*7);const snow=smooth((-nz-.25+wobble)/.23);const lava=smooth((-nx-.32+wobble)/.20)*(1-snow);const forest=smooth((nx-.24-wobble)/.25)*(1-snow)*(1-lava);return {snow,lava,forest}};
 const color=(x,z,y,h)=>{const w=weights(x,z,h);const c=new THREE.Color(y<4?0xb7a27a:y>50?0x737369:0x547957);
   if(y>=3){c.lerp(new THREE.Color(0x243d20),w.forest);c.lerp(new THREE.Color(0x48332e),w.lava);c.lerp(new THREE.Color(0xd5e5ea),w.snow)}return c};
 const lavaCenter=(z,h)=>-.68*h+Math.sin(z/h*8)*h*.05;
 const lavaAt=(x,z,h)=>weights(x,z,h).lava>.85&&Math.abs(x-lavaCenter(z,h))<15&&z>-.19*h&&z<.55*h;
 const rng=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function decode(a){const b=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)),p=new Int16Array(b(a.p).buffer),c=b(a.c),i=new Uint16Array(b(a.i).buffer),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(p,x=>x/1000),3));g.setAttribute('color',new THREE.BufferAttribute(Float32Array.from(c,x=>x/255),3));g.setIndex(new THREE.BufferAttribute(i,1));g.computeVertexNormals();g.computeBoundingSphere();return g}
 function waterMaterial(){// Adapted swell coefficients from wobble-fx/realistic-water/docs/waves.js (MIT).
 const u={clock:{value:0},player:{value:new THREE.Vector3(1e5,1e5,1e5)}};
 return new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`
 uniform float clock;varying vec3 wp;varying vec2 slope;
 void main(){vec4 w=modelMatrix*vec4(position,1.);vec2 x=w.xz*.16;float a=dot(x,vec2(3.6,4.7))-3.05*clock,b=dot(x,vec2(8.2,-3.9))-4.08*clock,c=dot(x,vec2(-6.2,15.3))+5.74*clock;
 slope=.18*vec2(3.6,4.7)*cos(a)+.10*vec2(8.2,-3.9)*cos(b)+.04*vec2(-6.2,15.3)*cos(c);
 w.y+=.15*sin(a)+.08*sin(b)+.03*sin(c);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float clock;uniform vec3 player;varying vec3 wp;varying vec2 slope;
 void main(){vec3 n=normalize(vec3(-slope.x*.12,1.,-slope.y*.12));vec3 v=normalize(cameraPosition-wp);float f=.021+.8*pow(1.-max(0.,dot(n,v)),4.);vec3 col=mix(vec3(.03,.26,.32),vec3(.52,.74,.84),f);
 float glint=pow(max(0.,dot(normalize(v+normalize(vec3(.4,1.,.3))),n)),62.);float ring=length(wp.xz-player.xz);float ripple=exp(-ring*.45)*(.5+.5*sin(ring*7.-clock*6.))*step(abs(player.y),1.8);
 gl_FragColor=vec4(col+glint*.48+ripple*.12,.84);}`});
 }
 function makeWater(size){const mesh=new THREE.Mesh(new THREE.PlaneGeometry(size*2,size*2,160,160),waterMaterial());mesh.rotation.x=-Math.PI/2;mesh.renderOrder=2;return mesh}
 function lavaMaterial(){return new THREE.ShaderMaterial({uniforms:{clock:{value:0}},side:THREE.DoubleSide,vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:`uniform float clock;varying vec3 p;void main(){float v=sin(p.x*.48+sin(p.z*.23-clock)*2.)*sin(p.z*.44-clock*.8);float hot=smoothstep(-.5,.8,v);gl_FragColor=vec4(mix(vec3(.18,.025,.008),vec3(1.,.28,.018),hot),1.);}`})}
 function setup(scene,world,h){
  const random=rng(65482), groups=[],animals=[],timeMaterials=[];
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const geometries={};function geo(group,key){let id=group+key;return geometries[id]??(geometries[id]=decode(CostaAssets[group][key]))}
  const water=scene.children.find(o=>o.userData.costaWater);if(water)timeMaterials.push(water.material);
  const onRoad=(x,z)=>world.roads.some(({a,b})=>{let dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<14});
  const safe=(x,z)=>!isInCity(x,z)&&!onRoad(x,z)&&!isBlockedAt(x,z,3,world.colliders)&&terrainHeight(x,z)>3&&!lavaAt(x,z,h);
  // Vegetation chunks: distant groups hidden, with a hard per-chunk budget.
  const size=220,dummy=new THREE.Object3D();
  for(let cx=-h+110;cx<h;cx+=size)for(let cz=-h+110;cz<h;cz+=size){
    let w=weights(cx,cz,h);if(w.snow>.6||w.lava>.6)continue;
    const plants=w.forest>.5?['ostrichFern','bramble','meadow']:['meadow','poppy','lavender'];
    if(cz>h*.18&&cx>-h*.32&&cx<h*.33)plants.push('maize','wheat','sunflower');
    const group=new THREE.Group();group.position.set(cx,0,cz);let total=0;
    for(const key of plants){let spots=[];for(let i=0;i<20;i++){const x=cx+(random()-.5)*size,z=cz+(random()-.5)*size;if(!safe(x,z))continue;spots.push([x,z,random()])}
      if(!spots.length)continue;const mesh=new THREE.InstancedMesh(geo('plants',key),material,spots.length);mesh.userData.sharedBattleGeometry=false;
      spots.forEach(([x,z,r],i)=>{dummy.position.set(x-cx,terrainHeight(x,z),z-cz);dummy.rotation.set(0,r*6.28,0);dummy.scale.setScalar(.8+r*.7);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;group.add(mesh);total+=spots.length;}
    if(total){group.visible=false;scene.add(group);groups.push(group)}
  }
  // Actual Konstrukt ranch fence and benches, placed off traffic lanes.
  for(const c of CITIES){for(let i=0;i<6;i++){const x=c.x+100+i*8,z=c.z+100;if(!safe(x,z)||!safe(x+5,z))continue;
   let y=terrainHeight(x,z),y1=terrainHeight(x+5,z);if(Math.abs(y-y1)>.3)continue;
   const key=i%2?'bench':'ranch',m=new THREE.Mesh(geo('structures',key),material);m.position.set(x,y,z);scene.add(m);
   const b=new THREE.Box3().setFromObject(m);world.colliders.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,bottom:y,top:b.max.y});
  }}
  // Decorative wildlife uses genuine distant meshes. No gameplay collisions
  // or network-authoritative hunting in this candidate.
  const animalKeys=['red-deer','horse','red-fox','cow'];
  for(let i=0;i<36;i++){let x=h*(.22+random()*.62),z=h*(-.20+random()*.95);if(!safe(x,z))continue;
   let mesh=new THREE.Mesh(geo('animals',animalKeys[i%4]),material);mesh.position.set(x,terrainHeight(x,z),z);scene.add(mesh);animals.push({mesh,x,z,phase:random()*6.28});
  }
  const p=[];for(let z=-h*.19;z<h*.55;z+=8){let z2=z+8;for(const [zz,side]of [[z,-1],[z2,-1],[z2,1],[z,-1],[z2,1],[z,1]]){let x=lavaCenter(zz,h)+side*15;p.push(x,terrainHeight(x,zz)+.12,zz)}}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const lm=lavaMaterial(),lava=new THREE.Mesh(lg,lm);scene.add(lava);timeMaterials.push(lm);
  // Lightweight snowflakes local to the camera. Buffers stay fixed.
  const snowG=new THREE.BufferGeometry(),snowP=new Float32Array(220*3);snowG.setAttribute('position',new THREE.BufferAttribute(snowP,3));const snow=new THREE.Points(snowG,new THREE.PointsMaterial({color:0xf2fbff,size:.16,transparent:true,opacity:.7}));snow.frustumCulled=false;scene.add(snow);
  const ashG=new THREE.BufferGeometry(),ashP=new Float32Array(90*3);ashG.setAttribute('position',new THREE.BufferAttribute(ashP,3));const ash=new THREE.Points(ashG,new THREE.PointsMaterial({color:0xd28b65,size:.6,opacity:.5,transparent:true,depthWrite:false}));ash.frustumCulled=false;scene.add(ash);
  let next=0;return {groups,animals,update(t,dt,pos){for(const m of timeMaterials){m.uniforms.clock.value=t;if(m.uniforms.player)m.uniforms.player.value.copy(pos)}
   if(t>=next){next=t+.3;for(const g of groups)g.visible=Math.hypot(g.position.x-pos.x,g.position.z-pos.z)<430&&pos.y<terrainHeight(pos.x,pos.z)+120}
   for(const a of animals){const m=a.mesh;let near=Math.hypot(m.position.x-pos.x,m.position.z-pos.z);m.visible=near<220;if(!m.visible)continue;
    const angle=near<18?Math.atan2(m.position.x-pos.x,m.position.z-pos.z):t*.15+a.phase;let nx=m.position.x+Math.sin(angle)*dt*(near<18?2.7:.65),nz=m.position.z+Math.cos(angle)*dt*(near<18?2.7:.65);
    if(Math.hypot(nx-a.x,nz-a.z)<70&&safe(nx,nz)){m.position.set(nx,terrainHeight(nx,nz)+.018*Math.sin(t*6+a.phase),nz);m.rotation.y=angle}}
   ash.visible=weights(pos.x,pos.z,h).lava>.2&&pos.y<terrainHeight(pos.x,pos.z)+140;if(ash.visible){let z=Math.max(-h*.19,Math.min(h*.55,pos.z)),x=lavaCenter(z,h);ash.position.set(x,terrainHeight(x,z),z);for(let i=0;i<90;i++){let age=((t*.45+i*.17)%1);ashP[i*3]=Math.sin(i*2.3+age*2)*8+age*9;ashP[i*3+1]=age*18;ashP[i*3+2]=Math.cos(i*1.7+age)*12;}ashG.attributes.position.needsUpdate=true}
   snow.visible=weights(pos.x,pos.z,h).snow>.55;if(snow.visible){snow.position.copy(pos);for(let i=0;i<220;i++){snowP[i*3]=((i*73%101)/101-.5)*40;snowP[i*3+1]=((i*.77-t)%22+22)%22-4;snowP[i*3+2]=((i*41%103)/103-.5)*40;}snowG.attributes.position.needsUpdate=true}
  }}
 }
 return {weights,color,lavaAt,makeWater,setup,decode};
})();
