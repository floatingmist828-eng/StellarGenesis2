import { mkdtemp, readdir, rm } from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  KnowledgeBaseStorage,
  KnowledgeBaseStorageError,
} from '@/lib/server/knowledge-base-storage';

async function readStream(stream: NodeJS.ReadableStream): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

describe('KnowledgeBaseStorage', () => {
  let tempDir: string;
  let storage: KnowledgeBaseStorage;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'xingyan-knowledge-'));
    storage = new KnowledgeBaseStorage(tempDir);
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('persists a complete create, read, update, download and delete lifecycle', async () => {
    const source = Buffer.from('机器学习课程资料\nchapter one');
    const created = await storage.create({
      name: '机器学习讲义.md',
      mimeType: 'text/markdown; charset=utf-8',
      data: source,
      description: '第一章课程讲义',
      tags: ['机器学习', '大二'],
    });

    const listed = await storage.list();
    expect(listed.stats).toMatchObject({ count: 1, totalSize: source.length });
    expect(listed.files[0]).toMatchObject({ id: created.id, name: '机器学习讲义.md' });

    const download = await storage.openDownload(created.id);
    expect(await readStream(download.stream)).toEqual(source);

    const updated = await storage.update(created.id, {
      name: '机器学习核心讲义.md',
      description: '第一章与第二章课程讲义',
      tags: ['机器学习', '重点'],
    });
    expect(updated).toMatchObject({
      name: '机器学习核心讲义.md',
      description: '第一章与第二章课程讲义',
      tags: ['机器学习', '重点'],
      sha256: created.sha256,
      createdAt: created.createdAt,
    });

    const deleted = await storage.delete(created.id);
    expect(deleted.id).toBe(created.id);
    expect(await storage.get(created.id)).toBeNull();
    expect((await storage.list()).stats.count).toBe(0);
    expect(await readdir(path.join(tempDir, 'files'))).toEqual([]);
  });

  it('survives a storage instance restart', async () => {
    const source = Buffer.from('persistent content');
    const created = await storage.create({
      name: '课程资料.txt',
      mimeType: 'text/plain; charset=utf-8',
      data: source,
    });

    const restarted = new KnowledgeBaseStorage(tempDir);
    expect((await restarted.get(created.id))?.sha256).toBe(created.sha256);
    expect((await restarted.list()).files).toHaveLength(1);
    const download = await restarted.openDownload(created.id);
    expect(await readStream(download.stream)).toEqual(source);
  });

  it('creates folders, assigns and moves files, and preserves old unclassified records', async () => {
    const folder = await storage.createFolder('机器学习');
    const created = await storage.create({
      name: '神经网络.md',
      mimeType: 'text/markdown',
      data: Buffer.from('backpropagation'),
      folderId: folder.id,
    });
    expect((await storage.list()).folders).toEqual([folder]);
    expect(created.folderId).toBe(folder.id);
    await expect(storage.deleteFolder(folder.id)).rejects.toMatchObject({
      code: 'FOLDER_NOT_EMPTY',
    });

    const moved = await storage.update(created.id, { folderId: null });
    expect(moved.folderId).toBeNull();
    await storage.deleteFolder(folder.id);
    expect((await storage.list()).folders).toEqual([]);
  });

  it('serializes concurrent uploads across storage instances without losing records', async () => {
    const secondInstance = new KnowledgeBaseStorage(tempDir);
    const records = await Promise.all(
      Array.from({ length: 12 }, (_, index) =>
        (index % 2 === 0 ? storage : secondInstance).create({
          name: `并发资料-${index}.txt`,
          mimeType: 'text/plain; charset=utf-8',
          data: Buffer.from(`content-${index}`),
        }),
      ),
    );

    expect(new Set(records.map((record) => record.id)).size).toBe(12);
    const restarted = new KnowledgeBaseStorage(tempDir);
    expect((await restarted.list()).files).toHaveLength(12);
    expect(await readdir(tempDir)).not.toContain('.write.lock');
  });

  it('rejects invalid ids and extension-changing renames', async () => {
    await expect(storage.get('../../outside')).rejects.toMatchObject({
      code: 'INVALID_ID',
    } satisfies Partial<KnowledgeBaseStorageError>);

    const created = await storage.create({
      name: '课程讲义.pdf',
      mimeType: 'application/pdf',
      data: Buffer.from('%PDF-1.7\nmock'),
    });
    await expect(storage.update(created.id, { name: '课程讲义.exe' })).rejects.toMatchObject({
      code: 'INVALID_NAME',
    } satisfies Partial<KnowledgeBaseStorageError>);
  });
});
