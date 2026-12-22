/* New metric skeleton. Bind axes are aligned with the world, with a separate
   pelvic chain, two weighted twists per limb, articulated digits and hair. */
const OperatorRig=(()=>{
 const T=THREE,V=(...v)=>new T.Vector3(...v),clamp=T.MathUtils.clamp;
 function create(data,model,view){
  const points=Object.fromEntries(Object.entries(data.landmarks).map(([k,p])=>[k,V(...p)]));
  const bones=[],by={},indices={},keys=Object.keys(points),twists=[];
  function add(k,parent,p=points[k]){
   const b=new T.Bone();b.name='Operator_'+k.replaceAll(' ','_');b.position.copy(p);
   if(parent)b.position.sub(points[parent]);
   (parent?by[parent]:model).add(b);indices[k]=bones.length;bones.push(b);by[k]=b;points[k]=p;
   return b;
  }
  add('Pelvis');let prev='Pelvis';
  points.Waist=points.Pelvis.clone().lerp(points.Spine,.24);
  points.Lumbar=points.Pelvis.clone().lerp(points.Spine,.5);
  points.Nape=points.Neck.clone().lerp(points.Head,.5);
  for(const k of ['Waist','Lumbar','Spine','Spine1','Spine2','Neck','Nape','Head']){add(k,prev);prev=k;}
  const fingers={},palms={},rig={spine:by.Spine2,head:by.Head};
  for(const side of ['L','R']){
   const key=s=>side+' '+s;
   const arm=rig[side]={};
   arm.thigh=add(key('Thigh'),'Pelvis');
   arm.calf=add(key('Calf'),key('Thigh'));
   arm.foot=add(key('Foot'),key('Calf'));
   arm.heel=add(key('Heel'),key('Foot'),points[key('Foot')].clone().add(V(0,-.04,-.045)));
   arm.toe=add(key('Toe0'),key('Foot'));
   arm.clavicle=add(key('Clavicle'),'Spine2');
   arm.upper=add(key('UpperArm'),key('Clavicle'));
   arm.fore=add(key('Forearm'),key('UpperArm'));
   arm.hand=add(key('Hand'),key('Forearm'));
   fingers[side]=[];
   const wrist=points[key('Hand')],palm=points[key('Finger2')].clone().sub(wrist).normalize();
   // Derive a mirrored hand frame from this actor's actual knuckles. All targets
   // are directions in the bind pose, independent of the pointing/striking arm.
   const radial=points[key('Finger1')].clone().sub(points[key('Finger4')]).projectOnPlane(palm).normalize();
   const inward=palm.clone().cross(radial).multiplyScalar(side==='L'?1:-1);
   const forearm=wrist.clone().sub(points[key('Forearm')]).normalize();
   palms[side]={palm,inward,radial,forearm};
   const local=(f,n,t)=>palm.clone().multiplyScalar(f).addScaledVector(inward,n).addScaledVector(radial,t).normalize();
   // Absolute flexion in radians at MCP/PIP/DIP. Shorter fingers close further.
   const flex=[null,[1.67,3.22,4.23],[1.69,3.23,4.25],[1.72,3.24,4.26],[1.77,3.29,4.29]];
   for(let i=0;i<5;i++){
    const chain=[],parent=new T.Quaternion();let last=key('Hand');
    for(let j=0;j<3;j++){
     const k=key('Finger'+i+(j||'')),nxt=key('Finger'+i+(j+1));
     const bone=add(k,last);
     const dir=(points[nxt]||points[k]).clone().sub(j===2?points[last]:points[k]).normalize();
     // The thumb crosses the curled index from outside, never towards the wrist.
     const goal=i===0?[local(.58,.78,.20),local(.82,.34,-.46),local(.39,.01,-.92)][j]:
      local(Math.cos(flex[i][j]),Math.sin(flex[i][j]),(i-2.3)*.023);
     const folded=new T.Quaternion().setFromUnitVectors(dir,goal.applyQuaternion(parent.clone().invert()));
     parent.multiply(folded);
     chain.push({bone,folded});last=k;
    }
    fingers[side].push(chain);
   }
   for(const [parent,end] of [['Forearm','Hand'],['Calf','Foot'],['UpperArm','Forearm'],['Thigh','Calf']]){
    const start=key(parent),stop=key(end),k=key(parent+'Roll');
    const roll=add(k,start,points[start].clone().lerp(points[stop],.65));
    twists.push({roll,start,end:by[stop],idx:indices[k],axis:points[stop].clone().sub(points[start]).normalize(),len:points[stop].distanceTo(points[start])});
   }
  }
  add('MJaw','Head');
  for(const key of keys)if(!by[key])add(key,/Tongue|BottomLip|MouthBottom|Masseter/.test(key)?'MJaw':'Head');
  const eye=points.LEye.clone();eye.x=0;
  const hair=add('HairRoot','Head',eye.clone().add(V(0,.083,-.075)));
  const tail=add('HairTip','HairRoot',eye.clone().add(V(0,-.017,-.136)));
  model.updateMatrixWorld(true);
  const skeleton=new T.Skeleton(bones);
  const {mats,apply,u}=OperatorSurface.materials(data,view),meshes={};
  const raw=Object.entries(data.parts);
  const sleeveAxis=palms.L.forearm;
  const wrist=points['L Hand'];
  const wristDistance=(x,y,z)=>(Math.abs(x)-wrist.x)*sleeveAxis.x+(y-wrist.y)*sleeveAxis.y+(z-wrist.z)*sleeveAxis.z;
  for(const [part,[rows,index]] of raw){
   if(view&&part!=='body')continue;
   const g=new T.BufferGeometry(),pos=[],uv=[],normal=[],weights=[],ids=[],morph=[];
   for(const row of rows){
    const [x,y,z]=row,p=V(x,y,z);
    pos.push(x,y,z);normal.push(...row.slice(3,6));uv.push(...row.slice(6,8));morph.push(...row.slice(8,11));
    const list=[];
    for(const [index,weight] of row[11]){
     const key=keys[index],tw=twists.find(t=>t.start===key);
     const fraction=tw?T.MathUtils.smoothstep(p.clone().sub(points[key]).dot(tw.axis)/tw.len,.32,.94)*.54:0;
     if(key==='Pelvis'||key.endsWith(' Foot')){
      const waist=key==='Pelvis',helper=waist?'Waist':key[0]+' Heel';
      const share=waist?.62*T.MathUtils.smoothstep(y,points.Pelvis.y-.035,points.Waist.y+.024):
       .74*(1-T.MathUtils.smoothstep(z-points[key].z,-.045,.045));
      if(share){list.push([indices[helper],weight*share],[indices[key],weight*(1-share)]);continue;}
     }
     const helper=key==='Spine'?'Lumbar':key==='Head'?'Nape':null;
     if(helper){
      const share=.42*(1-T.MathUtils.smoothstep(Math.abs(y-points[helper].y),.008,.088));
      if(share){list.push([indices[helper],share*weight],[indices[key],(1-share)*weight]);continue;}
     }
     if(fraction)list.push([tw.idx,weight*fraction]);
     list.push([indices[key],weight*(1-fraction)]);
    }
    if(part==='body'&&Math.abs(x)>.305&&y>.815){
     // A smooth transition around the wrist plane keeps the cuff attached.
     // Preserve the artist's distal weights, including the thumb base.
     const w=wristDistance(x,y,z);
     if(w>-.18&&w<.038){
      const side=x<0?'R ':'L ',blend=1-T.MathUtils.smoothstep(w,.012,.038);
      const distal=T.MathUtils.smoothstep(w,-.029,.018);
      const mix=(k,f)=>{
       const i=indices[side+k],pair=list.find(([j])=>i===j);
       if(pair)pair[1]+=blend*f;
       else if(f>0)list.push([i,blend*f]);
      };
      for(const a of list)a[1]*=1-blend;
      const twist=.55*T.MathUtils.smoothstep(w,-.164,-.025);
      mix('Forearm',(1-distal)*(1-twist));mix('ForearmRoll',(1-distal)*twist);mix('Hand',distal);
     }
    }
    if((part==='opacity'||part==='head')&&z<eye.z-.127&&y>eye.y-.32){
     const loose=clamp((eye.z-z-.127)*12,0,.98),tip=clamp((eye.y-y+.01)*6,0,1);
     for(const w of list)w[1]*=1-loose;
     list.push([indices.HairRoot,loose*(1-tip)],[indices.HairTip,loose*tip]);
    }
    list.sort((a,b)=>b[1]-a[1]);const total=list.slice(0,4).reduce((n,a)=>n+a[1],0);
    for(let i=0;i<4;i++){ids.push(list[i]?.[0]||0);weights.push((list[i]?.[1]||0)/total);}
   }
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
   g.normalizeNormals();
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
   if(part==='head'||part==='opacity'){g.morphTargetsRelative=true;g.morphAttributes.position=[new T.Float32BufferAttribute(morph,3)];}
   if(view){
    const ix=[];for(let j=0;j<index.length;j+=3){const tri=index.slice(j,j+3);
     if(tri.every(i=>Math.abs(rows[i][0])>.305&&rows[i][1]>.815&&wristDistance(...rows[i])>-.178))ix.push(...tri);}
    g.setIndex(ix);
   }else g.setIndex(index);
   if(part==='body'&&(view||data.file?.startsWith('kiq'))&&typeof FortzoneHuman!=='undefined'){
    const {inward,radial}=palms.L;
    FortzoneHuman.nails(g,mats.body,[0,1,2,3,4].map(i=>{
     const key='L Finger'+i,base=points[key+'2'];
     const ray=base.clone().sub(points[key+'1']).normalize();
     let extent=.012;
     for(const row of rows){
      const v=V(row[0],row[1],row[2]).sub(base);
      const d=v.dot(ray);
      if(d>extent&&d<.035&&v.lengthSq()-d*d<.012**2)extent=d;
     }
     return {base,tip:base.clone().addScaledVector(ray,extent),out:i?inward.clone().negate():radial};
    }),true);
   }
   const mesh=new T.SkinnedMesh(g,mats[part]);mesh.frustumCulled=false;mesh.name='RB_'+part;
   model.add(mesh);mesh.bind(skeleton);meshes[part]=mesh;
  }
  // The artist's landmarks remain fixed. Every edit starts at the immutable rest surface.
  function shape(p){
   const t=fortzoneProfile(p.appearance),cut=apply(p,t);
   if(meshes.bare)meshes.bare.visible=!!cut.summer||cut.shoe>=2;
   const bell=(d,r)=>Math.exp(-d*d/(r*r));
   for(const [part,[rows]] of raw){
    const m=meshes[part];if(!m)continue;const attr=m.geometry.attributes.position;
    for(let i=0;i<rows.length;i++){
     let [x,y,z]=rows[i];const sign=x<0?-1:1,a=Math.abs(x),dy=y-eye.y;
     if(part==='head'||part==='opacity'){
      const front=T.MathUtils.smoothstep(z-eye.z,-.04,.012);
      const nose=bell(a,.019)*front;
      z+=nose*(t.bridge*bell(dy+.01,.018)+t.nose*bell(dy+.034,.011))*.000080;
      x+=sign*nose*t.nostrils*bell(dy+.04,.008)*.000036;
      x+=sign*(t.cheeks*bell(dy+.039,.022)*bell(a-.055,.036)*front+t.jaw*bell(dy+.081,.021)*bell(a-.041,.03)+t.ears*bell(a-.082,.011)*bell(dy+.025,.028))*.000074;
      y+=front*(t.brow*bell(dy-.023,.011)-t.chin*bell(dy+.106,.013))*.000052;
      z+=front*t.lips*bell(dy+.07,.012)*bell(a,.027)*.000045;
      if(z<eye.z-.126&&y>eye.y-.34){const f=T.MathUtils.smoothstep(eye.z-z,.126,.197);y-=t.hair*.00046*f;x+=.00010*t.curl*Math.sin(y*56)*f;}
      if(dy<-.105)x*=1+t.neck*.001*bell(dy+.142,.037);
     }else{
      const side=a>.305&&y>.85;
      const radius=side?t.arm*bell(a-.31,.09)+t.fore*bell(a-.444,.055)+t.wrist*bell(a-.53,.028)+t.palm*bell(a-.568,.026)+t.finger*bell(a-.61,.036):
       t.shoulder*bell(y-1.39,.096)+t.chest*bell(y-1.27,.092)+t.waist*bell(y-1.09,.086)+t.hip*bell(y-.928,.07)+t.thigh*bell(y-.73,.15)+t.calf*bell(y-.36,.115)+t.ankle*bell(y-.16,.037)+t.foot*bell(y-.07,.031)+t.toe*bell(y-.04,.03)*bell(z-.12,.09);
      // Expand along rest normals, not the world axes. Keep the cuff and
      // knuckle padding aligned with the surface material at all slider values.
      const w=side?wristDistance(x,y,z):-1;
      const glove=side&&cut.gloved?T.MathUtils.smoothstep(w,-.057,-.051)*
       (.0012+.0021*bell(w+.036,.011)+.0019*bell(w-.092,.017)):0;
      const gain=.000072*radius+glove;
      x+=rows[i][3]*100*gain;y+=rows[i][4]*100*gain;z+=rows[i][5]*100*gain;
     }
     attr.setXYZ(i,x,y,z);
    }
    attr.needsUpdate=true;
   }
   return cut;
  }
  return {by,points,eye,bones,twists,hair,tail,rig,fingers,palms,meshes,shape,mats:Object.values(mats),uniforms:u};
 }
 return {create};
})();
