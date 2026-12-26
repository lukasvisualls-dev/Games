()=>{
 if(document.querySelectorAll('#fzWindowBar button').length!==3)throw Error('janela');
 let n=0,replaced=0;
 for(const typeId of ARMORY.keys()){
 const w=makeWeapon(typeId,RARITIES[0]);
 const p=Object.assign(Object.create(Player.prototype),{alive:true,phase:'playing',slots:[w,null,null],refreshHeld(){},dropInventoryItem(v){this.dropped=v}});
 for(const id of opticIDs){
 w.attachments=0;p.slots[2]=makeAttachment(id);
 const apply=(kind,from,to)=>p.inventoryAction({kind,from,to,id});
 if(!!apply('attach',2,0)!==validParts(w,attachmentBit(id)))throw Error(typeId+id);
 if(!w.attachments)continue;
 if(!apply('detach',0)||p.slots[2]?.id!==id||w.attachments)throw Error('detach');
 const other=opticIDs.find(k=>k!==id&&validParts(w,attachmentBit(k)));
 if(other){
 w.attachments=attachmentBit(other);
 if(!apply('attach',2,0)||p.slots[2]?.id!==other||opticID(w.attachments)!==id)throw Error('troca');
 if(!apply('detach',0)||p.dropped.id!==id||p.slots[2].id!==other)throw Error('chão');
 replaced++;
 }
 n++;
 }}
 if(ARMORY.size!==52||n!==203||replaced!==198)throw Error('sem testes');
 let count=0, lenses=0;
 for(const [typeId,t] of ARMORY){
  if(t.baseId==='melee')continue;
  const w=makeWeapon(typeId,RARITIES[0]);
  for(const id of ['', 'dot','holo']){
   w.attachments=id?attachmentBit(id):0;
   if(!validParts(w,w.attachments))continue;
   const model=buildGunMesh(w,'original',true);
   model.updateMatrixWorld(true);
   const b=new THREE.Box3().setFromObject(model);
   const center=FortzoneModels.sightCenter(model,b,w);
   if(!Number.isFinite(center.length()))throw Error('centro '+typeId);
   if(id){
    const lens=model.children.find(o=>o.name==='Vidro'&&o.userData.fzAcessorio);
    if(!lens||!new THREE.Box3().setFromObject(lens).containsPoint(center))throw Error(typeId+' '+id+' lente');
    lenses++;
   }else count++;
  }
 }
 const ak=makeWeapon('akm',RARITIES[0]),m=makeWeapon('fuzil',RARITIES[0]);
 const p=Object.assign(Object.create(Player.prototype),{alive:true,phase:'playing',slots:[null,m,ak],activeSlot:1,refreshHeld(){},hp:50,shield:0,matchStats:{heals:0}});
 if(!p.inventoryAction({kind:'swap',from:2,to:1})||p.slots[1]!==ak||p.slots[2]!==m)throw Error('swap');
 p.energyLeft=10;p.tickHealing(1);if(p.hp!==51)throw Error('regen');
 const panel=document.querySelector('#driverPanel');panel.hidden=false;
 if(getComputedStyle(panel).left==='auto'||!panel.querySelector('#carHp'))throw Error('painel');
 return {weapons:ARMORY.size,n,replaced,count,lenses};
}
