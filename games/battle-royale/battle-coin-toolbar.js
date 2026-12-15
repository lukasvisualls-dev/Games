// Presentation-only adapter for the installed JARVIS N bridge.
// The original node remains the single source of the per-match count.
(() => {
 let dock=null, hostDoc=null, hostFrame=null, observer=null, source=null, timer=0;
 function removeDock(){dock?.remove();dock=null;}
 function fallback(el){
  removeDock();
  Object.assign(el.style,{visibility:'visible',bottom:'auto',left:'auto',top:'8px',right:'8px',maxWidth:'min(240px, 45vw)',whiteSpace:'normal'});
 }
 function cleanup(){
  clearInterval(timer);observer?.disconnect();removeDock();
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
  if(!source){removeDock();return;}
  const host=locate();
  if(!host){fallback(source);return;}
  if(hostDoc!==host.doc||hostFrame!==host.frame){
   observer?.disconnect();removeDock();hostDoc=host.doc;hostFrame=host.frame;
   observer=new hostDoc.defaultView.MutationObserver(()=>{if(!hostFrame.isConnected)cleanup();});
   observer.observe(hostDoc.body,{childList:true,subtree:true});
  }
  if(!dock||!dock.isConnected){
   dock=hostDoc.createElement('span');dock.dataset.battleCoinDock='';
   dock.setAttribute('role','status');dock.setAttribute('aria-label','Moedas N coletadas nesta partida');
   dock.style.cssText='position:fixed;z-index:3;box-sizing:border-box;pointer-events:none;white-space:nowrap;border:1px solid #edc64b70;border-radius:9px;background:#070b12;color:#ffda68;padding:7px 11px;font:600 12px system-ui;visibility:hidden';
   host.frame.parentElement.append(dock);
  }
  const text=source.textContent.trim();if(dock.textContent!==text)dock.textContent=text;
  const buttonRect=host.button.getBoundingClientRect(),barRect=host.toolbar.getBoundingClientRect(),size=dock.getBoundingClientRect();
  const occupied=Math.max(barRect.left,...Array.from(host.toolbar.children).filter(el=>el!==host.button&&el.getBoundingClientRect().right<=buttonRect.left+.5).map(el=>el.getBoundingClientRect().right));
  const left=buttonRect.left-size.width-12,top=buttonRect.top+(buttonRect.height-size.height)/2;
  // On compact windows do not cover the balance or any existing controls.
  if(!buttonRect.width||left<occupied+8||top<barRect.top||top+size.height>barRect.bottom){fallback(source);return;}
  dock.style.left=left+'px';dock.style.top=top+'px';dock.style.visibility='visible';
  source.style.visibility='hidden';
 }
 timer=setInterval(layout,200);layout();
 window.addEventListener('pagehide',cleanup,{once:true});
 window.addEventListener('resize',layout);
})();
