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

## Cómo verificar que nada se rompe

```bash
cd app && npm install && npm run check
```
