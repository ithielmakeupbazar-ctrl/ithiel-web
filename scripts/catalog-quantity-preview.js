(function(root){
"use strict";
function limit(product,variant,cart=[]){
 if(!product||!product.detailsLoaded)return 0;
 if((product.hasVariants||(product.variants||[]).length)&&!variant)return 0;
 const item=variant||product;
 if(item.available===false)return 0;
 const key=product.id+":"+(variant?.id||"base");
 const used=cart.filter(x=>x.cartKey===key||(x.productId===product.id&&(x.variantId||null)===(variant?.id||null))||(!variant&&x.id===product.id&&!x.variantId)).reduce((n,x)=>n+Math.max(0,Number(x.qty)||0),0);
 if(item.stock===null||item.stock===undefined||item.stock===""||!Number.isFinite(Number(item.stock)))return Math.max(0,1-used);
 return Math.max(0,Math.floor(Number(item.stock))-used);
}
function clamp(value,max){return max>0?Math.min(max,Math.max(1,Math.floor(Number(value)||1))):0}
const api={limit,clamp};if(typeof module!=="undefined")module.exports=api;else root.IthielQuantity=api;
})(typeof globalThis!=="undefined"?globalThis:this);