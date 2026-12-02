import JSZip from 'jszip';
import { createLogger } from '@/lib/logger';
import { getKnowledgeBaseStorage } from '@/lib/server/knowledge-base-storage';
import type { KnowledgeFileRecord } from '@/lib/knowledge-base/types';

const log = createLogger('KnowledgeSourceText');

/** Per-file and overall caps keep prompts bounded on large uploads. */
const PER_FILE_CHARS = 6000;
const TOTAL_CHARS = 24000;
/** Files above this size are not parsed in-request (avoid memory spikes). */
const MAX_PARSE_BYTES = 15 * 1024 * 1024;
const MAX_FILES = 12;

const TEXT_EXTENSIONS = new Set(['.txt', '.md', '.csv', '.json']);

export interface KnowledgeSourceRef {
  id: string;
  kind: string;
}

export interface KnowledgeExcerpt {
  name: string;
  text: string;
}

function squash(text: string): string {
  return text
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function xmlText(xml: string): string {
  return xml
    .replace(/<\/(w:p|a:p)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

async function readBuffer(id: string): Promise<Buffer> {
  const storage = await getKnowledgeBaseStorage();
  const { stream } = await storage.openDownload(id);
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

async function extractText(record: KnowledgeFileRecord): Promise<string> {
  const ext = record.extension.toLowerCase();
  if (record.size > MAX_PARSE_BYTES) return '';
  if (TEXT_EXTENSIONS.has(ext)) {
    return new TextDecoder('utf-8').decode(await readBuffer(record.id));
  }
  if (ext === '.pdf') {
    const { extractText: pdfText, getDocumentProxy } = await import('unpdf');
    const pdf = await getDocumentProxy(new Uint8Array(await readBuffer(record.id)));
    const { text } = await pdfText(pdf, { mergePages: true });
    return Array.isArray(text) ? text.join('\n') : text;
  }
  if (ext === '.docx' || ext === '.pptx') {
    const zip = await JSZip.loadAsync(await readBuffer(record.id));
    const entries =
      ext === '.docx'
        ? ['word/document.xml']
        : Object.keys(zip.files)
            .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
            .sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]));
    const parts = await Promise.all(entries.map((name) => zip.file(name)?.async('string') ?? ''));
    return parts.map(xmlText).join('\n');
  }
  return '';
}

/**
 * Resolve `file:<id>` / `folder:<id>` sources to text excerpts from the
 * CURRENT user's knowledge base (storage is scoped by the identity cookie, so
 * one user can never read another user's files). Unsupported or unreadable
 * files are skipped; callers fall back to source metadata.
 */
export async function loadKnowledgeExcerpts(
  sources: KnowledgeSourceRef[],
): Promise<KnowledgeExcerpt[]> {
  const fileIds = new Set<string>();
  const folderIds = new Set<string>();
  for (const source of sources) {
    const [prefix, rawId] = String(source.id || '').split(':');
    if (!rawId) continue;
    if (source.kind === 'file' && prefix === 'file') fileIds.add(rawId);
    if (source.kind === 'folder' && prefix === 'folder') folderIds.add(rawId);
  }
  if (!fileIds.size && !folderIds.size) return [];

  let records: KnowledgeFileRecord[];
  try {
    const storage = await getKnowledgeBaseStorage();
    const { files } = await storage.list();
    records = files.filter(
      (file) => fileIds.has(file.id) || (file.folderId !== null && folderIds.has(file.folderId)),
    );
  } catch (error) {
    log.warn('Knowledge base unavailable for excerpts:', error);
    return [];
  }

  const excerpts: KnowledgeExcerpt[] = [];
  let budget = TOTAL_CHARS;
  for (const record of records.slice(0, MAX_FILES)) {
    if (budget <= 200) break;
    try {
      const text = squash(await extractText(record));
      if (!text) continue;
      const take = Math.min(PER_FILE_CHARS, budget);
      excerpts.push({
        name: record.name,
        text: text.length > take ? `${text.slice(0, take)}…（节选）` : text,
      });
      budget -= Math.min(text.length, take);
    } catch (error) {
      log.warn(`Could not extract text from "${record.name}":`, error);
    }
  }
  return excerpts;
}
