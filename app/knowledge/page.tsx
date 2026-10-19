'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Archive,
  Clock3,
  Database,
  Download,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  FolderPlus,
  ChevronRight,
  HardDrive,
  LoaderCircle,
  Pencil,
  Presentation,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  KNOWLEDGE_FILE_ACCEPT,
  MAX_KNOWLEDGE_FILE_SIZE,
  type KnowledgeBaseStats,
  type KnowledgeFileRecord,
  type KnowledgeFolderRecord,
} from '@/lib/knowledge-base/types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type FileCategory = 'all' | 'document' | 'presentation' | 'spreadsheet' | 'image' | 'archive';
type SortMode = 'updated' | 'name' | 'size';

const CATEGORY_OPTIONS: Array<{ id: FileCategory; label: string }> = [
  { id: 'all', label: '全部资料' },
  { id: 'document', label: '文档' },
  { id: 'presentation', label: '演示文稿' },
  { id: 'spreadsheet', label: '表格' },
  { id: 'image', label: '图片' },
  { id: 'archive', label: '压缩包' },
];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

function formatDate(value?: string) {
  if (!value) return '暂无记录';
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function getCategory(extension: string): FileCategory {
  if (['.ppt', '.pptx'].includes(extension)) return 'presentation';
  if (['.xls', '.xlsx', '.csv'].includes(extension)) return 'spreadsheet';
  if (['.png', '.jpg', '.jpeg', '.webp'].includes(extension)) return 'image';
  if (extension === '.zip') return 'archive';
  return 'document';
}

function FileTypeIcon({ extension }: { extension: string }) {
  const category = getCategory(extension);
  const classes =
    category === 'presentation'
      ? 'border-violet-200/20 bg-violet-300/10 text-violet-200'
      : category === 'spreadsheet'
        ? 'border-emerald-200/20 bg-emerald-300/10 text-emerald-200'
        : category === 'image'
          ? 'border-amber-200/20 bg-amber-300/10 text-amber-100'
          : category === 'archive'
            ? 'border-fuchsia-200/20 bg-fuchsia-300/10 text-fuchsia-200'
            : 'border-cyan-200/20 bg-cyan-300/10 text-cyan-100';
  const Icon =
    category === 'presentation'
      ? Presentation
      : category === 'spreadsheet'
        ? FileSpreadsheet
        : category === 'image'
          ? FileImage
          : category === 'archive'
            ? FileArchive
            : FileText;

  return (
    <span
      className={cn('flex size-11 shrink-0 items-center justify-center rounded-xl border', classes)}
    >
      <Icon className="size-5" />
    </span>
  );
}

interface ListResponse {
  success: boolean;
  files?: KnowledgeFileRecord[];
  folders?: KnowledgeFolderRecord[];
  stats?: KnowledgeBaseStats;
  error?: string;
}

export default function KnowledgeBasePage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const requestSequence = useRef(0);
  const reduceMotion = useReducedMotion();
  const [files, setFiles] = useState<KnowledgeFileRecord[]>([]);
  const [folders, setFolders] = useState<KnowledgeFolderRecord[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [editFolderId, setEditFolderId] = useState<string | null>(null);
  const [stats, setStats] = useState<KnowledgeBaseStats>({ count: 0, totalSize: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>();
  const [operationError, setOperationError] = useState<string>();
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [dragging, setDragging] = useState(false);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [category, setCategory] = useState<FileCategory>('all');
  const [sortMode, setSortMode] = useState<SortMode>('updated');
  const [editing, setEditing] = useState<KnowledgeFileRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTags, setEditTags] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<KnowledgeFileRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadFiles = useCallback(async (showSpinner = false) => {
    const requestId = ++requestSequence.current;
    if (showSpinner) setRefreshing(true);
    try {
      setLoadError(undefined);
      const response = await fetch('/api/knowledge-base', { cache: 'no-store' });
      const result = (await response.json()) as ListResponse;
      if (!response.ok || !result.success || !result.files || !result.stats) {
        throw new Error(result.error || '读取知识库失败');
      }
      if (requestId === requestSequence.current) {
        setFiles(result.files);
        setFolders(result.folders || []);
        setStats(result.stats);
      }
    } catch (reason) {
      if (requestId === requestSequence.current) {
        setLoadError(reason instanceof Error ? reason.message : '读取知识库失败');
      }
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const visibleFiles = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase();
    const result = files.filter((file) => {
      if (activeFolderId && file.folderId !== activeFolderId) return false;
      if (category !== 'all' && getCategory(file.extension) !== category) return false;
      if (!query) return true;
      return (
        file.name.toLowerCase().includes(query) ||
        file.description.toLowerCase().includes(query) ||
        file.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    });
    return result.sort((a, b) => {
      if (sortMode === 'name') return a.name.localeCompare(b.name, 'zh-CN');
      if (sortMode === 'size') return b.size - a.size;
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });
  }, [activeFolderId, category, deferredSearch, files, sortMode]);

  const folderNames = useMemo(
    () => new Map(folders.map((folder) => [folder.id, folder.name])),
    [folders],
  );

  const uploadFiles = async (selected: File[]) => {
    if (!selected.length || uploading) return;
    setUploading(true);
    setOperationError(undefined);
    let successCount = 0;
    const failures: string[] = [];

    for (let index = 0; index < selected.length; index += 1) {
      const file = selected[index];
      setUploadStatus(`正在保存 ${index + 1}/${selected.length}：${file.name}`);
      if (file.size > MAX_KNOWLEDGE_FILE_SIZE) {
        failures.push(`${file.name}：超过 50 MB`);
        continue;
      }
      try {
        const formData = new FormData();
        formData.append('file', file);
        if (activeFolderId) formData.append('folderId', activeFolderId);
        const response = await fetch('/api/knowledge-base', { method: 'POST', body: formData });
        const result = (await response.json()) as { success: boolean; error?: string };
        if (!response.ok || !result.success) throw new Error(result.error || '上传失败');
        successCount += 1;
      } catch (reason) {
        failures.push(`${file.name}：${reason instanceof Error ? reason.message : '上传失败'}`);
      }
    }

    await loadFiles();
    setUploading(false);
    setUploadStatus('');
    if (successCount) toast.success(`已保存 ${successCount} 份资料`);
    if (failures.length) {
      const message = failures.slice(0, 3).join('；');
      setOperationError(message);
      toast.error(`${failures.length} 份资料未能保存`);
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  const openEditor = (file: KnowledgeFileRecord) => {
    setEditing(file);
    setEditName(file.name.slice(0, -file.extension.length));
    setEditDescription(file.description);
    setEditTags(file.tags.join(', '));
    setEditFolderId(file.folderId);
  };

  const saveEdit = async () => {
    if (!editing || savingEdit) return;
    setSavingEdit(true);
    try {
      const response = await fetch(`/api/knowledge-base/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${editName.trim()}${editing.extension}`,
          description: editDescription,
          tags: editTags
            .split(/[,，]/)
            .map((tag) => tag.trim())
            .filter(Boolean),
          folderId: editFolderId,
        }),
      });
      const result = (await response.json()) as {
        success: boolean;
        file?: KnowledgeFileRecord;
        error?: string;
      };
      if (!response.ok || !result.success || !result.file) {
        throw new Error(result.error || '更新资料失败');
      }
      setFiles((current) =>
        current.map((file) => (file.id === result.file?.id ? result.file : file)),
      );
      setEditing(null);
      toast.success('资料信息已更新');
      await loadFiles();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '更新资料失败');
    } finally {
      setSavingEdit(false);
    }
  };

  const createFolder = async () => {
    if (!folderName.trim() || creatingFolder) return;
    setCreatingFolder(true);
    try {
      const response = await fetch('/api/knowledge-base/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: folderName }),
      });
      const result = (await response.json()) as {
        success: boolean;
        folder?: KnowledgeFolderRecord;
        error?: string;
      };
      if (!response.ok || !result.success || !result.folder)
        throw new Error(result.error || '创建文件夹失败');
      setFolders((current) => [...current, result.folder!]);
      setActiveFolderId(result.folder.id);
      setFolderDialogOpen(false);
      setFolderName('');
      toast.success(`已创建文件夹 ${result.folder.name}`);
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '创建文件夹失败');
    } finally {
      setCreatingFolder(false);
    }
  };

  const activeFolder = folders.find((folder) => folder.id === activeFolderId);

  const deleteFile = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/knowledge-base/${pendingDelete.id}`, {
        method: 'DELETE',
      });
      const result = (await response.json()) as { success: boolean; error?: string };
      if (!response.ok || !result.success) throw new Error(result.error || '删除资料失败');
      toast.success(`已删除 ${pendingDelete.name}`);
      setPendingDelete(null);
      await loadFiles();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '删除资料失败');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#050914] text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_18%_8%,rgba(34,211,238,.14),transparent_28%),radial-gradient(circle_at_82%_18%,rgba(139,92,246,.13),transparent_32%),linear-gradient(180deg,#07101f_0%,#050914_72%)]" />
      <div className="pointer-events-none fixed inset-0 stellar-starfield stellar-starfield-mid opacity-60" />

      <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-5 border-b border-cyan-100/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-cyan-200/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/60"
              aria-label="返回首页"
            >
              <ArrowLeft className="size-4" />
            </button>
            <div>
              <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-white sm:text-2xl">
                <Database className="size-6 text-cyan-300" />
                星核知识库
              </h1>
              <p className="mt-1 text-xs leading-5 text-slate-400 sm:text-sm">
                将课程资料沉淀为可持续管理的本地知识资产
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFolderDialogOpen(true)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-cyan-200/25 bg-cyan-300/10 px-4 text-sm font-medium text-cyan-100 transition hover:bg-cyan-300/15"
            >
              <FolderPlus className="size-4" />
              新建文件夹
            </button>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-cyan-400 px-5 text-sm font-semibold text-slate-950 shadow-[0_0_28px_rgba(34,211,238,.2)] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-100"
            >
              {uploading ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <UploadCloud className="size-4" />
              )}
              {uploading ? '正在保存' : '上传资料'}
            </button>
          </div>
        </header>

        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-7 grid gap-4 lg:grid-cols-[1.45fr_.55fr]"
        >
          <label
            className={cn(
              'group relative flex min-h-48 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[28px] border border-dashed px-6 py-8 text-center transition focus-within:ring-2 focus-within:ring-cyan-200/60',
              dragging
                ? 'border-cyan-200/65 bg-cyan-300/[0.1] shadow-[0_0_50px_rgba(34,211,238,.12)]'
                : uploading
                  ? 'cursor-not-allowed border-cyan-100/10 bg-white/[0.025] opacity-70'
                  : 'border-cyan-100/20 bg-white/[0.035] hover:border-cyan-200/40 hover:bg-white/[0.055]',
            )}
            onDragEnter={(event) => {
              event.preventDefault();
              if (uploading) return;
              setDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              if (event.currentTarget === event.target) setDragging(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              if (uploading) return;
              void uploadFiles(Array.from(event.dataTransfer.files));
            }}
          >
            <input
              ref={inputRef}
              type="file"
              multiple
              disabled={uploading}
              accept={KNOWLEDGE_FILE_ACCEPT}
              className="sr-only"
              aria-label="选择要上传到星核知识库的资料"
              onChange={(event) => void uploadFiles(Array.from(event.target.files || []))}
            />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,.09),transparent_45%)] opacity-0 transition group-hover:opacity-100" />
            <span className="relative flex size-14 items-center justify-center rounded-2xl border border-cyan-100/15 bg-cyan-300/[0.08] text-cyan-200 shadow-[0_0_28px_rgba(34,211,238,.1)]">
              {uploading ? (
                <LoaderCircle className="size-6 animate-spin" />
              ) : (
                <UploadCloud className="size-6" />
              )}
            </span>
            <h2 className="relative mt-4 text-base font-semibold text-white">
              {dragging ? '松开即可保存到知识库' : '拖拽资料到这里，或点击选择文件'}
            </h2>
            <p className="relative mt-2 max-w-xl text-xs leading-5 text-slate-400">
              支持 PDF、Office、文本、表格、图片与 ZIP；单个文件最大 50 MB，可一次选择多份资料。
            </p>
            {uploadStatus && (
              <p
                className="relative mt-3 text-xs font-medium text-cyan-200"
                role="status"
                aria-live="polite"
              >
                {uploadStatus}
              </p>
            )}
          </label>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <span className="flex size-9 items-center justify-center rounded-xl bg-violet-300/10 text-violet-200">
                  <Archive className="size-4" />
                </span>
                <Sparkles className="size-4 text-cyan-200/55" />
              </div>
              <p className="mt-4 text-2xl font-semibold tabular-nums text-white">{stats.count}</p>
              <p className="mt-1 text-xs text-slate-400">已保存资料</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <span className="flex size-9 items-center justify-center rounded-xl bg-cyan-300/10 text-cyan-200">
                  <HardDrive className="size-4" />
                </span>
                <ShieldCheck className="size-4 text-emerald-200/55" />
              </div>
              <p className="mt-4 text-2xl font-semibold tabular-nums text-white">
                {formatBytes(stats.totalSize)}
              </p>
              <p className="mt-1 text-xs text-slate-400">本地占用空间</p>
            </div>
          </div>
        </motion.section>

        <section
          className="mt-7"
          aria-labelledby="knowledge-files-heading"
          aria-busy={loading || refreshing}
        >
          <div className="flex flex-col gap-4 rounded-2xl border border-cyan-100/12 bg-slate-950/45 p-4 backdrop-blur-xl sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-cyan-200/65">
                  Knowledge constellation
                </p>
                <h2 id="knowledge-files-heading" className="mt-1 text-lg font-semibold text-white">
                  {activeFolder?.name || '所有资料'}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  最近更新：{formatDate(stats.lastUpdatedAt)}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="relative block min-w-0 sm:w-72">
                  <span className="sr-only">搜索资料</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="搜索名称、说明或标签"
                    className="h-10 w-full rounded-full border border-white/10 bg-white/[0.04] pl-9 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-200/40 focus:ring-2 focus:ring-cyan-300/10"
                  />
                </label>
                <label className="block">
                  <span className="sr-only">资料排序方式</span>
                  <select
                    value={sortMode}
                    onChange={(event) => setSortMode(event.target.value as SortMode)}
                    className="h-10 w-full rounded-full border border-white/10 bg-[#0a1220] px-4 text-sm text-slate-200 outline-none focus:border-cyan-200/40 sm:w-32"
                  >
                    <option value="updated">最近更新</option>
                    <option value="name">按名称</option>
                    <option value="size">按大小</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => void loadFiles(true)}
                  disabled={refreshing}
                  className="flex size-10 shrink-0 items-center justify-center self-end rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-cyan-200/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/55"
                  aria-label="刷新资料列表"
                >
                  <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1 text-xs text-slate-400" aria-label="当前位置">
              <button
                type="button"
                onClick={() => setActiveFolderId(null)}
                className="rounded px-2 py-1 hover:bg-white/[0.06] hover:text-cyan-100"
              >
                所有资料
              </button>
              {activeFolder && (
                <>
                  <ChevronRight className="size-3.5" />
                  <span className="px-2 py-1 text-white">{activeFolder.name}</span>
                </>
              )}
            </div>

            {!activeFolderId && folders.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {folders.map((folder) => {
                  const count = files.filter((file) => file.folderId === folder.id).length;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setActiveFolderId(folder.id)}
                      className="group flex items-center gap-3 rounded-2xl border border-white/9 bg-white/[0.03] p-4 text-left transition hover:border-cyan-200/25 hover:bg-cyan-300/[0.06]"
                    >
                      <span className="flex size-11 items-center justify-center rounded-xl border border-amber-200/15 bg-amber-300/10 text-amber-200">
                        <FolderOpen className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-white">
                          {folder.name}
                        </span>
                        <span className="mt-1 block text-[11px] text-slate-500">
                          {count} 份资料
                        </span>
                      </span>
                      <ChevronRight className="size-4 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-cyan-200" />
                    </button>
                  );
                })}
              </div>
            )}

            <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="资料类型筛选">
              {CATEGORY_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.id}
                  onClick={() => setCategory(option.id)}
                  aria-pressed={category === option.id}
                  className={cn(
                    'shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/55',
                    category === option.id
                      ? 'border-cyan-200/40 bg-cyan-300/12 text-cyan-100'
                      : 'border-white/8 bg-white/[0.025] text-slate-400 hover:border-white/15 hover:text-slate-200',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </nav>

            {operationError && (
              <div
                className="rounded-xl border border-rose-300/20 bg-rose-300/[0.07] px-4 py-3 text-sm text-rose-100"
                role="alert"
              >
                {operationError}
              </div>
            )}
            {loadError && files.length > 0 && (
              <div
                className="rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-4 py-3 text-sm text-amber-100"
                role="alert"
              >
                列表刷新失败，当前显示上一次成功读取的资料：{loadError}
              </div>
            )}

            {loading ? (
              <div
                className="flex min-h-64 items-center justify-center text-sm text-slate-400"
                role="status"
              >
                <LoaderCircle className="mr-2 size-4 animate-spin text-cyan-300" />
                正在读取本地资料库
              </div>
            ) : loadError && files.length === 0 ? (
              <div
                className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-rose-200/15 bg-rose-300/[0.04] px-6 text-center"
                role="alert"
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-300/10 text-rose-200">
                  <RefreshCw className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-white">暂时无法读取知识库</h3>
                <p className="mt-2 max-w-md text-xs leading-5 text-slate-400">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void loadFiles(true)}
                  className="mt-5 inline-flex h-9 items-center gap-2 rounded-full border border-rose-200/25 bg-rose-300/10 px-4 text-xs text-rose-100 transition hover:bg-rose-300/15"
                >
                  <RefreshCw className="size-3.5" />
                  重新读取
                </button>
              </div>
            ) : visibleFiles.length === 0 && !search && category === 'all' ? (
              <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 text-center">
                <span className="flex size-14 items-center justify-center rounded-2xl border border-cyan-100/15 bg-cyan-300/[0.07] text-cyan-200">
                  <FolderOpen className="size-6" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-white">
                  {activeFolder ? '这个文件夹还是空的' : '知识库还是空的'}
                </h3>
                <p className="mt-2 max-w-md text-xs leading-5 text-slate-400">
                  {activeFolder
                    ? `上传的资料会自动归入“${activeFolder.name}”。`
                    : '可以先新建科目文件夹，再上传课程讲义、课件、题库或参考资料。'}
                </p>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="mt-5 inline-flex h-9 items-center gap-2 rounded-full border border-cyan-200/30 bg-cyan-300/10 px-4 text-xs font-medium text-cyan-100 transition hover:bg-cyan-300/16"
                >
                  <UploadCloud className="size-3.5" />
                  上传第一份资料
                </button>
              </div>
            ) : visibleFiles.length === 0 ? (
              <div className="flex min-h-48 flex-col items-center justify-center text-center text-sm text-slate-400">
                <Search className="mb-3 size-6 text-slate-600" />
                没有找到匹配的资料
              </div>
            ) : (
              <div className="grid gap-3">
                {visibleFiles.map((file, index) => (
                  <motion.article
                    key={file.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.025, 0.2) }}
                    className="group grid gap-4 rounded-2xl border border-white/9 bg-white/[0.03] p-4 transition hover:border-cyan-100/20 hover:bg-white/[0.045] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <FileTypeIcon extension={file.extension} />
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-medium text-white" title={file.name}>
                          {file.name}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                          <span className="uppercase text-slate-400">
                            {file.extension.slice(1)}
                          </span>
                          <span>{formatBytes(file.size)}</span>
                          {!activeFolderId && file.folderId && (
                            <span className="inline-flex items-center gap-1 text-amber-100/65">
                              <FolderOpen className="size-3" />
                              {folderNames.get(file.folderId) || '已分类'}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <Clock3 className="size-3" />
                            {formatDate(file.updatedAt)}
                          </span>
                        </div>
                        {file.description && (
                          <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-400">
                            {file.description}
                          </p>
                        )}
                        {file.tags.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {file.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-cyan-100/10 bg-cyan-300/[0.06] px-2 py-0.5 text-[10px] text-cyan-100/70"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-1 border-t border-white/7 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                      <a
                        href={`/api/knowledge-base/${file.id}`}
                        download
                        className="inline-flex size-10 items-center justify-center rounded-full text-slate-400 transition hover:bg-cyan-300/10 hover:text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/55"
                        aria-label={`下载 ${file.name}`}
                        title="下载"
                      >
                        <Download className="size-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => openEditor(file)}
                        className="inline-flex size-10 items-center justify-center rounded-full text-slate-400 transition hover:bg-violet-300/10 hover:text-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200/55"
                        aria-label={`编辑 ${file.name}`}
                        title="编辑"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(file)}
                        className="inline-flex size-10 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-300/10 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200/55"
                        aria-label={`删除 ${file.name}`}
                        title="删除"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </motion.article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-xl border border-cyan-100/15 bg-[#081120]/98 text-slate-100 shadow-[0_30px_100px_rgba(0,0,0,.55)]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg text-white">
              <Pencil className="size-4 text-cyan-300" />
              编辑资料信息
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              可修改显示名称、说明与标签；为保证文件类型正确，请保留原扩展名。
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <label className="grid gap-1.5 text-xs text-slate-300">
              资料名称
              <span className="flex h-10 overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] focus-within:border-cyan-200/40 focus-within:ring-2 focus-within:ring-cyan-300/10">
                <input
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  maxLength={160}
                  className="min-w-0 flex-1 bg-transparent px-3 text-sm text-white outline-none"
                />
                <span className="flex items-center border-l border-white/8 bg-white/[0.035] px-3 text-xs text-cyan-100/65">
                  {editing?.extension}
                </span>
              </span>
            </label>
            <label className="grid gap-1.5 text-xs text-slate-300">
              资料说明
              <textarea
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
                maxLength={500}
                rows={4}
                placeholder="补充资料主题、适用课程或使用建议"
                className="resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm leading-5 text-white outline-none placeholder:text-slate-600 focus:border-cyan-200/40 focus:ring-2 focus:ring-cyan-300/10"
              />
            </label>
            <label className="grid gap-1.5 text-xs text-slate-300">
              所属文件夹
              <select
                value={editFolderId || ''}
                onChange={(event) => setEditFolderId(event.target.value || null)}
                className="h-10 rounded-xl border border-white/10 bg-[#0a1220] px-3 text-sm text-white outline-none focus:border-cyan-200/40"
              >
                <option value="">未分类（根目录）</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-xs text-slate-300">
              标签
              <input
                value={editTags}
                onChange={(event) => setEditTags(event.target.value)}
                placeholder="例如：机器学习, 大二, 重点"
                className="h-10 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-200/40 focus:ring-2 focus:ring-cyan-300/10"
              />
              <span className="text-[11px] text-slate-500">使用逗号分隔，最多 8 个标签</span>
            </label>
          </div>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-9 rounded-full border border-white/10 px-4 text-xs text-slate-300 transition hover:bg-white/[0.06]"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => void saveEdit()}
              disabled={savingEdit || !editName.trim()}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-cyan-400 px-4 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-45"
            >
              {savingEdit ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              保存修改
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={folderDialogOpen} onOpenChange={setFolderDialogOpen}>
        <DialogContent className="max-w-md border border-cyan-100/15 bg-[#081120]/98 text-slate-100">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <FolderPlus className="size-5 text-cyan-300" />
              新建科目文件夹
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              例如“机器学习”“高等数学”，之后上传的资料会归入当前文件夹。
            </DialogDescription>
          </DialogHeader>
          <input
            autoFocus
            value={folderName}
            onChange={(event) => setFolderName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void createFolder();
            }}
            maxLength={80}
            placeholder="输入文件夹名称"
            className="h-11 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-200/40"
          />
          <DialogFooter>
            <button
              type="button"
              onClick={() => setFolderDialogOpen(false)}
              className="h-9 rounded-full border border-white/10 px-4 text-xs text-slate-300"
            >
              取消
            </button>
            <button
              type="button"
              disabled={!folderName.trim() || creatingFolder}
              onClick={() => void createFolder()}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-cyan-400 px-4 text-xs font-semibold text-slate-950 disabled:opacity-40"
            >
              {creatingFolder && <LoaderCircle className="size-3.5 animate-spin" />}创建文件夹
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && !deleting && setPendingDelete(null)}
      >
        <AlertDialogContent className="border border-rose-200/15 bg-[#0b1220] text-slate-100 shadow-[0_30px_100px_rgba(0,0,0,.55)]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">确认删除这份资料？</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              “{pendingDelete?.name}”及其本地文件将被永久删除，此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]">
              取消
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={(event) => {
                event.preventDefault();
                void deleteFile();
              }}
              disabled={deleting}
            >
              {deleting ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" />
              )}
              删除资料
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
