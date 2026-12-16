import { expect, test } from '@playwright/test';
import { logIn, makeAdmin, signUp } from './helpers';

test('the site is public, and only admins manage members', async ({ page }) => {
  await test.step('visitors see the front page without an account', async () => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Bronca', level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Membres' })).toHaveCount(0);
  });

  const member = await signUp(page, 'membre');
  await test.step('members have no admin pages', async () => {
    await expect(page.getByRole('link', { name: 'Membres' })).toHaveCount(0);
    await page.goto('/admin/membres');
    await expect(page).toHaveURL(/\/$/);
    await page.getByRole('button', { name: 'Surt' }).click();
  });

  const admin = await signUp(page, 'admin');
  makeAdmin(admin);
  await test.step('an admin makes the member an admin', async () => {
    await page.getByRole('button', { name: 'Surt' }).click();
    await logIn(page, admin);
    await page.getByRole('link', { name: 'Membres' }).click();
    await expect(page.getByLabel(`Rol de ${admin}`)).toBeDisabled();
    await page.getByLabel(`Rol de ${member}`).selectOption('admin');
    await page.reload();
    await expect(page.getByLabel(`Rol de ${member}`)).toHaveValue('admin');
  });
});
