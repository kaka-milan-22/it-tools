import { createHash, createHmac } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('hash and HMAC distinguish FIPS SHA3 from historical Keccak', async ({ page }) => {
  await page.goto('/hash-text');
  await page.getByPlaceholder('Your string to hash...').fill('abc');
  for (const bits of [224, 256, 384, 512]) {
    const row = page.locator('.n-input-group').filter({ has: page.getByText(`SHA3-${bits}`, { exact: true }) });
    await expect(row.locator('input')).toHaveValue(createHash(`sha3-${bits}`).update('abc').digest('hex'));
  }
  await expect(page.getByText('Keccak-512', { exact: true })).toBeVisible();
  await page.goto('/hmac-generator');
  await page.getByPlaceholder('Plain text to compute the hash...').fill('abc');
  await page.getByPlaceholder('Enter the secret key...').fill('public test');
  await page.getByText('SHA256', { exact: true }).first().click();
  await page.getByText('SHA3-512', { exact: true }).click();
  await expect(page.getByPlaceholder('The result of the HMAC...')).toHaveValue(createHmac('sha3-512', 'public test').update('abc').digest('hex'));
});
