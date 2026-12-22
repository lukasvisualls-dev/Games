/* The clothing masks use unposed metres, so they move with the skinned surface. */
const OperatorSurface=(()=>{
 const T=THREE,V=(...a)=>new T.Vector3(...a);
 const color=n=>new T.Color(n).convertSRGBToLinear();
 const lib={};
 async function load(){
  const loader=new T.TextureLoader(),base='assets/operators/';
  const shared={};
  await Promise.all(['dermis','canvas','hide'].map(async name=>{
   const map=await loader.loadAsync(base+name+'.png');
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
   shared[name]=map;
  }));
  await Promise.all(Object.entries(OperatorKit.models).map(async([id,{file}])=>{
   const response=await fetch(base+file+'.bin');
   if(!response.ok)throw Error('Malha ausente · '+file);
   const data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
   const images={...shared};
   await Promise.all(['body_color','body_normal','head_color','head_normal',...(data.parts.opacity?['hair']:[])].map(async k=>{
    const t=await loader.loadAsync(base+file+'-'+k+(k==='hair'?'.png':'.jpg'));
    if(!k.includes('normal'))t.encoding=T.sRGBEncoding;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
    images[k]=t;
   }));
   lib[id]={...data,images,file};
  }));
  return lib;
 }
 const fragment=`
 varying vec3 vRest;
 varying vec2 vOriginal;
 uniform sampler2D dermisMap, canvasMap, hideMap;
 uniform vec3 wristOrigin, wristAxis, knuckleAxis, palmNormal;
 uniform float wetness, effort;
 uniform vec3 eyes, hairTint, skinTint, shirt, pants, gloves, boots, makeup, eyeTint;
 uniform vec4 trim, accentR, accentG, accentB;
 uniform float alphaHair, beard, freckle, make, summer, shoe, female, primaryActor;
 float boxMask(vec2 p, vec2 size){return 1.-smoothstep(.91,1.06,length(p/size));}
 float noiseCell(vec2 p){p=floor(p);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 vec3 fabric(vec3 tex,vec3 dye,float mode,vec3 accent,vec2 coord){
  if(mode<-.5)return tex;
  float l=dot(tex,vec3(.24,.59,.17));
  float weave=.93+.13*smoothstep(.025,.5,l);
  float mark=0.;
  if(mode<.5)mark=.032*smoothstep(.43,.5,abs(fract(coord.x*7.)-.5));
  else if(mode<1.5)mark=.34*step(.5,noiseCell(coord*29.)*.5+noiseCell(coord*12.)*.5);
  else if(mode<2.5)mark=.38*step(.64,noiseCell(coord*43.)*.35+noiseCell(coord*15.)*.65);
  else if(mode<3.5)mark=.18*step(.92,fract((coord.y+coord.x*.1)*12.));
  else if(mode<4.5)mark=.17*step(.84,fract((coord.y+coord.x*.33)*6.));
  else if(mode<5.5)mark=.62*step(.53,noiseCell(coord*13.)*.65+noiseCell(coord*28.)*.35);
  else if(mode<6.5)mark=.35*step(.8,fract(coord.x*6.));
  else mark=.93*step(.963,fract((coord.y-abs(coord.x)*.45)*6.));
  return mix(dye,accent,mark)*weave*clamp(.23+pow(max(l,.001),.43)*1.85,.29,1.31);
 }
 vec3 tintHair(vec3 tex){
  return mix(tex,hairTint*(.41+1.7*sqrt(max(.0,dot(tex,vec3(.3,.5,.2))))),alphaHair);
 }
 `;
 const faceShader=`
 vec3 p=vRest-eyes;
 vec2 a=vec2(abs(p.x),p.y);
 vec3 raw=diffuseColor.rgb;
 // Eye islands sit below the face in the source atlas.
 float eye=boxMask((vec2(abs(vOriginal.x-.5),vOriginal.y)-vec2(.236,.065)),vec2(.071,.065));
 float scalp=max(smoothstep(.072,.098,p.y),smoothstep(.073,.103,-p.z)*smoothstep(-.135,-.017,p.y));
 scalp=max(scalp,smoothstep(.05,.084,a.x)*smoothstep(.004,.04,p.y));
 float front=smoothstep(-.018,.017,p.z)*(1.-eye);
 vec3 skin=raw*skinTint;
 // Soft cosmetic masks follow the lip line and avoid tinting the teeth.
 float lipDepth=p.y+.071-.003*smoothstep(.009,.025,a.x);
 float lips=(1.-smoothstep(.61,1.08,length(vec2(a.x/.026,lipDepth/.008))))*
  smoothstep(.025,.12,raw.r-raw.g);
 float shade=boxMask(a-vec2(.032,.009),vec2(.021,.009));
 float cheeks=exp(-dot((a-vec2(.043,-.031))/vec2(.023,.015),(a-vec2(.043,-.031))/vec2(.023,.015)));
 skin=mix(skin,makeup*(.32+raw.r),make*front*(.54*lips+.22*shade+.12*cheeks));
 skin*=1.-front*beard*smoothstep(.048,.101,-p.y)*(1.-lips)*(.48+.3*noiseCell(vOriginal*880.))*(1.-smoothstep(.11,.15,-p.y));
 skin*=1.-front*freckle*cheeks*step(.942,noiseCell(vOriginal*309.))*.47;
 float tissue=(1.-eye)*(1.-scalp);
 vec3 micro=(texture2D(dermisMap,vOriginal*5.4).rgb-.5)*tissue;
 skin*=vec3(1.+.06*effort*cheeks,1.-.04*effort*cheeks,1.-.05*effort*cheeks);
 diffuseColor.rgb=mix(mix(skin,tintHair(raw),scalp),raw*eyeTint,eye)*(1.+.175*micro.z);
 float glossZone=front*(1.-smoothstep(.011,.034,a.x))*(1.-smoothstep(.06,.12,abs(p.y)));
 float materialRoughness=mix(.61-.103*glossZone-.125*lips-.08*effort+.16*micro.z,.19,eye);
 materialRoughness=mix(materialRoughness,.73,scalp)-.21*wetness;
 vec2 fineNormal=micro.xy*.39;
 `;
 const bodyShader=`
 vec3 p=vRest;
 vec3 raw=diffuseColor.rgb;
 float x=abs(p.x);
 vec2 coord=vec2(x+.18*p.z,p.y);
 // Measure the cuff from each wrist along the actual forearm, mirrored in X.
 vec3 offset=vec3(x,p.yz)-wristOrigin;
 float w=dot(offset,wristAxis);
 float across=dot(offset,knuckleAxis);
 float back=-dot(offset,palmNormal);
 bool hand=x>.305&&w>-.054;
 bool glove=hand&&trim.z>=0.;
 bool leather=glove||(p.y<(primaryActor>.5?.216:.188)&&shoe<1.5);
 bool skin=false;
 float pad=0.,seam=0.;
 // Fetch before branching/discard so that derivatives and mips remain defined.
 vec3 pores=texture2D(dermisMap,vOriginal*17.).rgb-.5;
 vec3 twill=texture2D(canvasMap,vOriginal*11.).rgb-.5;
 vec3 grain=texture2D(hideMap,vOriginal*12.).rgb-.5;
 float low=1.-step(mix(1.009,1.025,female),p.y);
 float ankle=shoe==1.?.12:(primaryActor>.5?.216:.188);
 if(summer>0.&&p.y<summer&&p.y>ankle-.023)discard;
 if(shoe>1.5&&p.y<(summer>0.?summer:.17))discard;
 vec3 base=raw*skinTint;
 if(p.y<ankle&&shoe<1.5){
  base=fabric(raw,boots,trim.w,vec3(accentR.w,accentG.w,accentB.w),coord);
  if(trim.w>=0.&&shoe<.5){
   float toe=smoothstep(.118,.128,p.z);
   float rim=1.-smoothstep(.001,.004,abs(p.y-.036));
   base*=1.-.35*toe-.61*rim;
   if(p.z>.027&&p.z<.119&&p.y>.067&&p.y<.154){
    float dx=abs(x-.108);
    float lace=abs(fract((p.y-.44*p.z+.48*dx)*58.)-.5);
    base=mix(base,vec3(.127),.86*(1.-smoothstep(.048,.14,lace))*(1.-smoothstep(.026,.032,dx)));
   }
  }
  if(trim.w>=0.&&p.y<.03)base=shoe==1.?vec3(.67):vec3(.018);
  if(primaryActor>.5&&shoe<.5&&trim.w>=0.){
   float edge=1.-smoothstep(.001,.0035,abs(p.y-.201));
   float soleLine=1.-smoothstep(.001,.003,abs(p.y-.038));
   float vamp=1.-smoothstep(.001,.003,abs(p.z-.115+.23*(p.y-.09)));
   float tread=step(.56,fract(p.z*32.))*step(p.y,.025);
   base*=1.-.42*edge-.36*soleLine-.16*vamp-.28*tread;
   base*=.91+.18*grain.x;
   seam+=edge*.4+vamp*.4;
  }
 }else if(low>.5&&x<.33){
  base=fabric(raw,pants,trim.y,vec3(accentR.y,accentG.y,accentB.y),coord);
  if(trim.y>=0.){
   float pleat=sin(p.y*145.+p.z*38.+x*26.);
   base*=1.+.084*pleat*(1.-smoothstep(.025,.119,abs(p.y-.51)));
   if(x>.137&&p.y>.668&&p.y<.861){
    float flap=abs(p.y-.815+.12*abs(p.z));
    base*=.98-.38*(1.-smoothstep(.001,.005,flap));
    if(abs(abs(p.z)-.055)<.002)base*=.71;
   }
  }
  if(summer>0.&&p.y<summer+.014)base*=.52;
  if(trim.y>=0.){
   float knee=boxMask(vec2(x-.103,p.y-.506),vec2(.06,.09))*step(.024,p.z);
   base*=1.-.39*knee;
   if(p.y>.66&&p.y<.865&&x>.139)base*=.75;
   if(p.y>.968&&p.y<1.017)base*=.37;
   if(p.y>.971&&p.y<1.013&&x<.038)base=vec3(.093,.105,.111);
  }
 }else if(hand){
  skin=!glove;
  if(glove){
   // Reinforced metacarpals, stitched wrist strap and side panels.
   vec3 accent=vec3(accentR.z,accentG.z,accentB.z);
   float outer=smoothstep(-.006,.006,back);
   float strap=1.-smoothstep(.011,.013,abs(w+.035));
   float rib=abs(fract((across+.011)*45.)-.5);
   float knuckle=1.-smoothstep(.61,1.,length(vec2(rib*2.15,(w-.084)/.018)));
   pad=outer*knuckle*(1.-smoothstep(.038,.049,abs(across)));
   float panel=1.-smoothstep(.002,.004,abs(abs(across)-.031+.006*sin(w*59.)));
   float stitch=(1.-smoothstep(.00045,.0011,abs(abs(w+.035)-.009)))*
       smoothstep(-.34,.27,cos(across*1320.));
   float edge=1.-smoothstep(.0008,.002,abs(abs(w+.035)-.012));
   seam=stitch+.55*panel*outer*smoothstep(.01,.025,w)*(1.-smoothstep(.058,.07,w));
   base=fabric(raw,gloves,trim.z,accent,vec2(across,w)*1.5);
   base=mix(base,gloves*(.63+.32*outer),strap*.9);
   // Stitch lines are laid out in hand space so the seam stays at the
   // edge of the reinforcement as the finger bones articulate.
   float zone=smoothstep(-.014,.0,w)*(1.-smoothstep(.083,.107,w));
   float bound=abs(across)-.023-.008*smoothstep(.012,.067,w);
   float piping=min(abs(bound+.0015*sin(85.*w)),abs(w-.057-.22*abs(across)));
   float welt=(1.-smoothstep(.0008,.0023,piping))*outer*zone;
   float thread=(1.-smoothstep(.00036,.001,abs(piping-.0027)))*outer*zone;
   thread*=smoothstep(-.22,.08,cos(1310.*(w+across)));
   float segments=abs(fract((w-.107+.17*abs(across))*36.)-.5);
   float flexion=smoothstep(.395,.5,segments)*smoothstep(.1,.11,w);
   float reinforcement=(1.-smoothstep(-.001,.001,bound))*zone*outer;
   float ridge=smoothstep(.23,.75,pad)*(1.-smoothstep(.75,1.,pad));
   float tint=dot(base,vec3(.32,.55,.13));
   base=mix(base,vec3(tint),.24)*.82;
   base=mix(base,mix(gloves*.52,vec3(tint),.42),reinforcement*.86);
   base*=1.-.32*edge-.32*pad-.23*(1.-outer)-.45*welt-.21*flexion+.26*ridge;
   base+=vec3(.027*ridge+.006*reinforcement+.004*outer);
   base=mix(base,mix(accent,vec3(.29),.28),min(.47,.41*seam+.38*thread));
   seam+=welt+flexion;
  }
 }else{
  float sleeve=step(x,mix(.309,.189,female));
  if(sleeve>.5||trim.x>=0.&&trim.x!=4.&&trim.x!=6.){
   base=fabric(raw,shirt,trim.x,vec3(accentR.x,accentG.x,accentB.x),coord);
   if(trim.x>=0.&&trim.x!=4.&&trim.x!=6.){
    if(x<.003)base*=.29;
    if(p.z>0.&&x>.024&&x<.131&&p.y>1.185&&p.y<1.32){
     base*=p.y>1.284?.62:.82;
     if(p.y<1.29&&p.y>1.284)base*=.33;
    }
    if(p.y<1.37&&p.y>1.213&&x>.179&&x<.277)base*=.69;
    if(x>.305&&w<-.054){
     float fold=sin(w*173.+back*49.+across*65.);
     float binding=1.-smoothstep(.002,.012,abs(w+.079));
     base*=.78+.105*fold-.24*binding;
     if(abs(w+.062)<.0013||abs(w+.097)<.0013)base*=.49;
    }
    if(x<.14&&p.y>1.34){
     float collar=length(vec2(x,p.z-.004))+.26*(p.y-1.425);
     base*=1.-.45*(1.-smoothstep(.004,.016,abs(collar-.082)));
    }
   }
  }else skin=true;
 }
 vec3 micro=skin?pores:(leather?grain:twill);
 float materialRoughness=skin?.61-.08*effort:(leather?.55-.15*pad+.13*seam:.83);
 materialRoughness+=.23*micro.z-(skin?.19:.27)*wetness;
 vec2 fineNormal=micro.xy*(skin?.38:leather?.82:.66);
 diffuseColor.rgb=base*(1.+(skin?.15:leather?.54:.37)*micro.z)*(1.-(skin?.03:.16)*wetness);
 `;
 const bareShader=`
 float y=vRest.y;
 if(y>(summer>0.?summer+.018:.186)|| (shoe<1.5&&y<(shoe==1.?.11:.175)))discard;
 diffuseColor.rgb=vec3(.615,.347,.226)*skinTint*(.9+.11*smoothstep(.03,.1,y));
 `;
 function finish(mat,part,uniforms){
  mat.customProgramCacheKey=()=>'rb65-'+part;
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms);
   s.vertexShader='varying vec3 vRest;varying vec2 vOriginal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position; vOriginal=uv;');
   const code=part==='body'?bodyShader:part==='head'?faceShader:part==='bare'?bareShader:'diffuseColor.rgb=tintHair(diffuseColor.rgb);';
   s.fragmentShader=fragment+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+code);
   if(part==='head'||part==='body'){
    // Preserve the atlas normal and add filtered tangent-space grain before lighting.
    const normals=T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;',
     'mapN.xy *= normalScale; mapN.xy += fineNormal; mapN = normalize(mapN);');
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',normals)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(materialRoughness,.18,.94);');
   }
  };
  return mat;
 }
 function materials(data,view){
  const u={};for(const k of 'eyes hairTint skinTint shirt pants gloves boots makeup eyeTint trim accentR accentG accentB alphaHair beard freckle make summer shoe female primaryActor'.split(' '))u[k]={value:0};
  for(const key of ['dermis','canvas','hide'])u[key+'Map']={value:data.images[key]};
  const point=name=>V(...data.landmarks['L '+name]);
  const wrist=point('Hand'),palm=point('Finger2').sub(wrist).normalize();
  const radial=point('Finger1').sub(point('Finger4')).projectOnPlane(palm).normalize();
  u.wristOrigin={value:wrist};u.wristAxis={value:wrist.clone().sub(point('Forearm')).normalize()};
  u.knuckleAxis={value:radial};u.palmNormal={value:palm.cross(radial)};
  u.wetness={value:0};u.effort={value:0};
  const mats={};
  for(const k of Object.keys(data.parts)){
   if(view&&k!=='body')continue;
   const opts=k==='bare'?{}:k==='opacity'?{map:data.images.hair,alphaTest:.39,side:T.DoubleSide}:{map:data.images[k+'_color'],normalMap:data.images[k+'_normal'],normalScale:new T.Vector2(k==='head'?.66:.81,k==='head'?-.66:-.81)};
   mats[k]=finish(new T.MeshStandardMaterial({...opts,roughness:k==='head'?.68:.82}),k,u);
  }
  function apply(p,traits){
   const accents=[],modes=[];
   for(const [i,k] of FORTZONE_CLOTHES.entries()){
    const entry=fortzoneSkin(k,p[k+'Skin']);
    u[k].value=color(entry.colors[0]);accents.push(color(entry.colors[1]||entry.colors[0]));modes.push(p.clothesMask&(1<<i)?entry.i??0:-1);
   }
   u.trim.value=new T.Vector4(...modes);
   for(const ch of ['R','G','B'])u['accent'+ch].value=new T.Vector4(...accents.map(c=>c[ch.toLowerCase()]));
   u.primaryActor.value=Number(data.file?.startsWith("kiq"));u.female.value=Number(data.sex==='female');u.eyes.value=V(0,...data.landmarks.LEye.slice(1));
   const leg=OperatorKit.get('pants',p.pantsSkin),foot=OperatorKit.get('boots',p.bootsSkin);
   u.summer.value=modes[1]>=0&&leg?.type==='shorts'?.592+leg.i*.014:0;
   u.shoe.value=modes[3]<0?3:foot?.type==='slides'?2:foot?.type==='shoes'?1:0;
   u.make.value=p.makeupSkin?1:0;
   u.makeup.value=color([0x42213b,0x6c514a,0xa45738,0x702747,0xad1c34,0xd65d72,0x503875,0x97214b][OperatorKit.get('makeup',p.makeupSkin)?.i||0]);
   u.beard.value=traits.beard*.01;u.freckle.value=traits.freckles*.01;
   u.eyeTint.value=color(0xffffff).lerp(color(traits.eyes<0?0x7ecc77:0x56a7ff),Math.abs(traits.eyes)*.01);
   u.skinTint.value=new T.Color().setRGB(...fortzoneTone(traits.tone));
   u.hairTint.value=color(fortzoneSkin('hair',p.hairSkin).colors[0]);
   u.alphaHair.value=p.hairSkin==='original'?0:1;
   return {summer:u.summer.value,shoe:u.shoe.value,gloved:modes[2]>=0};
  }
  return {mats,apply,u};
 }
 return {lib,load,materials};
})();
