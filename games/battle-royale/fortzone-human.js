/* MakeHuman CC0 continuous surfaces, transferred onto the existing FORTZONE skeleton.
   Garment regions are clipped at continuous anatomical boundaries; underwear is permanent. */
const FortzoneHuman=(()=>{
 const modelData={},geometryCache={};
 // Shared deterministic micro-surfaces: no additional draw calls or per-bot textures.
 function microTexture(kind){
  const size=256,pixels=new Uint8Array(size*size*4);let seed=17321;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=(seed>>>24)/255-.5;
   const weave=Math.sin(x*Math.PI/2)*Math.sin(y*Math.PI/2),grain=Math.sin(x*.47+y*.83)*Math.sin(y*.52-x*.61);
   const c=Math.round(kind==='skin'?128+n*30+grain*13:kind==='leather'?128+n*32+grain*25:kind==='hair'?190+Math.sin(x*1.47+Math.sin(y*.06)*1.1)*22+n*17:205+weave*13+n*11);
   pixels.set([c,c,c,255],(y*size+x)*4);
  }
  const t=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.repeat.set(kind==='skin'?4:2,kind==='skin'?8:6);t.needsUpdate=true;return t;
 }
 const fabric=microTexture('fabric'),pores=microTexture('skin'),leather=microTexture('leather'),hairGrain=microTexture('hair');
 const details=kind=>kind==='skin'?{bumpMap:pores,bumpScale:.0028,roughnessMap:pores,roughness:.82}:kind==='gloves'||kind==='boots'?{bumpMap:leather,bumpScale:.0025,roughnessMap:leather,roughness:.9}:{map:fabric,bumpMap:fabric,bumpScale:.003,roughness:.92};
 // Mirrored half-circumference, back centre at U=0, placket at U=1.
 // V is anatomical height. The cloth grain and tailoring are generated once
 // for all actors. Colour and stitch relief follow the same rest-space UVs.
 function fieldCloth(top){
  const w=1024,h=top?1024:2048,pixels=new Uint8Array(w*h*4);
  const {sin,cos,abs,min,max,hypot,round,imul}=Math;
  let seed=top?4521:2818;
  const band=(d,width)=>max(0,1-abs(d)/width);
  for(let j=0;j<h;j++){
   const v=j/(h-1),warp=sin(j*1.57),fold=sin(v*16)*.023;
   for(let i=0;i<w;i++){
    const u=i/(w-1);
    seed=(imul(seed,1664525)+1013904223)>>>0;
    const grain=((seed>>>24)-127)*.125+sin(i*1.57)*warp*12;
    let c=204+grain,edge=2,run=0;
    if(top){
     // Tailored shoulder yoke, centre zip and a zipped chest pocket.
     const yoke=.795-.06*u-.055*band(u-.58,.24);
     edge=abs(v-yoke);run=i;
     if(u>.96){
      c-=22+89*band(u-.989,.007)+49*band(u-.965,.005);
      if(u>.981&&j%7<4)c+=32;
      if(abs(u-.973)<.0017&&j%10<6)c+=59;
     }
     const x=abs(u-.794),lip=.692-.055*x;
     if(x<.111&&v>.495&&v<lip){
      c+=13-36*band(x-.065,.01)-22*band(v-.518,.014);
      if(v>lip-.054)c+=19-60*band(v-lip+.054,.009);
      if(hypot(u-.797,v-lip+.033)<.009)c-=96;
      edge=min(edge,.111-x,v-.495,lip-v,abs(v-lip+.054));
      if(edge===.111-x)run=j;
     }
     // Horizontal compression above the waistband, tapering toward the ribs.
     const p=v*164+sin(14*u+2*sin(v*16))*1.9+sin(8*u+v*9);
     c+=(sin(p)*19-42*band(sin(p*.5),.23))*band(v-.163,.163);
     c-=41*band(v-.063,.006);
    }else{
     // A woven webbing belt with keeper loops and front buckle.
     if(v>.913&&v<.993){
      c=83+grain+sin(j*1.57)*8;
      if(abs(u-.242)<.026||abs(u-.554)<.025||abs(u-.87)<.029)c=174+grain;
      if(u>.923&&abs(v-.953)<.029)c=abs(v-.953)>.019||u<.938?166+grain:53+grain;
      edge=min(v-.913,.993-v);run=i;
     }else if(v<.914){
      const back=u<.322,cx=back?.187:.502;
      const width=back?.125:.134,base=back?.775:.543;
      const x=abs(u-cx),lip=(back?.897:.728)-.08*x;
      if(x<width&&v>base&&v<lip){
       const flap=lip-(back?.034:.044);
       c+=12-46*band(x-.075,.014)-22*band(v-base-.015,.016);
       if(v>flap)c+=18;
       c-=91*band(v-flap,.009);
       if(abs(v-lip+.025)<.008&&hypot(.5*(x-.071),v-lip+.025)<.005)c-=106;
       edge=min(width-x,v-base,lip-v,abs(v-flap));
       run=edge===width-x?j:i;
      }else{
       edge=abs(u-.49);run=j;
       if(v>.275&&v<.495&&u>.59){
        c-=23+38*band(v-.472,.006);
        edge=min(u-.59,v-.275,.495-v);run=i;
       }
      }
      const f=band(v-.48,.10)+band(v-.255,.085);
      const y=v*202+cos(u*12+v*21)*2.15+fold*70;
      c+=f*(sin(y)*27-55*band(cos(y*.5),.34));
     }
    }
    c-=87*band(edge,.004);
    if(edge<.015&&run%9<6)c+=70*band(edge-.007,.002);
    const t=max(24,min(255,round(c))),k=(j*w+i)*4;
    pixels[k]=pixels[k+1]=pixels[k+2]=t;pixels[k+3]=255;
   }
  }
  const map=new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat);
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  map.anisotropy=4;map.needsUpdate=true;return map;
 }
 const fieldMaps={};
 // Original first-person glove pattern. Panel seams and stitch detail are
 // drawn in anatomical UV space rather than adding separate floating meshes.
 function viewGloveTexture(){
  const n=512,pixels=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i/(n-1)-.5)*.16,y=(j/(n-1)-.25)*.20;
   const r=Math.sqrt((x/.035)**2+((y-.041)/.027)**2),seam=Math.abs(r-1);
   const band=Math.min(Math.abs(y+.005),Math.abs(y-.006));
   const finger=(x+.042)/.021,arc=Math.atan2((y-.041)/.027,x/.035);
   const panel=Math.hypot((finger-Math.floor(finger)-.5)*2.32,(y-.067+.12*Math.abs(x))/.009);
   const fingerSeam=y>.069&&Math.abs(Math.sin(finger*Math.PI))<.14;
   const strap=y>-.015&&y<.001,strapEdge=Math.abs(Math.abs(x)-.026)<.0015;
   const grain=Math.sin(i*2.2+j*.7)*Math.sin(j*1.9-i*.8)*8+5*Math.sin(i*.47+j*.36);
   const thread=(Math.abs(r-.90)<.029&&Math.cos(arc*56)>.03)||(band<.00052&&Math.sin(1750*x)>0);
   const ridge=Math.abs(Math.abs(x)-.013-.27*Math.abs(y-.024)),panelZone=y>.008&&y<.050;
   const stitch=panelZone&&Math.abs(ridge-.0021)<.00053&&Math.sin(1900*y)>-.2;
   const edge=(panelZone&&ridge<.0012)||seam<.035||Math.abs(band-.0016)<.00055||fingerSeam||Math.abs(panel-1)<.11;
   const c=Math.round(THREE.MathUtils.clamp(178+(r<.94?21:0)+(panel<1?38*(1-panel*panel):0)
    -(edge?85:0)+(thread||stitch?84:0)+(strap?21:0)-(strap&&strapEdge?47:0)+grain,82,255));
   pixels.set([c,c,c,255],(j*n+i)*4);
  }
  const t=new THREE.DataTexture(pixels,n,n,THREE.RGBAFormat);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
 }
 // Sleeve pattern in forearm space. A pair of stitch rows runs up the arm,
 // underneath a ribbed cuff, and the warp follows the underlying skinning.
 function makeSleeveMap(){
  const n=512,a=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=Math.abs(i/n-.5),y=j/n;
   const seam=Math.abs(x-.112),cuff=Math.abs(y-.163);
   const weave=9*Math.sin(i*1.55)*Math.sin(j*1.61)+4*Math.sin(i*1.8+j*2.6);
   const thread=(Math.abs(seam-.017)<.003&&j%8<5)||(Math.abs(cuff-.012)<.0025&&i%9<6);
   const fold=y*73+Math.sin(x*11+y*14)*1.5;
   const val=196+weave+(y<.16?-29+Math.sin(i*.75)*9:12*Math.cos(fold)-9*Math.cos(fold*2))
    -(seam<.006?51:0)-(cuff<.006?45:0)+(thread?55:0);
   const c=Math.min(255,Math.max(42,Math.round(val)));
   a.set([c,c,c,255],4*(j*n+i));
  }
  const t=new THREE.DataTexture(a,n,n,THREE.RGBAFormat);t.generateMipmaps=true;
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
 }
 // Five pairs of eyelets, a padded tongue and cross lacing baked once in
 // instep coordinates. Both the albedo and the relief follow the boot mesh.
 function makeBootMap(){
  const n=512,rgba=new Uint8Array(n*n*4);
  const step=THREE.MathUtils.smoothstep,band=(v,w)=>1-step(Math.abs(v),w*.6,w);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i+.5)/n*.18-.09,y=(j+.5)/n*.40-.15,ax=Math.abs(x);
   const row=(y-.027)/.033,f=row-Math.floor(row);
   const inside=step(row,-.42,0)*(1-step(row,4,4.35));
   const edge=.032+.003*Math.cos(row*1.3);
   const thread=band(ax-edge-.004,.0011)*(Math.sin(y*1200)>.05?1:0);
   const eye=Math.hypot(ax-.025,(row-Math.round(row))*.033);
   const grain=Math.sin(i*1.3+j*2.1)*Math.cos(j*.85-i*.51)*7;
   let c=164+grain+inside*(-55*(1-step(ax,.018,.023))-62*band(ax-edge,.002)+43*thread);
   if(row>-.25&&row<4.25)c+=89*band(eye-.0045,.0017)-70*band(eye,.003);
   if(row>0&&row<4&&ax<.027){
    const over=Math.abs((f-.5)*.033-((row|0)%2?-.66:.66)*x);
    const under=Math.abs((f-.5)*.033+((row|0)%2?-.66:.66)*x);
    const cord=Math.min(over,under);
    c-=51*band(cord,.005);
    c+=(over<.0035?181:141)*band(cord,.0034)+12*Math.sin(3400*x)*band(cord,.003);
   }
   // Double seam between the toe cap and the vamp.
   const cap=y+.021-ax*.15;
   c-=57*band(cap,.0024);
   if(Math.sin(x*1160)>0)c+=56*band(cap+.0045,.0012);
   const v=Math.round(Math.max(30,Math.min(255,c)));
   rgba.set([v,v,v,255],(j*n+i)*4);
  }
  const m=new THREE.DataTexture(rgba,n,n,THREE.RGBAFormat);m.generateMipmaps=true;
  m.magFilter=THREE.LinearFilter;m.minFilter=THREE.LinearMipmapLinearFilter;m.needsUpdate=true;
  return m;
 }
 const bootMap=makeBootMap();
 function bootUV(geometry,raw,src){
  const uv=geometry.attributes.uv;
  for(let j=0;j<uv.count;j++){
   const x=raw[3*j]/10000,y=raw[3*j+1]/10000,z=raw[3*j+2]/10000;
   const foot=src[x>0?'Lfoot':'Rfoot'],forward=z-foot.z,across=x-foot.x;
   // Carry the side and heel outside the tongue, including the back seam.
   const rear=1-THREE.MathUtils.smoothstep(forward,-.04,.017);
   uv.setXY(j,.5+across*(1+.7*rear)/.18,(.15+y-.59*forward+.27*rear)/.4);
  }
 }
 const sleeveMap=makeSleeveMap();
 const viewGloveMap=viewGloveTexture();
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
 // Shared anatomical projection: mirrored hands receive the same pattern,
 // without changing the original mesh positions, skeleton or skin weights.
 function handFrame(src,side){
  const wrist=src[side+'hand'],finger=(digit,n)=>src[side+'finger'+digit+'-'+n];
  const y=finger(3,1).clone().sub(wrist).normalize(),x=finger(5,1).clone().sub(finger(2,1));
  x.addScaledVector(y,-x.dot(y)).normalize();
  const z=x.clone().cross(y).normalize();if(z.y>0)z.negate();
  const parity=x.clone().cross(y).dot(z),factor=.060/finger(3,1).distanceTo(wrist);
  const toLocal=p=>{const v=p.clone().sub(wrist);return V(v.dot(x),v.dot(y),v.dot(z)).multiplyScalar(factor);};
  return {wrist,finger,parity,toLocal};
 }
 const gloveUV=q=>[q.x/.16+.5,q.y/.20+.25];
 // Distances here are millimetres in MakeHuman space. Keep boundary vertices
 // fixed and store relative offsets on the shared geometry, weights per actor.
 // Trace each ring along its actual edges. Polar sorting alone breaks closely
 // spaced vertices around the shin. Match cyclic phase and orientation once.
 function joinBootCuffs(boots,leg){
  function ring(geo,sign){
   const p=geo.attributes.position,index=geo.index.array,edges=new Map(),adj=new Map();
   for(let i=0;i<index.length;i+=3)for(let k=0;k<3;k++){
    const a=index[i+k],b=index[i+(k+1)%3],key=Math.min(a,b)*p.count+Math.max(a,b);
    if(edges.has(key))edges.delete(key);else edges.set(key,[a,b]);
   }
   for(const [a,b] of edges.values()){
    if(sign*p.getX(a)<=0||p.getY(a)>.40)continue;
    if(!adj.has(a))adj.set(a,[]);
    if(!adj.has(b))adj.set(b,[]);
    adj.get(a).push(b);adj.get(b).push(a);
   }
   const out=[adj.keys().next().value];
   if(adj.size!==40)throw Error('Invalid ankle boundary '+adj.size);
   while(out.length<adj.size){
    const next=adj.get(out[out.length-1]).find(i=>i!==out[out.length-2]);
    if(next===undefined||out.includes(next))throw Error('Open ankle edge');
    out.push(next);
   }
   if(!adj.get(out[out.length-1]).includes(out[0]))throw Error('Incomplete cuff');
   return out;
  }
  const seam=[];
  for(const sign of [1,-1]){
   const a=ring(boots,sign),b=ring(leg,sign),n=a.length;
   let best=Infinity,match;
   for(const dir of [-1,1])for(let k=0;k<n;k++){
    let cost=0;
    const order=a.map((_,i)=>b[(n+k+i*dir)%n]);
    for(let i=0;i<n;i++){
     const p=boots.attributes.position,q=leg.attributes.position;
     cost+=(p.getX(a[i])-q.getX(order[i]))**2+(p.getZ(a[i])-q.getZ(order[i]))**2;
    }
    if(cost<best){best=cost;match=order;}
   }
   for(let j=0;j<n;j++){
    const dst=a[j],src=match[j];
    for(const key of ['position','skinIndex','skinWeight'])boots.attributes[key].copyAt(dst,leg.attributes[key],src);
    boots.attributes.color.setXYZ(dst,.53,.53,.53);seam.push([dst,src]);
   }
  }
  boots.userData.cuff=seam;
 }
 // A shared albedo map in face-relative coordinates. Keep the lashes and
 // fine eyebrow strokes on the animated skin rather than rigid accessories.
 function complexion(female){
  const size=512,pixels=new Uint8Array(size*size*4),sat=THREE.MathUtils.clamp;
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const x=Math.abs((i+.5)/size-.5)*160,y=(j+.5)/size*170-112;
   const t=(x-12)/46,arch=(female?15:13)+4*Math.sin(t*Math.PI)-4*t*t;
   const width=(female?3.3:4.5)*(1-.5*t);
   const fibers=.79+.14*Math.sin(x*5-y*3)+.07*Math.sin(x*9-y*2);
   const brow=sat(Math.min(t*8,(1-t)*5,1),0,1)*(1-THREE.MathUtils.smoothstep(Math.abs(y-arch),.32*width,width))*fibers;
   const lipY=y+(female?64:76)-x*.06;
   const lips=(1-THREE.MathUtils.smoothstep(Math.abs(lipY),2.1,6.7))*(1-THREE.MathUtils.smoothstep(x,14,26));
   const light=1-.97*brow;
   const k=4*(j*size+i);
   pixels[k]=255*light*(1-.06*lips);pixels[k+1]=255*light*(1-.42*lips);pixels[k+2]=255*light*(1-.32*lips);pixels[k+3]=255;
  }
  const map=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
 }
 const faceMaps={};
 function sculptFace(geo,raw,d,sex,scale,seams){
  const [ex,ey,ez]=d.eyes[0],female=sex==='female',mm=scale/1000;
  const pos=geo.attributes.position.array,col=geo.attributes.color.array;
  const blink=new Float32Array(raw.length),jaw=new Float32Array(raw.length);
  const smooth=THREE.MathUtils.smoothstep,fall=(v,r)=>1-smooth(Math.abs(v),0,r);
  for(let k=0;k<raw.length;k+=3){
   const x=raw[k]/10,y=raw[k+1]/10-ey*1000,z=raw[k+2]/10-ez*1000,ax=Math.abs(x);
   geo.attributes.uv.setXY(k/3,.5+x/160,z<-36?0:(y+112)/170);
   if(seams.has(raw[k]+','+raw[k+1]+','+raw[k+2]))continue;
   const dx=ax-ex*1000,front=smooth(z,-14,14);
   const cheek=fall(ax-43,31)*fall(y+30,32)*front;
   const bridge=fall(ax,12)*fall(y+20,31)*front;
   const wing=fall(ax-12,8)*fall(y+(female?39:49),8)*front;
   const ear=smooth(ax,69,84)*fall(y+16,47)*fall(z+108,50);
   pos[k]+=Math.sign(x)*mm*(1.1*ear+.6*cheek+.55*wing);
   pos[k+2]+=mm*(1.6*cheek+1.2*bridge+.7*wing);
   const lid=y+(female?1.4:3.2)-dx*.045,span=smooth(z,5,12)*(1-smooth(Math.abs(dx),9,17));
   const reach=span*(1-smooth(Math.abs(lid),5,16));
   // Upper and lower margins meet over the cornea, with a soft falloff to the brow.
   blink[k+1]=mm*reach*(-lid-.85);
   blink[k+2]=mm*reach*Math.max(0,20.5-dx*dx*.037-z);
   const lip=y+(female?64:76)-ax*.06,center=fall(ax,33)*front;
   const lower=(1-smooth(lip,-4,2))*fall(lip+9,48)*center;
   jaw[k+1]=mm*(-2.7*lower+.42*cheek+.4*fall(lip-4,5)*center);
   jaw[k+2]=mm*(.7*fall(lip,10)*center-.65*lower);
   const rim=span*fall(lid-4.3,1.7),mouth=fall(lip,2.7)*center;
   const ao=1-.17*rim-.30*mouth-.10*wing-.08*ear;
   for(let c=0;c<3;c++)col[k+c]=Math.min(255,Math.round(col[k+c]*ao*(1+(c===0?.045:-.035)*(cheek+ear))));
  }
  geo.morphTargetsRelative=true;
  geo.morphAttributes.position=[blink,jaw].map((a,i)=>{
   const attr=new THREE.BufferAttribute(a,3);attr.name=i?'jaw':'blink';return attr;
  });
 }
 // Short tapered locks follow actual scalp triangles. The ponytail shares
 // the same draw call. Wind and lift have zero weight at the roots.
 function groom(scalp,d,headPoint,scale,female,lengthBias=0,waveBias=0){
  const pos=[],colors=[],side=[],lift=[],index=[];
  let seed=10561;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function strip(steps,shade,fn){
   for(let j=0;j<=steps;j++){
    const t=j/steps,[p,w,bend]=fn(t),base=pos.length/3;
    for(const s of [-1,1]){
     pos.push(p.x+w.x*s,p.y+w.y*s,p.z+w.z*s);
     const c=shade*(.72+.42*t)*(s<0?.86:1.1);
     colors.push(c,c,c);side.push(bend*scale,0,0);lift.push(0,bend*scale*.48,-bend*scale);
    }
    if(j)index.push(base-2,base-1,base,base,base-1,base+1);
   }
  }
  const a=scalp.attributes,ix=scalp.index.array;
  const at=(attr,i)=>V().fromBufferAttribute(attr,ix[i]);
  for(let i=0;i<ix.length;i+=3){
   const A=at(a.position,i),B=at(a.position,i+1),C=at(a.position,i+2);
   const area=B.clone().sub(A).cross(C.clone().sub(A)).length()*.5;
   const count=Math.min(12,Math.floor(area*26500+rand()));
   for(let j=0;j<count;j++){
    const u=Math.sqrt(rand()),v=rand();
    const interp=attr=>at(attr,i).multiplyScalar(1-u).addScaledVector(at(attr,i+1),u*(1-v)).addScaledVector(at(attr,i+2),u*v);
    const root=interp(a.position),n=interp(a.normal).normalize();
    const flow=V(.25+rand()*.25,-.6,-1.0).projectOnPlane(n).normalize();
    const cross=flow.clone().cross(n).normalize(),length=(.012+.013*rand())*scale*(1+lengthBias*.78);
    const width=(.00075+rand()*.0011)*scale;
    strip(3,.72+rand()*.84,t=>[
     root.clone().addScaledVector(flow,t*length).addScaledVector(n,scale*(-.00065+.0045*Math.sin(t*2.3)-.002*t*t+.003*waveBias*Math.sin(t*7.4))),
     cross.clone().multiplyScalar(width*(1-.96*t)),t*t*.035
    ]);
   }
  }
  if((female&&lengthBias>-.84)||lengthBias>.72)for(let i=0;i<144;i++){
   const angle=i*2.399963,r=Math.sqrt(rand()),x=Math.cos(angle)*r,z=Math.sin(angle)*r;
   const length=(.185+rand()*.048)*(1+.50*lengthBias),width=scale*(.0028+.003*rand()),twist=rand()*6.28;
   strip(10,.65+rand()*.82,t=>{
    const spread=.014+.016*Math.sin(t*2.75),wave=Math.sin((7+waveBias*6)*t+angle)*(.004+.009*waveBias)*t;
    const p=headPoint(V(x*spread+wave,d.height-.073-length*t,
      -.041-.081*(1-(1-t)**4)+z*spread+.013*t*t+wave));
    const w=V(Math.cos(twist+t),0,Math.sin(twist+t)).multiplyScalar(width*(1-t**4));
    return [p,w,t*t*(.82+.18*r)];
   });
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(index);g.computeVertexNormals();g.morphTargetsRelative=true;
  g.morphAttributes.position=[side,lift].map(a=>new THREE.Float32BufferAttribute(a,3));
  g.computeBoundingSphere();return g;
 }
 let actorSerial=0;
 const fingerBend=[[.52,.79,.60],[.98,1.41,.84],[1.04,1.48,.90],[1.09,1.50,.92],[1.13,1.51,.95]];
 const gripValue=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
 const seamCache=new WeakMap(),morphCache=new WeakMap();
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 // Radial volume is increased around the anatomical axis, without moving joints
 // or stretching limb length. The same weighted transform is used for clothes.
 function buildVolume(src,sex,view=false){
  const male=sex==='male',axes={};
  for(const side of ['L','R']){
   for(const [k,next,gain] of [['thigh','calf',.035],['calf','foot',.055],['upper','fore',.088],['fore','hand',.11],['hand','finger3-1',.28]])axes[side+k]=[src[side+k],src[side+next],gain];
   for(let d=1;d<=5;d++)for(let n=1;n<=3;n++){const k=side+'finger'+d+'-'+n;axes[k]=[src[k],src[side+'finger'+d+'-'+(n+1)],.24];}
  }
  axes.neck=[src.neck,src.head,.055];axes.spine=[src.spine,src.neck,.12];axes.hips=[src.hips,src.spine,.1];
  return (p,key)=>{
   const a=axes[key];if(!a)return p;
   const line=a[1].clone().sub(a[0]),t=p.clone().sub(a[0]).dot(line)/Math.max(1e-9,line.lengthSq());
   const nearest=a[0].clone().addScaledVector(line,t),profile=Math.sqrt(Math.max(0,Math.sin(Math.PI*Math.max(0,Math.min(1,t)))));
   // First-person mesh has fuller palms, finger pads and wrist, including
   // the transition across the joint. Keep the bone lengths and pivots.
   const extra=view?(key.endsWith('fore')?.24:key.endsWith('hand')?.25:key.includes('finger')?.08:0):0;
   return p.clone().addScaledVector(p.clone().sub(nearest),(a[2]*profile+extra*(.65+.35*profile))*(male?1:.8));
  };
 }
 async function load(){
  const base='assets/fortzone-human/',r=await fetch(base+'manifest.json');if(!r.ok)throw Error('Malhas anatômicas ausentes');
  const manifest=await r.json();
  await Promise.all(['male','female'].map(async sex=>{
   if(!Array.isArray(manifest[sex])||manifest[sex].some(n=>!new RegExp('^'+sex+'-[0-9]+\\.bin$').test(n)))throw Error('Manifesto inválido');
   const parts=await Promise.all(manifest[sex].map(async n=>{const a=await fetch(base+n);if(!a.ok)throw Error('Malha ausente: '+n);return a.arrayBuffer();}));
   const stream=new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'));
   const d=JSON.parse(await new Response(stream).text());if(d.bones.length!==46||!d.layers['garment:shirt'])throw Error('Modelo inválido');modelData[sex]=d;
  }));
 }
 function create(group,model,rig,by,id,mats){
  const sex=id==='soldier-female'?'female':'male',d=modelData[sex];if(!d)throw Error('Modelo anatômico não carregado');
  const boneMap={hips:by('Hips'),spine:rig.spine,neck:by('neck'),head:rig.head};
  for(const side of ['L','R'])for(const part of ['thigh','calf','foot','upper','fore','hand'])boneMap[side+part]=rig[side][part];
  const core=d.bones.slice(0,16);if(core.some(k=>!boneMap[k]))throw Error('Rig incompleto');
  group.updateMatrixWorld(true);const at=b=>group.worldToLocal(b.getWorldPosition(V())),dest=Object.fromEntries(core.map(k=>[k,at(boneMap[k])]));
  const src=Object.fromEntries(Object.entries(d.joints).map(([k,p])=>[k,V().fromArray(p)]));
  const scale=2.15/d.height,volume=buildVolume(src,sex);
  // One continuous anatomical upper torso, neck and skull; no artificial head lift.
  const origin=src.Lupper.clone().lerp(src.Rupper,.5),anchor=dest.Lupper.clone().lerp(dest.Rupper,.5);
  const upperPoint=p=>p.clone().sub(origin).multiplyScalar(scale).add(anchor);
  // Move the actual neck/head pivots as well so their rotations cannot orbit an
  // offset skull. Only the cloned character is modified, never the source GLB.
  for(const k of ['neck','head']){
   const b=boneMap[k];b.position.copy(b.parent.worldToLocal(group.localToWorld(upperPoint(src[k]))));group.updateMatrixWorld(true);dest[k]=at(b);
  }
  const transforms={};
  for(const k of core){
   if(['spine','neck','head'].includes(k)){transforms[k]={scale,apply:upperPoint};continue;}
   const next={thigh:'calf',calf:'foot',upper:'fore',fore:'hand'}[k.slice(1)];
   const parent=k.endsWith('hand')?k[0]+'fore':null,child=next?k[0]+next:null;
   let q=new THREE.Quaternion(),ratio=scale;
   if(child||parent){const a=child?src[child].clone().sub(src[k]):src[k].clone().sub(src[parent]),b=child?dest[child].clone().sub(dest[k]):dest[k].clone().sub(dest[parent]);if(a.length()>.001&&b.length()>.001){ratio=b.length()/a.length();q.setFromUnitVectors(a.normalize(),b.normalize());}}
   const lengthScale=Math.max(scale*.70,Math.min(scale*1.35,ratio));
   const axis=child?src[child].clone().sub(src[k]).normalize():parent?src[k].clone().sub(src[parent]).normalize():null;
   transforms[k]={q,scale:lengthScale,apply:p=>{const delta=p.clone().sub(src[k]);if(axis){const axial=axis.clone().multiplyScalar(delta.dot(axis));delta.sub(axial).multiplyScalar(scale).addScaledVector(axial,lengthScale);}else delta.multiplyScalar(scale);return delta.applyQuaternion(q).add(dest[k]);}};
  }
  const fingers={L:[],R:[]};
  for(const side of ['L','R']){
   const hand=transforms[side+'hand'],p=(digit,seg)=>hand.apply(src[side+'finger'+digit+'-'+seg]);
   const palm=p(3,1).clone().lerp(hand.apply(src[side+'hand']),.35);
   const across=p(5,1).sub(p(2,1)),along=p(3,1).sub(hand.apply(src[side+'hand']));
   // MakeHuman palms face the ground in the bind pose. Orient the normal using
   // the transferred anatomical down vector, independently for each hand.
   const down=V(0,-1,0).applyQuaternion(hand.q),normal=across.cross(along).normalize();if(normal.dot(down)<0)normal.negate();
   for(let digit=1;digit<=5;digit++){
    let parent=boneMap[side+'hand'];const chain=[];
    for(let seg=1;seg<=3;seg++){
     const key=side+'finger'+digit+'-'+seg,b=new THREE.Bone();b.name='FZ_'+key;
     b.position.copy(parent.worldToLocal(group.localToWorld(p(digit,seg))));parent.add(b);group.updateMatrixWorld(true);
     const dir=p(digit,seg+1).sub(p(digit,seg)).normalize();
     const toward=digit===1?palm.clone().sub(p(digit,seg)).normalize().addScaledVector(normal,.45):normal;
     const localAxis=dir.cross(toward).normalize().transformDirection(group.matrixWorld).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
     if(localAxis.lengthSq()<.5)localAxis.set(1,0,0);
     boneMap[key]=b;transforms[key]=hand;chain.push({bone:b,axis:localAxis});parent=b;
    }
    fingers[side].push(chain);
   }
  }
  // Additional deformation joints use the original continuous mesh. The GLB
  // locomotion rig remains intact; these joints refine skin, cloth and gloves.
  const bones=d.bones.map(k=>boneMap[k]),aux=[],byCore={},curl={L:Array(5).fill(0),R:Array(5).fill(0)};
  const joint=(key,child,t)=>src[key].clone().lerp(src[child],t);
  const auxJoint=(name,key,point,kind,side='',digit=-1)=>{
   const parent=boneMap[key],b=new THREE.Bone();b.name='FZ_'+name;
   b.position.copy(parent.worldToLocal(group.localToWorld(transforms[key].apply(point))));parent.add(b);group.updateMatrixWorld(true);
   const localAxis=V(1,0,0).transformDirection(group.matrixWorld).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
   const j={bone:b,index:bones.length,point:point.clone(),axis:localAxis,kind,side,digit};
   bones.push(b);aux.push(j);(byCore[d.bones.indexOf(key)]??=[]).push(j);
  };
  for(const side of ['L','R']){
   const sign=side==='L'?1:-1;
   for(let digit=2;digit<=5;digit++)auxJoint(side+'palm'+digit,side+'hand',joint(side+'hand',side+'finger'+digit+'-1',.67),'palm',side,digit-1);
   for(const [part,next,label] of [['upper','fore','arm'],['fore','hand','forearm'],['thigh','calf','thigh'],['calf','foot','shin']]){
    const key=side+part;for(let n=0;n<4;n++)auxJoint(side+label+'Support'+n,key,joint(key,side+next,[.12,.36,.64,.88][n]),label,side);
   }
   const foot=src[side+'foot'],front=V(0,-.025,.07),toeSpan=.025;
   for(let n=0;n<5;n++)for(let k=0;k<2;k++)auxJoint(side+'toe'+(n+1)+'_'+(k+1),side+'foot',foot.clone().add(front).add(V(sign*(n-2)*toeSpan,-.018,.052+k*.038-n*.009)),'toe',side,n);
   for(const [name,offset] of [['heel',V(0,-.04,-.035)],['arch',V(0,-.025,.038)],['ankle',V(0,.027,0)]])auxJoint(side+name,side+'foot',foot.clone().add(offset),name,side);
  }
  for(const side of [-1,1])auxJoint('pelvis'+side,'hips',src.hips.clone().add(V(side*.07,0,0)),'hips');
  for(let n=0;n<4;n++)auxJoint('spineSupport'+n,'spine',joint('spine','neck',[.12,.32,.55,.78][n]),'spine');
  for(const [side,sign] of [['L',1],['R',-1]]){
   auxJoint('oblique'+side,'hips',joint('hips','spine',.44).add(V(sign*.092,0,0)),'hips');
   auxJoint('clavicle'+side,'spine',joint('spine',side+'upper',.72),'spine');
   auxJoint('thorax'+side,'spine',joint('spine','neck',.48).add(V(sign*.105,0,.044)),'spine');
  }
  for(let n=0;n<2;n++)auxJoint('neckSupport'+n,'neck',joint('neck','head',[.25,.7][n]),'neck');
  if(bones.length!==126)throw Error('Rig anatômico incompleto');
  let priorDetail=true;
  function setBodyPose(p={},dt=0,detail=true){
   expression(p,dt,detail);
   if(!detail&&!priorDetail)return;priorDetail=detail;
   const alpha=dt>0?1-Math.exp(-Math.min(dt,.1)*18):1;
   for(const j of aux){let angle=0;const leg=p[j.side]||{},stride=p.stride||0;
    if(detail){switch(j.kind){
     case 'palm':angle=curl[j.side][j.digit]*.09;break;
     case 'toe':angle=(leg.foot||0)*.19*Math.max(0,1-j.digit*.10);break;
     case 'arch':case 'heel':case 'ankle':angle=(leg.foot||0)*.08;break;
     case 'thigh':case 'shin':angle=(leg.knee||0)*.035;break;
     case 'arm':case 'forearm':angle=(j.side==='L'?1:-1)*stride*.045;break;
     case 'spine':case 'hips':angle=(p.spine||0)*.06;break;
     case 'neck':angle=(p.head||0)*.06;break;
    }}
    j.angle=detail?(j.angle||0)+(angle-(j.angle||0))*alpha:0;
    j.bone.quaternion.setFromAxisAngle(j.axis,j.angle);
   }
  }
  function setHandPose(left=0,right=0,dt=0){
   const alpha=dt>0?1-Math.exp(-Math.min(dt,.1)*22):1;
   for(const [side,input] of [['L',left],['R',right]])for(let digit=0;digit<5;digit++){
    const v=Array.isArray(input)?input[digit]:input,target=gripValue(v);
    curl[side][digit]+=(target-curl[side][digit])*alpha;
    fingers[side][digit].forEach(({bone,axis},i)=>bone.quaternion.setFromAxisAngle(axis,curl[side][digit]*fingerBend[digit][i]));
   }
  }
  const material=(c,props={})=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.87,...props});mats.push(m);return m;};
  const skin=material(0xffffff,{vertexColors:true,...details('skin')}),plainSkin=material(sex==='female'?0xc79c80:0xbe9378,details('skin')),hair=material(0x3e2b23,{map:hairGrain,bumpMap:hairGrain,bumpScale:.0017,roughness:.88}),underwear=material(0x46574f),eye=material(0xe2d5c0,{roughness:.45}),iris=material(0x453a2e),pupil=material(0x232425);
  faceMaps[sex]??=complexion(sex==='female');
  const portrait=material(0xffffff,{vertexColors:true,map:faceMaps[sex],bumpMap:pores,bumpScale:.00032,roughness:.87});
  const clothing=Object.fromEntries(FORTZONE_CLOTHES.map(k=>[k,material(fortzoneSkin(k,'original').colors[0],{...details(k),vertexColors:true})]));
  // Give the continuous third-person glove the same original panel stitching
  // as the first-person glove. No separate shells or additional draw calls.
  Object.assign(clothing.boots,{map:bootMap,bumpMap:bootMap,bumpScale:.0018,roughness:.91,roughnessMap:null});
  for(const part of ['shirt','pants']){
   const atlas=fieldMaps[part]??=fieldCloth(part==='shirt');
   Object.assign(clothing[part],{map:atlas,bumpMap:atlas,bumpScale:.0015});
  }
  clothing.gloves.map=viewGloveMap;clothing.gloves.bumpScale=.002;
  const gloveFrames=['L','R'].map(side=>handFrame(src,side));
  // Source seam vertices are identical, including their weights. Never move
  // a vertex independently at a material boundary; taper cloth relief inward.
  const rawKey=(p,j)=>p[3*j]+','+p[3*j+1]+','+p[3*j+2];
  let bodySeams=seamCache.get(d);
  if(!bodySeams){
   bodySeams=new Set();
   const seamOwners=new Map();
   for(const [name,data] of Object.entries(d.layers))if(name.startsWith('body:')){
    const raw=new Int16Array(bytes(data.p).buffer);
    for(let i=0;i<raw.length/3;i++){const key=rawKey(raw,i),owner=seamOwners.get(key);if(owner&&owner!==name)bodySeams.add(key);else seamOwners.set(key,name);}
   }
   seamCache.set(d,bodySeams);
  }
  // Garment variant: a continuous weighted mesh, not floating props or protective equipment.
  function tacticalGeometry(base,part){
   const key='tactical:'+part;if(cached[key])return cached[key];
   const geo=base.clone(),p=geo.attributes.position,n=geo.attributes.normal,c=geo.attributes.color;
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),abs=Math.abs(x);let pad=0,shade=1;
    const band=(v,a,b,edge)=>THREE.MathUtils.smoothstep(v,a-edge,a)*(1-THREE.MathUtils.smoothstep(v,b,b+edge));
    if(part==='shirt'){pad=.017*band(y,1.20,1.49,.065)*band(abs,.025,.19,.04)+.014*band(y,1.47,1.66,.08)*band(abs,.16,.34,.05);shade=1-.24*band(abs,.018,.035,.009)*band(y,1.18,1.48,.05);}
    if(part==='pants'){pad=.027*band(y,.44,.65,.06)*band(abs,.06,.24,.05)*THREE.MathUtils.smoothstep(z,-.015,.045);shade=1-.36*band(y,.46,.62,.035)*THREE.MathUtils.smoothstep(z,-.005,.03);}
    if(part==='gloves'){pad=.004*band(y,1.15,1.80,.1);shade=.94;}
    if(part==='boots'){pad=.008*band(y,.10,.22,.035);shade=.96;}
    p.setXYZ(i,x+n.getX(i)*pad,y+n.getY(i)*pad,z+n.getZ(i)*pad);
    if(c)c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
   }
   for(const [dst] of base.userData.cuff||[])p.copyAt(dst,base.attributes.position,dst);
   p.needsUpdate=true;geo.computeVertexNormals();
   if(part==='boots')for(let i=0;i<p.count;i++)if(p.getY(i)<.095)geo.attributes.normal.copyAt(i,base.attributes.normal,i);
   geo.computeBoundingSphere();cached[key]=geo;return geo;
  }
  const layers=[],skeleton=new THREE.Skeleton(bones),surface=new THREE.Group();group.add(surface);
  const cacheKey=id+":"+core.map(k=>dest[k].toArray().map(x=>x.toFixed(4)).join(",")).join(";");let cached=geometryCache[cacheKey];if(!cached)cached=geometryCache[cacheKey]={};
  for(const [name,data] of Object.entries(d.layers)){
   const [type,part,mask]=name.split(':');if(type==='garment'&&['shirt','gloves','pants'].includes(part))continue;const mat=type==='garment'?clothing[part]:type==='eye'?eye:part==='scalp'?hair:part==='skin'?skin:underwear;
   let geometry=cached[name];
   if(!geometry){
    const p=new Int16Array(bytes(data.p).buffer),i=new Uint16Array(bytes(data.i).buffer),b=bytes(data.b),w=bytes(data.w),pos=new Float32Array(p.length),weights=new Float32Array(w.length),indices=new Uint8Array(b);
    for(let j=0;j<p.length/3;j++){
     const a=V(p[j*3]/10000,p[j*3+1]/10000,p[j*3+2]/10000),out=V(),sum=w[j*4]+w[j*4+1]+w[j*4+2]+w[j*4+3]||1;
     for(let k=0;k<4;k++){const at=j*4+k,f=w[at]/sum;weights[at]=f;if(f)out.addScaledVector(transforms[d.bones[b[at]]].apply(volume(a,d.bones[b[at]])),f);}
     pos.set(out.toArray(),3*j);
     const off=j*4;
     // The boot toe box follows the foot, not individual articulating toes.
     if(type==='garment'&&part==='boots'){
      const side=a.x>=0?'L':'R',foot=src[side+'foot'],toe=a.z-foot.z;
      if(toe>.065&&a.y<foot.y+.035){const f=THREE.MathUtils.smoothstep(toe,.065,.12);
       const footIndex=d.bones.indexOf(side+'foot');
       // At the stiff toe every source contribution is to the foot joint.
       if(f>.999){indices.set([footIndex,0,0,0],off);weights.set([1,0,0,0],off);continue;}
      }
     }
     let dominant=0;for(let k=1;k<4;k++)if(weights[off+k]>weights[off+dominant])dominant=k;
     const coreIndex=b[off+dominant],candidates=byCore[coreIndex];
     if(candidates&&weights[off+dominant]>.50){
      let nearest=null,best=Infinity;for(const x of candidates){const dist=x.point.distanceToSquared(a);if(dist<best){nearest=x;best=dist;}}
      let free=-1;for(let k=0;k<4;k++)if(k!==dominant&&(free<0||weights[off+k]<weights[off+free]))free=k;
      if(nearest&&free>=0&&weights[off+free]===0&&best<.12){
       const prior=weights[off+free],share=weights[off+dominant]*.14;
       weights[off+dominant]-=share;weights[off+free]=share+prior;indices[off+free]=nearest.index;
      }
     }
    }
    // Relax cloth polygons (not skin or fingers). Boundaries remain pinned so cuffs,
    // neckline and waist stay aligned with the other material layers.
    if(type==='garment'&&(part==='shirt'||part==='pants'||part==='boots')){
     const neighbors=Array.from({length:pos.length/3},()=>new Set()),edgeCount=new Map(),boundary=new Set();
     for(let n=0;n<i.length;n+=3)for(const [a,b] of [[i[n],i[n+1]],[i[n+1],i[n+2]],[i[n+2],i[n]]]){
      neighbors[a].add(b);neighbors[b].add(a);const key=a<b?a+':'+b:b+':'+a;edgeCount.set(key,(edgeCount.get(key)||0)+1);
     }
     for(const [edge,count] of edgeCount)if(count===1)edge.split(':').forEach(x=>boundary.add(+x));
     for(let pass=0;pass<(part==='boots'?5:3);pass++){const next=new Float32Array(pos);for(let j=0;j<neighbors.length;j++){if(boundary.has(j)||neighbors[j].size<3)continue;for(let axis=0;axis<3;axis++){let avg=0;for(const n of neighbors[j])avg+=pos[n*3+axis];next[j*3+axis]=pos[j*3+axis]+(avg/neighbors[j].size-pos[j*3+axis])*.35;}}pos.set(next);}
    }
    const toeNormals=[];let bootColors=null;
    if(type==='garment'&&['shirt','pants','gloves'].includes(part)){bootColors=new Float32Array(pos.length);for(let j=0;j<pos.length/3;j++){const x=pos[3*j],y=pos[3*j+1],z=pos[3*j+2];let c=1; if(part==='pants'){const seam=Math.abs(Math.abs(x)-.16);if(seam<.013)c=.78;if(y>.58&&y<.65&&z>.015)c*=.84;}else if(part==='shirt'){if(Math.abs(x)<.012&&z>.035)c=.72;if(y>1.16&&y<1.19)c*=.78;}else if(part==='gloves'&&Math.sin(y*130)> .75)c=.88;bootColors.fill(c,j*3,j*3+3);}}
    if(part==='boots'&&type==='garment'){
     bootColors=new Float32Array(pos.length);bootColors.fill(1);
     for(const side of ['L','R']){
      const foot=dest[side+'foot'],ids=[];let minY=Infinity;
      for(let j=0;j<pos.length/3;j++)if(Math.abs(pos[3*j]-foot.x)<Math.abs(pos[3*j]-dest[(side==='L'?'R':'L')+'foot'].x)){ids.push(j);minY=Math.min(minY,pos[j*3+1]);}
      for(const j of ids){const k=j*3,y=pos[k+1]-minY,low=1-THREE.MathUtils.smoothstep(y,.045,.19);
       pos[k]=foot.x+(pos[k]-foot.x)*(1+.13*low);pos[k+2]=foot.z+(pos[k+2]-foot.z)*(1+.09*low);
       // Project the existing forefoot onto one rounded leather last. The
       // protrusions and valleys of individual toes must not shape the boot.
       const short=sex==='female',length=short?.87:1,sign=side==='L'?1:-1;
       const rawX=p[k]/10000-src[side+'foot'].x,rawZ=p[k+2]/10000-src[side+'foot'].z;
       const t=THREE.MathUtils.smoothstep(rawZ,.082*length,.139*length);
       if(t>0){
        const cx=sign*(short?.008:.005),rx=short?.066:.073,ry=short?.041:.044,rz=.106*length;
        const u=(rawX-cx)/rx,v=(p[k+1]/10000-.020)/.033,w=(rawZ-.13*length)/rz;
        const radius=Math.cbrt(Math.abs(u)**3+Math.abs(v)**3+Math.max(0,w)**3)||1;
        const X=u/radius,Y=v/radius,Z=w/radius;
        const h=Math.max(0,Y+.88)*ry;
        const tx=foot.x+(cx+X*rx)*scale,ty=minY+h*scale;
        const tz=foot.z+(.13*length+(w>0?Z:w)*rz)*scale;
        pos[k]+=(tx-pos[k])*t;pos[k+1]+=(ty-pos[k+1])*t;pos[k+2]+=(tz-pos[k+2])*t;
        const normal=V(X*Math.abs(X)/rx,Y*Math.abs(Y)/ry,Math.max(0,Z)**2/rz).normalize();
        toeNormals.push([j,normal,t]);
        const welt=.30+.64*THREE.MathUtils.smoothstep(h,.014,.027);
        const cap=1-.22*(1-THREE.MathUtils.smoothstep(Math.abs(rawZ/length-.145),.001,.007));
        bootColors.fill(welt*cap,k,k+3);
        if(t===1)continue;
       }
       if(y<.042){pos[k+1]=minY+Math.max(0,y*.38);bootColors.fill(.32,k,k+3);}else if(y<.085)bootColors.fill(.72,k,k+3);
       else{
        // Boot finish follows the ORIGINAL anatomical coordinates: a
        // reinforced toe, darker tongue, eyelets and repeated lace crossings.
        // These are baked vertex shades, not separate floating geometry.
        const ax=Math.abs(p[k]/10000-src[side+'foot'].x),sy=p[k+1]/10000,sz=p[k+2]/10000-src[side+'foot'].z;
        const top=sex==='male'?.235:.215,fy=(sy-.07)/(top-.07),front=THREE.MathUtils.smoothstep(sz,.015,.048);
        let shade=1-.18*THREE.MathUtils.smoothstep(sz,.12,.17)*(1-THREE.MathUtils.smoothstep(sy,.08,.13));
        const tongue=(1-THREE.MathUtils.smoothstep(ax,.025,.039))*front*THREE.MathUtils.smoothstep(fy,0,.15)*(1-THREE.MathUtils.smoothstep(fy,.85,1.04));
        const rung=(1-THREE.MathUtils.smoothstep(Math.abs(Math.sin((fy*5.4+ax*10)*Math.PI)),.23,.65))*tongue;
        const eyelet=front*(1-THREE.MathUtils.smoothstep(Math.abs(ax-.028),.004,.012))*tongue;
        shade=THREE.MathUtils.clamp(shade-.20*tongue-.10*eyelet+.44*rung,.65,1.24);
        bootColors.fill(shade,k,k+3);
       }
      }
     }
    }
    geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));if(bootColors)geometry.setAttribute('color',new THREE.BufferAttribute(bootColors,3));const uv=new Float32Array(p.length/3*2);for(let j=0;j<p.length/3;j++){uv[j*2]=Math.atan2(p[j*3],p[j*3+2])/(2*Math.PI)+.5;uv[j*2+1]=p[j*3+1]/10000;}geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));if(data.c&&!bootColors)geometry.setAttribute('color',new THREE.Uint8BufferAttribute(bytes(data.c),3,true));geometry.setIndex(new THREE.BufferAttribute(i,1));if(name==='body:skin:0')sculptFace(geometry,p,d,sex,scale,bodySeams);
    if(name==='garment:boots'){
     bootUV(geometry,p,src);
     joinBootCuffs(geometry,cached['body:skin:2']);
    }
    geometry.computeVertexNormals();
    for(const [j,n,t] of toeNormals){
     const a=geometry.attributes.normal,v=V().fromBufferAttribute(a,j).lerp(n,t).normalize();
     a.setXYZ(j,v.x,v.y,v.z);
    }
    geometry.computeBoundingSphere();cached[name]=geometry;
   }
   const mesh=new THREE.SkinnedMesh(geometry,mat);mesh.frustumCulled=false;mesh.userData.sharedBattleGeometry=true;mesh.userData.anatomicalLayer=name;surface.add(mesh);mesh.bind(skeleton);layers.push({mesh,type,part,mask:Number(mask),name,mat,baseGeometry:geometry});
  }
  const attach=(o,bone)=>{group.add(o);group.updateMatrixWorld(true);bone.attach(o);return o;};
  const headPoint=p=>transforms.head.apply(p);
  const face=layers.find(l=>l.name==='body:skin:0').mesh;
  const eyes=layers.filter(l=>l.type==='eye').map(l=>l.mesh);
  for(const a of d.eyes){
   const e=V().fromArray(a);
   for(const [m,r,z]of [[iris,.007,.0155],[pupil,.0035,.018]]){
    const o=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),m);
    o.position.copy(headPoint(e.clone().add(V(0,0,z))));
    o.scale.set(r*scale,r*scale,r*.45*scale);attach(o,rig.head);eyes.push(o);
   }
  }
  const fibers=material(0xffffff,{vertexColors:true,roughness:.74,side:THREE.DoubleSide});
  fibers.color=hair.color;
  cached.groom??=groom(cached['body:scalp:0'],d,headPoint,scale,sex==='female');
  const pony=new THREE.Mesh(cached.groom,fibers);
  pony.name='FZ_hair';pony.userData.sharedBattleGeometry=true;attach(pony,rig.head);
  const phase=(++actorSerial*.618033989)%1,period=3.2+phase*2;
  let clock=phase*2.8,sway=0,velocity=0,lift=0,near=true;
  function expression(p,dt,detail){
   const step=Number.isFinite(dt)?THREE.MathUtils.clamp(dt,0,.1):0;
   clock+=step;
   if(!detail&&!near)return;
   near=detail;pony.visible=near&&!helmet;
   const smooth=THREE.MathUtils.smoothstep,cycle=clock%period;
   const blink=near?smooth(cycle,.42,.50)*(1-smooth(cycle,.535,.65)):0;
   const effort=p.run||0;
   const jaw=near?Math.max(0,Math.sin(clock*1.69+.4))**4*(.53+.47*effort):0;
   face.morphTargetInfluences[0]=blink;face.morphTargetInfluences[1]=jaw;
   for(const o of eyes)o.visible=blink<.96;
   if(!pony.visible){velocity=sway=lift=0;return;}
   const wind=Math.sin(clock*2.21)*.012+Math.sin(clock*4.03)*.004;
   const goal=wind+.047*(p.stride||0);
   // A damped spring with a bounded integration step for low frame rates.
   const count=Math.max(1,Math.ceil(step*90)),h=step/count;
   for(let j=0;j<count;j++){
    velocity+=((goal-sway)*150-17*velocity)*h;sway+=velocity*h;
   }
   lift+=(.025*effort+.012*(p.air||0)+Math.abs(wind)*.38-lift)*(1-Math.exp(-step*9));
   pony.morphTargetInfluences[0]=sway;pony.morphTargetInfluences[1]=lift;
  }
  model.traverse(o=>{if(o.isSkinnedMesh)o.visible=false;});
  const helmetMount=new THREE.Group(),vestMount=new THREE.Group(),packMount=new THREE.Group();
  const hs=sex==='female'?.84:.88,ey=V().fromArray(d.eyes[0]);helmetMount.position.copy(headPoint(V(0,ey.y-.055*hs,ey.z-.103*hs+.012)));
  vestMount.position.copy(transforms.spine.apply(V(0,1.292,0)));packMount.position.copy(transforms.spine.apply(V(0,1.34,0)));
  attach(helmetMount,rig.head);attach(vestMount,rig.spine);attach(packMount,rig.spine);
  let prefs=fortzoneCosmetics({}),helmet=0;
  function continuousCloth(l,part,variant='original'){
   const key='continuous:'+l.name+':'+part+':'+(variant==='tactical'?'tactical':'regular');if(cached[key])return cached[key];
   const geo=l.baseGeometry.clone(),p=geo.attributes.position,n=geo.attributes.normal,rgb=new Float32Array(p.count*3);
   const raw=new Int16Array(bytes(d.layers[l.name].p).buffer),tailoredUVs=new Float32Array(p.count*2);
   const distance=new Uint8Array(p.count);distance.fill(3);
   for(let i=0;i<p.count;i++)if(bodySeams.has(rawKey(raw,i)))distance[i]=0;
   const ix=geo.index.array;
   for(let pass=0;pass<3;pass++)for(let j=0;j<ix.length;j+=3){
    const a=ix[j],b=ix[j+1],c=ix[j+2],m=Math.min(distance[a],distance[b],distance[c])+1;
    distance[a]=Math.min(distance[a],m);distance[b]=Math.min(distance[b],m);distance[c]=Math.min(distance[c],m);
   }
   const band=(v,center,width)=>Math.max(0,1-Math.abs(v-center)/width);
   const box=(v,min,max,e)=>THREE.MathUtils.smoothstep(v,min-e,min)*(1-THREE.MathUtils.smoothstep(v,max,max+e));
   for(let i=0;i<p.count;i++){
    const a=V(raw[i*3]/10000,raw[i*3+1]/10000,raw[i*3+2]/10000),x=a.x,y=a.y,z=a.z,ax=Math.abs(x);
    let c=1,pad=0;
    const fade=distance[i]/3,hem=1-THREE.MathUtils.smoothstep(distance[i],0,2);
    if(part==='shirt'){
     const waist=src.hips.y,collar=src.neck.y,front=THREE.MathUtils.smoothstep(z,-.015,.07);
     const trunk=1-THREE.MathUtils.smoothstep(ax,.16,.30),wrinkle=Math.sin((y-waist)*57+ax*22+z*11);
     // Thin raised hems, chest seam and folds; no projection outside the original rig.
     const collarBand=band(y,collar-.065,.050)*trunk,waistBand=band(y,waist+.035,.075)*trunk;
     const u=.5+Math.atan2(z,Math.max(.0001,ax))/Math.PI,v=(y-waist)/(collar-waist);
     tailoredUVs.set([u,v],i*2);
     const chestPocket=box(u,.683,.905,.022)*box(v,.495,.688,.018);
     const pocketLip=box(u,.68,.91,.025)*band(v,.65,.057);
     const bunch=band(v,.163,.165)*Math.sin(v*115+Math.sin(u*16+v*13)*1.42);
     const sleeve=box(ax,.23,.52,.04)*Math.sin(y*49+z*24);
     // Extra ease in the jacket and gathered fabric at the waistband.
     pad=.012+.005*trunk+.006*collarBand+.009*waistBand+.004*wrinkle*waistBand+.006*sleeve;
     pad+=.011*chestPocket+.006*pocketLip+.009*bunch;
     pad+=.007*band(y,src.Lfore.y,.094)*Math.sin(y*106+z*31)*(1-trunk);
     const seam=band(ax,.012,.010)*front*trunk;
     const yoke=trunk*band(y,collar-.13-.3*ax,.016);
     const cuff=band(ax,.49,.045)*Math.sin(y*108+z*29);
     pad+=.003*yoke+.002*cuff;
     c=.98-.18*hem-.19*seam-.12*waistBand*wrinkle+.06*collarBand-.16*yoke-.09*sleeve-.07*cuff;
    }else if(part==='pants'){
     const hip=src.hips.y,knee=src.Lcalf.y,ankle=src.Lfoot.y,rel=(y-knee)/(hip-knee);
     const front=THREE.MathUtils.smoothstep(z,-.025,.075);
     const z0=src.Lcalf.z+(src.Lthigh.z-src.Lcalf.z)*Math.max(0,Math.min(1,rel));
     const u=.5+Math.atan2(z-z0,Math.max(.0001,ax))/Math.PI,v=(y-ankle)/(hip-ankle);
     tailoredUVs.set([u,v],i*2);
     const pocket=box(v,.543,.728,.031)*box(u,.368,.636,.037);
     const sideFlap=band(v,.698,.052)*box(u,.355,.645,.032);
     const flap=band(rel,.72,.045)*box(ax,.11,.23,.025)*front;
     const rearPocket=box(rel,.75,.91,.035)*box(ax,.07,.16,.022)*(1-THREE.MathUtils.smoothstep(z,-.085,-.015));
     const kneeFold=band(y,knee,.11)*Math.sin(y*70+ax*26);
     const ankleFold=band(y,ankle+.20,.10)*Math.sin(y*83+ax*12);
     const belt=box(v,.913,.993,.012);
     const ripple=band(v,.47,.10)*Math.cos(v*155+u*11)+band(v,.25,.08)*Math.cos(v*158-u*8);
     pad=.012+.010*pocket+.011*rearPocket+.004*flap+.009*kneeFold+.008*ankleFold;
     pad+=.012*sideFlap+.009*belt+.007*ripple+.007*band(v,.32,.19);
     const rearFlap=band(rel,.90,.043)*box(ax,.07,.16,.026)*(1-front);
     pad+=.006*rearFlap;
     c=1.03-.12*hem-.11*flap-.09*pocket-.08*rearPocket-.14*rearFlap-.18*kneeFold-.14*ankleFold+.066*ripple;
    }else{
     const frame=gloveFrames[0].wrist.distanceToSquared(a)<=gloveFrames[1].wrist.distanceToSquared(a)?gloveFrames[0]:gloveFrames[1];
     const q=frame.toLocal(a);tailoredUVs.set(gloveUV(q),i*2);
     const reinforcement=q.z<0?band(q.y,.049,.031)*band(q.x,0,.042):0;
     c=.92+.08*reinforcement-.12*band(q.y,0,.018);
    }
    if(variant==='tactical'&&part!=='gloves')pad*=1.22;
    if(pad&&fade)p.setXYZ(i,p.getX(i)+n.getX(i)*pad*fade,p.getY(i)+n.getY(i)*pad*fade,p.getZ(i)+n.getZ(i)*pad*fade);
    rgb.fill(THREE.MathUtils.clamp(c,.55,1.15),i*3,i*3+3);
   }
   geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));geo.setAttribute('uv',new THREE.BufferAttribute(tailoredUVs,2));
   if(part!=='gloves'){geo.computeVertexNormals();geo.computeBoundingSphere();}
   cached[key]=geo;return geo;
  }
  // The shoulder is part of the face layer in both source meshes. Continue
  // the selected fabric over that layer up to the neck and keep morphs intact.
  function neckline(l){
   const key='collar:'+clothing.shirt.color.getHexString();
   if(cached[key])return cached[key];
   const g=l.baseGeometry.clone(),{position:p,normal:n,color:c}=g.attributes;
   const raw=new Int16Array(bytes(d.layers[l.name].p).buffer),tint=clothing.shirt.color;
   for(let i=0;i<p.count;i++){
    const y=raw[3*i+1]/10000,z=raw[3*i+2]/10000;
    const below=src.neck.y+.010-.017*THREE.MathUtils.smoothstep(z,.014,.083)-y;
    if(below<-.008)continue;
    const edge=1-THREE.MathUtils.smoothstep(below,0,.014),v=.68-.22*edge;
    const w=THREE.MathUtils.smoothstep(below,-.008,.005);
    for(let k=0;k<3;k++){
     const q=3*i+k;
     c.array[q]=Math.round(c.array[q]*(1-w)+[tint.r,tint.g,tint.b][k]*v*255*w);
    }
    if(bodySeams.has(rawKey(raw,i)))continue;
    const pad=w*(.003+.004*edge);
    p.setXYZ(i,p.getX(i)+n.getX(i)*pad,p.getY(i)+n.getY(i)*pad,p.getZ(i)+n.getZ(i)*pad);
   }
   g.computeVertexNormals();g.computeBoundingSphere();
   return cached[key]=g;
  }
  // A personalized actor owns just its edited geometry. Derive deltas from
  // the unmorphed rest surface on every edit, keeping UVs, weights and clips.
  let traits=fortzoneProfile(''),personalKey='';
  const edited=new Map();
  // Sparse linear displacements are independent of garment colour, skeleton
  // pose and actor. Compute once per anatomical source, never per slider tick.
  function shapeBasis(l){
   const data=d.layers[l.name];
   if(morphCache.has(data))return morphCache.get(data);
   const raw=new Int16Array(bytes(data.p).buffer),rawBones=bytes(data.b),weights=bytes(data.w);
   const [ex,ey,ez]=d.eyes[0],female=sex==='female';
   const smooth=THREE.MathUtils.smoothstep,fall=(v,r)=>1-smooth(Math.abs(v),0,r);
   const offsets=new Map(),tints=[];
   let k;
   function move(key,x,y,z){
    if(!x&&!y&&!z)return;
    if(!offsets.has(key))offsets.set(key,[]);
    offsets.get(key).push(k,x,y,z);
   }
   for(let i=0;i<raw.length/3;i++){
    k=i*3;
    const x=raw[k]/1e4,y=raw[k+1]/1e4,z=raw[k+2]/1e4,ax=Math.abs(x),s=Math.sign(x);
    if(l.name==='body:skin:0'){
     const Y=(y-ey)*1000,Z=(z-ez)*1000,X=ax*1000;
     const face=smooth(Z,-35,6),cheek=fall(X-43,33)*fall(Y+32,32)*face;
     const wing=fall(X-13,10)*fall(Y+(female?39:49),9)*face;
     const ear=smooth(X,66,84)*fall(Y+16,47)*fall(Z+108,52);
     const lip=fall(Y+(female?64:76),11)*fall(X,29)*face;
     const chin=fall(Y+(female?91:103),24)*fall(X,37)*face;
     const jaw=fall(Y+72,44)*fall(X-53,36)*fall(Z+25,68);
     const brow=fall(X-ex*1000,28)*fall(Y-16,10)*face;
     move('cheeks',s*.005*cheek,0,.004*cheek);
     move('ears',s*.005*ear,0,0);
     move('nostrils',s*.003*wing,0,0);
     move('jaw',s*.007*jaw,0,0);
     move('bridge',0,0,.0045*fall(X,11)*fall(Y+18,27)*face);
     move('nose',0,0,.006*fall(X,14)*fall(Y+(female?35:44),16)*face);
     move('lips',0,0,.003*lip);
     move('chin',0,-.004*chin,.005*chin);
     move('brow',0,.0025*brow,.003*brow);
     const fleck=Math.sin(i*132.47)*.5+.5;
     const beard=fall(Y+86,42)*fall(Z+16,66)*smooth(X,6,32)*(1-lip)*.87+chin*.65;
     if(beard||cheek)tints.push(i,(.71+.25*fleck)*Math.min(1,beard),fleck>.96?.45*cheek:0);
    }
    const side=x<0?'R':'L',foot=src[side+'foot'],wrist=src[side+'hand'];
    if(y<foot.y+.25){
     const low=1-smooth(y,foot.y+.025,foot.y+.18);
     const ankle=.1*fall(y-foot.y-.08,.14);
     move('foot',(x-foot.x)*.14*low,0,(z-foot.z)*.14*low*.48);
     move('ankle',(x-foot.x)*ankle,0,(z-foot.z)*ankle*.48);
     if(l.type!=='garment')move('toe',0,0,.009*smooth(z-foot.z,.08,.15)*low);
    }
    const torso=1-smooth(ax,.16,.295),neck=fall(y-src.neck.y,.073)*torso;
    const waist=fall(y-(src.hips.y+.19),.17)*torso,chest=fall(y-src.spine.y,.16)*torso,hip=fall(y-src.hips.y,.15)*torso;
    move('chest',x*.105*chest,0,z*.105*chest);
    move('waist',x*.12*waist,0,z*.12*waist);
    move('hip',x*.085*hip,0,z*.085*hip);
    move('neck',x*.1*neck,0,z*.1*neck);
    move('shoulder',s*.013*fall(ax-src.Lupper.x,.11)*fall(y-src.Lupper.y,.105),0,0);
    for(let j=i*4;j<i*4+4;j++){
     if(!weights[j])continue;
     const bone=d.bones[rawBones[j]],v=bone.slice(1);
     const a=src[bone],b=src[bone[0]+({thigh:'calf',calf:'foot',upper:'fore',fore:'hand',hand:'finger3-1'})[v]];
     const digit=v.startsWith('finger'),end=digit?src[bone.slice(0,-1)+(+bone.slice(-1)+1)]:b;
     if(!a||!end)continue;
     const axis=end.clone().sub(a),offset=V(x,y,z).sub(a);
     offset.addScaledVector(axis,-offset.dot(axis)/Math.max(1e-9,axis.lengthSq())).multiplyScalar(weights[j]/255);
     const add=(key,gain)=>move(key,offset.x*gain,offset.y*gain,offset.z*gain);
     if(v==='thigh')add('thigh',.115);
     if(v==='calf')add('calf',.13);
     if(v==='upper')add('arm',.135);
     if(v==='fore'||v==='hand'){
      const near=fall(ax-Math.abs(wrist.x),.065);
      add(v==='fore'?'fore':'palm',.128*(1-near));
      add('wrist',.128*near);
     }
     if(digit)add('finger',.13);
    }
   }
   const basis={moves:Array.from(offsets,([key,values])=>[key,new Float32Array(values)]),tints:new Float32Array(tints)};
   morphCache.set(data,basis);
   return basis;
  }
  function customSurface(l){
   const base=l.mesh.geometry;
   if(l.type==='eye'||l.part==='scalp')return;
   const {moves,tints}=shapeBasis(l);
   const key=moves.map(([k])=>traits[k]).join(',')+(tints.length?','+traits.beard+','+traits.freckles:'');
   const leg=l.part==='boots'?layers.find(o=>o.name==='body:skin:2').mesh.geometry:null;
   const prior=edited.get(l);
   if(prior&&prior.base===base&&prior.key===key&&prior.leg===leg){
    l.mesh.geometry=prior.geo;l.mesh.userData.sharedBattleGeometry=false;return;
   }
   const g=base.clone(),pos=g.attributes.position,col=g.attributes.color;
   for(const [name,delta] of moves){
    const amount=traits[name]*.01*scale;
    if(!amount)continue;
    const arr=pos.array;
    for(let i=0;i<delta.length;i+=4){
     const k=delta[i];
     arr[k]+=delta[i+1]*amount;arr[k+1]+=delta[i+2]*amount;arr[k+2]+=delta[i+3]*amount;
    }
   }
   if(col&&(traits.beard||traits.freckles)){
    for(let j=0;j<tints.length;j+=3){
     const i=tints[j],tint=1-.01*(tints[j+1]*traits.beard+tints[j+2]*traits.freckles);
     col.setXYZ(i,col.getX(i)*tint,col.getY(i)*tint,col.getZ(i)*tint);
    }
   }
   if(leg)for(const [i,j] of base.userData.cuff||[])pos.copyAt(i,leg.attributes.position,j);
   g.computeVertexNormals();g.computeBoundingSphere();
   if(prior)prior.geo.dispose();
   edited.set(l,{base,key,leg,geo:g});
   l.mesh.geometry=g;l.mesh.userData.sharedBattleGeometry=false;
  }
  function applyProfile(){
   const key=prefs.appearance||'';
   if(personalKey!==key){
    const prev=traits;
    personalKey=key;traits=fortzoneProfile(key);
    const tone=fortzoneTone(traits.tone);
    portrait.color.setRGB(...tone);skin.color.setRGB(...tone);
    plainSkin.color.setHex(sex==='female'?0xc79c80:0xbe9378).multiply(skin.color);
    iris.color.setHex(0x453a2e).lerp(new THREE.Color(traits.eyes>0?0x5f91ad:0x68804c),Math.abs(traits.eyes)*.01);
    if(prev.hair===traits.hair&&prev.curl===traits.curl)return;
    if(pony.geometry!==cached.groom)pony.geometry.dispose();
    pony.geometry=cached.groom;pony.userData.sharedBattleGeometry=true;
    if(traits.hair||traits.curl){
     pony.geometry=groom(cached['body:scalp:0'],d,headPoint,scale,sex==='female',traits.hair/100,traits.curl/100);
     pony.userData.sharedBattleGeometry=false;
    }
   }
  }
  function setWeather(rain=0,effort=0){
   const wet=Math.max(0,Math.min(1,rain)),sweat=Math.max(0,Math.min(1,effort));
   skin.roughness=portrait.roughness=.87-.34*wet-.14*sweat;
   hair.roughness=fibers.roughness=.74-.32*wet;
   for(const [part,mat] of Object.entries(clothing)){
    mat.roughness=(part==='boots'?.91:.87)-.28*wet;
    mat.color.setHex(fortzoneSkin(part,prefs[part+'Skin']).colors[0]).multiplyScalar(1-.24*wet);
   }
  }

  function update(){
   applyProfile();
   for(const l of layers){
   l.mesh.userData.anatomicalLayer=l.name;l.mesh.material=l.mat;l.mesh.geometry=l.baseGeometry;
   if(l.type==='body'){
    const covering=l.mask&prefs.clothesMask;
    if(l.name==='body:skin:0'){
     l.mesh.material=portrait;
     if(prefs.clothesMask&1)l.mesh.geometry=neckline(l);
    }
    // The original skin regions carry exactly the same seam vertices. Recolour
    // them as fabric/glove instead of cutting the skin away under detached shells.
    l.mesh.visible=!(covering&8);
    // Pants share the original body's welded material boundary with the shirt.
    // The overlapping briefs region belongs to pants when both are equipped,
    // so no skin, air gap or independent shell can appear at the waist.
    const part=covering&4?'gloves':covering&2?'pants':covering&1?'shirt':null;
    if(part&&l.mesh.visible){l.mesh.material=clothing[part];l.mesh.geometry=continuousCloth(l,part,prefs[part+'Skin']);l.mesh.userData.anatomicalLayer='garment:'+part+':'+l.name;}
   }else if(l.type==='garment'){
    l.mesh.visible=!!(prefs.clothesMask&(1<<FORTZONE_CLOTHES.indexOf(l.part)));
    l.mesh.geometry=prefs[l.part+'Skin']==='tactical'?tacticalGeometry(l.baseGeometry,l.part):l.baseGeometry;
   }else l.mesh.visible=true;
   if(l.part==='scalp')l.mesh.material=helmet?plainSkin:hair;
   l.mesh.userData.sharedBattleGeometry=true;
   if(personalKey&&l.mesh.visible)customSurface(l);
   else if(edited.has(l)){edited.get(l).geo.dispose();edited.delete(l);}
   }pony.visible=near&&!helmet;
  }
  // Rigid costume details share the same bind frame as the cloth. Merge by
  // joint to keep a single draw call for each socket, with no collision volume.
  const sockets=['Head','Spine01','Hips','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot'];
  const anchors=sockets.map(name=>{
   const bone=model.getObjectByName(name);if(!bone?.isBone)return;
   const rack=new THREE.Group();rack.name='Vanguarda_'+name;
   rack.position.copy(group.worldToLocal(bone.getWorldPosition(V())));group.add(rack);bone.attach(rack);
   return rack;
  });
  function kitMesh(rack,build){
   const xyz=[],rgb=[],q=new THREE.Quaternion(),p=V();
   const shape=(geo,color,x,y,z,w,h,d,angle=0)=>{
    const a=geo.attributes.position,idx=geo.index,c=new THREE.Color(color).convertSRGBToLinear();
    q.setFromAxisAngle(V(0,0,1),angle);
    for(let i=0;i<(idx?idx.count:a.count);i++){
     p.fromBufferAttribute(a,idx?idx.getX(i):i);p.x*=w;p.y*=h;p.z*=d;p.applyQuaternion(q);
     xyz.push(p.x+x,p.y+y,p.z+z);rgb.push(c.r,c.g,c.b);
    }
    geo.dispose();
   };
   const box=(...v)=>shape(new THREE.BoxGeometry(1,1,1),...v);
   const pad=(...v)=>shape(new THREE.SphereGeometry(1,20,12),...v);
   const badge=(x,y,z,k)=>{
    const mark=(color,i,j,w,h,r=0)=>box(color,x+i*k,y+j*k,z,w*k,h*k,.002,r);
    mark(0xeee4cd,-.45,0,.14,.88,-.19);mark(0xeee4cd,-.21,.37,.58,.14);mark(0xeee4cd,-.26,.02,.46,.14);
    mark(gold,.30,.37,.55,.14);mark(gold,.16,-.375,.58,.14);mark(gold,.245,0,.15,.94,-.72);
   };
   const gold=0xffb11c,ink=0x121315,rubber=0x292928,edge=0x45433d;
   build(box,pad,badge,gold,ink,rubber,edge);
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
   g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
   const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.14});
   const item=new THREE.Mesh(g,m);item.castShadow=true;item.receiveShadow=true;rack.add(item);mats.push(m);
  }
  function uniform(){
   for(const [i,rack] of anchors.entries()){
    if(!rack)continue;
    const part=i<2?'shirt':i<7?'pants':'boots',sign=i%2===1?1:-1;
    rack.visible=!!(prefs.clothesMask&(1<<FORTZONE_CLOTHES.indexOf(part)))&&prefs[part+'Skin']==='vanguard';
    if(!rack.visible||rack.children.length)continue;
    kitMesh(rack,(box,pad,badge,gold,ink,rubber,edge)=>{
     if(i===0){
      pad(ink,0,-.036,.069,.104,.068,.108);
      pad(rubber,0,-.015,.112,.093,.019,.06);
      badge(0,-.044,.178,.056);
     }else if(i===1){
      pad(ink,0,-.032,.032,.236,.255,.2);
      box(rubber,0,-.013,.176,.355,.245,.09);
      for(const s of [-1,1]){
       box(ink,.148*s,.053,.173,.062,.289,.066,s*.085);
       box(gold,.148*s,.086,.209,.03,.128,.006,s*.085);
       for(let a=0;a<4;a++)box(edge,.148*s,.09+a*.013,.214,.031,.003,.006);
       box(ink,.137*s,.013,.216,.059,.048,.023);
       box(edge,.14*s,.013,.23,.028,.02,.006);
       pad(ink,s*.112,.256,.063,.062,.066,.069);
       pad(edge,s*.125,.256,.119,.042,.043,.017);
      }
      for(let n=-2;n<=2;n++){
       const h=.231-.009*n*n;
       box(ink,n*.083,-.104,h,.077,.157,.064);
       box(rubber,n*.083,-.104,h+.02,.071,.142,.036);
       box(edge,n*.083,-.065,h+.039,.074,.049,.008);
       box(gold,n*.083,-.08,h+.046,.009,.012,.007);
      }
      badge(0,-.125,.274,.046);badge(0,.064,.226,.085);
     }else if(i===2){
      box(ink,0,.01,.013,.416,.071,.305);
      box(edge,0,.01,.175,.103,.059,.023);
      box(ink,0,.01,.19,.077,.045,.01);
      for(const s of [-1,1]){box(rubber,s*.16,.014,.154,.056,.08,.056);box(gold,s*.136,.009,.186,.011,.071,.008);}
     }else if(i<5){
      for(const y of [-.147,-.238]){
       box(ink,sign*.031,y,.109,.222,.055,.07,sign*-.18);
       box(gold,sign*.031,y,.181,.218,.025,.02,sign*-.18);
       box(rubber,sign*.069,y-.007,.194,.03,.048,.019,sign*-.18);
      }
      box(ink,sign*.141,-.152,.049,.066,.275,.146,-sign*.13);
      box(edge,sign*.141,-.075,.124,.065,.056,.02,-sign*.13);
     }else if(i<7){
      pad(ink,0,-.012,.063,.11,.134,.066);
      pad(rubber,0,.004,.101,.082,.088,.042);
      for(const s of [-1,1])box(edge,s*.075,.023,.12,.009,.031,.009);
     }else{
      pad(ink,0,-.098,.085,.087,.022,.17);
      pad(gold,0,-.083,.085,.086,.014,.17);
      box(ink,0,.055,.116,.113,.089,.046);
      badge(0,.055,.141,.05);
      for(let n=0;n<5;n++)for(const s of [-1,1])box(gold,0,.012-n*.012,.147+n*.019,.077,.005,.008,.25*s);
     }
    });
   }
  }
  function setCosmetics(value){prefs=fortzoneCosmetics(value);uniform();for(const k of FORTZONE_CLOTHES)clothing[k].color.setHex(fortzoneSkin(k,prefs[k+'Skin']).colors[0]);hair.color.setHex(fortzoneSkin('hair',prefs.hairSkin).colors[0]).convertSRGBToLinear();update();}
  function setHelmet(level){helmet=level;update();}
  setCosmetics({});
  // Select a bounded set of actual sole vertices once per geometry; skin only those
  // points for contact, rather than traversing every mesh vertex each frame.
  const solePoints=[];
  for(const l of layers){if(l.part!=='boots'&&!(l.type==='body'&&(l.mask&8)))continue;
   const g=l.mesh.geometry,p=g.attributes.position;let ids=g.userData.fzSoleIndices;
   if(!ids){ids=[];for(const sign of [-1,1]){const side=[];for(let i=0;i<p.count;i++)if(p.getX(i)*sign>0)side.push(i);side.sort((a,b)=>p.getY(a)-p.getY(b));ids.push(...side.slice(0,12));}g.userData.fzSoleIndices=ids;}
   for(const index of ids)solePoints.push({mesh:l.mesh,index});
  }
  return {setWeather,solePoints,helmetMount,vestMount,packMount,gearFit:{helmet:[hs*1.04*scale,hs*scale,hs*1.30*scale],vest:[scale*(sex==='female'?.89:1.06),scale,scale*1.06],backpack:[scale*(sex==='female'?.89:1.06),scale,scale*1.04]},setCosmetics,setHelmet,setHandPose,setBodyPose,auxiliaryBones:aux,deformationBones:bones,fingerBones:fingers,anatomical:true};
 }
 const viewCache={};
 // Nail beds are painted in the bind frame of each distal phalanx. The
 // interpolated coordinates follow the very same surface and skin weights.
 function nails(geometry,mat,frames,mirrored=false){
  if(!geometry.attributes.nailFrame){
   const pos=geometry.attributes.position,coords=new Float32Array(pos.count*3);
   const axes=frames.map(({base,tip,out},i)=>{
    const length=base.distanceTo(tip),forward=tip.clone().sub(base).normalize();
    const normal=out.clone().projectOnPlane(forward).normalize();
    const across=normal.clone().cross(forward);
    return {base,normal,forward,across,length,width:length*(i===0?.31:.285)};
   });
   const p=V(),delta=V();
   for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i);
    if(mirrored)p.x=Math.abs(p.x);
    let best=Infinity;
    for(const a of axes){
     delta.copy(p).sub(a.base);
     const x=delta.dot(a.across)/a.width;
     const y=(delta.dot(a.forward)/a.length-.595)/.32;
     const z=delta.dot(a.normal)/a.width;
     const cost=x*x+y*y+z*z;
     if(cost>=best)continue;
     best=cost;coords[3*i]=x;coords[3*i+1]=y;coords[3*i+2]=z;
    }
   }
   geometry.setAttribute('nailFrame',new THREE.BufferAttribute(coords,3));
  }
  const prepare=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>mirrored?'operator-hand-65':'legacy-hand-65';
  mat.onBeforeCompile=(s,r)=>{
   prepare.call(mat,s,r);
   s.vertexShader='attribute vec3 nailFrame; varying vec3 nailCoord;\n'+
    s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnailCoord=nailFrame;');
   s.fragmentShader='varying vec3 nailCoord;\n'+s.fragmentShader.replace('#include <color_fragment>',
    `#include <color_fragment>
    if(${mirrored?'hand && !glove && ':''}nailCoord.z>.34 && abs(nailCoord.y)<1.18){
     vec2 a=abs(nailCoord.xy);
     float r=pow(dot(a*a,a),.33333);
     float mask=(1.-smoothstep(.89,1.06,r))*smoothstep(.34,.73,nailCoord.z);
     vec3 bed=mix(diffuseColor.rgb,vec3(.86,.53,.445),.31);
     bed*=1.-.27*smoothstep(.8,1.,r);
     bed+=vec3(.17,.18,.16)*smoothstep(.61,.8,nailCoord.y);
     diffuseColor.rgb=mix(diffuseColor.rgb,bed,mask);
    }`);
  };
 }
 function createViewHand(side,sex,worn,color,shirt=false,shirtColor=color,appearance){
  const d=modelData[sex];if(!d)throw Error('Malha da mão não carregada');
  const src=Object.fromEntries(Object.entries(d.joints).map(([k,p])=>[k,V().fromArray(p)]));
  const {wrist,finger,parity,toLocal}=handFrame(src,side);
  const keys=[side+'hand',...d.bones.filter(k=>k.startsWith(side+'finger')),side+'fore'],lookup=new Map(keys.map((k,i)=>[d.bones.indexOf(k),i]));
  const group=new THREE.Group(),bones=[],chains=[],volume=buildVolume(src,sex,true);
  const root=new THREE.Bone();root.name='FZ_viewWrist';group.add(root);bones.push(root);
  for(let digit=1;digit<=5;digit++){
   let parent=root,prior=V();const chain=[];
   for(let n=1;n<=3;n++){
    const b=new THREE.Bone(),point=toLocal(finger(digit,n)),tip=toLocal(finger(digit,n+1)),dir=tip.sub(point).normalize();
    b.name='FZ_viewFinger_'+digit+'_'+n;b.position.copy(point.clone().sub(prior));parent.add(b);bones.push(b);
    const toward=digit===1?toLocal(finger(4,1)).sub(point).normalize().add(V(0,0,.45)):V(0,0,1);
    const axis=dir.cross(toward).normalize();chain.push({bone:b,axis});parent=b;prior=point;
   }chains.push(chain);
  }
  const elbow=toLocal(src[side+'fore']),axis=elbow.clone().normalize();
  // Independent cross-section supports: each rotates about its own center.
  // Blending adjacent small rotations avoids the old two-matrix wrist collapse.
  const sections=[0,.055,.11,.18,.28,.42,.60,.80,1],supports=[root];
  for(let n=1;n<sections.length;n++){
   const b=new THREE.Bone();b.name=n===sections.length-1?'FZ_viewForearm':'FZ_viewForearmSupport'+n;
   b.position.copy(elbow).multiplyScalar(sections[n]);root.add(b);bones.push(b);supports.push(b);
  }
  const profile=fortzoneProfile(appearance);
  const personalized=!!(profile.palm||profile.finger||profile.wrist||profile.fore);
  const cacheKey=[side,sex,worn,shirt].join(':');let geometries=personalized?null:viewCache[cacheKey];
  if(!geometries){
   const slots={skin:{pos:[],uv:[],idx:[],weights:[],indices:[],rgb:[]},gloves:{pos:[],uv:[],idx:[],weights:[],indices:[],rgb:[]},shirt:{pos:[],uv:[],idx:[],weights:[],indices:[],rgb:[]}};
   // Derive every visible first-person surface from the same continuous
   // anatomical body. Separate garment shells ended at incompatible edges
   // around the wrist under bending; no clothing shell is used here.
   const foreIndex=keys.length-1,canonical=new Map();
   for(const [name,m] of Object.entries(d.layers)){
    const parts=name.split(':'),region=+parts[2];
    const kind=parts[0]==='body'&&parts[1]==='skin'?(worn&&(region&4)?'gloves':shirt&&(region&1)?'shirt':'skin'):null;
    if(!kind)continue;
    const {pos,uv,idx,weights,indices,rgb}=slots[kind],p=new Int16Array(bytes(m.p).buffer),tri=new Uint16Array(bytes(m.i).buffer),b=bytes(m.b),w=bytes(m.w),c=m.c?bytes(m.c):null;
    const map=new Map(),valid=new Uint8Array(p.length/3);
    for(let j=0;j<valid.length;j++){
     let total=0;for(let k=0;k<4;k++)if(lookup.has(b[j*4+k]))total+=w[j*4+k];
     const a=toLocal(V(p[j*3]/10000,p[j*3+1]/10000,p[j*3+2]/10000)),along=a.dot(elbow)/elbow.lengthSq();
     valid[j]=total>=100&&along<.96;
    }
    const vertex=j=>{
     if(map.has(j))return map.get(j);const index=pos.length/3;map.set(j,index);
     const a=V(p[j*3]/10000,p[j*3+1]/10000,p[j*3+2]/10000),key=[p[j*3],p[j*3+1],p[j*3+2]].join(',');
     let sample=canonical.get(key);
     if(!sample){
      const out=V(),sum=w[j*4]+w[j*4+1]+w[j*4+2]+w[j*4+3]||1,ii=[],ww=[];
      for(let k=0;k<4;k++){const at=j*4+k,f=w[at]/sum,bi=lookup.get(b[at])??(a.clone().sub(wrist).dot(src[side+'fore'].clone().sub(wrist))>0?foreIndex:0);ii.push(bi);ww.push(f);if(f){
       const b=volume(a,keys[bi]);
       if(personalized){
        const v=keys[bi].slice(1),near=1-THREE.MathUtils.smoothstep(Math.abs(a.x-wrist.x),0,.065);
        const gain=v.startsWith('finger')?profile.finger:near*profile.wrist+(1-near)*(v==='fore'?profile.fore:profile.palm);
        b.addScaledVector(b.clone().sub(a),gain*.005);
       }
       out.addScaledVector(b,f);
      }}
      const q=toLocal(out),along=q.dot(elbow)/elbow.lengthSq();
      // A continuous, padded wrist cuff, sampled identically at every
      // material seam. Full radial support rather than an open sleeve.
      const axial=axis.clone().multiplyScalar(q.dot(axis)),radial=q.clone().sub(axial);
      const cuff=Math.exp(-Math.pow((along-.055)/.14,2)),sleeve=THREE.MathUtils.smoothstep(along,.04,.24);
      const ripple=Math.sin(42*along+22*q.x)*Math.sin(18*along+6*q.z);
      q.addScaledVector(radial,(shirt ? (.26+.069*ripple)*sleeve : 0)+((worn||shirt) ? .40*cuff : .21*cuff));
      // Source forearm weights on the palm must follow the wrist.
      for(let k=0;k<4;k++)if(ii[k]===foreIndex)ii[k]=0;
      if(along>=0){
       const t=Math.min(1,along);let n=1;while(n<sections.length-1&&sections[n]<t)n++;
       const mix=(t-sections[n-1])/(sections[n]-sections[n-1]);
       const a=n===1?0:15+n-1,b=15+n;
       ii.splice(0,4,a,b,0,0);ww.splice(0,4,1-mix,mix,0,0);
      }
      sample={q,along,ii,ww};canonical.set(key,sample);
     }
     const {q,along,ii,ww}=sample;indices.push(...ii);weights.push(...ww);
     pos.push(...q.toArray());uv.push(...(kind==='gloves'?gloveUV(q):kind==='shirt'?[.5+q.x/.15,along]:[q.x*6+.5,q.y*6]));if(kind==='skin')rgb.push(...(c?[c[j*3],c[j*3+1],c[j*3+2]]:[255,255,255]));
     else{
      const band=(v,center,width)=>Math.max(0,1-Math.abs(v-center)/width);
      const cuff=band(along,kind==='gloves'?.045:.16,.032),edge=band(along,kind==='gloves'?.080:.195,.012),fold=kind==='shirt'?Math.sin(along*70+q.x*120)*band(along,.36,.33):0;
      const dorsal=kind==='gloves'&&q.z<0?band(q.y,.049,.031)*band(q.x,0,.042):0;
      const seam=kind==='gloves'?band(Math.abs(q.x),.027,.0035)*band(q.y,.038,.043):0;
      const shade=Math.round(THREE.MathUtils.clamp(216-36*cuff+27*edge+30*dorsal+30*seam+14*fold,0,255));
      rgb.push(shade,shade,shade);
     }
     return index;
    };
    for(let i=0;i<tri.length;i+=3){const a=tri[i],b=tri[i+1],c=tri[i+2];if(valid[a]&&valid[b]&&valid[c])idx.push(vertex(a),vertex(parity>0?b:c),vertex(parity>0?c:b));}
   }
   geometries={};
   for(const [kind,{pos,uv,idx,weights,indices,rgb}] of Object.entries(slots)){
    if(!idx.length)continue;
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));geometry.setAttribute('color',new THREE.Uint8BufferAttribute(rgb,3,true));geometry.setIndex(idx);geometry.computeVertexNormals();geometry.computeBoundingSphere();geometries[kind]=geometry;
   }
   if(!geometries[worn?'gloves':'skin']||geometries[worn?'gloves':'skin'].index.count<300)throw Error('Geometria da mão incompleta');
   if(!personalized)viewCache[cacheKey]=geometries;
  }
  group.updateMatrixWorld(true);const skeleton=new THREE.Skeleton(bones);
  for(const [kind,geometry] of Object.entries(geometries)){
   const mat=new THREE.MeshStandardMaterial({color:kind==='skin'?0xffffff:kind==='shirt'?shirtColor:color,vertexColors:true,...details(kind==='skin'?'skin':kind),...(kind==='shirt'?{map:sleeveMap,bumpMap:sleeveMap,bumpScale:.0012}:kind==='gloves'?{map:viewGloveMap,bumpMap:viewGloveMap,bumpScale:.0011,roughness:.96,roughnessMap:null}:{})});
   if(kind==='skin'&&!worn)nails(geometry,mat,[1,2,3,4,5].map(i=>({
    base:toLocal(finger(i,3)),tip:toLocal(finger(i,4)),out:i===1?V(-1,0,-.36):V(0,0,-1)
   })));
   if(kind==='gloves'){mat.color.convertSRGBToLinear();mat.roughness=.63;}
   if(kind==='shirt')mat.color.convertSRGBToLinear().multiplyScalar(.76);
   const mesh=new THREE.SkinnedMesh(geometry,mat);mesh.name='FZ_view_'+kind;if(kind==='skin')mat.color.setRGB(...fortzoneTone(profile.tone));mesh.userData.sharedBattleGeometry=!personalized;mesh.frustumCulled=false;group.add(mesh);mesh.bind(skeleton);
  }
  group.setForearm=target=>{
   if(!target||!target.toArray().every(Number.isFinite)||target.lengthSq()<1e-6)return;
   // Curve from the preserved wrist tangent to an off-screen arm endpoint.
   // No axial scale on the bones: radius is never squeezed to accommodate length.
   const ctrl=axis.clone().multiplyScalar(Math.min(elbow.length()*.42,target.length()*.27));
   for(let n=1;n<sections.length;n++){
    const t=sections[n],b=supports[n],tangent=ctrl.clone().multiplyScalar(1-2*t).addScaledVector(target,t);
    b.position.copy(ctrl).multiplyScalar(2*(1-t)*t).addScaledVector(target,t*t);
    if(tangent.lengthSq()>.000001)b.quaternion.setFromUnitVectors(axis,tangent.normalize());
   }
  };
  group.userData.palmParity=parity;group.userData.fingerJointCount=15;group.userData.anatomicalViewHand=true;group.userData.palmPoint=toLocal(finger(3,1)).multiplyScalar(.65).add(V(0,0,.011)).toArray();
  const curl=Array(5).fill(0);
  group.setGrip=(value,dt=0,spread=false)=>{const alpha=Number.isFinite(dt)&&dt>0?1-Math.exp(-Math.min(dt,.1)*24):1;for(let i=0;i<5;i++){const v=Array.isArray(value)?value[i]:value;curl[i]+=(gripValue(v)-curl[i])*alpha;chains[i].forEach(({bone,axis},n)=>{bone.quaternion.setFromAxisAngle(axis,curl[i]*fingerBend[i][n]);if(spread&&n===0&&i>0)bone.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),[0,.15,.045,-.06,-.16][i]*(1-curl[i])));});}};
  return group;
 }
 return {load,create,createViewHand,details,nails};
})();

