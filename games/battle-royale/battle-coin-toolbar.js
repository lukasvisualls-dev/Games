// Presentation-only adapter for the installed JARVIS N bridge.
// The original node remains the single source of the per-match count.
(() => {
 let dock=null, hostDoc=null, hostFrame=null, observer=null, source=null, timer=0;
 let compact=null;
 function compactToolbar(host){
  const inWindow=host?.frame.parentElement?.dataset.jarvisGameActive==='battle-royale';
  if(compact&&(!inWindow||compact.parentElement!==host.frame.parentElement)){
   compact.remove();compact=null;
  }
  if(!inWindow||compact)return;
  // Limit this to the active game's viewport. Let tall controls set the height.
  compact=host.doc.createElement('style');
  compact.textContent='[data-jarvis-game-active="battle-royale"]:not([data-game-expanded="true"]) > header.n-playing-toolbar:has(button[aria-label="Tela cheia"]){padding-block:1px!important;height:auto!important;min-height:30px!important;box-sizing:border-box;flex-shrink:0}[data-jarvis-game-active="battle-royale"]>header.n-playing-toolbar:has(button[aria-label="Sair da tela cheia"]){display:none!important}[data-jarvis-game-active="battle-royale"]>header.n-playing-toolbar button{padding-block:3px!important;min-height:24px!important}';
  host.frame.parentElement.append(compact);
 }
 function removeDock(){dock?.remove();dock=null;}
 function fallback(el){
  removeDock();
  Object.assign(el.style,{visibility:'visible',bottom:'auto',left:'auto',top:'8px',right:'8px',maxWidth:'min(240px, 45vw)',whiteSpace:'normal'});
 }
 function cleanup(){
  clearInterval(timer);observer?.disconnect();removeDock();compactToolbar(null);
  window.removeEventListener('resize',layout);
  if(source)source.style.visibility='';
 }
 function locate(){
  try{
   const frame=window.frameElement;
   if(!frame||window.parent===window||window.parent.location.origin!==location.origin)return null;
   const toolbar=frame.parentElement?.querySelector('header.n-playing-toolbar');
   const button=toolbar?.querySelector('button[aria-label="Tela cheia"],button[aria-label="Sair da tela cheia"]');
   if(!button||!toolbar.contains(button))return null;
   return {frame,toolbar,button,doc:frame.ownerDocument};
  }catch{return null;}
 }
 function layout(){
  source=document.querySelector('[data-n-game-hud]');
  const host=locate();
  compactToolbar(host);
  if(!host){removeDock();if(source)source.style.visibility='hidden';return;}
  if(hostDoc!==host.doc||hostFrame!==host.frame){
   observer?.disconnect();removeDock();hostDoc=host.doc;hostFrame=host.frame;
   observer=new hostDoc.defaultView.MutationObserver(()=>{if(!hostFrame.isConnected)cleanup();});
   observer.observe(hostDoc.body,{childList:true,subtree:true});
  }
  removeDock();
  if(source)source.style.visibility='hidden'; // keep the real bridge counter and rewards intact

 }
 timer=setInterval(layout,200);layout();
 window.addEventListener('pagehide',cleanup,{once:true});
 window.addEventListener('resize',layout);
})();
