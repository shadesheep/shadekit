# ShadeKit

**简体中文** | [English](README.en.md)

[![CI](https://github.com/shadesheep/shadekit/actions/workflows/ci.yml/badge.svg)](https://github.com/shadesheep/shadekit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

面向开发 / 测试 / 实施的浏览器工具箱：**多环境、多账号一键切换**，外加 JSON、代码美化、模拟数据等常用小工具。账号配置保存在本机浏览器，核心工具全部在本地运行，内网离线环境同样可用。

![ShadeKit 工具总览](docs/images/tools.png)

*工具总览：所有工具内置，可单独开启或关闭。*

## 解决什么问题

![多环境、多账号之间反复切换的烦恼](docs/images/multi-env-accounts.webp)

*示意图：在测试 / 预发 / 生产环境与多个账号之间来回切换。*

- **多环境 × 多账号反复登录** — 本地/测试/预发各有 N 个角色账号，每次切换都要手动登出、翻密码、重新登录。ShadeKit 一键完成「登出 → 登录 → 跳转」；通过**通用登录**可以可视化拾取用户名框、密码框和登录按钮，接入常见表单登录系统，无需修改目标系统代码。
- **分不清当前处于哪个环境** — 环境指示器在页面角落常驻半透明标签，避免把生产当测试操作。
- **内部数据不敢贴到在线工具站** — JSON 格式化/对比、代码美化、模拟数据全部在浏览器本地运行，不会把数据发到任何服务器，断网/内网照用。
- **临时造业务测试数据** — 按 Schema 批量生成可复现、字段关联的中英文测试数据，支持嵌套结构、边界/异常场景和 JSON/CSV/SQL/XML 导出。

## 功能一览

| 工具 | 说明 | 打开方式 |
|------|------|----------|
| 环境与账号 | 多环境 × 多账号一键切换，自动完成登出 → 登录 → 跳转；通用登录支持自定义接入常见表单系统 | 悬浮面板 / Popup / `Alt+Shift+A` |
| 环境指示器 | 页面角落常驻半透明标签，标记当前所属环境（本地/测试/生产），四角位置可配置 | 自动注入 |
| JSON 页面格式化 | 浏览器直接打开 JSON 接口地址或本地 `.json` 文件时，自动渲染为可折叠树 | 自动注入 |
| JSON 格式化 | 格式化、压缩、排序、校验、JSONPath 查询、嵌套转义解析 | 独立标签页 |
| JSON 对比 | 左右对比两个 JSON，RFC 6902 标准差异高亮 | 独立标签页 |
| 图片 Base64 | 图片与 Base64 互转，支持上传/粘贴/拖拽/URL | 独立标签页 |
| 代码美化 | JS/CSS/HTML/XML/SQL 自动美化，支持自动识别格式 | 独立标签页 |
| 模拟数据 | 可复现 Schema 数据、嵌套对象/数组、字段派生、自定义模板、JSON Schema 导入，JSON/CSV/SQL/XML 分批导出 | 独立标签页 |

## 安装

- [Chrome Web Store](https://chromewebstore.google.com/detail/mpjleclhdlfhdcimphbcbcikklhgkimm)
- [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/devtools/lgoakbbkpmkpcpmkkcmolgommccofkgn)
- [Firefox Add-ons](https://addons.mozilla.org/zh-CN/firefox/addon/shadekit/)

不想安装扩展？直接用网页版：**[ShadeKit Web](https://xiaoyule.com.cn/shadekit/)** — JSON 格式化、JSON / 文本对比、图片 Base64、代码美化、模拟数据打开即用，数据同样只在本地浏览器处理。

也可从源码构建后手动加载（见下文「快速开始」）。

## 使用说明

### 环境与账号

在网页中打开悬浮面板，先选环境、再选账号，确认后一键切换——登录自动完成，当前环境始终可见。

![通过悬浮面板统一选择环境与账号，确认后一键切换](docs/images/unified-switcher-panel.webp)

*示意图：先选环境、再选账号，确认后一键切换。*

![ShadeKit 账号切换面板与环境指示器](docs/images/hero.webp)

*真实 ShadeKit 界面 + 本机虚构演示系统；账号与业务数据均为示例。*

#### 首次配置：3 步上手

1. **新建环境**：右键插件图标 →「选项」→「环境与账号」→「新建环境」，填写环境 URL。名称和标签会自动补全，登录方式保持默认的「通用登录」即可。
2. **添加账号并保存**：在「关联账号」中新建或勾选账号，点击「添加环境」。保存时会自动尝试识别标准登录表单；未识别到时，切换账号也会自动定位，通常无需手动配置。
3. **一键切换**：打开目标页面，在 Popup 或按 `Alt+Shift+A` 唤起的悬浮面板中选择账号，自动完成登出、登录和跳转。

自动识别不准确时，编辑环境并点击「登录表单定位 → 识别登录表单」；仍无法识别时，再进入「高级配置」手动拾取。

![通用登录：添加环境、识别并拾取、保存配置](docs/images/login-recipe.webp)

*配置页与元素拾取均为真实界面；截图中的站点和身份均为虚构。*

快捷键未生效时（安装/更新时组合被其他扩展或程序占用，浏览器会静默放弃绑定），普通网页内仍可按 `Alt+Shift+A` 唤起（macOS 为 `⌥⇧A`，即 Option+Shift+A；扩展会在命令未绑定时启用页面内兜底）；浏览器内置页面除外。如需系统级生效，打开 `chrome://extensions/shortcuts` 或 `edge://extensions/shortcuts`，为 ShadeKit 的「快速切换账号」设置 `Alt+Shift+A`。Firefox 用户在设置页点「恢复默认」即可，也可打开 `about:addons`，点击齿轮图标并选择「管理扩展快捷键」手动设置。

![账号切换：从验收测试切换为交付管理员](docs/images/account-switch.gif)

*真实扩展操作的连续录像；当前账号与权限视图同步变化，演示 Cookie 为临时会话，不含真实业务数据。*

#### 其他接入方式

- **开发者 / AI 辅助接入**：用 AI 生成 Skill 问答式产出完整登录声明（`LoginSpec`），**优先 API 登录**（直接请求登录接口换取 token，更快更稳、不依赖页面跳转），目标系统无可用接口时再使用表单登录。
- **导入现成登录方式**：点击「环境与账号」顶部的「导入登录策略包」，导入 `dt-login-config/v1` 格式的登录策略包，按需同时创建环境。策略包不包含账号密码。

登录声明的格式与能力边界见[账号切换开发文档](entrypoints/tools/account-switch/README.md)。

#### 备份与团队分享

| 需求 | 入口 | 是否包含账号密码 |
|------|------|------------------|
| 备份或迁移自己的配置 | 选项页顶部「导出全部工具设置 / 导入全部工具设置」 | **是，导出文件包含明文密码**；仅保存到可信位置，不要当作普通配置公开分享 |
| 向同事分享登录方式 | 选中环境 →「⋯ → 导出登录策略包」；接收方点「导入登录策略包」 | 不包含账号绑定和 secret 变量，接收方需自行配置凭据 |

### 环境角标

在选项页「环境与账号 → 设置 → 环境角标」中启用，并选择显示位置和范围；未限定环境时，全部已启用环境都会显示半透明角标。主视图选中环境后的开关控制该环境的启用/停用：停用后停止账号登录与角标显示，环境配置和账号绑定仍保留，可随时重新启用。四角位置可配置，默认右下角；更改后，已打开的页面需刷新才会生效。

### JSON / 代码工具

![JSON 格式化、JSON 对比与中文模拟数据](docs/images/dev-tools.webp)

点击 Popup 中对应工具，或直接通过选项页「工具总览」打开独立标签页。浏览器直接访问返回 JSON 的接口地址或本地 `.json` 文件时，会自动格式化为可折叠树（可在「JSON 格式化」配置中关闭）。Chrome/Edge 注入本地文件需在扩展详情页开启「允许访问文件网址」。

## 本地数据与隐私

![账号配置保存在本机浏览器，减少重复输入](docs/images/local-account-storage.webp)

*示意图：账号配置保存在本机浏览器，切换时自动完成登录。*

账号与环境配置保存在本机浏览器的 `chrome.storage.local`；JSON 格式化/对比、代码美化、模拟数据等工具在浏览器本地处理数据，不向 ShadeKit 服务器上传，内网离线环境同样可用。账号登录会按登录声明访问目标系统，使用图片 URL 导入等功能时也会发起相应网络请求。

「本地运行」不代表数据永不离开浏览器：你主动导出的配置、复制的凭据，以及发送给目标系统的登录请求，会按对应操作离开本地存储。完整配置导出文件包含明文账号密码，请像保管密码一样保管它。

> 本地存储不等于加密保险箱。本工具面向开发/测试环境，请勿用于管理生产环境真实账号；不支持需要短信验证码、扫码等双因素认证的账号。

## 快速开始

需要 **Node.js 20 或更新版本**。

### 1. 安装依赖

```bash
npm install
```

### 2. 开发模式

```bash
npm run dev           # Chrome（默认）
npm run dev:firefox   # Firefox
npm run dev:edge      # Edge
```

### 3. 加载到浏览器

开发模式不会自动拉起浏览器，需要手动加载对应产物目录：

| 浏览器 | 开发命令 | 加载方式 |
|--------|----------|----------|
| Chrome | `npm run dev` | `chrome://extensions/` → 开启「开发者模式」→「加载已解压的扩展程序」→ 选择 `.output/chrome-mv3-dev` |
| Edge | `npm run dev:edge` | `edge://extensions/` → 开启「开发人员模式」→「加载解压缩的扩展」→ 选择 `.output/edge-mv3-dev` |
| Firefox | `npm run dev:firefox` | `about:debugging#/runtime/this-firefox` →「临时载入附加组件」→ 选择 `.output/firefox-mv2-dev/manifest.json`；仅用于开发验证，重启浏览器后需重新加载 |

生产构建的 Chrome / Edge 产物分别为 `.output/chrome-mv3` 和 `.output/edge-mv3`，可按同样方式手动加载。

### 4. 构建

```bash
npm run build          # Chrome 版本
npm run build:edge     # Edge 版本
npm run zip:edge       # 打包为 zip
npm run zip:firefox   # 打包 Firefox 版本（含 sources zip）
```

> **维护者发布**：`make publish` 一键构建并提交 Chrome/Edge/Firefox 三商店，需 `.env` 中的商店发布凭证（字段说明见 `.env.example`，Chrome v2 / Edge 的变量命名差异见 `Makefile` 头部注释）。Chrome 使用 Web Store API v2 的服务账号认证；Firefox 走 `scripts/firefox-amo.mjs` 自管 AMO v5（`publish-browser-extension` 把 JWT 时效写死为 30 秒，带源码包的提交必然 401 过期）。普通开发、构建和 CI 不读取发布凭证。

### 5. 网页版

网页版复用 `entrypoints/` 的工具页源码（`web/` 仅提供多页入口与 `chrome.storage` → `localStorage` shim），产物为静态文件，可直接部署到任意静态托管：

```bash
npm run web:dev        # 本地开发，http://localhost:5174
npm run web:build      # 构建到 web/dist
npm run web:preview    # 预览构建产物
```

类型检查使用独立配置：`npx vue-tsc -p web/tsconfig.json --noEmit`。线上地址：<https://xiaoyule.com.cn/shadekit/>。

## 技术栈

**WXT** + **Vue 3** + **TypeScript**（strict）+ **UnoCSS**；CodeMirror 6（JSON 编辑器）、fast-json-patch（RFC 6902 对比）、js-beautify（代码美化）。

## 开发

项目结构、添加工具与存储约定见 [AGENTS.md](AGENTS.md)；核心设计与架构约束见 [docs/AI.md](docs/AI.md)，领域术语表见 [CONTEXT.md](CONTEXT.md)，版本变更见 [CHANGELOG.md](CHANGELOG.md)。

提交 PR 前请运行 `npm run check`（类型检查）、`npm run lint`（代码检查）、`npm test`（单元测试）和 `npm run build`（构建），与 CI 保持一致。演示服务可另外运行 `npm run test:demo`；配图复现见[演示系统与素材制作](docs/readme-demo/README.md)。

欢迎 Issue 与 PR，请先阅读[贡献指南](CONTRIBUTING.md)。

## 安全

安全漏洞请勿公开开 Issue，走 [SECURITY.md](SECURITY.md) 的私密渠道。

## License

[MIT](LICENSE)
