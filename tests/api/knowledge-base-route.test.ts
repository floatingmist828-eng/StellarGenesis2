import { mkdtemp, rm } from 'fs/promises';
import os from 'os';
import path from 'path';
import type { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => ({ value: 'a'.repeat(64) }) }),
}));

type CollectionRoute = typeof import('@/app/api/knowledge-base/route');
type ItemRoute = typeof import('@/app/api/knowledge-base/[id]/route');

describe('knowledge base routes', () => {
  let tempDir: string;
  let collectionRoute: CollectionRoute;
  let itemRoute: ItemRoute;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'xingyan-knowledge-route-'));
    vi.stubEnv('KNOWLEDGE_BASE_DATA_DIR', tempDir);
    vi.resetModules();
    collectionRoute = await import('@/app/api/knowledge-base/route');
    itemRoute = await import('@/app/api/knowledge-base/[id]/route');
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.resetModules();
    await rm(tempDir, { recursive: true, force: true });
  });

  it('supports upload, list, update, download and delete with stable headers', async () => {
    const source = Buffer.from('# 星河知识库\nroute lifecycle');
    const formData = new FormData();
    formData.append('file', new File([source], '课程 资料.md', { type: 'text/markdown' }));
    const uploadResponse = await collectionRoute.POST(
      new Request('http://localhost/api/knowledge-base', {
        method: 'POST',
        body: formData,
      }) as NextRequest,
    );
    expect(uploadResponse.status).toBe(201);
    const uploadBody = (await uploadResponse.json()) as {
      success: boolean;
      file: { id: string; sha256: string };
    };
    expect(uploadBody.success).toBe(true);

    const listBody = (await (await collectionRoute.GET()).json()) as {
      files: Array<{ id: string }>;
      stats: { count: number; totalSize: number };
    };
    expect(listBody.files.map((file) => file.id)).toEqual([uploadBody.file.id]);
    expect(listBody.stats).toMatchObject({ count: 1, totalSize: source.length });

    const context = { params: Promise.resolve({ id: uploadBody.file.id }) };
    const updateResponse = await itemRoute.PATCH(
      new Request(`http://localhost/api/knowledge-base/${uploadBody.file.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: '课程 核心资料.md',
          description: '路由生命周期测试',
          tags: ['知识库', '验收'],
        }),
      }) as NextRequest,
      context,
    );
    expect(updateResponse.status).toBe(200);

    const downloadResponse = await itemRoute.GET(
      new Request(`http://localhost/api/knowledge-base/${uploadBody.file.id}`) as NextRequest,
      context,
    );
    expect(downloadResponse.status).toBe(200);
    expect(downloadResponse.headers.get('content-type')).toContain('text/markdown');
    expect(downloadResponse.headers.get('content-length')).toBe(String(source.length));
    expect(downloadResponse.headers.get('content-disposition')).toContain("filename*=UTF-8''");
    expect(downloadResponse.headers.get('x-content-type-options')).toBe('nosniff');
    expect(Buffer.from(await downloadResponse.arrayBuffer())).toEqual(source);

    const deleteResponse = await itemRoute.DELETE(
      new Request(`http://localhost/api/knowledge-base/${uploadBody.file.id}`, {
        method: 'DELETE',
      }) as NextRequest,
      context,
    );
    expect(deleteResponse.status).toBe(200);
    const afterDelete = await itemRoute.GET(
      new Request(`http://localhost/api/knowledge-base/${uploadBody.file.id}`) as NextRequest,
      context,
    );
    expect(afterDelete.status).toBe(404);
  });

  it('returns 400 for malformed JSON and unsupported uploads', async () => {
    const malformedResponse = await itemRoute.PATCH(
      new Request('http://localhost/api/knowledge-base/not-a-valid-id', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: '{',
      }) as NextRequest,
      { params: Promise.resolve({ id: '4f57d414-ac2f-4b07-afa3-d494ec97a2bf' }) },
    );
    expect(malformedResponse.status).toBe(400);

    const formData = new FormData();
    formData.append(
      'file',
      new File([Buffer.from('MZ')], '伪装资料.exe', { type: 'application/octet-stream' }),
    );
    const uploadResponse = await collectionRoute.POST(
      new Request('http://localhost/api/knowledge-base', {
        method: 'POST',
        body: formData,
      }) as NextRequest,
    );
    expect(uploadResponse.status).toBe(400);
    expect((await uploadResponse.json()) as { success: boolean }).toMatchObject({ success: false });
  });
});
