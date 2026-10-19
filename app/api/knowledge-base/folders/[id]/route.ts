import { type NextRequest } from 'next/server';
import { apiError, apiSuccess } from '@/lib/server/api-response';
import {
  KnowledgeBaseStorageError,
  getKnowledgeBaseStorage,
} from '@/lib/server/knowledge-base-storage';

export const runtime = 'nodejs';

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    await (await getKnowledgeBaseStorage()).deleteFolder(id);
    return apiSuccess({ deletedId: id });
  } catch (error) {
    if (error instanceof KnowledgeBaseStorageError) {
      const message =
        error.code === 'FOLDER_NOT_EMPTY' ? '请先移走或删除文件夹内的资料' : '文件夹不存在';
      return apiError('INVALID_REQUEST', error.code === 'NOT_FOUND' ? 404 : 400, message);
    }
    return apiError('INTERNAL_ERROR', 500, '删除文件夹失败');
  }
}
