import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const tab = (page, name) => page.getByRole('navigation').getByRole('button', { name, exact:true });
const errors = new WeakMap();
test.beforeEach(async ({ page }) => {
  const list=[];errors.set(page,list);page.on('pageerror',e=>list.push(e.message));
  await page.goto('./');
  await expect(page.getByRole('heading', { name:'Norvège.', exact:true })).toBeVisible();
});
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });

test('itinerary navigation, contextual gallery and main sections', async ({page}) => {
  await expect(page.getByRole('heading',{ name:'Jour par jour' })).toBeVisible();
  await page.locator('.day-photo').filter({ hasText:'Au cœur des fjords' }).click();
  await expect(page.getByRole('heading',{ name:'Le Nærøyfjord en bateau' })).toBeVisible();
  await expect(page.getByText('Flåm → Gudvangen',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Jour suivant'}).click();
  await expect(page.getByRole('heading',{name:'Bergen, côté maisons en bois'})).toBeVisible();
  for(const name of ['Transports','Logements','Sur place']) {
    await tab(page,name).click();
    await expect(tab(page,name)).toHaveAttribute('aria-current','page');
    await expect(page.locator('#view')).not.toBeEmpty();
  }
});

test('editing a budget and reservation is persisted in browser storage', async ({page}) => {
  await tab(page,'Budget').click();
  let input=page.locator('label.money').filter({hasText:'Vols vers Oslo'}).getByRole('spinbutton');
  await input.fill('250');
  await expect(input).toHaveValue('250');
  await tab(page,'Réservations').click();
  const offer=page.locator('.offer-card').filter({hasText:'Scénario économique'});
  await offer.getByRole('button',{name:'Intégrer ce tarif au budget'}).click();
  const row=page.locator('.booking-row').filter({hasText:'Vols vers Oslo A/R'});
  await expect(row.getByRole('spinbutton')).toHaveValue('310');
  await expect(row.getByRole('combobox')).toHaveValue('Devis repéré');
  await row.getByRole('combobox').selectOption('Payé');
  await expect(page.locator('#booking-summary')).toContainText('1 / 10');
  await page.reload();
  await tab(page,'Réservations').click();
  await expect(row.getByRole('combobox')).toHaveValue('Payé');
  await expect(row.getByRole('spinbutton')).toHaveValue('310');
  await tab(page,'Budget').click();
  await expect(input).toHaveValue('310');
});

test('date choice creates a downloadable calendar of five dynamic reminders', async ({page}) => {
  await tab(page,'Réservations').click();
  await page.getByLabel('Choisir une date de départ',{exact:false}).fill('2030-06-10');
  await expect(page.locator('.meta')).toContainText('10 juin');
  const downloadPromise=page.waitForEvent('download');
  await page.getByRole('button',{name:'Télécharger les échéances (.ics)'}).click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toBe('Nordlys-echeances.ics');
  const content=await readFile(await download.path(),'utf8');
  expect(content).toContain('BEGIN:VCALENDAR');
  expect(content).toContain('DTSTART;VALUE=DATE:20300603');
  expect(content.match(/BEGIN:VEVENT/g)).toHaveLength(5);
  await page.reload();
  await tab(page,'Réservations').click();
  await expect(page.getByLabel('Choisir une date de départ',{exact:false})).toHaveValue('2030-06-10');
});

test('gallery filter, favorite persistence and licensed video viewer', async ({page}) => {
  await tab(page,'Galerie').click();
  await page.getByRole('button',{name:'Vidéos',exact:true}).click();
  await expect(page.locator('.media-card')).toHaveCount(1);
  const card=page.locator('.media-card');
  await card.getByRole('button',{name:/Ajouter aux favoris/}).click();
  await expect(card.getByRole('button',{name:/Retirer des favoris/})).toHaveAttribute('aria-pressed','true');
  await card.getByRole('button',{name:/Lire :/}).click();
  const dialog=page.getByRole('dialog',{name:'Visionneuse Nordlys'});
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('video')).toHaveAttribute('src','videos/bergen-video.mp4');
  await expect(dialog).toContainText('Chris j wood');
  await dialog.getByRole('button',{name:'Fermer la visionneuse'}).click();
  await expect(dialog).not.toBeVisible();
  await page.reload();await tab(page,'Galerie').click();
  await page.getByRole('button',{name:'Favoris',exact:true}).click();
  await expect(page.locator('.media-card')).toHaveCount(1);
});

test('checklist and notes local, notes excluded from printing unless opted in', async ({page}) => {
  await tab(page,'Préparatifs').click();
  await page.getByRole('checkbox').first().check();
  await page.getByRole('textbox',{name:'Mes notes'}).fill('Note fictive de test');
  await expect(page.locator('#count')).toContainText('1 sur');
  await page.evaluate(()=>window.onbeforeprint());
  await expect(page.locator('#paper')).not.toContainText('Note fictive de test');
  await page.getByRole('checkbox',{name:'Inclure mes notes privées dans la version imprimée'}).check();
  await page.evaluate(()=>window.onbeforeprint());
  await expect(page.locator('#paper')).toContainText('Note fictive de test');
  await page.reload();await tab(page,'Préparatifs').click();
  await expect(page.getByRole('checkbox').first()).toBeChecked();
  await expect(page.getByRole('textbox',{name:'Mes notes'})).toHaveValue('Note fictive de test');
});
