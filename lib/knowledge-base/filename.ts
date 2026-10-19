import { MAX_KNOWLEDGE_FILE_NAME_LENGTH } from '@/lib/knowledge-base/types';

export function sanitizeKnowledgeFileName(rawName: string): string {
  const leafName = rawName.replace(/\\/g, '/').split('/').pop() || '';
  const cleaned = leafName
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '')
    .slice(0, MAX_KNOWLEDGE_FILE_NAME_LENGTH)
    .trim();

  if (!cleaned || cleaned === '.' || cleaned === '..') {
    throw new Error('Invalid file name');
  }
  return cleaned;
}
