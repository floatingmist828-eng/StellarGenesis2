import path from 'path';
import JSZip from 'jszip';
import { sanitizeKnowledgeFileName } from '@/lib/knowledge-base/filename';
import {
  MAX_KNOWLEDGE_FILE_SIZE,
  SUPPORTED_KNOWLEDGE_EXTENSIONS,
} from '@/lib/knowledge-base/types';

type SupportedExtension = (typeof SUPPORTED_KNOWLEDGE_EXTENSIONS)[number];

interface FileRule {
  mimeTypes: string[];
  fallbackMimeType: string;
  signature: 'pdf' | 'zip' | 'ole' | 'png' | 'jpeg' | 'webp' | 'text';
}

const FILE_RULES: Record<SupportedExtension, FileRule> = {
  '.pdf': {
    mimeTypes: ['application/pdf'],
    fallbackMimeType: 'application/pdf',
    signature: 'pdf',
  },
  '.doc': {
    mimeTypes: ['application/msword'],
    fallbackMimeType: 'application/msword',
    signature: 'ole',
  },
  '.docx': {
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/zip',
      'application/x-zip-compressed',
    ],
    fallbackMimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    signature: 'zip',
  },
  '.ppt': {
    mimeTypes: ['application/vnd.ms-powerpoint'],
    fallbackMimeType: 'application/vnd.ms-powerpoint',
    signature: 'ole',
  },
  '.pptx': {
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/zip',
      'application/x-zip-compressed',
    ],
    fallbackMimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    signature: 'zip',
  },
  '.xls': {
    mimeTypes: ['application/vnd.ms-excel'],
    fallbackMimeType: 'application/vnd.ms-excel',
    signature: 'ole',
  },
  '.xlsx': {
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/zip',
      'application/x-zip-compressed',
    ],
    fallbackMimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    signature: 'zip',
  },
  '.txt': {
    mimeTypes: ['text/plain'],
    fallbackMimeType: 'text/plain; charset=utf-8',
    signature: 'text',
  },
  '.md': {
    mimeTypes: ['text/markdown', 'text/x-markdown', 'text/plain'],
    fallbackMimeType: 'text/markdown; charset=utf-8',
    signature: 'text',
  },
  '.csv': {
    mimeTypes: ['text/csv', 'text/plain', 'application/vnd.ms-excel'],
    fallbackMimeType: 'text/csv; charset=utf-8',
    signature: 'text',
  },
  '.json': {
    mimeTypes: ['application/json', 'text/json', 'text/plain'],
    fallbackMimeType: 'application/json; charset=utf-8',
    signature: 'text',
  },
  '.png': {
    mimeTypes: ['image/png'],
    fallbackMimeType: 'image/png',
    signature: 'png',
  },
  '.jpg': {
    mimeTypes: ['image/jpeg', 'image/jpg'],
    fallbackMimeType: 'image/jpeg',
    signature: 'jpeg',
  },
  '.jpeg': {
    mimeTypes: ['image/jpeg', 'image/jpg'],
    fallbackMimeType: 'image/jpeg',
    signature: 'jpeg',
  },
  '.webp': {
    mimeTypes: ['image/webp'],
    fallbackMimeType: 'image/webp',
    signature: 'webp',
  },
  '.zip': {
    mimeTypes: ['application/zip', 'application/x-zip-compressed'],
    fallbackMimeType: 'application/zip',
    signature: 'zip',
  },
};

const GENERIC_MIME_TYPES = new Set(['', 'application/octet-stream']);
const EXECUTABLE_MIME_TYPES = new Set([
  'application/x-msdownload',
  'application/x-msdos-program',
  'application/x-executable',
  'application/x-sharedlib',
]);

export class KnowledgeFileValidationError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 413 = 400,
  ) {
    super(message);
    this.name = 'KnowledgeFileValidationError';
  }
}

export function validateKnowledgeFileName(rawName: string): {
  name: string;
  extension: SupportedExtension;
} {
  let name: string;
  try {
    name = sanitizeKnowledgeFileName(rawName);
  } catch {
    throw new KnowledgeFileValidationError('资料名称无效');
  }
  const extension = path.extname(name).toLowerCase() as SupportedExtension;
  if (!FILE_RULES[extension]) {
    throw new KnowledgeFileValidationError(`暂不支持 ${extension || '无扩展名'} 文件`);
  }
  return { name, extension };
}

function startsWith(buffer: Buffer, signature: number[]) {
  return signature.every((byte, index) => buffer[index] === byte);
}

function hasValidSignature(buffer: Buffer, signature: FileRule['signature']): boolean {
  if (buffer.length === 0) return false;
  switch (signature) {
    case 'pdf':
      return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    case 'zip':
      return (
        startsWith(buffer, [0x50, 0x4b, 0x03, 0x04]) ||
        startsWith(buffer, [0x50, 0x4b, 0x05, 0x06]) ||
        startsWith(buffer, [0x50, 0x4b, 0x07, 0x08])
      );
    case 'ole':
      return startsWith(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'png':
      return startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'jpeg':
      return startsWith(buffer, [0xff, 0xd8, 0xff]);
    case 'webp':
      return (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'text': {
      const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
      return !sample.includes(0);
    }
  }
}

export function validateKnowledgeFile(input: {
  name: string;
  mimeType?: string;
  size: number;
  data: Buffer;
}): { name: string; extension: SupportedExtension; mimeType: string } {
  if (input.size <= 0 || input.data.byteLength <= 0) {
    throw new KnowledgeFileValidationError('资料文件不能为空');
  }
  if (input.size > MAX_KNOWLEDGE_FILE_SIZE || input.data.byteLength > MAX_KNOWLEDGE_FILE_SIZE) {
    throw new KnowledgeFileValidationError('单个资料不能超过 50 MB', 413);
  }

  const { name, extension } = validateKnowledgeFileName(input.name);
  const rule = FILE_RULES[extension];
  if (/\.(exe|dll|bat|cmd|com|msi|ps1|scr)\./i.test(name)) {
    throw new KnowledgeFileValidationError('资料名称包含不安全的可执行文件扩展名');
  }

  const declaredMimeType = (input.mimeType || '').split(';', 1)[0].trim().toLowerCase();
  if (EXECUTABLE_MIME_TYPES.has(declaredMimeType)) {
    throw new KnowledgeFileValidationError('检测到不安全的可执行文件类型');
  }
  if (!GENERIC_MIME_TYPES.has(declaredMimeType) && !rule.mimeTypes.includes(declaredMimeType)) {
    throw new KnowledgeFileValidationError('文件扩展名与内容类型不匹配');
  }
  if (!hasValidSignature(input.data, rule.signature)) {
    throw new KnowledgeFileValidationError('文件内容与扩展名不匹配或文件已损坏');
  }

  return {
    name,
    extension,
    mimeType: GENERIC_MIME_TYPES.has(declaredMimeType) ? rule.fallbackMimeType : declaredMimeType,
  };
}

const OFFICE_CONTAINER_ROOTS: Partial<Record<SupportedExtension, string>> = {
  '.docx': 'word/',
  '.pptx': 'ppt/',
  '.xlsx': 'xl/',
};

export async function validateKnowledgeContainer(
  extension: SupportedExtension,
  data: Buffer,
): Promise<void> {
  const expectedRoot = OFFICE_CONTAINER_ROOTS[extension];
  if (!expectedRoot) return;
  try {
    const archive = await JSZip.loadAsync(data);
    const entries = Object.keys(archive.files);
    if (
      !archive.file('[Content_Types].xml') ||
      !entries.some((entry) => entry.startsWith(expectedRoot))
    ) {
      throw new Error('Missing required Office package entries');
    }
  } catch {
    throw new KnowledgeFileValidationError('Office 文件结构无效或文件已损坏');
  }
}

export function parseKnowledgeTags(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((tag): tag is string => typeof tag === 'string');
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((tag): tag is string => typeof tag === 'string');
    }
  } catch {
    // Accept a simple comma-separated form value as well.
  }
  return value.split(',').map((tag) => tag.trim());
}
