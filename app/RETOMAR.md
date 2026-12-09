# Dónde retomar

Estado: beta usable de punta a punta en móvil (parcela → diseño → plan → agua y energía), con pruebas en verde.
Rama: `beta/finca-viva-sintropica`. `main` y los archivos originales de la raíz no se han tocado.

## Próximos pasos concretos, por orden de valor

1. **Hecho (9 dic):** capa canaria con fuente local para aguacatero, mango, papayo, platanera y cafeto; vertiente,
   zona y altitud en «Parcela». **Pendiente:** limonero y naranjero (no encontré ficha canaria accesible; el
   «Cítricos para Canarias» del Banco de Datos de Tenerife no se pudo leer), guayabo, tunera.
2. **Hecho (9 dic):** mango, papayo, guayabo, naranjero, tunera, lavanda y tomillo con ficha (UF/IFAS, NC State).
   Naranjero y tunera usan datos de género (Citrus spp., Opuntia spp.): buscar ficha de especie.
   Pendiente: mandarino, almendro, frutales templados, hortalizas y aromáticas del catálogo antiguo.
3. **Relaciones documentadas**: hoy hay 4. Revisar los materiales de diseño sintrópico de Javier para encontrar
   estudios citables (no copiar textos) y añadirlos a `src/data/relations.js`.
4. **Probar en un móvil real** con una parcela real: arrastrar con el dedo (probado solo con ratón emulado),
   geolocalización real y legibilidad al sol.
5. **Previsión**: probada con respuesta simulada; el entorno cloud bloquea Open-Meteo (también desde su navegador).
   Probar la llamada real en un ordenador o móvil propio.
6. **Clima para planificar**: descargar y guardar normales por zona (AEMET) para avisar de heladas o calor sin preguntar.
7. **Varias plantas**: el Plan ya resume el estado de todas; las tres acciones siguen calculándose para la seleccionada.
8. **Fotos** con autoría y licencia (Wikimedia Commons) en la ficha.

## Ubicación (9 dic)
- Hecho: el GPS (alta precisión) alimenta isla, vertiente, altitud y zona; el usuario puede corregir cada valor.
- La ubicación se fija una sola vez por finca (`location.fixedAt`) y se guarda con el diseño; para cambiarla hay que confirmarlo. Otra finca = otro diseño.
- Pendiente: vertiente en La Palma, La Gomera, El Hierro, Lanzarote y Fuerteventura (islas alargadas o cumbres sin
  coordenadas verificadas). Lo correcto sería usar la orientación de la ladera calculada con el DEM (pedir 4–5 puntos
  alrededor) en lugar de la dirección a la cumbre.
- Pendiente: límites costa/medianías por isla y vertiente con fuente técnica (hoy 600–1500 m, fuente divulgativa).
- La llamada real a la API de elevación no se ha podido probar desde aquí (red bloqueada): probarla en un móvil.

## Cómo verificar que nada se rompe

```bash
cd app && npm install && npm run check
```

## Publicación (9 dic)
- Rama `gh-pages`: copia de `main` en la raíz (web antigua) + beta compilada en `/beta/`. Javi debe cambiar la fuente
  de Pages a `gh-pages` / root en Settings → Pages. URL de la beta: https://javiervenero.github.io/seres-finca/beta/
- Para actualizar la beta: `cd app && npm run build`, copiar `dist/` a `beta/` en la rama `gh-pages`, commit y push.
  Si cambia `main`, copiar también sus archivos a la raíz de `gh-pages`.

## Rama `beta/mi-finca-diario` (9 dic, tarde)
Sale de `beta/finca-viva-sintropica`. NO está en gh-pages (Javi pidió no publicar).
- Arranque: abre la última finca en «Mi finca»; la primera vez crea la **Finca de ejemplo** ficticia (`src/example.js`), con la portada `public/ejemplo/cabecera.jpg` (render del proyecto original, reducido).
- Navegación: Mi finca · Diseño · Diario · Plan · Más (Más = Terreno y ubicación, Agua y energía, Mis fincas, Copia de seguridad).
- Fotos: Blob en IndexedDB `fv_media_v1` (`src/photos.js`). En localStorage solo va el texto. Antes de guardar se mira `navigator.storage.estimate`; si no cabe, avisa y no toca lo guardado.
- Diario: `d.journal` (hecho / observado / pendiente), `d.photos` (metadatos), zonas `d.zones`, nidos `d.nests`, `element.nestId/addedAt/removedAt/obs` (`src/journal.js`).
- Observaciones que cambian el consejo: solo las de `OBS_TAGS` (luz y viento). El resto se guarda sin regla.
- ¿Y si…?: clona el diseño; salir de Diseño lo descarta; «Aplicar» crea tareas PENDIENTES (nunca «hecho»).
- Copia completa con fotos en base64: `src/backup.js`.
- Pendiente: probar en iPhone/Safari y Android reales (aquí solo Chrome emulando un Pixel 7; WebKit no está instalado en el entorno); fotos HEIC; deslizador antes/después; ampliar especies con fuentes canarias.
