import { createHash, randomUUID } from 'crypto';
import { createReadStream, promises as fs } from 'fs';
import path from 'path';
import { getUserScopeId } from '@/lib/server/user-scope';
import { sanitizeKnowledgeFileName } from '@/lib/knowledge-base/filename';
import {
  MAX_KNOWLEDGE_DESCRIPTION_LENGTH,
  MAX_KNOWLEDGE_FILES,
  MAX_KNOWLEDGE_TAG_LENGTH,
  MAX_KNOWLEDGE_TAGS,
  MAX_KNOWLEDGE_TOTAL_SIZE,
  type KnowledgeBaseListPayload,
  type KnowledgeFileRecord,
  type KnowledgeFolderRecord,
  type UpdateKnowledgeFileInput,
} from '@/lib/knowledge-base/types';

const INDEX_VERSION = 2;
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const DEFAULT_KNOWLEDGE_BASE_DIR =
  process.env.KNOWLEDGE_BASE_DATA_DIR || path.join(process.cwd(), 'data', 'knowledge-base');

interface KnowledgeBaseIndex {
  version: number;
  files: KnowledgeFileRecord[];
  folders: KnowledgeFolderRecord[];
}

export interface CreateKnowledgeFileInput {
  name: string;
  mimeType: string;
  data: Buffer;
  description?: string;
  tags?: string[];
  folderId?: string | null;
}

export class KnowledgeBaseStorageError extends Error {
  constructor(
    message: string,
    readonly code:
      | 'INVALID_ID'
      | 'INVALID_NAME'
      | 'INVALID_METADATA'
      | 'NOT_FOUND'
      | 'QUOTA_EXCEEDED'
      | 'LOCK_TIMEOUT'
      | 'FOLDER_NOT_EMPTY',
  ) {
    super(message);
    this.name = 'KnowledgeBaseStorageError';
  }
}

export function isValidKnowledgeFileId(id: string): boolean {
  return ID_PATTERN.test(id);
}

export function normalizeKnowledgeFileName(rawName: string): string {
  try {
    return sanitizeKnowledgeFileName(rawName);
  } catch {
    throw new KnowledgeBaseStorageError('Invalid file name', 'INVALID_NAME');
  }
}

function normalizeDescription(description?: string): string {
  return (description || '').trim().slice(0, MAX_KNOWLEDGE_DESCRIPTION_LENGTH);
}

function normalizeTags(tags?: string[]): string[] {
  if (!tags) return [];
  const normalized = tags
    .map((tag) => tag.trim().replace(/[\u0000-\u001f\u007f]/g, ''))
    .filter(Boolean)
    .map((tag) => tag.slice(0, MAX_KNOWLEDGE_TAG_LENGTH));
  return [...new Set(normalized)].slice(0, MAX_KNOWLEDGE_TAGS);
}

function isKnowledgeFileRecord(value: unknown): value is KnowledgeFileRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<KnowledgeFileRecord>;
  return (
    typeof record.id === 'string' &&
    isValidKnowledgeFileId(record.id) &&
    typeof record.name === 'string' &&
    typeof record.originalName === 'string' &&
    typeof record.mimeType === 'string' &&
    typeof record.extension === 'string' &&
    typeof record.size === 'number' &&
    Number.isFinite(record.size) &&
    record.size >= 0 &&
    typeof record.sha256 === 'string' &&
    typeof record.description === 'string' &&
    Array.isArray(record.tags) &&
    typeof record.createdAt === 'string' &&
    typeof record.updatedAt === 'string'
  );
}

function isKnowledgeFolderRecord(value: unknown): value is KnowledgeFolderRecord {
  if (!value || typeof value !== 'object') return false;
  const folder = value as Partial<KnowledgeFolderRecord>;
  return (
    typeof folder.id === 'string' &&
    isValidKnowledgeFileId(folder.id) &&
    typeof folder.name === 'string' &&
    typeof folder.createdAt === 'string' &&
    typeof folder.updatedAt === 'string'
  );
}

function normalizeFolderName(value: string) {
  const name = value
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '')
    .slice(0, 80);
  if (!name) throw new KnowledgeBaseStorageError('Invalid folder name', 'INVALID_NAME');
  return name;
}

async function writeFileAtomic(filePath: string, content: Buffer | string) {
  const tempPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(tempPath, content, { flag: 'wx' });
    await fs.rename(tempPath, filePath);
  } catch (error) {
    await fs.rm(tempPath, { force: true }).catch(() => undefined);
    throw error;
  }
}

export class KnowledgeBaseStorage {
  private readonly filesDir: string;
  private readonly indexPath: string;
  private readonly lockPath: string;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(readonly baseDir = DEFAULT_KNOWLEDGE_BASE_DIR) {
    this.filesDir = path.join(baseDir, 'files');
    this.indexPath = path.join(baseDir, 'index.json');
    this.lockPath = path.join(baseDir, '.write.lock');
  }

  private async ensureDirectories() {
    await fs.mkdir(this.filesDir, { recursive: true });
  }

  private filePath(id: string) {
    if (!isValidKnowledgeFileId(id)) {
      throw new KnowledgeBaseStorageError('Invalid knowledge file id', 'INVALID_ID');
    }
    return path.join(this.filesDir, `${id}.bin`);
  }

  private async readIndex(): Promise<KnowledgeBaseIndex> {
    try {
      const raw = await fs.readFile(this.indexPath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<KnowledgeBaseIndex>;
      if (!Array.isArray(parsed.files) || !parsed.files.every(isKnowledgeFileRecord)) {
        throw new Error('Knowledge base index has an invalid shape');
      }
      const folders = Array.isArray((parsed as Partial<KnowledgeBaseIndex>).folders)
        ? (parsed as Partial<KnowledgeBaseIndex>).folders!.filter(isKnowledgeFolderRecord)
        : [];
      return {
        version: INDEX_VERSION,
        files: parsed.files.map((file) => ({ ...file, folderId: file.folderId || null })),
        folders,
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return { version: INDEX_VERSION, files: [], folders: [] };
      }
      throw error;
    }
  }

  private async writeIndex(index: KnowledgeBaseIndex) {
    await this.ensureDirectories();
    await writeFileAtomic(this.indexPath, JSON.stringify(index, null, 2));
  }

  private async withFileLock<T>(work: () => Promise<T>): Promise<T> {
    await this.ensureDirectories();
    for (let attempt = 0; attempt < 300; attempt += 1) {
      let handle: Awaited<ReturnType<typeof fs.open>> | undefined;
      try {
        handle = await fs.open(this.lockPath, 'wx');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
        try {
          const stat = await fs.stat(this.lockPath);
          if (Date.now() - stat.mtimeMs > 30_000) {
            await fs.rm(this.lockPath, { force: true });
            continue;
          }
        } catch (statError) {
          if ((statError as NodeJS.ErrnoException).code === 'ENOENT') continue;
          throw statError;
        }
        await new Promise((resolve) => setTimeout(resolve, Math.min(10 + attempt, 100)));
        continue;
      }
      if (!handle) continue;
      try {
        return await work();
      } finally {
        await handle.close().catch(() => undefined);
        await fs.rm(this.lockPath, { force: true }).catch(() => undefined);
      }
    }
    throw new KnowledgeBaseStorageError('Knowledge base is busy, please retry', 'LOCK_TIMEOUT');
  }

  private enqueueWrite<T>(work: () => Promise<T>): Promise<T> {
    const result = this.writeQueue.then(
      () => this.withFileLock(work),
      () => this.withFileLock(work),
    );
    this.writeQueue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  async list(): Promise<KnowledgeBaseListPayload> {
    const index = await this.readIndex();
    const files = [...index.files].sort(
      (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    );
    return {
      files,
      folders: [...index.folders].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')),
      stats: {
        count: files.length,
        totalSize: files.reduce((total, file) => total + file.size, 0),
        lastUpdatedAt: files[0]?.updatedAt,
      },
    };
  }

  async get(id: string): Promise<KnowledgeFileRecord | null> {
    if (!isValidKnowledgeFileId(id)) {
      throw new KnowledgeBaseStorageError('Invalid knowledge file id', 'INVALID_ID');
    }
    const index = await this.readIndex();
    return index.files.find((file) => file.id === id) || null;
  }

  async create(input: CreateKnowledgeFileInput): Promise<KnowledgeFileRecord> {
    return this.enqueueWrite(async () => {
      await this.ensureDirectories();
      const index = await this.readIndex();
      const totalSize = index.files.reduce((total, file) => total + file.size, 0);
      if (
        index.files.length >= MAX_KNOWLEDGE_FILES ||
        totalSize + input.data.byteLength > MAX_KNOWLEDGE_TOTAL_SIZE
      ) {
        throw new KnowledgeBaseStorageError(
          'Knowledge base storage quota exceeded',
          'QUOTA_EXCEEDED',
        );
      }
      const id = randomUUID();
      const name = normalizeKnowledgeFileName(input.name);
      const now = new Date().toISOString();
      const record: KnowledgeFileRecord = {
        id,
        name,
        originalName: name,
        mimeType: input.mimeType || 'application/octet-stream',
        extension: path.extname(name).toLowerCase(),
        size: input.data.byteLength,
        sha256: createHash('sha256').update(input.data).digest('hex'),
        description: normalizeDescription(input.description),
        tags: normalizeTags(input.tags),
        folderId: input.folderId || null,
        createdAt: now,
        updatedAt: now,
      };

      const contentPath = this.filePath(id);
      await writeFileAtomic(contentPath, input.data);
      try {
        if (record.folderId && !index.folders.some((folder) => folder.id === record.folderId)) {
          throw new KnowledgeBaseStorageError('Knowledge folder not found', 'NOT_FOUND');
        }
        await this.writeIndex({
          version: INDEX_VERSION,
          files: [...index.files, record],
          folders: index.folders,
        });
      } catch (error) {
        await fs.rm(contentPath, { force: true }).catch(() => undefined);
        throw error;
      }
      return record;
    });
  }

  async update(id: string, input: UpdateKnowledgeFileInput): Promise<KnowledgeFileRecord> {
    return this.enqueueWrite(async () => {
      if (!isValidKnowledgeFileId(id)) {
        throw new KnowledgeBaseStorageError('Invalid knowledge file id', 'INVALID_ID');
      }
      const index = await this.readIndex();
      const fileIndex = index.files.findIndex((file) => file.id === id);
      if (fileIndex < 0) {
        throw new KnowledgeBaseStorageError('Knowledge file not found', 'NOT_FOUND');
      }

      const current = index.files[fileIndex];
      const name = input.name === undefined ? current.name : normalizeKnowledgeFileName(input.name);
      if (input.name !== undefined && path.extname(name).toLowerCase() !== current.extension) {
        throw new KnowledgeBaseStorageError(
          'Renaming must keep the original file extension',
          'INVALID_NAME',
        );
      }
      const updated: KnowledgeFileRecord = {
        ...current,
        name,
        extension: current.extension,
        description:
          input.description === undefined
            ? current.description
            : normalizeDescription(input.description),
        tags: input.tags === undefined ? current.tags : normalizeTags(input.tags),
        folderId: input.folderId === undefined ? current.folderId : input.folderId,
        updatedAt: new Date().toISOString(),
      };
      if (updated.folderId && !index.folders.some((folder) => folder.id === updated.folderId)) {
        throw new KnowledgeBaseStorageError('Knowledge folder not found', 'NOT_FOUND');
      }
      const files = [...index.files];
      files[fileIndex] = updated;
      await this.writeIndex({ version: INDEX_VERSION, files, folders: index.folders });
      return updated;
    });
  }

  async delete(id: string): Promise<KnowledgeFileRecord> {
    return this.enqueueWrite(async () => {
      if (!isValidKnowledgeFileId(id)) {
        throw new KnowledgeBaseStorageError('Invalid knowledge file id', 'INVALID_ID');
      }
      const index = await this.readIndex();
      const record = index.files.find((file) => file.id === id);
      if (!record) {
        throw new KnowledgeBaseStorageError('Knowledge file not found', 'NOT_FOUND');
      }
      const contentPath = this.filePath(id);
      const trashPath = `${contentPath}.${randomUUID()}.trash`;
      try {
        await fs.rename(contentPath, trashPath);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
          throw new KnowledgeBaseStorageError('Knowledge file not found', 'NOT_FOUND');
        }
        throw error;
      }
      try {
        await this.writeIndex({
          version: INDEX_VERSION,
          files: index.files.filter((file) => file.id !== id),
          folders: index.folders,
        });
      } catch (error) {
        await fs.rename(trashPath, contentPath).catch(() => undefined);
        throw error;
      }
      await fs.rm(trashPath, { force: true }).catch(() => undefined);
      return record;
    });
  }

  async createFolder(name: string): Promise<KnowledgeFolderRecord> {
    return this.enqueueWrite(async () => {
      const index = await this.readIndex();
      const normalized = normalizeFolderName(name);
      if (index.folders.some((folder) => folder.name.toLowerCase() === normalized.toLowerCase())) {
        throw new KnowledgeBaseStorageError('Folder name already exists', 'INVALID_NAME');
      }
      const now = new Date().toISOString();
      const folder = { id: randomUUID(), name: normalized, createdAt: now, updatedAt: now };
      await this.writeIndex({
        ...index,
        version: INDEX_VERSION,
        folders: [...index.folders, folder],
      });
      return folder;
    });
  }

  async deleteFolder(id: string): Promise<void> {
    return this.enqueueWrite(async () => {
      if (!isValidKnowledgeFileId(id))
        throw new KnowledgeBaseStorageError('Invalid folder id', 'INVALID_ID');
      const index = await this.readIndex();
      if (!index.folders.some((folder) => folder.id === id))
        throw new KnowledgeBaseStorageError('Knowledge folder not found', 'NOT_FOUND');
      if (index.files.some((file) => file.folderId === id))
        throw new KnowledgeBaseStorageError('Folder is not empty', 'FOLDER_NOT_EMPTY');
      await this.writeIndex({
        ...index,
        folders: index.folders.filter((folder) => folder.id !== id),
      });
    });
  }

  async openDownload(id: string): Promise<{
    record: KnowledgeFileRecord;
    stream: ReturnType<typeof createReadStream>;
  }> {
    const record = await this.get(id);
    if (!record) {
      throw new KnowledgeBaseStorageError('Knowledge file not found', 'NOT_FOUND');
    }
    const contentPath = this.filePath(id);
    try {
      const [realFilesDir, realContentPath] = await Promise.all([
        fs.realpath(this.filesDir),
        fs.realpath(contentPath),
      ]);
      const relativePath = path.relative(realFilesDir, realContentPath);
      if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
        throw new KnowledgeBaseStorageError('Knowledge file not found', 'NOT_FOUND');
      }
      const stat = await fs.stat(realContentPath);
      if (!stat.isFile()) throw new Error('Stored knowledge item is not a file');
      if (stat.size !== record.size)
        throw new Error('Stored knowledge file size does not match index');
      return { record, stream: createReadStream(realContentPath) };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new KnowledgeBaseStorageError('Knowledge file not found', 'NOT_FOUND');
      }
      throw error;
    }
  }
}

export async function getKnowledgeBaseStorage(): Promise<KnowledgeBaseStorage> {
  return new KnowledgeBaseStorage(
    path.join(DEFAULT_KNOWLEDGE_BASE_DIR, 'users', await getUserScopeId()),
  );
}
