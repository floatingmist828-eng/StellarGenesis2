import { type NextRequest, NextResponse } from 'next/server';
import { Readable } from 'stream';
import {
  MAX_KNOWLEDGE_DESCRIPTION_LENGTH,
  MAX_KNOWLEDGE_TAG_LENGTH,
  MAX_KNOWLEDGE_TAGS,
  type UpdateKnowledgeFileInput,
} from '@/lib/knowledge-base/types';
import {
  KnowledgeFileValidationError,
  parseKnowledgeTags,
  validateKnowledgeFileName,
} from '@/lib/knowledge-base/validation';
import { createLogger } from '@/lib/logger';
import { apiError, apiSuccess } from '@/lib/server/api-response';
import {
  KnowledgeBaseStorageError,
  isValidKnowledgeFileId,
  getKnowledgeBaseStorage,
} from '@/lib/server/knowledge-base-storage';

const log = createLogger('Knowledge File API');

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function storageErrorResponse(error: KnowledgeBaseStorageError) {
  if (error.code === 'NOT_FOUND') {
    return apiError('INVALID_REQUEST', 404, '资料不存在或已被删除');
  }
  if (error.code === 'INVALID_ID' || error.code === 'INVALID_NAME') {
    return apiError(
      'INVALID_REQUEST',
      400,
      error.code === 'INVALID_NAME' ? '修改名称时必须保留原文件扩展名' : '资料 ID 无效',
    );
  }
  if (error.code === 'LOCK_TIMEOUT') {
    return apiError('INTERNAL_ERROR', 503, '知识库正忙，请稍后重试');
  }
  return apiError('INVALID_REQUEST', 400, '资料信息无效');
}

function contentDisposition(name: string) {
  const fallback = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_') || 'download';
  const wellFormed = name.replace(/[\ud800-\udfff]/g, '_');
  const encoded = encodeURIComponent(wellFormed).replace(
    /[!'()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

async function resolveId(context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return id;
}

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  let id: string | undefined;
  try {
    id = await resolveId(context);
    if (!isValidKnowledgeFileId(id)) {
      return apiError('INVALID_REQUEST', 400, '资料 ID 无效');
    }
    const { record, stream } = await (await getKnowledgeBaseStorage()).openDownload(id);
    const body = Readable.toWeb(stream) as ReadableStream<Uint8Array>;

    return new NextResponse(body, {
      headers: {
        'Content-Type': record.mimeType || 'application/octet-stream',
        'Content-Length': String(record.size),
        'Content-Disposition': contentDisposition(record.name),
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    if (error instanceof KnowledgeBaseStorageError) return storageErrorResponse(error);
    log.error(`Failed to download knowledge file [id=${id || 'unknown'}]:`, error);
    return apiError('INTERNAL_ERROR', 500, '下载资料失败');
  }
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  let id: string | undefined;
  try {
    id = await resolveId(context);
    if (!isValidKnowledgeFileId(id)) {
      return apiError('INVALID_REQUEST', 400, '资料 ID 无效');
    }
    let body: Record<string, unknown>;
    try {
      const parsed = (await request.json()) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return apiError('INVALID_REQUEST', 400, '更新请求必须是 JSON 对象');
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return apiError('INVALID_REQUEST', 400, '无法解析更新请求');
    }
    const update: UpdateKnowledgeFileInput = {};

    if (body.name !== undefined) {
      if (typeof body.name !== 'string') {
        return apiError('INVALID_REQUEST', 400, '资料名称必须是字符串');
      }
      update.name = validateKnowledgeFileName(body.name).name;
    }
    if (body.description !== undefined) {
      if (typeof body.description !== 'string') {
        return apiError('INVALID_REQUEST', 400, '资料说明必须是字符串');
      }
      if (body.description.trim().length > MAX_KNOWLEDGE_DESCRIPTION_LENGTH) {
        return apiError('INVALID_REQUEST', 400, '资料说明不能超过 500 个字符');
      }
      update.description = body.description;
    }
    if (body.tags !== undefined) {
      const tags = parseKnowledgeTags(body.tags);
      if (
        tags.length > MAX_KNOWLEDGE_TAGS ||
        tags.some((tag) => tag.length > MAX_KNOWLEDGE_TAG_LENGTH)
      ) {
        return apiError('INVALID_REQUEST', 400, '最多设置 8 个标签，每个标签不超过 24 个字符');
      }
      update.tags = tags;
    }
    if (body.folderId !== undefined) {
      if (body.folderId !== null && typeof body.folderId !== 'string') {
        return apiError('INVALID_REQUEST', 400, '文件夹 ID 无效');
      }
      update.folderId = body.folderId as string | null;
    }

    if (Object.keys(update).length === 0) {
      return apiError('INVALID_REQUEST', 400, '没有可更新的资料字段');
    }
    const record = await (await getKnowledgeBaseStorage()).update(id, update);
    return apiSuccess({ file: record });
  } catch (error) {
    if (error instanceof KnowledgeFileValidationError) {
      return apiError('INVALID_REQUEST', error.status, error.message);
    }
    if (error instanceof KnowledgeBaseStorageError) return storageErrorResponse(error);
    log.error(`Failed to update knowledge file [id=${id || 'unknown'}]:`, error);
    return apiError('INTERNAL_ERROR', 500, '更新资料失败');
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  let id: string | undefined;
  try {
    id = await resolveId(context);
    if (!isValidKnowledgeFileId(id)) {
      return apiError('INVALID_REQUEST', 400, '资料 ID 无效');
    }
    const deleted = await (await getKnowledgeBaseStorage()).delete(id);
    return apiSuccess({ deletedId: deleted.id });
  } catch (error) {
    if (error instanceof KnowledgeBaseStorageError) return storageErrorResponse(error);
    log.error(`Failed to delete knowledge file [id=${id || 'unknown'}]:`, error);
    return apiError('INTERNAL_ERROR', 500, '删除资料失败');
  }
}
