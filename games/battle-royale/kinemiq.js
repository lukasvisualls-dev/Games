// KinemIQ v1 CC0. Samples are joint positions in Y-up millimetres plus ten
// finger flexions. World translation belongs exclusively to the collision solver.
const KinemIQ=(()=>{
 const T=THREE,V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion(),{clamp,lerp,smoothstep:s}=T.MathUtils;
 const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
 let clips;
 function install(bank){
  if(bank.fps!==30||bank.keys.length!==27||Object.keys(bank.clips).length!==39||!bank.clips.Reference_crouch_back)throw Error('Pacote de animação incompatível');
  for(const rows of Object.values(bank.clips)){
   if(rows.length<2||rows.some(r=>r.length!==91||!r.every(Number.isFinite)))throw Error('Amostra inválida');
  }
  clips=bank.clips;
 }
 async function load(){
  const r=await fetch('assets/kiq/motion.gz');
  if(!r.ok)throw Error('Movimentos ausentes');
  const data=await r.arrayBuffer();
  const stream=new Blob([data]).stream();
  install(await new Response(new Uint8Array(data)[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream).json());
 }
 return {load,install,get samples(){return clips}};})();
