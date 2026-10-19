import { type NextRequest } from 'next/server';
import {
  MAX_KNOWLEDGE_DESCRIPTION_LENGTH,
  MAX_KNOWLEDGE_FILE_SIZE,
  MAX_KNOWLEDGE_TAG_LENGTH,
  MAX_KNOWLEDGE_TAGS,
} from '@/lib/knowledge-base/types';
import {
  KnowledgeFileValidationError,
  parseKnowledgeTags,
  validateKnowledgeContainer,
  validateKnowledgeFile,
} from '@/lib/knowledge-base/validation';
import { createLogger } from '@/lib/logger';
import { apiError, apiSuccess } from '@/lib/server/api-response';
import {
  KnowledgeBaseStorageError,
  getKnowledgeBaseStorage,
} from '@/lib/server/knowledge-base-storage';

const log = createLogger('Knowledge Base API');

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const { files, folders, stats } = await (await getKnowledgeBaseStorage()).list();
    return apiSuccess({ files, folders, stats });
  } catch (error) {
    log.error('Failed to list knowledge files:', error);
    return apiError(
      'INTERNAL_ERROR',
      500,
      '读取知识库失败',
      error instanceof Error ? error.message : String(error),
    );
  }
}

export async function POST(request: NextRequest) {
  let fileName: string | undefined;
  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return apiError('INVALID_REQUEST', 400, '请使用 multipart/form-data 上传资料');
    }
    const declaredLength = Number(request.headers.get('content-length') || 0);
    if (
      Number.isFinite(declaredLength) &&
      declaredLength > MAX_KNOWLEDGE_FILE_SIZE + 2 * 1024 * 1024
    ) {
      return apiError('INVALID_REQUEST', 413, '上传请求过大，单个资料不能超过 50 MB');
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return apiError('INVALID_REQUEST', 400, '无法解析上传表单');
    }
    const candidate = formData.get('file');
    if (
      !candidate ||
      typeof candidate === 'string' ||
      typeof candidate.arrayBuffer !== 'function'
    ) {
      return apiError('MISSING_REQUIRED_FIELD', 400, '请选择需要上传的资料文件');
    }

    const file = candidate as File;
    fileName = file.name;
    if (file.size > MAX_KNOWLEDGE_FILE_SIZE) {
      return apiError('INVALID_REQUEST', 413, '单个资料不能超过 50 MB');
    }

    const data = Buffer.from(await file.arrayBuffer());
    const validated = validateKnowledgeFile({
      name: file.name,
      mimeType: file.type,
      size: file.size,
      data,
    });
    await validateKnowledgeContainer(validated.extension, data);
    const rawDescription = formData.get('description');
    const description = typeof rawDescription === 'string' ? rawDescription.trim() : '';
    if (description.length > MAX_KNOWLEDGE_DESCRIPTION_LENGTH) {
      return apiError('INVALID_REQUEST', 400, '资料说明不能超过 500 个字符');
    }

    const tags = parseKnowledgeTags(formData.get('tags'));
    if (
      tags.length > MAX_KNOWLEDGE_TAGS ||
      tags.some((tag) => tag.length > MAX_KNOWLEDGE_TAG_LENGTH)
    ) {
      return apiError('INVALID_REQUEST', 400, '最多设置 8 个标签，每个标签不超过 24 个字符');
    }

    const record = await (await getKnowledgeBaseStorage()).create({
      name: validated.name,
      mimeType: validated.mimeType,
      data,
      description,
      tags,
      folderId:
        typeof formData.get('folderId') === 'string' && formData.get('folderId')
          ? String(formData.get('folderId'))
          : null,
    });
    return apiSuccess({ file: record }, 201);
  } catch (error) {
    if (error instanceof KnowledgeFileValidationError) {
      return apiError('INVALID_REQUEST', error.status, error.message);
    }
    if (error instanceof KnowledgeBaseStorageError) {
      if (error.code === 'QUOTA_EXCEEDED') {
        return apiError('INVALID_REQUEST', 413, '知识库空间已满，请删除部分资料后重试');
      }
      if (error.code === 'LOCK_TIMEOUT') {
        return apiError('INTERNAL_ERROR', 503, '知识库正忙，请稍后重试');
      }
      return apiError('INVALID_REQUEST', 400, error.message);
    }
    log.error(`Failed to upload knowledge file [name=${fileName || 'unknown'}]:`, error);
    return apiError(
      'INTERNAL_ERROR',
      500,
      '保存资料失败',
      error instanceof Error ? error.message : String(error),
    );
  }
}
