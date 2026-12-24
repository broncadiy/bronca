import { expect, test } from '@playwright/test';
import { logIn, PASSWORD, signUp } from './helpers';
import { totp } from './totp';

test('turn on two-factor authentication, log in with a code and reset the password', async ({ page }) => {
  const username = await signUp(page, 'segur');
  let codes: string[] = [];

  await test.step('turn on two-factor authentication', async () => {
    await page.getByRole('link', { name: username }).click();
    await page.getByRole('button', { name: 'Configura-la' }).click();
    await page.getByLabel('Confirma-ho amb la teva contrasenya').fill(PASSWORD);
    await page.getByRole('button', { name: 'Configura-la' }).click();
    const secret = (await page.locator('code.secret').innerText()).replace(/\s/g, '');
    await page.getByLabel("Codi de l'app").fill(totp(secret));
    await page.getByRole('button', { name: 'Activa-la' }).click();

    await expect(page.getByText('Guarda els codis de recuperació')).toBeVisible();
    codes = await page.locator('.recovery-codes code').allInnerTexts();
    expect(codes).toHaveLength(10);
    await page.getByRole('button', { name: 'Ja els he guardat' }).click();
    await expect(page.getByText('Activada', { exact: true })).toBeVisible();

    // Log out and back in: the password alone is no longer enough.
    await page.getByRole('button', { name: 'Surt' }).click();
    await logIn(page, username);
    await expect(page.getByRole('heading', { name: 'Verificació en dos passos' })).toBeVisible();
    // The current window's code was used to turn it on, and each code works once: use the next one.
    await page.getByLabel('Codi').fill(totp(secret, 1));
    await page.getByRole('button', { name: 'Verifica' }).click();
    await expect(page.getByRole('link', { name: username })).toBeVisible();
    await page.getByRole('button', { name: 'Surt' }).click();
  });

  await test.step('reset a forgotten password with a recovery code', async () => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'Has oblidat la contrasenya?' }).click();
    await page.getByLabel("Nom d'usuari o correu").fill(username);
    await page.getByLabel('Codi de recuperació').fill(codes[0]);
    await page.getByLabel('Contrasenya nova').fill('serigrafia99');
    await page.getByRole('button', { name: 'Canvia la contrasenya' }).click();
    await expect(page.getByRole('heading', { name: 'Contrasenya canviada' })).toBeVisible();

    // No phone at hand: another recovery code gets past the two-factor step.
    await logIn(page, username, 'serigrafia99');
    await page.getByLabel('Codi').fill(codes[1]);
    await page.getByRole('button', { name: 'Verifica' }).click();
    await expect(page.getByRole('link', { name: username })).toBeVisible();
  });
});

test('logging out takes effect at once, even if the server is slow', async ({ page }) => {
  const username = await signUp(page, 'surt');
  await page.route('**/auth/logout', () => { /* Never answers. */ });
  await page.getByRole('button', { name: 'Surt' }).click();
  await page.goto('/login');
  await expect(page.getByRole('button', { name: 'Entra' })).toBeVisible();
  await expect(page.getByRole('link', { name: username })).toBeHidden();
});

test('a sleeping server delays the page but does not log the user out', async ({ page }) => {
  const username = await signUp(page, 'sleep');
  const api = 'http://localhost:8000/**';
  await page.route(api, (route) => route.abort());
  await page.reload();
  await expect(page.getByText('Despertant el servidor')).toBeVisible();
  await page.unroute(api);
  await expect(page.getByRole('link', { name: username })).toBeVisible();
  await expect(page.getByText('Despertant el servidor')).toBeHidden();
});
