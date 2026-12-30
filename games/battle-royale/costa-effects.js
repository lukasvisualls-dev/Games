// Lightweight legacy-renderer adaptations, derived from MIT FireyJS palettes
// and Wobble-FX noise, swells and caustics. See COSTA-SOURCES.md.
const CostaEffects=(()=>{
const hash=`
vec2 hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.xx+q.yz)*q.zy);}
float noise(vec2 p){vec2 i=floor(p),s=smoothstep(0.,1.,fract(p));return mix(mix(hash(i).x,hash(i+vec2(1,0)).x,s.x),mix(hash(i+vec2(0,1)).x,hash(i+1.).x,s.x),s.y);}
`;
const caustic=`
float caustic(vec2 p){vec2 g=floor(p),w=fract(p);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 cell=vec2(float(i),float(j)),phase=6.283*hash(g+cell);vec2 d=cell+.5+.382*sin(phase+clock*.63)-w;float l=dot(d,d);b=min(b,max(a,l));a=min(a,l);}float h=sqrt(b)-sqrt(a);return exp(-24.*h)+.36*exp(-6.*h);}
`;
function water(size,heightAt){
 const res=256,depth=new Uint8Array(res*res*4);
 for(let z=0;z<res;z++)for(let x=0;x<res;x++){const d=heightAt((x/(res-1)-.5)*size,(z/(res-1)-.5)*size),v=Math.round(Math.max(0,Math.min(1,(d+12)/24))*255);depth.set([v,v,v,255],(z*res+x)*4)}
 const tex=new THREE.DataTexture(depth,res,res,THREE.RGBAFormat);tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
 const uniforms={clock:{value:0},player:{value:new THREE.Vector3(1e5,1e5,1e5)},heights:{value:tex},worldSize:{value:size}};
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`
 uniform float clock;varying vec3 wp;varying vec2 slope;
 void main(){vec4 w=modelMatrix*vec4(position,1.);vec2 x=w.xz*.16;float a=dot(x,vec2(3.6,4.7))-3.05*clock,b=dot(x,vec2(8.2,-3.9))-4.08*clock,c=dot(x,vec2(-6.2,15.3))+5.74*clock;
 slope=.18*vec2(3.6,4.7)*cos(a)+.10*vec2(8.2,-3.9)*cos(b)+.04*vec2(-6.2,15.3)*cos(c);w.y+=.15*sin(a)+.08*sin(b)+.03*sin(c);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float clock,worldSize;uniform vec3 player;uniform sampler2D heights;varying vec3 wp;varying vec2 slope;
 ${hash}${caustic}
 void main(){vec2 xy=wp.xz/worldSize+.5;float inside=step(0.,xy.x)*step(xy.x,1.)*step(0.,xy.y)*step(xy.y,1.);float d=mix(12.,max(.03,12.-24.*texture2D(heights,clamp(xy,0.,1.)).r),inside);
 vec2 micro=vec2(noise(wp.xz*1.5+clock*.15),noise(wp.zx*2.-clock*.21))-.5;
 vec3 n=normalize(vec3(-slope.x*.12+micro.x*.05,1.,-slope.y*.12+micro.y*.05));vec3 v=normalize(cameraPosition-wp);float f=.021+.8*pow(1.-max(0.,dot(n,v)),4.);
 vec3 col=mix(vec3(.09,.42,.40),vec3(.023,.15,.25),1.-exp(-d*.24));col=mix(col,vec3(.52,.74,.84),f);
 float glint=pow(max(0.,dot(normalize(v+normalize(vec3(.4,1.,.3))),n)),62.);float ring=length(wp.xz-player.xz);float ripple=exp(-ring*.45)*(.5+.5*sin(ring*7.-clock*6.))*step(abs(player.y),1.8);
 float shore=(1.-smoothstep(.03,.55,d))*(.35+.65*noise(wp.xz*.8+clock*.2));float foam=smoothstep(.48,.92,shore+ripple*.10)*.39;
 float light=caustic(wp.xz*.45+vec2(.052,-.067)*clock)*exp(-d*.65)*.18;
 gl_FragColor=vec4(mix(col+glint*.48+light+ripple*.025,vec3(.91,.96,.94),foam),mix(.56,.96,smoothstep(0.,3.,d))+foam*.03);}`});
 material.addEventListener('dispose',()=>tex.dispose());
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(size*2,size*2,160,160),material);mesh.rotation.x=-Math.PI/2;mesh.renderOrder=2;return mesh;
}
function lava(){return new THREE.ShaderMaterial({uniforms:{clock:{value:0}},side:THREE.DoubleSide,vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:`uniform float clock;varying vec3 p;${hash}
 void main(){vec2 ground=p.xz*.35,convection=ground+vec2(sin(clock*.726+ground.y*.91),cos(clock*.59+ground.x*1.24))*.247;
 float turn=.158*clock;vec2 sheet=vec2(dot(convection,vec2(cos(turn),sin(turn))),dot(convection,vec2(-sin(turn),cos(turn))));
 vec2 q=sheet*.32+vec2(clock*.01);float coarse=noise(q),fold=noise(q*1.94+coarse*.213),ridge=noise(q*4.55+fold*.167),fine=noise(q*14.3+ridge*.368);
 float slips=abs(coarse*.978-fold*.81+ridge*.209+fine*.045-.16);float seam=1.-smoothstep(.014,.106,slips);
 float cap=smoothstep(.3,.63,coarse*.58+fold*.25+ridge*.17);float heat=clamp((1.-cap)*.66+seam*.7,0.,1.);
 vec3 crust=mix(vec3(.045,.025,.022),vec3(.19,.085,.04),ridge);vec3 hot=mix(vec3(1.,.10,.012),vec3(1.,.76,.16),smoothstep(.45,.95,heat));gl_FragColor=vec4(mix(crust,hot,heat),1.);}`})}
function fire(){const root=new THREE.Group(),particles=160;const g=new THREE.BufferGeometry(),p=new Float32Array(particles*3),a=new Float32Array(particles),k=new Float32Array(particles);for(let i=0;i<particles;i++)k[i]=i<53?0:i<120?1:2;g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('age',new THREE.BufferAttribute(a,1));g.setAttribute('kind',new THREE.BufferAttribute(k,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`attribute float age,kind;varying float vAge,vKind;void main(){vAge=age;vKind=kind;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float s=kind<.5?18.:kind<1.5?30.+age*55.:5.;gl_PointSize=clamp(s/max(.5,-mv.z*.12),1.,64.);}`,fragmentShader:`varying float vAge,vKind;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p),mask=exp(-r*4.)*(1.-smoothstep(.65,1.,r));vec3 c=vKind<.5?mix(vec3(1.,.62,.13),vec3(.85,.09,.01),vAge):vKind<1.5?mix(vec3(.21,.18,.16),vec3(.34,.34,.36),vAge):vec3(1.,.7,.27);gl_FragColor=vec4(c,mask*(1.-vAge)*(vKind<1.5?.8:1.));}`});
 const points=new THREE.Points(g,m);points.frustumCulled=false;root.add(points);const light=new THREE.PointLight(0xff8935,2.45,12);light.position.y=.6;root.add(light);
 return {root,update(t){for(let i=0;i<particles;i++){let v=(t*(k[i]===0?1.01:k[i]===1?.55:.9)+i*.618)%1;a[i]=v;let angle=i*2.39996,spread=k[i]===0?.54*(1.-v):k[i]===1?.35+v*1.2:.7+v*1.8;p[i*3]=Math.cos(angle)*spread+v*v*.8;p[i*3+1]=v*(k[i]===0?1.31:k[i]===1?5.8:3.);p[i*3+2]=Math.sin(angle)*spread;}g.attributes.age.needsUpdate=g.attributes.position.needsUpdate=true;light.intensity=1.8+.5*Math.sin(t*16)+.15*Math.sin(t*29);}};
}
return {water,lava,fire};
})();
