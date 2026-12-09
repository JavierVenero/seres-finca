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
  ufifas: {
    id: 'ufifas',
    short: 'UF/IFAS Extension',
    title: 'University of Florida, IFAS Extension (EDIS): ficha de la especie.',
    region: 'EE. UU. (Florida)',
    note: 'Datos generales de la especie en Florida. No validados para Canarias.',
  },
  cabildoTfAguacate2011: {
    id: 'cabildoTfAguacate2011',
    short: 'Cabildo de Tenerife 2011',
    title: 'Méndez Hernández y Rodríguez Hernández (2011). Manejo de nuevas plantaciones de aguacate. Servicio Técnico de Agricultura, Cabildo de Tenerife.',
    url: 'https://www.agrocabildo.org/publica/publicaciones/subt_386_manejoaguacate.pdf',
    region: 'Canarias (Tenerife)',
  },
  galanMango: {
    id: 'galanMango',
    short: 'Galán Saúco y Fernández Galván',
    title: 'Galán Saúco y Fernández Galván. El cultivo del mango en Canarias. Consejería de Agricultura, Gobierno de Canarias (sin fecha en el documento; sus referencias más recientes son de 1985).',
    url: 'https://www.gobiernodecanarias.org/agricultura/doc/otros/publicaciones/cuadernos/mango.pdf',
    region: 'Canarias',
  },
  iciaMango: {
    id: 'iciaMango',
    short: 'ICIA · El mango en Canarias',
    title: 'ICIA. El mango en Canarias (presentación técnica, sin fecha ni autor en el documento).',
    url: 'https://www.icia.es/icia/download/noticias/MangoCanarias.pdf',
    region: 'Canarias',
  },
  galanPapaya1995: {
    id: 'galanPapaya1995',
    short: 'Rodríguez Pastor et al. 1995',
    title: 'Rodríguez Pastor, Galán Saúco y Espino de Paz (1995, 2.ª ed.). Técnicas de cultivo de la papaya en Canarias. Consejería de Agricultura, Gobierno de Canarias.',
    url: 'https://www.gobiernodecanarias.org/agricultura/doc/otros/publicaciones/cuadernos/PAPAYA.pdf',
    region: 'Canarias',
  },
  mundoRural2016: {
    id: 'mundoRural2016',
    short: 'Mundo Rural de Tenerife 15 (2016)',
    title: 'Mundo Rural de Tenerife n.º 15 (2016). Cultivos subtropicales: nuevas oportunidades. Cabildo de Tenerife.',
    url: 'https://www.agrocabildo.org/publica/Publicaciones/muru_610_mundo%20rural%2015.pdf',
    region: 'Canarias (Tenerife)',
  },
  iciaPlatanera2002: {
    id: 'iciaPlatanera2002',
    short: 'ICIA 2002 · Platanera',
    title: 'Galán Saúco y Cabrera Cabrera. Cultivo bajo invernadero, en Actividades del ICIA en platanera (2002).',
    url: 'https://www.icia.es/icia/download/fruticulturatropical/Actividades%20del%20Icia%20en%20platanera.pdf',
    region: 'Canarias',
  },
  cabildoGcCafe2022: {
    id: 'cabildoGcCafe2022',
    short: 'Cabildo de Gran Canaria 2022',
    title: 'Gran Canaria Me Gusta (Cabildo de Gran Canaria, 2022). Café de Agaete: el tesoro del Valle. Divulgativo, no es un estudio agronómico.',
    url: 'https://cabildo.grancanariamegusta.com/blog/cafe-de-agaete-el-tesoro-del-valle/',
    region: 'Canarias (Gran Canaria)',
  },
};

SOURCES.copernicusDem = {
  id: 'copernicusDem', short: 'Copernicus DEM 90 m (vía Open-Meteo)',
  title: 'Copernicus DEM GLO-90 (2021), modelo digital de elevaciones de 90 m, servido por la API de elevación de Open-Meteo.',
  url: 'https://open-meteo.com/en/docs/elevation-api', region: 'Global',
  note: 'Altitud media de una celda de unos 90 m: en laderas empinadas puede diferir de tu punto exacto.',
};
SOURCES.wikiMedianias = {
  id: 'wikiMedianias', short: 'Wikipedia · Medianías',
  title: 'Wikipedia, «Zona de medianías (Canarias)»: franja entre 600 y 1500 m. Fuente divulgativa.',
  url: 'https://es.wikipedia.org/wiki/Zona_de_median%C3%ADas_(Canarias)', region: 'Canarias',
};
SOURCES.wikiCumbres = {
  id: 'wikiCumbres', short: 'Wikipedia · cumbres',
  title: 'Coordenadas de Teide, Pico de las Nieves, Roque de los Muchachos y Peñas del Chache (Wikipedia, consultadas el 9-12-2026).',
  url: 'https://en.wikipedia.org/wiki/Teide', region: 'Canarias',
};

export const NCSU_BASE = 'https://plants.ces.ncsu.edu/plants/';
