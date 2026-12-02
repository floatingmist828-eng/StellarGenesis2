'use client';

import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Layers3,
  ListChecks,
  MessageCircleMore,
  Network,
  Orbit,
  Pause,
  Play,
  RefreshCw,
  Route,
  Send,
  Sparkles,
  Target,
  Telescope,
  WandSparkles,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LearnerAbilityRadar } from '@/components/profile/learner-ability-radar';
import type {
  GeneratedLearnerAbility,
  GeneratedLearningPathStep,
} from '@/lib/profile/generated-learner-profile';

interface WelcomeGateProps {
  children: ReactNode;
}

const GITHUB_REPO_URL = 'https://github.com/floatingmist828-eng/StellarGenesis2';

/** GitHub "Invertocat" mark (lucide no longer ships brand icons). */
function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

type Showcase = {
  id: string;
  index: string;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  poster?: string;
  imageAlt: string;
  imagePosition: string;
  fit?: 'cover' | 'contain';
  visualKind: 'profile' | 'agent-flow' | 'media' | 'path' | 'orbit';
  evidenceLabel: string;
  Icon: LucideIcon;
  accent: string;
};

const PLATFORM_SESSION_KEY = 'xingyan-platform-entered';
const CAROUSEL_INTERVAL = 5200;

const SHOWCASES: Showcase[] = [
  {
    id: 'profile',
    index: '01',
    eyebrow: '学习画像',
    title: '理解每一位学习者，而不是只回答一次问题',
    description: '从课程目标、知识基础与交互行为中持续更新画像，让资源、节奏和反馈真正因人而异。',
    image: '/landing/previews/learning-profile.png',
    imageAlt: '星衍 EduAgent 学习画像与课程需求输入界面',
    imagePosition: 'center top',
    visualKind: 'profile',
    evidenceLabel: '真实画像组件 · 状态演示',
    Icon: BrainCircuit,
    accent: '#78e6ff',
  },
  {
    id: 'agents',
    index: '02',
    eyebrow: '多智能体协同',
    title: '教师、同伴与资源智能体在同一课堂协作',
    description: '围绕同一学习任务分工、讨论与校验，让复杂课程不再依赖单一模型的一次性输出。',
    image: '/landing/previews/multi-agent.png',
    imageAlt: '星衍课堂中的教师智能体、学生智能体和课程画布',
    imagePosition: 'center center',
    visualKind: 'agent-flow',
    evidenceLabel: '真实课堂界面 · 协作演示',
    Icon: Network,
    accent: '#a991ff',
  },
  {
    id: 'generation',
    index: '03',
    eyebrow: '资源生成',
    title: '把一个课程目标，展开成可直接使用的学习资源',
    description:
      '自动组织讲解、课件、练习与课堂活动，把生成结果放进完整的教学场景，而不是停留在文本框里。',
    image: '/landing/previews/resource-generation.gif',
    poster: '/landing/posters/resource-generation.jpg',
    imageAlt: '星衍 EduAgent 自动生成课程讲解和演示课件',
    imagePosition: 'center center',
    visualKind: 'media',
    evidenceLabel: '真实产品录屏',
    Icon: WandSparkles,
    accent: '#66a9ff',
  },
  {
    id: 'path',
    index: '04',
    eyebrow: '学习路径规划',
    title: '让下一步学习，有依据、有节奏、也有方向',
    description: '依据画像、知识依赖和完成情况动态规划学习路径，在补弱、进阶与拓展之间持续调整。',
    image: '/landing/previews/learning-path.png',
    imageAlt: '个性化学习路径与星轨资源矩阵',
    imagePosition: 'center center',
    fit: 'contain',
    visualKind: 'path',
    evidenceLabel: '真实路径组件 · 状态演示',
    Icon: Route,
    accent: '#f0cb71',
  },
  {
    id: 'graph',
    index: '05',
    eyebrow: '知识星图 / 资源协同',
    title: '把分散知识，连接成可以探索的课程星图',
    description: '知识库、学习画像、测评与资源工坊围绕星火引擎联动，节点、关系与重点内容一目了然。',
    image: '/landing/previews/knowledge-star-map.png',
    imageAlt: '星衍 EduAgent 知识星图与资源智能体协同界面',
    imagePosition: 'center center',
    fit: 'contain',
    visualKind: 'orbit',
    evidenceLabel: '真实星轨组件 · 关系演示',
    Icon: Orbit,
    accent: '#83f2dc',
  },
  {
    id: 'multimodal',
    index: '06',
    eyebrow: '多模态内容生成',
    title: '从文字讲解到三维交互，让知识真正可感知',
    description: '按课程内容生成图像、视频、语音、交互模拟与 3D 学习体验，适配不同学科与认知方式。',
    image: '/landing/previews/multimodal-generation.gif',
    poster: '/landing/posters/multimodal-generation.jpg',
    imageAlt: '星衍 EduAgent 生成的三维分子交互学习内容',
    imagePosition: 'center center',
    visualKind: 'media',
    evidenceLabel: '真实产品录屏',
    Icon: Layers3,
    accent: '#be8cff',
  },
  {
    id: 'feedback',
    index: '07',
    eyebrow: '智能答疑与反馈',
    title: '在学习发生的地方，给出及时而有上下文的反馈',
    description:
      '结合当前页面、测评结果和学习轨迹进行追问、讲解与反馈，把答疑变成持续学习的一部分。',
    image: '/landing/previews/qa-feedback.gif',
    poster: '/landing/posters/qa-feedback.jpg',
    imageAlt: '星衍 EduAgent 测评、讨论与智能答疑反馈界面',
    imagePosition: 'center center',
    visualKind: 'media',
    evidenceLabel: '真实产品录屏',
    Icon: MessageCircleMore,
    accent: '#ffb4df',
  },
];

const CAPABILITIES: Array<{
  title: string;
  label: string;
  description: string;
  Icon: LucideIcon;
  color: string;
  showcaseId: Showcase['id'];
}> = [
  {
    title: '画像先行',
    label: 'PERSONALIZED',
    description: '从学习基础、目标与行为出发，建立会持续生长的个体理解。',
    Icon: BrainCircuit,
    color: '#7de8ff',
    showcaseId: 'profile',
  },
  {
    title: '群体协同',
    label: 'MULTI-AGENT',
    description: '不同角色智能体分工协作，让规划、生成、评价彼此校验。',
    Icon: Network,
    color: '#a992ff',
    showcaseId: 'agents',
  },
  {
    title: '资源涌现',
    label: 'GENERATIVE',
    description: '围绕课程目标生成课件、练习、脚本、图像与交互内容。',
    Icon: WandSparkles,
    color: '#6ea8ff',
    showcaseId: 'generation',
  },
  {
    title: '路径演化',
    label: 'ADAPTIVE PATH',
    description: '结合知识依赖和学习反馈，动态给出下一步最适合的资源。',
    Icon: Route,
    color: '#f1cf7a',
    showcaseId: 'path',
  },
  {
    title: '知识成图',
    label: 'KNOWLEDGE GRAPH',
    description: '把概念、资源、能力与进度连接为可观察、可追溯的星图。',
    Icon: Database,
    color: '#79efd2',
    showcaseId: 'graph',
  },
  {
    title: '反馈闭环',
    label: 'LEARNING LOOP',
    description: '让答疑、练习和评价回流画像，推动下一轮更准确的学习。',
    Icon: MessageCircleMore,
    color: '#ffb0d9',
    showcaseId: 'feedback',
  },
];

const HERO_CAPABILITIES = [
  { label: '多智能体协同', Icon: Network, color: '#a991ff' },
  { label: '个性化学习', Icon: BrainCircuit, color: '#78e6ff' },
  { label: '资源生成', Icon: WandSparkles, color: '#66a9ff' },
  { label: '路径规划', Icon: Route, color: '#f0cb71' },
  { label: '多模态能力', Icon: Layers3, color: '#be8cff' },
] as const;

const LANDING_PROFILE_ABILITIES: GeneratedLearnerAbility[] = [
  {
    id: 'understanding',
    label: '概念理解',
    score: 86,
    confidence: 'high',
    evidence: ['连续完成概念辨析任务'],
    suggestion: '进入综合应用阶段',
  },
  {
    id: 'criticalThinking',
    label: '批判思维',
    score: 74,
    confidence: 'medium',
    evidence: ['主动追问结论依据'],
    suggestion: '增加开放问题练习',
  },
  {
    id: 'analysis',
    label: '分析推理',
    score: 81,
    confidence: 'high',
    evidence: ['能拆解多步骤任务'],
    suggestion: '尝试跨章节推理',
  },
  {
    id: 'reading',
    label: '阅读吸收',
    score: 68,
    confidence: 'medium',
    evidence: ['偏好图示与短讲解'],
    suggestion: '补充结构化导读',
  },
  {
    id: 'application',
    label: '迁移应用',
    score: 77,
    confidence: 'medium',
    evidence: ['完成两次情境迁移'],
    suggestion: '进入项目式任务',
  },
];

const LANDING_PATH_STEPS: GeneratedLearningPathStep[] = [
  {
    title: '补齐先修概念',
    objective: '用一组可视化例题校准知识基础。',
    reason: '画像显示概念理解稳定，但阅读吸收仍可加强。',
    status: 'next',
  },
  {
    title: '进入情境推演',
    objective: '在案例中完成分析、判断与解释。',
    reason: '分析推理能力已达到进阶任务阈值。',
    status: 'ongoing',
  },
  {
    title: '生成个性化练习',
    objective: '根据即时反馈调整题型与难度。',
    reason: '上一阶段反馈将决定下一轮推荐。',
    status: 'planned',
  },
];

const ORCHESTRATION_STEPS = [
  {
    index: '01',
    title: '理解学习者',
    description: '目标、基础与行为汇入动态画像。',
    phase: 0,
    Icon: BrainCircuit,
  },
  {
    index: '02',
    title: '智能体协作',
    description: '规划、检索、生成与评价角色并行工作。',
    phase: 2,
    Icon: Network,
  },
  {
    index: '03',
    title: '反馈再生长',
    description: '课堂结果回流画像，推动下一条学习路径。',
    phase: 4,
    Icon: RefreshCw,
  },
] as const;

const ORCHESTRATION_PHASES = [
  { label: '输入出现', detail: '接收学习目标与当前困难', Icon: Send },
  { label: '智能体唤醒', detail: '画像、规划与资源角色进入任务', Icon: BrainCircuit },
  { label: '任务分发', detail: '检索、生成与校验并行推进', Icon: Network },
  { label: '结果汇聚', detail: '多路结果在星火引擎完成整合', Icon: Layers3 },
  { label: '反馈回流', detail: '课堂表现写回画像并更新路径', Icon: RefreshCw },
] as const;

const AGENT_ROLES = [
  { name: '规划智能体', task: '拆解学习目标', avatar: '/avatars/assistant.svg', color: '#78e6ff' },
  { name: '检索智能体', task: '定位课程证据', avatar: '/avatars/reader.svg', color: '#83f2dc' },
  { name: '生成智能体', task: '组织多模态资源', avatar: '/avatars/builder.svg', color: '#a991ff' },
  { name: '评价智能体', task: '校验难度与结果', avatar: '/avatars/scholar.svg', color: '#f0cb71' },
] as const;

const ORBIT_MODULES = [
  { name: '星图画像', eyebrow: '学习者节点', Icon: BrainCircuit, color: '#78e6ff' },
  { name: '星核知识库', eyebrow: '知识节点', Icon: Database, color: '#66a9ff' },
  { name: '星匠工坊', eyebrow: '资源节点', Icon: Workflow, color: '#a991ff' },
  { name: '星测检验', eyebrow: '评价节点', Icon: ListChecks, color: '#83f2dc' },
  { name: '星拓升华', eyebrow: '拓展节点', Icon: Telescope, color: '#f0cb71' },
] as const;

const ORBIT_POSITIONS = [
  { left: '50%', top: '9%' },
  { left: '86%', top: '38%' },
  { left: '72%', top: '82%' },
  { left: '28%', top: '82%' },
  { left: '14%', top: '38%' },
] as const;

function useLoopStage(length: number, running: boolean, interval: number) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setStage((currentStage) => (currentStage + 1) % length);
    }, interval);
    return () => window.clearInterval(timer);
  }, [interval, length, running]);

  return [running ? stage : length - 1, setStage] as const;
}

function LearningProfileDemo({ running }: { running: boolean }) {
  const [stage] = useLoopStage(3, running, 1500);
  const states = [
    {
      label: '01 · 输入目标与行为',
      title: '希望掌握“机器学习模型评估”',
      detail: '已读取课程目标、基础水平与最近 6 次学习行为。',
      accent: '#78e6ff',
    },
    {
      label: '02 · 标签持续更新',
      title: '分析推理 +8 · 阅读吸收 +3',
      detail: '系统把完成度、追问方式和资源偏好写入画像证据。',
      accent: '#a991ff',
    },
    {
      label: '03 · 画像形成',
      title: '形成五维能力画像与下一步建议',
      detail: '新的能力分布将直接影响资源难度与学习路径。',
      accent: '#f0cb71',
    },
  ] as const;
  const currentState = states[stage];

  return (
    <div
      role="img"
      aria-label="示例学习画像从目标输入、标签更新到能力画像形成的动态过程"
      className="relative grid h-full min-h-[330px] overflow-hidden bg-[radial-gradient(circle_at_30%_45%,rgba(34,211,238,0.12),transparent_34%),#070b14] p-5 sm:min-h-[520px] sm:grid-cols-[1.15fr_.85fr] sm:items-center sm:p-8 lg:min-h-[650px]"
    >
      <div className="mx-auto w-full max-w-[440px] opacity-90 sm:max-w-[520px]">
        <LearnerAbilityRadar abilities={LANDING_PROFILE_ABILITIES} />
      </div>
      <div className="relative z-10 -mt-10 self-end sm:mt-0 sm:self-center">
        <div className="mb-3 flex flex-wrap gap-2" aria-hidden="true">
          {states.map((item, index) => (
            <span
              key={item.label}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
                index <= stage ? 'bg-cyan-300/80' : 'bg-white/10'
              }`}
            />
          ))}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentState.label}
            initial={running ? { opacity: 0, y: 12 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={running ? { opacity: 0, y: -8 } : undefined}
            className="rounded-2xl border border-white/12 bg-[#081322]/92 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.36)] backdrop-blur-xl sm:p-6"
          >
            <p
              className="text-[10px] font-semibold tracking-[0.16em]"
              style={{ color: currentState.accent }}
            >
              {currentState.label}
            </p>
            <p className="mt-3 text-base font-semibold text-white sm:text-xl">
              {currentState.title}
            </p>
            <p className="mt-2 text-xs leading-5 text-slate-400 sm:text-sm sm:leading-6">
              {currentState.detail}
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-[10px] text-cyan-100/80">
              <span className="rounded-full border border-cyan-200/15 bg-cyan-300/[0.07] px-2.5 py-1">
                动态画像
              </span>
              <span className="rounded-full border border-violet-200/15 bg-violet-300/[0.07] px-2.5 py-1">
                证据可追溯
              </span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function AgentFlowDemo({ running }: { running: boolean }) {
  const [stage] = useLoopStage(4, running, 1400);
  const status = [
    ['任务输入', '为“神经网络反向传播”组织一节可交互微课'],
    ['角色分工', '规划、检索、生成与评价智能体接收子任务'],
    ['并行处理', '四个角色同步工作，并持续交换中间证据'],
    ['结果汇聚', '星火引擎完成整合，输出课程、练习与反馈'],
  ] as const;

  return (
    <div
      role="img"
      aria-label="多智能体从任务输入、角色分工、并行处理到结果汇聚的协作过程"
      className="relative h-full min-h-[330px] overflow-hidden bg-[#070b14] p-5 sm:min-h-[520px] sm:p-8 lg:min-h-[650px]"
    >
      <Image
        src="/landing/previews/multi-agent.png"
        alt=""
        fill
        loading="lazy"
        sizes="(max-width: 1024px) 100vw, 68vw"
        className="object-cover opacity-20"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(98,80,210,0.16),transparent_48%),linear-gradient(180deg,rgba(7,11,20,0.32),#070b14_92%)]" />
      <div className="relative z-10 flex h-full flex-col">
        <motion.div
          animate={{ borderColor: stage === 0 ? 'rgba(120,230,255,.58)' : 'rgba(255,255,255,.12)' }}
          className="rounded-2xl border bg-[#081322]/88 p-4 backdrop-blur-xl sm:p-5"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full bg-cyan-300/10 text-cyan-200">
              <Send className="size-4" />
            </span>
            <div>
              <p className="text-[10px] tracking-[0.18em] text-slate-500">LEARNING TASK</p>
              <p className="mt-1 text-sm font-medium text-white sm:text-base">{status[0][1]}</p>
            </div>
          </div>
        </motion.div>

        <div className="my-auto grid grid-cols-2 gap-3 sm:grid-cols-4">
          {AGENT_ROLES.map((role, index) => {
            const active = stage >= 1;
            const processing = stage === 2;
            return (
              <motion.div
                key={role.name}
                initial={running ? { opacity: 0, y: 12 } : false}
                animate={{
                  opacity: active || !running ? 1 : 0.45,
                  y: 0,
                  scale: processing && running ? [1, 1.035, 1] : 1,
                }}
                transition={
                  processing && running
                    ? { delay: index * 0.12, duration: 1.1, repeat: Infinity }
                    : { delay: index * 0.06, duration: 0.35 }
                }
                className="rounded-2xl border border-white/10 bg-[#09111f]/92 p-3 text-center backdrop-blur-xl sm:p-4"
              >
                <span className="mx-auto grid size-11 place-items-center overflow-hidden rounded-full border border-white/12 bg-white/[0.04]">
                  <Image
                    src={role.avatar}
                    alt=""
                    width={44}
                    height={44}
                    className="size-full object-cover"
                  />
                </span>
                <p className="mt-3 text-xs font-semibold text-white sm:text-sm">{role.name}</p>
                <p className="mt-1 hidden text-[10px] leading-4 text-slate-500 sm:block">
                  {role.task}
                </p>
                <span
                  className="mt-3 inline-flex items-center gap-1 text-[9px] font-medium"
                  style={{ color: role.color }}
                >
                  <span className="size-1.5 rounded-full bg-current shadow-[0_0_10px_currentColor]" />
                  {stage < 2 ? '已唤醒' : stage === 2 ? '处理中' : '已完成'}
                </span>
              </motion.div>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={stage}
            initial={running ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={running ? { opacity: 0, y: -8 } : undefined}
            className="flex items-start gap-3 rounded-2xl border border-violet-200/15 bg-violet-300/[0.07] p-4"
          >
            {stage === 3 ? (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-300" />
            ) : (
              <Network className="mt-0.5 size-5 shrink-0 text-violet-300" />
            )}
            <div>
              <p className="text-xs font-semibold text-violet-100">{status[stage][0]}</p>
              <p className="mt-1 text-xs leading-5 text-slate-400 sm:text-sm">{status[stage][1]}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function LearningPathDemo({ running }: { running: boolean }) {
  const [stage] = useLoopStage(4, running, 1500);

  return (
    <div
      role="img"
      aria-label="学习目标经过节点推荐、路径高亮与反馈调整形成个性化学习路径"
      className="relative h-full min-h-[330px] overflow-hidden bg-[radial-gradient(circle_at_75%_22%,rgba(240,203,113,0.12),transparent_34%),#070b14] p-5 sm:min-h-[520px] sm:p-8 lg:min-h-[650px]"
    >
      <div className="flex items-start justify-between gap-4 rounded-2xl border border-amber-200/15 bg-amber-300/[0.055] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-amber-300/10 text-amber-200">
            <Target className="size-5" />
          </span>
          <div>
            <p className="text-[10px] tracking-[0.17em] text-amber-200/65">LEARNING GOAL</p>
            <p className="mt-1 text-sm font-semibold text-white sm:text-base">
              掌握模型评估，并完成一次真实案例分析
            </p>
          </div>
        </div>
        <span className="hidden rounded-full border border-white/10 px-3 py-1 text-[10px] text-slate-400 sm:block">
          画像匹配 86%
        </span>
      </div>

      <ol className="mt-4 space-y-3 sm:mt-6">
        {LANDING_PATH_STEPS.map((step, index) => {
          const highlighted = stage >= Math.min(index + 1, 2) || !running;
          const status =
            stage === 3 && index === 1
              ? '已根据反馈调整'
              : index === 0
                ? '下一步'
                : index === 1
                  ? '进行中'
                  : '待开始';
          return (
            <motion.li
              key={step.title}
              aria-current={highlighted && index === Math.min(stage, 2) ? 'step' : undefined}
              animate={{
                borderColor: highlighted ? 'rgba(125,232,255,.27)' : 'rgba(255,255,255,.08)',
                backgroundColor: highlighted ? 'rgba(125,232,255,.055)' : 'rgba(255,255,255,.025)',
              }}
              className="grid grid-cols-[38px_1fr] gap-3 rounded-2xl border p-3 sm:grid-cols-[44px_1fr_auto] sm:items-center sm:gap-4 sm:p-4"
            >
              <span className="grid size-9 place-items-center rounded-full border border-cyan-200/20 bg-cyan-300/[0.07] text-xs font-semibold text-cyan-200 sm:size-11">
                {index + 1}
              </span>
              <div>
                <p className="text-xs font-semibold text-white sm:text-sm">{step.title}</p>
                <p className="mt-1 hidden text-xs leading-5 text-slate-400 sm:block">
                  {step.objective}
                </p>
              </div>
              <span className="col-start-2 rounded-full text-[10px] text-slate-400 sm:col-start-auto sm:border sm:border-white/10 sm:px-3 sm:py-1">
                {status}
              </span>
            </motion.li>
          );
        })}
      </ol>

      <motion.div
        animate={{ opacity: stage === 3 || !running ? 1 : 0.35 }}
        className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-200/15 bg-emerald-300/[0.055] p-3 text-xs text-emerald-100/80 sm:mt-6 sm:p-4 sm:text-sm"
      >
        <RefreshCw className={`size-4 shrink-0 ${running && stage === 3 ? 'animate-spin' : ''}`} />
        反馈回流：练习正确率提升，第二阶段已切换为进阶案例。
      </motion.div>
    </div>
  );
}

function KnowledgeOrbitDemo({ running }: { running: boolean }) {
  const [stage] = useLoopStage(4, running, 1450);
  const [selectedModule, setSelectedModule] = useState<number | null>(null);
  const activeIndex = selectedModule ?? [0, 1, 3, 2][stage];
  const activeModule = ORBIT_MODULES[activeIndex];

  return (
    <div className="stellar-resource-system relative h-full min-h-[330px] overflow-hidden bg-[#070b14] p-4 sm:min-h-[520px] sm:p-7 lg:min-h-[650px]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.13),transparent_31%),radial-gradient(ellipse_at_50%_50%,transparent_0%,rgba(7,10,22,0.24)_58%,rgba(7,10,22,0.82)_100%)]" />
      <div className="relative mx-auto h-[78%] w-full max-w-[760px] sm:h-[84%]">
        <div
          className="stellar-orbit-flow stellar-orbit-flow-outer absolute inset-[7%] rounded-[50%] border border-cyan-100/16"
          style={{ animationPlayState: running ? 'running' : 'paused' }}
        />
        <div
          className="stellar-orbit-flow stellar-orbit-flow-inner absolute inset-[18%] rounded-[50%] border border-amber-100/12"
          style={{ animationPlayState: running ? 'running' : 'paused' }}
        />
        <div
          className="stellar-orbit-runner stellar-orbit-runner-primary"
          style={{ animationPlayState: running ? 'running' : 'paused' }}
        />
        <div
          className="stellar-orbit-runner stellar-orbit-runner-secondary"
          style={{ animationPlayState: running ? 'running' : 'paused' }}
        />

        {ORBIT_MODULES.map((module, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              type="button"
              key={module.name}
              style={ORBIT_POSITIONS[index]}
              aria-pressed={isActive}
              aria-label={`查看${module.name}关系详情`}
              onClick={() => setSelectedModule(index)}
              className={`stellar-orbit-planet z-20 flex w-[78px] flex-col items-center justify-center rounded-full border px-2 py-2 text-center backdrop-blur-md transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 sm:w-[112px] sm:px-3 sm:py-3 ${
                isActive
                  ? 'scale-105 border-white/45 bg-white/[0.13] shadow-[0_0_34px_rgba(34,211,238,0.18)]'
                  : 'border-white/12 bg-[#081322]/88 hover:border-white/30 hover:bg-white/[0.09]'
              }`}
            >
              <span
                className="grid size-7 place-items-center rounded-full border border-white/12 bg-slate-950/55 sm:size-9"
                style={{ color: module.color }}
              >
                <module.Icon className="size-3.5 sm:size-4" />
              </span>
              <span className="mt-1 text-[9px] font-semibold leading-3 text-white sm:text-xs">
                {module.name}
              </span>
              <span className="mt-0.5 hidden text-[8px] text-slate-500 sm:block">
                {module.eyebrow}
              </span>
            </button>
          );
        })}

        <div className="absolute left-1/2 top-1/2 z-30 flex size-[92px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-amber-200/35 bg-[#071326]/95 p-2 text-center shadow-[0_0_58px_rgba(34,211,238,0.17),0_0_30px_rgba(250,204,21,0.14)] ring-1 ring-amber-100/50 sm:size-[138px]">
          <Image
            src="/stellargenesis-mark.png"
            alt=""
            width={48}
            height={48}
            className="size-8 rounded-full sm:size-12"
          />
          <span className="mt-1 text-[10px] font-semibold text-white sm:text-sm">星火引擎</span>
          <span className="hidden text-[8px] text-amber-100/65 sm:block">关系汇聚 · 重点高亮</span>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeModule.name}
          initial={running ? { opacity: 0, y: 8 } : false}
          animate={{ opacity: 1, y: 0 }}
          exit={running ? { opacity: 0, y: -6 } : undefined}
          className="relative z-40 mx-auto -mt-1 flex max-w-xl items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#081322]/94 px-4 py-3 backdrop-blur-xl sm:px-5"
        >
          <div>
            <p className="text-[9px] tracking-[0.16em] text-cyan-300">节点展开 · 关系已连接</p>
            <p className="mt-1 text-xs font-semibold text-white sm:text-sm">{activeModule.name}</p>
          </div>
          <span className="text-[10px] text-slate-400">点击任一节点回看详情</span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function ShowcaseVisual({
  showcase,
  paused,
  reducedMotion,
}: {
  showcase: Showcase;
  paused: boolean;
  reducedMotion: boolean;
}) {
  const running = !paused && !reducedMotion;

  if (showcase.visualKind === 'profile') return <LearningProfileDemo running={running} />;
  if (showcase.visualKind === 'agent-flow') return <AgentFlowDemo running={running} />;
  if (showcase.visualKind === 'path') return <LearningPathDemo running={running} />;
  if (showcase.visualKind === 'orbit') return <KnowledgeOrbitDemo running={running} />;

  const source = paused || reducedMotion ? (showcase.poster ?? showcase.image) : showcase.image;
  return (
    <Image
      key={source}
      src={source}
      alt={showcase.imageAlt}
      fill
      unoptimized={source.endsWith('.gif')}
      loading="lazy"
      sizes="(max-width: 1024px) 100vw, 68vw"
      className={showcase.fit === 'contain' ? 'object-contain' : 'object-cover'}
      style={{ objectPosition: showcase.imagePosition }}
    />
  );
}

function OrchestrationFlowPanel({
  activePhase,
  paused,
  reducedMotion,
  onTogglePaused,
}: {
  activePhase: number;
  paused: boolean;
  reducedMotion: boolean;
  onTogglePaused: () => void;
}) {
  const current = ORCHESTRATION_PHASES[activePhase];

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, x: 34 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: reducedMotion ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-[28px] border border-cyan-100/15 bg-[#07101d] p-3 shadow-[0_42px_110px_rgba(0,0,0,0.52),0_0_80px_rgba(70,170,225,0.09)] sm:p-4"
      aria-label="智能体协作任务流"
    >
      <div className="relative overflow-hidden rounded-[20px] border border-white/8 bg-[#060b16] p-4 sm:p-6">
        <Image
          src="/landing/previews/learning-path.png"
          alt=""
          fill
          loading="lazy"
          sizes="(max-width: 1024px) 100vw, 62vw"
          className="object-cover opacity-[0.12]"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_52%,rgba(34,211,238,0.14),transparent_36%),linear-gradient(180deg,rgba(6,11,22,.72),rgba(6,11,22,.94))]" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-cyan-300">
              LIVE ORCHESTRATION
            </p>
            <p className="mt-1 text-xs text-slate-400">一次输入如何唤醒整片智能星系</p>
          </div>
          <button
            type="button"
            onClick={onTogglePaused}
            disabled={reducedMotion}
            aria-pressed={paused || reducedMotion}
            aria-label={
              reducedMotion
                ? '系统已启用减少动效'
                : paused
                  ? '继续协同架构演示'
                  : '暂停协同架构演示'
            }
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 text-xs text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 disabled:cursor-default disabled:opacity-60"
          >
            {paused || reducedMotion ? <Play className="size-4" /> : <Pause className="size-4" />}
            {reducedMotion ? '静态关键帧' : paused ? '继续' : '暂停'}
          </button>
        </div>

        <div
          className="relative z-10 mt-8 grid grid-cols-5 gap-2 sm:mt-12 sm:gap-3"
          role="list"
          aria-label="协同任务流阶段"
        >
          <div
            className="absolute left-[9%] right-[9%] top-5 h-px bg-white/10 sm:top-6"
            aria-hidden="true"
          >
            <motion.div
              className="h-full origin-left bg-gradient-to-r from-cyan-300 via-violet-400 to-amber-300"
              animate={{ scaleX: activePhase / (ORCHESTRATION_PHASES.length - 1) }}
              transition={{ duration: reducedMotion ? 0 : 0.45, ease: 'easeOut' }}
            />
          </div>
          {ORCHESTRATION_PHASES.map((phase, index) => {
            const reached = index <= activePhase;
            return (
              <div
                key={phase.label}
                role="listitem"
                className="relative flex min-w-0 flex-col items-center text-center"
              >
                <motion.span
                  animate={{
                    scale: index === activePhase && !reducedMotion ? [1, 1.08, 1] : 1,
                    borderColor: reached ? 'rgba(125,232,255,.55)' : 'rgba(255,255,255,.12)',
                  }}
                  transition={
                    index === activePhase && !reducedMotion
                      ? { duration: 1.4, repeat: Infinity }
                      : { duration: 0.25 }
                  }
                  className={`relative z-10 grid size-10 place-items-center rounded-full border bg-[#081322] sm:size-12 ${
                    reached
                      ? 'text-cyan-200 shadow-[0_0_22px_rgba(34,211,238,0.16)]'
                      : 'text-slate-600'
                  }`}
                >
                  <phase.Icon className="size-4 sm:size-5" />
                </motion.span>
                <span
                  className={`mt-3 hidden text-[10px] font-medium leading-4 sm:block ${reached ? 'text-slate-200' : 'text-slate-600'}`}
                >
                  {phase.label}
                </span>
              </div>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.label}
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            className="relative z-10 mt-8 rounded-2xl border border-white/10 bg-[#081322]/88 p-4 text-center backdrop-blur-xl sm:mt-10 sm:p-5"
          >
            <p className="text-xs font-semibold text-white sm:text-base">{current.label}</p>
            <p className="mt-1 text-[11px] leading-5 text-slate-400 sm:text-sm">{current.detail}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="grid gap-px overflow-hidden rounded-b-[18px] bg-white/10 sm:grid-cols-3">
        {[
          ['4', '协作智能体角色'],
          ['5', '清晰任务阶段'],
          ['∞', '反馈驱动迭代'],
        ].map(([value, label]) => (
          <div key={label} className="bg-[#07101d] px-5 py-5 text-center sm:py-6">
            <p className="text-2xl font-semibold tracking-[-0.04em] text-white sm:text-3xl">
              {value}
            </p>
            <p className="mt-2 text-[10px] tracking-[0.12em] text-slate-500">{label}</p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

type StarParticle = {
  x: number;
  y: number;
  radius: number;
  opacity: number;
  phase: number;
  speed: number;
};

function StarfieldCanvas({ reducedMotion }: { reducedMotion: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let isAnimating = false;
    let isInView = true;
    let isDocumentVisible = !document.hidden;
    const pointer = { x: 0, y: 0 };
    let particles: StarParticle[] = [];

    const seedParticles = () => {
      const count = Math.max(44, Math.min(96, Math.round(width / 18)));
      particles = Array.from({ length: count }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: index % 11 === 0 ? 1.8 : 0.6 + Math.random() * 1.1,
        opacity: 0.28 + Math.random() * 0.62,
        phase: Math.random() * Math.PI * 2,
        speed: 0.00035 + Math.random() * 0.00065,
      }));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      seedParticles();
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
    };

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      context.save();
      context.translate(pointer.x * -10, pointer.y * -7);

      for (const particle of particles) {
        const pulse = reducedMotion
          ? 0.8
          : 0.5 + Math.sin(time * particle.speed + particle.phase) * 0.5;
        const alpha = particle.opacity * (0.44 + pulse * 0.56);
        context.beginPath();
        context.fillStyle = `rgba(190, 232, 255, ${alpha})`;
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fill();
      }

      if (!reducedMotion) {
        const orbitCenterX = width * 0.68;
        const orbitCenterY = height * 0.7;
        const orbitSpecs = [
          { rx: width * 0.28, ry: height * 0.16, speed: 0.00012, phase: 0, color: '120, 224, 255' },
          {
            rx: width * 0.38,
            ry: height * 0.22,
            speed: -0.00009,
            phase: 1.8,
            color: '171, 141, 255',
          },
          {
            rx: width * 0.48,
            ry: height * 0.29,
            speed: 0.000065,
            phase: 3.1,
            color: '243, 205, 115',
          },
        ];

        for (const orbit of orbitSpecs) {
          context.beginPath();
          context.strokeStyle = `rgba(${orbit.color}, 0.1)`;
          context.lineWidth = 0.8;
          context.ellipse(orbitCenterX, orbitCenterY, orbit.rx, orbit.ry, -0.12, 0, Math.PI * 2);
          context.stroke();

          const angle = time * orbit.speed + orbit.phase;
          const runnerX = orbitCenterX + Math.cos(angle) * orbit.rx;
          const runnerY = orbitCenterY + Math.sin(angle) * orbit.ry;
          context.beginPath();
          context.fillStyle = `rgba(${orbit.color}, 0.92)`;
          context.shadowBlur = 13;
          context.shadowColor = `rgba(${orbit.color}, 0.82)`;
          context.arc(runnerX, runnerY, 2.1, 0, Math.PI * 2);
          context.fill();
          context.shadowBlur = 0;
        }
      }

      context.restore();
    };

    const render = (time: number) => {
      draw(time);
      if (!reducedMotion && isInView && isDocumentVisible) {
        animationFrame = window.requestAnimationFrame(render);
      } else {
        isAnimating = false;
      }
    };

    const startAnimation = () => {
      if (reducedMotion || isAnimating || !isInView || !isDocumentVisible) return;
      isAnimating = true;
      animationFrame = window.requestAnimationFrame(render);
    };

    const handleVisibilityChange = () => {
      isDocumentVisible = !document.hidden;
      if (isDocumentVisible) {
        startAnimation();
      } else {
        window.cancelAnimationFrame(animationFrame);
        isAnimating = false;
      }
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    draw(0);

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        if (isInView) {
          draw(0);
          startAnimation();
        } else {
          window.cancelAnimationFrame(animationFrame);
          isAnimating = false;
        }
      },
      { rootMargin: '120px 0px' },
    );
    observer.observe(canvas);
    startAnimation();

    return () => {
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full opacity-80"
    />
  );
}

function LandingPage({ onEnter }: { onEnter: () => void }) {
  const reducedMotion = Boolean(useReducedMotion());
  const [activeShowcase, setActiveShowcase] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [activeOrchestrationPhase, setActiveOrchestrationPhase] = useState(0);
  const [orchestrationPaused, setOrchestrationPaused] = useState(false);
  const { scrollY } = useScroll();
  const heroBackgroundY = useTransform(scrollY, [0, 900], [0, reducedMotion ? 0 : 86]);
  const heroContentY = useTransform(scrollY, [0, 720], [0, reducedMotion ? 0 : 42]);
  const current = SHOWCASES[activeShowcase];
  const showcasePaused = reducedMotion || userPaused || interactionPaused;
  const visibleOrchestrationPhase = reducedMotion
    ? ORCHESTRATION_PHASES.length - 1
    : activeOrchestrationPhase;
  const activeOrchestrationStory =
    visibleOrchestrationPhase <= 1 ? 0 : visibleOrchestrationPhase <= 3 ? 1 : 2;

  useEffect(() => {
    if (showcasePaused) return;
    const timer = window.setTimeout(() => {
      setActiveShowcase((index) => (index + 1) % SHOWCASES.length);
    }, CAROUSEL_INTERVAL);
    return () => window.clearTimeout(timer);
  }, [activeShowcase, showcasePaused]);

  useEffect(() => {
    if (reducedMotion || orchestrationPaused) return;
    const timer = window.setTimeout(() => {
      setActiveOrchestrationPhase((phase) => (phase + 1) % ORCHESTRATION_PHASES.length);
    }, 1900);
    return () => window.clearTimeout(timer);
  }, [activeOrchestrationPhase, orchestrationPaused, reducedMotion]);

  const goPrevious = () => {
    setActiveShowcase((index) => (index - 1 + SHOWCASES.length) % SHOWCASES.length);
  };

  const goNext = () => {
    setActiveShowcase((index) => (index + 1) % SHOWCASES.length);
  };

  const openShowcase = (showcaseId: Showcase['id']) => {
    const targetIndex = SHOWCASES.findIndex((showcase) => showcase.id === showcaseId);
    if (targetIndex === -1) return;
    setActiveShowcase(targetIndex);
    setUserPaused(true);
    window.requestAnimationFrame(() => {
      document.getElementById('experience')?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  };

  const selectOrchestrationStep = (stepIndex: number) => {
    setActiveOrchestrationPhase(ORCHESTRATION_STEPS[stepIndex].phase);
    setOrchestrationPaused(true);
  };

  return (
    <div className="relative overflow-x-clip bg-[#03050c] text-white selection:bg-cyan-300 selection:text-slate-950">
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#03050c]/78 backdrop-blur-2xl">
        <div className="mx-auto flex h-[72px] w-full max-w-[1480px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <a
            href="#top"
            className="group flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
            aria-label="星衍 EduAgent 首页"
          >
            <Image
              src="/stellargenesis-mark.png"
              alt="星衍 EduAgent"
              width={44}
              height={44}
              priority
              className="size-10 rounded-xl shadow-[0_0_28px_rgba(96,220,255,0.16)] transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105"
            />
            <div>
              <p className="text-sm font-semibold tracking-[0.04em] text-white">星衍 EduAgent</p>
              <p className="mt-0.5 text-[9px] tracking-[0.24em] text-slate-500">
                LEARNING CONSTELLATION
              </p>
            </div>
          </a>

          <div className="hidden items-center gap-8 text-sm text-slate-300 lg:flex">
            <a
              className="rounded-md transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
              href="#experience"
            >
              产品体验
            </a>
            <a
              className="rounded-md transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
              href="#capabilities"
            >
              星系能力
            </a>
            <a
              className="rounded-md transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
              href="#orchestration"
            >
              协同架构
            </a>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="在 GitHub 查看源码"
              title="GitHub"
              className="inline-flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-slate-200 transition-all hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#03050c]"
            >
              <GitHubMark className="size-5" />
            </a>
            <button
              type="button"
              onClick={onEnter}
              className="group inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border border-cyan-100/30 bg-white px-3 text-xs font-semibold text-slate-950 shadow-[0_0_30px_rgba(124,226,255,0.14)] transition-all hover:-translate-y-0.5 hover:bg-cyan-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#03050c] sm:px-5 sm:text-sm"
            >
              Enter Platform
              <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </nav>

      <main>
        <section
          id="top"
          className="relative isolate min-h-[900px] overflow-hidden pt-[72px] sm:min-h-[960px] lg:min-h-svh"
        >
          <motion.div
            aria-hidden="true"
            className="absolute -inset-x-[4%] -bottom-[9%] top-0"
            style={{ y: heroBackgroundY, scale: 1.06 }}
          >
            <Image
              src="/landing/xingyan-constellation-hero.png"
              alt=""
              fill
              priority
              loading="eager"
              sizes="100vw"
              className="object-cover object-center"
            />
          </motion.div>
          <div aria-hidden="true" className="absolute inset-0 bg-[#02050d]/35" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,5,13,0.4)_0%,rgba(2,5,13,0.06)_36%,rgba(2,5,13,0.12)_64%,#03050c_100%)]"
          />
          <StarfieldCanvas reducedMotion={reducedMotion} />

          <motion.div
            style={{ y: heroContentY }}
            className="relative z-10 mx-auto flex min-h-[calc(100svh-72px)] w-full max-w-[1480px] flex-col items-center px-5 pb-28 pt-24 text-center sm:px-8 sm:pt-28 lg:px-12 lg:pt-[15vh]"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2 rounded-full border border-cyan-100/20 bg-[#07101d]/68 px-4 py-2 text-[10px] font-medium tracking-[0.2em] text-cyan-100 backdrop-blur-xl sm:text-xs"
            >
              <Sparkles className="size-3.5 text-[#f2d37d]" />
              面向高校课程的个性化学习多智能体系统
            </motion.div>

            <motion.h1
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
              className="mt-7 max-w-6xl text-[clamp(3.75rem,9vw,9rem)] font-semibold leading-[0.86] tracking-[-0.065em] text-white lg:max-w-none lg:whitespace-nowrap"
            >
              <span className="font-serif font-normal tracking-[-0.08em]">星衍</span>{' '}
              <span className="bg-gradient-to-r from-cyan-100 via-[#f2d47d] to-violet-200 bg-clip-text text-transparent">
                EduAgent
              </span>
            </motion.h1>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16, duration: 0.75, ease: 'easeOut' }}
              className="mt-8 max-w-4xl text-balance text-[clamp(1.25rem,2.6vw,2.25rem)] font-medium leading-tight tracking-[-0.035em] text-slate-100 lg:max-w-none lg:whitespace-nowrap"
            >
              Intelligence in Constellation.
              <br className="lg:hidden" /> Learning in Your Orbit!
            </motion.p>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.28, duration: 0.75 }}
              className="mt-6 max-w-2xl text-balance text-sm leading-7 text-slate-300 sm:text-base"
            >
              让画像、知识、资源与反馈彼此照亮，
              <br className="hidden sm:block" />
              为每一位学习者生成独属于自己的课程星轨。
            </motion.p>

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.34, duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              className="mt-10 flex flex-col items-center gap-4 sm:flex-row"
            >
              <button
                type="button"
                data-testid="enter-platform"
                onClick={onEnter}
                className="group inline-flex h-14 min-w-[236px] items-center justify-center gap-3 rounded-full bg-gradient-to-r from-cyan-300 via-sky-400 to-violet-400 px-7 text-sm font-semibold text-[#03101b] shadow-[0_0_44px_rgba(84,204,255,0.3)] transition-all hover:-translate-y-1 hover:shadow-[0_0_58px_rgba(142,116,255,0.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-100 focus-visible:ring-offset-4 focus-visible:ring-offset-[#03050c] sm:text-base"
              >
                点击进入 / Enter Platform
                <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
              </button>
              <a
                href="#experience"
                className="inline-flex h-14 items-center gap-2 rounded-full border border-white/15 bg-[#08101d]/55 px-6 text-sm font-medium text-slate-200 backdrop-blur-xl transition-all hover:border-white/30 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-4 focus-visible:ring-offset-[#03050c]"
              >
                <Play className="size-4 fill-current" />
                预览产品体验
              </a>
            </motion.div>

            <div
              className="mt-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-x-5 gap-y-4 rounded-2xl border border-white/[0.07] bg-[#06101e]/48 px-5 py-5 backdrop-blur-2xl sm:justify-between sm:px-7"
              role="list"
              aria-label="核心能力概览"
            >
              {HERO_CAPABILITIES.map((capability, index) => (
                <div
                  key={capability.label}
                  role="listitem"
                  className="flex min-w-[132px] items-center gap-3 sm:min-w-0"
                >
                  <span
                    className="grid size-9 place-items-center rounded-full border border-white/10 bg-white/[0.035]"
                    style={{ color: capability.color }}
                  >
                    <capability.Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-[8px] tracking-[0.2em] text-slate-600">0{index + 1}</p>
                    <p className="mt-1 text-xs font-medium text-slate-200 sm:text-sm">
                      {capability.label}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </section>

        <section
          id="experience"
          className="relative border-t border-white/10 px-5 py-24 sm:px-8 sm:py-32 lg:px-12"
        >
          <div className="mx-auto w-full max-w-[1420px]">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] text-cyan-300">
                PRODUCT EXPERIENCE
              </p>
              <h2 className="mt-5 max-w-none text-balance text-[clamp(2.35rem,5vw,4.8rem)] font-semibold leading-[0.98] tracking-[-0.055em] text-white lg:whitespace-nowrap">
                七种体验，汇入同一条学习星轨
              </h2>
              <p className="mt-7 max-w-3xl text-base leading-8 text-slate-400 lg:text-lg">
                从理解学生，到规划路径、生成资源，再到课堂中的答疑与反馈；每个模块都不是孤岛，而是由智能体共同推动的一段连续体验。
              </p>
            </div>

            <div
              className="mt-14 overflow-hidden rounded-[28px] border border-white/12 bg-[#070b14] shadow-[0_44px_120px_rgba(0,0,0,0.45)]"
              role="region"
              aria-label="七项产品体验轮播"
              onMouseEnter={() => setInteractionPaused(true)}
              onMouseLeave={() => setInteractionPaused(false)}
              onFocusCapture={() => setInteractionPaused(true)}
              onBlurCapture={() => setInteractionPaused(false)}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-7">
                <div className="flex items-center gap-3 text-[10px] font-medium tracking-[0.2em] text-slate-400 sm:text-xs">
                  <span
                    className={`size-2 rounded-full ${
                      showcasePaused
                        ? 'bg-amber-200 shadow-[0_0_12px_rgba(253,230,138,0.65)]'
                        : 'bg-cyan-300 shadow-[0_0_12px_rgba(103,232,249,0.85)]'
                    }`}
                  />
                  LIVE PRODUCT EXPERIENCE
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setUserPaused((paused) => !paused)}
                    disabled={reducedMotion}
                    aria-pressed={userPaused || reducedMotion}
                    aria-label={
                      reducedMotion
                        ? '系统已启用减少动效'
                        : userPaused
                          ? '继续产品体验轮播'
                          : '暂停产品体验轮播'
                    }
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/12 px-3 text-xs text-slate-300 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 disabled:cursor-default disabled:opacity-60 sm:px-4"
                  >
                    {userPaused || reducedMotion ? (
                      <Play className="size-4" />
                    ) : (
                      <Pause className="size-4" />
                    )}
                    <span className="hidden sm:inline">
                      {reducedMotion ? '静态帧' : userPaused ? '继续' : '暂停'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={goPrevious}
                    aria-label="查看上一个产品模块"
                    className="grid size-11 place-items-center rounded-full border border-white/12 text-slate-300 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="查看下一个产品模块"
                    className="grid size-11 place-items-center rounded-full border border-white/12 text-slate-300 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>

              <div className="grid min-h-[620px] lg:grid-cols-[minmax(0,1.65fr)_minmax(340px,0.7fr)]">
                <div className="relative min-h-[330px] overflow-hidden bg-[#080c15] sm:min-h-[520px] lg:min-h-[650px]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={current.id}
                      initial={
                        reducedMotion ? false : { opacity: 0, scale: 1.035, filter: 'blur(8px)' }
                      }
                      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                      exit={
                        reducedMotion ? undefined : { opacity: 0, scale: 0.99, filter: 'blur(5px)' }
                      }
                      transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0"
                    >
                      <ShowcaseVisual
                        showcase={current}
                        paused={showcasePaused}
                        reducedMotion={reducedMotion}
                      />
                      <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_62%,rgba(7,11,20,0.42)_100%)]" />
                    </motion.div>
                  </AnimatePresence>
                  <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#070b14] to-transparent" />
                  <div className="absolute bottom-5 left-5 rounded-full border border-white/15 bg-[#03060d]/72 px-4 py-2 text-[10px] tracking-[0.18em] text-white backdrop-blur-xl sm:bottom-7 sm:left-7 sm:text-xs">
                    {current.evidenceLabel} · {current.index} / 07
                  </div>
                </div>

                <div className="relative flex min-h-[380px] flex-col justify-between border-t border-white/10 p-7 lg:border-l lg:border-t-0 lg:p-10">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${current.id}-copy`}
                      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, y: -12 }}
                      transition={{ duration: 0.42, ease: 'easeOut' }}
                    >
                      <div
                        className="grid size-12 place-items-center rounded-2xl border border-white/12 bg-white/[0.045]"
                        style={{ color: current.accent, boxShadow: `0 0 38px ${current.accent}1f` }}
                      >
                        <current.Icon className="size-5" />
                      </div>
                      <p
                        className="mt-8 text-xs font-semibold tracking-[0.18em]"
                        style={{ color: current.accent }}
                      >
                        {current.eyebrow}
                      </p>
                      <h3 className="mt-4 text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-white sm:text-4xl">
                        {current.title}
                      </h3>
                      <p className="mt-6 text-sm leading-7 text-slate-400 sm:text-base">
                        {current.description}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  <div className="mt-10">
                    <div className="h-px overflow-hidden bg-white/10">
                      {showcasePaused ? (
                        <div className="h-full bg-gradient-to-r from-cyan-300/45 via-blue-400/45 to-violet-400/45" />
                      ) : (
                        <motion.div
                          key={`${current.id}-progress`}
                          className="h-full origin-left bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: CAROUSEL_INTERVAL / 1000, ease: 'linear' }}
                        />
                      )}
                    </div>
                    <p className="mt-4 text-[10px] leading-5 text-slate-500">
                      {reducedMotion
                        ? '已按系统偏好停止自动播放，并显示关键静态帧'
                        : userPaused
                          ? '演示已暂停 · 点击“继续”恢复轮播'
                          : interactionPaused
                            ? '正在查看 · 自动轮播暂缓'
                            : '自动轮播运行中 · 可随时暂停或选择下方模块'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid border-t border-white/10 sm:grid-cols-2 lg:grid-cols-7">
                {SHOWCASES.map((showcase, index) => {
                  const isActive = index === activeShowcase;
                  return (
                    <button
                      type="button"
                      key={showcase.id}
                      onClick={() => setActiveShowcase(index)}
                      aria-pressed={isActive}
                      className={`group flex min-h-[104px] items-start gap-3 border-b border-white/10 px-4 py-5 text-left transition-colors focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-200 sm:border-r lg:border-b-0 ${
                        isActive ? 'bg-white/[0.09]' : 'bg-[#050810] hover:bg-white/[0.055]'
                      }`}
                    >
                      <span
                        className="mt-0.5 text-[10px] font-semibold tracking-[0.15em]"
                        style={{ color: isActive ? showcase.accent : '#64748b' }}
                      >
                        {showcase.index}
                      </span>
                      <span className="text-xs font-medium leading-5 text-slate-300 group-hover:text-white">
                        {showcase.eyebrow}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section
          id="capabilities"
          className="relative border-t border-white/10 bg-[#050713] px-5 py-24 sm:px-8 sm:py-32 lg:px-12"
        >
          <div className="mx-auto w-full max-w-[1420px]">
            <p className="text-xs font-semibold tracking-[0.22em] text-violet-300">
              CORE CAPABILITIES
            </p>
            <div className="mt-5">
              <h2 className="max-w-none text-balance text-[clamp(2.25rem,4.25vw,4.6rem)] font-semibold leading-[0.98] tracking-[-0.055em] text-white lg:whitespace-nowrap">
                不只是生成内容，而是组织一场学习协作
              </h2>
              <p className="mt-7 max-w-3xl text-base leading-8 text-slate-400 lg:text-lg">
                每一种能力都是一个智能体角色；它们围绕学习者协作，也把每次反馈带回下一轮决策。
              </p>
            </div>

            <div className="mt-16 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {CAPABILITIES.map((capability, index) => (
                <motion.button
                  type="button"
                  key={capability.title}
                  onClick={() => openShowcase(capability.showcaseId)}
                  aria-label={`查看${capability.title}能力演示`}
                  initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: index * 0.05, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={reducedMotion ? undefined : { y: -8 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.99 }}
                  className="group relative min-h-[300px] overflow-hidden rounded-[24px] border border-white/10 bg-[#090d19] p-7 text-left transition-colors hover:border-white/25 hover:bg-[#0d1322] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-4 focus-visible:ring-offset-[#050713] sm:p-9"
                >
                  <div
                    aria-hidden="true"
                    className="absolute -right-16 -top-16 size-44 rounded-full opacity-[0.12] blur-3xl transition-opacity group-hover:opacity-20"
                    style={{ backgroundColor: capability.color }}
                  />
                  <div className="relative">
                    <div
                      className="grid size-12 place-items-center rounded-2xl border border-white/12 bg-white/[0.04]"
                      style={{ color: capability.color }}
                    >
                      <capability.Icon className="size-5" />
                    </div>
                    <p className="mt-12 text-[10px] font-semibold tracking-[0.2em] text-slate-500">
                      {capability.label}
                    </p>
                    <h3 className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-white">
                      {capability.title}
                    </h3>
                    <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
                      {capability.description}
                    </p>
                    <span className="mt-8 inline-flex items-center gap-2 text-xs font-semibold text-slate-300 transition-colors group-hover:text-white">
                      查看能力演示
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        <section
          id="orchestration"
          className="relative overflow-hidden border-t border-white/10 px-5 py-24 sm:px-8 sm:py-32 lg:px-12"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(24,115,154,0.18),transparent_68%)]"
          />
          <div className="relative mx-auto grid w-full max-w-[1420px] gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] text-[#f1cf7a]">
                CONSTELLATION ORCHESTRATION
              </p>
              <h2 className="mt-5 text-balance text-[clamp(2.4rem,3.8vw,3.8rem)] font-semibold leading-[0.98] tracking-[-0.05em] text-white">
                一次输入，
                <br />
                唤醒整片智能星系
              </h2>
              <p className="mt-7 max-w-xl text-base leading-8 text-slate-400">
                星衍不把学习拆成互不相干的工具。它以学习目标为引力中心，让画像、知识、资源和评价在同一条轨道上持续协作。
              </p>

              <ol className="mt-10 space-y-3" aria-label="协同架构三步说明">
                {ORCHESTRATION_STEPS.map((step, index) => {
                  const isActive = activeOrchestrationStory === index;
                  return (
                    <li key={step.index}>
                      <button
                        type="button"
                        onClick={() => selectOrchestrationStep(index)}
                        aria-pressed={isActive}
                        className={`group grid min-h-[92px] w-full grid-cols-[44px_1fr_auto] items-start gap-4 rounded-2xl border p-5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 ${
                          isActive
                            ? 'border-cyan-200/25 bg-cyan-300/[0.07] shadow-[0_14px_45px_rgba(8,145,178,0.08)]'
                            : 'border-white/10 bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]'
                        }`}
                      >
                        <span className="text-xs font-semibold tracking-[0.15em] text-cyan-300">
                          {step.index}
                        </span>
                        <span>
                          <span className="block text-base font-semibold text-white">
                            {step.title}
                          </span>
                          <span className="mt-2 block text-sm leading-6 text-slate-500">
                            {step.description}
                          </span>
                        </span>
                        <step.Icon
                          className={`mt-1 size-4 ${isActive ? 'text-cyan-200' : 'text-slate-600'}`}
                        />
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            <OrchestrationFlowPanel
              activePhase={visibleOrchestrationPhase}
              paused={orchestrationPaused}
              reducedMotion={reducedMotion}
              onTogglePaused={() => setOrchestrationPaused((paused) => !paused)}
            />
          </div>
        </section>

        <section
          id="start"
          className="relative isolate min-h-[680px] overflow-hidden border-t border-white/10 px-5 py-28 sm:px-8 sm:py-36 lg:px-12"
        >
          <Image
            src="/landing/xingyan-constellation-hero.png"
            alt=""
            fill
            sizes="100vw"
            className="-z-20 object-cover object-bottom opacity-65"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#03050c_0%,rgba(3,5,12,0.5)_36%,rgba(3,5,12,0.68)_100%)]" />
          <div className="relative mx-auto flex min-h-[430px] w-full max-w-5xl flex-col items-center justify-center text-center">
            <p className="text-xs font-semibold tracking-[0.24em] text-[#f2d37d]">
              YOUR LEARNING ORBIT AWAITS
            </p>
            <h2 className="mt-6 text-balance text-[clamp(2.8rem,6vw,6.8rem)] font-semibold leading-[0.92] tracking-[-0.06em] text-white">
              把每门课，
              <br />
              <span className="sm:whitespace-nowrap">变成一片为你运行的星系</span>
            </h2>
            <p className="mt-7 max-w-2xl text-balance text-base leading-8 text-slate-300 sm:text-lg">
              从今天的一个问题出发，让智能体为你规划下一段学习旅程。
            </p>
            <button
              type="button"
              onClick={onEnter}
              className="group mt-10 inline-flex h-14 items-center gap-3 rounded-full bg-white px-8 text-sm font-semibold text-slate-950 shadow-[0_0_46px_rgba(255,255,255,0.18)] transition-all hover:-translate-y-1 hover:bg-cyan-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 focus-visible:ring-offset-4 focus-visible:ring-offset-[#03050c] sm:text-base"
            >
              点击进入 / Enter Platform
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#020309] px-5 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto flex w-full max-w-[1420px] flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Image
              src="/stellargenesis-mark.png"
              alt=""
              width={38}
              height={38}
              className="size-9 rounded-lg"
            />
            <div>
              <p className="text-sm font-semibold text-white">星衍 EduAgent</p>
              <p className="mt-1 text-[10px] tracking-[0.16em] text-slate-600">
                INTELLIGENCE IN CONSTELLATION
              </p>
            </div>
          </div>
          <p className="max-w-xl text-xs leading-6 text-slate-600 sm:text-right">
            面向高校课程的个性化资源生成与学习多智能体系统
            <br />© 2026 Xingyan EduAgent
          </p>
        </div>
      </footer>
    </div>
  );
}

export function WelcomeGate({ children }: WelcomeGateProps) {
  const [started, setStarted] = useState<boolean | null>(null);
  const reducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('landing') === '1') {
        window.sessionStorage.removeItem(PLATFORM_SESSION_KEY);
        setStarted(false);
        return;
      }
      setStarted(window.sessionStorage.getItem(PLATFORM_SESSION_KEY) === '1');
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  const enterPlatform = () => {
    window.sessionStorage.setItem(PLATFORM_SESSION_KEY, '1');
    const url = new URL(window.location.href);
    if (url.searchParams.has('landing')) {
      url.searchParams.delete('landing');
      url.hash = '';
      window.history.replaceState(null, '', `${url.pathname}${url.search}`);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    setStarted(true);
  };

  if (started === null) {
    return <div className="min-h-svh bg-[#03050c]" aria-label="正在载入星衍 EduAgent" />;
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {started ? (
        <motion.div
          key="application"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reducedMotion ? 0 : 0.48, ease: 'easeOut' }}
        >
          {children}
        </motion.div>
      ) : (
        <motion.div
          key="welcome"
          exit={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.008, filter: 'blur(7px)' }}
          transition={{ duration: reducedMotion ? 0 : 0.58, ease: [0.22, 1, 0.36, 1] }}
        >
          <LandingPage onEnter={enterPlatform} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
