# Finca Viva · beta de diseño sintrópico (nombre de trabajo)

Web móvil en español para quien no sabe de campo: marca su parcela, elige una planta y ve
qué va cerca, qué conviene separar, qué cambia cuando los árboles crecen y qué no hace falta comprar todavía.
Ámbito de datos: Canarias (sin validar aún localmente; la app lo dice).

## Novedades rama `beta/mi-finca-diario`
Mi finca (portada, zonas y nidos con nombre libre, estación, tiempo con aviso), diario rápido «Anotar algo» con fotos, comparar dos fechas, copia de seguridad con fotos, «¿Y si…?» y «Antes». Ver RETOMAR.md.

## Abrirla

Requisitos: Node 20 o superior.

```bash
cd app
npm install
npm run build
npm run preview        # abre http://localhost:4173 (en el móvil: http://IP-de-tu-ordenador:4173, misma wifi)
```

`npm run dev` sirve la versión de desarrollo (sin modo sin conexión: el service worker solo se activa en la compilada).
Para probar sin conexión en el móvil hace falta HTTPS o `localhost`; desde otra IP en la wifi local el navegador no
activa el service worker. Desde el ordenador, `localhost:4173` sí lo activa.

## Pruebas

```bash
npm test               # 37 pruebas unitarias del motor (vitest)
npm run test:e2e       # 13 pruebas de navegador en tamaño móvil (Playwright + Chrome instalado)
npm run check          # todo: unitarias, compilación y navegador
```

Las pruebas de navegador usan el Chrome del sistema (`channel: 'chrome'`). Si no lo tienes: `npx playwright install chrome`.

## Cómo está hecha

- Sin backend, sin cuentas, sin analítica, sin claves. Vanilla JS + Vite. Todo se guarda en `localStorage`.
- `src/data/species.js`: 22 especies con ficha general (NC State Extension o UF/IFAS, enlace por especie) y 35 del
  catálogo anterior (seres-finca) **sin datos**: se pueden colocar, pero el motor responde «no hay base».
- Capa regional `regions.canarias`: notas, ajustes (`override`) y reglas que dependen de vertiente, zona y altitud,
  todas con fuente canaria. Hoy con fuente canaria: aguacatero, mango, papayo, platanera y cafeto. El resto sigue
  sin validar en Canarias y la app lo dice. Fuera de Canarias no se aplica la capa (`src/engine/region.js`).
- `src/data/relations.js`: solo relaciones entre pares con fuente (platanera–cafeto; milpa maíz–judía–calabaza;
  café bajo aguacate, mango, papayo y naranjo en Agaete, práctica local observada).
- `src/engine/`: crecimiento por etapas, luz (sombra a mediodía del solsticio de invierno), viento, heladas,
  recomendación por pares y plan de tres acciones.
- `src/engine/locate.js`: de latitud y longitud a isla, vertiente (por la posición respecto a la cumbre, solo en
  Tenerife y Gran Canaria), altitud (GPS o Copernicus DEM 90 m vía Open-Meteo, con permiso) y zona (medianías
  600–1500 m). Todo estimado, con su origen visible y corregible a mano.
- `src/meteo.js`: previsión de Open-Meteo bajo petición, coordenadas redondeadas a ~1 km, caduca a las 6 h.
- `public/sw.js` + `scripts/gen-sw.mjs`: modo sin conexión (precaché de la app compilada).

## Reglas de datos (no romperlas)

1. Un dato que la fuente no da es `null`, nunca un valor por defecto. El motor lo muestra como «Sin base».
2. Cada consejo es **Documentado** (fuente sobre el par), **Inferido** (comparando fichas) o **Sin base**.
3. Los supuestos propios de la app están en código y en pantalla: años hasta adulto (rápido 4, medio 7, lento 12),
   plantón de 1 m, estrato distinto si una mide ≤ 3/4 de la otra, franja de viento del 25 %, luz indicada vale en 4 m.

## Fuera de esta beta

- Identificación por foto: no hay fuente autorizada sin clave y sin enviar la imagen a un tercero. Hay buscador manual.
  La versión local de SeresFincaViva enviaba fotos a Hugging Face sin aviso: no se ha reutilizado.
- Fotos de plantas: las de Wikimedia del paquete no traen autoría/licencia registrada; se usan iconos hasta tenerla.
- Clima para planificar: se enlaza al atlas de AEMET; no se calcula el clima de la parcela.
- Agua y energía: solo cálculos con supuestos visibles; no se dimensionan placas ni eólica.

## Retomar

Ver `RETOMAR.md`.

## Sin conexión (modo avión)

Tras abrirla una vez con red, funciona sin conexión todo salvo: consultar la altitud del terreno, la previsión
y los enlaces externos (la app lo indica en su sitio). Instalable como app (manifest + iconos PNG; Chrome no da
errores de instalabilidad). Probado con `tests/e2e/offline.spec.js`: recorrido completo con la red cortada.
