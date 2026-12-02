import { NextRequest } from 'next/server';
import { callLLM } from '@/lib/ai/llm';
import { createLogger } from '@/lib/logger';
import { apiError, apiSuccess } from '@/lib/server/api-response';
import { resolveModelFromRequest } from '@/lib/server/resolve-model';
import {
  LEARNER_ABILITY_IDS,
  type GeneratedLearnerProfile,
  type LearnerAbilityId,
  type LearnerProfileGenerationInput,
} from '@/lib/profile/generated-learner-profile';

const log = createLogger('LearnerProfile API');

export const maxDuration = 120;

function stripCodeFences(text: string) {
  const trimmed = text.trim();
  if (!trimmed.startsWith('```')) return trimmed;
  return trimmed
    .replace(/^```(?:json)?\s*\n?/, '')
    .replace(/\n?```\s*$/, '')
    .trim();
}

function clampScore(value: unknown) {
  const score = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

function stringList(value: unknown, limit = 6) {
  return Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, limit)
    : [];
}

function normalizeProfile(value: unknown): GeneratedLearnerProfile | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const rawAbilities = Array.isArray(raw.abilities) ? raw.abilities : [];
  const abilities = LEARNER_ABILITY_IDS.map((id) => {
    const item = rawAbilities.find(
      (candidate) =>
        candidate && typeof candidate === 'object' && (candidate as { id?: unknown }).id === id,
    ) as Record<string, unknown> | undefined;
    if (!item) return null;
    const confidence = ['low', 'medium', 'high'].includes(String(item.confidence))
      ? (item.confidence as 'low' | 'medium' | 'high')
      : 'low';
    return {
      id: id as LearnerAbilityId,
      label: typeof item.label === 'string' ? item.label : id,
      score: clampScore(item.score),
      confidence,
      evidence: stringList(item.evidence, 4),
      suggestion: typeof item.suggestion === 'string' ? item.suggestion : '继续积累学习证据。',
    };
  });

  if (abilities.some((item) => item === null)) return null;

  const learningPath = Array.isArray(raw.learningPath)
    ? raw.learningPath.slice(0, 6).flatMap((item) => {
        if (!item || typeof item !== 'object') return [];
        const step = item as Record<string, unknown>;
        if (typeof step.title !== 'string' || typeof step.objective !== 'string') return [];
        const status = ['next', 'planned', 'ongoing'].includes(String(step.status))
          ? (step.status as 'next' | 'planned' | 'ongoing')
          : 'planned';
        return [
          {
            title: step.title,
            objective: step.objective,
            reason: typeof step.reason === 'string' ? step.reason : '基于当前画像推荐',
            status,
          },
        ];
      })
    : [];

  const mastery = Array.isArray(raw.mastery)
    ? raw.mastery.slice(0, 8).flatMap((item) => {
        if (!item || typeof item !== 'object') return [];
        const course = item as Record<string, unknown>;
        if (typeof course.course !== 'string') return [];
        return [
          {
            course: course.course,
            mastery: clampScore(course.mastery),
            evidence:
              typeof course.evidence === 'string' ? course.evidence : '仅依据现有学习记录估计',
            nextFocus:
              typeof course.nextFocus === 'string' ? course.nextFocus : '继续学习并完成测验',
          },
        ];
      })
    : [];

  return {
    title: typeof raw.title === 'string' ? raw.title : '动态学习画像',
    summary: typeof raw.summary === 'string' ? raw.summary : '当前证据不足，需继续积累学习行为。',
    learnerType: typeof raw.learnerType === 'string' ? raw.learnerType : '成长型学习者',
    abilities: abilities as GeneratedLearnerProfile['abilities'],
    strengths: stringList(raw.strengths),
    growthAreas: stringList(raw.growthAreas),
    learningPreferences: stringList(raw.learningPreferences),
    learningPath,
    mastery,
    evidenceSummary: stringList(raw.evidenceSummary, 8),
    confidenceNote:
      typeof raw.confidenceNote === 'string'
        ? raw.confidenceNote
        : '能力分值仅基于现有行为证据估计，会随学习记录持续更新。',
    generatedAt: new Date().toISOString(),
  };
}

export async function POST(req: NextRequest) {
  let modelString: string | undefined;
  try {
    const body = (await req.json()) as LearnerProfileGenerationInput & { thinkingConfig?: unknown };
    if (!body.behavior || !Array.isArray(body.courses)) {
      return apiError('INVALID_REQUEST', 400, '缺少行为数据或课程历史');
    }

    const resolved = await resolveModelFromRequest(req, body, 'learner-profile');
    modelString = resolved.modelString;
    const evidence = JSON.stringify(
      { learner: body.learner, behavior: body.behavior, courses: body.courses.slice(0, 20) },
      null,
      2,
    );

    const result = await callLLM(
      {
        model: resolved.model,
        system: `你是一名严谨的学习分析专家。只能依据输入的历史行为与课程记录生成学习者画像，不得把缺失数据编造成事实。输出必须是合法 JSON，不要 Markdown。能力分数为 0-100；证据不足时使用低置信度与保守分数，并明确说明。所有面向学习者展示的文字（含 evidence、evidenceSummary）都要用自然中文表述，不要出现 topicHits、resourceHits、modeHits、latestSignals 等输入字段名或英文键名。`,
        prompt: `请根据以下学习证据生成中文学习者画像：\n${evidence}\n\n输出结构必须严格为：\n{
  "title": "画像标题",
  "summary": "2-3句总体结论",
  "learnerType": "简短学习者类型",
  "abilities": [
    {"id":"understanding","label":"理解能力","score":0,"confidence":"low|medium|high","evidence":["证据"],"suggestion":"建议"},
    {"id":"criticalThinking","label":"批判性思维","score":0,"confidence":"low|medium|high","evidence":["证据"],"suggestion":"建议"},
    {"id":"analysis","label":"分析能力","score":0,"confidence":"low|medium|high","evidence":["证据"],"suggestion":"建议"},
    {"id":"reading","label":"阅读和解释能力","score":0,"confidence":"low|medium|high","evidence":["证据"],"suggestion":"建议"},
    {"id":"application","label":"综合应用能力","score":0,"confidence":"low|medium|high","evidence":["证据"],"suggestion":"建议"}
  ],
  "strengths":["优势"],
  "growthAreas":["待提升项"],
  "learningPreferences":["学习偏好"],
  "learningPath":[{"title":"步骤","objective":"目标","reason":"依据","status":"next|planned|ongoing"}],
  "mastery":[{"course":"课程名","mastery":0,"evidence":"依据","nextFocus":"下一重点"}],
  "evidenceSummary":["用于画像的关键事实"],
  "confidenceNote":"置信度说明"
}`,
      },
      'learner-profile',
      undefined,
      resolved.thinkingConfig,
    );

    let parsed: unknown;
    try {
      parsed = JSON.parse(stripCodeFences(result.text));
    } catch {
      return apiError('PARSE_FAILED', 500, '大模型返回的画像格式无法解析');
    }
    const profile = normalizeProfile(parsed);
    if (!profile) return apiError('PARSE_FAILED', 500, '大模型返回的画像字段不完整');
    return apiSuccess({ profile, model: modelString });
  } catch (error) {
    log.error(`Learner profile generation failed [model=${modelString ?? 'unknown'}]:`, error);
    return apiError('INTERNAL_ERROR', 500, error instanceof Error ? error.message : String(error));
  }
}
