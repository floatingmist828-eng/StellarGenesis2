import type { GeneratedLearnerProfile } from './generated-learner-profile';

export interface CachedLearnerProfile {
  evidenceKey: string;
  profile: GeneratedLearnerProfile;
  model?: string;
}

export function resolveCachedLearnerProfile(
  cached: CachedLearnerProfile | null,
  currentEvidenceKey: string,
) {
  if (!cached?.profile) return null;
  return {
    profile: cached.profile,
    model: cached.model,
    hasNewEvidence: cached.evidenceKey !== currentEvidenceKey,
  };
}
