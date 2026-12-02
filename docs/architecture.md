# Architecture

A tool has two entry points on the same URL. The first HTTP response contains its English guide and metadata. Once JavaScript loads, Vue 3 mounts the interactive tool above the guide.

## From registry to route

The [category registry](../src/tools/categories.json) groups tool directories. Each tool supplies its own metadata and component. The [tool index](../src/tools/index.ts) and [Vue Router](../src/router.ts) build the browser routes. Components are loaded on demand. Use a tool’s public route when linking to it, since directory names and published slugs can differ.

## From route to HTML

During the Vite build, the [static page generator](../scripts/site-pages.mjs) reads the registry, [worked examples](../content/tool-guides.tsv) and [site pages](../content/site-pages.json). It emits HTML for 86 tools, the homepage and five information pages. Each indexable page has its own canonical, social metadata and JSON-LD. Tool guides include breadcrumbs, instructions and related links. Language selection is a client preference on the same URL.

The same build emits the sitemap, robots.txt, redirects, response headers and a 404 document. The [validator](../scripts/validate-site.mjs) checks the generated HTML and internal references. Pages serves these files directly from its CDN.

## Browser privacy boundary

The build restricts optional reference-page scripts to the Git and Regex cheatsheets. The router opens a fresh document when crossing the isolation boundary. This releases the old JavaScript context before mounting the destination tool. The [reference-page guard](../src/referencePrivacy.ts) also checks the pathname, query string, fragment and known local draft keys.

The [browser checks](../scripts/check-browser.mjs) visit the tool routes at a mobile viewport and exercise navigation into a sensitive tool, including Back and Forward. The cryptography and editor tests live beside their respective components in [src/tools](../src/tools).
