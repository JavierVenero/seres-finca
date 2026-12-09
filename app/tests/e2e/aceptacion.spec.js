import { test, expect } from '@playwright/test';

async function nuevaParcelaConLimonero(page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Diseñar mi parcela' }).click();
  await page.locator('#pw').fill('12');
  await page.locator('#pw').dispatchEvent('change');
  await page.locator('#pd').fill('10');
  await page.locator('#pd').dispatchEvent('change');
  await page.getByRole('button', { name: '+ Planta' }).click();
  await page.locator('#spSearch').fill('limon');
  await page.locator('[data-act="pickSp"][data-id="limonero"]').click();
  await expect(page.locator('#focusPanel')).toContainText('Limonero');
}

test('desde cero: limonero, recomendación explicada, cambio de condición y hoy vs adulto', async ({ page }) => {
  await nuevaParcelaConLimonero(page);
  await expect(page.locator('#siteVerdict')).toHaveText('Este sitio le conviene');
  const cerca = page.locator('#grp-cerca');
  await expect(cerca).toContainText('Romero');
  await expect(cerca).toContainText('Tomatero');
  // explicación con tipo de evidencia y fuente
  await cerca.locator('[data-act="toggleReason"][data-id="romero"]').click();
  const romero = page.locator('.cand[data-sp="romero"]');
  await expect(romero.locator('.badge.inferida').first()).toBeVisible();
  await expect(romero.locator('a', { hasText: 'NC State Extension' }).first()).toHaveAttribute('href', /ncsu\.edu/);
  // hoy vs adulto
  await expect(page.locator('#grp-mas_tarde')).toContainText('Cafeto');
  await page.getByRole('tab', { name: 'Cuando crezca' }).click();
  await expect(page.locator('#grp-cerca')).toContainText('Cafeto');
  await expect(page.locator('#grp-mas_tarde')).toHaveCount(0);
  await expect(page.locator('.profile')).toContainText(/Limonero ≈4,6 m/);
  await page.getByRole('tab', { name: 'Al plantar' }).click();
  await expect(page.locator('.profile')).toContainText(/Limonero ≈1 m/);
  // cambiar una condición
  await page.locator('#exposure').selectOption('manana');
  await expect(page.locator('#siteVerdict')).toHaveText('Este sitio no le conviene');
  await expect(page.locator('#grp-cerca')).not.toContainText('Tomatero');
  await expect(page.locator('#grp-cerca')).toContainText('Cafeto');
  await page.locator('#exposure').selectOption('auto');
  await expect(page.locator('#siteVerdict')).toHaveText('Este sitio le conviene');
});

test('mover en el plano recalcula: limonero arrastrado a la sombra de un muro', async ({ page }) => {
  await nuevaParcelaConLimonero(page);
  await page.locator('[data-tab="parcela"]').first().click();
  await page.getByRole('button', { name: '+ Sombra' }).click();
  // muro en el centro (6,5) con 2 m de alto y 3 de ancho; limonero también en el centro: lo movemos
  await page.locator('#elH').fill('2.5');
  await page.locator('#elH').dispatchEvent('change');
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Mover al sur' }).click();
  // ahora el muro está en y=2; seleccionamos el limonero arrastrándolo hacia el sur, justo al norte del muro
  const svg = page.locator('#planSvg');
  await svg.scrollIntoViewIfNeeded();
  const lim = svg.locator('g.el-plant').first();
  const box = await lim.boundingBox();
  const svgBox = await svg.boundingBox();
  const pxPerM = svgBox.width / (12 + 2.4);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + pxPerM * 2, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('#focusPanel')).toContainText('Limonero');
  await expect(page.locator('.move span')).not.toContainText('5 m desde el sur');
  await expect(page.locator('#siteVerdict')).toHaveText(/reparos|no le conviene/);
  await expect(page.locator('#sitePanel')).toContainText('sombra');
});

test('guardar, recargar y abrir sin red', async ({ page, context }) => {
  await nuevaParcelaConLimonero(page);
  await page.locator('#designName').fill('Huerta de prueba');
  await page.locator('#designName').dispatchEvent('change');
  await page.locator('#saveBtn').click();
  await expect(page.locator('#saveBtn')).toHaveText('Guardado');
  // el service worker debe estar listo y controlando
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await expect(page.getByRole('button', { name: 'Huerta de prueba', exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Huerta de prueba', exact: true }).click();
  await expect(page.locator('#netState')).toContainText('Sin conexión');
  await expect(page.locator('#actions li')).toHaveCount(3);
  await expect(page.locator('#fichas')).toContainText('Limonero');
  await expect(page.locator('#fichas')).toContainText('3–6,1 m');
  await page.locator('[data-tab="diseno"]').click();
  await expect(page.locator('#grp-cerca')).toContainText('Romero');
  await context.setOffline(false);
});

test('previsión: una caducada no se muestra como vigente; una nueva sí, con lugar y hora', async ({ page }) => {
  const old = Date.now() - 2 * 24 * 3600000;
  await page.goto('/');
  await page.evaluate((old) => {
    const d = {
      schema: 1, id: 'd_test', name: 'Con previsión vieja', isSample: false, createdAt: old, updatedAt: old, savedAt: old,
      region: 'canarias', location: { mode: 'manual', island: 'Gran Canaria', lat: 27.96, lon: -15.6, approx: true },
      frost: 'no', plot: { width: 10, depth: 8 }, windFrom: [], elements: [], focusId: null, stage: 'hoy',
      forecast: { source: 'openmeteo', lat: 27.96, lon: -15.6, placeLabel: 'Gran Canaria', fetchedAt: old,
        days: [{ date: new Date(old).toISOString().slice(0, 10), tmax: 99, tmin: 98, rain: 0, wind: 10, gust: 20, dir: 45 }] },
    };
    localStorage.setItem('fv_designs_v1', JSON.stringify({ d_test: d }));
  }, old);
  await page.reload();
  await page.getByRole('button', { name: 'Con previsión vieja', exact: true }).click();
  await expect(page.locator('#fcState')).toContainText('Previsión caducada');
  await expect(page.locator('#weather table')).toHaveCount(0);
  await expect(page.locator('#weather')).not.toContainText('99°');

  let requested = '';
  await page.route('https://api.open-meteo.com/**', (route) => {
    requested = route.request().url();
    const today = new Date().toISOString().slice(0, 10);
    route.fulfill({ json: { elevation: 400, daily: { time: [today], temperature_2m_max: [24], temperature_2m_min: [16], precipitation_sum: [0.4], wind_speed_10m_max: [30], wind_gusts_10m_max: [55], wind_direction_10m_dominant: [40] } } });
  });
  await page.getByRole('button', { name: 'Actualizar previsión' }).click();
  await expect(page.locator('#fcState')).toContainText('Vigente');
  await expect(page.locator('#weather table')).toContainText('16° / 24°');
  await expect(page.locator('#weather')).toContainText('Gran Canaria');
  await expect(page.locator('#weather')).toContainText('Descargada');
  expect(requested).toContain('latitude=27.96');
});

test('fallo de geolocalización: se puede seguir sin ubicación', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, err) => setTimeout(() => err({ code: 1, message: 'denied' }), 50);
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Diseñar mi parcela' }).click();
  await page.getByRole('button', { name: /Fijar la ubicación con mi móvil/ }).click();
  await expect(page.locator('#geoMsg')).toContainText('No hay ubicación');
  await page.locator('#island').selectOption('Tenerife');
  await expect(page.locator('#locText')).toContainText('Tenerife');
  await page.getByRole('button', { name: '+ Planta' }).click();
  await page.locator('[data-act="pickSp"][data-id="limonero"]').click();
  await expect(page.locator('#siteVerdict')).toBeVisible();
});

test('fuera de Canarias avisa y deja seguir', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Diseñar mi parcela' }).click();
  await page.locator('summary', { hasText: 'Escribir coordenadas' }).click();
  await page.locator('#lat').fill('40.4');
  await page.locator('#lon').fill('-3.7');
  await page.getByRole('button', { name: 'Usar estas coordenadas' }).click();
  await expect(page.locator('#outsideWarn')).toBeVisible();
});

test('dato agronómico desconocido: no inventa', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Diseñar mi parcela' }).click();
  await page.getByRole('button', { name: '+ Planta' }).click();
  await page.locator('#spSearch').fill('Chirimoyo');
  await page.getByRole('button', { name: 'Añadir «Chirimoyo» sin datos' }).click();
  await expect(page.locator('#noBasis')).toContainText('No hay base para recomendar vecinos de chirimoyo');
  await expect(page.locator('#grp-cerca')).toHaveCount(0);
  await page.locator('[data-tab="plan"]').click();
  await expect(page.locator('#actions')).toContainText('consigue sus datos');
  // un ser del catálogo antiguo sin datos tampoco inventa
  await page.locator('[data-tab="parcela"]').click();
  await page.getByRole('button', { name: '+ Planta' }).click();
  await page.locator('#spSearch').fill('almendro');
  await page.locator('[data-act="pickSp"][data-id="almendro"]').click();
  await expect(page.locator('#noBasis')).toBeVisible();
});

test('agua y energía: supuestos visibles, sin dato no hay cifra', async ({ page }) => {
  await nuevaParcelaConLimonero(page);
  await page.locator('[data-tab="energia"]').click();
  await expect(page.locator('#waterOut')).toContainText('Falta un dato');
  await page.locator('#en_roof').fill('40');
  await page.locator('#en_roof').dispatchEvent('change');
  await page.locator('#en_rain').fill('250');
  await page.locator('#en_rain').dispatchEvent('change');
  await expect(page.locator('#waterOut')).toContainText('8 m³ al año');
  await expect(page.locator('#solar')).toContainText('no la calculamos');
  await expect(page.locator('#wind')).toContainText('Previsión de viento ≠ medición');
});

test('ejemplos marcados como ficticios y distintos para el mismo limonero', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Ejemplo A/ }).click();
  await expect(page.locator('.sample-banner')).toContainText('EJEMPLO FICTICIO');
  await expect(page.locator('#siteVerdict')).toHaveText('Este sitio le conviene');
  await page.locator('[data-act="home"]').click();
  await page.getByRole('button', { name: /Ejemplo B/ }).click();
  await expect(page.locator('#siteVerdict')).toHaveText(/reparos/);
  await expect(page.locator('#grp-cerca')).toContainText('Cafeto');
  // propone un sitio mejor y al aceptarlo se recalcula
  await page.getByRole('button', { name: 'Mover limonero a ese sitio' }).click();
  await expect(page.locator('#siteVerdict')).toHaveText('Este sitio le conviene');
});

test('capa canaria: el papayo cambia de veredicto según vertiente y zona', async ({ page }) => {
  await nuevaParcelaConLimonero(page);
  await page.locator('[data-tab="parcela"]').first().click();
  await page.locator('#vertiente').selectOption('norte');
  await page.locator('#zona').selectOption('medianias');
  await page.locator('[data-tab="diseno"]').first().click();
  const pap = page.locator('.cand[data-sp="papayo"]');
  await pap.locator('[data-act="toggleReason"]').click();
  await expect(pap).toContainText('solo la aconseja en invernadero');
  await expect(pap.locator('a', { hasText: 'Rodríguez Pastor' }).first()).toHaveAttribute('href', /gobiernodecanarias/);
  await page.locator('[data-tab="parcela"]').first().click();
  await page.locator('#vertiente').selectOption('sur');
  await page.locator('#zona').selectOption('costa');
  await page.locator('[data-tab="diseno"]').first().click();
  await expect(pap).toBeVisible();
  await expect(pap).not.toContainText('solo la aconseja en invernadero');
});

test('plan con varias plantas muestra el estado de todas', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Ejemplo A/ }).click();
  await page.locator('[data-tab="plan"]').click();
  await expect(page.locator('#allPlants')).toContainText('Limonero');
  await expect(page.locator('#allPlants')).toContainText('Olivo');
});

test('ubicación del móvil: deduce isla, vertiente, altitud y zona, y todo se puede corregir', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 28.42, longitude: -16.55, accuracy: 8 });
  let asked = '';
  await page.route('https://api.open-meteo.com/v1/elevation**', (route) => { asked = route.request().url(); route.fulfill({ json: { elevation: [720.0] } }); });
  await page.goto('/');
  await page.getByRole('button', { name: 'Diseñar mi parcela' }).click();
  await page.getByRole('button', { name: /Fijar la ubicación con mi móvil/ }).click();
  await expect(page.locator('#geoMsg')).toContainText('±8 m');
  await expect(page.locator('#vertiente')).toHaveValue('norte');
  await expect(page.locator('#derivedNote')).toContainText('Teide');
  await page.getByRole('button', { name: /Consultar la altitud/ }).click();
  await expect(page.locator('#altitud')).toHaveValue('720');
  await expect(page.locator('#zona')).toHaveValue('medianias');
  expect(asked).toContain('latitude=28.42&longitude=-16.55');
  // corrección manual
  await page.locator('#vertiente').selectOption('sur');
  await expect(page.locator('#derivedNote')).toContainText('Vertiente indicada por ti');
  // queda fijada: guardar, moverse a otro sitio y reabrir no la cambia
  await expect(page.locator('#lockedLoc')).toBeVisible();
  await expect(page.getByRole('button', { name: /Fijar la ubicación/ })).toHaveCount(0);
  await page.locator('#saveBtn').click();
  await context.setGeolocation({ latitude: 27.80, longitude: -15.50, accuracy: 8 });
  await page.reload();
  await page.getByRole('button', { name: 'Mi parcela', exact: true }).click();
  await page.locator('[data-tab="parcela"]').click();
  await expect(page.locator('#locText')).toContainText('28,42');
  await expect(page.locator('#lockedLoc')).toBeVisible();
});
