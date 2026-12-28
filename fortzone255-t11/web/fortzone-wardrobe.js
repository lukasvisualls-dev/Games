/* Persistent visual selections. Equipped preview levels are intentionally NOT saved as gameplay equipment. */
const FortzoneWardrobe=(()=>{
 const titles={helmet:'Capacetes',vest:'Coletes',backpack:'Mochilas',shirt:'Blusa',pants:'Calça',gloves:'Luvas',boots:'Botas',hair:'Cabelo'};
 function mount(pref,changed){
  const root=document.getElementById('fortzoneWardrobe'),previewLevels={helmet:0,vest:0,backpack:0};
  let kind='helmet',level=1,linked=false,serial=0,active=false;
  root.innerHTML='<details open class="fz-clothes"><summary>ROUPAS E CABELO</summary><div class="fz-clothing"></div><div class="fz-outfit-actions"><button type="button" data-dress="15">Vestir tudo</button><button type="button" data-dress="0">Roupa íntima</button></div></details><details open class="fz-gear"><summary>COLEÇÕES DE EQUIPAMENTOS</summary><div class="fz-categories" role="group" aria-label="Categoria"></div><div class="fz-levels" role="group" aria-label="Nível"></div><label class="fz-link"><input type="checkbox" id="fzLinkLevels"> Vincular os 3 níveis da categoria</label><div class="fz-filters"><input id="fzSearch" type="search" placeholder="Buscar skin" aria-label="Buscar skin"><select id="fzRarity" aria-label="Raridade"><option value="">Todas</option><option>Comum</option><option>Rara</option><option>Épica</option><option>Lendária</option></select></div><div class="fz-cards" aria-label="Coleções de skins"></div><div class="fz-preview-actions"><button type="button" id="fzOnCharacter">Ver no personagem</button><button type="button" id="fzSolo">Só o item</button><button type="button" id="fzRemove">Remover da prévia</button></div></details>';
  const q=s=>root.querySelector(s),pc=document.getElementById('cosmeticPreview');
  const clothing=q('.fz-clothing');
  function sync(){
   for(const [i,k] of [...FORTZONE_CLOTHES,'hair'].entries()){
    const select=clothing.children[i].querySelector('select'),entry=OperatorKit.get(k,pref[k+'Skin']);
    select.querySelector('[data-field-choice]')?.remove();
    if(entry){const option=new Option(entry.label,entry.id);option.dataset.fieldChoice='';select.add(option);}
    select.value=pref[k+'Skin'];
   }
   outfitSync();renderClothes();
  }
  function outfitSync(){for(const [i,k]of FORTZONE_CLOTHES.entries())q('[data-clothing="'+k+'"]').checked=!!(pref.clothesMask&(1<<i));}
  for(const [i,k]of [...FORTZONE_CLOTHES,'hair'].entries()){
   const row=document.createElement('div');row.className='fz-clothing-row';
   if(k!=='hair'){const cb=document.createElement('input');cb.type='checkbox';cb.dataset.clothing=k;cb.setAttribute('aria-label','Vestir '+titles[k]);cb.onchange=()=>{pref.clothesMask=cb.checked?pref.clothesMask|(1<<i):pref.clothesMask&~(1<<i);pc.value='character';changed();};row.append(cb);}else row.append(document.createElement('span'));
   const label=document.createElement('label');label.textContent=titles[k];const sel=document.createElement('select');sel.setAttribute('aria-label','Skin de '+titles[k]);const rows=k==='hair'?FORTZONE_HAIR:window.FORTZONE_SKINS[k];for(const entry of rows)sel.append(new Option(entry.label,entry.id));sel.value=pref[k+'Skin'];sel.onchange=()=>{pref[k+'Skin']=fortzoneSkin(k,sel.value).id;pc.value='character';changed();renderClothes();};row.append(label,sel);clothing.append(row);
  }
  const outfits=document.createElement('div');outfits.className='fz-outfit-actions fzOutfitSlots';outfits.innerHTML='<label>Conjunto <select aria-label="Conjunto salvo">'+Array.from({length:5},(_,i)=>'<option value="'+i+'">Conjunto '+(i+1)+'</option>').join('')+'</select></label><button type="button" data-save>Salvar visual</button><button type="button" data-load>Restaurar visual</button><small role="status"></small>';root.prepend(outfits);
  const slot=()=>Number(outfits.querySelector('select').value),readSlots=()=>{try{return JSON.parse(localStorage.getItem('fz-outfits-141')||'{}')}catch{return {}}};
  outfits.querySelector('[data-save]').onclick=()=>{const slots=readSlots();slots[slot()]={...fortzoneCosmetics(pref)};try{localStorage.setItem('fz-outfits-141',JSON.stringify(slots));outfits.querySelector('small').textContent='Visual salvo.';}catch{outfits.querySelector('small').textContent='Não foi possível salvar.';}};
  outfits.querySelector('[data-load]').onclick=()=>{const value=readSlots()[slot()];if(!value){outfits.querySelector('small').textContent='Conjunto vazio.';return;}Object.assign(pref,fortzoneCosmetics(value));for(const [i,k] of [...FORTZONE_CLOTHES,'hair'].entries())clothing.children[i].querySelector('select').value=pref[k+'Skin'];outfitSync();pc.value='character';changed();renderClothes();render();outfits.querySelector('small').textContent='Visual restaurado.';};
  const clothesGrid=document.createElement('div');clothesGrid.className='fzClothesGrid';clothing.after(clothesGrid);let clothingKind='shirt';const catNav=document.createElement('div');catNav.className='fzClothesCategories';const wardrobeGrid=document.createElement('div');wardrobeGrid.className='fzClothesLayout';clothing.before(wardrobeGrid);wardrobeGrid.append(catNav,clothesGrid);
  for(const k of [...FORTZONE_CLOTHES,'hair']){const b=document.createElement('button');b.type='button';b.textContent=titles[k];b.dataset.category=k;b.onclick=()=>{clothingKind=k;renderClothes();};catNav.append(b);}
  function renderClothes(){catNav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===clothingKind)));clothesGrid.replaceChildren();const rows=clothingKind==='hair'?FORTZONE_HAIR:window.FORTZONE_SKINS[clothingKind];for(const entry of rows){const b=document.createElement('button');b.type='button';b.className='fzClothesCard';b.setAttribute('aria-pressed',String(pref[clothingKind+'Skin']===entry.id));b.style.setProperty('--skin','#'+entry.colors[0].toString(16).padStart(6,'0'));const shape=document.createElement('span');shape.className='fzClothesShape';shape.dataset.kind=clothingKind;const label=document.createElement('span');label.textContent=entry.label;b.append(shape,label);b.onclick=()=>{pref[clothingKind+'Skin']=entry.id;const index=FORTZONE_CLOTHES.indexOf(clothingKind);if(index>=0)pref.clothesMask|=1<<index;clothing.children[index<0?4:index].querySelector('select').value=entry.id;outfitSync();pc.value='character';changed();renderClothes();};clothesGrid.append(b);}}
  const tactical=document.createElement('button');tactical.type='button';tactical.className='fz-tactical-outfit';tactical.textContent='EQUIPAR CONJUNTO OPERAÇÃO NOTURNA';root.querySelector('.fz-outfit-actions').prepend(tactical);tactical.onclick=()=>{Object.assign(pref,{clothesMask:15,shirtSkin:'tactical',pantsSkin:'tactical',glovesSkin:'tactical',bootsSkin:'tactical'});for(const [i,k] of FORTZONE_CLOTHES.entries())clothing.children[i].querySelector('select').value=pref[k+'Skin'];outfitSync();pc.value='character';changed();renderClothes();};
  const vanguard=document.createElement('button');vanguard.type='button';vanguard.className='fz-vanguard-outfit';vanguard.textContent='EQUIPAR CONJUNTO VANGUARDA FZ';root.querySelector('.fz-outfit-actions').prepend(vanguard);vanguard.onclick=()=>{Object.assign(pref,{clothesMask:15,shirtSkin:'vanguard',pantsSkin:'vanguard',glovesSkin:'vanguard',bootsSkin:'vanguard'});for(const [i,k] of FORTZONE_CLOTHES.entries())clothing.children[i].querySelector('select').value=pref[k+'Skin'];outfitSync();pc.value='character';changed();renderClothes();};
  renderClothes();
  outfitSync();root.querySelectorAll('[data-dress]').forEach(b=>b.onclick=()=>{pref.clothesMask=Number(b.dataset.dress);if(!pref.clothesMask)for(const k of FORTZONE_GEAR_KINDS)previewLevels[k]=0;outfitSync();pc.value='character';changed();});
  const button=(name,handler)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=handler;return b;};
  const categories=q('.fz-categories'),levels=q('.fz-levels');
  for(const k of FORTZONE_GEAR_KINDS){const b=button(titles[k],()=>{kind=k;render();});b.dataset.kind=k;categories.append(b);}
  for(let n=1;n<=3;n++){const b=button('Nível '+n,()=>{level=n;render();});b.dataset.level=n;levels.append(b);}
  q('#fzLinkLevels').onchange=e=>{linked=e.target.checked;if(linked){const selected=fortzoneGearSkin(pref,kind,level);for(let i=1;i<=3;i++)pref[kind+'Skin'+i]=selected;changed();render();}};
  q('#fzSearch').oninput=render;q('#fzRarity').onchange=render;
  q('#fzOnCharacter').onclick=()=>{previewLevels[kind]=level;pc.value='character';changed();};
  q('#fzSolo').onclick=()=>{pc.value='gear:'+kind+':'+level;changed();};
  q('#fzRemove').onclick=()=>{previewLevels[kind]=0;pc.value='character';changed();};
  function render(){
   const rev=++serial,box=q('.fz-cards'),filter=q('#fzSearch').value.trim().toLocaleLowerCase('pt-BR'),rarity=q('#fzRarity').value;
   categories.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
   levels.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.level)===level)));
   box.replaceChildren();
   const rows=window.FORTZONE_GEAR_COLLECTIONS.filter(x=>(!rarity||x.rarity===rarity)&&(!filter||(x.label+' '+x.detail).toLocaleLowerCase('pt-BR').includes(filter)));
   if(!rows.length){box.textContent='Nenhuma skin encontrada.';return;}
   for(const entry of rows){
    const k=kind,n=level,b=button('',()=>{if(linked){for(let i=1;i<=3;i++)pref[k+'Skin'+i]=entry.id;}else pref[k+'Skin'+n]=entry.id;previewLevels[k]=n;if(pc.value.startsWith('gear:'))pc.value='gear:'+k+':'+n;else pc.value='character';changed();render();});
    b.className='fz-skin-card';b.dataset.rarity=entry.rarity;b.dataset.skin=entry.id;b.setAttribute('aria-pressed',String(fortzoneGearSkin(pref,k,n)===entry.id));
    const img=document.createElement('img');img.alt='';img.width=112;img.height=112;const title=document.createElement('strong');title.textContent=entry.label;const sub=document.createElement('small');sub.textContent=entry.rarity;b.append(img,title,sub);box.append(b);
    if(active)requestAnimationFrame(()=>{if(serial!==rev||!active)return;try{img.src=BattleInventoryArt.thumbnail(k,n,entry.id);}catch(e){console.warn('Miniatura de skin',e);}});
   }
  }
  return {sync,previewLevels,setActive(value){if(active===value)return;active=value;if(value)render();else serial++;},render};
 }
 return {mount};
})();

