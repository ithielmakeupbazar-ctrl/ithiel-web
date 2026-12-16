# Ithiel · Rediseño 15/12/2026

Rama de integración: no reemplaza la tienda pública.

## Portal

Desde la raíz, ejecutar en terminales separadas: `node scripts/local-catalog-proxy.mjs` y `python -m http.server 8177 --bind 127.0.0.1`. Abrir http://127.0.0.1:8177/. La raíz local redirige a mobile-ig-preview.html, que adapta escritorio y móvil; conserva el bloqueo de pedidos reales. La cuenta móvil se abre desde su barra inferior.

## Administración

Desde design-lab-8178, ejecutar `python -m http.server 8178 --bind 127.0.0.1`. Abrir http://127.0.0.1:8178/. Hybrid (v=7) es el diseño aprobado; el módulo de productos es demostrativo y no escribe en Supabase. admin.html sigue operativo y sin reemplazar.

## Validación y pendientes

- Pruebas unitarias: `node tests/catalog-variants.test.cjs` y `node tests/catalog-quantity-preview.test.cjs`.
- Pruebas locales de layout realizadas en escritorio y móvil, Dark/Light, ficha, cantidades, guía, footer, cuenta (estados de ejemplo), Hybrid y edición demostrativa de productos.
- Antes de publicar: conectar los módulos administrativos reales, probar autenticación y checkout de punta a punta, revisar stock de variantes, sincronización de datos de contacto y rutas de autenticación; retirar los bloqueos de prueba solo en la integración productiva validada.
- Las migraciones mayoristas ya aplicadas se conservan en Git; no ejecutar de nuevo manualmente sobre la base activa.
- No se incluyen backups, capturas, archivos temporales de Supabase ni credenciales privadas.
