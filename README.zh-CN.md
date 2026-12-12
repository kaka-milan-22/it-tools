<p align="center"><a href="README.md" lang="en">English</a> | <a href="README.zh-CN.md" lang="zh-CN">简体中文</a></p>

<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/logo-white.png">
    <img src="./.github/logo-dark.png" alt="IT Tools" width="260">
  </picture>
</h1>

<p align="center">免费、开源、隐私优先的开发者工具。</p>

<p align="center">
  <img src="./docs/badges.svg" alt="License: GPL-3.0 · Tools: 86 · Hosting: Cloudflare Pages · Privacy: First" width="530">
</p>

<p align="center">
  <a href="https://tools.kakacn.com/">访问网站</a> ·
  <a href="https://github.com/kaka-milan-22/it-tools">GitHub</a> ·
  <a href="https://x.com/kakadevops">X</a>
</p>

在浏览器中格式化请求数据、计算子网范围，或比较两段文本的哈希值。每个工具都有独立 URL 和可操作的示例。KAKA 独立维护这个 IT-Tools Fork，你可以在线使用，也可以在本地运行。

## 在线体验

把 `{"b":2,"a":1}` 粘贴到 [JSON Formatter](https://tools.kakacn.com/json-prettify) 查看格式化结果。也可以在 [IPv4 子网计算器](https://tools.kakacn.com/ipv4-subnet-calculator) 输入 `192.0.2.17/28`，核对网络地址 `192.0.2.16` 和广播地址 `192.0.2.31`。

## 主要特点

| 日常开发 | 隐私与访问 |
| --- | --- |
| **86 个开发者工具**，用于检查、转换和生成数据。 | **浏览器端计算**，包括文本哈希、JSON 格式化和 Base64 解码。 |
| **即开即用**，无需注册，无广告。 | **全球 CDN**，由 Cloudflare Pages 分发静态页面和资源。 |
| **使用示例**和相关工具链接随工具页提供。 | **开源**，按 GNU GPL-3.0 提供源码和测试，可在本地运行。 |

## 相对 Upstream 的改进

本 Fork 在继承的上游版本基础上做了以下改进。

- **可索引的工具指南**。Build 生成 92 个可索引的静态 HTML 页面。在 JavaScript 执行前，读者和爬虫就能读取标题、示例和相关链接。
- **敏感页面隔离**。CSP 限制脚本来源。从参考页跨越隐私边界时，浏览器加载新的 Document，避免上一页的脚本残留到处理敏感数据的工具中。
- **BIP39 校验**。助记词工具接受 128 至 256 bit 的五种标准 Entropy 长度，解码助记词时验证 Checksum。
- **无偏 Token 采样**。Token Generator 使用 Web Crypto 的 `getRandomValues()`，通过拒绝采样（rejection sampling）从选定字符集中取值。
- **明确区分哈希算法**。Hash 和 HMAC 分别标明 FIPS 202 SHA-3 和原有的 Keccak，可复现已有的 Keccak 摘要。
- **编辑器粘贴安全修复**。ProseMirror 安全修复配有浏览器回归测试，覆盖 HTML 粘贴、格式化、撤销和导出，并检查粘贴内容中的事件属性已从编辑器及导出结果中移除。

## 工具分类

| 分类 | 试用工具 | 分类 | 试用工具 |
| --- | --- | --- | --- |
| 密码学 | [文本哈希](https://tools.kakacn.com/hash-text) | 网络 | [MAC 地址查询](https://tools.kakacn.com/mac-address-lookup) |
| 格式转换 | [Base64 字符串转换](https://tools.kakacn.com/base64-string-converter) | 计量 | [温度转换](https://tools.kakacn.com/temperature-converter) |
| Web | [JWT 解析](https://tools.kakacn.com/jwt-parser) | 数学 | [百分比计算](https://tools.kakacn.com/percentage-calculator) |
| 开发 | [Git 速查表](https://tools.kakacn.com/git-memo) | 文本 | [文本差异比较](https://tools.kakacn.com/text-diff) |
| 图像与视频 | [WiFi 二维码](https://tools.kakacn.com/wifi-qrcode-generator) | 数据 | [IBAN 校验](https://tools.kakacn.com/iban-validator-and-parser) |

## 快速开始

使用 Node.js 24.24.0 和 Corepack。仓库锁定的 pnpm 版本为 9.11.0。

```sh
git clone https://github.com/kaka-milan-22/it-tools.git
cd it-tools
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

在浏览器中打开 Vite 输出的本地 URL。

## 开发

在仓库根目录运行以下检查。

```sh
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test:unit --run
corepack pnpm build
corepack pnpm exec playwright install chromium
corepack pnpm test:e2e --project=chromium
```

贡献新工具时，运行 `corepack pnpm run script:create:tool my-tool-name` 创建骨架，将工具加入[分类注册表](src/tools/categories.json)，并在[工具指南](content/tool-guides.tsv)中补充可操作的示例。为改动的行为添加测试，然后向本 Fork 提交 Pull Request。

普通问题和功能建议请通过 [Issues](https://github.com/kaka-milan-22/it-tools/issues/new/choose) 提交。疑似安全漏洞请通过 [GitHub Private Vulnerability Reporting](https://github.com/kaka-milan-22/it-tools/security/advisories/new) 私密提交。禁止在公开 Issues 中发布真实密码、私钥、助记词或 Token。

## 部署

`corepack pnpm build` 将静态站点写入 `dist/`。生产站点通过 Cloudflare Pages 的 Git 集成自动部署 `main`。本地 Pages 预览、构建参数和部署后的检查步骤见[部署指南](docs/deployment.md)。

## 安全与隐私

当前生产部署未启用客户端 Analytics。Cloudflare 负责处理 HTTP 请求。部分工具会将草稿保存在浏览器中，使用共享设备后请清除站点数据。报告密码学问题时请使用公开 Test Vectors，并从 Bug Report 中移除密钥等敏感信息。[隐私政策](https://tools.kakacn.com/privacy)

自动化测试覆盖密码学测试向量、编辑器粘贴、页面隔离和浏览器网络请求。项目仍在评估剩余依赖漏洞在浏览器运行时的可达性，以及它们对构建过程的影响。

## 文档

- [架构](docs/architecture.md)介绍工具如何从注册表条目生成静态页面并挂载为交互式 Vue 组件。
- [部署](docs/deployment.md)说明如何在本地构建、预览 Pages 路由和验证线上站点。
- [验收记录](docs/verification.md)保留了历史测量数据和最初的验收清单（中文）。

## 维护者

**KAKA** 独立维护本 Fork，并运营 [tools.kakacn.com](https://tools.kakacn.com/)。你也可以在 [X](https://x.com/kakadevops) 找到 KAKA。

## 上游项目与贡献者

IT-Tools 由 **Corentin Thomasset** 创建，并与上游社区共同开发。原作者信息和贡献记录见[上游仓库](https://github.com/CorentinTh/it-tools)、[上游贡献者](https://github.com/CorentinTh/it-tools/graphs/contributors)和[署名页](https://tools.kakacn.com/attribution)。

## 许可证

IT Tools 按 [GNU General Public License v3.0](LICENSE) 分发。再次分发时请保留许可证和 Copyright 声明。
