'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  BrainCircuit,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  Database,
  FileText,
  GraduationCap,
  History,
  LoaderCircle,
  Route,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { nanoid } from 'nanoid';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { listStages, type StageListItem } from '@/lib/utils/stage-storage';
import { getCurrentModelConfig } from '@/lib/utils/model-config';
import { type KnowledgeFileRecord, type KnowledgeFolderRecord } from '@/lib/knowledge-base/types';
import {
  readAssessmentHistory,
  saveAssessmentReport,
  type AssessmentPaper,
  type AssessmentReport,
  type AssessmentSource,
} from '@/lib/assessment/types';

type Phase = 'setup' | 'quiz' | 'result' | 'history';
type KnowledgeResponse = {
  success: boolean;
  files?: KnowledgeFileRecord[];
  folders?: KnowledgeFolderRecord[];
};

export default function AssessmentPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>('setup');
  const [files, setFiles] = useState<KnowledgeFileRecord[]>([]);
  const [folders, setFolders] = useState<KnowledgeFolderRecord[]>([]);
  const [courses, setCourses] = useState<StageListItem[]>([]);
  const [selected, setSelected] = useState<AssessmentSource[]>([]);
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState('自适应');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [paper, setPaper] = useState<AssessmentPaper>();
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [report, setReport] = useState<AssessmentReport>();
  const [history, setHistory] = useState<AssessmentReport[]>([]);

  useEffect(() => {
    Promise.all([
      fetch('/api/knowledge-base', { cache: 'no-store' }).then(
        (response) => response.json() as Promise<KnowledgeResponse>,
      ),
      listStages(),
    ])
      .then(([knowledge, stageList]) => {
        setFiles(knowledge.files || []);
        setFolders(knowledge.folders || []);
        setCourses(stageList);
        setHistory(readAssessmentHistory());
        setLoading(false);
      })
      .catch(() => {
        toast.error('读取学习资料失败');
        setLoading(false);
      });
  }, []);

  const toggleSource = (source: AssessmentSource) =>
    setSelected((current) =>
      current.some((item) => item.id === source.id)
        ? current.filter((item) => item.id !== source.id)
        : [...current, source],
    );
  const selectedIds = useMemo(() => new Set(selected.map((item) => item.id)), [selected]);
  const selectedFiles = files.filter((file) => selectedIds.has(`file:${file.id}`)).length;

  const generatePaper = async () => {
    if (!selected.length || generating) return;
    setGenerating(true);
    try {
      const config = getCurrentModelConfig();
      const response = await fetch('/api/generate/assessment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-model': config.modelString,
          'x-api-key': config.apiKey,
          'x-base-url': config.baseUrl,
          'x-provider-type': config.providerType || '',
        },
        body: JSON.stringify({
          sources: selected,
          count,
          difficulty,
          thinkingConfig: config.thinkingConfig,
        }),
      });
      const result = (await response.json()) as {
        success: boolean;
        paper?: AssessmentPaper;
        error?: string;
      };
      if (!response.ok || !result.success || !result.paper)
        throw new Error(result.error || '智能组卷失败');
      setPaper(result.paper);
      setAnswers({});
      setQuestionIndex(0);
      setPhase('quiz');
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '智能组卷失败');
    } finally {
      setGenerating(false);
    }
  };

  const submit = () => {
    if (!paper) return;
    const masteryMap = new Map<string, { correct: number; total: number }>();
    let correct = 0;
    for (const question of paper.questions) {
      const right = answers[question.id] === question.correctIndex;
      if (right) correct += 1;
      const point = masteryMap.get(question.knowledgePoint) || { correct: 0, total: 0 };
      masteryMap.set(question.knowledgePoint, {
        correct: point.correct + (right ? 1 : 0),
        total: point.total + 1,
      });
    }
    const mastery = [...masteryMap].map(([knowledgePoint, value]) => ({
      knowledgePoint,
      ...value,
      score: Math.round((value.correct / value.total) * 100),
    }));
    const nextReport: AssessmentReport = {
      id: nanoid(),
      paperTitle: paper.title,
      score: Math.round((correct / paper.questions.length) * 100),
      correct,
      total: paper.questions.length,
      completedAt: new Date().toISOString(),
      mastery,
      weakPoints: mastery.filter((item) => item.score < 70).map((item) => item.knowledgePoint),
      reviewSources: [
        ...new Set(
          paper.questions
            .filter((question) => answers[question.id] !== question.correctIndex)
            .map((question) => question.sourceLabel),
        ),
      ],
      sourceNames: selected.map((item) => item.name),
    };
    saveAssessmentReport(nextReport);
    setReport(nextReport);
    setHistory(readAssessmentHistory());
    setPhase('result');
  };

  const startRemedialCourse = () => {
    if (!report) return;
    // With no weak points (e.g. a perfect score) the old template produced
    // "针对以下薄弱知识点的补强课程：。" — fall back to a deepen/extend course
    // built on the knowledge points that were just tested.
    const testedPoints = report.mastery.map((item) => item.knowledgePoint).filter(Boolean);
    const requirement = report.weakPoints.length
      ? `请为我生成一门针对以下薄弱知识点的补强课程：${report.weakPoints.join('、')}。结合我刚完成的检验结果，先复习核心概念，再安排应用练习与复测。`
      : `我在刚完成的检验中已较好掌握：${testedPoints.join('、') || report.paperTitle}。请为我生成一门进阶巩固课程，在这些知识点的基础上加深理解与综合应用，并安排进阶练习与复测。`;
    localStorage.setItem('requirementDraft', JSON.stringify(requirement));
    router.push('/');
    toast.success('已将补强课程需求带回首页');
  };

  const current = paper?.questions[questionIndex];
  return (
    <main className="min-h-screen bg-[#050914] text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_15%_8%,rgba(34,211,238,.12),transparent_26%),radial-gradient(circle_at_88%_12%,rgba(251,191,36,.1),transparent_26%),linear-gradient(180deg,#07101f,#050914_72%)]" />
      <div className="pointer-events-none fixed inset-0 stellar-starfield stellar-starfield-mid opacity-55" />
      <div className="relative mx-auto max-w-[1500px] px-4 pb-12 pt-5 sm:px-6">
        <header className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="rounded-full border-white/10 bg-white/[.04]"
              onClick={() => router.push('/')}
            >
              <ArrowLeft data-icon="inline-start" />
              <span className="sr-only">返回首页</span>
            </Button>
            <div>
              <h1 className="flex items-center gap-2 text-xl font-semibold text-white">
                <Target className="size-5 text-amber-300" />
                星测检验
              </h1>
            </div>
          </div>
          <Button
            variant="outline"
            className="rounded-full border-white/10 bg-white/[.04]"
            onClick={() => setPhase('history')}
          >
            <History data-icon="inline-start" />
            检验历史 <Badge variant="secondary">{history.length}</Badge>
          </Button>
        </header>

        {phase === 'setup' && (
          <div className="mt-5 grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)_300px]">
            <aside className="rounded-2xl border border-cyan-100/12 bg-slate-950/55 p-4 backdrop-blur-xl">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Database className="size-4 text-cyan-300" />
                选择检验范围
              </h2>
              {loading ? (
                <div className="flex min-h-64 items-center justify-center">
                  <LoaderCircle className="size-5 animate-spin text-cyan-300" />
                </div>
              ) : (
                <div className="mt-4 flex max-h-80 flex-col gap-5 overflow-y-auto pr-1 lg:max-h-[620px]">
                  <SourceGroup title="知识库文件夹" icon={Database}>
                    {folders.map((folder) => (
                      <SourceRow
                        key={folder.id}
                        checked={selectedIds.has(`folder:${folder.id}`)}
                        label={folder.name}
                        detail={`${files.filter((file) => file.folderId === folder.id).length} 份资料`}
                        onToggle={() =>
                          toggleSource({
                            id: `folder:${folder.id}`,
                            kind: 'folder',
                            name: folder.name,
                            description: files
                              .filter((file) => file.folderId === folder.id)
                              .map((file) => file.name)
                              .slice(0, 15)
                              .join('、'),
                          })
                        }
                      />
                    ))}
                  </SourceGroup>
                  <SourceGroup title="资料文件" icon={FileText}>
                    {files.slice(0, 30).map((file) => (
                      <SourceRow
                        key={file.id}
                        checked={selectedIds.has(`file:${file.id}`)}
                        label={file.name}
                        detail={file.extension.slice(1).toUpperCase()}
                        onToggle={() =>
                          toggleSource({
                            id: `file:${file.id}`,
                            kind: 'file',
                            name: file.name,
                            description: [file.description, ...file.tags]
                              .filter(Boolean)
                              .join('；'),
                          })
                        }
                      />
                    ))}
                  </SourceGroup>
                  <SourceGroup title="已学课程" icon={GraduationCap}>
                    {courses.map((course) => (
                      <SourceRow
                        key={course.id}
                        checked={selectedIds.has(`course:${course.id}`)}
                        label={course.name}
                        detail={`${course.sceneCount} 个场景`}
                        onToggle={() =>
                          toggleSource({
                            id: `course:${course.id}`,
                            kind: 'course',
                            name: course.name,
                            description: course.description,
                          })
                        }
                      />
                    ))}
                  </SourceGroup>
                </div>
              )}
            </aside>
            <section className="flex min-h-[660px] flex-col rounded-2xl border border-cyan-100/12 bg-slate-950/48 p-5 backdrop-blur-xl sm:p-7">
              <div>
                <p className="text-sm font-medium text-cyan-100">智能组卷</p>
                <h2 className="mt-1 text-2xl font-semibold text-white">
                  把学习记录变成一次有效检验
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                  选择资料或课程后，大模型会围绕真实来源生成理解与应用题，并在提交后定位薄弱知识点。
                </p>
              </div>
              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                <ConfigBlock title="题目数量" description="建议 5–8 题完成一次快速检验">
                  <div className="mt-4 flex items-center gap-3">
                    <Button
                      variant="outline"
                      size="icon-sm"
                      className="border-white/10 bg-white/[.04] text-slate-200 hover:bg-white/[.08]"
                      onClick={() => setCount((value) => Math.max(3, value - 1))}
                    >
                      −
                    </Button>
                    <span className="w-12 text-center text-2xl font-semibold text-cyan-100">
                      {count}
                    </span>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      className="border-white/10 bg-white/[.04] text-slate-200 hover:bg-white/[.08]"
                      onClick={() => setCount((value) => Math.min(10, value + 1))}
                    >
                      ＋
                    </Button>
                  </div>
                </ConfigBlock>
                <ConfigBlock title="目标难度" description="自适应会混合基础、进阶与挑战题">
                  <div className="mt-4 flex flex-wrap gap-2">
                    {['自适应', '基础', '进阶', '挑战'].map((item) => (
                      <button
                        type="button"
                        key={item}
                        onClick={() => setDifficulty(item)}
                        className={`rounded-full border px-3 py-1.5 text-xs transition ${difficulty === item ? 'border-amber-200/40 bg-amber-300/12 text-amber-100' : 'border-white/10 text-slate-400 hover:text-white'}`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </ConfigBlock>
              </div>
              <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[.018] px-6 text-center">
                <span className="flex size-16 items-center justify-center rounded-2xl border border-amber-200/15 bg-amber-300/8 text-amber-200">
                  <BrainCircuit className="size-7" />
                </span>
                <h3 className="mt-4 font-semibold text-white">
                  {selected.length
                    ? `已选择 ${selected.length} 项学习来源`
                    : '先从左侧选择检验范围'}
                </h3>
                <p className="mt-2 max-w-md text-xs leading-5 text-slate-500">
                  题目会注明知识点与来源；提交前不会展示答案与解析。
                </p>
              </div>
              <Button
                size="lg"
                disabled={!selected.length || generating}
                onClick={() => void generatePaper()}
                className="mt-5 rounded-xl bg-cyan-400 text-slate-950 hover:bg-cyan-300"
              >
                {generating ? (
                  <LoaderCircle data-icon="inline-start" className="animate-spin" />
                ) : (
                  <Sparkles data-icon="inline-start" />
                )}{' '}
                {generating ? '正在分析资料并组卷' : '开始检验'}
              </Button>
            </section>
            <aside className="rounded-2xl border border-amber-100/12 bg-slate-950/55 p-5 backdrop-blur-xl">
              <h2 className="text-sm font-semibold text-white">当前检验概览</h2>
              <div className="mt-5 flex flex-col gap-4">
                <OverviewRow label="选中范围" value={`${selected.length} 项`} />
                <OverviewRow label="资料文件" value={`${selectedFiles} 份`} />
                <OverviewRow label="题目数量" value={`${count} 题`} />
                <OverviewRow label="目标难度" value={difficulty} />
              </div>
              <div className="mt-6 border-t border-white/8 pt-5">
                <p className="text-xs text-slate-500">已选择来源</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selected.length ? (
                    selected.map((item) => (
                      <Badge
                        key={item.id}
                        variant="outline"
                        className="max-w-full border-white/10 text-slate-300"
                      >
                        <span className="truncate">{item.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleSource(item)}
                          aria-label={`移除 ${item.name}`}
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    ))
                  ) : (
                    <p className="text-xs leading-5 text-slate-600">
                      选择知识库文件夹、单份资料或已学课程。
                    </p>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}

        {phase === 'quiz' && current && paper && (
          <section className="mx-auto mt-7 max-w-5xl">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                第 {questionIndex + 1} 题 / 共 {paper.questions.length} 题
              </span>
              <span>{Object.keys(answers).length} 题已作答</span>
            </div>
            <Progress
              value={((questionIndex + 1) / paper.questions.length) * 100}
              className="mt-3"
            />
            <article className="mt-5 rounded-[28px] border border-cyan-100/12 bg-slate-950/55 p-6 backdrop-blur-xl sm:p-9">
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="border-amber-200/20 text-amber-100">
                  {current.difficulty}
                </Badge>
                <Badge variant="outline" className="border-cyan-200/15 text-cyan-100">
                  {current.knowledgePoint}
                </Badge>
              </div>
              <h2 className="mt-6 text-xl font-semibold leading-8 text-white">
                {current.question}
              </h2>
              <div className="mt-7 flex flex-col gap-3">
                {current.options.map((option, index) => (
                  <button
                    type="button"
                    key={option}
                    onClick={() => setAnswers((value) => ({ ...value, [current.id]: index }))}
                    className={`flex items-center gap-3 rounded-2xl border p-4 text-left text-sm transition ${answers[current.id] === index ? 'border-cyan-300/55 bg-cyan-300/10 text-white' : 'border-white/10 bg-white/[.025] text-slate-300 hover:border-white/20'}`}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-current/20 text-xs">
                      {String.fromCharCode(65 + index)}
                    </span>
                    {option}
                    {answers[current.id] === index && (
                      <Check className="ml-auto size-4 text-cyan-300" />
                    )}
                  </button>
                ))}
              </div>
              <p className="mt-6 text-xs text-slate-500">来源：{current.sourceLabel}</p>
            </article>
            <div className="mt-4 flex justify-between">
              <Button
                variant="outline"
                disabled={questionIndex === 0}
                onClick={() => setQuestionIndex((value) => value - 1)}
              >
                上一题
              </Button>
              {questionIndex < paper.questions.length - 1 ? (
                <Button
                  disabled={answers[current.id] === undefined}
                  onClick={() => setQuestionIndex((value) => value + 1)}
                >
                  下一题
                  <ChevronRight data-icon="inline-end" />
                </Button>
              ) : (
                <Button
                  disabled={Object.keys(answers).length !== paper.questions.length}
                  onClick={submit}
                  className="bg-amber-300 text-slate-950 hover:bg-amber-200"
                >
                  提交检验
                </Button>
              )}
            </div>
          </section>
        )}

        {phase === 'result' && report && paper && (
          <section className="mt-7">
            <div className="grid gap-4 lg:grid-cols-[260px_1fr_1fr]">
              <article className="flex flex-col items-center justify-center rounded-[28px] border border-cyan-100/12 bg-slate-950/55 p-7 text-center">
                <div className="flex size-36 items-center justify-center rounded-full border-4 border-cyan-300/30 bg-cyan-300/[.05] text-4xl font-semibold text-white shadow-[0_0_45px_rgba(34,211,238,.12)]">
                  {report.score}
                  <span className="text-base text-slate-500">%</span>
                </div>
                <h2 className="mt-5 font-semibold text-white">总体掌握度</h2>
                <p className="mt-1 text-xs text-slate-400">
                  答对 {report.correct}/{report.total} 题
                </p>
              </article>
              <ResultPanel title="知识点掌握度" icon={Target}>
                {report.mastery.map((item) => (
                  <div key={item.knowledgePoint}>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span>{item.knowledgePoint}</span>
                      <span className="text-cyan-200">{item.score}%</span>
                    </div>
                    <Progress value={item.score} />
                  </div>
                ))}
              </ResultPanel>
              <ResultPanel title="错题与薄弱点" icon={CircleAlert}>
                {report.weakPoints.length ? (
                  report.weakPoints.map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 rounded-xl border border-rose-200/10 bg-rose-300/[.05] px-3 py-2 text-xs text-rose-100"
                    >
                      <CircleAlert className="size-3.5" />
                      {item}
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-emerald-200">本轮没有明显薄弱点，继续保持。</div>
                )}
              </ResultPanel>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
              <ResultPanel title="推荐复习资料" icon={BookOpen}>
                {report.reviewSources.length ? (
                  report.reviewSources.map((source) => (
                    <div
                      key={source}
                      className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[.025] px-4 py-3 text-sm"
                    >
                      <span>{source}</span>
                      <Badge variant="secondary">重点复习</Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-400">当前无需专项复习，可进入下一阶段。</p>
                )}
              </ResultPanel>
              <article className="rounded-2xl border border-amber-200/15 bg-amber-300/[.055] p-5">
                <Route className="size-6 text-amber-300" />
                <h3 className="mt-4 font-semibold text-white">生成补强课程</h3>
                <p className="mt-2 text-xs leading-5 text-slate-400">
                  围绕薄弱知识点自动创建复习、练习与复测路径。
                </p>
                <Button
                  className="mt-5 w-full bg-cyan-400 text-slate-950 hover:bg-cyan-300"
                  disabled={!report.weakPoints.length}
                  onClick={startRemedialCourse}
                >
                  <Sparkles data-icon="inline-start" />
                  生成补强课程
                </Button>
              </article>
            </div>
            <div className="mt-5 flex justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setPaper(undefined);
                  setReport(undefined);
                  setPhase('setup');
                }}
              >
                重新配置检验
              </Button>
            </div>
          </section>
        )}

        {phase === 'history' && (
          <section className="mx-auto mt-7 max-w-5xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">检验历史</h2>
                <p className="mt-1 text-xs text-slate-400">回看掌握度变化与薄弱知识点</p>
              </div>
              <Button variant="outline" onClick={() => setPhase('setup')}>
                返回组卷
              </Button>
            </div>
            <div className="mt-5 flex flex-col gap-3">
              {history.length ? (
                history.map((item) => (
                  <article
                    key={item.id}
                    className="grid gap-4 rounded-2xl border border-white/10 bg-white/[.03] p-5 sm:grid-cols-[1fr_auto] sm:items-center"
                  >
                    <div>
                      <h3 className="font-medium text-white">{item.paperTitle}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        <Clock3 className="mr-1 inline size-3" />
                        {new Date(item.completedAt).toLocaleString('zh-CN')} ·{' '}
                        {item.sourceNames.join('、')}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {item.weakPoints.map((point) => (
                          <Badge
                            key={point}
                            variant="outline"
                            className="border-rose-200/15 text-rose-100"
                          >
                            {point}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-3xl font-semibold text-cyan-200">{item.score}</span>
                      <span className="text-xs text-slate-500"> 分</span>
                    </div>
                  </article>
                ))
              ) : (
                <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10">
                  <History className="size-10 text-slate-600" />
                  <p className="mt-3 text-sm text-slate-400">还没有检验记录</p>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function SourceGroup({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Database;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
        <Icon className="size-3.5" />
        {title}
      </h3>
      <div className="mt-2 flex flex-col gap-1">{children}</div>
    </section>
  );
}
function SourceRow({
  checked,
  label,
  detail,
  onToggle,
}: {
  checked: boolean;
  label: string;
  detail: string;
  onToggle: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-xs transition hover:bg-white/[.05]">
      <Checkbox checked={checked} onCheckedChange={onToggle} />
      <span className="min-w-0 flex-1 truncate text-slate-300" title={label}>
        {label}
      </span>
      <span className="shrink-0 text-[10px] text-slate-600">{detail}</span>
    </label>
  );
}
function ConfigBlock({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-white/9 bg-white/[.025] p-5">
      <h3 className="text-sm font-medium text-white">{title}</h3>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
      {children}
    </article>
  );
}
function OverviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-white/7 pb-3 text-xs">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-white">{value}</span>
    </div>
  );
}
function ResultPanel({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Target;
  children: React.ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-white/10 bg-slate-950/55 p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
        <Icon className="size-4 text-cyan-300" />
        {title}
      </h3>
      <div className="mt-4 flex flex-col gap-3">{children}</div>
    </article>
  );
}
