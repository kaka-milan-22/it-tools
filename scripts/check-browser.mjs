// Exercise the deployed static files through their normal URLs on a local server.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, expect } from '@playwright/test';

const base = process.env.TEST_ORIGIN || 'http://127.0.0.1:5050';
const slugs = readFileSync('content/tool-guides.tsv', 'utf8').trim().split('\n').map(row => row.split('\t')[0]);
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [];
  const external = new Set();
  let current = '';
  page.on('pageerror', err => errors.push([current, err.name, err.message.slice(0, 140)]));
  page.on('request', req => {
    const url = new URL(req.url());
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== base) external.add(current + ' ' + url.origin);
  });
  for (const slug of slugs) {
    current = slug;
    const response = await page.goto(base + '/' + slug);
    assert.equal(response.status(), 200, slug);
    await page.locator('[data-v-app] .tool-content > *').first().waitFor({ timeout: 10000 });
    assert.equal(await page.locator('[data-v-app] #site-guide h2').count(), 3, slug);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), slug + ' viewport overflow');
    if (slug === 'benchmark-builder') {
      const box = await page.locator('.tool-content table').locator('..').boundingBox();
      assert(box.x >= 0 && box.x + box.width <= 390, 'Benchmark table clipped');
      await page.getByPlaceholder('Unit (eg: ms)').fill('ms');
      await expect(page.locator('.tool-content table')).toContainText('10ms (+2.5ms ; x1.333)');
    }
    if (slug === 'xml-formatter') {
      await page.locator('[data-test-id=input]').fill('<service><port>443</port></service>');
      assert.equal((await page.locator('[data-test-id=area-content]').innerText()).trim(), await page.locator('#site-guide pre').innerText());
    }
    if (slug === 'json-prettify') {
      await page.getByPlaceholder('Paste your raw JSON here...').fill('{"z":2,"a":[1,2]}');
      const output = await page.locator('[data-test-id=area-content]').innerText();
      assert.deepEqual(Object.keys(JSON.parse(output)), ['a', 'z']);
    }
    if (slug === 'yaml-prettify') {
      await page.getByPlaceholder('Paste your raw YAML here...').fill('ports: [80, 443]');
      await expect(page.locator('[data-test-id=area-content]')).toContainText('443');
    }
    if (slug === 'crontab-generator') {
      await page.getByPlaceholder('* * * * *', { exact: true }).fill('*/15 * * * *');
      await expect(page.locator('.cron-string')).toContainText('15 minutes');
    }
    if (slug === 'ipv4-subnet-calculator') {
      await page.getByPlaceholder('The ipv4 address...').fill('192.0.2.130/26');
      await expect(page.locator('.tool-content')).toContainText('192.0.2.191');
    }
    if (slug === 'uuid-generator') {
      const uuid = await page.getByPlaceholder('Your uuids').inputValue();
      assert.match(uuid, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i);
    }
    if (slug === 'hash-text') {
      await page.getByPlaceholder('Your string to hash...').fill('abc');
      assert(await page.locator('input').evaluateAll(inputs => inputs.some(i => i.value === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')));
    }
    if (slug === 'base64-string-converter') {
      await page.getByPlaceholder('Put your string here...').fill('hello');
      assert(await page.locator('textarea,input').evaluateAll(fields => fields.some(i => i.value === 'aGVsbG8=')));
    }
    if (slug === 'base64-file-converter') {
      await page.getByPlaceholder('Put your base64 file string here...').fill('aGVsbG8=');
      const downloadPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Download file' }).click();
      const download = await downloadPromise;
      assert(download.url().startsWith('blob:'), 'Raw input in download URL');
      await page.getByRole('button', { name: 'Preview image' }).click();
      assert((await page.locator('#previewContainer img').getAttribute('src')).startsWith('blob:'));
    }
    if (slug === 'regex-tester') {
      await page.getByPlaceholder('Put the regex to test').fill('sample-only');
      assert.equal(new URL(page.url()).search, '');
    }
    if (slug === 'ascii-text-drawer') {
      await expect(page.locator('[data-test-id=area-content]')).toContainText(/[^\s].*\n/);
    }
  }
  assert.deepEqual([...external], []);
  // Simulate a loaded third-party script without credentials or vendor traffic.
  // Only the reference response is instrumented. Sensitive responses are unmodified.
  const fixtureOrigin = 'https://reference-script.invalid';
  await page.route(fixtureOrigin + '/marker.js', route => route.fulfill({
    contentType: 'application/javascript', body: 'window.referenceScriptMarker = true;',
  }));
  await page.route(base + '/git-memo', async route => {
    const original = await route.fetch();
    const html = (await original.text())
      .replace('script-src &#39;self&#39;', 'script-src &#39;self&#39; ' + fixtureOrigin)
      .replace('</body>', '<script src="' + fixtureOrigin + '/marker.js"></script></body>');
    const headers = original.headers();
    if (headers['content-security-policy']) {
      headers['content-security-policy'] = headers['content-security-policy'].replace("script-src 'self'", "script-src 'self' " + fixtureOrigin);
    }
    await route.fulfill({ response: original, headers, body: html });
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(base + '/git-memo');
  await page.locator('#app[data-v-app]').waitFor();
  assert.equal(await page.evaluate(() => window.referenceScriptMarker), true);
  external.clear();
  current = 'jwt-parser';
  const sidebar = page.locator('.n-layout-sider');
  if ((await sidebar.boundingBox())?.width < 30) await page.getByRole('button', { name: 'Toggle menu' }).click();
  await page.locator('a[href="/jwt-parser"]').first().click();
  await page.locator('.tool-content textarea').waitFor();
  assert.equal(await page.evaluate(() => window.referenceScriptMarker), undefined, 'Reference Document survived');
  await page.locator('.tool-content textarea').fill('synthetic-invalid-token');
  assert.equal(new URL(page.url()).pathname, '/jwt-parser');
  assert.equal(new URL(page.url()).search, '');
  assert.deepEqual([...external], []);
  await page.goBack();
  await page.waitForURL('**/git-memo');
  external.clear();
  await page.goForward();
  await page.waitForURL('**/jwt-parser');
  assert.equal(await page.evaluate(() => window.referenceScriptMarker), undefined);
  assert.deepEqual([...external], []);
  assert.deepEqual(errors, []);
  console.log(`${slugs.length} mobile tool mounts, example calculations, clean reference → JWT navigation, Back/Forward and zero cross-origin requests passed`);
} finally {
  await browser.close();
}
