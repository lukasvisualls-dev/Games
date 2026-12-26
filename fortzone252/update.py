from pathlib import Path
def get(f):return Path(f).read_text()
def put(f,s):Path(f).write_text(s)
def sub(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
def span(a,b,new):
 global s
 i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
s=get('game.js')
span(' showItemMenu(e,i,it);','let invPointer=',""" if(it.kind==='weapon'){
  const kit=p.quickKit(),gear=p.gearKey(it);
  if(kit.includes(i)){input.slotQueued=kit.indexOf(i);return;}
  const to=gear>=0?kit[gear]:[0,1].includes(p.activeSlot)?p.activeSlot:p.slots.slice(0,2).findIndex(v=>!v);
  if(to>=0)applyInventoryAction({kind:'swap',from:i,to});
 }else if(['helmet','vest'].includes(it.kind))applyInventoryAction({kind:'equipArmor',from:i});
}
""")
sub("put('driverSpeed',speed);","""put('driverSpeed',speed);
  const health=clamp(Math.ceil(vehicle.harvest.hp*100/(vehicle.amphibious?650:250)),0,100);
  document.getElementById('carHp').value=health;
  put('carHpText',health+'%');
  """)
put('game.js',s)
s=get('player.js')
sub('  tickHealing(dt){','''  tickHealing(dt){
    if(this.energyLeft>0&&this.alive&&!this.downed){
      const gain=Math.min(dt,this.energyLeft);
      this.hp=Math.min(100,this.hp+gain);
      this.energyLeft-=gain;
    }''')
sub('this.shield = Math.min(h.item.cap, this.shield + h.item.heal);','''this.shield = Math.min(h.item.cap, this.shield + h.item.heal);
            this.energyLeft=Math.min(30,(this.energyLeft||0)+h.item.heal*.4);''')
put('player.js',s)
s=get('battle-vehicles.js')
sub('if(v.filling&&(throttle||Math.abs(v.speed)>.25||!canFill(v)))v.filling=false;',"""const refuel=!v.airborne&&v.fuel<100&&Math.abs(v.speed)<1.5&&canFill(v);
  if(refuel&&!v.filling)signal(v,'pump');
  v.filling=refuel;""")
span("  if(a==='fill'","  if(a==='horn'",'')
sub("key('fill')+'Interromper · Abastecendo '","'Abastecendo '")
span('   if(v.driver===p&&canFill(v)', '   if(v.driver!==p&&!v.driver)','')
put('battle-vehicles.js',s)
s=get('fleet-controls.js')
for a in ["fill:'KeyR',","fill:'Abastecer / interromper',",",'fill'"]:sub(a,'')
sub('row.append(key,icon,document.createTextNode(choice.slice(split+2)));',"""row.append(key);if(choice.endsWith('Dirigir'))row.append(icon);
   row.append(document.createTextNode(choice.slice(split+2)));""")
put('fleet-controls.js',s)
s=get('index.html')
sub('<small id="driverStatus">','<div id="carHealth">Vida <progress id="carHp" aria-label="Vida do veículo" max="100"></progress><span id="carHpText"></span></div><small id="driverStatus">')
put('index.html',s.replace('2.5.1','2.5.2').replace('FORTZONE 2.5.0','FORTZONE 2.5.2'))
put('campo23.css',get('campo23.css')+"""
#hud #driverPanel:not([hidden]){top:auto!important;left:clamp(10px,2vw,32px)!important;right:auto!important;bottom:clamp(32px,5vh,68px)!important;grid-template-columns:42px 154px;grid-template-rows:40px 22px 22px;width:208px;padding:9px!important;border-radius:9px;background:#061421a8!important;zoom:1!important;transform:none!important}
#hud #driverPanel .driverDial small{display:inline!important;font-size:14px}
#hud #driverPanel #driverSpeed{font-size:36px}
#hud #driverPanel #carHealth,#hud #driverPanel .driverFuel{grid-column:2;display:flex;align-items:center;gap:5px;font:600 12px system-ui}
#hud #driverPanel #driverFuelText{display:inline!important}
#hud #driverPanel :is(#carHp,#driverFuelBar){height:9px;width:88px;accent-color:#63e5a5}
#hud #driverPanel #carHp::-webkit-progress-value{background:#63e5a5}
#hud #driverPanel #driverFuelBar::-webkit-progress-value{background:#ffca65}
#hud #driverPanel .topCar{grid-row:1/4}
#hud #inventory .invAttachmentSlot[data-filled=true]{cursor:pointer}
""")
s=get('fortzone-models.js')
span('function sightCenter(', 'function viewHands(','''function sightCenter(held,box,item){
 const lens=held.children.find(o=>o.name==='Vidro'&&o.userData.fzAcessorio);
 if(lens)return new T.Box3().setFromObject(lens).getCenter(V());
 // Find barrel centre from the muzzle section, then clear the rear housing too.
 const muzzle=held.getObjectByName('FZ_muzzle')?.position;
 const v=V(),body=[];
 held.traverse(o=>{if(o.isMesh&&!o.userData.fzAcessorio&&o.name!=='Pente')body.push(o)});
 function scan(cb){
  for(const o of body){
   const a=o.geometry.attributes.position;
   for(let i=0;i<a.count;i++)cb(v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));
  }
 }
 let end=-Infinity;
 scan(p=>{end=Math.max(end,p.z)});
 let lo=Infinity,hi=-Infinity;
 scan(p=>{if(p.z>=end-.018){lo=Math.min(lo,p.x);hi=Math.max(hi,p.x)}});
 const x=Number.isFinite(lo+hi)?(lo+hi)/2:0;
 const tip=V(x,-Infinity,0);
 scan(p=>{if(Math.abs(p.x-x)<.034&&p.y>tip.y)tip.set(x,p.y,p.z)});
 if(!Number.isFinite(tip.y))tip.set(x,box.max.y,muzzle?.z||0);
 tip.y+=.001;
 return tip;
}
''')
put('fortzone-models.js',s)
import json
m=json.loads(get('multiplayer.json'));m['version']='2.5.2';put('multiplayer.json',json.dumps(m))
