# Calicatas V2 (prueba)

Versión de prueba de la app de terreno para registrar calicatas. No reemplaza a la app vigente.

- **No envía datos al Sheet.** La constante `SU` de `index.html` está vacía; ahí irá el Apps Script de un Sheet de prueba.
- Guarda en el teléfono (IndexedDB `calicatas_v2`; cola de envíos `cola_v2`), aparte de la app vigente. Abre sin señal gracias a `sw.js`.
- Se suben todos los archivos juntos, sin compilación. En cada versión hay que cambiar `VERSION` en `sw.js` y `APP_VERSION` en `index.html`.
- `porchet.js`: ensayo de infiltración Porchet, guardado en cada proyecto. Todavía no tiene destino en el Sheet.
