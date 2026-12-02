import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const vectors: { entropy: string; mnemonic: string }[] = JSON.parse(
  readFileSync('src/tools/bip39-generator/bip39-vectors.json', 'utf8'),
);

test('public vectors, invalid inputs and historical recovery warning', async ({ page }) => {
  await page.goto('/bip39-generator');
  const entropy = page.getByPlaceholder('Your string...');
  const phrase = page.getByPlaceholder('Your mnemonic...');
  for (const vector of vectors) {
    await entropy.fill(vector.entropy.toUpperCase());
    await expect(phrase).toHaveValue(vector.mnemonic);
    await entropy.fill('');
    await phrase.fill(vector.mnemonic);
    await expect(entropy).toHaveValue(vector.entropy.toLowerCase());
  }
  await entropy.fill('0'.repeat(16));
  await expect(entropy).toHaveValue('0'.repeat(16));
  await expect(phrase).toHaveValue('');
  await expect(page.getByText('Use exactly 32', { exact: false })).toBeVisible();
  await phrase.fill(Array(12).fill('abandon').join(' '));
  await expect(entropy).toHaveValue('');
  await expect(page.getByText('Invalid word, word count', { exact: false })).toBeVisible();
  await expect(page.getByText('Earlier versions accepted short entropy', { exact: false })).toBeVisible();
});
