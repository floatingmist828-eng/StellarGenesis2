import { describe, expect, it } from 'vitest';
import {
  buildLearnerProfileSnapshotFromBehavior,
  createEmptyLearnerBehaviorStats,
  createLearnerBehaviorEventFromGeneration,
  formatLearnerProfileForPrompt,
  mergeLearnerBehaviorEvent,
} from '@/lib/profile/learner-profile';

describe('behavior-derived learner profile', () => {
  it('keeps an empty profile pending instead of inventing personalization', () => {
    const snapshot = buildLearnerProfileSnapshotFromBehavior(createEmptyLearnerBehaviorStats());

    expect(snapshot.sourceText).toBe('behavior-events:0');
    expect(snapshot.dimensions.find((item) => item.id === 'major')?.value).toBe('行为待积累');
    expect(snapshot.dimensions.find((item) => item.id === 'weakPoints')?.value).toContain(
      '待由错题',
    );
    expect(snapshot.safetyNotes[0]).toContain('不从当前输入即时编造');
  });

  it('builds a profile from accumulated generation behavior', () => {
    let stats = createEmptyLearnerBehaviorStats();

    stats = mergeLearnerBehaviorEvent(
      stats,
      createLearnerBehaviorEventFromGeneration({
        requirement: '我正在做人工智能课程项目，需要思维导图、练习题和代码实操案例',
        webSearch: true,
        interactiveMode: true,
      }),
    );
    stats = mergeLearnerBehaviorEvent(
      stats,
      createLearnerBehaviorEventFromGeneration({
        requirement: '继续生成机器学习项目课程，加入项目实操和拓展阅读清单',
        taskEngineMode: true,
      }),
    );

    const snapshot = buildLearnerProfileSnapshotFromBehavior(stats);
    const prompt = formatLearnerProfileForPrompt(snapshot);

    expect(stats.totalGenerations).toBe(2);
    expect(snapshot.dimensions.find((item) => item.id === 'major')?.value).toContain('人工智能');
    expect(snapshot.dimensions.find((item) => item.id === 'goal')?.value).toContain('项目实践');
    expect(snapshot.dimensions.find((item) => item.id === 'resourcePreference')?.value).toContain(
      '代码/实操案例',
    );
    expect(prompt).toContain('Behavior-Derived Learner Profile');
    expect(prompt).toContain('Derived only from accumulated learner behavior');
    expect(prompt).toContain('Multi-Agent Resource Plan');
  });
});
