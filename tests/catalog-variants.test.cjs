const assert = require("node:assert/strict");
const v = require("../scripts/catalog-variants.js");
const red={id:"red",color:"Rojo",size:"M",available:true};
const black={id:"black",color:"Negro",available:false};
const p={hasVariants:true,detailsLoaded:true,variants:[red,black],stock:5};
assert.equal(v.label({}),"Opción");
assert.equal(v.purchaseState({hasVariants:true,variants:[red],stock:5},null).disabled,true);
assert.equal(v.label(red),"Rojo · M");
assert.equal(v.purchaseState({...p,detailsLoaded:false},null).disabled,true);
assert.equal(v.purchaseState(p,null).disabled,true);
assert.equal(v.purchaseState(p,black).disabled,true);
assert.equal(v.purchaseState(p,red).disabled,false);
assert.equal(v.purchaseState({...p,variants:[black]},null).disabled,true);
assert.equal(v.purchaseState({detailsLoaded:true,stock:0},null).disabled,true);
assert.equal(v.purchaseState({detailsLoaded:true,stock:2},null).disabled,false);
assert.equal(v.purchaseState(p,null,true).retry,true);
const fs = require("node:fs");
const html = fs.readFileSync(require("node:path").join(__dirname, "..", "index.html"), "utf8");
assert.match(html, /const detailed=\{\.\.\.normalizeProduct\(payload\.product,0\),detailsLoaded:true\};/);
function node(tag) {
  return {tag,dataset:{},attributes:{},children:[],append(...items){this.children.push(...items);},setAttribute(key,value){this.attributes[key]=value;}};
}
const doc={createElement:node};
const container={ownerDocument:doc,children:[],replaceChildren(){this.children=[];},append(item){this.children.push(item);}};
const pictured={...red,id:"pictured",image:"https://example.test/variant.webp"};
v.render(container,[pictured,black],pictured);
assert.equal(container.children.length,2);
assert.equal(container.children[0].dataset.detailVariant,"pictured");
assert.equal(container.children[0].attributes["aria-pressed"],"true");
assert.equal(container.children[0].children[0].src,pictured.image);
assert.equal(container.children[0].children[1].textContent,"Rojo · M");
assert.equal(container.children[1].disabled,true);
assert.equal(container.children[1].children[0].textContent,"Negro");
console.log("PASS: 19 variant-state, rendering and detail-flow checks");

[executed on device: RECOPC (159032ab-61dd-4cfd-804b-0759fc95d59e)]