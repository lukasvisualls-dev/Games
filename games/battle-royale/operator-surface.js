/* The clothing masks use unposed metres, so they move with the skinned surface. */
const OperatorSurface=(()=>{
 const T=THREE,V=(...a)=>new T.Vector3(...a);
 const color=n=>new T.Color(n).convertSRGBToLinear();
 const lib={};
 async function load(){
  const loader=new T.TextureLoader(),base='assets/operators/';
  await Promise.all(Object.entries(OperatorKit.roster).map(async([id,{file}])=>{
   const response=await fetch(base+file+'.bin');
   if(!response.ok)throw Error('Malha ausente · '+file);
   const data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
   const images={};
   await Promise.all(['body_color','body_normal','head_color','head_normal',...(data.parts.opacity?['hair']:[])].map(async k=>{
    const t=await loader.loadAsync(base+file+'-'+k+(k==='hair'?'.png':'.jpg'));
    if(!k.includes('normal'))t.encoding=T.sRGBEncoding;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
    images[k]=t;
   }));
   lib[id]={...data,images,file};
  }));
  return lib;
 }
 const fragment=`
 varying vec3 vRest;
 varying vec2 vOriginal;
 uniform vec3 eyes, hairTint, skinTint, shirt, pants, gloves, boots, makeup, eyeTint;
 uniform vec4 trim, accentR, accentG, accentB;
 uniform float alphaHair, beard, freckle, make, summer, shoe, female;
 float boxMask(vec2 p, vec2 size){return 1.-smoothstep(.91,1.06,length(p/size));}
 float noiseCell(vec2 p){p=floor(p);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 vec3 fabric(vec3 tex,vec3 dye,float mode,vec3 accent,vec2 coord){
  if(mode<-.5)return tex;
  float l=dot(tex,vec3(.24,.59,.17));
  float weave=.95+.055*sin(coord.x*1200.)*sin(coord.y*1400.);
  float mark=0.;
  if(mode<.5)mark=.15*step(.87,fract(coord.x*14.))*step(.5,fract(coord.y*7.));
  else if(mode<1.5)mark=.34*step(.5,noiseCell(coord*29.)*.5+noiseCell(coord*12.)*.5);
  else if(mode<2.5)mark=.38*step(.64,noiseCell(coord*43.)*.35+noiseCell(coord*15.)*.65);
  else if(mode<3.5)mark=.18*step(.92,fract((coord.y+coord.x*.1)*12.));
  else if(mode<4.5)mark=.17*step(.84,fract((coord.y+coord.x*.33)*6.));
  else if(mode<5.5)mark=.62*step(.53,noiseCell(coord*13.)*.65+noiseCell(coord*28.)*.35);
  else if(mode<6.5)mark=.35*step(.8,fract(coord.x*6.));
  else mark=.93*step(.963,fract((coord.y-abs(coord.x)*.45)*6.));
  return mix(dye,accent,mark)*weave*clamp(.36+sqrt(max(l,0.))*2.,.37,1.15);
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
 float lips=boxMask(a-vec2(.0,-.070),vec2(.026,.010));
 float shade=boxMask(a-vec2(.032,.009),vec2(.021,.009));
 float cheeks=boxMask(a-vec2(.043,-.031),vec2(.023,.014));
 skin=mix(skin,makeup*(.32+raw.r),make*front*(.66*lips+.43*shade+.18*cheeks));
 skin*=1.-front*beard*smoothstep(.048,.101,-p.y)*(1.-lips)*(.48+.3*noiseCell(vOriginal*880.))*(1.-smoothstep(.11,.15,-p.y));
 skin*=1.-front*freckle*cheeks*step(.942,noiseCell(vOriginal*309.))*.47;
 diffuseColor.rgb=mix(mix(skin,tintHair(raw),scalp),raw*eyeTint,eye);
 `;
 const bodyShader=`
 vec3 p=vRest;
 vec3 raw=diffuseColor.rgb;
 float x=abs(p.x);
 vec2 coord=vec2(x+.18*p.z,p.y);
 float hand=smoothstep(mix(.556,.495,female),mix(.563,.501,female),x);
 float low=1.-step(mix(1.009,1.025,female),p.y);
 float ankle=shoe==1.?.12:.188;
 if(summer>0.&&p.y<summer&&p.y>ankle-.023)discard;
 if(shoe>1.5&&p.y<(summer>0.?summer:.17))discard;
 vec3 base=raw*skinTint;
 if(p.y<ankle&&shoe<1.5){
  base=fabric(raw,boots,trim.w,vec3(accentR.w,accentG.w,accentB.w),coord);
  if(trim.w>=0.&&p.y<.03)base=shoe==1.?vec3(.67):vec3(.018);
 }else if(low>.5&&x<.33){
  base=fabric(raw,pants,trim.y,vec3(accentR.y,accentG.y,accentB.y),coord);
  if(summer>0.&&p.y<summer+.014)base*=.52;
  if(trim.y>=0.){
   float knee=boxMask(vec2(x-.103,p.y-.506),vec2(.06,.09))*step(.024,p.z);
   base*=1.-.39*knee;
   if(p.y>.66&&p.y<.865&&x>.139)base*=.75;
   if(p.y>.968&&p.y<1.017)base*=.37;
   if(p.y>.971&&p.y<1.013&&x<.038)base=vec3(.093,.105,.111);
  }
 }else if(hand>.5){
  if(trim.z>=0.){
   base=fabric(raw,gloves,trim.z,vec3(accentR.z,accentG.z,accentB.z),coord*2.35);
   float d=length(vec2(x-mix(.588,.524,female),p.y-mix(1.046,1.063,female)));
   if(d<.04||abs(d-.078)<.009)base*=.38;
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
    if(x>.39&&x<.453)base*=.73;
   }
  }
 }
 diffuseColor.rgb=base;
 `;
 const bareShader=`
 float y=vRest.y;
 if(y>(summer>0.?summer+.018:.186)|| (shoe<1.5&&y<(shoe==1.?.11:.175)))discard;
 diffuseColor.rgb=vec3(.615,.347,.226)*skinTint*(.9+.11*smoothstep(.03,.1,y));
 `;
 function finish(mat,part,uniforms){
  mat.customProgramCacheKey=()=>'rb62-'+part;
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms);
   s.vertexShader='varying vec3 vRest;varying vec2 vOriginal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position; vOriginal=uv;');
   const code=part==='body'?bodyShader:part==='head'?faceShader:part==='bare'?bareShader:'diffuseColor.rgb=tintHair(diffuseColor.rgb);';
   s.fragmentShader=fragment+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+code);
  };
  return mat;
 }
 function materials(data,view){
  const u={};for(const k of 'eyes hairTint skinTint shirt pants gloves boots makeup eyeTint trim accentR accentG accentB alphaHair beard freckle make summer shoe female'.split(' '))u[k]={value:0};
  const mats={};
  for(const k of Object.keys(data.parts)){
   if(view&&k!=='body')continue;
   const opts=k==='bare'?{}:k==='opacity'?{map:data.images.hair,alphaTest:.39,side:T.DoubleSide}:{map:data.images[k+'_color'],normalMap:data.images[k+'_normal'],normalScale:new T.Vector2(.46,-.46)};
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
   u.female.value=Number(data.sex==='female');u.eyes.value=V(0,...data.landmarks.LEye.slice(1));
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
   return {summer:u.summer.value,shoe:u.shoe.value};
  }
  return {mats,apply,u};
 }
 return {lib,load,materials};
})();
