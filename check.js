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
 return [ARMORY.size,n,replaced];
}
