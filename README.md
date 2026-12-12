<p align="center"><a href="README.md" lang="en">English</a> | <a href="README.zh-CN.md" lang="zh-CN">简体中文</a></p>

<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/logo-white.png">
    <img src="./.github/logo-dark.png" alt="IT Tools" width="260">
  </picture>
</h1>

<p align="center">Free, open-source, privacy-first developer tools.</p>

<p align="center">
  <img src="./docs/badges.svg" alt="License: GPL-3.0 · Tools: 86 · Hosting: Cloudflare Pages · Privacy: First" width="530">
</p>

<p align="center">
  <a href="https://tools.kakacn.com/">Live website</a> ·
  <a href="https://github.com/kaka-milan-22/it-tools">GitHub</a> ·
  <a href="https://x.com/kakadevops">X</a>
</p>

Format a payload, check a subnet or compare two hashes in your browser. Each tool has its own shareable URL and a worked example. KAKA maintains this fork of IT-Tools for developers who want small, focused utilities they can use immediately or run locally.

## Live demo

Try the [JSON formatter](https://tools.kakacn.com/json-prettify) with `{"b":2,"a":1}`, or enter `192.0.2.17/28` in the [IPv4 subnet calculator](https://tools.kakacn.com/ipv4-subnet-calculator) to find the network address `192.0.2.16` and broadcast address `192.0.2.31`.

## Key features

| Tools for everyday work | Privacy and availability |
| --- | --- |
| **86 developer tools** for inspecting, converting and generating data. | **Browser-side processing** for tasks such as hashing text, formatting JSON and decoding Base64. |
| **Direct access** to every tool without ads or registration. | **Global CDN** delivery of static pages and assets through Cloudflare Pages. |
| **Worked examples** and related tools on each tool page. | **Open source** under GNU GPL-3.0, with source and tests available for local use. |

## Improvements over upstream

This fork adds the following changes to its upstream baseline.

- **Searchable tool guides.** The build produces 92 indexable HTML pages. Crawlers and readers can access headings, examples and related links before JavaScript runs.
- **Sensitive-page isolation.** CSP limits script sources. Navigation across the reference-page privacy boundary loads a fresh document so scripts from the previous page cannot follow users into a tool handling secrets.
- **BIP39 validation.** The mnemonic tool accepts the five standard entropy sizes from 128 to 256 bits and verifies the checksum when decoding a phrase.
- **Unbiased token generation.** The Token Generator uses Web Crypto’s `getRandomValues()` and rejection sampling for the selected alphabet.
- **Explicit hash algorithms.** Hash and HMAC distinguish FIPS 202 SHA-3 from legacy Keccak. Existing Keccak digests can still be reproduced.
- **Editor paste hardening.** A ProseMirror security fix and a browser regression test cover HTML paste, formatting, undo and export. The test checks that pasted event attributes are absent from the editor and its output.

## Tool categories

| Category | Try a tool | Category | Try a tool |
| --- | --- | --- | --- |
| Crypto | [Hash text](https://tools.kakacn.com/hash-text) | Network | [MAC address lookup](https://tools.kakacn.com/mac-address-lookup) |
| Converter | [Base64 strings](https://tools.kakacn.com/base64-string-converter) | Measurement | [Temperature converter](https://tools.kakacn.com/temperature-converter) |
| Web | [JWT parser](https://tools.kakacn.com/jwt-parser) | Math | [Percentage calculator](https://tools.kakacn.com/percentage-calculator) |
| Development | [Git cheatsheet](https://tools.kakacn.com/git-memo) | Text | [Text diff](https://tools.kakacn.com/text-diff) |
| Images and videos | [WiFi QR code](https://tools.kakacn.com/wifi-qrcode-generator) | Data | [IBAN validator](https://tools.kakacn.com/iban-validator-and-parser) |

## Quick start

Use Node.js 24.24.0 with Corepack. The repository pins pnpm 9.11.0.

```sh
git clone https://github.com/kaka-milan-22/it-tools.git
cd it-tools
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open the local URL printed by Vite.

## Development

Run the checks for a change from the repository root.

```sh
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test:unit --run
corepack pnpm build
corepack pnpm exec playwright install chromium
corepack pnpm test:e2e --project=chromium
```

To contribute a tool, run `corepack pnpm run script:create:tool my-tool-name`, register it in the [category registry](src/tools/categories.json) and add a worked example to the [tool guides](content/tool-guides.tsv). Include a test for the behavior you changed and open a pull request against this fork.

Submit ordinary bugs and feature suggestions through [Issues](https://github.com/kaka-milan-22/it-tools/issues/new/choose). For suspected vulnerabilities, use [GitHub Private Vulnerability Reporting](https://github.com/kaka-milan-22/it-tools/security/advisories/new). Never post real passwords, private keys, mnemonic phrases or tokens in public issues.

## Deployment

`corepack pnpm build` writes a static site to `dist/`. The live site uses Cloudflare Pages’ Git integration to deploy `main`. For a local Pages preview, build settings or a post-deploy check, see the [deployment guide](docs/deployment.md).

## Security and privacy

The current production deployment runs without client-side analytics. Cloudflare serves the HTTP requests. Some tools keep drafts in browser storage, so clear site data after working on a shared device. Use public test vectors when reporting cryptography issues and remove secrets from bug reports. [Privacy policy](https://tools.kakacn.com/privacy)

Automated tests cover cryptographic vectors, editor paste handling, page isolation and browser requests. Dependency advisories remain under review for browser reachability and build-time exposure.

## Documentation

- [Architecture](docs/architecture.md) — follow a tool from its registry entry to a static page and an interactive Vue component.
- [Deployment](docs/deployment.md) — build locally, preview Pages routing and verify a deployed site.
- [Verification record](docs/verification.md) — historical measurements and the original acceptance checklist (Chinese).

## Maintainer

**KAKA** independently maintains this fork and operates [tools.kakacn.com](https://tools.kakacn.com/). Find KAKA on [X](https://x.com/kakadevops).

## Upstream attribution

IT-Tools was created by **Corentin Thomasset** and developed with the upstream community. See the [original repository](https://github.com/CorentinTh/it-tools), [upstream contributors](https://github.com/CorentinTh/it-tools/graphs/contributors) and [attribution page](https://tools.kakacn.com/attribution) for credits and original author links.

## License

IT Tools is distributed under the [GNU General Public License v3.0](LICENSE). Preserve the license and copyright notices when redistributing the project.
