<div align="center">

<img src="public/stellargenesis-mark.png" alt="星衍 EduAgent" width="96" />

<h1>星衍 EduAgent</h1>

<p><strong>面向高校课程的个性化资源生成与学习多智能体系统</strong></p>
<p><em>Intelligence in Constellation. Learning in Your Orbit.</em></p>

<p>
<img src="https://img.shields.io/badge/Multi--Agent-Learning-0891b2?style=flat-square" alt="多智能体学习" />
<img src="https://img.shields.io/badge/Personalized-Learning-8b5cf6?style=flat-square" alt="个性化学习" />
<img src="https://img.shields.io/badge/Interactive-Classroom-d97706?style=flat-square" alt="互动课堂" />
<a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-16a34a?style=flat-square" alt="MIT License" /></a>
</p>

<p>
<a href="#overview">项目概览</a> ·
<a href="#modules">学习模块</a> ·
<a href="#showcase">产品实景</a> ·
<a href="#resources">课程资源</a> ·
<a href="#classroom">互动课堂</a> ·
<a href="#reuse">编辑与复用</a>
</p>

</div>

---

<a id="overview"></a>

## 🌌 从学习目标出发，组织一门属于自己的课程

**星衍 EduAgent（StellarGenesis）** 将课程资料、学习目标与学习记录汇集到同一工作台。多个智能体协同完成课程规划、资源生成、讲解答疑和学习评价，生成的内容可以继续学习、编辑和复用。

<div align="center">
<a href="assets/readme/classroom.png"><img src="assets/readme/classroom.png" alt="真实生成的分类模型评估微课与课堂讲解界面" width="100%" /></a>
</div>

<p align="center"><sub>分类模型评估微课 · 实际课程生成与课堂运行</sub></p>

<a id="modules"></a>

## 🪐 五个学习模块，连接课程的不同环节

| 模块 | 主要能力 | 学习产出 |
| --- | --- | --- |
| 🧠 **星图画像** | 综合学习行为、课程历史与测评记录，呈现五维能力与学习建议 | 能力画像、掌握度、个性化学习路径 |
| 🗂️ **星核知识库** | 上传和整理课程讲义、课件、题库与参考资料，支持文件夹、标签和检索 | 可持续管理的个人课程资料库 |
| 🛠️ **星匠工坊** | 围绕课程主题规划内容，生成课件、练习、交互页面与实践任务 | 多种形式的课程资源与教学场景 |
| 📝 **星测检验** | 从选定资料或课程组织练习，提供答题解析、成绩与薄弱点归纳 | 测评报告、知识点掌握情况、复习方向 |
| 🔭 **星拓升华** | 根据学习主题推荐图书与配套资料检索方向，积累个人阅读书架 | 拓展书目与延伸学习材料 |

**星火引擎** 负责模型调用与生成编排，将这些模块组织到同一条课程学习流程中。

<a id="showcase"></a>

## 🎬 产品实景

以下画面来自本项目的实际运行，课程、题目、画像与阅读推荐均通过真实模型调用生成。

<table>
<tr>
<td width="50%" align="center">
<strong>🧠 学习画像</strong><br /><br />
<a href="assets/readme/profile.png"><img src="assets/readme/profile.png" alt="结合课程与练习记录生成的五维能力画像" width="100%" /></a><br />
<sub>能力雷达、学习证据与改进建议</sub>
</td>
<td width="50%" align="center">
<strong>📝 练习反馈</strong><br /><br />
<a href="assets/readme/assessment.png"><img src="assets/readme/assessment.png" alt="真实组卷并完成作答后的测评结果与知识点反馈" width="100%" /></a><br />
<sub>答题结果、知识点掌握与复习方向</sub>
</td>
</tr>
<tr>
<td width="50%" align="center">
<strong>🧭 学习路径</strong><br /><br />
<a href="assets/readme/learning-path.png"><img src="assets/readme/learning-path.png" alt="依据当前课程与学习证据生成的个性化学习路径" width="100%" /></a><br />
<sub>下一步目标与分阶段学习安排</sub>
</td>
<td width="50%" align="center">
<strong>📖 拓展阅读</strong><br /><br />
<a href="assets/readme/reading.png"><img src="assets/readme/reading.png" alt="针对分类模型评估学习需求生成的图书推荐与阅读书架" width="100%" /></a><br />
<sub>主题书目、推荐理由与配套材料</sub>
</td>
</tr>
</table>

<a id="resources"></a>

## 📚 一门课程，多种学习资源

| 资源形式 | 内容与用途 |
| --- | --- |
| 🖼️ **讲解课件** | 按知识点组织幻灯片、公式、图表与课堂讲解 |
| 🕸️ **知识图谱与思维导图** | 将概念、依赖关系和重点内容整理为可探索的知识结构 |
| 🧩 **交互页面** | 通过参数调节、可视化模拟、代码示例和小型实验理解概念 |
| ✍️ **分层练习** | 提供选择题、主观题与解析，支持课堂测验及独立练习 |
| 🎞️ **多媒体资源** | 组织讲解脚本、分镜与配音内容，支持接入图像、视频和语音能力 |
| 🧪 **代码与实践任务** | 将课程知识转化为实操案例、项目任务和过程性练习 |
| 📖 **阅读与学习路径** | 衔接当前课程、推荐书目和后续学习目标 |

### 🧭 从输入到反馈

1. **明确目标**：输入课程主题、学习需求与已有基础，结合课程资料确定学习范围。
2. **规划课程**：生成课程大纲，组织讲解、互动、测验与实践场景。
3. **进入课堂**：跟随讲解学习，在当前场景中提问、讨论或动手操作。
4. **完成练习**：查看答题结果、知识点掌握情况与需要回看的资料。
5. **继续学习**：结合新的学习记录更新画像、调整路径，并补充拓展阅读。

<a id="classroom"></a>

## 🧑‍🏫 互动课堂与项目实践

- **有上下文的答疑**：围绕当前课件和学习内容发起问答，结合教师与学习同伴的讨论理解问题。
- **讲解与白板**：课堂讲稿、教学动作和白板说明配合场景播放，支持暂停、回看与切换。
- **可操作的知识**：在生成的交互页面中调整参数、观察变化，探索公式、图表与模拟过程。
- **项目式学习**：以任务、角色、里程碑和成果提交组织实践过程，并提供过程指导与评价。

<div align="center">
<a href="assets/readme/interactive.png"><img src="assets/readme/interactive.png" alt="真实生成并运行的分类阈值与精确率召回率交互教学页面" width="100%" /></a>
</div>

<p align="center"><sub>分类阈值交互实验 · 调整参数，观察教学示例中的指标变化</sub></p>

### 📊 让画像保留学习依据

**理解能力 · 批判性思维 · 分析能力 · 阅读与解释能力 · 综合应用能力**

五个维度同时呈现能力估计、相关证据、置信度与学习建议。课程历史和练习中的得分、知识点表现、薄弱点可用于更新画像与后续路径；已有结果保留，新的学习证据可以继续补充。

<a id="reuse"></a>

## 🎨 编辑、保存与复用

- **内容可编辑**：调整幻灯片文字、图形、图片、布局与场景顺序，修改智能体阵容和教学动作。
- **AI 辅助修改**：通过自然语言修改课程内容，按需重新生成场景或讲解动作。
- **个人记录持续保存**：课程、对话、资料与测评记录按用户隔离，方便继续上次的学习。
- **跨屏幕学习**：桌面与手机采用响应式布局，课堂支持横竖屏呈现。

| 输出形式 | 保留内容 |
| --- | --- |
| 📑 **PPTX** | 可继续编辑的幻灯片，便于整理课件和课堂展示 |
| 📦 **资源包** | 课件与交互 HTML 等课程资源，便于分类复用 |
| 🗃️ **课堂 ZIP** | 课堂结构、场景和相关资源，可重新导入并继续学习 |

## 🧩 工程组成

**Next.js · React · TypeScript · Tailwind CSS · AI SDK · Zustand · IndexedDB**

| 层次 | 对应内容 |
| --- | --- |
| [应用与界面](app/) | 学习工作台、画像、知识库、测评、阅读与课堂页面 |
| [生成与编排](lib/) | 模型调用、课程生成、智能体协作、学习分析与用户数据管理 |
| [课程工作区](packages/@stellargenesis/) | DSL 数据契约、幻灯片渲染、内容导入与浏览器存储 |

## 📜 许可证

项目根目录遵循 [MIT License](LICENSE)。工作区子包保留各自许可证；其中 [mathml2omml](packages/mathml2omml/) 为 LGPL-3.0-or-later，[pptxgenjs](packages/pptxgenjs/) 为 MIT。
