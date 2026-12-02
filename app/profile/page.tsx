'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  Database,
  RefreshCw,
  Route,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { LearnerAbilityRadar } from '@/components/profile/learner-ability-radar';
import {
  LEARNER_PROFILE_CACHE_KEY,
  type GeneratedLearnerProfile,
  type LearnerProfileGenerationInput,
} from '@/lib/profile/generated-learner-profile';
import { listStages, loadStageData } from '@/lib/utils/stage-storage';
import { getCurrentModelConfig } from '@/lib/utils/model-config';
import { useSettingsStore } from '@/lib/store/settings';
import { hasUsableLLMProvider } from '@/lib/store/settings-validation';
import { useUserProfileStore } from '@/lib/store/user-profile';
import { resolveLearnerBehaviorKey, useLearnerBehaviorStore } from '@/lib/store/learner-behavior';
import { cn } from '@/lib/utils';
import {
  resolveCachedLearnerProfile,
  type CachedLearnerProfile,
} from '@/lib/profile/learner-profile-cache';
import { readAssessmentHistory } from '@/lib/assessment/types';
import { readSubmittedState } from '@/lib/quiz/persistence';

type ProfileTab = 'abilities' | 'path' | 'mastery';
type PageState = 'loading-data' | 'generating' | 'ready' | 'empty' | 'error';

function getEvidenceKey(input: LearnerProfileGenerationInput) {
  return JSON.stringify({
    learner: input.learner,
    generations: input.behavior.totalGenerations,
    updated: input.behavior.lastUpdatedAt,
    // Signals include quiz/assessment outcomes, so new results mark the cached
    // profile as stale.
    signals: input.behavior.latestSignals,
    courses: input.courses.map((course) => [course.name, course.updatedAt, course.sceneCount]),
  });
}

export default function LearnerProfilePage() {
  const router = useRouter();
  const nickname = useUserProfileStore((state) => state.nickname);
  const providersConfig = useSettingsStore((state) => state.providersConfig);
  const hasProvider = hasUsableLLMProvider(providersConfig);
  const [tab, setTab] = useState<ProfileTab>('abilities');
  const [state, setState] = useState<PageState>('loading-data');
  const [input, setInput] = useState<LearnerProfileGenerationInput | null>(null);
  const [profile, setProfile] = useState<GeneratedLearnerProfile | null>(null);
  const [model, setModel] = useState<string>();
  const [error, setError] = useState<string>();
  const [hasNewEvidence, setHasNewEvidence] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadEvidence() {
      const stages = await listStages();
      const details = await Promise.all(
        stages.slice(0, 20).map((stage) => loadStageData(stage.id)),
      );
      const user = useUserProfileStore.getState();
      const learnerKey = resolveLearnerBehaviorKey(user);
      const behavior = useLearnerBehaviorStore.getState().getStats(learnerKey);
      const assessmentHistory = readAssessmentHistory().slice(0, 8);
      const assessmentSignals = assessmentHistory.map(
        (report) =>
          `检验“${report.paperTitle}”得分 ${report.score}；薄弱点：${report.weakPoints.join('、') || '暂无'}；知识点掌握：${report.mastery.map((item) => `${item.knowledgePoint}${item.score}%`).join('、')}`,
      );
      // In-class quiz results (stored per quiz scene in localStorage) are the
      // most direct mastery evidence; without them the profile claimed "no
      // quiz results" even after the learner finished a classroom quiz.
      const classroomQuizSignals = stages.slice(0, 20).flatMap((stage, index) =>
        (details[index]?.scenes ?? [])
          .filter((scene) => scene.type === 'quiz')
          .flatMap((scene) => {
            const submitted = readSubmittedState(scene.id);
            if (submitted?.kind !== 'reviewing') return [];
            const total = submitted.results.length;
            const correct = submitted.results.filter((r) => r.status === 'correct').length;
            return [
              `随堂测验《${stage.name}》「${scene.title}」：答对 ${correct}/${total}（正确率 ${Math.round((correct / Math.max(1, total)) * 100)}%）`,
            ];
          }),
      );
      const nextInput: LearnerProfileGenerationInput = {
        learner: { nickname: user.nickname || undefined, bio: user.bio || undefined },
        behavior: {
          ...behavior,
          latestSignals: [
            ...classroomQuizSignals,
            ...assessmentSignals,
            ...behavior.latestSignals,
          ].slice(0, 20),
          lastUpdatedAt: assessmentHistory[0]?.completedAt || behavior.lastUpdatedAt,
        },
        courses: stages.slice(0, 20).map((stage, index) => ({
          name: stage.name,
          description: stage.description,
          sceneCount: stage.sceneCount,
          updatedAt: stage.updatedAt,
          sceneTitles: details[index]?.scenes
            .map((scene) => scene.title)
            .filter(Boolean)
            .slice(0, 12),
        })),
      };
      if (cancelled) return;
      setInput(nextInput);
      try {
        const cached = JSON.parse(
          localStorage.getItem(LEARNER_PROFILE_CACHE_KEY) || 'null',
        ) as CachedLearnerProfile | null;
        const resolvedCache = resolveCachedLearnerProfile(cached, getEvidenceKey(nextInput));
        if (resolvedCache) {
          setProfile(resolvedCache.profile);
          setModel(resolvedCache.model);
          setHasNewEvidence(resolvedCache.hasNewEvidence);
          setState('ready');
          return;
        }
      } catch {
        localStorage.removeItem(LEARNER_PROFILE_CACHE_KEY);
      }
      if (nextInput.behavior.totalGenerations === 0 && nextInput.courses.length === 0) {
        setState('empty');
        return;
      }
      setState(hasProvider ? 'generating' : 'error');
      if (!hasProvider) setError('尚未配置可用的大模型，请返回首页配置模型后重新生成画像。');
    }
    loadEvidence();
    return () => {
      cancelled = true;
    };
  }, [hasProvider]);

  const generateProfile = useCallback(async () => {
    if (!input || !hasProvider) return;
    setState('generating');
    setError(undefined);
    try {
      const config = getCurrentModelConfig();
      const response = await fetch('/api/generate/learner-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-model': config.modelString,
          'x-api-key': config.apiKey,
          'x-base-url': config.baseUrl,
          'x-provider-type': config.providerType || '',
        },
        body: JSON.stringify({ ...input, thinkingConfig: config.thinkingConfig }),
      });
      const result = (await response.json()) as {
        success: boolean;
        profile?: GeneratedLearnerProfile;
        model?: string;
        error?: string;
      };
      if (!response.ok || !result.success || !result.profile) {
        throw new Error(result.error || '画像生成失败');
      }
      const cached: CachedLearnerProfile = {
        evidenceKey: getEvidenceKey(input),
        profile: result.profile,
        model: result.model,
      };
      localStorage.setItem(LEARNER_PROFILE_CACHE_KEY, JSON.stringify(cached));
      setProfile(result.profile);
      setModel(result.model);
      setHasNewEvidence(false);
      setState('ready');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '画像生成失败');
      setState('error');
    }
  }, [hasProvider, input]);

  useEffect(() => {
    if (state === 'generating' && input && !profile) void generateProfile();
  }, [generateProfile, input, profile, state]);

  const evidenceCount = useMemo(
    () => (input?.behavior.totalGenerations ?? 0) + (input?.courses.length ?? 0),
    [input],
  );

  return (
    <main className="min-h-screen overflow-hidden bg-[#050914] text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_5%,rgba(34,211,238,.13),transparent_28%),radial-gradient(circle_at_85%_20%,rgba(99,102,241,.14),transparent_30%),linear-gradient(180deg,#07101f_0%,#050914_72%)]" />
      <div className="pointer-events-none fixed inset-0 stellar-starfield stellar-starfield-mid opacity-55" />

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-5 border-b border-cyan-100/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-cyan-200/35 hover:text-white"
              aria-label="返回首页"
            >
              <ArrowLeft className="size-4" />
            </button>
            <div>
              <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-white sm:text-2xl">
                <BrainCircuit className="size-6 text-cyan-300" />
                {nickname ? `${nickname}的星图画像` : '我的星图画像'}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-full border border-cyan-100/15 bg-cyan-300/[0.06] px-3 py-1.5 text-xs text-cyan-100/75">
              {evidenceCount} 条画像证据
            </div>
            <button
              type="button"
              onClick={() => void generateProfile()}
              disabled={!input || !hasProvider || state === 'generating'}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-cyan-400 px-4 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,.2)] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshCw className={cn('size-3.5', state === 'generating' && 'animate-spin')} />
              重新生成
            </button>
          </div>
        </header>

        {state === 'ready' && hasNewEvidence && (
          <div className="mt-5 flex flex-col gap-2 rounded-2xl border border-amber-200/20 bg-amber-300/[0.07] px-4 py-3 text-xs text-amber-100 sm:flex-row sm:items-center sm:justify-between">
            <span>
              已显示上一次生成的画像。检测到新的学习证据，可在需要时点击“重新生成”更新画像。
            </span>
          </div>
        )}

        <nav
          className="mt-7 inline-flex rounded-full border border-white/10 bg-white/[0.045] p-1"
          aria-label="画像内容"
        >
          {(
            [
              ['abilities', '能力画像'],
              ['path', '个性化学习路径'],
              ['mastery', '掌握度'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                'rounded-full px-4 py-2 text-xs font-medium transition sm:px-6 sm:text-sm',
                tab === id
                  ? 'bg-white text-slate-950 shadow-lg'
                  : 'text-slate-400 hover:text-white',
              )}
            >
              {label}
            </button>
          ))}
        </nav>

        {state === 'loading-data' || state === 'generating' ? (
          <section className="mt-8 flex min-h-[520px] flex-col items-center justify-center rounded-[28px] border border-cyan-100/12 bg-white/[0.035] text-center">
            <div className="relative flex size-24 items-center justify-center rounded-full border border-cyan-200/25 bg-cyan-300/[0.07]">
              <div className="absolute inset-[-14px] animate-pulse rounded-full border border-cyan-300/15" />
              <Sparkles className="size-9 animate-pulse text-cyan-300" />
            </div>
            <h2 className="mt-7 text-xl font-semibold text-white">
              {state === 'loading-data' ? '正在汇总学习轨迹' : '大模型正在绘制你的星图画像'}
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
              正在分析课程、资源选择、生成偏好与最近学习信号，并校验每项结论的证据。
            </p>
          </section>
        ) : state === 'empty' || state === 'error' ? (
          <section className="mt-8 flex min-h-[480px] flex-col items-center justify-center rounded-[28px] border border-cyan-100/12 bg-white/[0.035] px-6 text-center">
            <Database className="size-12 text-cyan-300/70" />
            <h2 className="mt-5 text-xl font-semibold text-white">
              {state === 'empty' ? '还没有足够的学习记录' : '暂时无法生成画像'}
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-6 text-slate-400">
              {error ||
                '请先生成或导入至少一个课堂。完成课程浏览、练习和资源选择后，画像会更加准确。'}
            </p>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="mt-6 rounded-full bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950"
            >
              返回学习工作台
            </button>
          </section>
        ) : profile ? (
          <section className="mt-8">
            {tab === 'abilities' ? (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(340px,.75fr)]">
                <div className="rounded-[28px] border border-cyan-100/12 bg-white/[0.035] p-4 sm:p-7">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-cyan-200">{profile.learnerType}</p>
                      <h2 className="mt-1 text-2xl font-semibold text-white">{profile.title}</h2>
                    </div>
                    <span className="rounded-full border border-emerald-300/20 bg-emerald-300/[0.07] px-3 py-1 text-[11px] text-emerald-200">
                      动态画像
                    </span>
                  </div>
                  <LearnerAbilityRadar abilities={profile.abilities} />
                </div>

                <div className="space-y-4">
                  <article className="rounded-[24px] border border-cyan-100/12 bg-white/[0.04] p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Sparkles className="size-4 text-cyan-300" />
                      模型解读
                    </div>
                    <p className="mt-3 text-sm leading-7 text-slate-300">{profile.summary}</p>
                  </article>
                  <article className="rounded-[24px] border border-white/10 bg-white/[0.035] p-5">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                      <CheckCircle2 className="size-4 text-emerald-300" />
                      优势与偏好
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[...profile.strengths, ...profile.learningPreferences].map((item) => (
                        <span
                          key={item}
                          className="rounded-full border border-emerald-200/15 bg-emerald-300/[0.06] px-3 py-1.5 text-xs text-emerald-100/85"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </article>
                  <article className="rounded-[24px] border border-white/10 bg-white/[0.035] p-5">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Target className="size-4 text-amber-300" />
                      下一步提升
                    </h3>
                    <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-300">
                      {profile.growthAreas.map((item) => (
                        <li key={item} className="flex gap-2">
                          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-300" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </article>
                  <article className="rounded-[24px] border border-white/10 bg-white/[0.035] p-5">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                      <ShieldCheck className="size-4 text-violet-300" />
                      画像证据
                    </h3>
                    <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-400">
                      {profile.evidenceSummary.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </article>
                </div>
              </div>
            ) : tab === 'path' ? (
              <div className="rounded-[28px] border border-cyan-100/12 bg-white/[0.035] p-5 sm:p-8">
                <div className="flex items-center gap-3">
                  <Route className="size-6 text-cyan-300" />
                  <h2 className="text-xl font-semibold">个性化学习路径</h2>
                </div>
                <ol className="mt-8 space-y-4">
                  {profile.learningPath.map((step, index) => (
                    <li
                      key={`${step.title}-${index}`}
                      className="grid gap-4 rounded-2xl border border-white/10 bg-white/[0.035] p-5 sm:grid-cols-[52px_1fr_auto] sm:items-center"
                    >
                      <span className="flex size-11 items-center justify-center rounded-full border border-cyan-200/25 bg-cyan-300/[0.08] text-sm font-semibold text-cyan-200">
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="font-semibold text-white">{step.title}</h3>
                        <p className="mt-1 text-sm leading-6 text-slate-300">{step.objective}</p>
                        <p className="mt-2 text-xs text-slate-500">推荐依据：{step.reason}</p>
                      </div>
                      <span className="rounded-full border border-white/10 px-3 py-1 text-[11px] text-slate-300">
                        {step.status === 'next'
                          ? '下一步'
                          : step.status === 'ongoing'
                            ? '进行中'
                            : '待开始'}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <div className="rounded-[28px] border border-cyan-100/12 bg-white/[0.035] p-5 sm:p-8">
                <div className="flex items-center gap-3">
                  <Target className="size-6 text-cyan-300" />
                  <h2 className="text-xl font-semibold">课程掌握度</h2>
                </div>
                <div className="mt-8 grid gap-4 md:grid-cols-2">
                  {profile.mastery.map((course) => (
                    <article
                      key={course.course}
                      className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <h3 className="truncate font-semibold text-white">{course.course}</h3>
                        <span className="text-xl font-semibold text-cyan-200">
                          {course.mastery}%
                        </span>
                      </div>
                      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-300"
                          style={{ width: `${course.mastery}%` }}
                        />
                      </div>
                      <p className="mt-4 text-xs leading-5 text-slate-400">{course.evidence}</p>
                      <p className="mt-2 text-xs leading-5 text-cyan-100/75">
                        下一重点：{course.nextFocus}
                      </p>
                    </article>
                  ))}
                </div>
              </div>
            )}

            <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 px-2 text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <Clock3 className="size-3.5" />
                生成时间：{new Date(profile.generatedAt).toLocaleString('zh-CN')}
              </span>
            </footer>
          </section>
        ) : null}
      </div>
    </main>
  );
}
