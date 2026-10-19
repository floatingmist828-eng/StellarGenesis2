'use client';

import { useMemo } from 'react';
import { Activity, Brain, Route, ShieldCheck } from 'lucide-react';
import {
  EMPTY_LEARNER_BEHAVIOR_STATS,
  buildLearnerProfileSnapshotFromBehavior,
} from '@/lib/profile/learner-profile';
import { resolveLearnerBehaviorKey, useLearnerBehaviorStore } from '@/lib/store/learner-behavior';
import { useUserProfileStore } from '@/lib/store/user-profile';
import { cn } from '@/lib/utils';

interface LearnerProfileInsightsProps {
  className?: string;
}

const CONFIDENCE_CLASS = {
  high: 'border-emerald-200/80 bg-emerald-50/70 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-950/25 dark:text-emerald-300',
  medium:
    'border-blue-200/80 bg-blue-50/70 text-blue-700 dark:border-blue-500/25 dark:bg-blue-950/25 dark:text-blue-300',
  low: 'border-slate-200/80 bg-slate-50/80 text-slate-600 dark:border-slate-700/60 dark:bg-slate-900/70 dark:text-slate-300',
} as const;

export function LearnerProfileInsights({ className }: LearnerProfileInsightsProps) {
  const nickname = useUserProfileStore((s) => s.nickname);
  const avatar = useUserProfileStore((s) => s.avatar);
  const learnerKey = useMemo(
    () => resolveLearnerBehaviorKey({ nickname, avatar }),
    [avatar, nickname],
  );
  const storedStats = useLearnerBehaviorStore((s) => s.profiles[learnerKey]);
  const stats = storedStats ?? EMPTY_LEARNER_BEHAVIOR_STATS;
  const snapshot = useMemo(() => buildLearnerProfileSnapshotFromBehavior(stats), [stats]);
  const isPending = stats.totalGenerations === 0;
  const visibleDimensions = snapshot.dimensions.slice(0, isPending ? 4 : 6);

  return (
    <div
      className={cn(
        'mx-3 mb-2 rounded-xl border border-border/50 bg-background/45 px-3 py-2.5',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-foreground/80">
          <Brain className="size-3.5 text-blue-500" />
          <span>行为画像</span>
          <span className="rounded-full border border-blue-200/70 bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-600 dark:border-blue-500/20 dark:bg-blue-950/20 dark:text-blue-300">
            {isPending ? '待积累' : `基于 ${stats.totalGenerations} 次行为`}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {visibleDimensions.map((item) => (
            <span
              key={item.id}
              className={cn(
                'inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] leading-4',
                CONFIDENCE_CLASS[item.confidence],
              )}
              title={item.evidence || item.value}
            >
              <span className="shrink-0 font-medium">{item.label}</span>
              <span className="min-w-0 truncate opacity-80">{item.value}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LearningAssuranceStatus({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-[10px] font-semibold',
        className,
      )}
    >
      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-300">
        <Route className="size-3 text-cyan-500" />
        行为诊断
      </span>
      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-300">
        <Activity className="size-3 text-blue-500" />
        动态更新
      </span>
      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-300">
        <ShieldCheck className="size-3 text-emerald-500" />
        防幻觉校验
      </span>
    </div>
  );
}
