/* Shapes are in metres in the operator's local frame. None confer armor. */
const OperatorGear=(()=>{
 const T=THREE,V=(...a)=>new T.Vector3(...a);
 function mount(actor,model,data){
  const {eye,by,points,rig}=actor;
  function socket(k,pos){
   const s=new T.Group();s.position.copy(pos).sub(points[k]);by[k].add(s);return s;
  }
  const skull=socket('Head',eye),hat=new T.Group(),face=new T.Group(),hair=new T.Group();
  skull.add(hat,face);by.HairRoot.add(hair);
  const soles=['L','R'].map(s=>socket(s+' Foot',points[s+' Foot']));
  const helmetMount=socket('Head',eye.clone().add(V(0,-.041,-.078)));
  const vestMount=socket('Spine2',V(0,1.257,data.sex==='female'?-.023:0));
  const packMount=socket('Spine2',V(0,1.314,-.013));
  const base=data.sex==='female'?.94:1;
  const gearFit={helmet:[.96,.95,1.06],vest:[base,1,1.1],backpack:[base,.96,1]};
  const material=(c,r=.78,m=.05)=>new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:r,metalness:m,side:T.DoubleSide});
  function mesh(group,geo,mat,x=0,y=0,z=0){
   const o=new T.Mesh(geo,mat);o.position.set(x,y,z);group.add(o);return o;
  }
  function ell(g,m,x,y,z,a,b,c){
   const o=mesh(g,new T.SphereGeometry(1,24,14),m,x,y,z);o.scale.set(a,b,c);return o;
  }
  function tube(g,m,points,r=.003){
   return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points),18,r,6,false),m);
  }
  const circle=(x,y,z,rx,ry,rz)=>Array.from({length:25},(_,i)=>{const a=i*Math.PI/12;return V(x+rx*Math.cos(a),y+ry*Math.sin(a),z+rz*Math.sin(a));});
  function clear(g){
   g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});g.clear();
  }
  function update(p,cut){
   [face,hat,hair,...soles].forEach(clear);
   const pick=k=>OperatorKit.get(k,p[k+'Skin']),h=pick('headwear'),gl=pick('glasses'),e=pick('earrings'),mask=pick('mask');
   if(h){
    const m=material(h.colors[0]),trim=material(h.colors[1]),n=h.i;
    if(h.type==='band'){
     for(let j=0;j<3;j++)tube(hat,j===1?trim:m,circle(0,.044+j*.009,-.072,.097,0,.112),.007);
     if(n%2===0)for(const s of [-1,1])ell(hat,trim,.073+s*.008,.066,-.001,.017,.011,.009).rotation.z=s*.6;
    }else{
     const brim=h.type==='hat',height=.088+.005*(n%4);
     const crown=mesh(hat,new T.SphereGeometry(1,32,16,0,2*Math.PI,0,Math.PI*.53),m,0,.042,-.071);
     crown.scale.set(.103,height,.117);
     const edge=ell(hat,m,0,.042,brim?-.071:.060,brim?.143+n*.003:.085,.006,brim?.158+n*.002:.058);
     edge.rotation.x=brim?0:.145;
     tube(hat,trim,circle(0,.05,-.071,.103,0,.117),.004);
     if(!brim){ell(hat,trim,0,.044+height,-.071,.009,.005,.009);ell(hat,trim,0,.075,.04,.014,.012,.004);}
    }
   }
   if(gl){
    const rim=material(gl.colors[1],.29,.66),glass=material(gl.colors[0],.13,.36);
    glass.transparent=true;glass.opacity=gl.i%2?.52:.73;
    for(const s of [-1,1]){
     const w=.03+(gl.i%3)*.002,d=.019+.002*(gl.i%4);
     ell(face,glass,s*.035,.001,.037,w,d,.006);
     tube(face,rim,circle(s*.035,.001,.038,w,d,0),.0021);
     tube(face,rim,[V(s*.065,.007,.037),V(s*.081,.009,-.011),V(s*.08,.004,-.089)],.0023);
    }
    tube(face,rim,[V(-.009,.008,.04),V(0,.01,.044),V(.009,.008,.04)],.0022);
   }
   if(mask){
    const m=material(mask.colors[0]),trim=material(mask.colors[1]);
    const rows=[];
    for(let j=0;j<=7;j++){
     const row=[];
     for(let i=0;i<=22;i++){
      const a=(i/22-.5)*2.95,t=j/7;
      row.push(V((.085-.007*t)*Math.sin(a),-.021-.088*t+(.056*t-.014)*Math.abs(Math.sin(a)),(.124-.021*t)*Math.cos(a)-.060+.002*Math.cos(t*17)+.0025*Math.cos(a*4)));
     }rows.push(row);
    }
    const verts=rows.flat().flatMap(p=>p.toArray()),ix=[];
    for(let i=0;i<7;i++)for(let j=0;j<22;j++){const a=i*23+j;ix.push(a,a+1,a+23,a+23,a+1,a+24);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(ix);g.computeVertexNormals();
    mesh(face,g,m);tube(face,trim,rows[0],.002);tube(face,trim,rows[7],.002);
    for(const s of [-1,1])tube(face,m,[V(s*.08,-.032,-.05),V(s*.088,-.012,-.088),V(s*.078,-.067,-.05)],.003);
   }
   if(e)for(const s of [-1,1]){
    const m=material(e.colors[1],.23,.8),x=s*.081;
    ell(face,m,x,-.044,-.076,.006,.006,.006);
    if(e.i%2===0)tube(face,m,circle(x,-.056,-.076,.009,.012+e.i*.001,0),.0018);
    else ell(face,material(e.colors[0],.22,.45),x,-.055,-.076,.005,.007+e.i*.001,.005);
   }
   if(cut.shoe===2||cut.shoe===1||cut.shoe===0){
    const foot=fortzoneSkin('boots',p.bootsSkin),f=material(foot.colors[0]),trim=material(foot.colors[1]);
    for(const [i,g] of soles.entries()){
     const s=i?-1:1;
     const pivot=new T.Group();g.add(pivot);pivot.rotation.y=s*.218;
     if(cut.shoe===2){
      ell(pivot,f,0,-.103,.062,.066,.012,.151);
      for(const sign of [-1,1])tube(pivot,trim,[V(sign*.059,-.101,.072),V(sign*.043,-.047,.080),V(0,-.034,.125),V(0,-.074,.156)],.009);
     }else if(!cut.shoe&&!data.file?.startsWith("kiq")){
      const female=data.sex==='female',w=female?.055:.071;
      const cuff=mesh(pivot,new T.CylinderGeometry(w,w*1.03,.119,26),f,0,.019,.001);cuff.scale.z=1.16;
      tube(pivot,f,circle(0,.077,.001,w,0,w*1.16),.004);
      ell(pivot,f,0,-.049,.033,w*1.034,.05,.115);
      for(let k=0;k<4;k++)tube(pivot,trim,[V(-.026,.043-.019*k,w*1.12),V(.026,.034-.019*k,w*1.12+.004)],.0023);
      ell(pivot,material(0x16191c),0,-.091,.049,w*1.02,.014,.146);
     }
    }
   }
   // A swept tuft for the close-cropped fourth mesh. The roots follow the hair spring.
   if(data.file==='ren'){
    const verts=[],ix=[];
    for(let i=0;i<114;i++){
     const x=Math.sin(i*2.398)*.061,z=.04*Math.cos(i*2.398);
     const start=verts.length/3;
     for(let j=0;j<=5;j++){
      const t=j/5,w=.006*(1-t*.97);
      for(const side of [-1,1])verts.push(x+w*side+.009*t,-.004-7.2*x*x-4*z*z+.044*Math.sin(t*2.6),z+.016-.036*t);
      if(j){const a=start+j*2;ix.push(a-2,a-1,a,a,a-1,a+1);}
     }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(ix);g.computeVertexNormals();
    mesh(hair,g,material(fortzoneSkin('hair',p.hairSkin).colors[0]));
   }
  }
  function setHelmet(level){hat.visible=hair.visible=!level;}
  return {helmetMount,vestMount,packMount,gearFit,setHelmet,update};
 }
 return {mount};
})();
