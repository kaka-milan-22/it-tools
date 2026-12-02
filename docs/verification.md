# Cloudflare 静态站验收记录

2026-12-03，本机验收。Git 基线为 `d505845`。原站和部署资料、配置步骤、技术栈及许可说明见 [README](../README.md)。此记录针对当前工作树和本地 Cloudflare runtime，Production 的真实用户指标与账户状态须在部署后单独确认。

## 架构与实施

审计时，匿名访问曾进入 Cloudflare Access；后续复测主域已返回 upstream SPA。复测中首页的 canonical 仍指向 it-tools.tech，sitemap 路径返回 HTML，未知地址返回 200。Dashboard 提供的信息显示 `it-tools` 为 Git-connected Pages 项目，生产域名为 tools.kakacn.com，Pages 域名为 it-tools-7f1.pages.dev。

保留 Vue、工具组件、站内搜索、主题切换和原 URL，在 Vite build 读取注册表和英文内容，输出可直接阅读的 HTML。按工具加载应用代码，按需加载其他语言和侧栏。Pages 现有 Git 发布流程继续使用 dist。Workers 配置使用 assets-only，两个目标共用相同的 HTML、headers 和 redirect 规则。原版 Nginx、Docker 和 GitHub release 文件保留在仓库中。

敏感页面和未知工具使用第一方 CSP，第三方 allowlist 仅含两个只读参考页。独立 Document navigation 保护跨路由切换。Base64 文件下载及预览使用 Blob URL，Regex 不再把表达式写入 query，Token Generator 使用 Web Crypto rejection sampling。Cloudflare zone 自动脚本、全域日志仍需运营者审核。

## 验证范围

静态校验解析 sitemap XML、HTML 和 Schema.org graph，检查所有 canonical 路由、唯一标题及描述、metadata、heading、breadcrumb、相关链接和同源资源路径。HTTP 检查逐一取回所有收录页、7 条历史别名、robots、sitemap 及未知路径，分别对 Pages 和 Workers Static Assets 运行。

移动端以 390 × 844 的 Chrome viewport 逐页挂载 86 个工具并检测横向 viewport overflow、page errors 和第三方请求。额外校验 JSON 排序、YAML 格式化、Base64 编解码与 Blob 下载、SHA-256 已知答案、CIDR broadcast、Cron、UUID v4、Regex URL 和 FIGlet。导航测试在参考页实际执行受控的跨源脚本，随后通过工具菜单进入 JWT，检查 Document 隔离及 Back/Forward。另验证中文切换、离线 JWT 和 RSA 公私钥生成。真实摄像头硬件、所有参数排列不属于这些测试的覆盖范围。

Dependency audit 以同一 lockfile 运行。更新 CryptoJS、DOMPurify 和 node-forge 后，production dependency graph 报告 0 critical、51 high、43 moderate、8 low；含 dev 的完整 graph 报告 7 critical、97 high、85 moderate、17 low。这些是 registry advisory 计数，包含传递依赖，不能据此判断每项在 browser bundle 中可达。升级剩余编辑器、解析器和构建工具仍需单独回归。


## 测试结果

| 检查 | 结果 |
| --- | --- |
| Build / Type Check | 通过。Vite 继续提示少数大型 lazy chunk，包括 Monaco text diff 和 MAC OUI 数据 |
| Lint / Unit | 0 errors，3 个既有 UnoCSS 排序 warnings；34 个测试文件、140 项通过 |
| E2E | Chromium、Firefox、WebKit 各 61/61。Chromium 使用项目锁定的 runner；本机 Firefox 启动超时，改在本地 Linux 容器用项目版本完成；WebKit 使用适配此版 macOS 的单独 runner 运行相同断言 |
| SEO / sitemap / broken links | 92 个唯一 canonical 页面、86 个工具、2,203 个站内链接及资源引用通过；Pages 和 Workers 两套本地 HTTP 检查通过 |
| Mobile / security | 两套 runtime 均完成 86 个移动端挂载、重点示例、跨 Document 脚本标记与请求检查；默认配置时工具页外部请求数为 0 |
| Lighthouse mobile | Pages 本地 runtime，Lighthouse 12.8.2，两个代表页面各 3 次，结果见下表 |

| 页面 | LCP 中位数（范围） | CLS | Performance 中位数 | Accessibility | SEO |
| --- | --- | --- | --- | --- | --- |
| JSON Formatter | 2.42 s（2.41–2.86 s） | 0 | 95 | 94 | 100 |
| JWT Decoder | 2.41 s（0.76–2.41 s） | 0 | 95 | 93 | 100 |

JSON Formatter 有一次超过 2.5 s。实验室测量覆盖上述两个页面；Production p75 LCP、CLS、INP 需部署并积累真实用户数据。Search Console 验证、Cloudflare beacon 实际入账均未做账户级验证。完整的依赖升级、真实运营者联系方式及真实流量验证是剩余发布事项。

## Production P0 复核

匿名 curl 复现了 Production 首页与 /hash-text 共用 upstream canonical、空 app 容器、sitemap 返回 HTML、未知路径返回 200，以及 robots 缺少 sitemap 声明。原分享图虽为同源 PNG，图内也带 upstream 域名。新的同源分享图为 social-card.png；原作者社交和资助链接保留在 Attribution 或 upstream 项目上下文。

构建现在使用 Router 与 SSG 共用的工具分类清单，并将原始 HTML 和 sitemap 校验纳入 build。两个本地 Cloudflare runtime 都通过 92 个 canonical 页面、2,203 个站内引用、sitemap XML、精确 robots 文本、manifest JSON 和缺失资源 404 检查。Pages 将 /hash-text/ 与 /hash-text.html 以 308 跳转到 /hash-text，Workers 本地使用 307。Lint 0 errors、3 个既有 warnings，Type Check 通过，140 项 Unit Tests、61 项 Chromium E2E、86 个移动端工具挂载通过。本轮没有发布或推送。

## 工具目录

| 工具 | 原始 URL |
| --- | --- |
| ASCII Art Text Generator | [/ascii-text-drawer](https://tools.kakacn.com/ascii-text-drawer) |
| Integer base converter | [/base-converter](https://tools.kakacn.com/base-converter) |
| Base64 file converter | [/base64-file-converter](https://tools.kakacn.com/base64-file-converter) |
| Base64 string encoder/decoder | [/base64-string-converter](https://tools.kakacn.com/base64-string-converter) |
| Basic auth generator | [/basic-auth-generator](https://tools.kakacn.com/basic-auth-generator) |
| Bcrypt | [/bcrypt](https://tools.kakacn.com/bcrypt) |
| Benchmark builder | [/benchmark-builder](https://tools.kakacn.com/benchmark-builder) |
| BIP39 passphrase generator | [/bip39-generator](https://tools.kakacn.com/bip39-generator) |
| Camera recorder | [/camera-recorder](https://tools.kakacn.com/camera-recorder) |
| Case converter | [/case-converter](https://tools.kakacn.com/case-converter) |
| Chmod calculator | [/chmod-calculator](https://tools.kakacn.com/chmod-calculator) |
| Chronometer | [/chronometer](https://tools.kakacn.com/chronometer) |
| Color converter | [/color-converter](https://tools.kakacn.com/color-converter) |
| Crontab generator | [/crontab-generator](https://tools.kakacn.com/crontab-generator) |
| Date-time converter | [/date-converter](https://tools.kakacn.com/date-converter) |
| Device information | [/device-information](https://tools.kakacn.com/device-information) |
| Docker run to Docker compose converter | [/docker-run-to-docker-compose-converter](https://tools.kakacn.com/docker-run-to-docker-compose-converter) |
| Email normalizer | [/email-normalizer](https://tools.kakacn.com/email-normalizer) |
| Emoji picker | [/emoji-picker](https://tools.kakacn.com/emoji-picker) |
| Encrypt / decrypt text | [/encryption](https://tools.kakacn.com/encryption) |
| ETA calculator | [/eta-calculator](https://tools.kakacn.com/eta-calculator) |
| Git cheatsheet | [/git-memo](https://tools.kakacn.com/git-memo) |
| Hash text | [/hash-text](https://tools.kakacn.com/hash-text) |
| Hmac generator | [/hmac-generator](https://tools.kakacn.com/hmac-generator) |
| Escape HTML entities | [/html-entities](https://tools.kakacn.com/html-entities) |
| HTML WYSIWYG editor | [/html-wysiwyg-editor](https://tools.kakacn.com/html-wysiwyg-editor) |
| HTTP status codes | [/http-status-codes](https://tools.kakacn.com/http-status-codes) |
| IBAN validator and parser | [/iban-validator-and-parser](https://tools.kakacn.com/iban-validator-and-parser) |
| IPv4 address converter | [/ipv4-address-converter](https://tools.kakacn.com/ipv4-address-converter) |
| IPv4 range expander | [/ipv4-range-expander](https://tools.kakacn.com/ipv4-range-expander) |
| IPv4 subnet calculator | [/ipv4-subnet-calculator](https://tools.kakacn.com/ipv4-subnet-calculator) |
| IPv6 ULA generator | [/ipv6-ula-generator](https://tools.kakacn.com/ipv6-ula-generator) |
| JSON diff | [/json-diff](https://tools.kakacn.com/json-diff) |
| JSON minify | [/json-minify](https://tools.kakacn.com/json-minify) |
| JSON prettify and format | [/json-prettify](https://tools.kakacn.com/json-prettify) |
| JSON to CSV | [/json-to-csv](https://tools.kakacn.com/json-to-csv) |
| JSON to TOML | [/json-to-toml](https://tools.kakacn.com/json-to-toml) |
| JSON to XML | [/json-to-xml](https://tools.kakacn.com/json-to-xml) |
| JSON to YAML converter | [/json-to-yaml-converter](https://tools.kakacn.com/json-to-yaml-converter) |
| JWT parser | [/jwt-parser](https://tools.kakacn.com/jwt-parser) |
| Keycode info | [/keycode-info](https://tools.kakacn.com/keycode-info) |
| List converter | [/list-converter](https://tools.kakacn.com/list-converter) |
| Lorem ipsum generator | [/lorem-ipsum-generator](https://tools.kakacn.com/lorem-ipsum-generator) |
| MAC address generator | [/mac-address-generator](https://tools.kakacn.com/mac-address-generator) |
| MAC address lookup | [/mac-address-lookup](https://tools.kakacn.com/mac-address-lookup) |
| Markdown to HTML | [/markdown-to-html](https://tools.kakacn.com/markdown-to-html) |
| Math evaluator | [/math-evaluator](https://tools.kakacn.com/math-evaluator) |
| MIME types | [/mime-types](https://tools.kakacn.com/mime-types) |
| Numeronym generator | [/numeronym-generator](https://tools.kakacn.com/numeronym-generator) |
| Open graph meta generator | [/og-meta-generator](https://tools.kakacn.com/og-meta-generator) |
| OTP code generator | [/otp-generator](https://tools.kakacn.com/otp-generator) |
| Password strength analyser | [/password-strength-analyser](https://tools.kakacn.com/password-strength-analyser) |
| PDF signature checker | [/pdf-signature-checker](https://tools.kakacn.com/pdf-signature-checker) |
| Percentage calculator | [/percentage-calculator](https://tools.kakacn.com/percentage-calculator) |
| Phone parser and formatter | [/phone-parser-and-formatter](https://tools.kakacn.com/phone-parser-and-formatter) |
| QR Code generator | [/qrcode-generator](https://tools.kakacn.com/qrcode-generator) |
| Random port generator | [/random-port-generator](https://tools.kakacn.com/random-port-generator) |
| Regex cheatsheet | [/regex-memo](https://tools.kakacn.com/regex-memo) |
| Regex Tester | [/regex-tester](https://tools.kakacn.com/regex-tester) |
| Roman numeral converter | [/roman-numeral-converter](https://tools.kakacn.com/roman-numeral-converter) |
| RSA key pair generator | [/rsa-key-pair-generator](https://tools.kakacn.com/rsa-key-pair-generator) |
| Outlook Safelink decoder | [/safelink-decoder](https://tools.kakacn.com/safelink-decoder) |
| Slugify string | [/slugify-string](https://tools.kakacn.com/slugify-string) |
| SQL prettify and format | [/sql-prettify](https://tools.kakacn.com/sql-prettify) |
| String obfuscator | [/string-obfuscator](https://tools.kakacn.com/string-obfuscator) |
| SVG placeholder generator | [/svg-placeholder-generator](https://tools.kakacn.com/svg-placeholder-generator) |
| Temperature converter | [/temperature-converter](https://tools.kakacn.com/temperature-converter) |
| Text diff | [/text-diff](https://tools.kakacn.com/text-diff) |
| Text statistics | [/text-statistics](https://tools.kakacn.com/text-statistics) |
| Text to ASCII binary | [/text-to-binary](https://tools.kakacn.com/text-to-binary) |
| Text to NATO alphabet | [/text-to-nato-alphabet](https://tools.kakacn.com/text-to-nato-alphabet) |
| Text to Unicode | [/text-to-unicode](https://tools.kakacn.com/text-to-unicode) |
| Token generator | [/token-generator](https://tools.kakacn.com/token-generator) |
| TOML to JSON | [/toml-to-json](https://tools.kakacn.com/toml-to-json) |
| TOML to YAML | [/toml-to-yaml](https://tools.kakacn.com/toml-to-yaml) |
| ULID generator | [/ulid-generator](https://tools.kakacn.com/ulid-generator) |
| Encode/decode URL-formatted strings | [/url-encoder](https://tools.kakacn.com/url-encoder) |
| URL parser | [/url-parser](https://tools.kakacn.com/url-parser) |
| User-agent parser | [/user-agent-parser](https://tools.kakacn.com/user-agent-parser) |
| UUIDs generator | [/uuid-generator](https://tools.kakacn.com/uuid-generator) |
| WiFi QR Code generator | [/wifi-qrcode-generator](https://tools.kakacn.com/wifi-qrcode-generator) |
| XML formatter | [/xml-formatter](https://tools.kakacn.com/xml-formatter) |
| XML to JSON | [/xml-to-json](https://tools.kakacn.com/xml-to-json) |
| YAML prettify and format | [/yaml-prettify](https://tools.kakacn.com/yaml-prettify) |
| YAML to JSON converter | [/yaml-to-json-converter](https://tools.kakacn.com/yaml-to-json-converter) |
| YAML to TOML | [/yaml-to-toml](https://tools.kakacn.com/yaml-to-toml) |

## 工作树文件

* [.env.example](../.env.example)
* [.gitignore](../.gitignore)
* [README.md](../README.md)
* [cloudflare/pages/wrangler.toml](../cloudflare/pages/wrangler.toml)
* [components.d.ts](../components.d.ts)
* [content/site-pages.json](../content/site-pages.json)
* [content/tool-guides.tsv](../content/tool-guides.tsv)
* [docs/verification.md](../docs/verification.md)
* [index.html](../index.html)
* [package.json](../package.json)
* [pnpm-lock.yaml](../pnpm-lock.yaml)
* `public/robots.txt` 移除，改由 build 生成。
* [scripts/check-browser.mjs](../scripts/check-browser.mjs)
* [scripts/site-pages.d.mts](../scripts/site-pages.d.mts)
* [scripts/site-pages.mjs](../scripts/site-pages.mjs)
* [scripts/validate-site.mjs](../scripts/validate-site.mjs)
* [src/components/FavoriteButton.vue](../src/components/FavoriteButton.vue)
* [src/components/NavbarButtons.vue](../src/components/NavbarButtons.vue)
* [src/components/SiteGuide.vue](../src/components/SiteGuide.vue)
* [src/components/TextareaCopyable.vue](../src/components/TextareaCopyable.vue)
* [src/composable/downloadBase64.ts](../src/composable/downloadBase64.ts)
* [src/composable/queryParams.ts](../src/composable/queryParams.ts)
* [src/layouts/base.layout.vue](../src/layouts/base.layout.vue)
* [src/layouts/tool.layout.vue](../src/layouts/tool.layout.vue)
* [src/main.ts](../src/main.ts)
* [src/modules/command-palette/command-palette.vue](../src/modules/command-palette/command-palette.vue)
* [src/pages/404.page.vue](../src/pages/404.page.vue)
* [src/pages/Home.page.vue](../src/pages/Home.page.vue)
* [src/pages/Information.vue](../src/pages/Information.vue)
* [src/plugins/i18n.plugin.ts](../src/plugins/i18n.plugin.ts)
* [src/plugins/plausible.plugin.ts](../src/plugins/plausible.plugin.ts)
* [src/referencePrivacy.ts](../src/referencePrivacy.ts)
* [src/router.ts](../src/router.ts)
* [src/shims.d.ts](../src/shims.d.ts)
* [src/site.css](../src/site.css)
* [src/tools/ascii-text-drawer/ascii-text-drawer.vue](../src/tools/ascii-text-drawer/ascii-text-drawer.vue)
* [src/tools/json-viewer/json-viewer.vue](../src/tools/json-viewer/json-viewer.vue)
* [src/tools/regex-tester/regex-tester.vue](../src/tools/regex-tester/regex-tester.vue)
* [src/tools/token-generator/token-generator.service.ts](../src/tools/token-generator/token-generator.service.ts)
* [vite.config.ts](../vite.config.ts)
* [wrangler.workers.toml](../wrangler.workers.toml)
* [public/social-card.png](../public/social-card.png)
* [scripts/create-tool.mjs](../scripts/create-tool.mjs)
* [src/tools/categories.json](../src/tools/categories.json)
* [src/tools/index.ts](../src/tools/index.ts)
