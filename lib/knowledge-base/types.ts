export const MAX_KNOWLEDGE_FILE_SIZE = 50 * 1024 * 1024;
export const MAX_KNOWLEDGE_FILES = 1000;
export const MAX_KNOWLEDGE_TOTAL_SIZE = 2 * 1024 * 1024 * 1024;
export const MAX_KNOWLEDGE_FILE_NAME_LENGTH = 180;
export const MAX_KNOWLEDGE_DESCRIPTION_LENGTH = 500;
export const MAX_KNOWLEDGE_TAGS = 8;
export const MAX_KNOWLEDGE_TAG_LENGTH = 24;
export const SUPPORTED_KNOWLEDGE_EXTENSIONS = [
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.xls',
  '.xlsx',
  '.txt',
  '.md',
  '.csv',
  '.json',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.zip',
] as const;
export const KNOWLEDGE_FILE_ACCEPT = SUPPORTED_KNOWLEDGE_EXTENSIONS.join(',');

export interface KnowledgeFileRecord {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  extension: string;
  size: number;
  sha256: string;
  description: string;
  tags: string[];
  folderId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeFolderRecord {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeBaseStats {
  count: number;
  totalSize: number;
  lastUpdatedAt?: string;
}

export interface KnowledgeBaseListPayload {
  files: KnowledgeFileRecord[];
  folders: KnowledgeFolderRecord[];
  stats: KnowledgeBaseStats;
}

export interface UpdateKnowledgeFileInput {
  name?: string;
  description?: string;
  tags?: string[];
  folderId?: string | null;
}
