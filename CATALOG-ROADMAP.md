# ITHIEL | Catalog and variants v2

## Scope
Keep the existing catalog, orders, inventory, prices and security model. The public catalog does not expose supplier prices or identifiers. No stock migration is required.

## Architecture
- Supabase web-catalog: paginated product list, detail payload, variant availability, image, SKU and sale prices.
- scripts/catalog-variants.js: reusable selector, purchase-state validation and rendering.
- styles/catalog-variants.css: responsive, keyboard-accessible selection and sold-out states.
- index.html: orchestration, request versioning, detail links, cart and retry behavior.
- producto.html: compatibility route to the real product view, instead of demonstration content.

## Quality gates
- node tests/catalog-variants.test.cjs
- node --check scripts/catalog-variants.js
- Verify product detail API: product with and without variants, unavailable variant, missing product, no cost in public payload.
- Browser QA before further changes: desktop/mobile, selected image and prices, add exact variant once, cart quantity, checkout server validation, reload and share links.
- Never use the old local repository as a deployment source without reconciling Git branches.

## Roadmap
P0: show real variants, prevent base-product purchase bypass, remove duplicate and protect stock.
P1: admin variant editor by color/size/model, safe bulk pricing and images, variant-level stock audit, duplicate review.
P2: supplier reconciliation with dry-run, rollback, private mapping and images, better search and analytics.
P3: regression tests and release checklist for all modules.

## Rollback
Revert the catalog frontend commit, redeploy previous web-catalog source if necessary. The duplicate is recoverable from existing soft-delete trash; no stock or order history was deleted.
