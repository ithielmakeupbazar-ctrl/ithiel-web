
(()=>{
 const root=document.getElementById('header-promo');
 const viewport=document.getElementById('header-promo-viewport');
 const dotsHost=document.getElementById('header-promo-dots');
 if(!root||!viewport||!dotsHost)return;
 const API=(location.hostname==='127.0.0.1'||location.hostname==='localhost'?'http://127.0.0.1:8180/api/latest-products':'https://bfuexiblfuqwykktltrp.supabase.co/functions/v1/web-catalog')+'?view=home&limit=6';
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let products=[],slides=[],dots=[],active=0,timer=null,hoverPaused=root.matches(':hover'),focusPaused=root.contains(document.activeElement);
 const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const imageUrl=value=>{
  try{
   const url=new URL(String(value||''));
   return url.protocol==='https:'&&url.hostname==='bfuexiblfuqwykktltrp.supabase.co'?url.href:'';
  }catch(_error){return '';}
 };
 const money=value=>{
  const amount=Number(value);
  return Number.isFinite(amount)&&amount>0?'$'+Math.round(amount).toLocaleString('es-AR'):'Consultar';
 };
 const show=index=>{
  if(!slides.length)return;
  active=(index+slides.length)%slides.length;
  slides.forEach((slide,i)=>{
   const selected=i===active;
   slide.classList.toggle('is-active',selected);
   slide.setAttribute('aria-hidden',String(!selected));
   slide.inert=!selected;
  });
  dots.forEach((dot,i)=>{
   const selected=i===active;
   dot.classList.toggle('is-active',selected);
   dot.setAttribute('aria-pressed',String(selected));
  });
 };
 const stop=()=>{if(timer){clearTimeout(timer);timer=null;}};
 const updateTimer=()=>{
  stop();
  if(!reduced&&!hoverPaused&&!focusPaused&&slides.length>1&&!document.hidden){
   timer=setTimeout(()=>{if(!root.matches(':hover')&&!root.contains(document.activeElement)&&!document.hidden){show(active+1);}updateTimer();},8500);
  }
 };
 const manual=index=>{show(index);updateTimer();};
 const empty=message=>{
  root.classList.add('is-empty');
  viewport.innerHTML='<div class="header-promo-empty"><span class="header-promo-label">NOVEDADES</span><strong>Últimos ingresos</strong><span>'+escapeHtml(message)+'</span><a href="/">Ver catálogo completo</a></div>';
  dotsHost.replaceChildren();
  slides=[];dots=[];
  stop();
 };
 const render=()=>{
  if(!products.length){empty('Todavía no hay productos publicados con fotografía y ambos precios.');return;}
  root.classList.remove('is-empty');
  viewport.innerHTML=products.map((product,index)=>{
   const title=escapeHtml(product.title);
   const category=escapeHtml(product.category||'Novedad');
   const image=escapeHtml(imageUrl(product.image));
   const href=location.pathname+'?producto='+encodeURIComponent(product.id);
   return '<article class="header-promo-slide'+(index===0?' is-active':'')+'" data-promo-slide="'+index+'" aria-hidden="'+(index!==0)+'">'+
    '<div class="header-promo-photo"><img src="'+image+'" alt="'+escapeHtml('Foto de '+product.title)+'" '+(index===0?'fetchpriority="high"':'loading="eager"')+'></div>'+
    '<div class="header-promo-copy">'+
     '<div class="header-promo-overline"><span class="header-promo-label">ÚLTIMOS INGRESOS</span><span class="header-promo-category">'+category+'</span></div>'+
     '<h2 class="header-promo-title">'+title+'</h2>'+
     '<div class="header-promo-prices">'+
      '<div class="header-promo-price"><span>Minorista</span><strong>'+money(product.price)+'</strong></div>'+
      '<div class="header-promo-price"><span>Mayorista</span><strong>'+money(product.wholesalePrice)+'</strong></div>'+
     '</div>'+
     '<a class="header-promo-cta" href="'+href+'">Ver producto <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></a>'+
    '</div></article>';
  }).join('');
  dotsHost.innerHTML=products.map((product,index)=>'<button type="button" '+(index===0?'class="is-active" ':'')+'data-promo-go="'+index+'" aria-label="Mostrar '+escapeHtml(product.title)+'" aria-pressed="'+(index===0)+'"></button>').join('');
  slides=[...viewport.querySelectorAll('[data-promo-slide]')];
  dots=[...dotsHost.querySelectorAll('[data-promo-go]')];
  active=0;
  slides.forEach(slide=>{
   const image=slide.querySelector('img');
   image?.addEventListener('error',()=>slide.querySelector('.header-promo-photo')?.classList.add('image-error'),{once:true});
  });
  dots.forEach(dot=>dot.addEventListener('click',()=>manual(Number(dot.dataset.promoGo))));
  show(0);
  updateTimer();
 };
 root.querySelector('[data-promo-prev]')?.addEventListener('click',()=>manual(active-1));
 root.querySelector('[data-promo-next]')?.addEventListener('click',()=>manual(active+1));
 root.addEventListener('mouseenter',()=>{hoverPaused=true;updateTimer();});
 root.addEventListener('mouseleave',()=>{hoverPaused=false;updateTimer();});
 root.addEventListener('focusin',()=>{focusPaused=true;updateTimer();});
 root.addEventListener('focusout',event=>{
  if(!root.contains(event.relatedTarget)){focusPaused=false;updateTimer();}
 });
 root.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'){event.preventDefault();manual(active-1);}
  if(event.key==='ArrowRight'){event.preventDefault();manual(active+1);}
 });
 document.addEventListener('visibilitychange',updateTimer);
 (async()=>{
  try{
   const response=await fetch(API,{cache:'no-store'});
   if(!response.ok)throw new Error('Catalog response '+response.status);
   const payload=await response.json();
   const source=Array.isArray(payload.products)?payload.products:[];
   products=source.filter(product=>
    product&&product.id&&String(product.title||'').trim()&&imageUrl(product.image)&&
    Number(product.price)>0&&Number(product.wholesalePrice)>0
   ).slice(0,4);
   render();
  }catch(error){
   console.error('ITHIEL latest products:',error);
   empty('No pudimos cargar las novedades en este momento.');
  }
 })();
})();


(()=>{
 const form=document.getElementById('smart-search-form');
 const input=document.getElementById('smart-search-input');
 const panel=document.getElementById('smart-search-results');
 const hint=document.getElementById('smart-search-hint');
 if(!form||!input||!panel)return;
 const endpoint=location.hostname==='127.0.0.1'||location.hostname==='localhost'?'http://127.0.0.1:8180/api/latest-products':'https://bfuexiblfuqwykktltrp.supabase.co/functions/v1/web-catalog';
 let timer=null,request=0;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=value=>{const n=Number(value);return n>0?'$'+Math.round(n).toLocaleString('es-AR'):'Consultar'};
 const hide=()=>{request++;clearTimeout(timer);panel.hidden=true;panel.innerHTML='';input.setAttribute('aria-expanded','false');};
 const render=items=>{
  if(!items.length){panel.innerHTML='<div class="smart-result-empty">No encontramos coincidencias. Probá con otra marca, nombre o código.</div>';panel.hidden=false;input.setAttribute('aria-expanded','true');return;}
  panel.innerHTML=items.slice(0,7).map(item=>{
   const image=String(item.image||'');
   let safeImage='assets/ithiel-approved/ithiel-lotus.svg';
   try{const imageUrl=new URL(image);if(imageUrl.protocol==='https:'&&imageUrl.hostname==='bfuexiblfuqwykktltrp.supabase.co')safeImage=imageUrl.href;}catch(_error){}
   return '<a class="smart-result" role="option" href="/?producto='+encodeURIComponent(item.id)+'">'+
    '<img src="'+esc(safeImage)+'" alt="" loading="lazy">'+
    '<span class="smart-result-copy"><strong>'+esc(item.title)+'</strong><small>'+esc(item.category||'Catálogo')+' · '+esc(item.sku||'')+'</small></span>'+
    '<span class="smart-result-price">'+(matchMedia('(min-width:901px)').matches?'<span class="polish-price-line"><small>Minorista</small>'+money(item.price)+'</span><span class="polish-price-line"><small>Mayorista</small>'+money(item.wholesalePrice)+'</span>':money(item.price))+'</span></a>';
  }).join('');
  panel.hidden=false;input.setAttribute('aria-expanded','true');
 };
 const search=async()=>{
  const term=input.value.trim();
  if(term.length<2){request++;hide();hint.textContent='Escribí al menos 2 caracteres para buscar en el catálogo.';return;}
  const id=++request;
  hint.textContent='Buscando en el catálogo…';
  try{
   const url=endpoint+'?search='+encodeURIComponent(term)+'&limit=7';
   const response=await fetch(url,{cache:'no-store'});
   if(!response.ok)throw new Error('HTTP '+response.status);
   const payload=await response.json();
   if(id!==request)return;
   const items=Array.isArray(payload.products)?payload.products:[];
   render(items);
   hint.textContent=items.length?items.length+' resultado(s) · buscá por nombre, marca, código o descripción.':'Sin resultados para «'+term+'».';
  }catch(error){
   if(id!==request)return;
   panel.innerHTML='<div class="smart-result-empty">No se pudo consultar el catálogo. Probá nuevamente.</div>';
   panel.hidden=false;input.setAttribute('aria-expanded','true');hint.textContent='Buscador temporalmente no disponible.';
   console.error('ITHIEL smart search:',error);
  }
 };
 input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(search,220)});
 form.addEventListener('submit',event=>{event.preventDefault();clearTimeout(timer);const term=input.value.trim();if(!term)return;request++;hide();const original=document.querySelector('#header-search-input');if(original){original.value=term;document.querySelector('#header-search-form').requestSubmit();}});
 document.addEventListener('click',event=>{if(!form.contains(event.target))hide()});
 input.addEventListener('keydown',event=>{
  if(event.key==='Escape'){hide();input.blur();}
  if(event.key==='ArrowDown'&&!panel.hidden){event.preventDefault();panel.querySelector('a')?.focus();}
 });
 input.addEventListener('focus',()=>{if(input.value.trim().length>=2)search()});
})();


document.addEventListener('keydown',event=>{
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
  event.preventDefault();
  const input=document.getElementById('smart-search-input');
  input?.focus();
  input?.select();
 }
});


document.querySelectorAll('.benefit-tip').forEach(item=>{
 item.addEventListener('mouseenter',()=>item.classList.add('is-open'));
 item.addEventListener('mouseleave',()=>item.classList.remove('is-open'));
 item.addEventListener('focus',()=>item.classList.add('is-open'));
 item.addEventListener('blur',()=>item.classList.remove('is-open'));
});

(()=>{
 const host=document.getElementById('ithiel-approved-header');
 host.querySelectorAll('[data-ithiel-trigger]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();document.getElementById(a.dataset.ithielTrigger)?.click()}));
 const gallery=document.getElementById('ithiel-categories');
 const cards=[...gallery.querySelectorAll('[data-card]')],dots=[...gallery.querySelectorAll('[data-dot]')];
 let active=0;
 const select=i=>{active=(i+cards.length)%cards.length;cards.forEach((c,n)=>c.dataset.active=String(n===active));dots.forEach((d,n)=>{d.classList.toggle('active',n===active);d.setAttribute('aria-pressed',String(n===active))});gallery.querySelector('#progress-bar').style.width=((active+1)*25)+'%'};
 cards.forEach((c,i)=>{c.addEventListener('mouseenter',()=>select(i));c.addEventListener('focusin',()=>select(i))});
 dots.forEach((d,i)=>d.addEventListener('click',()=>select(i)));
 gallery.querySelector('#approved-category-prev').addEventListener('click',()=>select(active-1));
 gallery.querySelector('#approved-category-next').addEventListener('click',()=>select(active+1));
 select(0);
})();
