// Fuentes citables. Cada consejo de la app apunta a una de estas entradas
// (o declara que es una inferencia de la app o que no hay base).
// "region" indica dónde se generó el dato: no extrapolar en silencio.

export const SOURCES = {
  ncsu: {
    id: 'ncsu',
    short: 'NC State Extension',
    title: 'NC State Extension · Gardener Plant Toolbox (ficha de la especie)',
    region: 'EE. UU. (Carolina del Norte)',
    note: 'Dimensiones, luz, drenaje y ritmo de crecimiento generales. No están validados para Canarias.',
  },
  andrade2020: {
    id: 'andrade2020',
    short: 'Andrade et al. 2020',
    title: 'Andrade, Pasini y Scarano (2020). Syntropy and innovation in agriculture. Current Opinion in Environmental Sustainability, 45.',
    url: 'https://ui.adsabs.harvard.edu/abs/2020COES...45...20A',
    region: 'Método general (origen en Brasil)',
    note: 'Describe el método: estratos, sucesión y cobertura del suelo con biomasa de poda.',
  },
  vanasten2011: {
    id: 'vanasten2011',
    short: 'van Asten et al. 2011',
    title: 'van Asten, Wairegi, Mukasa y Uringi (2011). Agronomic and economic benefits of coffee–banana intercropping in Uganda\'s smallholder farming systems. Agricultural Systems 104(4): 326–334.',
    url: 'https://ideas.repec.org/a/eee/agisys/v104y2011i4p326-334.html',
    region: 'Uganda',
    note: 'Café intercalado con platanera no redujo la cosecha de café frente al monocultivo en 152 parcelas. Contexto distinto de Canarias.',
  },
  fonteyne2023: {
    id: 'fonteyne2023',
    short: 'Fonteyne et al. 2023',
    title: 'Fonteyne et al. (2023). Review of agronomic research on the milpa, the traditional polyculture system of Mesoamerica. Frontiers in Agronomy 5.',
    url: 'https://www.frontiersin.org/articles/10.3389/fagro.2023.1115490',
    region: 'Mesoamérica',
    note: 'Revisión de 61 estudios: el sistema maíz–judía–calabaza puede ser muy productivo; la investigación es aún limitada.',
  },
  solar: {
    id: 'solar',
    short: 'Cálculo solar',
    title: 'Cálculo astronómico estándar: altura del sol a mediodía = 90° − |latitud − declinación| (declinación ±23,44° en los solsticios).',
    region: 'Geometría, válido en cualquier lugar',
    note: 'Aproximación a mediodía; no modela relieve, nubes ni sombras de otras horas.',
  },
  openmeteo: {
    id: 'openmeteo',
    short: 'Open-Meteo',
    title: 'Open-Meteo, API de previsión (datos CC BY 4.0, uso no comercial sin clave).',
    url: 'https://open-meteo.com/en/terms',
    region: 'Global (modelos numéricos)',
    note: 'Previsión de modelo a escala de kilómetros: no ve el microclima de tu parcela.',
  },
  aemetAtlas: {
    id: 'aemetAtlas',
    short: 'AEMET · Atlas climático',
    title: 'AEMET · Atlas climáticos (incluye el de los archipiélagos de Canarias, Madeira y Azores).',
    url: 'https://www.aemet.es/es/serviciosclimaticos/datosclimatologicos/atlas_climatico',
    region: 'Canarias',
    note: 'Normales climatológicas: lo útil para planificar especies, a diferencia de la previsión de esta semana.',
  },
  pvgis: {
    id: 'pvgis',
    short: 'PVGIS (Comisión Europea, JRC)',
    title: 'PVGIS: herramienta gratuita del Centro Común de Investigación de la Comisión Europea para estimar producción solar.',
    url: 'https://re.jrc.ec.europa.eu/pvg_tools/es/',
    region: 'Europa, África y otras zonas',
    note: 'La abres tú; esta app no le envía datos.',
  },
};

export const NCSU_BASE = 'https://plants.ces.ncsu.edu/plants/';
