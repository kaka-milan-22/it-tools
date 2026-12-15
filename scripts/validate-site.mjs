// Run after build. Checks the HTML served before any browser JavaScript runs.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = name => readFileSync('dist/' + name, 'utf8');
const urls = new JSDOM(read('sitemap.xml'), { contentType: 'text/xml' }).window.document;
const locations = [...urls.querySelectorAll('url > loc')].map(node => new URL(node.textContent));
const root = locations[0];
assert.equal(urls.documentElement.namespaceURI, 'http://www.sitemaps.org/schemas/sitemap/0.9');
assert.equal(urls.documentElement.localName, 'urlset');
assert.equal(root.href, new URL(process.env.BASE_URL || '/', process.env.SITE_ORIGIN || 'https://tools.kakacn.com').href);
const paths = new Set(locations.map(u => u.pathname));
assert.equal(paths.size, locations.length);
assert.equal(read('robots.txt'), `User-agent: *\nDisallow:\n\nSitemap: ${root.href}sitemap.xml\n`);
const manifest = JSON.parse(read('manifest.webmanifest'));
assert.equal(new URL(manifest.start_url, root).href, root.href);
assert.equal(new URL(manifest.scope, root).href, root.href);
for (const icon of manifest.icons) {
  const asset = new URL(icon.src, root);
  assert.equal(asset.origin, root.origin);
  assert(existsSync('dist/' + asset.pathname.slice(root.pathname.length)));
}
const metadata = new Map();
const headings = new Set();
const homeLinks = new Set();
function snapshot(doc) {
  return [doc.title, doc.querySelector('meta[name=description]').content, doc.querySelector('link[rel=canonical]').href,
    doc.querySelector('h1').textContent, JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)];
}
const titles = new Set();
const descriptions = new Set();
let toolCount = 0;
let linkCount = 0;
for (const url of locations) {
  assert.equal(url.origin, root.origin);
  assert(!url.search && !url.hash);
  assert(!url.pathname.endsWith('.html') && (url.href === root.href || !url.pathname.endsWith('/')));
  const slug = url.pathname.slice(root.pathname.length);
  const dom = new JSDOM(read((slug || 'index') + '.html'), { url: url.href });
  const doc = dom.window.document;
  assert.equal(doc.querySelectorAll('h1').length, 1, slug);
  assert(doc.querySelector('h2'), slug);
  assert.doesNotMatch(doc.head.innerHTML, /it-tools\.tech|ittoolsdottech|cthmsst/i);
  assert(!doc.querySelector('meta[name="robots"]')?.content.includes('noindex'));
  assert.equal(doc.querySelectorAll('link[rel=canonical]').length, 1);
  assert.equal(doc.querySelector('meta[property="og:url"]').content, url.href);
  for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
    assert.equal(doc.querySelector(selector).content, root.href + 'social-card.png');
    assert(existsSync('dist/social-card.png'));
  }
  assert.equal(doc.querySelector('link[rel=canonical]').href, url.href);
  assert(!titles.has(doc.title) && doc.title, slug);
  titles.add(doc.title);
  const description = doc.querySelector('meta[name=description]').content;
  assert(description && !descriptions.has(description), slug);
  descriptions.add(description);
  for (const key of ['og:title', 'og:url', 'og:type', 'og:image', 'og:description', 'twitter:card', 'twitter:title', 'twitter:image', 'twitter:description']) {
    assert(doc.querySelector(`meta[name="${key}"],meta[property="${key}"]`)?.content, slug + ' ' + key);
  }
  const data = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
  const heading = doc.querySelector('h1').textContent.trim();
  assert(heading && !headings.has(heading), slug);
  headings.add(heading);
  assert.equal(data[0].name, heading, slug);
  assert.equal(data[0].url, url.href, slug);
  assert.equal(data[0].description, description, slug);
  const trail = data.find(item => item['@type'] === 'BreadcrumbList');
  if (slug) {
    assert.deepEqual(trail.itemListElement.map(item => [item.position, item.item]), [[1, root.href], [2, url.href]], slug);
  } else {
    assert(!trail);
    for (const link of doc.querySelectorAll('a[href]')) homeLinks.add(link.href);
  }
  metadata.set(url.pathname, snapshot(doc));
  if (data[0]['@type'] === 'WebApplication') {
    toolCount++;
    assert(doc.querySelector('nav[aria-label=Breadcrumb]'));
    assert(doc.querySelector('.site-intro p')?.textContent.trim());
    const sections = [...doc.querySelectorAll('#site-guide h2')];
    assert(sections.find(h => h.textContent === 'Worked example')?.nextElementSibling?.textContent.trim());
    assert(sections.find(h => h.textContent === 'Related tools')?.nextElementSibling?.matches('a[href]'));
  }
  for (const el of doc.querySelectorAll('a[href],link[href],script[src]')) {
    const dest = new URL(el.href || el.src, url);
    if (dest.origin !== url.origin) continue;
    linkCount++;
    assert(paths.has(dest.pathname) || existsSync('dist/' + dest.pathname.slice(root.pathname.length)), url.pathname + ' -> ' + dest);
  }
  dom.window.close();
}
for (const url of locations.slice(1)) assert(homeLinks.has(url.href), 'Missing homepage link: ' + url.href);
const guides = readFileSync('content/tool-guides.tsv', 'utf8').trim().split('\n');
assert.equal(toolCount, guides.length);
console.log(`${toolCount} tools, ${locations.length} unique canonical pages, ${linkCount} internal link and asset references passed`);

if (process.env.TEST_ORIGIN) {
  const local = new URL(process.env.TEST_ORIGIN);
  const get = path => fetch(new URL(path, local), { redirect: 'manual' });
  for (const { pathname } of locations) {
    const response = await get(pathname);
    assert.equal(response.status, 200, pathname);
    assert(response.headers.get('content-type').includes('text/html'), pathname);
    const live = new JSDOM(await response.text(), { url: root.origin + pathname });
    assert.deepEqual(snapshot(live.window.document), metadata.get(pathname), pathname);
    live.window.close();
  }
  for (const [path, type] of [['robots.txt', 'text/plain'], ['sitemap.xml', 'xml']]) {
    const response = await get(root.pathname + path);
    assert.equal(response.status, 200, path);
    assert(response.headers.get('content-type').includes(type), path);
    assert.equal(await response.text(), read(path));
  }
  for (const line of read('_redirects').trim().split('\n')) {
    const [source, target] = line.split(' ');
    const response = await get(source);
    assert.equal(response.status, 301, source);
    assert.equal(new URL(response.headers.get('location'), local).pathname, target);
  }
  const manifestResponse = await get(root.pathname + 'manifest.webmanifest');
  assert.equal(manifestResponse.status, 200);
  assert.match(manifestResponse.headers.get('content-type'), /json/i);
  assert.deepEqual(await manifestResponse.json(), manifest);
  const toolPath = root.pathname + 'hash-text';
  for (const variant of [toolPath + '/', toolPath + '.html']) {
    const response = await get(variant);
    assert([301, 307, 308].includes(response.status), variant);
    assert.equal(new URL(response.headers.get('location'), local).pathname, toolPath);
  }
  for (const suffix of ['', '.xml', '.txt', '.json']) {
    const missing = await get(root.pathname + 'nonexistent-test-page' + suffix);
    assert.equal(missing.status, 404, suffix);
    assert((await missing.text()).includes('Page not found'));
  }
  console.log(`HTTP on ${local.host}: all canonical paths, redirects, discovery files and 404 passed`);
}
