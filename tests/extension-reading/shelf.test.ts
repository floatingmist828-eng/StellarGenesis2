// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  getReadingRecommendationUrl,
  readReadingShelf,
  removeReadingShelfItem,
  saveReadingShelf,
  type ReadingRecommendation,
} from '@/lib/extension-reading/types';

const book = (id: string): ReadingRecommendation => ({
  id,
  title: '测试书籍',
  author: '测试作者',
  reason: '适合测试',
  level: '入门',
  topics: ['测试'],
  companionMaterials: [],
  sourceTopic: '测试主题',
  addedAt: '2026-07-11T00:00:00.000Z',
});

describe('extension reading shelf', () => {
  beforeEach(() => localStorage.clear());

  it('removes persisted duplicates by book identity even when ids differ', () => {
    saveReadingShelf([book('one'), book('two'), { ...book('three'), title: '保留书籍' }]);
    const next = removeReadingShelfItem(book('one'));

    expect(next.map((item) => item.title)).toEqual(['保留书籍']);
    expect(readReadingShelf()).toEqual(next);
  });

  it('uses a safe search link when a recommendation has no verified url', () => {
    expect(getReadingRecommendationUrl(book('one'))).toMatch(
      /^https:\/\/www\.bing\.com\/search\?q=/,
    );
  });

  it('keeps a provided http url', () => {
    expect(getReadingRecommendationUrl({ ...book('one'), url: 'https://example.com/book' })).toBe(
      'https://example.com/book',
    );
  });
});
