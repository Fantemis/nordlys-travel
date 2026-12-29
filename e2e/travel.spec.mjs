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

test('cockpit reflects an editable budget target, breakdown and readiness', async ({page}) => {
  const cockpit=page.getByRole('region',{name:'Préparer le départ'});
  await expect(cockpit).toContainText('0 / 10');
  await expect(cockpit).toContainText('0 / 9');
  await cockpit.getByRole('button',{name:/Budget estimé/}).click();
  const target=page.getByLabel('Objectif par voyageur');
  await target.fill('1800');
  await target.press('Tab');
  await expect(page.locator('#total')).toContainText('272 €');
  await page.locator('label.money').filter({hasText:'Vols vers Oslo'}).getByRole('spinbutton').fill('250');
  await expect(page.locator('#total')).toContainText('342 €');
  await expect(page.locator('.budget-legend')).toContainText('728 €');
  await expect(cockpit).toContainText('342 € de marge');
  await cockpit.getByRole('button',{name:/Préparatifs/}).click();
  await page.getByRole('checkbox').first().check();
  await expect(cockpit).toContainText('1 / 9');
  await cockpit.getByRole('button',{name:/Réservations/}).click();
  await page.locator('.booking-row').filter({hasText:'Vols vers Oslo A/R'}).getByRole('combobox').selectOption('Réservé');
  await expect(cockpit).toContainText('1 / 10');
  await page.reload();
  await expect(cockpit).toContainText('342 € de marge');
  await expect(cockpit).toContainText('1 / 9');
  await expect(cockpit).toContainText('1 / 10');
  await cockpit.getByRole('button',{name:/Budget estimé/}).click();
  await expect(target).toHaveValue('1800');
});

test('date shortcut and weather alternatives keep the selected day', async ({page}) => {
  const cockpit=page.getByRole('region',{name:'Préparer le départ'});
  await cockpit.getByRole('button',{name:'Modifier les dates de départ'}).click();
  const departure=page.getByLabel('Choisir une date de départ',{exact:false});
  await expect(departure).toBeFocused();
  await departure.fill('2030-07-12');
  await expect(cockpit).toContainText('12 juillet 2030');
  await tab(page,'Itinéraire').click();
  const day=page.locator('.day-photo').filter({hasText:'Au cœur des fjords'});
  await day.click();
  await expect(day).toHaveAttribute('aria-pressed','true');
  await expect(day).toBeFocused();
  await page.getByRole('button',{name:/Voir les plans météo/}).click();
  await expect(page.getByRole('heading',{name:'Plan B'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Le Nærøyfjord en bateau'})).toBeVisible();
  await page.getByRole('button',{name:'Revenir au programme du J5'}).click();
  await expect(day).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('heading',{name:'Le Nærøyfjord en bateau'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
});

test('public demo is clearly marked and new tabs start with fictional defaults', async ({page,context}) => {
  await expect(page.getByText('Démonstration publique · sans compte',{exact:true})).toBeVisible();
  await tab(page,'Budget').click();
  const target=page.getByLabel('Objectif par voyageur');
  await target.fill('1800');
  await target.press('Tab');
  await page.reload();
  await tab(page,'Budget').click();
  await expect(target).toHaveValue('1800');
  const second=await context.newPage();
  await second.goto('./');
  await tab(second,'Budget').click();
  await expect(second.getByLabel('Objectif par voyageur')).toHaveValue('1500');
  await expect(second.getByRole('link',{name:'Se déconnecter'})).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem('nordlys-owner-v1'))).toBeNull();
  await second.close();
});

test('immersive scroll chapters, authentic media and direct itinerary shortcuts', async ({page}) => {
  await page.getByRole('button',{name:'Découvrir le voyage'}).click();
  await expect(page.getByRole('heading',{name:'Quitter le quotidien. Retrouver l’essentiel.'})).toBeVisible();
  const chapters=page.locator('.story-chapter');
  await expect(chapters).toHaveCount(5);
  await expect(page.locator('.chapter-hero img')).toHaveCount(5);
  const imagery=await page.locator('.chapter-hero img').evaluateAll(imgs=>imgs.map(img=>({width:img.getBoundingClientRect().width,height:img.getBoundingClientRect().height,src:img.getAttribute('src')})));
  const width=await page.evaluate(()=>window.innerWidth);
  expect(imagery.every(i=>i.width>=width*.8&&i.height>=300&&/^photos\/.+\.webp$/.test(i.src))).toBe(true);
  await page.locator('.story-index-link').filter({hasText:'Nærøyfjord'}).click();
  const fjord=page.locator('#chapter-3');
  await expect(fjord).toBeInViewport({ratio:.04});
  await fjord.getByRole('button',{name:'Agrandir : Gudvangen depuis le fjord'}).click();
  const dialog=page.getByRole('dialog',{name:'Visionneuse Nordlys'});
  await expect(dialog).toContainText('Source');
  await dialog.getByRole('button',{name:'Fermer la visionneuse'}).click();
  await fjord.getByRole('button',{name:/Jour 5 · Au cœur des fjords/}).click();
  await expect(page.getByRole('heading',{name:'Le Nærøyfjord en bateau'})).toBeVisible();
  await expect(page.locator('.day-photo').filter({hasText:'Au cœur des fjords'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Le voyage',exact:true}).click();
  await expect(page.locator('#story')).toBeInViewport({ratio:.01});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
});

test('la simulation de change refuse un ancien devis quand le taux est effacé ou invalide', async ({page}) => {
  await tab(page,'Réservations').click();
  const rate=page.getByRole('spinbutton',{name:'Taux NOK par euro'});
  const apply=page.getByRole('button',{name:'Simuler ce prix dans le budget'});
  for(const value of ['', '0', '0.001']) {
    await rate.fill(value);
    await expect(apply).toBeDisabled();
    await expect(rate).toHaveAttribute('aria-invalid','true');
    await expect(page.locator('#fx-out')).toContainText('Saisissez un taux valide');
  }
  await rate.fill('10');
  await expect(apply).toBeEnabled();
  await expect(page.locator('#fx-out')).toContainText('145 €');
  await apply.click();
  await expect(page.getByRole('spinbutton',{name:'Budget Flåm · 2 nuits',exact:true})).toHaveValue('145');
});
