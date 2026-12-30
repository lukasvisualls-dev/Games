/* Integrated with the wardrobe renderer and the same validated loadout as the match. */
const FortzoneEditor=(()=>{
 function mount(pref,preview,commit){
  const root=document.createElement('details');
  root.id='fzEditor';root.className='fz-clothes';
  root.innerHTML=`<summary>ROSTO E CORPO</summary>
   <div class="fzEditorInner">
    <nav aria-label="Enquadramento"></nav>
    <div class="fzMorphs"></div>
    <div class="fzEditTools"></div>
    <small aria-live="polite"></small>
    <button type="button" data-save-shape>Salvar aparência</button>
   </div>`;
  document.getElementById('characterChoices').after(root);
  const style=document.createElement('style');
  style.textContent=`#fzEditor{margin:12px 0;border:1px solid #344d5a;border-radius:8px;background:#0d1c26}
   #fzEditor summary{padding:12px;cursor:pointer;color:#99e1ec;font-weight:800}
   .fzEditorInner{display:grid;gap:10px;padding:0 12px 12px}
   #fzEditor nav,.fzEditTools{display:flex;flex-wrap:wrap;gap:5px}
   #fzEditor button{background:#1f3544;color:#e5f2f6;border:1px solid #456674;border-radius:5px;min-width:0;font:700 12px system-ui;padding:8px;cursor:pointer}
   #fzEditor button:disabled{opacity:.44;cursor:default}
   #fzEditor button[aria-pressed=true],#fzEditor button[data-save-shape]{color:#07171c;background:#6be4e9}
   #fzEditor .fzMorphs label{display:grid;grid-template-columns:100px 1fr 34px;gap:7px;align-items:center;min-height:31px;color:#def0f5;font:500 12px system-ui}
   #fzEditor input[type=range]{width:100%;min-width:0;accent-color:#53d6e6}
   #fzEditor output{text-align:right;font-variant-numeric:tabular-nums}
   #fzEditor small{color:#b1ccd6;font-size:12px}`;
  root.append(style);
  const rows=root.querySelector('.fzMorphs'),nav=root.querySelector('nav'),tools=root.querySelector('.fzEditTools'),note=root.querySelector('small');
  let mode='face',draft='',history=[],future=[],raf=0;
  const button=(parent,label,onClick)=>{
   const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=onClick;parent.append(b);return b;
  };
  const present=()=>{
   undo.disabled=!history.length;redo.disabled=!future.length;
   note.textContent=draft===(pref.appearance||'')?'Arraste o personagem para girar.':'Prévia ativa. Salve para usar na partida.';
   if(!raf)raf=requestAnimationFrame(()=>{raf=0;preview(root.open?draft:pref.appearance);});
  };
  const change=next=>{
   if(next===draft)return;
   history.push(draft);if(history.length>40)history.shift();future=[];
   draft=next;refresh();
  };
  const tabs=['face','body'].map(key=>button(nav,FZ_TRAITS[key][0],()=>{mode=key;refresh();}));
  const undo=button(tools,'Desfazer',()=>{if(history.length){future.push(draft);draft=history.pop();refresh();}});
  const redo=button(tools,'Refazer',()=>{if(future.length){history.push(draft);draft=future.pop();refresh();}});
  button(tools,'Sortear',()=>change(fortzoneEncode(Object.fromEntries(FZ_KEYS.map(k=>[k,Math.round(Math.random()*110-55)])))));
  button(tools,'Atlético',()=>change(fortzoneEncode({...fortzoneProfile(draft),chest:65,arm:70,calf:40,shoulder:50,thigh:50,waist:-26})));
  button(tools,'Restaurar',()=>change(''));
  button(tools,'Cancelar',()=>{root.open=false;reset();});
  function refresh(){
   rows.replaceChildren();const group=FZ_TRAITS[mode],values=fortzoneProfile(draft);
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===(mode==='face'?0:1))));
   for(let i=1;i<group.length;i++){
    const k=FZ_KEYS[i-1+(mode==='face'?0:FZ_TRAITS.face.length-1)];
    const label=document.createElement('label'),slider=document.createElement('input'),out=document.createElement('output');
    slider.type='range';slider.min=['beard','freckles'].includes(k)?0:-100;slider.max=100;slider.step=1;
    slider.dataset.trait=k;slider.value=values[k];out.value=slider.value;
    let prior=draft;
    slider.oninput=()=>{
     draft=fortzoneEncode({...fortzoneProfile(draft),[k]:Number(slider.value)});out.value=slider.value;present();
    };
    slider.onchange=()=>{
     if(prior!==draft){history.push(prior);if(history.length>40)history.shift();future=[];prior=draft;present();}
    };
    slider.onfocus=slider.onpointerdown=()=>{prior=draft;};
    label.append(group[i],slider,out);rows.append(label);
   }
   present();
  }
  function reset(){draft=pref.appearance||'';history=[];future=[];refresh();}
  root.ontoggle=()=>{if(root.open){document.getElementById('cosmeticPreview').value='character';document.getElementById('cosmeticPreview').onchange();}reset();};
  root.querySelector('[data-save-shape]').onclick=()=>{pref.appearance=draft;commit();reset();};
  return {reset,active:()=>root.open,profile:()=>root.open?draft:pref.appearance,face:()=>root.open&&mode==='face'};
 }
 return {mount};
})();
