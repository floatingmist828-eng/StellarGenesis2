import { describe, expect, it } from 'vitest';
import {
  resolveCachedLearnerProfile,
  type CachedLearnerProfile,
} from '@/lib/profile/learner-profile-cache';

const profile = {
  title: '星图',
  summary: 'summary',
  learnerType: '成长型',
  abilities: [],
  strengths: [],
  growthAreas: [],
  learningPreferences: [],
  learningPath: [],
  mastery: [],
  evidenceSummary: [],
  confidenceNote: 'note',
  generatedAt: '2026-07-10T00:00:00.000Z',
} as CachedLearnerProfile['profile'];

describe('resolveCachedLearnerProfile', () => {
  it('reuses the last profile when evidence is unchanged', () => {
    expect(resolveCachedLearnerProfile({ evidenceKey: 'same', profile }, 'same')).toMatchObject({
      profile,
      hasNewEvidence: false,
    });
  });

  it('still reuses the last profile when evidence changed and only marks it stale', () => {
    expect(resolveCachedLearnerProfile({ evidenceKey: 'old', profile }, 'new')).toMatchObject({
      profile,
      hasNewEvidence: true,
    });
  });

  it('returns null when there is no saved profile', () => {
    expect(resolveCachedLearnerProfile(null, 'new')).toBeNull();
  });
});
