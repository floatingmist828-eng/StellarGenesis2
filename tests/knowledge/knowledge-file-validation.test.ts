import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { MAX_KNOWLEDGE_FILE_SIZE } from '@/lib/knowledge-base/types';
import {
  KnowledgeFileValidationError,
  validateKnowledgeContainer,
  validateKnowledgeFile,
  validateKnowledgeFileName,
} from '@/lib/knowledge-base/validation';

describe('knowledge file validation', () => {
  it('accepts readable Chinese names and verifies PDF content', () => {
    const data = Buffer.from('%PDF-1.7\nmock course material');
    expect(
      validateKnowledgeFile({
        name: '机器学习 讲义（第一版）.PDF',
        mimeType: 'application/pdf',
        size: data.length,
        data,
      }),
    ).toEqual({
      name: '机器学习 讲义（第一版）.PDF',
      extension: '.pdf',
      mimeType: 'application/pdf',
    });
  });

  it('normalizes path-like names without exposing a filesystem path', () => {
    expect(validateKnowledgeFileName('../课程\\资料.md')).toEqual({
      name: '资料.md',
      extension: '.md',
    });
  });

  it.each([
    {
      name: '伪装资料.exe.pdf',
      mimeType: 'application/pdf',
      data: Buffer.from('%PDF-1.7\nmock'),
    },
    {
      name: '伪装资料.pdf',
      mimeType: 'application/x-msdownload',
      data: Buffer.from('%PDF-1.7\nmock'),
    },
    {
      name: '损坏资料.pdf',
      mimeType: 'application/pdf',
      data: Buffer.from('not really a pdf'),
    },
    {
      name: '程序.exe',
      mimeType: 'application/octet-stream',
      data: Buffer.from('MZ'),
    },
  ])('rejects unsafe or mismatched file: $name', ({ name, mimeType, data }) => {
    expect(() => validateKnowledgeFile({ name, mimeType, size: data.length, data })).toThrow(
      KnowledgeFileValidationError,
    );
  });

  it('rejects empty and oversized files with stable status codes', () => {
    expect(() =>
      validateKnowledgeFile({
        name: 'empty.txt',
        mimeType: 'text/plain',
        size: 0,
        data: Buffer.alloc(0),
      }),
    ).toThrow('资料文件不能为空');

    try {
      validateKnowledgeFile({
        name: 'large.txt',
        mimeType: 'text/plain',
        size: MAX_KNOWLEDGE_FILE_SIZE + 1,
        data: Buffer.from('x'),
      });
      throw new Error('Expected oversized file validation to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(KnowledgeFileValidationError);
      expect((error as KnowledgeFileValidationError).status).toBe(413);
    }
  });

  it('accepts a valid Office package and rejects a renamed generic ZIP', async () => {
    const documentArchive = new JSZip();
    documentArchive.file('[Content_Types].xml', '<Types />');
    documentArchive.file('word/document.xml', '<document />');
    const documentData = await documentArchive.generateAsync({ type: 'nodebuffer' });
    const validated = validateKnowledgeFile({
      name: '课程讲义.docx',
      mimeType: 'application/zip',
      size: documentData.length,
      data: documentData,
    });
    await expect(
      validateKnowledgeContainer(validated.extension, documentData),
    ).resolves.toBeUndefined();

    const genericArchive = new JSZip();
    genericArchive.file('notes.txt', 'not an office document');
    const genericData = await genericArchive.generateAsync({ type: 'nodebuffer' });
    await expect(validateKnowledgeContainer('.docx', genericData)).rejects.toThrow(
      'Office 文件结构无效',
    );
  });
});
