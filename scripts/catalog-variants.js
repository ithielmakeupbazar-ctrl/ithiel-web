/* ITHIEL Catalog | Variant selector v2. Pure state helpers + reusable UI. */
(function (root) {
  "use strict";
  const list = product => Array.isArray(product?.variants) ? product.variants : [];
  const label = v => [v.color, v.size].filter(Boolean).join(" · ") || v.name || v.title || "Opción";
  const available = v => v && v.available !== false;
  const requires = p => Boolean(p?.hasVariants || list(p).length);
  function purchaseState(product, selected, failed = false) {
    if (failed) return {disabled: false, text: "Reintentar", retry: true};
    if (!product?.detailsLoaded) return {disabled: true, text: "Cargando opciones…"};
    if (requires(product)) {
      if (!list(product).some(available)) return {disabled:true,text:"Sin opciones disponibles"};
      if (!selected || !list(product).some(v => v.id === selected.id && available(v))) return {disabled:true,text:"Elegí una opción"};
    } else if (product.available === false || Number(product.stock) === 0) return {disabled:true,text:"Sin stock"};
    return {disabled:false,text:"Agregar a Mi pedido"};
  }
  function render(container, variants, selected) {
    container.replaceChildren();
    const doc = container.ownerDocument;
    variants.forEach((v, i) => {
      const button = doc.createElement("button");
      button.type = "button";
      button.className = "ithiel-variant";
      button.dataset.detailVariant = v.id;
      button.disabled = !available(v);
      button.setAttribute("aria-pressed", String(selected?.id === v.id));
      if (v.image) {
        const img = doc.createElement("img");
        img.src = v.image;
        img.alt = "";
        img.loading = "lazy";
        button.append(img);
      }
      const text = doc.createElement("span");
      text.className = "ithiel-variant-name";
      text.textContent = label(v) === "Opción" ? "Opción " + (i+1) : label(v);
      const stock = doc.createElement("small");
      stock.textContent = available(v) ? "Disponible" : "Agotado";
      button.append(text, stock);
      container.append(button);
    });
  }
  const api = {list,label,available,requires,purchaseState,render};
  if(typeof module !== "undefined") module.exports = api;
  else root.IthielVariants = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

[executed on device: RECOPC (159032ab-61dd-4cfd-804b-0759fc95d59e)]