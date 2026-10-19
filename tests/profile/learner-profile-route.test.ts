import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const callLLM = vi.fn();
const resolveModelFromRequest = vi.fn();

vi.mock('@/lib/ai/llm', () => ({ callLLM }));
vi.mock('@/lib/server/resolve-model', () => ({ resolveModelFromRequest }));

describe('learner profile generation route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resolveModelFromRequest.mockResolvedValue({
      model: { modelId: 'test-model' },
      modelString: 'test:test-model',
      thinkingConfig: undefined,
    });
  });

  it('normalizes a structured five-dimension profile', async () => {
    callLLM.mockResolvedValue({
      text: JSON.stringify({
        title: '软件工程实践型学习者',
        summary: '偏好通过项目理解知识。',
        learnerType: '实践驱动型',
        abilities: [
          ['understanding', '理解能力', 82],
          ['criticalThinking', '批判性思维', 68],
          ['analysis', '分析能力', 76],
          ['reading', '阅读和解释能力', 71],
          ['application', '综合应用能力', 88],
        ].map(([id, label, score]) => ({
          id,
          label,
          score,
          confidence: 'medium',
          evidence: ['来自课程与行为记录'],
          suggestion: '继续完成测验验证',
        })),
        strengths: ['项目实践'],
        growthAreas: ['批判性论证'],
        learningPreferences: ['实操案例'],
        learningPath: [
          {
            title: '完成诊断',
            objective: '验证知识基础',
            reason: '当前测验证据不足',
            status: 'next',
          },
        ],
        mastery: [
          { course: '软件工程', mastery: 72, evidence: '完成三个场景', nextFocus: '系统测试' },
        ],
        evidenceSummary: ['生成 3 次课程'],
        confidenceNote: '基于有限证据估计',
      }),
    });

    const { POST } = await import('@/app/api/generate/learner-profile/route');
    const request = new NextRequest('http://localhost/api/generate/learner-profile', {
      method: 'POST',
      body: JSON.stringify({
        learner: { nickname: '同学' },
        behavior: {
          totalGenerations: 3,
          topicHits: { software: 3 },
          goalHits: { project: 2 },
          resourceHits: { lab: 3 },
          modeHits: { taskEngine: 2 },
          latestSignals: ['实操'],
        },
        courses: [{ name: '软件工程', sceneCount: 3, updatedAt: 1 }],
      }),
      headers: { 'content-type': 'application/json' },
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.profile.abilities).toHaveLength(5);
    expect(body.profile.abilities[0]).toMatchObject({ id: 'understanding', score: 82 });
    expect(body.profile.learningPath).toHaveLength(1);
    expect(body.profile.mastery).toHaveLength(1);
  });
});
