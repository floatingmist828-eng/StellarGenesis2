import { type NextRequest } from 'next/server';
import { apiError, apiSuccess } from '@/lib/server/api-response';
import {
  KnowledgeBaseStorageError,
  getKnowledgeBaseStorage,
} from '@/lib/server/knowledge-base-storage';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { name?: unknown };
    if (typeof body.name !== 'string') return apiError('INVALID_REQUEST', 400, '请输入文件夹名称');
    return apiSuccess({ folder: await (await getKnowledgeBaseStorage()).createFolder(body.name) }, 201);
  } catch (error) {
    if (error instanceof KnowledgeBaseStorageError) {
      return apiError(
        'INVALID_REQUEST',
        400,
        error.code === 'INVALID_NAME' ? '文件夹名称无效或已存在' : error.message,
      );
    }
    return apiError('INTERNAL_ERROR', 500, '创建文件夹失败');
  }
}
