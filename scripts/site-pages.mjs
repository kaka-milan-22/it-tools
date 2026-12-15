import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';

const read = path => readFileSync(path, 'utf8');
const escape = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tag = (label, href) => `<a href="${escape(href)}">${escape(label)}</a>`;
const paragraph = value => `<p>${escape(value)}</p>`;

// Only these reference documents can opt in. New routes are private by default.
const referencePages = new Set(['git-memo', 'regex-memo']);
export function sitePages(base, env) {
  if (!/^\/(?:[\w-]+\/)*$/.test(base)) throw new Error('BASE_URL must be a directory path');
  const origin = new URL(env.SITE_ORIGIN || 'https://tools.kakacn.com');
  if (origin.protocol !== 'https:' || origin.href !== origin.origin + '/') throw new Error('Invalid SITE_ORIGIN');
  if (origin.hostname === 'it-tools.tech') throw new Error('SITE_ORIGIN points to the upstream site');
  const token = env.CLOUDFLARE_ANALYTICS_TOKEN || '';
  if (token && !/^[\da-f]{32}$/i.test(token)) throw new Error('Invalid Cloudflare beacon token');
  const guides = new Map(read('content/tool-guides.tsv').trim().split('\n').map(row => {
    const [slug, usage, detail, related, question, output] = row.split('\t');
    return [slug, { usage, detail, question, output, related: related.split(',') }];
  }));
  const messages = parse(read('locales/en.yml')).tools;
  const categories = JSON.parse(read('src/tools/categories.json'));
  const tools = new Map();
  const redirects = [];
  const routesByDirectory = new Map();
  for (const directory of Object.values(categories).flat()) {
    const entry = read(`src/tools/${directory}/index.ts`);
    const slug = entry.match(/path: '\/([\w-]+)'/)[1];
    if (tools.has(slug)) throw new Error('Duplicate public tool route: ' + slug);
    routesByDirectory.set(directory, slug);
    const definition = messages[slug];
    const title = definition?.searchTitle || definition?.title || entry.match(/name: '([^']+)'/)?.[1];
    const desc = definition?.description || entry.match(/description: '([^']+)'/)?.[1];
    const guide = guides.get(slug);
    if (!guide || !title || !desc) throw new Error('Missing tool content: ' + slug);
    const component = entry.match(/component: \(\) => import\('\.\/([^']+)'\)/)?.[1];
    tools.set(slug, { title, desc, component: '/src/tools/' + directory + '/' + component, ...guide });
    for (const [, alias] of (entry.match(/redirectFrom: \[([^\]]+)\]/)?.[1] || '').matchAll(/'\/([\w-]+)'/g)) redirects.push([alias, slug]);
  }
  if (tools.size !== guides.size) throw new Error('Unregistered tool guide');
  const brand = JSON.parse(read('content/site-brand.json'));
  const website = origin.origin + base;
  const maintainer = { '@type': 'Person', '@id': website + 'about#maintainer', name: brand.maintainer, url: website + 'about', sameAs: [brand.x] };
  const info = JSON.parse(read('content/site-pages.json'));
  const link = (label, slug) => tag(label, base + slug);
  const footer = '<nav aria-label="Site information">' + Object.entries(info).map(([slug, [title]]) => link(title, slug)).join(' · ') + '</nav>';
  const output = new Map();
  const sitemap = [];
  function page(slug, title, desc, body, kind, directory = '') {
    const url = origin.origin + base + slug;
    const safe = referencePages.has(slug);
    const crumbs = [{ '@type': 'ListItem', position: 1, name: 'IT Tools', item: origin.origin + base }];
    if (slug) crumbs.push({ '@type': 'ListItem', position: 2, name: title, item: url });
    const schema = { '@context': 'https://schema.org', '@graph': [
      { '@type': kind, name: title, description: desc, url, isPartOf: { '@id': website + '#website' }, ...(kind === 'WebApplication' ? { applicationCategory: 'DeveloperApplication', operatingSystem: 'Any', browserRequirements: 'JavaScript' } : {}) },
      ...(slug ? [{ '@type': 'BreadcrumbList', itemListElement: crumbs }] : []),
      { '@type': 'WebSite', '@id': website + '#website', name: brand.siteName, url: website, publisher: { '@id': maintainer['@id'] }, maintainer },
    ] };
    const fullTitle = title + ' | ' + brand.siteName;
    const attrs = safe ? ` data-reference-path="${base}${slug}" data-beacon="${token}"` : '';
    const csp = [
      "default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'none'",
      "style-src 'self' 'unsafe-inline'", "worker-src 'self' blob:", "media-src 'self' blob: data:",
      "font-src 'self' data:", "script-src 'self'" + (safe && token ? ' https://static.cloudflareinsights.com' : ''),
      "connect-src 'self'" + (safe && token ? ' https://cloudflareinsights.com' : ''),
      "img-src 'self' data: blob:",
      "frame-src 'self' blob:",
    ].join('; ');
    const meta = (attr, name, content) => `<meta ${attr}="${name}" content="${escape(content)}">`;
    const head = [
      meta('http-equiv', 'Content-Security-Policy', csp), `<title>${escape(fullTitle)}</title>`,
      meta('name', 'description', desc), `<link rel="canonical" href="${escape(url)}">`,
      ...Object.entries({ site_name: brand.siteName, title: fullTitle, description: desc, type: 'website', url, image: origin.origin + base + 'social-card.png' }).map(([key, val]) => meta('property', 'og:' + key, val)),
      ...Object.entries({ card: 'summary_large_image', site: '@' + new URL(brand.x).pathname.slice(1), title: fullTitle, description: desc, image: origin.origin + base + 'social-card.png' }).map(([key, val]) => meta('name', 'twitter:' + key, val)),
      !slug && env.GOOGLE_SITE_VERIFICATION ? meta('name', 'google-site-verification', env.GOOGLE_SITE_VERIFICATION) : '',
      '<script type="application/ld+json">' + JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>',
    ].join('\n');
    const bread = slug ? `<nav aria-label="Breadcrumb">${link('IT Tools', '')} / <span aria-current="page">${escape(title)}</span></nav>` : '';
    const article = `<article class="site-guide" id="site-guide"${attrs}>${bread}${body}${footer}</article>`;
    output.set((slug || 'index') + '.html', { head, csp, body: `<main class="site-intro"><h1>${escape(title)}</h1>${paragraph(desc)}${directory}</main>${article}` });
    sitemap.push(url);
  }
  const directory = Object.entries(categories).map(([category, entries]) => {
    const items = entries.map(entry => {
      const slug = routesByDirectory.get(entry);
      return '<li>' + link(tools.get(slug).title, slug) + '</li>';
    });
    return '<section><h2>' + escape(category) + '</h2><ul>' + items.join('') + '</ul></section>';
  }).join('');
  page('', brand.homeTitle, brand.homeDescription, '', 'CollectionPage', directory);
  for (const [slug, tool] of tools) {
    const links = tool.related.map(s => link(tools.get(s).title, s));
    const example = tool.output ? '<pre><code>' + escape(tool.output.replaceAll('\\n', '\n')) + '</code></pre>' : '';
    const heading = tool.question ? 'FAQ' : 'How it works and what to check';
    const question = tool.question ? '<h3>' + escape(tool.question) + '</h3>' : '';
    page(slug, tool.title, tool.desc, '<h2>Worked example</h2>' + paragraph(tool.usage) + example
      + '<h2>' + heading + '</h2>' + question + paragraph(tool.detail)
      + '<h2>Related tools</h2>' + links.join(' · '), 'WebApplication');
  }
  for (const [slug, [title, intro, detail, section]] of Object.entries(info)) {
    let extra = '';
    if (slug === 'about') extra = [tag('tools.kakacn.com', website), tag('KAKA’s fork on GitHub', brand.repository), tag('KAKA on X', brand.x), link('Open source attribution', 'attribution')].join(' · ');
    if (slug === 'about') {
      extra += `<section aria-labelledby="related-project"><h2 id="related-project"><img src="${base}lingotap.png" alt="" width="32" height="32" loading="lazy"> LingoTap</h2>
        <p>Learn English while browsing. Translate words in context and save vocabulary with the sentence you found it in.</p>
        <a href="https://lingotap.kakacn.com/?utm_source=ittools&amp;utm_medium=referral&amp;utm_campaign=related_projects" rel="noopener noreferrer">Explore LingoTap</a></section>`;
    }
    if (slug === 'attribution') extra = [
      tag('Corentin Thomasset on GitHub', 'https://github.com/CorentinTh'),
      tag('Upstream IT-Tools repository', 'https://github.com/CorentinTh/it-tools'),
      tag('Upstream IT-Tools on X', 'https://x.com/ittoolsdottech'),
      tag('Support Corentin on Buy Me a Coffee', 'https://www.buymeacoffee.com/cthmsst'),
      tag('Deployment source', brand.repository), link('GNU GPL v3', 'LICENSE.txt'),
    ].join(' · ');
    if (slug === 'contact') {
      extra = tag('Report a bug on GitHub', brand.repository + '/issues');
      const contact = env.SITE_CONTACT_URL && new URL(env.SITE_CONTACT_URL);
      if (contact && !['mailto:', 'https:'].includes(contact.protocol)) throw new Error('Invalid SITE_CONTACT_URL');
      if (contact) extra += ' · ' + tag('Contact the site operator', contact.href);
    }
    page(slug, title, intro, '<h2>' + escape(section) + '</h2>' + paragraph(detail) + extra, slug === 'contact' ? 'ContactPage' : slug === 'about' ? 'AboutPage' : 'WebPage');
  }
  return {
    name: 'static-site-pages', enforce: 'post',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const slug = new URL(req.url, 'http://localhost').pathname.slice(base.length);
        if (slug && (output.has(slug + '.html') || redirects.some(([alias]) => alias === slug) || slug.startsWith('c-'))) req.url = base + 'index.html';
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        const slug = url.pathname.slice(base.length);
        const target = redirects.find(([alias]) => alias === slug);
        if (target) {
          res.writeHead(301, { Location: base + target[1] });
          res.end();
          return;
        }
        if (output.has(slug + '.html')) req.url = base + slug + '.html' + url.search;
        next();
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        if (!context.server) return html;
        const path = (context.originalUrl || context.path).split('?')[0].slice(base.length).replace(/\/$/, '');
        const doc = output.get((path || 'index') + '.html');
        return doc ? html.replace('<!--site-head-->', () => doc.head.replace(/<meta http-equiv="Content-Security-Policy"[^>]+>/, '')).replace('<!--site-page-->', () => doc.body) : html;
      },
    },
    generateBundle(_, bundle) {
      const template = bundle['index.html'].source;
      const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
      for (const [name, { head, body }] of output) {
        const component = tools.get(name.slice(0, -5))?.component;
        const chunk = component && Object.values(bundle).find(asset => asset.type === 'chunk' && asset.facadeModuleId?.endsWith(component));
        const preload = chunk ? [...new Set([chunk.fileName, ...chunk.imports])].map(file => `<link rel="modulepreload" href="${base}${file}">`).join('') : '';
        const html = template.replace('</head>', () => preload + '</head>').replace('<!--site-head-->', () => head).replace('<!--site-page-->', () => body);
        if (name === 'index.html') bundle[name].source = html;
        else emit(name, html);
      }
      emit('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + sitemap.map(url => '<url><loc>' + escape(url) + '</loc></url>').join('') + '</urlset>');
      emit('robots.txt', 'User-agent: *\nDisallow:\n\nSitemap: ' + origin.origin + base + 'sitemap.xml\n');
      emit('404.html', '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width"><title>Page not found | IT Tools</title><body style="background:#191b20;color:#e4e4e2;font:1rem system-ui;padding:2rem"><h1>Page not found</h1>' + link('Browse tools', '') + '</body></html>');
      emit('LICENSE.txt', read('LICENSE'));
      emit('figlet/LICENSE.txt', read('node_modules/figlet/LICENSE.txt'));
      emit('_redirects', redirects.map(([alias, slug]) => `${base}${alias} ${base}${slug} 301`).join('\n') + '\n');
      const basePolicy = output.get('index.html').csp;
      const policyOverrides = [...referencePages].flatMap(slug => {
        const policy = output.get(slug + '.html').csp;
        return policy === basePolicy ? [] : [`${base}${slug}\n  ! Content-Security-Policy\n  Content-Security-Policy: ${policy}`];
      });
      emit('_headers', `/*
  Content-Security-Policy: ${basePolicy}
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Cache-Control: public, max-age=0, must-revalidate, no-transform

${base}assets/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable

${policyOverrides.join('\n\n')}
`);
      for (const font of readdirSync('node_modules/figlet/fonts').filter(n => n.endsWith('.flf'))) emit('figlet/' + font, readFileSync('node_modules/figlet/fonts/' + font));
    },
  };
}
