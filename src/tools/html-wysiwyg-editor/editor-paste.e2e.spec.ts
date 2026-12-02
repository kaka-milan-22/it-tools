import { expect, test } from '@playwright/test';

test('HTML paste keeps formatting and drops untrusted elements and event attributes from the editor and export', async ({ page }) => {
  await page.goto('/html-wysiwyg-editor');
  const editor = page.locator('.ProseMirror');
  await editor.click();
  await editor.press('End');
  await editor.evaluate((element) => {
    const html = '<p><strong onclick="">Paste check</strong><script type="application/json">{"marker":"inert"}</script></p>';
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', {
      value: { getData: (type: string) => type === 'text/html' ? html : '' },
    });
    element.dispatchEvent(event);
  });
  await expect(editor.locator('strong')).toHaveText('Paste check');
  await expect(editor.locator('script, [onclick]')).toHaveCount(0);
  const exported = page.getByTestId('area-content');
  await expect(exported).toContainText('<strong>Paste check</strong>');
  await expect(exported).not.toContainText('onclick');
  await expect(exported).not.toContainText('marker');
  await editor.locator('p').last().click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Edited');
  await expect(exported).toContainText('Edited');
  await editor.locator('p').last().dblclick();
  await page.getByRole('button', { name: 'Italic', exact: true }).click();
  await expect(editor.locator('em').first()).toBeVisible();
  await expect(exported).toContainText('<em>');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(editor.locator('em')).toHaveCount(0);
  await expect(exported).not.toContainText('<em>');
});
