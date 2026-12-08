# Finca Viva · beta de diseño sintrópico (nombre de trabajo)

Web móvil en español para quien no sabe de campo: marca su parcela, elige una planta y ve
qué va cerca, qué conviene separar, qué cambia cuando los árboles crecen y qué no hace falta comprar todavía.
Ámbito de datos: Canarias (sin validar aún localmente; la app lo dice).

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
npm test               # 22 pruebas unitarias del motor (vitest)
npm run test:e2e       # 9 pruebas de navegador en tamaño móvil (Playwright + Chrome instalado)
npm run check          # todo: unitarias, compilación y navegador
```

Las pruebas de navegador usan el Chrome del sistema (`channel: 'chrome'`). Si no lo tienes: `npx playwright install chrome`.

## Cómo está hecha

- Sin backend, sin cuentas, sin analítica, sin claves. Vanilla JS + Vite. Todo se guarda en `localStorage`.
- `src/data/species.js`: 15 especies con datos de su ficha en NC State Extension (enlace por especie) y 42 del
  catálogo anterior (seres-finca) **sin datos**: se pueden colocar, pero el motor responde «no hay base».
  Cada especie tiene `regions.canarias.validated = false`: preparado para crecer por regiones sin mezclar climas.
- `src/data/relations.js`: solo relaciones entre pares con fuente (platanera–cafeto; milpa maíz–judía–calabaza).
- `src/engine/`: crecimiento por etapas, luz (sombra a mediodía del solsticio de invierno), viento, heladas,
  recomendación por pares y plan de tres acciones.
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
