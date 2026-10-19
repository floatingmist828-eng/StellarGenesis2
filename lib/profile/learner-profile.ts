export type LearnerProfileDimensionId =
  | 'major'
  | 'goal'
  | 'foundation'
  | 'cognitiveStyle'
  | 'weakPoints'
  | 'resourcePreference'
  | 'practicePreference'
  | 'pace';

export interface LearnerProfileDimension {
  id: LearnerProfileDimensionId;
  label: string;
  value: string;
  evidence: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface LearnerResourceRecommendation {
  type: 'document' | 'mindmap' | 'quiz' | 'reading' | 'media' | 'lab';
  title: string;
  agentRole: string;
  reason: string;
}

export interface LearnerPathStep {
  title: string;
  objective: string;
  resourceTypes: LearnerResourceRecommendation['type'][];
}

export interface LearnerProfileSnapshot {
  dimensions: LearnerProfileDimension[];
  recommendedResources: LearnerResourceRecommendation[];
  path: LearnerPathStep[];
  safetyNotes: string[];
  sourceText: string;
}

export type LearnerResourceType = LearnerResourceRecommendation['type'];

export interface LearnerBehaviorEvent {
  topics: string[];
  goals: string[];
  resources: LearnerResourceType[];
  modes: {
    webSearch: boolean;
    interactive: boolean;
    taskEngine: boolean;
    documentUpload: boolean;
  };
  signals: string[];
  occurredAt: string;
}

export interface LearnerBehaviorStats {
  version: 1;
  totalGenerations: number;
  topicHits: Record<string, number>;
  goalHits: Record<string, number>;
  resourceHits: Record<LearnerResourceType, number>;
  modeHits: {
    webSearch: number;
    interactive: number;
    taskEngine: number;
    documentUpload: number;
  };
  latestSignals: string[];
  firstSeenAt?: string;
  lastUpdatedAt?: string;
}

interface KeywordRule<T extends string> {
  key: T;
  label: string;
  keywords: string[];
}

const DIMENSION_META: Record<LearnerProfileDimensionId, string> = {
  major: '专业/领域',
  goal: '学习目标',
  foundation: '知识基础',
  cognitiveStyle: '认知风格',
  weakPoints: '知识短板',
  resourcePreference: '资源偏好',
  practicePreference: '实践偏好',
  pace: '学习节奏',
};

const TOPIC_RULES = [
  {
    key: 'ai',
    label: '人工智能/机器学习',
    keywords: ['人工智能', '机器学习', '深度学习', '神经网络', '大模型', 'llm', 'ai ', 'ai,', 'ml'],
  },
  {
    key: 'software',
    label: '计算机/软件工程',
    keywords: [
      '计算机',
      '软件',
      '编程',
      '程序设计',
      '前端',
      '后端',
      'java',
      'python',
      'typescript',
    ],
  },
  {
    key: 'data',
    label: '数据科学/数据库',
    keywords: ['数据科学', '大数据', '数据分析', '数据库', '数据挖掘', '可视化分析'],
  },
  {
    key: 'electronics',
    label: '电子信息/自动化',
    keywords: ['电子信息', '自动化', '通信', '电路', '嵌入式', '传感器'],
  },
  {
    key: 'general',
    label: '通识/跨学科',
    keywords: ['通识', '跨学科', '入门', '零基础', '基础课'],
  },
] as const satisfies ReadonlyArray<KeywordRule<string>>;

const GOAL_RULES = [
  {
    key: 'competition',
    label: '项目实践',
    keywords: ['项目', '作品', 'demo', '演示'],
  },
  {
    key: 'exam',
    label: '考试/课程通过',
    keywords: ['考试', '期末', '复习', '作业', '补考', '通过', '刷题'],
  },
  {
    key: 'career',
    label: '就业/面试能力',
    keywords: ['就业', '面试', '实习', '求职', '简历', '岗位'],
  },
  {
    key: 'onboarding',
    label: '系统入门',
    keywords: ['入门', '从零', '零基础', '基础', '快速了解'],
  },
  {
    key: 'advanced',
    label: '深入进阶',
    keywords: ['进阶', '深入', '高级', '源码', '论文', '研究'],
  },
] as const satisfies ReadonlyArray<KeywordRule<string>>;

const RESOURCE_RULES = [
  {
    key: 'document',
    label: '讲解文档',
    keywords: ['文档', '讲义', '课件', 'ppt', 'slide', '解释', '讲解'],
  },
  {
    key: 'mindmap',
    label: '知识图谱/思维导图',
    keywords: ['思维导图', '知识图谱', '图谱', '框架', '结构图', '图解'],
  },
  {
    key: 'quiz',
    label: '分层练习题库',
    keywords: ['题', '练习', '测试', '测验', '刷题', '题库', '错题'],
  },
  {
    key: 'reading',
    label: '拓展阅读清单',
    keywords: ['阅读', '资料', '论文', '文献', '清单', '参考'],
  },
  {
    key: 'media',
    label: '视频/动画资源',
    keywords: ['视频', '动画', '多媒体', '演示动画', '可视化'],
  },
  {
    key: 'lab',
    label: '代码/实操案例',
    keywords: ['代码', '实验', '案例', '项目', '动手', '实操', '实践'],
  },
] as const satisfies ReadonlyArray<KeywordRule<LearnerResourceType>>;

const RESOURCE_META: Record<LearnerResourceType, Omit<LearnerResourceRecommendation, 'type'>> = {
  document: {
    title: '个性化讲解文档',
    agentRole: '课程讲解智能体',
    reason: '把课程主题组织成可阅读、可复习的解释材料。',
  },
  mindmap: {
    title: '知识图谱/思维导图',
    agentRole: '知识结构智能体',
    reason: '将分散知识点整理为层级结构，降低资源筛选成本。',
  },
  quiz: {
    title: '分层练习题库',
    agentRole: '测评反馈智能体',
    reason: '用低门槛题目定位薄弱点，再逐步提升题目难度。',
  },
  reading: {
    title: '拓展阅读清单',
    agentRole: '资源推荐智能体',
    reason: '推荐可核验资料，并标注适用阶段。',
  },
  media: {
    title: '视频/动画资源',
    agentRole: '多媒体生成智能体',
    reason: '把抽象过程转换为更容易观察的动态材料。',
  },
  lab: {
    title: '代码/实操案例',
    agentRole: '实践项目智能体',
    reason: '把知识转成可操作任务，形成可展示的学习产出。',
  },
};

const RESOURCE_DEFAULT_ORDER: LearnerResourceType[] = [
  'document',
  'mindmap',
  'quiz',
  'reading',
  'lab',
  'media',
];

export function createEmptyLearnerBehaviorStats(): LearnerBehaviorStats {
  return {
    version: 1,
    totalGenerations: 0,
    topicHits: {},
    goalHits: {},
    resourceHits: {
      document: 0,
      mindmap: 0,
      quiz: 0,
      reading: 0,
      media: 0,
      lab: 0,
    },
    modeHits: {
      webSearch: 0,
      interactive: 0,
      taskEngine: 0,
      documentUpload: 0,
    },
    latestSignals: [],
  };
}

export const EMPTY_LEARNER_BEHAVIOR_STATS = createEmptyLearnerBehaviorStats();

function normalizeText(...parts: Array<string | undefined>) {
  return parts
    .map((part) => part?.trim())
    .filter(Boolean)
    .join('\n')
    .replace(/\s+/g, ' ')
    .trim();
}

function includesAny(text: string, keywords: readonly string[]) {
  const lower = text.toLowerCase();
  return keywords.some((keyword) => lower.includes(keyword.toLowerCase()));
}

function matchRuleKeys<T extends string>(text: string, rules: ReadonlyArray<KeywordRule<T>>) {
  return rules.filter((rule) => includesAny(text, rule.keywords)).map((rule) => rule.key);
}

function labelFor<T extends string>(key: string, rules: ReadonlyArray<KeywordRule<T>>) {
  return rules.find((rule) => rule.key === key)?.label ?? key;
}

function topEntries(counter: Record<string, number>, limit = 2) {
  return Object.entries(counter)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

function counterLabel<T extends string>(
  counter: Record<string, number>,
  rules: ReadonlyArray<KeywordRule<T>>,
  limit = 2,
) {
  return topEntries(counter, limit)
    .map(([key, count]) => `${labelFor(key, rules)}(${count})`)
    .join('、');
}

function resourceLabel(type: LearnerResourceType) {
  return RESOURCE_RULES.find((rule) => rule.key === type)?.label ?? RESOURCE_META[type].title;
}

function resourceCounterLabel(counter: Record<LearnerResourceType, number>, limit = 3) {
  return topEntries(counter, limit)
    .map(([key, count]) => `${resourceLabel(key as LearnerResourceType)}(${count})`)
    .join('、');
}

function confidenceFromCounter(
  count: number,
  total: number,
): LearnerProfileDimension['confidence'] {
  if (count <= 0 || total <= 0) return 'low';
  if (count >= 3 || count / total >= 0.6) return 'high';
  return 'medium';
}

function dimension(
  id: LearnerProfileDimensionId,
  value: string,
  evidence: string,
  confidence: LearnerProfileDimension['confidence'],
): LearnerProfileDimension {
  return {
    id,
    label: DIMENSION_META[id],
    value,
    evidence,
    confidence,
  };
}

export function normalizeLearnerBehaviorStats(
  stats?: Partial<LearnerBehaviorStats>,
): LearnerBehaviorStats {
  const empty = createEmptyLearnerBehaviorStats();
  return {
    version: 1,
    totalGenerations: stats?.totalGenerations ?? 0,
    topicHits: { ...(stats?.topicHits ?? {}) },
    goalHits: { ...(stats?.goalHits ?? {}) },
    resourceHits: {
      ...empty.resourceHits,
      ...(stats?.resourceHits ?? {}),
    },
    modeHits: {
      ...empty.modeHits,
      ...(stats?.modeHits ?? {}),
    },
    latestSignals: [...(stats?.latestSignals ?? [])].slice(-6),
    firstSeenAt: stats?.firstSeenAt,
    lastUpdatedAt: stats?.lastUpdatedAt,
  };
}

export function createLearnerBehaviorEventFromGeneration(input: {
  requirement: string;
  webSearch?: boolean;
  interactiveMode?: boolean;
  taskEngineMode?: boolean;
  documentUploaded?: boolean;
  occurredAt?: string;
}): LearnerBehaviorEvent {
  const text = normalizeText(input.requirement);
  const topics = matchRuleKeys(text, TOPIC_RULES);
  const goals = matchRuleKeys(text, GOAL_RULES);
  const resources = new Set<LearnerResourceType>(matchRuleKeys(text, RESOURCE_RULES));

  if (input.interactiveMode) resources.add('quiz');
  if (input.taskEngineMode) resources.add('lab');
  if (resources.size === 0) resources.add('document');

  const signals = [
    ...topics.map((key) => `主题:${labelFor(key, TOPIC_RULES)}`),
    ...goals.map((key) => `目标:${labelFor(key, GOAL_RULES)}`),
    ...Array.from(resources).map((key) => `资源:${resourceLabel(key)}`),
  ];

  return {
    topics,
    goals,
    resources: Array.from(resources),
    modes: {
      webSearch: Boolean(input.webSearch),
      interactive: Boolean(input.interactiveMode),
      taskEngine: Boolean(input.taskEngineMode),
      documentUpload: Boolean(input.documentUploaded),
    },
    signals,
    occurredAt: input.occurredAt ?? new Date().toISOString(),
  };
}

function increment(counter: Record<string, number>, keys: string[]) {
  const next = { ...counter };
  for (const key of keys) next[key] = (next[key] ?? 0) + 1;
  return next;
}

export function mergeLearnerBehaviorEvent(
  currentStats: Partial<LearnerBehaviorStats> | undefined,
  event: LearnerBehaviorEvent,
): LearnerBehaviorStats {
  const stats = normalizeLearnerBehaviorStats(currentStats);
  const modeHits = { ...stats.modeHits };
  if (event.modes.webSearch) modeHits.webSearch += 1;
  if (event.modes.interactive) modeHits.interactive += 1;
  if (event.modes.taskEngine) modeHits.taskEngine += 1;
  if (event.modes.documentUpload) modeHits.documentUpload += 1;

  return {
    ...stats,
    totalGenerations: stats.totalGenerations + 1,
    topicHits: increment(stats.topicHits, event.topics),
    goalHits: increment(stats.goalHits, event.goals),
    resourceHits: increment(stats.resourceHits, event.resources) as Record<
      LearnerResourceType,
      number
    >,
    modeHits,
    latestSignals: [...stats.latestSignals, ...event.signals].slice(-6),
    firstSeenAt: stats.firstSeenAt ?? event.occurredAt,
    lastUpdatedAt: event.occurredAt,
  };
}

function pendingDimensions(): LearnerProfileDimension[] {
  const evidence = '当前用户还没有产生可用于画像的学习行为记录';
  return [
    dimension('major', '行为待积累', evidence, 'low'),
    dimension('goal', '行为待积累', evidence, 'low'),
    dimension('foundation', '待由测验和练习反馈更新', evidence, 'low'),
    dimension('cognitiveStyle', '待由资源使用行为更新', evidence, 'low'),
    dimension('weakPoints', '待由错题和停留反馈更新', evidence, 'low'),
    dimension('resourcePreference', '待由资源选择行为更新', evidence, 'low'),
    dimension('practicePreference', '待由练习/项目行为更新', evidence, 'low'),
    dimension('pace', '待由连续学习节奏更新', evidence, 'low'),
  ];
}

function inferCognitiveStyle(stats: LearnerBehaviorStats) {
  const resources = stats.resourceHits;
  const topResource = topEntries(resources, 1)[0];
  if (!topResource) {
    return dimension('cognitiveStyle', '待由资源使用行为更新', '尚无资源偏好记录', 'low');
  }

  const [type, count] = topResource as [LearnerResourceType, number];
  const styleByResource: Record<LearnerResourceType, string> = {
    document: '文字讲解与结构化归纳',
    mindmap: '可视化结构理解优先',
    quiz: '测评反馈驱动',
    reading: '阅读拓展与资料归纳',
    media: '多媒体演示辅助理解',
    lab: '实操案例驱动',
  };
  return dimension(
    'cognitiveStyle',
    styleByResource[type],
    `资源行为中 ${resourceLabel(type)} 出现 ${count} 次`,
    confidenceFromCounter(count, stats.totalGenerations),
  );
}

function inferPracticePreference(stats: LearnerBehaviorStats) {
  const labCount = stats.resourceHits.lab + stats.modeHits.taskEngine;
  const quizCount = stats.resourceHits.quiz + stats.modeHits.interactive;
  if (labCount > 0 && labCount >= quizCount) {
    return dimension(
      'practicePreference',
      '代码/项目实操优先',
      `实操相关行为 ${labCount} 次`,
      confidenceFromCounter(labCount, stats.totalGenerations),
    );
  }
  if (quizCount > 0) {
    return dimension(
      'practicePreference',
      '练习测评反馈优先',
      `练习/互动相关行为 ${quizCount} 次`,
      confidenceFromCounter(quizCount, stats.totalGenerations),
    );
  }
  return dimension('practicePreference', '待由练习/项目行为更新', '尚无练习或项目行为记录', 'low');
}

function inferPace(stats: LearnerBehaviorStats) {
  if (stats.totalGenerations >= 4) {
    return dimension(
      'pace',
      '持续迭代学习',
      `已累计 ${stats.totalGenerations} 次课程生成行为`,
      'medium',
    );
  }
  if (stats.totalGenerations > 0) {
    return dimension(
      'pace',
      '初始探索阶段',
      `已累计 ${stats.totalGenerations} 次课程生成行为`,
      'low',
    );
  }
  return dimension('pace', '待由连续学习节奏更新', '尚无连续行为记录', 'low');
}

function buildDimensions(stats: LearnerBehaviorStats): LearnerProfileDimension[] {
  if (stats.totalGenerations === 0) return pendingDimensions();

  const topTopic = topEntries(stats.topicHits, 1)[0];
  const topGoal = topEntries(stats.goalHits, 1)[0];
  const resourceSummary = resourceCounterLabel(stats.resourceHits, 3);

  return [
    dimension(
      'major',
      topTopic ? labelFor(topTopic[0], TOPIC_RULES) : '待通过更多行为确认',
      topTopic
        ? `主题行为: ${counterLabel(stats.topicHits, TOPIC_RULES, 2)}`
        : '尚未识别到稳定主题',
      confidenceFromCounter(topTopic?.[1] ?? 0, stats.totalGenerations),
    ),
    dimension(
      'goal',
      topGoal ? labelFor(topGoal[0], GOAL_RULES) : '待通过更多行为确认',
      topGoal ? `目标行为: ${counterLabel(stats.goalHits, GOAL_RULES, 2)}` : '尚未识别到稳定目标',
      confidenceFromCounter(topGoal?.[1] ?? 0, stats.totalGenerations),
    ),
    dimension(
      'foundation',
      '待由测验和练习反馈更新',
      '当前仅记录生成行为，尚未接入测验正确率和练习过程数据',
      'low',
    ),
    inferCognitiveStyle(stats),
    dimension(
      'weakPoints',
      '待由错题和停留反馈更新',
      '当前仅记录生成行为，不能直接判断薄弱知识点',
      'low',
    ),
    dimension(
      'resourcePreference',
      resourceSummary || '待由资源选择行为更新',
      resourceSummary ? `资源行为: ${resourceSummary}` : '尚无资源选择行为记录',
      resourceSummary ? 'medium' : 'low',
    ),
    inferPracticePreference(stats),
    inferPace(stats),
  ];
}

function buildResourcePlan(stats: LearnerBehaviorStats): LearnerResourceRecommendation[] {
  const preferredTypes = topEntries(stats.resourceHits, 6).map(
    ([type]) => type as LearnerResourceType,
  );
  const ordered = Array.from(new Set([...preferredTypes, ...RESOURCE_DEFAULT_ORDER])).slice(0, 5);

  return ordered.map((type) => {
    const hitCount = stats.resourceHits[type] ?? 0;
    const base = RESOURCE_META[type];
    return {
      type,
      title: base.title,
      agentRole: base.agentRole,
      reason:
        hitCount > 0
          ? `该资源类型在历史行为中出现 ${hitCount} 次，优先纳入多智能体生成计划。`
          : `${base.reason} 后续会随资源点击、练习反馈继续调整排序。`,
    };
  });
}

function buildPath(stats: LearnerBehaviorStats): LearnerPathStep[] {
  if (stats.totalGenerations === 0) {
    return [
      {
        title: '行为采集',
        objective: '先记录课程生成、资源选择、练习提交等行为，再形成稳定画像。',
        resourceTypes: ['document'],
      },
      {
        title: '画像更新',
        objective: '由累计行为更新主题、目标、资源偏好和学习节奏。',
        resourceTypes: ['mindmap', 'quiz'],
      },
      {
        title: '资源匹配',
        objective: '根据画像选择讲解、图谱、题库、阅读和实操资源。',
        resourceTypes: ['document', 'mindmap', 'quiz', 'reading', 'lab'],
      },
    ];
  }

  return [
    {
      title: '行为诊断',
      objective: '使用历史生成和资源行为校准本次课程的主题、目标和难度。',
      resourceTypes: ['document', 'quiz'],
    },
    {
      title: '结构化理解',
      objective: '用讲解和知识结构资源建立核心概念框架。',
      resourceTypes: ['document', 'mindmap'],
    },
    {
      title: '练习反馈',
      objective: '通过分层题库或互动任务收集新的表现数据。',
      resourceTypes: ['quiz'],
    },
    {
      title: '项目迁移',
      objective: '用实操案例把知识迁移到项目或岗位任务。',
      resourceTypes: ['lab', 'reading'],
    },
  ];
}

export function buildLearnerProfileSnapshotFromBehavior(
  inputStats?: Partial<LearnerBehaviorStats>,
): LearnerProfileSnapshot {
  const stats = normalizeLearnerBehaviorStats(inputStats);
  const dimensions = buildDimensions(stats);

  return {
    dimensions,
    recommendedResources: buildResourcePlan(stats),
    path: buildPath(stats),
    safetyNotes: [
      '画像只来自累计学习行为，不从当前输入即时编造稳定标签。',
      '知识基础和知识短板必须等待测验、练习或资源使用反馈后再提高置信度。',
      '事实性知识优先使用上传材料、检索结果或可核验来源；不确定内容需要标注待核验。',
    ],
    sourceText:
      stats.totalGenerations > 0
        ? `behavior-events:${stats.totalGenerations}; last-updated:${stats.lastUpdatedAt ?? 'unknown'}`
        : 'behavior-events:0',
  };
}

export function formatLearnerProfileForPrompt(snapshot: LearnerProfileSnapshot): string {
  const dimensions = snapshot.dimensions
    .map(
      (item) => `- ${item.label}: ${item.value} (${item.confidence}); evidence: ${item.evidence}`,
    )
    .join('\n');
  const resources = snapshot.recommendedResources
    .map((item) => `- ${item.agentRole}: ${item.title}; reason: ${item.reason}`)
    .join('\n');
  const path = snapshot.path
    .map((item, index) => `${index + 1}. ${item.title}: ${item.objective}`)
    .join('\n');
  const safety = snapshot.safetyNotes.map((item) => `- ${item}`).join('\n');

  return [
    '## Behavior-Derived Learner Profile',
    `Source: ${snapshot.sourceText}`,
    'Derived only from accumulated learner behavior. Do not infer stable learner traits from the current request alone.',
    dimensions,
    '',
    '## Multi-Agent Resource Plan',
    resources,
    '',
    '## Personalized Learning Path',
    path,
    '',
    '## Safety And Anti-Hallucination Notes',
    safety,
  ].join('\n');
}
