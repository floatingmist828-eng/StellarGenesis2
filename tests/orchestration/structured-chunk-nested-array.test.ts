import { describe, expect, it } from 'vitest';
import {
  createParserState,
  findTopLevelArrayEnd,
  parseStructuredChunk,
} from '@/lib/orchestration/stateless-generate';

function feed(chunks: string[]) {
  const state = createParserState();
  const texts: string[] = [];
  const actions: string[] = [];
  for (const chunk of chunks) {
    const r = parseStructuredChunk(chunk, state);
    texts.push(...r.textChunks);
    actions.push(...r.actions.map((a) => a.actionName));
  }
  return { texts: texts.join(''), actions, done: state.isDone };
}

describe('parseStructuredChunk — nested arrays', () => {
  it('keeps speech that follows an action whose params end with a nested array', () => {
    // Chunk boundary lands right after the table's inner `]]` — previously this
    // was mistaken for the end of the response and the speech was dropped.
    const result = feed([
      '[{"type":"action","name":"wb_draw_table","params":{"data":[["n","steps"],["8","3"]]',
      '}},{"type":"text","content":"有序数组才能每次排除一半。"}]',
    ]);
    expect(result.actions).toEqual(['wb_draw_table']);
    expect(result.texts).toBe('有序数组才能每次排除一半。');
    expect(result.done).toBe(true);
  });

  it('ignores brackets inside strings and trailing fences', () => {
    const result = feed(['[{"type":"text","content":"区间 [lo, hi] 收缩"}]\n```']);
    expect(result.texts).toBe('区间 [lo, hi] 收缩');
    expect(result.done).toBe(true);
  });

  it('finds only the top-level closing bracket', () => {
    expect(findTopLevelArrayEnd('[{"a":[1,2]}')).toBe(-1);
    expect(findTopLevelArrayEnd('[{"a":"]"}]')).toBe(10);
    expect(findTopLevelArrayEnd('[]')).toBe(1);
  });
});
