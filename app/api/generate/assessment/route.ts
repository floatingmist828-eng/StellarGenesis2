import { NextRequest } from 'next/server';
import { nanoid } from 'nanoid';
import { callLLM } from '@/lib/ai/llm';
import { apiError, apiSuccess } from '@/lib/server/api-response';
import { resolveModelFromRequest } from '@/lib/server/resolve-model';
import type { AssessmentQuestion, AssessmentSource } from '@/lib/assessment/types';

export const maxDuration = 90;

function normalizeQuestions(value: unknown, count: number): AssessmentQuestion[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, count).flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const item = entry as Record<string, unknown>;
    const options = Array.isArray(item.options)
      ? item.options.filter((option): option is string => typeof option === 'string').slice(0, 4)
      : [];
    const correctIndex = Number(item.correctIndex);
    if (
      typeof item.question !== 'string' ||
      options.length < 2 ||
      !Number.isInteger(correctIndex) ||
      correctIndex < 0 ||
      correctIndex >= options.length
    )
      return [];
    const difficulty = ['基础', '进阶', '挑战'].includes(String(item.difficulty))
      ? (item.difficulty as AssessmentQuestion['difficulty'])
      : '进阶';
    return [
      {
        id: nanoid(),
        question: item.question,
        options,
        correctIndex,
        explanation: typeof item.explanation === 'string' ? item.explanation : '',
        knowledgePoint: typeof item.knowledgePoint === 'string' ? item.knowledgePoint : '综合理解',
        sourceLabel: typeof item.sourceLabel === 'string' ? item.sourceLabel : '所选学习资料',
        difficulty,
      },
    ];
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      sources?: AssessmentSource[];
      count?: number;
      difficulty?: string;
      thinkingConfig?: unknown;
    };
    if (!Array.isArray(body.sources) || !body.sources.length)
      return apiError('INVALID_REQUEST', 400, '请至少选择一项资料或课程');
    const count = Math.max(3, Math.min(10, Math.round(Number(body.count) || 5)));
    const resolved = await resolveModelFromRequest(request, body, 'quiz-grade');
    const sources = body.sources
      .slice(0, 30)
      .map(({ kind, name, description }) => ({ kind, name, description }));
    const result = await callLLM(
      {
        model: resolved.model,
        system:
          '你是严谨的中文教育测评专家。只依据用户选择的课程与资料信息生成可判定的单选题，不虚构资料页码。题目应覆盖理解与应用，不只考记忆。输出纯JSON数组。',
        prompt: `检验来源：${JSON.stringify(sources, null, 2)}\n目标难度：${body.difficulty || '自适应'}\n生成${count}道四选一题。严格格式：[{
"question":"题干","options":["A内容","B内容","C内容","D内容"],"correctIndex":0,"explanation":"解析","knowledgePoint":"知识点","sourceLabel":"对应的真实来源名称","difficulty":"基础|进阶|挑战"}]`,
      },
      'quiz-grade',
      undefined,
      resolved.thinkingConfig,
    );
    const text = result.text
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/```$/, '')
      .trim();
    const questions = normalizeQuestions(JSON.parse(text), count);
    if (questions.length < 3) return apiError('PARSE_FAILED', 500, '模型返回的有效题目不足');
    return apiSuccess({
      paper: {
        id: nanoid(),
        title: `${body.sources[0].name} · 智能检验`,
        questions,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    return apiError('INTERNAL_ERROR', 500, error instanceof Error ? error.message : '智能组卷失败');
  }
}
