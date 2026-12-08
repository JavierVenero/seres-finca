# Dónde retomar

Estado: beta usable de punta a punta en móvil (parcela → diseño → plan → agua y energía), con pruebas en verde.
Rama: `beta/finca-viva-sintropica`. `main` y los archivos originales de la raíz no se han tocado.

## Próximos pasos concretos, por orden de valor

1. **Validar datos en Canarias.** Hoy ninguna especie está validada localmente. Buscar fichas del ICIA, Cabildos o
   AgroCabildo para limonero, aguacatero, platanera, cafeto y mango, y rellenar `regions.canarias` (rango de altitud,
   vertiente, notas). Que el motor use esos datos cuando existan y diga «validado en Canarias».
2. **Completar especies clave sin datos**: mango, papayo, guayabo, naranjero, tunera, lavanda. Fuente con URL por
   especie (al consultar NC State, las fichas de mango, papayo, guayabo, naranjo y tunera dieron error y no se pudieron verificar).
3. **Relaciones documentadas**: hoy hay 4. Revisar los materiales de diseño sintrópico de Javier para encontrar
   estudios citables (no copiar textos) y añadirlos a `src/data/relations.js`.
4. **Probar en un móvil real** con una parcela real: arrastrar con el dedo (probado solo con ratón emulado),
   geolocalización real y legibilidad al sol.
5. **Previsión**: probada con respuesta simulada; el entorno de desarrollo bloqueaba Open-Meteo. Probar la llamada real.
6. **Clima para planificar**: descargar y guardar normales por zona (AEMET) para avisar de heladas o calor sin preguntar.
7. **Varias plantas foco**: hoy el plan de tres acciones se calcula para la planta seleccionada.
8. **Fotos** con autoría y licencia (Wikimedia Commons) en la ficha.

## Cómo verificar que nada se rompe

```bash
cd app && npm install && npm run check
```
