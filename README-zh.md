# 星衍 EduAgent

面向高校课程的个性化资源生成与学习多智能体系统。

星衍 EduAgent 将课程资料、学习目标和学生画像组织成可执行的学习资源包。系统围绕三个核心层次工作：

- 星火引擎：调度 OpenAI 与 DeepSeek 模型能力，完成课程理解、资源规划与内容生成。
- 星图画像：沉淀学生基础、目标、偏好、薄弱点、练习节奏等画像维度。
- 星河知识库：在独立页面中上传、保存并管理课程文档、讲义、题库与实验资料。

## 核心能力

- 星图画像：根据学生输入、历史生成行为、测验反馈更新个性化学习画像。
- 星匠工坊：由多智能体协作生成课程资源，包含讲解文档/PPT、知识图谱或思维导图、分层题库、多媒体脚本或视频、代码/实践案例。
- 星瀑生成：展示资源生成进度，保留异步生成、失败重试和课堂持久化能力。
- 星测：支持分层练习、测验批改与学习效果反馈。
- 星轨协作：在前端展示画像、规划、知识、资源、评估等智能体的协作轨迹。

## 环境要求

- Node.js >= 20.9.0
- pnpm >= 10

## 本地运行

```bash
pnpm install
copy .env.example .env.local
pnpm dev
```

打开 `http://localhost:3000` 使用系统。

## 星河知识库

从首页星轨资源中枢点击“星河知识库”进入独立资料管理页。支持 PDF、Office、文本、表格、图片和 ZIP 文件，单个文件最大 50 MB，可完成上传、搜索、下载、重命名、编辑说明/标签和删除。

上传内容按用户身份保存在 `data/knowledge-base/users`，重启本地服务后仍会保留；Docker Compose 部署时由 `/app/data` 持久卷统一保存。

## 用户数据隔离

- 每个独立浏览器或应用安装自动获得随机匿名身份，首次使用没有个人历史记录。
- 聊天、学习画像、练习记录及本地课堂保存在该设备的应用数据中；服务端资料、课堂、生成任务、媒体和用量统计按匿名身份隔离。
- 其他用户无法通过资料、课堂或任务链接读取本人的数据；旧版共享目录不会自动分配给新用户。
- 部署镜像不包含本地数据、日志或密钥。后续安卓打包须禁用应用数据备份与恢复，并使用应用私有存储，确保全新安装不恢复旧历史。

## 安卓打包与服务器部署

这是 Next.js 全栈应用。先将服务端部署到固定的 HTTPS 域名，再在 PakePlus 中以该网址打包；不能只把静态页面或 `localhost` 地址打包后分发。保留现有 `/app/data` 持久卷，反向代理须转发 Cookie，`/api/` 不启用公共缓存；流式问答关闭代理缓冲。

PakePlus 使用独立应用的 WebView 存储，开启 JavaScript、DOM 存储、文件选择与下载支持。安卓工程中设置 `android:allowBackup="false"`；Android 12 及以后还应通过 `android:dataExtractionRules` 同时排除云备份和设备迁移中的应用数据，避免恢复 Cookie、对话、资料索引或个人密钥。详细规则见 [Android 官方文档](https://developer.android.com/identity/data/autobackup)。不要在每次启动时清空存储，否则本人正常使用的历史也会丢失。

APK 不包含本机的 `data`、`logs`、`.env.local` 或浏览器配置。不同安装首次打开均为空白，关闭和再次打开会保留各自历史；更新安装保留本人数据。最终 APK 还需在安卓手机上确认键盘、返回键、语音权限、上传和下载。

## API 配置

支持 DeepSeek、OpenAI、Claude、GLM、Gemini、通义千问、Kimi、MiniMax 等模型商，也可添加兼容接口。各服务商独立配置密钥、接口地址和模型列表；已配置的模型可在首页切换。

默认由用户自行配置：打开右上角“设置 → 语言模型 → DeepSeek”，填写 API 密钥，按需修改 Base URL，拉取或编辑模型后保存。密钥保存在当前设备的浏览器或应用数据中，可随时修改或清空，其他用户不会共享此配置。服务端的 `DEEPSEEK_API_KEY` 保持为空。

后台 `/api/generate-classroom` 也接受当前用户的 `x-model`、`x-api-key`、`x-base-url` 请求头；这些配置只在任务执行时使用，任务记录不保存密钥。以下环境变量仅用于可选的服务器托管模式，按用户自行配置时保持密钥与 `DEFAULT_MODEL` 为空。

```env
OPENAI_API_KEY=sk-...
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODELS=

DEEPSEEK_API_KEY=sk-...
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
DEEPSEEK_MODELS=

DEFAULT_MODEL=openai:gpt-5.5
```

可选语音能力用于课堂讲解、视频旁白和语音输入：

```env
TTS_OPENAI_API_KEY=sk-...
TTS_OPENAI_BASE_URL=https://api.openai.com/v1

ASR_OPENAI_API_KEY=sk-...
ASR_OPENAI_BASE_URL=https://api.openai.com/v1
```

## 使用流程

1. 准备一门高校课程资料，建议使用“人工智能导论”或“机器学习基础”。
2. 输入学生目标与基础信息，生成星图画像。
3. 启动星匠工坊，观察星瀑生成进度。
4. 展示 5 类以上资源卡片：讲解文档/PPT、知识图谱/思维导图、分层题库、多媒体脚本或视频、代码/实践案例。
5. 使用星测完成练习批改，并展示画像与路径的动态调整。

## 许可证

本项目在既有代码基础上改造，根目录遵循 MIT License。仓库内工作区子包保留各自许可证：

- `packages/mathml2omml`: LGPL-3.0-or-later
- `packages/pptxgenjs`: MIT
