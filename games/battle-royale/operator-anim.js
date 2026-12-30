/* 2.4.8 -- Universal Animation Library (Quaternius, CC0) no esqueleto do
   FORTZONE. O pacote vem num esqueleto estilo Unreal, em T, com os eixos de
   bind presos a cada osso. O rig do jogo tem os mesmos ossos pelos mesmos
   nomes, mas nasce em A e com os eixos de bind alinhados ao mundo.

   Transferir "o quanto o osso girou desde o bind" nao serve: num clipe de
   parado o braco do pacote desce 75 graus a partir do T, e somar isso a um
   braco que ja nasce caido enfia a mao dentro da perna.

   Entao, para cada osso, guarda-se a rotacao que ele teria NO MESMO T do
   pacote (Ref). A pose sai de  Rdestino = Rpacote * Bpacote^-1 * Ref,  que
   no proprio T devolve o T e em qualquer outro clipe devolve a mesma pose,
   seja qual for a altura ou a proporcao do boneco. */
const OperatorAnim=(()=>{
 const T=THREE;
 const PARA={pelvis:'Pelvis',spine_01:'Spine',spine_02:'Spine1',spine_03:'Spine2',
  neck_01:'Neck',Head:'Head',
  clavicle_l:'L_Clavicle',upperarm_l:'L_UpperArm',lowerarm_l:'L_Forearm',hand_l:'L_Hand',
  clavicle_r:'R_Clavicle',upperarm_r:'R_UpperArm',lowerarm_r:'R_Forearm',hand_r:'R_Hand',
  thigh_l:'L_Thigh',calf_l:'L_Calf',foot_l:'L_Foot',ball_l:'L_Toe0',
  thigh_r:'R_Thigh',calf_r:'R_Calf',foot_r:'R_Foot',ball_r:'R_Toe0'};
 // Com quem medir a direcao do osso no bind.
 const FILHO={pelvis:'spine_01',spine_01:'spine_02',spine_02:'spine_03',spine_03:'neck_01',
  neck_01:'Head',clavicle_l:'upperarm_l',upperarm_l:'lowerarm_l',lowerarm_l:'hand_l',
  clavicle_r:'upperarm_r',upperarm_r:'lowerarm_r',lowerarm_r:'hand_r',
  thigh_l:'calf_l',calf_l:'foot_l',foot_l:'ball_l',
  thigh_r:'calf_r',calf_r:'foot_r',foot_r:'ball_r'};
 // So as pernas: para a locomocao vir do clipe sem tirar do procedural a
 // mira, a cabeca, a inclinacao e a mao na arma.
 const PERNAS=new Set(['thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r']);
 const ORDEM=['pelvis','spine_01','spine_02','spine_03','neck_01','Head',
  'clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r',
  'thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r'];

 let fonte=null;            // {cena, ossos, clipes, mixer, acao, bindMundo, bindDir, pelvisBind}
 let carregando=null;
 const porBoneco=new WeakMap();

 const qa=new T.Quaternion(),qb=new T.Quaternion(),qc=new T.Quaternion();
 const va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3(),m4=new T.Matrix4();

 function mundoDe(o){o.matrixWorld.decompose(va,qa,vb);return qa.clone();}
 function posDe(o){o.matrixWorld.decompose(va,qa,vb);return va.clone();}

 function load(){
  if(carregando)return carregando;
  carregando=(async()=>{
   if(typeof BattleGLTF==='undefined')return null;
   const g=await new BattleGLTF.GLTFLoader().loadAsync('assets/costa/fz25anim.glb');
   const cena=g.scene;cena.updateMatrixWorld(true);
   const ossos=new Map();cena.traverse(o=>{if(o.name)ossos.set(o.name,o);});
   for(const k of ORDEM)if(!ossos.has(k))throw Error('Pacote de animacao sem o osso '+k);
   const bindMundo=new Map(),bindDir=new Map();
   for(const k of ORDEM){
    bindMundo.set(k,mundoDe(ossos.get(k)));
    const f=FILHO[k];
    if(f&&ossos.has(f)){
     const d=posDe(ossos.get(f)).sub(posDe(ossos.get(k)));
     if(d.lengthSq()>1e-8)bindDir.set(k,d.normalize());
    }
   }
   const clipes=new Map(g.animations.map(c=>[c.name,c]));
   const mixer=new T.AnimationMixer(cena);
   return fonte={cena,ossos,clipes,mixer,bindMundo,bindDir,
    pelvisY:posDe(ossos.get('pelvis')).y,acoes:new Map(),atual:null};
  })().catch(e=>{console.warn('Animações 3D indisponíveis, seguindo com o procedural',e);return null;});
  return carregando;
 }

 function acao(nome){
  const c=fonte.clipes.get(nome);if(!c)return null;
  let a=fonte.acoes.get(nome);
  if(!a){a=fonte.mixer.clipAction(c);a.play();a.setEffectiveWeight(0);fonte.acoes.set(nome,a);}
  return a;
 }
 // Poe o esqueleto do pacote no instante pedido de um clipe.
 function amostra(nome,t){
  const a=acao(nome);if(!a)return false;
  if(fonte.atual&&fonte.atual!==a)fonte.atual.setEffectiveWeight(0);
  a.setEffectiveWeight(1);a.time=Math.max(0,t%a.getClip().duration);
  fonte.atual=a;
  fonte.mixer.update(0);
  fonte.cena.updateMatrixWorld(true);
  return true;
 }

 // Referencia: a rotacao que cada osso do boneco teria no T do pacote, mais
 // o caminho ate o osso mapeado de cima. O rig do jogo tem ossos no meio que
 // o pacote nao tem (Waist, Lumbar, Nape); eles ficam na rotacao de bind e
 // entram como uma correcao fixa. Assim a pose se monta de cima para baixo
 // sem reler matriz de mundo -- que nessa altura do laco ainda e a antiga, e
 // era o que torcia os bracos.
 //
 // Tudo e medido na pose de bind do proprio esqueleto (boneInverses), nunca
 // em coordenadas de mundo. Com matriz de mundo, um boneco parado a 38 m de
 // altura dava escala 42 e jogava o corpo 42 m abaixo do chao; e um boneco
 // virado para um lado deixava a referencia virada junto.
 function prepara(char){
  let r=porBoneco.get(char);if(r)return r;
  const raiz=char.group||char.model;
  const por=new Map();raiz.traverse(o=>{if(o.isBone)por.set(o.name,o);});
  let sk=null;raiz.traverse(o=>{if(!sk&&o.isSkinnedMesh&&o.skeleton?.boneInverses?.length)sk=o.skeleton;});
  const bindM4=new Map();
  if(sk)sk.bones.forEach((b,i)=>bindM4.set(b,new T.Matrix4().copy(sk.boneInverses[i]).invert()));
  else raiz.updateMatrixWorld(true);
  const comoEstava=o=>bindM4.get(o)||o.matrixWorld;
  const giroDe=o=>{comoEstava(o).decompose(va,qa,vb);return qa.clone();};
  const lugarDe=o=>{comoEstava(o).decompose(va,qa,vb);return va.clone();};

  const ref=new Map(),bindQ=new Map(),anc=new Map(),corr=new Map(),paiQ=new Map();
  const mapeado=new Map();
  for(const k of ORDEM){const o=por.get('Operator_'+PARA[k]);if(o)mapeado.set(o,k);}
  for(const k of ORDEM){
   const o=por.get('Operator_'+PARA[k]);if(!o)continue;
   const bind=giroDe(o);bindQ.set(k,bind);
   const dOrig=fonte.bindDir.get(k);
   const gira=new T.Quaternion();
   const f=FILHO[k],alvo=f&&por.get('Operator_'+PARA[f]);
   if(dOrig&&alvo){
    const d=lugarDe(alvo).sub(lugarDe(o));
    if(d.lengthSq()>1e-8)gira.setFromUnitVectors(d.normalize(),dOrig);
   }
   ref.set(k,gira.multiply(bind));
  }
  for(const k of ORDEM){
   const o=por.get('Operator_'+PARA[k]);if(!o)continue;
   let p=o.parent,sobe=null;
   while(p){if(mapeado.has(p)){sobe=mapeado.get(p);break;}p=p.parent;}
   anc.set(k,sobe);
   if(sobe)corr.set(k,bindQ.get(sobe).clone().invert().multiply(giroDe(o.parent)));
   else paiQ.set(k,bindM4.has(o.parent)?giroDe(o.parent):new T.Quaternion());
  }
  const pelvis=por.get('Operator_Pelvis');
  // Altura do quadril no bind, medida do chao do boneco e nao do mundo.
  const hQuadril=pelvis?lugarDe(pelvis).y:fonte.pelvisY;
  r={por,ref,anc,corr,paiQ,escala:hQuadril/fonte.pelvisY,
     pelvisLocal:pelvis?pelvis.position.clone():new T.Vector3()};
  porBoneco.set(char,r);return r;
 }

 /* Poe char na pose do clipe. peso 1 = so o clipe; menos que 1 mistura com a
    pose que o procedural ja deixou, para a troca nao dar solavanco. */
 function pose(char,nome,t,peso=1,{raiz=true,partes='tudo'}={}){
  if(!fonte||!char||!(char.group||char.model))return false;
  if(!amostra(nome,t))return false;
  const r=prepara(char);
  const raizO=char.group||char.model;
  const soPernas=partes==='pernas';
  // Com meio corpo vindo do clipe, o pai de cima pode ser um osso que o
  // procedural acabou de mexer. Le a rotacao dele do proprio boneco e traz
  // para o espaco de bind, que e onde as contas daqui vivem.
  const qRaizInv=new T.Quaternion();
  if(soPernas){raizO.updateMatrixWorld(true);raizO.getWorldQuaternion(qRaizInv);qRaizInv.invert();}
  const mundo=new Map();
  for(const k of ORDEM){
   if(soPernas&&!PERNAS.has(k))continue;
   const alvo=r.por.get('Operator_'+PARA[k]),origem=fonte.ossos.get(k);
   if(!alvo||!origem)continue;
   // Rdestino_mundo = Rpacote_mundo * Bpacote^-1 * Ref
   origem.matrixWorld.decompose(va,qa,vb);
   qb.copy(fonte.bindMundo.get(k)).invert();
   qc.copy(qa).multiply(qb).multiply(r.ref.get(k));
   mundo.set(k,qc.clone());
   // mundo -> local, pela rotacao do pai que ja foi calculada agora
   const sobe=r.anc.get(k);
   if(sobe&&mundo.has(sobe))qb.copy(mundo.get(sobe)).multiply(r.corr.get(k));
   else if(sobe){
    r.por.get('Operator_'+PARA[sobe]).getWorldQuaternion(qb);
    qb.premultiply(qRaizInv).multiply(r.corr.get(k));
   }else qb.copy(r.paiQ.get(k)||qb.identity());
   qc.premultiply(qb.invert());
   if(peso>=1)alvo.quaternion.copy(qc);
   else alvo.quaternion.slerp(qc,peso);
  }
  // Sobe e desce do quadril, na escala do boneco.
  if(raiz&&!soPernas){
   const pelvis=r.por.get('Operator_Pelvis'),oP=fonte.ossos.get('pelvis');
   if(pelvis&&oP){
    const dy=(posDe(oP).y-fonte.pelvisY)*r.escala;
    const y=r.pelvisLocal.y+dy;
    pelvis.position.y=peso>=1?y:pelvis.position.y+(y-pelvis.position.y)*peso;
   }
  }
  char.updateTwists?.();
  return true;
 }

 const tem=nome=>!!(fonte&&fonte.clipes.has(nome));
 const lista=()=>fonte?[...fonte.clipes.keys()]:[];
 const duracao=nome=>fonte?.clipes.get(nome)?.duration||0;
 return {load,pose,tem,lista,duracao,PARA,get pronto(){return !!fonte;}};
})();
window.OperatorAnim=OperatorAnim;
