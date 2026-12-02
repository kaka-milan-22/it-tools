<picture>
    <source srcset="./.github/logo-dark.png" media="(prefers-color-scheme: light)">
    <source srcset="./.github/logo-white.png" media="(prefers-color-scheme: dark)">
    <img src="./.github/logo-dark.png" alt="logo">
</picture>

<p align="center">
Useful tools for developer and people working in IT. <a href="https://tools.kakacn.com">Open IT Tools</a>
</p>

## tools.kakacn.com 部署与运行

此 fork 的 Production 是 Git-connected Cloudflare Pages 项目 `it-tools`，关联域名为 `tools.kakacn.com` 和 `it-tools-7f1.pages.dev`。Pages Dashboard 管理现有分支、域名和自动部署。下方 upstream 的 Docker、Vercel 和其他自托管示例供参考。

完整工具 URL、测试数据、文件清单和剩余风险见[验收记录](docs/verification.md)。

### Architecture audit

基线 `d505845` 使用 Vue 3、Vue Router 4 history mode、Vite 4、Naive UI、UnoCSS、Pinia、vue-i18n 和 Vite PWA。原始 HTML 只有空的 app 容器和 upstream canonical。工具组件通过 dynamic import 加载，Title 和 Description 原先由浏览器更新。原始 robots 允许抓取，未提供 sitemap。GitHub Actions 执行 CI、分片 E2E、定时 Docker build 和 tag release。Production Git 部署由 Pages 单独管理。

86 个工具的路由由 Vue Router 和 SSG 共用的 `src/tools/categories.json` 注册。完整 URL 清单在 build 产物 `dist/sitemap.xml`，工具及示例可对照 `content/tool-guides.tsv`。每行的首列加上前缀 `/` 即工具的原始路径。七个旧别名由注册表生成 HTTP 301。主要依赖还包括 CryptoJS、node-forge、bcryptjs、Monaco、highlight.js、mathjs 和 OUI 数据。基线包含可选 Plausible，以及从 unpkg 下载 FIGlet 字体的请求。GitHub、X 和 Buy Me a Coffee 链接指向 upstream；网站所有者的联系地址单独配置。

### Build、测试与部署

使用 Node 20 与 package.json 锁定的 pnpm 9.11。安装依赖并构建后，在 `dist` 中检查每个工具的 HTML。Vue 在客户端挂载原工具；技术说明、标题、canonical、social metadata、JSON-LD、breadcrumb 和相关链接已在原始响应内。语言选择是同一 URL 下的客户端偏好；索引版使用英文，没有独立翻译 URL，因此没有 hreflang 别名。

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test:unit --run
corepack pnpm build
node scripts/validate-site.mjs
```

现有 Pages pipeline 使用上面的 build，输出目录 `dist`。维持 Dashboard 的 Git 连接、Production branch 和自动部署设置。这里的 `_redirects` 仅包含历史路径跳转；Pages 的 clean URL 解析负责寻找同名 HTML，根目录的 `404.html` 负责未知路径。所有页面使用同一主域的 canonical。Commit 到已连接 Production branch 会触发真实发布，发布前应使用既有 Preview 流程验收。部署本 fork 时请向用户提供这一版本的完整对应源码，并保留 GPL 和各依赖 notices。[Cloudflare Pages 路由](https://developers.cloudflare.com/pages/configuration/serving-pages/)

在仓库根目录运行 `wrangler pages dev --cwd cloudflare/pages --port 8788`，使用专属 Pages preview 配置。此配置放在子目录，Production 继续使用 Dashboard 的 Git build 设置。单独的 `wrangler.workers.toml` 可通过 `wrangler dev --local --config wrangler.workers.toml --port 8789` 验证等价的 Workers Static Assets 行为。此配置只指定 assets directory、clean URLs 和 404，不含 Worker entry、数据库或付费服务。当前 Pages 发布流程无需调用 Workers deploy。[Workers SSG](https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/) · [Static Assets 计费](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)

用 `TEST_ORIGIN=http://127.0.0.1:8788 node scripts/check-browser.mjs` 检查 86 个移动端页面、典型计算、Base64 文件路径和跨 Document 隔离。默认使用本机 Chrome。用 `BASE_URL=http://127.0.0.1:8788 NO_WEB_SERVER=true corepack pnpm exec playwright test --project=chromium` 运行 upstream Chromium E2E。上线后还要从无登录态网络访问首页、工具、sitemap、robots 和不存在的 URL，并在 Search Console 检查真实索引与 Core Web Vitals。

### Build environment

变量通过 Pages build environment 或执行 build 的进程环境传入。修改后重新 build。仅配置应用公开标识符。Cloudflare API Token、Google 账户凭据和其他服务端 Secret 不属于本项目的前端配置。

| 变量 | 行为 |
| --- | --- |
| `SITE_ORIGIN` | Canonical HTTPS origin，默认 `https://tools.kakacn.com` |
| `SITE_CONTACT_URL` | 经运营者确认的 HTTPS 联系页或 mailto 地址；空值会在 Contact 页明确说明 |
| `GOOGLE_SITE_VERIFICATION` | Search Console 提供的 meta content，仅写入首页 |
| `CLOUDFLARE_ANALYTICS_TOKEN` | Web Analytics 的公开 site token；空值关闭 |

### Google Search Console

先检查匿名 GET 能取得 IT-Tools 首页。若仍重定向到 Cloudflare Access，需由运营者决定并配置公开页面的访问策略。然后在 Search Console 添加 `https://tools.kakacn.com/` URL-prefix property，选择 HTML tag，将真实 content 填入 `GOOGLE_SITE_VERIFICATION`。部署后查看原始 HTML，点击 Verify，并在 Sitemaps 提交 `https://tools.kakacn.com/sitemap.xml`。Domain property 使用 DNS TXT 验证。保留验证记录。用 URL Inspection 的 live test 检查 JSON Formatter 和另一个工具的 canonical、状态码和页面内容。[Google 验证文档](https://support.google.com/webmasters/answer/9008080)

### Cloudflare Web Analytics

在 Web Analytics 添加主域，选择手动 JS Snippet installation，从 Manage site 复制 beacon 的 site token，填入 `CLOUDFLARE_ANALYTICS_TOKEN`。关闭 zone 自动 beacon 注入及会在全站加载第三方脚本的其他规则。清洁浏览器会话访问 Git cheatsheet 或 Regex cheatsheet，检查 Network 中出现 beacon；从该页进入 JWT 或 Password 工具后再次检查。集成只使用 page beacon，不注册工具输入、剪贴板或表单事件。带 query、fragment 或已有受保护本地草稿的会话跳过采集。Web Analytics 使用无 Cookie 的流量统计。[Cloudflare 设置步骤](https://developers.cloudflare.com/web-analytics/get-started/) · [Cloudflare 隐私说明](https://developers.cloudflare.com/web-analytics/about/)

### 运维边界

本站保留原项目的 GitHub Fork 和 GPL-3.0 attribution。同步前在独立分支审查 upstream 单个 commit 的依赖、测试和影响范围，优先选择 security patch、bug fix 或明确需要的工具，并回归本站 SSG、路由、安全策略和 Pages 配置。

Web Analytics 只代表允许统计的参考页流量，站点整体 Organic Traffic 以 Search Console 为准。部分原工具会把 JSON、YAML、HTML 或网络数据存入 browser storage；共用设备应清理站点数据。访问日志、Cloudflare Access 和 CDN 规则由运营者控制。不要为公开站点启用记录完整 URL query、请求体或 DOM 的额外采集。源码中的 Contact 缺省值没有代填运营者身份。Lighthouse 是单机实验室测量；Production p75 INP、LCP 和 CLS 需要上线后的 field data。[Core Web Vitals](https://web.dev/articles/vitals)

## Upstream functionalities and roadmap

Please check the [issues](https://github.com/CorentinTh/it-tools/issues) to see if some feature listed to be implemented.

You have an idea of a tool? Submit a [feature request](https://github.com/CorentinTh/it-tools/issues/new/choose)!

## Upstream self-host examples

Self host solutions for your homelab

**From docker hub:**

```sh
docker run -d --name it-tools --restart unless-stopped -p 8080:80 corentinth/it-tools:latest
```

**From github packages:**

```sh
docker run -d --name it-tools --restart unless-stopped -p 8080:80 ghcr.io/corentinth/it-tools:latest
```

**Other solutions:**

- [Cloudron](https://www.cloudron.io/store/tech.ittools.cloudron.html)
- [Tipi](https://www.runtipi.io/docs/apps-available)
- [Unraid](https://unraid.net/community/apps?q=it-tools)

## Contribute

### Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) with the following extensions:

- [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur)
- [TypeScript Vue Plugin (Volar)](https://marketplace.visualstudio.com/items?itemName=Vue.vscode-typescript-vue-plugin).
- [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)
- [i18n Ally](https://marketplace.visualstudio.com/items?itemName=lokalise.i18n-ally)

with the following settings:

```json
{
  "editor.formatOnSave": false,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "i18n-ally.localesPaths": ["locales", "src/tools/*/locales"],
  "i18n-ally.keystyle": "nested"
}
```

### Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [TypeScript Vue Plugin (Volar)](https://marketplace.visualstudio.com/items?itemName=Vue.vscode-typescript-vue-plugin) to make the TypeScript language service aware of `.vue` types.

If the standalone TypeScript plugin doesn't feel fast enough to you, Volar has also implemented a [Take Over Mode](https://github.com/johnsoncodehk/volar/discussions/471#discussioncomment-1361669) that is more performant. You can enable it by the following steps:

1. Disable the built-in TypeScript Extension
   1. Run `Extensions: Show Built-in Extensions` from VSCode's command palette
   2. Find `TypeScript and JavaScript Language Features`, right click and select `Disable (Workspace)`
2. Reload the VSCode window by running `Developer: Reload Window` from the command palette.

### Project Setup

```sh
pnpm install
```

### Compile and Hot-Reload for Development

```sh
pnpm dev
```

### Type-Check, Compile and Minify for Production

```sh
pnpm build
```

### Run Unit Tests with [Vitest](https://vitest.dev/)

```sh
pnpm test
```

### Lint with [ESLint](https://eslint.org/)

```sh
pnpm lint
```

### Create a new tool

To create a new tool, there is a script that generate the boilerplate of the new tool, simply run:

```sh
pnpm run script:create:tool my-tool-name
```

The scaffold creates the files in `src/tools`. Register the directory in `src/tools/categories.json`, implement the tool and add its worked example to `content/tool-guides.tsv`.

## Contributors

Big thanks to all the people who have already contributed!

[![contributors](https://contrib.rocks/image?repo=corentinth/it-tools&refresh=1)](https://github.com/corentinth/it-tools/graphs/contributors)

## Credits

Coded with ❤️ by [Corentin Thomasset](https://corentin.tech?utm_source=it-tools&utm_medium=readme).

This project is continuously deployed using [vercel.com](https://vercel.com).

Contributor graph is generated using [contrib.rocks](https://contrib.rocks/preview?repo=corentinth/it-tools).

<a href="https://www.producthunt.com/posts/it-tools?utm_source=badge-featured&utm_medium=badge&utm_souce=badge-it&#0045;tools" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=345793&theme=light" alt="IT&#0032;Tools - Collection&#0032;of&#0032;handy&#0032;online&#0032;tools&#0032;for&#0032;devs&#0044;&#0032;with&#0032;great&#0032;UX | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
<a href="https://www.producthunt.com/posts/it-tools?utm_source=badge-top-post-badge&utm_medium=badge&utm_souce=badge-it&#0045;tools" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-badge.svg?post_id=345793&theme=light&period=daily" alt="IT&#0032;Tools - Collection&#0032;of&#0032;handy&#0032;online&#0032;tools&#0032;for&#0032;devs&#0044;&#0032;with&#0032;great&#0032;UX | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>

## License

This project is under the [GNU GPLv3](LICENSE).
