import sys
from pathlib import Path
root=Path(sys.argv[1])
def patch(n,*pairs):
 p=root/n
 s=p.read_text()
 for a,b in pairs:
  assert a in s,(n,a)
  s=s.replace(a,b,1)
 p.write_text(s)
patch('index.html',('FORTZONE 3.0.9','FORTZONE 3.0.10'),('<summary>NOVIDADES DO FORTZONE</summary>','<summary>NOVIDADES DO FORTZONE</summary><p>3.0.10 · Sombras locais e névoa de proximidade na Costa Boreal.</p>'))
patch('multiplayer.json',('3.0.9','3.0.10'))
patch('fx300.js',('BoxGeometry(260,14,260)','BoxGeometry(112,14,112)'),('min(length(ray),125.)','min(length(ray),52.)'),('i<8;i++','i<4;i++'),('q===3?8:q===2?4:2','q===3?4:q===2?3:2'),('haze.visible=q>=1&&!limited;',"""const near=p.pos.y-arenaMeshHeight(p.pos.x,p.pos.z)<32&&camera.position.distanceToSquared(p.pos)<56*56;
  haze.visible=q>=1&&!limited&&near&&g.lab?.volume!==false;"""))
patch('fz2-render.js',('float fogFactor=clamp(1.-exp(-pow(fogT*1.30,1.45)*1.7),0.,1.);','''// Approximate the long atmospheric tail without exp/pow at distance.
   float fogFactor;
   if(fogT<.12)fogFactor=1.-exp(-pow(fogT*1.30,1.45)*1.7);
   else {float u310=min(1.,fogT);fogFactor=-.004758+u310*(.58999+u310*(3.83747+u310*(-7.82501+u310*(6.13722-1.81946*u310))));}'''),
 ('const R=quality.shadowRange,size=', '''const local=game.mapId==='costa';
  if(local){
   const h=p.y-arenaMeshHeight(p.x,p.z);
   const high=h>(game.highShadow310?65:80);
   if(high){game.highShadow310=true;sun.shadow.needsUpdate=false;return}
   if(game.highShadow310){game.highShadow310=false;sun.shadow.needsUpdate=true}
   if(game.lab?.shadow===false){sun.shadow.needsUpdate=false;return}
  }
  const R=local?Math.min(42,quality.shadowRange*.62):quality.shadowRange,size='''),
 ('if(++shadowTick%quality.shadowEvery===0)','if(++shadowTick%(local?Math.max(2,quality.shadowEvery):quality.shadowEvery)===0)'))
patch('fortzone-coast.js',('if(d<(265+sphere.radius)**2)cell.shadow=true;', 'if(d<((game.mapId==="costa"?90:265)+sphere.radius)**2)cell.shadow=true;'),('sun.shadow.needsUpdate=true;', 'sun.shadow.needsUpdate=!game.highShadow310&&game.lab?.shadow!==false;'))
patch('game.js',('if(game.lab?.g)Lab308.render(draw308,elapsed);else draw308();','''const sh310=renderer.shadowMap.enabled;
    try{
     if(game.highShadow310)renderer.shadowMap.enabled=false;
     if(game.lab?.g)Lab308.render(draw308,elapsed);else draw308();
    }finally{renderer.shadowMap.enabled=sh310}'''))
