import { NextRequest } from 'next/server';
import { nanoid } from 'nanoid';
import { callLLM } from '@/lib/ai/llm';
import { apiError, apiSuccess } from '@/lib/server/api-response';
import { resolveModelFromRequest } from '@/lib/server/resolve-model';
import type { ReadingRecommendation } from '@/lib/extension-reading/types';

export const maxDuration = 60;

function normalize(value: unknown, topic: string): ReadingRecommendation[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 2).flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const item = entry as Record<string, unknown>;
    if (
      typeof item.title !== 'string' ||
      typeof item.author !== 'string' ||
      typeof item.reason !== 'string'
    )
      return [];
    const list = (input: unknown, max: number) =>
      Array.isArray(input)
        ? input.filter((v): v is string => typeof v === 'string' && Boolean(v.trim())).slice(0, max)
        : [];
    const level = ['入门', '进阶', '拓展'].includes(String(item.level))
      ? (item.level as ReadingRecommendation['level'])
      : '入门';
    return [
      {
        id: nanoid(),
        title: item.title.trim(),
        author: item.author.trim(),
        publisher: typeof item.publisher === 'string' ? item.publisher.trim() : undefined,
        reason: item.reason.trim(),
        level,
        topics: list(item.topics, 4),
        companionMaterials: list(item.companionMaterials, 4),
        sourceTopic: topic,
        addedAt: new Date().toISOString(),
        url:
          typeof item.url === 'string' && /^https?:\/\//i.test(item.url.trim())
            ? item.url.trim()
            : undefined,
      },
    ];
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      topic?: unknown;
      learnerProfile?: unknown;
      thinkingConfig?: unknown;
    };
    const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 1000) : '';
    if (!topic) return apiError('INVALID_REQUEST', 400, '请输入想学习的内容');
    const resolved = await resolveModelFromRequest(request, body, 'reading-recommendations');
    const result = await callLLM(
      {
        model: resolved.model,
        system:
          '你是严谨的中文学习阅读顾问。只推荐真实存在、书名和作者有把握的正式出版书籍；不确定时推荐经典通识教材。输出纯 JSON，不要 Markdown。',
        prompt: `学习需求：${topic}\n学习者画像：${typeof body.learnerProfile === 'string' ? body.learnerProfile.slice(0, 2000) : '暂无'}\n请推荐最匹配的1到2本书，并给出可配套查找的资料类型。只有确定是出版社、作者或图书官方页面时才填写url，否则留空，系统会提供图书检索链接。严格输出JSON数组：[{
"title":"书名","author":"作者","publisher":"出版社（不确定则留空）","url":"可靠的图书网页链接或空字符串","reason":"为什么适合本次学习，40-80字","level":"入门|进阶|拓展","topics":["主题"],"companionMaterials":["公开课/习题集/官方文档等检索方向"]}]`,
      },
      'reading-recommendations',
      undefined,
      resolved.thinkingConfig,
    );
    const text = result.text
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/```$/, '')
      .trim();
    const recommendations = normalize(JSON.parse(text), topic);
    if (!recommendations.length) return apiError('PARSE_FAILED', 500, '大模型没有返回有效书目');
    return apiSuccess({ recommendations, model: resolved.modelString });
  } catch (error) {
    return apiError('INTERNAL_ERROR', 500, error instanceof Error ? error.message : '推荐生成失败');
  }
}
