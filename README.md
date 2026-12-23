# Calicatas V2 (prueba)

Versión de prueba de la app de terreno para registrar calicatas. No reemplaza a la app vigente.

- **No envía datos al Sheet.** La constante `SU` de `index.html` está vacía; ahí irá el Apps Script de un Sheet de prueba.
- Guarda en el teléfono (IndexedDB `calicatas_v2`; cola de envíos `cola_v2`), aparte de la app vigente. Abre sin señal gracias a `sw.js`.
- Se suben todos los archivos juntos, sin compilación. En cada versión hay que cambiar `VERSION` en `sw.js` y `APP_VERSION` en `index.html`.
- `porchet.js`: ensayo de infiltración Porchet, guardado en cada proyecto. Todavía no tiene destino en el Sheet.
- `mapa.js`: ajuste de posiciones en el mapa y exportación a KMZ. `CLAVE_MAPA` es la clave pública de ArcGIS Location Platform, limitada a `ingecivilpabloulloa-spec.github.io` y a mapas base; vence el 23-12-2027. Si falla, se usa OpenStreetMap. Incluye Leaflet 1.9.4 (BSD-2).
- `guia.js`: qué datos del horizonte se piden y cuáles son opcionales, el plegado y las marcas en rojo. No bloquea el guardado.
- Validación (`geoc_comun.js`): no se guarda si los horizontes no parten en 0.00 m, dejan huecos o se superponen. La diferencia con la profundidad total solo se avisa. El nivel freático vacío ya no se envía como «No detectado»: hay que marcarlo.
