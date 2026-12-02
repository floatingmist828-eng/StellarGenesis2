'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUp,
  BrainCircuit,
  Loader2,
  Copy,
  Database,
  ListChecks,
  Pencil,
  Trash2,
  Settings,
  Upload,
  Sparkles,
  Atom,
  Presentation,
  Workflow,
  History,
  Telescope,
  type LucideIcon,
} from 'lucide-react';
import { useI18n } from '@/lib/hooks/use-i18n';
import { createLogger } from '@/lib/logger';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SettingsDialog } from '@/components/settings';
import { GenerationToolbar } from '@/components/generation/generation-toolbar';
import { nanoid } from 'nanoid';
import { storePdfBlob } from '@/lib/utils/image-storage';
import { normalizeDocumentMimeType } from '@/lib/document/mime';
import type { UserRequirements } from '@/lib/types/generation';
import { useSettingsStore } from '@/lib/store/settings';
import { hasUsableLLMProvider } from '@/lib/store/settings-validation';
import { useUserProfileStore } from '@/lib/store/user-profile';
import {
  LearnerProfileInsights,
  LearningAssuranceStatus,
} from '@/components/profile/learner-profile-insights';
import {
  buildLearnerProfileSnapshotFromBehavior,
  createLearnerBehaviorEventFromGeneration,
  formatLearnerProfileForPrompt,
} from '@/lib/profile/learner-profile';
import { resolveLearnerBehaviorKey, useLearnerBehaviorStore } from '@/lib/store/learner-behavior';
import {
  StageListItem,
  listStages,
  deleteStageData,
  renameStage,
  getFirstSlideByStages,
  revokeThumbnailSlideMediaUrls,
} from '@/lib/utils/stage-storage';
import { SlideThumbnail } from '@/components/slide-renderer/SlideThumbnail';
import type { Slide } from '@stellargenesis/dsl';
import { useMediaGenerationStore } from '@/lib/store/media-generation';
import { toast } from 'sonner';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useDraftCache } from '@/lib/hooks/use-draft-cache';
import { SpeechButton } from '@/components/audio/speech-button';
import { useImportClassroom } from '@/lib/import/use-import-classroom';
import { shouldShowVocationalTestUi } from '@/lib/config/feature-flags';
import { useImportPptx } from '@/lib/import/use-import-pptx';
import { getCurrentModelConfig } from '@/lib/utils/model-config';
import { mergeReadingShelf, type ReadingRecommendation } from '@/lib/extension-reading/types';
import { WelcomeGate } from '@/components/welcome-gate';

const log = createLogger('Home');

const WEB_SEARCH_STORAGE_KEY = 'webSearchEnabled';
const INTERACTIVE_MODE_STORAGE_KEY = 'interactiveModeEnabled';

// PPTX import is still scaffolding: `useImportPptx` has no `onImported` consumer
// yet, so the flow only logs the parsed slides. Hide the entry point behind a
// flag until it's wired end-to-end, so the UI doesn't expose a no-op button.
// Enable with NEXT_PUBLIC_ENABLE_PPTX_IMPORT=true.
const PPTX_IMPORT_ENABLED = process.env.NEXT_PUBLIC_ENABLE_PPTX_IMPORT === 'true';

interface FormState {
  pdfFile: File | null;
  requirement: string;
  webSearch: boolean;
  interactiveMode: boolean;
  vocationalTestMode: boolean;
}

const initialFormState: FormState = {
  pdfFile: null,
  requirement: '',
  webSearch: false,
  interactiveMode: false,
  vocationalTestMode: false,
};

type StellarModule = {
  id: string;
  name: string;
  eyebrow: string;
  description: string;
  Icon: LucideIcon;
  accent: string;
  glow: string;
};

const STELLAR_MODULES: StellarModule[] = [
  {
    id: 'profile',
    name: '星图画像',
    eyebrow: '动态学习画像',
    description: '通过对话自主构建并持续更新学习画像。',
    Icon: BrainCircuit,
    accent: 'border-cyan-200/35 bg-cyan-300/10 text-cyan-50',
    glow: 'shadow-[0_0_34px_rgba(34,211,238,0.18)]',
  },
  {
    id: 'knowledge',
    name: '星核知识库',
    eyebrow: '本地资料中枢',
    description: '上传、保存并持续管理课程讲义、课件与参考资料。',
    Icon: Database,
    accent: 'border-sky-200/35 bg-sky-300/10 text-sky-50',
    glow: 'shadow-[0_0_34px_rgba(56,189,248,0.18)]',
  },
  {
    id: 'workshop',
    name: '星匠工坊',
    eyebrow: '多模态资源生产',
    description: '生成教学视频、动画、脚本与代码实操案例。',
    Icon: Workflow,
    accent: 'border-violet-200/35 bg-violet-300/10 text-violet-50',
    glow: 'shadow-[0_0_34px_rgba(167,139,250,0.2)]',
  },
  {
    id: 'assessment',
    name: '星测检验',
    eyebrow: '分层练习测评',
    description: '生成不同类型、不同难度的练习题与解析反馈。',
    Icon: ListChecks,
    accent: 'border-emerald-200/35 bg-emerald-300/10 text-emerald-50',
    glow: 'shadow-[0_0_34px_rgba(52,211,153,0.18)]',
  },
  {
    id: 'extension',
    name: '星拓升华',
    eyebrow: '拓展阅读推荐',
    description: '结合当前画像与课程进度推荐拓展阅读材料。',
    Icon: Telescope,
    accent: 'border-amber-200/35 bg-amber-300/10 text-amber-50',
    glow: 'shadow-[0_0_34px_rgba(251,191,36,0.18)]',
  },
];

const STELLAR_POSITIONS = [
  { left: '50%', top: '8%' },
  { left: '87%', top: '37%' },
  { left: '73%', top: '83%' },
  { left: '27%', top: '83%' },
  { left: '13%', top: '37%' },
] as const;

function HomePage() {
  const { t } = useI18n();
  const router = useRouter();
  const showVocationalTestUi = shouldShowVocationalTestUi();
  const [form, setForm] = useState<FormState>(initialFormState);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<
    import('@/lib/types/settings').SettingsSection | undefined
  >(undefined);

  // Draft cache for requirement text
  const { cachedValue: cachedRequirement, updateCache: updateRequirementCache } =
    useDraftCache<string>({ key: 'requirementDraft' });

  // A usable LLM provider exists ⇒ a concrete model is always selected (#580
  // invariant). Gate generation on this single condition (state A vs B)
  // instead of inspecting modelId directly.
  const providersConfig = useSettingsStore((s) => s.providersConfig);
  const hasUsableProvider = hasUsableLLMProvider(providersConfig);
  // Hydrate client-only state after mount (avoids SSR mismatch)
  /* eslint-disable react-hooks/set-state-in-effect -- Hydration from localStorage must happen in effect */
  useEffect(() => {
    try {
      const savedWebSearch = localStorage.getItem(WEB_SEARCH_STORAGE_KEY);
      const savedInteractiveMode = localStorage.getItem(INTERACTIVE_MODE_STORAGE_KEY);
      const updates: Partial<FormState> = {};
      if (savedWebSearch === 'true') updates.webSearch = true;
      if (savedInteractiveMode === 'true') updates.interactiveMode = true;
      if (Object.keys(updates).length > 0) {
        setForm((prev) => ({ ...prev, ...updates }));
      }
    } catch {
      /* localStorage unavailable */
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Restore requirement draft from localStorage on mount. The previous derived-state
  // pattern initialised `prev` from the cached value itself, so on the first client
  // render the comparison was always equal and the restore never fired. Use an effect
  // so the cache is hydrated into the form once we know the live requirement is empty.
  const draftRestoredRef = useRef(false);
  /* eslint-disable react-hooks/set-state-in-effect -- Hydration from localStorage must happen in effect */
  useEffect(() => {
    if (draftRestoredRef.current) return;
    if (!cachedRequirement) return;
    draftRestoredRef.current = true;
    setForm((prev) => (prev.requirement ? prev : { ...prev, requirement: cachedRequirement }));
  }, [cachedRequirement]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const [error, setError] = useState<string | null>(null);
  // True between the generate click and navigation: blocks double submits and
  // gives immediate feedback on slow devices / networks.
  const [launching, setLaunching] = useState(false);
  const [classrooms, setClassrooms] = useState<StageListItem[]>([]);
  const [thumbnails, setThumbnails] = useState<Record<string, Slide>>({});
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const thumbnailsRef = useRef<Record<string, Slide>>({});

  const replaceThumbnails = (slides: Record<string, Slide>) => {
    const previous = thumbnailsRef.current;
    thumbnailsRef.current = slides;
    setThumbnails(slides);
    window.setTimeout(() => revokeThumbnailSlideMediaUrls(previous), 0);
  };

  const loadClassrooms = async () => {
    try {
      const list = await listStages();
      setClassrooms(list);
      // Load first slide thumbnails
      if (list.length > 0) {
        const slides = await getFirstSlideByStages(list.map((c) => c.id));
        replaceThumbnails(slides);
      } else {
        replaceThumbnails({});
      }
    } catch (err) {
      log.error('Failed to load classrooms:', err);
    }
  };

  const { importing, fileInputRef, triggerFileSelect, handleFileChange } = useImportClassroom(
    () => {
      loadClassrooms();
    },
  );

  const {
    importing: pptxImporting,
    fileInputRef: pptxFileInputRef,
    triggerFileSelect: triggerPptxFileSelect,
    handleFileChange: handlePptxFileChange,
  } = useImportPptx();

  useEffect(() => {
    // Clear stale media store to prevent cross-course thumbnail contamination.
    // The store may hold tasks from a previously visited classroom whose elementIds
    // (gen_img_1, etc.) collide with other courses' placeholders.
    useMediaGenerationStore.getState().revokeObjectUrls();
    useMediaGenerationStore.setState({ tasks: {} });

    // eslint-disable-next-line react-hooks/set-state-in-effect -- Store hydration on mount
    loadClassrooms();

    return () => {
      revokeThumbnailSlideMediaUrls(thumbnailsRef.current);
      thumbnailsRef.current = {};
    };
  }, []);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPendingDeleteId(id);
  };

  const confirmDelete = async (id: string) => {
    setPendingDeleteId(null);
    try {
      await deleteStageData(id);
      await loadClassrooms();
    } catch (err) {
      log.error('Failed to delete classroom:', err);
      toast.error('Failed to delete classroom');
    }
  };

  const handleRename = async (id: string, newName: string) => {
    try {
      await renameStage(id, newName);
      setClassrooms((prev) => prev.map((c) => (c.id === id ? { ...c, name: newName } : c)));
    } catch (err) {
      log.error('Failed to rename classroom:', err);
      toast.error(t('classroom.renameFailed'));
    }
  };

  const updateForm = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    try {
      if (field === 'webSearch') localStorage.setItem(WEB_SEARCH_STORAGE_KEY, String(value));
      if (field === 'interactiveMode')
        localStorage.setItem(INTERACTIVE_MODE_STORAGE_KEY, String(value));
      if (field === 'requirement') updateRequirementCache(value as string);
    } catch {
      /* ignore */
    }
  };

  const handleGenerate = async () => {
    // No model/provider guard here: generation is gated by `canGenerate`
    // (requires a usable provider), and under the #580 invariant a usable
    // provider always has a concrete model. State A (no usable provider)
    // surfaces through the toolbar's single Configure-Provider affordance.
    if (launching) return;
    if (!form.requirement.trim()) {
      setError(t('upload.requirementRequired'));
      return;
    }

    setError(null);
    setLaunching(true);

    try {
      const userProfile = useUserProfileStore.getState();
      const behaviorStore = useLearnerBehaviorStore.getState();
      const learnerKey = resolveLearnerBehaviorKey(userProfile);
      const behaviorStats = behaviorStore.getStats(learnerKey);
      const learnerProfile =
        behaviorStats.totalGenerations > 0
          ? buildLearnerProfileSnapshotFromBehavior(behaviorStats)
          : undefined;
      const requirements: UserRequirements = {
        requirement: form.requirement,
        userNickname: userProfile.nickname || undefined,
        userBio: userProfile.bio || undefined,
        learnerProfile: learnerProfile ? formatLearnerProfileForPrompt(learnerProfile) : undefined,
        webSearch: form.webSearch || undefined,
        interactiveMode: form.vocationalTestMode ? true : form.interactiveMode,
        ...(form.vocationalTestMode ? { taskEngineMode: true } : {}),
      };

      let pdfStorageKey: string | undefined;
      let pdfFileName: string | undefined;
      let documentMimeType: string | undefined;
      let pdfProviderId: string | undefined;
      let pdfProviderConfig: { apiKey?: string; baseUrl?: string } | undefined;

      if (form.pdfFile) {
        pdfStorageKey = await storePdfBlob(form.pdfFile);
        pdfFileName = form.pdfFile.name;
        documentMimeType = normalizeDocumentMimeType({
          mimeType: form.pdfFile.type,
          fileName: form.pdfFile.name,
        });

        const settings = useSettingsStore.getState();
        pdfProviderId = settings.pdfProviderId;
        const providerCfg = settings.pdfProvidersConfig?.[settings.pdfProviderId];
        if (providerCfg) {
          pdfProviderConfig = {
            apiKey: providerCfg.apiKey,
            baseUrl: providerCfg.baseUrl,
          };
        }
      }

      const sessionState = {
        sessionId: nanoid(),
        requirements,
        pdfText: '',
        pdfImages: [],
        imageStorageIds: [],
        pdfStorageKey,
        pdfFileName,
        documentMimeType,
        pdfProviderId,
        pdfProviderConfig,
        sceneOutlines: null,
        currentStep: 'generating' as const,
      };
      sessionStorage.setItem('generationSession', JSON.stringify(sessionState));
      // Reading recommendations are a side feature: fetch them in the background
      // instead of blocking navigation on a full LLM round-trip (that used to
      // leave the button unresponsive for ~20-30s). Client-side navigation keeps
      // this request alive, and the shelf is merged whenever it lands.
      const recommendationTopic = form.requirement;
      void (async () => {
        try {
          const config = getCurrentModelConfig();
          const recommendationResponse = await fetch('/api/generate/reading-recommendations', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-model': config.modelString,
              'x-api-key': config.apiKey,
              'x-base-url': config.baseUrl,
              'x-provider-type': config.providerType || '',
            },
            body: JSON.stringify({
              topic: recommendationTopic,
              learnerProfile: requirements.learnerProfile,
              thinkingConfig: config.thinkingConfig,
            }),
          });
          const recommendationResult = (await recommendationResponse.json()) as {
            success: boolean;
            recommendations?: ReadingRecommendation[];
          };
          if (
            recommendationResponse.ok &&
            recommendationResult.success &&
            recommendationResult.recommendations
          )
            mergeReadingShelf(recommendationResult.recommendations);
        } catch (recommendationError) {
          log.warn('Automatic reading recommendation skipped:', recommendationError);
        }
      })();
      behaviorStore.recordGeneration(
        learnerKey,
        createLearnerBehaviorEventFromGeneration({
          requirement: form.requirement,
          webSearch: form.webSearch,
          interactiveMode: form.vocationalTestMode ? true : form.interactiveMode,
          taskEngineMode: form.vocationalTestMode,
          documentUploaded: Boolean(form.pdfFile),
        }),
      );

      router.push('/generation-preview');
    } catch (err) {
      log.error('Error preparing generation:', err);
      setError(err instanceof Error ? err.message : t('upload.generateFailed'));
      setLaunching(false);
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return t('classroom.today');
    if (diffDays === 1) return t('classroom.yesterday');
    if (diffDays < 7) return `${diffDays} ${t('classroom.daysAgo')}`;
    return date.toLocaleDateString();
  };

  const canGenerate = !!form.requirement.trim() && hasUsableProvider;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (canGenerate) handleGenerate();
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#070a16] text-slate-100 flex flex-col items-center p-4 pt-16 md:p-8 md:pt-16">
      <input
        ref={fileInputRef}
        type="file"
        accept=".zip"
        onChange={handleFileChange}
        className="hidden"
      />
      {PPTX_IMPORT_ENABLED && (
        <input
          ref={pptxFileInputRef}
          type="file"
          accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          onChange={handlePptxFileChange}
          className="hidden"
        />
      )}
      {/* ═══ Top-right pill (unchanged) ═══ */}
      <div className="fixed top-4 right-4 z-50 flex items-center gap-1 bg-white/60 dark:bg-gray-800/60 backdrop-blur-md px-2 py-1.5 rounded-full border border-gray-100/50 dark:border-gray-700/50 shadow-sm">
        {/* Settings Button */}
        <div className="relative">
          <button
            onClick={() => setSettingsOpen(true)}
            aria-label="设置"
            className="flex size-11 sm:size-8 items-center justify-center rounded-full text-gray-400 dark:text-gray-500 hover:bg-white dark:hover:bg-gray-700 hover:text-gray-800 dark:hover:text-gray-200 hover:shadow-sm transition-all group"
          >
            <Settings className="w-4 h-4 group-hover:rotate-90 transition-transform duration-500" />
          </button>
        </div>
      </div>
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={(open) => {
          setSettingsOpen(open);
          if (!open) setSettingsSection(undefined);
        }}
        initialSection={settingsSection}
      />

      {/* ═══ Background Decor ═══ */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="stellar-starfield stellar-starfield-far absolute inset-[-8%]" />
        <div className="stellar-starfield stellar-starfield-mid absolute inset-[-6%]" />
        <div className="stellar-starfield stellar-starfield-near absolute inset-[-4%]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(14,165,233,0.12),transparent_46%),linear-gradient(180deg,transparent_38%,rgba(15,23,42,0.86))]" />
        <div className="absolute inset-x-0 top-24 h-px bg-gradient-to-r from-transparent via-cyan-200/40 to-transparent" />
      </div>

      {/* ═══ Hero section: title + input (centered, wider) ═══ */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className={cn(
          'relative z-20 w-full max-w-5xl flex flex-col items-center',
          classrooms.length === 0 ? 'justify-start min-h-[calc(100dvh-8rem)] pt-[5vh]' : 'mt-[7vh]',
        )}
      >
        {/* ── Logo ── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            delay: 0.1,
            type: 'spring',
            stiffness: 200,
            damping: 20,
          }}
          className="mb-6 flex flex-col items-center text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-cyan-100/75 shadow-[0_0_24px_rgba(56,189,248,0.12)] backdrop-blur">
            <Sparkles className="size-3.5 text-cyan-200" />
            <span className="tracking-normal">星火引擎在线</span>
          </div>
          <h1 className="mt-4 text-4xl font-semibold tracking-normal md:text-6xl">
            <span
              className={cn(
                'relative inline-block bg-[linear-gradient(115deg,#f8fbff_0%,#b7ecff_24%,#f7d778_48%,#c7b8ff_72%,#ffffff_100%)] bg-clip-text text-transparent',
                'font-serif font-bold [text-shadow:0_0_18px_rgba(125,211,252,0.28),0_0_34px_rgba(250,204,21,0.16)]',
                'drop-shadow-[0_12px_28px_rgba(8,47,73,0.42)]',
              )}
            >
              星衍{' '}
              <span className="font-sans font-semibold tracking-normal [text-shadow:0_0_20px_rgba(186,230,253,0.24)]">
                EduAgent
              </span>
            </span>
          </h1>
        </motion.div>

        {/* ── Slogan ── */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="mb-8 max-w-2xl text-center text-sm leading-6 text-slate-300/80"
        >
          <span className="block font-medium tracking-[0.08em] text-cyan-100/90">
            Intelligence in Constellation. Learning in Your Orbit.
          </span>
          <span className="mt-2 block text-xs text-slate-400">
            面向高校课程的个性化资源生成与学习多智能体系统
          </span>
        </motion.p>

        {/* ── Unified input area ── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.35 }}
          className="w-full"
        >
          <div className="w-full rounded-2xl border border-cyan-100/20 bg-white/90 text-slate-950 shadow-2xl shadow-cyan-950/20 backdrop-blur-xl transition-shadow focus-within:shadow-cyan-500/15 dark:bg-slate-950/70 dark:text-slate-100">
            {/* Textarea */}
            <textarea
              ref={textareaRef}
              placeholder={
                '输入课程主题、学习目标或学生情况，例如：\n基于机器学习基础课程，为大二学生生成个性化学习资源包。'
              }
              className="w-full resize-none border-0 bg-transparent px-5 pt-5 pb-3 text-base sm:text-[13px] leading-relaxed text-slate-900 placeholder:text-slate-500/60 focus:outline-none min-h-[180px] max-h-[340px] dark:text-slate-100 dark:placeholder:text-slate-400/60"
              value={form.requirement}
              onChange={(e) => updateForm('requirement', e.target.value)}
              onKeyDown={handleKeyDown}
              rows={4}
            />

            <LearnerProfileInsights />

            <p className="px-5 pb-2 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
              AI
              生成内容可能存在偏差；系统优先使用已上传资料与可核验来源，关键结论、书目、数据和代码请复核。
            </p>

            {/* Toolbar row */}
            <div className="px-3 pb-3 flex flex-wrap items-end gap-2">
              <div className="w-full min-w-0 sm:w-auto sm:flex-1 max-sm:[&_button]:min-h-11">
                <GenerationToolbar
                  webSearch={form.webSearch}
                  onWebSearchChange={(v) => updateForm('webSearch', v)}
                  onSettingsOpen={(section) => {
                    setSettingsSection(section);
                    setSettingsOpen(true);
                  }}
                  pdfFile={form.pdfFile}
                  onPdfFileChange={(f) => updateForm('pdfFile', f)}
                  onPdfError={setError}
                />
              </div>

              {/* Interactive mode toggle */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                    onClick={() => updateForm('interactiveMode', !form.interactiveMode)}
                    className={cn(
                      'relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer select-none whitespace-nowrap border shrink-0 h-11 sm:h-8',
                      form.interactiveMode
                        ? 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 border-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.35)] dark:shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                        : 'border-cyan-300/60 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-900/20',
                    )}
                  >
                    {form.interactiveMode && (
                      <span
                        className="absolute inset-[-4px] rounded-full border border-cyan-400/40 dark:border-cyan-400/25"
                        style={{
                          animation: 'interactive-mode-breathe 2s ease-in-out infinite',
                        }}
                      />
                    )}
                    <Atom className="size-3.5 relative z-10 animate-[spin_3s_linear_infinite]" />
                    <span className="relative z-10">{t('toolbar.interactiveModeLabel')}</span>
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  {t('toolbar.interactiveModeHint')}
                </TooltipContent>
              </Tooltip>

              {/* Voice input */}
              <SpeechButton
                size="md"
                onTranscription={(text) => {
                  setForm((prev) => {
                    const next = prev.requirement + (prev.requirement ? ' ' : '') + text;
                    updateRequirementCache(next);
                    return { ...prev, requirement: next };
                  });
                }}
              />

              <div className="flex w-full min-w-0 flex-col items-end gap-1.5 sm:w-auto sm:shrink-0">
                <LearningAssuranceStatus />
                <button
                  onClick={handleGenerate}
                  disabled={!canGenerate || launching}
                  aria-busy={launching}
                  className={cn(
                    'w-full shrink-0 h-11 sm:h-8 sm:w-auto rounded-lg flex items-center justify-center gap-1.5 transition-all px-3',
                    launching
                      ? 'bg-cyan-500/70 text-slate-950 cursor-wait'
                      : canGenerate
                        ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-sm cursor-pointer'
                        : 'bg-muted text-muted-foreground/40 cursor-not-allowed',
                  )}
                >
                  <span className="text-xs font-medium">
                    {launching ? '正在启动星匠工坊…' : '启动星匠工坊'}
                  </span>
                  {launching ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <ArrowUp className="size-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        <StellarResourceNavigator
          classrooms={classrooms}
          thumbnails={thumbnails}
          onOpenProfile={() => router.push('/profile')}
          onOpenKnowledge={() => router.push('/knowledge')}
          onOpenExtension={() => router.push('/extension-reading')}
          onOpenAssessment={() => router.push('/assessment')}
          onOpenWorkshop={() => {
            const textarea = textareaRef.current;
            if (!textarea) return;
            textarea.scrollIntoView({ behavior: 'smooth', block: 'center' });
            textarea.focus({ preventScroll: true });
          }}
          formatDate={formatDate}
          onDelete={handleDelete}
          onRename={handleRename}
          pendingDeleteId={pendingDeleteId}
          onConfirmDelete={confirmDelete}
          onCancelDelete={() => setPendingDeleteId(null)}
          onOpenClassroom={(id) => router.push(`/classroom/${id}`)}
        />

        {showVocationalTestUi && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-2 flex w-full justify-start px-1"
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.vocationalTestMode}
                  onClick={() => updateForm('vocationalTestMode', !form.vocationalTestMode)}
                  className={cn(
                    'inline-flex h-7 items-center gap-2 rounded-full border px-2.5 text-[11px] font-medium transition-colors',
                    form.vocationalTestMode
                      ? 'border-cyan-400/70 bg-cyan-50 text-cyan-700 shadow-[0_0_10px_rgba(6,182,212,0.16)] dark:bg-cyan-950/40 dark:text-cyan-300'
                      : 'border-border/70 bg-background/70 text-muted-foreground hover:border-cyan-300/60 hover:text-cyan-700 dark:hover:text-cyan-300',
                  )}
                >
                  <span className="rounded-full bg-cyan-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-normal text-cyan-700 dark:bg-cyan-900/45 dark:text-cyan-300">
                    测试功能
                  </span>
                  <Sparkles className="size-3.5" />
                  <span>职教任务</span>
                  <span
                    className={cn(
                      'relative h-3.5 w-6 rounded-full transition-colors',
                      form.vocationalTestMode ? 'bg-cyan-500' : 'bg-muted-foreground/25',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute top-0.5 size-2.5 rounded-full bg-white transition-transform',
                        form.vocationalTestMode ? 'translate-x-3' : 'translate-x-0.5',
                      )}
                    />
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                从当前输入框提交职教实操训练测试
              </TooltipContent>
            </Tooltip>
          </motion.div>
        )}

        {/* ── Error ── */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 w-full p-3 bg-destructive/10 border border-destructive/20 rounded-lg"
            >
              <p className="text-sm text-destructive">{error}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Import buttons (empty state) ── */}
        {classrooms.length === 0 && (
          <div className="relative z-10 mt-4 flex items-center gap-4">
            <button
              onClick={triggerFileSelect}
              disabled={importing}
              className="flex items-center gap-1.5 text-[12px] text-muted-foreground/40 hover:text-foreground/60 transition-colors"
            >
              <Upload className="size-3.5" />
              <span>{t('import.classroom')}</span>
            </button>
            {PPTX_IMPORT_ENABLED && (
              <button
                onClick={triggerPptxFileSelect}
                disabled={pptxImporting}
                className="flex items-center gap-1.5 text-[12px] text-muted-foreground/40 hover:text-foreground/60 transition-colors"
              >
                <Presentation className="size-3.5" />
                <span>{t('import.pptx')}</span>
              </button>
            )}
          </div>
        )}
      </motion.div>

      {/* Footer — flows with content, at the very end */}
      <div className="mt-auto pt-12 pb-4 text-center text-xs text-slate-400/70">
        星衍 EduAgent · 多模型协作
      </div>
    </div>
  );
}

// ─── Interactive resource orbit and history ───
function StellarResourceNavigator({
  classrooms,
  thumbnails,
  onOpenProfile,
  onOpenKnowledge,
  onOpenExtension,
  onOpenAssessment,
  onOpenWorkshop,
  formatDate,
  onDelete,
  onRename,
  pendingDeleteId,
  onConfirmDelete,
  onCancelDelete,
  onOpenClassroom,
}: {
  classrooms: StageListItem[];
  thumbnails: Record<string, Slide>;
  onOpenProfile: () => void;
  onOpenKnowledge: () => void;
  onOpenExtension: () => void;
  onOpenAssessment: () => void;
  onOpenWorkshop: () => void;
  formatDate: (timestamp: number) => string;
  onDelete: (id: string, event: React.MouseEvent) => void;
  onRename: (id: string, newName: string) => void | Promise<void>;
  pendingDeleteId: string | null;
  onConfirmDelete: (id: string) => void | Promise<void>;
  onCancelDelete: () => void;
  onOpenClassroom: (id: string) => void;
}) {
  const hasHistory = classrooms.length > 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.42, duration: 0.45, ease: 'easeOut' }}
      className="mt-8 w-full"
      aria-label="星火引擎资源导航"
    >
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-cyan-100/70">星轨资源中枢</p>
          <h2 className="mt-1 text-lg font-semibold tracking-normal text-white">
            五类能力围绕星火引擎持续协作
          </h2>
        </div>
        <div className="hidden items-center gap-2 text-right sm:flex">
          <History className="size-4 text-cyan-200/75" />
          <div>
            <p className="text-[10px] text-slate-400">历史课堂</p>
            <p className="text-sm font-semibold tabular-nums text-white">{classrooms.length}</p>
          </div>
        </div>
      </div>

      <div className="stellar-resource-system relative overflow-hidden rounded-lg border border-cyan-100/15 bg-slate-950/55 px-3 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_24px_80px_rgba(1,7,20,0.28)] backdrop-blur-xl sm:px-6 sm:py-7">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.09),transparent_25%),radial-gradient(ellipse_at_50%_50%,transparent_0%,rgba(7,10,22,0.28)_62%,rgba(7,10,22,0.72)_100%)]" />
        <div className="stellar-resource-orbit relative mx-auto aspect-[0.92] w-full max-w-[900px] sm:aspect-[1.28] lg:aspect-[1.72]">
          <div className="stellar-orbit-flow stellar-orbit-flow-outer absolute inset-[7%] rounded-[50%] border border-cyan-100/16" />
          <div className="stellar-orbit-flow stellar-orbit-flow-inner absolute inset-[18%] rounded-[50%] border border-amber-100/12" />
          <div className="stellar-orbit-runner stellar-orbit-runner-primary" />
          <div className="stellar-orbit-runner stellar-orbit-runner-secondary" />

          <div className="absolute inset-0">
            {STELLAR_MODULES.map((module, index) => {
              const Icon = module.Icon;

              return (
                <button
                  type="button"
                  key={module.id}
                  onClick={() => {
                    if (module.id === 'profile') {
                      onOpenProfile();
                      return;
                    }
                    if (module.id === 'knowledge') {
                      onOpenKnowledge();
                      return;
                    }
                    if (module.id === 'extension') {
                      onOpenExtension();
                      return;
                    }
                    if (module.id === 'assessment') {
                      onOpenAssessment();
                      return;
                    }
                    onOpenWorkshop();
                  }}
                  title={`${module.name}：${module.description}`}
                  style={STELLAR_POSITIONS[index]}
                  className={cn(
                    'stellar-orbit-planet group z-20 flex w-[104px] flex-col items-center justify-center rounded-full border px-2 py-3 text-center backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-300 sm:w-[126px] sm:px-3 sm:py-4',
                    module.accent,
                    module.glow,
                    'hover:border-white/45 hover:bg-white/[0.12]',
                  )}
                >
                  <span className="flex size-8 items-center justify-center rounded-full border border-white/15 bg-slate-950/55 sm:size-9">
                    <Icon className="size-4 sm:size-[18px]" />
                  </span>
                  <span className="mt-1.5 text-[11px] font-semibold leading-4 text-white sm:text-xs">
                    {module.name}
                  </span>
                  <span className="mt-0.5 hidden text-[9px] leading-3 text-slate-300/65 sm:block">
                    {module.eyebrow}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="absolute left-1/2 top-1/2 z-30 flex size-[132px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-amber-200/35 bg-[#071326]/92 p-3 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_70px_rgba(34,211,238,0.18),0_0_38px_rgba(250,204,21,0.16)] backdrop-blur-xl ring-2 ring-amber-100/60 ring-offset-2 ring-offset-[#070a16] sm:size-[162px]">
            <span className="flex size-12 items-center justify-center overflow-hidden rounded-full border border-cyan-100/20 bg-[#040a18] shadow-[0_0_28px_rgba(34,211,238,0.2)] sm:size-14">
              <Image
                src="/stellargenesis-mark.png"
                alt=""
                width={56}
                height={56}
                className="size-full object-cover"
              />
            </span>
            <span className="mt-2 text-xs font-semibold text-white sm:text-sm">星火引擎</span>
            <span className="mt-0.5 text-[9px] leading-3 text-amber-100/70 sm:text-[10px]">
              汇聚成果 · 生成星轨
            </span>
          </div>

          <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-200 shadow-[0_0_18px_6px_rgba(250,204,21,0.28)]" />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        id="stellar-course-history"
        className="mt-4 rounded-lg border border-cyan-100/15 bg-slate-950/52 p-4 backdrop-blur-xl sm:p-5"
      >
        <div className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h3 className="mt-1 text-base font-semibold text-white">星火引擎 · 历史成果</h3>
          </div>
          <div className="shrink-0 text-[11px] text-slate-400">
            {hasHistory ? `${classrooms.length} 份已生成课堂` : '等待首次生成'}
          </div>
        </div>

        {!hasHistory ? (
          <div className="flex min-h-24 items-center justify-center text-center text-xs leading-5 text-slate-400">
            启动星匠工坊后，历史课程会保存在这里。
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {classrooms.map((classroom, index) => (
              <motion.div
                key={classroom.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.035, duration: 0.3, ease: 'easeOut' }}
              >
                <ClassroomCard
                  classroom={classroom}
                  slide={thumbnails[classroom.id]}
                  formatDate={formatDate}
                  onDelete={onDelete}
                  onRename={onRename}
                  confirmingDelete={pendingDeleteId === classroom.id}
                  onConfirmDelete={() => onConfirmDelete(classroom.id)}
                  onCancelDelete={onCancelDelete}
                  onClick={() => onOpenClassroom(classroom.id)}
                />
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </motion.section>
  );
}

function ClassroomCard({
  classroom,
  slide,
  formatDate,
  onDelete,
  onRename,
  confirmingDelete,
  onConfirmDelete,
  onCancelDelete,
  onClick,
}: {
  classroom: StageListItem;
  slide?: Slide;
  formatDate: (ts: number) => string;
  onDelete: (id: string, e: React.MouseEvent) => void;
  onRename: (id: string, newName: string) => void;
  confirmingDelete: boolean;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
  onClick: () => void;
}) {
  const { t } = useI18n();
  const thumbRef = useRef<HTMLDivElement>(null);
  const [thumbWidth, setThumbWidth] = useState(0);
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = thumbRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setThumbWidth(Math.round(entry.contentRect.width));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (editing) nameInputRef.current?.focus();
  }, [editing]);

  const isTaskEngineMode = classroom.taskEngineMode === true;
  const showModeBadge = classroom.interactiveMode || isTaskEngineMode;
  const ModeBadgeIcon = isTaskEngineMode ? Sparkles : Atom;
  const modeBadgeLabel = isTaskEngineMode ? 'Vocational Mode' : t('toolbar.interactiveModeLabel');

  const startRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setNameDraft(classroom.name);
    setEditing(true);
  };

  const commitRename = () => {
    if (!editing) return;
    const trimmed = nameDraft.trim();
    if (trimmed && trimmed !== classroom.name) {
      onRename(classroom.id, trimmed);
    }
    setEditing(false);
  };

  return (
    <div className="group cursor-pointer" onClick={confirmingDelete ? undefined : onClick}>
      {/* Thumbnail — large radius, no border, subtle bg */}
      <div
        ref={thumbRef}
        className="relative w-full aspect-[16/9] rounded-2xl bg-slate-100 dark:bg-slate-800/80 overflow-hidden transition-transform duration-200 group-hover:scale-[1.02]"
      >
        {slide && thumbWidth > 0 ? (
          <SlideThumbnail
            slide={slide}
            size={thumbWidth}
            viewportSize={slide.viewportSize ?? 1000}
            viewportRatio={slide.viewportRatio ?? 0.5625}
          />
        ) : !slide ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="size-12 rounded-2xl bg-gradient-to-br from-violet-100 to-blue-100 dark:from-violet-900/30 dark:to-blue-900/30 flex items-center justify-center">
              <span className="text-xl opacity-50">📄</span>
            </div>
          </div>
        ) : null}

        {showModeBadge && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                aria-label={modeBadgeLabel}
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  'absolute bottom-2 left-2 inline-flex items-center justify-center size-5 rounded-full bg-white/70 dark:bg-slate-900/60 backdrop-blur-sm shadow-sm z-10',
                  isTaskEngineMode
                    ? 'text-amber-600 dark:text-amber-300 ring-1 ring-amber-500/35'
                    : 'text-cyan-600 dark:text-cyan-300 ring-1 ring-cyan-500/30',
                )}
              >
                <ModeBadgeIcon className="size-3" />
              </span>
            </TooltipTrigger>
            {/* Negative sideOffset compensates for the global Tooltip Arrow's
                rotate-45 bounding box, which Radix reserves as spacing. */}
            <TooltipContent
              side="top"
              align="start"
              sideOffset={-4}
              collisionPadding={0}
              className="text-xs"
            >
              {modeBadgeLabel}
            </TooltipContent>
          </Tooltip>
        )}

        {/* Delete — top-right, only on hover */}
        <AnimatePresence>
          {!confirmingDelete && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-2 right-2 size-7 opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 hover:bg-destructive/80 text-white hover:text-white backdrop-blur-sm rounded-full"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(classroom.id, e);
                }}
              >
                <Trash2 className="size-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-2 right-11 size-7 opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 hover:bg-black/50 text-white hover:text-white backdrop-blur-sm rounded-full"
                onClick={startRename}
              >
                <Pencil className="size-3.5" />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Inline delete confirmation overlay */}
        <AnimatePresence>
          {confirmingDelete && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/50 backdrop-blur-[6px]"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-[13px] font-medium text-white/90">
                {t('classroom.deleteConfirmTitle')}?
              </span>
              <div className="flex gap-2">
                <button
                  className="px-3.5 py-1 rounded-lg text-[12px] font-medium bg-white/15 text-white/80 hover:bg-white/25 backdrop-blur-sm transition-colors"
                  onClick={onCancelDelete}
                >
                  {t('common.cancel')}
                </button>
                <button
                  className="px-3.5 py-1 rounded-lg text-[12px] font-medium bg-red-500/90 text-white hover:bg-red-500 transition-colors"
                  onClick={onConfirmDelete}
                >
                  {t('classroom.delete')}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Info — outside the thumbnail */}
      <div className="mt-2.5 px-1 flex items-center gap-2">
        <span className="shrink-0 inline-flex items-center rounded-full bg-violet-100 dark:bg-violet-900/30 px-2 py-0.5 text-[11px] font-medium text-violet-600 dark:text-violet-400">
          {classroom.sceneCount} {t('classroom.slides')} · {formatDate(classroom.updatedAt)}
        </span>
        {editing ? (
          <div className="flex-1 min-w-0" onClick={(e) => e.stopPropagation()}>
            <input
              ref={nameInputRef}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') setEditing(false);
              }}
              onBlur={commitRename}
              maxLength={100}
              placeholder={t('classroom.renamePlaceholder')}
              className="w-full bg-transparent border-b border-violet-400/60 text-[15px] font-medium text-foreground/90 outline-none placeholder:text-muted-foreground/40"
            />
          </div>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <p
                className="font-medium text-[15px] truncate text-foreground/90 min-w-0 cursor-text"
                onDoubleClick={startRename}
              >
                {classroom.name}
              </p>
            </TooltipTrigger>
            <TooltipContent
              side="bottom"
              sideOffset={4}
              className="!max-w-[min(90vw,32rem)] break-words whitespace-normal"
            >
              <div className="flex items-center gap-1.5">
                <span className="break-all">{classroom.name}</span>
                <button
                  className="shrink-0 p-0.5 rounded hover:bg-foreground/10 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigator.clipboard.writeText(classroom.name);
                    toast.success(t('classroom.nameCopied'));
                  }}
                >
                  <Copy className="size-3 opacity-60" />
                </button>
              </div>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <WelcomeGate>
      <HomePage />
    </WelcomeGate>
  );
}
