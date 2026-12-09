import { test, expect } from '@playwright/test';
import { nueva, ir } from './helpers.js';

// Recorrido completo en modo avión: solo la primera visita tiene red.
test('modo avión: tras la primera visita, todo el recorrido funciona sin red', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 28.42, longitude: -16.55, accuracy: 6 });
  await page.reload(); // la app carga sin red

  // la finca de ejemplo abre sin red, con su portada y su diario
  await expect(page.locator('#farmTitle')).toHaveText('Finca de ejemplo');
  await page.locator('nav [data-tab="diario"]').click();
  await expect(page.locator('#diaryList')).toContainText('Empecé el compost');
  // ejemplos de terreno
  await page.locator('[data-act="home"]').click();
  await page.getByRole('button', { name: /Ejemplo B/ }).click();
  await expect(page.locator('#siteVerdict')).toBeVisible();
  await page.locator('[data-act="home"]').click();

  // diseño nuevo desde cero
  await nueva(page, { goto: false });
  await expect(page.locator('#netState')).toContainText('Sin conexión');
  await page.getByRole('button', { name: /Fijar la ubicación/ }).click();
  await expect(page.locator('#vertiente')).toHaveValue('norte');
  // la altitud del terreno necesita red: se dice, no se ofrece un botón que falle
  await expect(page.locator('#needsNet-elev')).toContainText('necesita conexión');
  await page.locator('#altitud').fill('300');
  await page.locator('#altitud').dispatchEvent('change');
  await expect(page.locator('#zona')).toHaveValue('costa');
  await page.getByRole('button', { name: '+ Planta' }).click();
  await page.locator('#spSearch').fill('limon');
  await page.locator('[data-act="pickSp"][data-id="limonero"]').click();
  await expect(page.locator('#grp-cerca')).toContainText('Romero');
  await page.getByRole('tab', { name: 'Cuando crezca' }).click();
  await expect(page.locator('.profile')).toContainText('Limonero');
  await page.locator('nav [data-tab="plan"]').click();
  await expect(page.locator('#actions li')).toHaveCount(3);
  await expect(page.locator('#fichas')).toContainText('Limonero');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar (.json)' }).click();
  expect((await dl).suggestedFilename()).toMatch(/\.json$/);
  await page.locator('#saveBtn').click();
  await page.locator('nav [data-tab="finca"]').click();
  await expect(page.locator('#needsNet-fc')).toContainText('necesita red');
  await ir(page, 'energia');
  await page.locator('#en_roof').fill('40');
  await page.locator('#en_roof').dispatchEvent('change');
  await page.locator('#en_rain').fill('250');
  await page.locator('#en_rain').dispatchEvent('change');
  await expect(page.locator('#waterOut')).toContainText('8 m³');
  await page.reload();
  await expect(page.locator('#farmTitle')).toHaveText('Mi finca');
  await context.setOffline(false);
});
