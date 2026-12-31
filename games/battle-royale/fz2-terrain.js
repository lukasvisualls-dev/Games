/* FORTZONE 2.0 · terreno em camadas e água. O mesmo relevo serve ao desenho,
 * à colisão, à navegação e ao minimapa. */
// Only Costa uses its 32 km warped grid. Regional maps use the exact
// world extent for both rendered vertices and the existing height sampler.
// Keep 881 samples so arenaMeshHeight's shared cache/triangulation stays valid.
const FZ2RegionalGrid=(()=>{
 const original={coord:Costa32.coord,index:Costa32.index,warp:Costa32.warp};
 const regional=()=>!!ACTIVE_MAP?.world;
 Costa32.coord=i=>regional()?(i/880-.5)*WORLD_SIZE:original.coord(i);
 Costa32.index=v=>regional()?(v/WORLD_SIZE+.5)*880:original.index(v);
 Costa32.warp=(attr,n)=>{if(!regional())return original.warp(attr,n);for(let z=0;z<=n;z++)for(let x=0;x<=n;x++)attr.setXYZ(z*(n+1)+x,(x/n-.5)*WORLD_SIZE,0,(z/n-.5)*WORLD_SIZE);};
})();
const FZ2Terrain=(()=>{
 const wet={value:0},clock={value:0},storm={value:0},scopeDetail={value:1},made={};
 // Superfícies que não dependem de fotografia: neve, concreto e areia ondulada.
 // Distância à célula mais próxima: base das pedrinhas da brita.
 function cells(N,n,seed){const px=[],r=i=>{let k=Math.imul(i+seed,0x5bd1e995);k^=k>>>13;k=Math.imul(k,0x9347f3b);return ((k^(k>>>15))>>>0)/4294967296;};for(let i=0;i<n*n;i++)px.push([r(i*3),r(i*3+1),r(i*3+2)]);
  return (x,y)=>{const u=x/N*n,v=y/N*n,i=Math.floor(u),j=Math.floor(v);let a=9,b=9,h=0;for(let q=-1;q<=1;q++)for(let w=-1;w<=1;w++){const I=(i+w+n)%n,J=(j+q+n)%n,p=px[J*n+I],d=(i+w+p[0]-u)**2+(j+q+p[1]-v)**2;if(d<a){b=a;a=d;h=p[2];}else if(d<b)b=d;}return [Math.sqrt(b)-Math.sqrt(a),h];};}
 function surface(kind){
  if(made[kind])return made[kind];
  const N=512,src=FZ2Render.noiseTexture().image.data,at=(x,y,c)=>src[(((y%256)+256)%256*256+((x%256)+256)%256)*4+c]/255;
  const h=new Float32Array(N*N),tone=new Float32Array(N*N),big=kind==='brita'?cells(N,26,11):null,small=kind==='brita'?cells(N,64,77):null,cv=document.createElement('canvas');cv.width=cv.height=N;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const k=y*N+x,a=at(x>>1,y>>1,0),b=at(x,y,0),c=at(x*2,y*2,3),r=at(x>>1,y>>1,1);
   if(kind==='brita'){const p=big(x,y),q=small(x,y);const e=Math.min(1,p[0]*3.4)*(p[1]>.45?1:.35),f=Math.min(1,q[0]*2.6);h[k]=.12+.46*e*(.55+.6*p[1])+.30*f*(.4+.6*q[1])*(1-e*.7);tone[k]=.55*p[1]*e+.6*q[1]*(1-e);}
   else if(kind==='barro'){h[k]=.5+a*.34+b*.2+c*.16-(Math.abs(at(x>>1,y>>1,1)-.77)<.0022?.13:0);tone[k]=a;}
   else if(kind==='palha'){const s=at(x*3,(y>>4)+x*0,3)*.5+at(x*2+97,y>>3,3)*.5,l=((y+at(x>>1,7,0)*60)%64)/64;h[k]=.3+s*.55+l*.35;tone[k]=s;}
   else if(kind==='neve')h[k]=a*.95+b*.35+c*.10;
   else if(kind==='dunas'){const u=(y/N*22+a*2.6)*Math.PI*2;h[k]=.42+.30*Math.pow(.5+.5*Math.sin(u),1.6)*(.5+r)+c*.10;}
   else{const seam=Math.min(x%256,y%256)<3?-.55:0,crack=Math.abs(at(x>>1,y>>1,1)-.80)<.008?-.35:0;h[k]=.6+b*.10+c*.12+seam+crack*.7;}
  }
  const color=new Uint8Array(N*N*4),normal=new Uint8Array(N*N*4),K={neve:2.3,dunas:3.2,concreto:.62,brita:2.6,barro:2.4,palha:2.8}[kind];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const k=y*N+x,v=h[k],dx=(h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N])*K*4,dy=(h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x])*K*4,l=Math.hypot(dx,dy,1);
   normal.set([127.5-127.5*dx/l,127.5-127.5*dy/l,127.5+127.5/l,255],k*4);
   const z=tone[k],t=kind==='brita'?[78+v*96+z*46,74+v*92+z*42,68+v*86+z*38]:kind==='barro'?[156+v*62,150+v*60,142+v*58]:kind==='palha'?[96+v*110,84+v*100,58+v*78]:kind==='neve'?[222+v*16,229+v*13,238+v*10]:kind==='dunas'?[168+v*70,132+v*58,92+v*46]:[96+v*62,96+v*60,94+v*57];
   color.set([...t.map(q=>Math.max(0,Math.min(255,q))),255],k*4);
  }
  const tex=(d,srgb)=>{const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;if(srgb)t.encoding=THREE.sRGBEncoding;t.needsUpdate=true;return t;};
  return made[kind]={map:tex(color,true),normalMap:tex(normal,false)};
 }
 const MAT={grama:0,areia:1,laje:2,tijolo:3,telha:4,madeira:5,asfalto:6,musgo:7,rocha:8,reboco:9};
 const COSTA={base:['grama',5.2,[.40,.50,.25]],loose:['areia',6,[.80,.73,.62]],rock:['rocha',23,[.92,.92,.88]],special:[[.1,.1,.1],.5]};
 function material(ctx){
  const L=ctx.theme?.ground||COSTA,pick=id=>MAT[id]!==undefined?ctx.mats[MAT[id]]:surface(id);
  const [a,b,c]=[L.base,L.loose,L.rock].map(q=>({m:pick(q[0]),s:q[1],t:new THREE.Color(...q[2])}));
  for(const q of [a,b,c])for(const t of [q.m.map,q.m.normalMap])t.anisotropy=Math.max(t.anisotropy,8);
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.96,metalness:0,vertexColors:true});m.userData.sharedTerrain=true;m.envMapIntensity=.62;
  const u={A:{value:a.m.map},An:{value:a.m.normalMap},B:{value:b.m.map},Bn:{value:b.m.normalMap},R:{value:c.m.map},Rn:{value:c.m.normalMap},fzNoise:{value:FZ2Render.noiseTexture()},
   tA:{value:a.t},tB:{value:b.t},tR:{value:c.t},scopeDetail,fzS:{value:new THREE.Vector3(1/a.s,1/b.s,1/c.s)},wet,special:{value:new THREE.Vector4(...L.special[0],L.special[1])},iceLook:{value:L.ice?1:0},bump:{value:new THREE.Vector3(...(L.bump||[1,.9,1.25]))}};
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,u);
   s.vertexShader='attribute vec3 coastBiome;varying vec3 vCoastBiome;attribute vec4 splat;varying vec4 vSplat;varying vec3 vW,vWN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCoastBiome=coastBiome;vSplat=splat;vW=position;vWN=normal;');
   s.fragmentShader=`uniform sampler2D A,An,B,Bn,R,Rn,fzNoise;uniform vec3 tA,tB,tR,fzS,bump;uniform vec4 special;varying vec3 vCoastBiome;uniform float wet,iceLook,scopeDetail;varying vec4 vSplat;varying vec3 vW,vWN;
    vec4 fzK;vec3 fzN,fzTri;float fzPud,fzFar;const mat2 rot=mat2(.8,.6,-.6,.8);\n`+s.fragmentShader
   .replace('#include <map_fragment>',`
    fzN=normalize(vWN);float fzD=distance(cameraPosition,vW);fzFar=smoothstep(24.,190.,fzD/scopeDetail);
    vec4 n1=texture2D(fzNoise,vW.xz*.0113),n2=texture2D(fzNoise,vW.xz*.083);
    float j=(n1.r-.5)*.9+(n2.g-.42)*.75;
    vec4 k=clamp(vSplat,0.,1.);k=clamp(k+j*4.*k*(1.-k),0.,1.);k*=k;fzK=k/max(.0001,k.x+k.y+k.z+k.w);
    vec2 ua=vW.xz*fzS.x,ub=vW.xz*fzS.y;
    vec3 ca=mix(texture2D(A,ua).rgb,texture2D(A,rot*ua*.171+n1.gb*.4).rgb,.30+.52*fzFar)*tA;
    vec3 cb=mix(texture2D(B,ub).rgb,texture2D(B,rot*ub*.193).rgb,.24+.56*fzFar)*tB;
    fzTri=pow(abs(fzN),vec3(5.));fzTri/=fzTri.x+fzTri.y+fzTri.z;
    vec3 q=vW*fzS.z;
    vec3 cr=texture2D(R,q.zy).rgb*fzTri.x+texture2D(R,q.xy).rgb*fzTri.z+texture2D(R,q.xz).rgb*fzTri.y;
    cr=mix(cr,texture2D(R,q.xz*.21+q.y*.17).rgb*.6+cr*.4,.35+.4*fzFar)*(.80+.5*n2.r)*tR;
    vec3 cs=special.rgb;
    if(iceLook>.5){float cr1=smoothstep(.035,.0,abs(texture2D(fzNoise,vW.xz*.021).g-.62)),cr2=smoothstep(.022,.0,abs(texture2D(fzNoise,vW.xz*.074+.3).g-.66));cs=mix(cs,vec3(.62,.76,.86),n1.r*.55)+vec3(.30,.34,.36)*(cr1*.65+cr2*.4);cs=mix(cs,vec3(.84,.89,.94),smoothstep(.52,.68,n1.b*.5+n2.r*.5)*.85);}
    vec3 col=ca*fzK.x+cb*fzK.y+cr*fzK.z+cs*fzK.w;
    col*=.86+.30*n1.r;
    float flatness=smoothstep(.965,.996,fzN.y)*(1.-fzK.z);
    fzPud=smoothstep(.50,.60,n2.r*.45+n1.r*.55+wet*.10)*flatness*smoothstep(.35,.9,wet)*(1.-iceLook);
    col*=1.-wet*.30-fzPud*.45*(1.-wet*.3);
    if(${ctx.theme?'0.0':'1.0'}>0.5&&vW.y>1.0){
      float j=70.*sin(vW.x*.005+vW.z*.003);
      float sn=smoothstep(1450.,2050.,-vW.z+j);
      float la=smoothstep(1700.,2320.,-vW.x+j)*(1.-sn);
      float fo=smoothstep(1200.,1850.,vW.x-j)*(1.-sn)*(1.-la);
      if(vCoastBiome.x>-.1){sn=vCoastBiome.x;la=vCoastBiome.y;fo=vCoastBiome.z;}col=mix(col,vec3(.72,.80,.90)*(.81+.27*n1.r),sn);
      col=mix(col,vec3(.13,.078,.058)*(.67+.62*n2.r),la);
      col=mix(col,col*vec3(.62,.86,.60),fo);
      float dune=smoothstep(4500.,6000.,vW.z+350.*sin(vW.x*.0012))*smoothstep(1200.,3600.,-vW.x+400.*cos(vW.z*.001));
      col=mix(col,vec3(.79,.53,.25)*(.78+.34*n1.r+.05*sin(vW.z*1.6+vW.x*.6)),dune*(1.-max(fo,max(sn,la))));
    }
    diffuseColor.rgb*=col;`)
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    {vec3 na=(texture2D(An,ua).xyz*2.-1.)*bump.x,nb=(texture2D(Bn,ub).xyz*2.-1.)*bump.y;
     vec3 rx=texture2D(Rn,q.zy).xyz*2.-1.,ry=texture2D(Rn,q.xz).xyz*2.-1.,rz=texture2D(Rn,q.xy).xyz*2.-1.;
     vec2 g=na.xy*fzK.x+nb.xy*fzK.y;float dim=(1.-fzFar*.72)*(1.-fzPud);
     vec3 w=vec3(g.x,0.,g.y)*dim;
     w+=fzK.z*bump.z*(vec3(0.,rx.y,rx.x)*fzTri.x+vec3(ry.x,0.,ry.y)*fzTri.y+vec3(rz.x,rz.y,0.)*fzTri.z)*(1.-fzFar*.55);
     normal=normalize((viewMatrix*vec4(normalize(fzN+w),0.)).xyz);}`)
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;roughnessFactor=mix(roughnessFactor,special.a,fzK.w);roughnessFactor=mix(roughnessFactor,.80,fzK.z*.6);roughnessFactor*=1.-.42*wet;roughnessFactor=mix(roughnessFactor,.045,fzPud);`);
  };
  m.customProgramCacheKey=()=>'fz2-terreno-'+(ctx.theme?'regional':'costa-biomas');return m;
 }
 // Grade contínua dividida em setores; bordas compartilham vértices e normais.
 function sectors(scene,shared,source,mat,name,water,span){
  const pos=source.attributes.position,depth=source.attributes.showM,ids=source.index.array,buckets=new Map();
  for(let i=0;i<ids.length;i+=3){
   const a=ids[i],b=ids[i+1],c=ids[i+2];if(water&&Math.max(depth.getX(a),depth.getX(b),depth.getX(c))<-.32)continue;
   const x=Math.floor((pos.getX(a)+pos.getX(b)+pos.getX(c))/3/span),z=Math.floor((pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3/span),id=x+','+z;
   let q=buckets.get(id);if(!q)buckets.set(id,q={list:[],box:new THREE.Box3()});q.list.push(a,b,c);
   for(const j of [a,b,c]){const X=pos.getX(j),Y=pos.getY(j),Z=pos.getZ(j),{min,max}=q.box;if(X<min.x)min.x=X;if(Y<min.y)min.y=Y;if(Z<min.z)min.z=Z;if(X>max.x)max.x=X;if(Y>max.y)max.y=Y;if(Z>max.z)max.z=Z;}
  }
  for(const {list,box} of buckets.values()){
   const g=new THREE.BufferGeometry();for(const [k,v] of Object.entries(source.attributes))g.setAttribute(k,v);g.setIndex(list);
   g.boundingBox=box.expandByScalar(water?.5:.01);g.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
   const mesh=new THREE.Mesh(g,mat);
   mesh.receiveShadow=!water;mesh.name=name;mesh.matrixAutoUpdate=false;
   if(shared)shared(mesh);
   (scene.localTiles??=[]).push(mesh);scene.add(mesh);
  }
 }
 const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
 function landscape(scene,ctx){
  const W=WORLD_SIZE,n=880,ground=new THREE.PlaneGeometry(W,W,n,n).rotateX(-Math.PI/2),pos=ground.attributes.position,theme=ctx.theme;
  Costa32.warp(pos,n);for(let i=0;i<pos.count;i++)pos.setY(i,arenaMeshHeight(pos.getX(i),pos.getZ(i)));
  ground.computeVertexNormals();ground.deleteAttribute('uv');
  const nor=ground.attributes.normal,splat=new Float32Array(pos.count*4),colors=new Float32Array(pos.count*3);
  const patch=(x,z)=>.5+.28*Math.sin(x*.0113+2*Math.sin(z*.0071))*Math.cos(z*.0127+1.4*Math.sin(x*.0053))+.22*Math.sin(x*.031+z*.027)*Math.cos(z*.037-x*.019);
  const costa=(x,z,y,slope)=>{const r=smooth((slope-.20)/.26)+smooth((y-64)/40)*.55,s=smooth((5.2-y)/3.2);return [Math.max(0,1-r-s),s*(1-Math.min(1,r)),Math.min(1,r),0];};
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),slope=1-nor.getY(i);
   splat.set(theme?.splat?theme.splat(x,z,y,slope,smooth):costa(x,z,y,slope),i*4);
   const p=patch(x,z),t=theme?.tint?theme.tint(p,x,z,y):[.80+.34*p,.90+.16*p,.72+.34*(1-p)];colors.set(t,i*3);
  }
  const biome=new Float32Array(pos.count*3).fill(-1);
 if(!theme){
 for(let i=0;i<pos.count;i++){const b=CostaNature.region(pos.getX(i),pos.getZ(i));biome.set([b.snow,b.lava,b.forest],3*i)}
 }
 ground.setAttribute('coastBiome',new THREE.BufferAttribute(biome,3));
 ground.setAttribute('splat',new THREE.BufferAttribute(splat,4));ground.setAttribute('color',new THREE.BufferAttribute(colors,3));
  sectors(scene,null,ground,material(ctx),'Terreno',false,Math.min(512,W/32));
  const step=20,m=880,sea=new THREE.PlaneGeometry(m*step,m*step,m,m).rotateX(-Math.PI/2),p=sea.attributes.position,depth=new Float32Array(p.count);
  Costa32.warp(p,m);for(let i=0;i<p.count;i++)depth[i]=-arenaMeshHeight(p.getX(i),p.getZ(i));
  const show=new Float32Array(p.count);for(let i=0;i<p.count;i++){let v=depth[i];if(step<20&&v<-.3)for(const [a,b] of [[5,0],[-5,0],[0,5],[0,-5],[5,5],[-5,-5],[5,-5],[-5,5]])v=Math.max(v,-arenaMeshHeight(p.getX(i)+a,p.getZ(i)+b));show[i]=v;}
  sea.setAttribute('showM',new THREE.BufferAttribute(show,1));sea.setAttribute('depthM',new THREE.BufferAttribute(depth,1));sea.deleteAttribute('uv');
  const mat=waterMaterial(theme,W);
  if(depth.some(d=>d>-.32))sectors(scene,null,sea,mat,'Água',true,Math.min(512,W/32));
  if(!theme||theme.ocean){
   const edge=W/2,far=edge+7000,ring=new THREE.BufferGeometry(),v=[],ix=[];
   for(const [a,b,c,d] of [[-far,-far,far,-edge],[-far,edge,far,far],[-far,-edge,-edge,edge],[edge,-edge,far,edge]]){const k=v.length/3;v.push(a,0,b,c,0,b,c,0,d,a,0,d);ix.push(k,k+2,k+1,k,k+3,k+2);}
   ring.setAttribute('position',new THREE.Float32BufferAttribute(v,3));ring.setAttribute('depthM',new THREE.Float32BufferAttribute(new Float32Array(v.length/3).fill(40),1));ring.setIndex(ix);
   const o=new THREE.Mesh(ring,mat);o.frustumCulled=false;o.name='Água · horizonte';scene.add(o);
  }else if(theme.rim!==false){
   const far=W/2+5200,h=theme.rimHeight??1,ring=new THREE.BufferGeometry(),v=[],ix=[];
   for(const [a,b,c,d] of [[-far,-far,far,-W/2],[-far,W/2,far,far],[-far,-W/2,-W/2,W/2],[W/2,-W/2,far,W/2]]){const k=v.length/3;v.push(a,h,b,c,h,b,c,h,d,a,h,d);ix.push(k,k+2,k+1,k,k+3,k+2);}
   ring.setAttribute('position',new THREE.Float32BufferAttribute(v,3));ring.setIndex(ix);ring.computeVertexNormals();
   const o=new THREE.Mesh(ring,new THREE.MeshStandardMaterial({color:new THREE.Color(...(theme.rimColor||[.2,.2,.2])),roughness:1,side:THREE.DoubleSide}));o.frustumCulled=false;o.name='Entorno';scene.add(o);
  }
  return mat;
 }
 // Reflexo do céu calculado na direção refletida, com absorção por profundidade.
 function waterMaterial(theme,W){
  const S=FZ2Render.skyUniforms,look=theme?.water||{},deep=new THREE.Color(...(look.deep||[.006,.042,.066])),shallow=new THREE.Color(...(look.shallow||[.045,.205,.205]));
  return new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,fog:true,
   uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),...S,clock,storm,deep:{value:deep},shallow:{value:shallow},fine:{value:FortzoneSettings.get('water')==='high'?1:0}},
   vertexShader:`uniform float clock,storm;attribute float depthM;varying vec3 w;varying float d;varying float vFogDepth;
    void main(){w=position;d=depthM;
     float swell=dot(w.xz,vec2(.157,.113))-clock*1.46+.68*sin(dot(w.xz,vec2(.024,-.033))+clock*.19);
     w.y+=(.052+.078*storm)*sin(swell)*smoothstep(.0,1.3,d);w.y+=(.075+.05*storm)*(sin(.11*w.x+clock+.65*sin(w.z*.042-clock*.31))+sin(.079*w.z-clock*.83+.55*sin(w.x*.037+clock*.23)));
     w.y+=(.10*sin(dot(w.xz,vec2(.576,.752))-3.05*clock)+.045*sin(dot(w.xz,vec2(1.312,-.624))-4.08*clock))*smoothstep(.0,1.3,d);vec4 mv=viewMatrix*vec4(w,1.);vFogDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:FZ2Render.skyGLSL+'\n'+THREE.ShaderChunk.fog_pars_fragment.replace('varying float vFogDepth;','')+`
    uniform float storm,fine;uniform vec3 deep,shallow;varying vec3 w;varying float d;varying float vFogDepth;
    vec2 slope(vec2 p){vec2 e=vec2(.0085,0.);
     vec2 a=p*.021+vec2(clock*.0085,clock*.0052),b=p*.077-vec2(clock*.0125,-clock*.0098),c=p*.23+vec2(-clock*.021,clock*.026);
     float a0=texture2D(noiseMap,a).r,b0=texture2D(noiseMap,b).r,c0=texture2D(noiseMap,c).r;
     return vec2(texture2D(noiseMap,a+e).r-a0,texture2D(noiseMap,a+e.yx).r-a0)*1.35+vec2(texture2D(noiseMap,b+e).r-b0,texture2D(noiseMap,b+e.yx).r-b0)*1.15+vec2(texture2D(noiseMap,c+e).r-c0,texture2D(noiseMap,c+e.yx).r-c0)*.8;}
    void main(){
     vec3 v=normalize(cameraPosition-w);float dist=distance(cameraPosition,w),far=smoothstep(60.,900.,dist);
     vec2 s=slope(w.xz)*(1.+storm*.9)*mix(1.,.42,far);s+=.018*vec2(sin(dot(w.xz,vec2(.091,.133))-clock*.71),cos(dot(w.xz,vec2(.071,-.104))-clock*.51));
     s+=vec2(.157,.113)*(.052+.078*storm)*cos(dot(w.xz,vec2(.157,.113))-clock*1.46+.68*sin(dot(w.xz,vec2(.024,-.033))+clock*.19));
     s+=(.10*vec2(.576,.752)*cos(dot(w.xz,vec2(.576,.752))-3.05*clock)+.045*vec2(1.312,-.624)*cos(dot(w.xz,vec2(1.312,-.624))-4.08*clock))*smoothstep(.0,1.3,d);
     if(storm>.03&&dist<60.){vec2 cell=w.xz*2.3;float phase=fract(clock*1.7+texture2D(noiseMap,floor(cell)*.018).r*17.);
      vec2 ripple=fract(cell)-.5;float radius=length(ripple);
      s+=ripple*storm*(1.-phase)*.45*(1.-smoothstep(.0,.055,abs(radius-phase*.46)));}
     vec3 n=normalize(vec3(-s.x*1.9,1.,-s.y*1.9));if(!gl_FrontFacing)n=-n;
     float f=.02+.98*pow(1.-clamp(dot(v,n),0.,1.),5.);f=mix(f,min(f,.62),far*.5);
     vec3 r=reflect(-v,n);r.y=abs(r.y)+.02;r=normalize(r);
     vec3 refl=fine>.5?skyColor(r):air(r);refl=min(refl,vec3(9.));
     vec3 L=direct*(1.-gloom*.7);float up=max(sun.y,.0);
     vec3 body=mix(shallow,deep,1.-exp(-max(d,0.)*.42))*(zenith*.9+horizon*.8+L*(.25+up*1.1));
     body+=shallow*L*pow(max(dot(-v,sun),0.),3.)*.35;
     vec3 h=normalize(v+sun);refl+=L*pow(max(dot(n,h),0.),260.)*13.*(1.-night);
     float caustic=pow(1.-abs(sin(w.x*.82+w.z*.67+clock*.61)*sin(w.z*.74-w.x*.32-clock*.43)),8.);
     body+=vec3(.045,.08,.075)*caustic*exp(-max(0.,d)*.55)*(1.-far);
     vec3 col=mix(body,refl,f);
     vec4 q=texture2D(noiseMap,w.xz*.062+vec2(clock*.006,-clock*.004)),q2=texture2D(noiseMap,w.xz*.31-vec2(clock*.011,0.));
     float swash=.10+.09*sin(clock*.72+w.x*.021+w.z*.017),foam=(1.-smoothstep(.02,.45+swash,max(d,0.)))*smoothstep(.43,.82,q.g*.6+q2.r*.5)*.40;
     foam+=smoothstep(.60,.76,q.g*.62+q2.g*.4)*storm*.26*(1.-far);
     foam=clamp(foam,0.,.46);col=mix(col,(horizon+L*.55)*.92,foam);
     float alpha=clamp(mix(1.-exp(-max(d,0.)*.95),1.,f*1.4)+foam*.31,0.,.965);
     if(cameraPosition.y<-.05){gl_FragColor=vec4(mix(shallow*1.6,refl*.6,.25),.55);}
     else gl_FragColor=vec4(col,alpha*smoothstep(-.12,.05,d+.06));
     `+THREE.ShaderChunk.fog_fragment+`
    }`});
 }
 function update(t,rain,dt){clock.value=t;storm.value=rain;const fov=typeof scopeOpticalFov==='function'&&typeof game!=='undefined'&&game?scopeOpticalFov():typeof camera!=='undefined'?camera.fov:75;scopeDetail.value=Math.min(4,Math.max(1,Math.tan(75*Math.PI/360)/Math.tan(Math.max(5,fov)*Math.PI/360)));const goal=rain>.25?1:0;wet.value+=(goal*Math.min(1,rain*1.3)-wet.value)*Math.min(1,dt*(goal?.14:.035));}
 return {landscape,surface,update,wet,smooth,scopeDetail,sectors};
})();
