import { execFileSync } from 'node:child_process';
import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'fanzine123';

/** Signs up a new user, who is then logged in, and returns its username. */
export async function signUp(page: Page, prefix: string): Promise<string> {
  const username = `${prefix}${Date.now()}`;
  await page.goto('/login');
  await page.getByRole('button', { name: 'No tens compte? Crea-ne un' }).click();
  await page.getByLabel("Nom d'usuari").fill(username);
  await page.getByLabel('Correu electrònic').fill(`${username}@example.com`);
  await page.getByLabel('Contrasenya').fill(PASSWORD);
  await page.getByRole('button', { name: 'Crea el compte' }).click();
  await expect(page.getByRole('link', { name: username })).toBeVisible();
  return username;
}

export async function logIn(page: Page, username: string, password = PASSWORD): Promise<void> {
  await page.goto('/login');
  await page.getByLabel("Nom d'usuari o correu").fill(username);
  await page.getByLabel('Contrasenya').fill(password);
  await page.getByRole('button', { name: 'Entra' }).click();
}

/**
 * Makes a user an admin with the same SQL the README gives for the first admin.
 * E2E_PSQL is the command that runs psql on the test database; by default, the docker compose one.
 */
export function makeAdmin(username: string): void {
  const [command, ...args] = (process.env.E2E_PSQL ?? 'docker compose -f ../docker-compose.yml exec -T db psql -U bronca -d bronca').split(' ');
  execFileSync(command, [...args, '-c', `UPDATE users SET role = 'admin' WHERE username = '${username}'`]);
}
