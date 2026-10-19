export const LEARNER_ABILITY_IDS = [
  'understanding',
  'criticalThinking',
  'analysis',
  'reading',
  'application',
] as const;

export type LearnerAbilityId = (typeof LEARNER_ABILITY_IDS)[number];

export interface GeneratedLearnerAbility {
  id: LearnerAbilityId;
  label: string;
  score: number;
  confidence: 'low' | 'medium' | 'high';
  evidence: string[];
  suggestion: string;
}

export interface GeneratedLearningPathStep {
  title: string;
  objective: string;
  reason: string;
  status: 'next' | 'planned' | 'ongoing';
}

export interface GeneratedCourseMastery {
  course: string;
  mastery: number;
  evidence: string;
  nextFocus: string;
}

export interface GeneratedLearnerProfile {
  title: string;
  summary: string;
  learnerType: string;
  abilities: GeneratedLearnerAbility[];
  strengths: string[];
  growthAreas: string[];
  learningPreferences: string[];
  learningPath: GeneratedLearningPathStep[];
  mastery: GeneratedCourseMastery[];
  evidenceSummary: string[];
  confidenceNote: string;
  generatedAt: string;
}

export interface LearnerProfileGenerationInput {
  learner: {
    nickname?: string;
    bio?: string;
  };
  behavior: {
    totalGenerations: number;
    topicHits: Record<string, number>;
    goalHits: Record<string, number>;
    resourceHits: Record<string, number>;
    modeHits: Record<string, number>;
    latestSignals: string[];
    firstSeenAt?: string;
    lastUpdatedAt?: string;
  };
  courses: Array<{
    name: string;
    description?: string;
    sceneCount: number;
    updatedAt: number;
    sceneTitles?: string[];
  }>;
}

export const LEARNER_PROFILE_CACHE_KEY = 'generated-learner-profile-v1';
