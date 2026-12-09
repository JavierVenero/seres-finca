// Ayudas de navegación para las pruebas: la app abre en «Mi finca» y Terreno / Agua y energía están en «Más».
export async function inicio(page) {
  await page.goto('/');
  await page.locator('[data-act="home"]').first().click();
}

export async function nueva(page, { goto = true } = {}) {
  if (goto) await page.goto('/');
  const home = page.locator('header [data-act="home"]');
  if (await home.count()) await home.click();
  await page.getByRole('button', { name: 'Nueva finca' }).click();
  await ir(page, 'parcela');
}

export async function ir(page, tab) {
  if (tab === 'parcela' || tab === 'energia') {
    await page.locator('nav [data-tab="mas"]').click();
    await page.locator(`#masMenu [data-tab="${tab}"]`).click();
  } else {
    await page.locator(`nav [data-tab="${tab}"]`).click();
  }
}
