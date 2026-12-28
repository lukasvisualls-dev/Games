// Shared fingernail shading for the original first-person operators.
const FortzoneHuman=(()=>{
 const V=()=>new THREE.Vector3();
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
 return {nails};
})();
