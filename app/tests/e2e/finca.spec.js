import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const pad = (n) => String(n).padStart(2, '0');
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

async function anotar(page, { foto, fecha, accion, nota }) {
  await page.locator('#fab').click();
  if (accion) await page.locator(`[data-nact="${accion}"]`).click();
  if (fecha) { await page.locator('#nDate').fill(fecha); await page.locator('#nDate').dispatchEvent('change'); }
  if (nota) await page.locator('#nNote').fill(nota);
  if (foto) await page.locator('#nFile').setInputFiles(path.join(FIX, foto));
  if (foto) await expect(page.locator('#nPreviews img')).toHaveCount(1);
  if (nota) await page.locator('#nNote').fill(nota);
  await page.locator('#nSave').click();
  await expect(page.locator('#noteSheet')).toHaveCount(0);
}

const imgLoaded = (loc) => loc.evaluate((i) => i.complete && i.naturalWidth > 0 && i.src.startsWith('blob:'));

// Punto 1: finca ficticia bien presentada, cambiar la portada y crear un nido propio
test('1 · finca de ejemplo: portada nueva y nido con nombre libre', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#farmTitle')).toHaveText('Finca de ejemplo');
  await expect(page.locator('#exampleBanner')).toContainText('FICTICIA');
  await expect(page.locator('#hero img')).toHaveAttribute('src', /cabecera\.jpg/);
  await expect(page.locator('#hero')).toContainText(/Invierno|Otoño|Primavera|Verano/);
  await page.getByRole('button', { name: '📷 Cambiar portada' }).click();
  await page.locator('#coverFile').setInputFiles(path.join(FIX, 'portada.jpg'));
  await expect.poll(() => imgLoaded(page.locator('#hero img'))).toBe(true);
  // nido nuevo en la zona Bosque
  await page.locator('.zone-tile', { hasText: 'Bosque' }).click();
  await page.locator('#newNest').fill('Rincón de las aromáticas');
  await page.getByRole('button', { name: '+ Nido' }).click();
  await expect(page.locator('#placeTitle')).toHaveText('Rincón de las aromáticas');
  await page.locator('.place-top .link').click();
  await expect(page.locator('#view')).toContainText('Rincón de las aromáticas');
});

// Puntos 2 y 4: ser + dos fotos fechadas + intervención; comparar; recargar; copia con fotos y restaurar
test('2 y 4 · fotos de un ser, comparar dos fechas, recargar y copia de seguridad', async ({ page }) => {
  await page.goto('/');
  await page.locator('.zone-tile', { hasText: 'Bosque' }).click();
  await page.locator('.zone-tile', { hasText: 'Nido del olivo' }).click();
  await page.getByRole('button', { name: '+ Añadir un ser' }).click();
  await page.locator('#spSearch').fill('lavanda');
  await page.locator('[data-act="pickSp"][data-id="lavanda"]').click();
  await page.locator('.being-tile', { hasText: 'Lavanda' }).click();
  await expect(page.locator('#placeTitle')).toHaveText('Lavanda');
  // el lugar viene preseleccionado al anotar
  await page.locator('#fab').click();
  await expect(page.locator('#nPlace option:checked')).toContainText('Lavanda');
  await page.locator('[data-act="noteClose"]').click();
  await anotar(page, { foto: 'antes.jpg', fecha: day(-20), nota: 'Recién plantada' });
  await anotar(page, { accion: 'pode', fecha: day(-10), nota: 'Despunté las varas secas' });
  await anotar(page, { foto: 'despues.jpg', nota: 'Ya rebrota' });
  await expect(page.locator('#lastPrune')).toContainText('Última poda');
  await expect(page.locator('#placePhotos .ph')).toHaveCount(2);
  await page.getByRole('button', { name: /Comparar dos fechas/ }).click();
  await expect(page.locator('#compare figcaption')).toHaveCount(2);
  await expect.poll(() => imgLoaded(page.locator('#compare img').first())).toBe(true);
  await expect(page.locator('#between')).toContainText('Podé');
  await expect(page.locator('#between')).toContainText('Despunté las varas secas');
  await expect(page.locator('#noAttribution')).toContainText('No sabe si el cambio');

  // 4 · recargar: fotos, notas y diseño siguen
  await page.reload();
  await page.locator('nav [data-tab="diario"]').click();
  await expect(page.locator('#diaryList')).toContainText('Ya rebrota');
  await expect.poll(() => imgLoaded(page.locator('#diaryList img').first())).toBe(true);
  // las fotos no van al almacenamiento de texto (localStorage)
  const ls = await page.evaluate(() => localStorage.getItem('fv_designs_v1'));
  expect(ls).not.toContain('data:image');

  // copia de seguridad con imágenes
  await page.locator('nav [data-tab="mas"]').click();
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar copia completa' }).click();
  const file = await (await dl).path();
  const backup = JSON.parse(fs.readFileSync(file, 'utf8'));
  expect(Object.keys(backup.photos).length).toBe(2);
  expect(Object.values(backup.photos)[0]).toMatch(/^data:image\/jpeg;base64,/);

  // borrar todo y restaurar
  await page.evaluate(async () => {
    localStorage.clear();
    await new Promise((r) => { const q = indexedDB.deleteDatabase('fv_media_v1'); q.onsuccess = q.onerror = q.onblocked = r; });
  });
  await page.reload();
  await page.locator('header [data-act="home"]').click();
  // la finca de ejemplo se recrea al arrancar vacía: la copia pide confirmación para sustituirla
  page.once('dialog', (dlg) => dlg.accept());
  await page.locator('#importFile').setInputFiles(file);
  await expect(page.locator('#toast')).toContainText('Restaurado');
  await page.locator('[data-act="open"]', { hasText: 'Finca de ejemplo' }).click();
  await page.locator('nav [data-tab="diario"]').click();
  await expect(page.locator('#diaryList')).toContainText('Ya rebrota');
  await expect.poll(() => imgLoaded(page.locator('#diaryList img').first())).toBe(true);
});

// Punto 3: probar un cambio y salir sin alterar el plan ni el diario reales
test('3 · ¿Y si…?: probar y salir no cambia nada; aplicar deja tareas pendientes', async ({ page }) => {
  await page.goto('/');
  await page.locator('nav [data-tab="diario"]').click();
  const before = await page.locator('#diaryList .entry').count();
  await page.locator('nav [data-tab="diseno"]').click();
  await page.locator('[data-mode="ysi"]').click();
  await expect(page.locator('#trialBanner')).toBeVisible();
  await expect(page.locator('#fab')).toHaveCount(0);
  await page.locator('#focusPanel [data-act="remove"]').click(); // quita el limonero en la prueba
  await expect(page.locator('#planSvg [data-id="a_lim"]')).toHaveCount(0);
  await page.locator('nav [data-tab="finca"]').click(); // salir
  await page.locator('nav [data-tab="diseno"]').click();
  await expect(page.locator('#planSvg [data-id="a_lim"]')).toHaveCount(1);
  await expect(page.locator('#saveBtn')).toHaveText('Guardado');
  await page.locator('nav [data-tab="diario"]').click();
  await expect(page.locator('#diaryList .entry')).toHaveCount(before);
  await page.reload();
  await page.locator('nav [data-tab="diario"]').click();
  await expect(page.locator('#diaryList .entry')).toHaveCount(before);
  // aplicar: el cambio pasa al plan y queda como PENDIENTE, no como hecho
  await page.locator('nav [data-tab="diseno"]').click();
  await page.locator('[data-mode="ysi"]').click();
  await page.getByRole('button', { name: 'Mover al este' }).click();
  await page.getByRole('button', { name: 'Aplicar al plan real' }).click();
  await page.locator('nav [data-tab="diario"]').click();
  await expect(page.locator('#diaryList .entry')).toHaveCount(before + 1);
  await expect(page.locator('#diaryList .entry.k-pendiente', { hasText: 'Mover Limonero' })).toHaveCount(1);
  // Antes: el plano de hace 50 días no tenía el limonero (se plantó hace 45)
  await page.locator('nav [data-tab="diseno"]').click();
  await page.locator('[data-mode="antes"]').click();
  await page.locator('#antesDate').fill(day(-50));
  await page.locator('#antesDate').dispatchEvent('change');
  await expect(page.locator('#planSvg [data-id="a_lim"]')).toHaveCount(0);
  await expect(page.locator('#planSvg [data-id="a_agua"]')).toHaveCount(1);
});

// Observación real que cambia el consejo, explicada
test('una observación de sombra cambia el consejo y se explica', async ({ page }) => {
  await page.goto('/');
  await page.locator('nav [data-tab="diseno"]').click();
  await expect(page.locator('#siteVerdict')).toBeVisible();
  await page.locator('#fab').click();
  await expect(page.locator('#nPlace option:checked')).toContainText('Limonero');
  await page.locator('[data-nkind="observado"]').click();
  await page.locator('#nNote').fill('El muro del vecino le tapa el sol');
  await page.locator('[data-nobs="sombra"]').click();
  await page.locator('#nSave').click();
  await expect(page.locator('#toast')).toContainText('ahora usa tu observación');
  await expect(page.locator('#obsApplied')).toContainText('El muro del vecino');
  await expect(page.locator('#exposure')).toHaveValue('sombra');
  await expect(page.locator('#siteVerdict')).toHaveText(/no le conviene|reparos/);
});

// Sin espacio: avisa y no pierde nada
test('sin espacio para fotos: avisa, conserva la nota escrita y lo ya guardado', async ({ page }) => {
  await page.addInitScript(() => {
    if (navigator.storage) navigator.storage.estimate = async () => ({ usage: 999000, quota: 1000000 });
  });
  await page.goto('/');
  await page.locator('nav [data-tab="diario"]').click();
  const before = await page.locator('#diaryList .entry').count();
  await page.locator('#fab').click();
  await page.locator('#nNote').fill('Nota que no debe perderse');
  await page.locator('#nFile').setInputFiles(path.join(FIX, 'antes.jpg'));
  await expect(page.locator('#nPreviews img')).toHaveCount(1);
  await page.locator('#nSave').click();
  await expect(page.locator('#nErr')).toContainText('No queda espacio');
  await expect(page.locator('#nNote')).toHaveValue('Nota que no debe perderse');
  // quitar la foto y guardar solo el texto
  await page.getByRole('button', { name: 'Quitar' }).click();
  await page.locator('#nSave').click();
  await expect(page.locator('#diaryList .entry')).toHaveCount(before + 1);
  await expect(page.locator('#diaryList')).toContainText('Nota que no debe perderse');
});

// Sin permisos de cámara/ubicación se puede entrar y usar todo
test('sin permisos: se entra, se anota y se diseña sin GPS ni cámara', async ({ page, context }) => {
  await context.clearPermissions();
  await page.goto('/');
  await expect(page.locator('#farmTitle')).toBeVisible();
  await anotar(page, { accion: 'regue', nota: 'Riego a mano' });
  await page.locator('nav [data-tab="diario"]').click();
  await expect(page.locator('#diaryList')).toContainText('Riego a mano');
});
