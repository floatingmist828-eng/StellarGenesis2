<div align="center">
  <img src="public/stellargenesis-mark.png" alt="StellarGenesis" width="120" />

  # StellarGenesis

  **面向高校课程的个性化资源生成与学习多智能体系统**

  *Intelligence in Constellation. Learning in Your Orbit.*

  [![License: MIT](https://img.shields.io/badge/License-MIT-7c3aed.svg)](LICENSE)
  [![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
  [![React](https://img.shields.io/badge/React-19-149eca?logo=react)](https://react.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)](https://www.typescriptlang.org/)
  [![Tests](https://img.shields.io/badge/tests-2055%20passing-16a34a)](#开发与验证)

  [功能概览](#功能概览) · [快速开始](#快速开始) · [模型配置](#模型配置) · [项目架构](#项目架构) · [部署](#部署)
</div>

---

## 项目简介

StellarGenesis 是一个开源的 AI 学习平台。它把课程主题、教学资料、学习目标和学生画像组织成可执行的学习流程，并通过多个智能体协作生成课件、测验、互动场景、项目式学习任务和多模态资源。

系统不只是“一次性生成内容”。画像、规划、检索、生成、讲授和评价智能体围绕同一学习目标持续协作，课堂反馈会回流到学习画像和后续路径中，形成完整的个性化学习闭环。

## 核心亮点

- **多智能体课程编排**：规划、检索、生成、讲授和评价角色协同完成复杂教学任务。
- **个性化学习画像**：结合学习目标、知识基础、行为记录与测验反馈动态更新学习者模型。
- **丰富的课堂场景**：支持幻灯片、测验、互动 HTML、白板讲解和项目式学习（PBL）。
- **课程知识库**：管理 PDF、Office、文本、表格、图片与 ZIP 资料，为生成过程提供可核验依据。
- **多模态内容生成**：统一管理文本、图像、视频、语音合成、语音识别和网络搜索服务。
- **可编辑与可导出**：生成内容可继续编辑，并支持导出 PPTX、课堂包和交互式页面。
- **模块化 SDK**：提供 `@stellargenesis/dsl`、`renderer`、`importer` 和 `storage` 工作区包。
- **本地优先**：学习数据与资料可保存在本地，也支持 Docker 或云端部署。

## 功能概览

| 模块 | 能力 |
| --- | --- |
| 星图画像 | 汇总目标、基础、偏好、行为与评价结果，生成动态学习画像 |
| 星核知识库 | 上传、搜索、整理和复用课程资料，为生成提供知识依据 |
| 星匠工坊 | 编排智能体，生成课程结构、课件、练习、脚本与多模态资源 |
| 星测检验 | 生成分层测验并将答题表现回流到学习画像 |
| 星拓升华 | 基于课程内容与学习状态推荐拓展阅读和后续学习路径 |
| 课堂编辑器 | 编辑场景、幻灯片、元素、Agent 阵容与教学动作 |
| PBL 工作区 | 支持任务发布、过程指导、里程碑和学习成果评价 |

## 技术栈

- Next.js 16、React 19、TypeScript 5
- Tailwind CSS 4、Radix UI、Motion
- Vercel AI SDK、LangGraph、Model Context Protocol
- Zustand、Dexie、IndexedDB
- Vitest、Playwright
- pnpm workspace

## 快速开始

### 环境要求

- Node.js `>= 20.9.0`
- pnpm `>= 10`

### 1. 获取代码

```bash
git clone https://github.com/floatingmist828-eng/StellarGenesis.git
cd StellarGenesis
```

### 2. 安装依赖

```bash
pnpm install
```

安装过程会同步构建 StellarGenesis 的 DSL、存储、导入与渲染工作区包。

### 3. 配置环境变量

```bash
cp .env.example .env.local
```

Windows PowerShell：

```powershell
Copy-Item .env.example .env.local
```

至少配置一个可用的语言模型。不要把 `.env.local` 或真实 API Key 提交到 Git。

### 4. 启动开发服务器

```bash
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000)。如果端口已被占用，可使用：

```bash
pnpm exec next dev -p 3001
```

### 5. 生产构建

```bash
pnpm build
pnpm start
```

## 模型配置

StellarGenesis 支持在设置界面管理模型，也支持通过 `.env.local` 或 `server-providers.yml` 进行服务器端配置。

### OpenAI

```env
OPENAI_API_KEY=sk-...
OPENAI_BASE_URL=https://api.openai.com/v1
DEFAULT_MODEL=openai:gpt-5.5
```

### DeepSeek

```env
DEEPSEEK_API_KEY=sk-...
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
DEFAULT_MODEL=deepseek:deepseek-v4-pro
```

兼容 OpenAI 协议的服务可以在设置页中配置自定义 Base URL 和模型列表。图像、视频、TTS、ASR、文档解析与网络搜索均拥有独立的 provider 配置。

如果部署到公共网络，建议设置访问码：

```env
ACCESS_CODE=your-secret-code
```

## 典型使用流程

1. 在知识库中上传课程讲义、教材、题库或实验资料。
2. 输入课程主题、学习目标和学习者背景。
3. 由智能体生成课程大纲、教学场景和所需资源。
4. 在生成预览与课堂编辑器中审阅和调整内容。
5. 启动互动课堂，完成讲解、讨论、练习与项目任务。
6. 将评价和行为结果回流画像，生成下一阶段学习建议。

## 项目架构

```text
StellarGenesis/
├─ app/                         Next.js 页面与 API Routes
├─ components/                  产品界面、课堂与编辑器组件
├─ lib/                         AI、生成、存储、编排和业务逻辑
├─ packages/
│  └─ @stellargenesis/
│     ├─ dsl/                   课程、场景与幻灯片数据契约
│     ├─ renderer/              幻灯片渲染和编辑能力
│     ├─ importer/              PPTX 导入与结构转换
│     └─ storage/               浏览器端持久化抽象
├─ public/                      品牌与静态资源
├─ tests/                       单元、集成与契约测试
├─ e2e/                         端到端测试
└─ packages/docs/               独立文档站
```

## 部署

### Docker Compose

```bash
docker compose up -d --build
```

课程资料默认通过数据卷持久化。正式部署前请检查 `.env.local`、访问码、反向代理和存储目录权限。

### Vercel 或其他 Node.js 平台

1. Fork 或导入本仓库。
2. 配置至少一个 LLM provider 的环境变量。
3. 使用 `pnpm build` 构建。
4. 对公共实例设置 `ACCESS_CODE`。

## 开发与验证

```bash
# 单元与集成测试
pnpm test

# 代码检查
pnpm lint

# 多语言键一致性
pnpm check:i18n-keys

# 生产构建
pnpm build
```

当前主应用测试基线：**256 个测试文件、2055 项测试通过**。

## 安全说明

- 不要提交 `.env.local`、`server-providers.yml`、访问码或 API Key。
- 公网部署请启用 `ACCESS_CODE`，并在反向代理层配置 HTTPS、请求体限制和访问日志策略。
- AI 生成内容可能存在偏差；关键结论、书目、数据和代码应经过人工复核。
- 安全问题请参阅 [SECURITY.md](SECURITY.md)。

## 贡献

欢迎提交 Issue 和 Pull Request。开始开发前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)，并确保测试、类型检查和生产构建通过。

## License

项目根目录代码遵循 [MIT License](LICENSE)。工作区内的第三方或派生包可能拥有独立许可证，请同时查看对应目录中的 `LICENSE`：

- `packages/mathml2omml`：LGPL-3.0-or-later
- `packages/pptxgenjs`：MIT

---

<div align="center">
  Built for learning journeys that grow like constellations.
</div>
