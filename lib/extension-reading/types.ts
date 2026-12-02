export interface ReadingRecommendation {
  id: string;
  title: string;
  author: string;
  publisher?: string;
  reason: string;
  level: '入门' | '进阶' | '拓展';
  topics: string[];
  companionMaterials: string[];
  sourceTopic: string;
  addedAt: string;
  url?: string;
}

export const READING_SHELF_KEY = 'xingyan-extension-reading-v1';

export function readReadingShelf(): ReadingRecommendation[] {
  if (typeof window === 'undefined') return [];
  try {
    const value = JSON.parse(localStorage.getItem(READING_SHELF_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function saveReadingShelf(items: ReadingRecommendation[]) {
  localStorage.setItem(READING_SHELF_KEY, JSON.stringify(items.slice(0, 60)));
}

/**
 * Shelf identity is the normalized title: the model lists the same book's
 * authors differently between calls ("阿斯顿·张、李沐等" vs the full list), so
 * keying on title+author let the same book appear twice.
 */
function shelfKey(item: Pick<ReadingRecommendation, 'title'>) {
  return item.title.toLowerCase().replace(/[\s:：·・.,，、()（）《》〈〉「」"'“”‘’-]/g, '');
}

export function mergeReadingShelf(items: ReadingRecommendation[]) {
  const current = readReadingShelf();
  const seen = new Set(current.map(shelfKey));
  const additions = items.filter((item) => {
    const key = shelfKey(item);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  saveReadingShelf([...additions, ...current]);
  return additions;
}

function readingFingerprint(item: Pick<ReadingRecommendation, 'title' | 'author'>) {
  return `${item.title.trim()}|${item.author.trim()}`.toLowerCase();
}

export function removeReadingShelfItem(target: ReadingRecommendation) {
  const targetFingerprint = readingFingerprint(target);
  const next = readReadingShelf().filter(
    (item) => item.id !== target.id && readingFingerprint(item) !== targetFingerprint,
  );
  saveReadingShelf(next);
  return next;
}

export function getReadingRecommendationUrl(item: ReadingRecommendation) {
  if (/^https?:\/\//i.test(item.url?.trim() || '')) return item.url!.trim();
  const query = encodeURIComponent(`${item.title} ${item.author} 图书`);
  return `https://www.bing.com/search?q=${query}`;
}
