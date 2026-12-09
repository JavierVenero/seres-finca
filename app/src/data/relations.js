// Relaciones entre pares documentadas en una fuente.
// Solo se incluyen las que tienen fuente verificada. Todo lo demás lo infiere
// el motor a partir de las necesidades (y lo dice), o queda como "sin base".

export const DOCUMENTED = [
  {
    a: 'platanera', b: 'cafeto', effect: 'positiva', source: 'vanasten2011',
    text: 'Café intercalado con platanera: en 152 parcelas de Uganda no bajó la cosecha de café frente al café solo. Estudio en otro clima: obsérvalo en tu parcela.',
  },
  {
    a: 'maiz', b: 'judia', effect: 'positiva', source: 'fonteyne2023',
    text: 'Maíz y judía forman parte de la milpa (maíz–judía–calabaza), un policultivo estudiado en Mesoamérica. La judía puede usar el maíz como soporte.',
  },
  {
    a: 'maiz', b: 'calabacin', effect: 'positiva', source: 'fonteyne2023',
    text: 'Maíz y calabaza forman parte de la milpa; la calabaza cubre el suelo bajo el maíz. Revisión con investigación aún limitada.',
  },
  {
    a: 'judia', b: 'calabacin', effect: 'positiva', source: 'fonteyne2023',
    text: 'Judía y calabaza forman parte de la milpa junto al maíz.',
  },
  ...['aguacatero', 'mango', 'papayo', 'naranjero'].map((tree) => ({
    a: tree, b: 'cafeto', effect: 'positiva', source: 'cabildoGcCafe2022', region: 'canarias',
    text: 'En el valle de Agaete (Gran Canaria) el café crece desde hace más de 150 años a la sombra de aguacates, mangos, papayas y naranjos. Es una práctica local observada, no un ensayo controlado.',
  })),
];

export function documentedBetween(idA, idB) {
  return DOCUMENTED.filter((r) => (r.a === idA && r.b === idB) || (r.a === idB && r.b === idA));
}
