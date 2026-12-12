# Deploying IT Tools

Production uses the Git-connected Cloudflare Pages project `it-tools`. Its production branch is `main`, its custom domain is `tools.kakacn.com`, and its Pages hostname is `it-tools-7f1.pages.dev`. Branch and domain settings are managed in the Pages dashboard.

## Build and preview

From the repository root, use Node.js 24.24.0 and the pinned pnpm version.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm build
```

Pages reads the Node.js version from `.nvmrc`. Keep any dashboard `NODE_VERSION` override aligned with that file and set `PNPM_VERSION` to `9.11.0` when pinning the Pages installer.

Publish the contents of `dist/`. The production build includes static SEO validation. To exercise Pages routing locally with Wrangler installed, run:

```sh
wrangler pages dev --cwd cloudflare/pages --port 8788
```

With the preview running, use a second terminal for HTTP checks and mobile browser tests. The browser check expects Chrome by default.

```sh
TEST_ORIGIN=http://127.0.0.1:8788 node scripts/validate-site.mjs
TEST_ORIGIN=http://127.0.0.1:8788 node scripts/check-browser.mjs
BASE_URL=http://127.0.0.1:8788 NO_WEB_SERVER=true corepack pnpm test:e2e --project=chromium
```

The [Pages preview configuration](../cloudflare/pages/wrangler.toml) is separate from the dashboard-managed production build. The [Workers Static Assets configuration](../wrangler.workers.toml) is also available for local routing comparisons.

## Public build settings

Set public values in the build environment and rebuild for changes to take effect. Keep service credentials out of frontend configuration.

| Variable | Purpose |
| --- | --- |
| `SITE_ORIGIN` | HTTPS origin for canonical URLs. Defaults to `https://tools.kakacn.com`. Set this for your own deployment. |
| `SITE_CONTACT_URL` | Optional HTTPS or mailto link on the Contact page. |
| `GOOGLE_SITE_VERIFICATION` | Optional Search Console HTML-tag verification value on the homepage. |
| `CLOUDFLARE_ANALYTICS_TOKEN` | Optional public token for the two eligible reference pages. Production leaves it empty and keeps Cloudflare’s automatic beacon injection disabled. |

For Search Console, verify the URL-prefix property using the homepage tag or the Google-provided HTML file at the site root. Keep the selected verification mechanism in place after verification. Submit `/sitemap.xml` and use URL Inspection to check a tool’s canonical and rendered content.

## Release checks

Review a Pages preview before merging. A push to the connected production branch triggers automatic deployment. Match the successful Pages deployment to the Git commit, then run the HTTP validator with `TEST_ORIGIN=https://tools.kakacn.com` against the matching local build. It checks indexable routes, historical redirects, discovery files and missing pages. Pages clean URLs resolve tool HTML and the top-level `404.html` handles unknown paths.

Keep a known-good deployment ID and Git commit together for rollback. If reverting a production deployment, reconcile the connected branch before the next automatic build. When distributing a modified build, retain copyright notices and provide the corresponding source under the project license.

## Fork version numbers

Release versions use the UTC+8 release date in `YYYY.M.D` format, without leading zeros. The first version for December 3, 2026 is `2026.12.3`. Additional releases that day use `2026.12.3-r.2`, `2026.12.3-r.3` and so on. These suffixes are valid SemVer and Docker tag syntax. SemVer sorts a suffixed revision below the bare date, so use Git history for chronological release order.

Fetch the fork's tags before running `corepack pnpm release --dry-run`. The script checks the package version and local tags before proposing a version. The interactive release command creates a local version commit and tag. Pushing a matching `v*.*.*` tag triggers the inherited release workflow, which targets upstream container names. A normal Pages deployment needs only a branch push. Workbox revisions and hashed assets determine PWA cache updates independently of the package version.
