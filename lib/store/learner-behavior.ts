import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  createEmptyLearnerBehaviorStats,
  mergeLearnerBehaviorEvent,
  normalizeLearnerBehaviorStats,
  type LearnerBehaviorEvent,
  type LearnerBehaviorStats,
} from '@/lib/profile/learner-profile';

const DEFAULT_LEARNER_KEY = 'local-learner';

export interface LearnerBehaviorProfileInput {
  nickname?: string;
  avatar?: string;
}

export interface LearnerBehaviorState {
  profiles: Record<string, LearnerBehaviorStats>;
  getStats: (learnerKey?: string) => LearnerBehaviorStats;
  recordGeneration: (learnerKey: string | undefined, event: LearnerBehaviorEvent) => void;
  resetProfile: (learnerKey?: string) => void;
}

export function resolveLearnerBehaviorKey(profile: LearnerBehaviorProfileInput) {
  const nickname = profile.nickname?.trim();
  if (nickname) return `nickname:${nickname}`;

  const avatar = profile.avatar?.trim();
  if (avatar) return `avatar:${avatar}`;

  return DEFAULT_LEARNER_KEY;
}

function normalizeProfiles(profiles: Record<string, LearnerBehaviorStats>) {
  return Object.fromEntries(
    Object.entries(profiles).map(([key, stats]) => [key, normalizeLearnerBehaviorStats(stats)]),
  );
}

export const useLearnerBehaviorStore = create<LearnerBehaviorState>()(
  persist(
    (set, get) => ({
      profiles: {},
      getStats: (learnerKey = DEFAULT_LEARNER_KEY) =>
        normalizeLearnerBehaviorStats(
          get().profiles[learnerKey] ?? createEmptyLearnerBehaviorStats(),
        ),
      recordGeneration: (learnerKey = DEFAULT_LEARNER_KEY, event) => {
        set((state) => ({
          profiles: {
            ...state.profiles,
            [learnerKey]: mergeLearnerBehaviorEvent(state.profiles[learnerKey], event),
          },
        }));
      },
      resetProfile: (learnerKey = DEFAULT_LEARNER_KEY) => {
        set((state) => {
          const nextProfiles = { ...state.profiles };
          delete nextProfiles[learnerKey];
          return { profiles: nextProfiles };
        });
      },
    }),
    {
      name: 'learner-behavior-storage',
      version: 1,
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<LearnerBehaviorState> | undefined;
        return {
          ...currentState,
          profiles: normalizeProfiles(persisted?.profiles ?? {}),
        };
      },
      partialize: (state) => ({ profiles: state.profiles }),
    },
  ),
);
