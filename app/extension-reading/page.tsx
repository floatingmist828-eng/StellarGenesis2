'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  LibraryBig,
  LoaderCircle,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { getCurrentModelConfig } from '@/lib/utils/model-config';
import {
  mergeReadingShelf,
  readReadingShelf,
  getReadingRecommendationUrl,
  removeReadingShelfItem,
  type ReadingRecommendation,
} from '@/lib/extension-reading/types';

export default function ExtensionReadingPage() {
  const router = useRouter();
  const [items, setItems] = useState<ReadingRecommendation[]>([]);
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  useEffect(() => setItems(readReadingShelf()), []);

  const recommend = async () => {
    if (!topic.trim() || loading) return;
    setLoading(true);
    try {
      const config = getCurrentModelConfig();
      const response = await fetch('/api/generate/reading-recommendations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-model': config.modelString,
          'x-api-key': config.apiKey,
          'x-base-url': config.baseUrl,
          'x-provider-type': config.providerType || '',
        },
        body: JSON.stringify({ topic, thinkingConfig: config.thinkingConfig }),
      });
      const result = (await response.json()) as {
        success: boolean;
        recommendations?: ReadingRecommendation[];
        error?: string;
      };
      if (!response.ok || !result.success || !result.recommendations)
        throw new Error(result.error || '推荐生成失败');
      const additions = mergeReadingShelf(result.recommendations);
      setItems(readReadingShelf());
      toast.success(
        additions.length ? `已加入 ${additions.length} 本推荐书籍` : '这些书已经在书架中',
      );
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '推荐生成失败');
    } finally {
      setLoading(false);
    }
  };

  const remove = (item: ReadingRecommendation) => {
    setItems(removeReadingShelfItem(item));
    toast.success(`已从书架删除《${item.title}》`);
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#050914] text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_18%_8%,rgba(251,191,36,.13),transparent_28%),radial-gradient(circle_at_82%_18%,rgba(34,211,238,.12),transparent_32%),linear-gradient(180deg,#07101f_0%,#050914_72%)]" />
      <div className="pointer-events-none fixed inset-0 stellar-starfield stellar-starfield-mid opacity-60" />
      <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        <header className="flex items-center gap-4 border-b border-amber-100/10 pb-6">
          <button
            type="button"
            onClick={() => router.push('/')}
            aria-label="返回首页"
            className="flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 hover:border-amber-200/35 hover:text-white"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[.18em] text-amber-200/65">
              Extension reading orbit
            </p>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-semibold text-white">
              <LibraryBig className="size-6 text-amber-300" />
              星拓升华
            </h1>
            <p className="mt-1 text-sm text-slate-400">跟随每次学习主题生长的个性化拓展书架</p>
          </div>
        </header>

        <section className="mt-7 overflow-hidden rounded-[28px] border border-amber-100/15 bg-slate-950/50 p-5 shadow-[0_24px_80px_rgba(1,7,20,.3)] backdrop-blur-xl sm:p-7">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-amber-100">
                <Sparkles className="size-4 text-amber-300" />
                让星衍为你规划下一段学习轨道
              </div>
              <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-400">
                描述正在学习的内容，系统会推荐 1–2
                本真实书籍，并附上配套课程、习题或文档的检索方向。构建课程时的推荐也会自动出现在这里。
              </p>
              <label className="relative mt-5 block">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
                <input
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void recommend();
                  }}
                  placeholder="例如：零基础学习机器学习，希望结合 Python 实践"
                  className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-amber-200/40 focus:ring-2 focus:ring-amber-300/10"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => void recommend()}
              disabled={!topic.trim() || loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-amber-300 px-5 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:opacity-40"
            >
              {loading ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              {loading ? '正在研读需求' : '获取新推荐'}
            </button>
          </div>
        </section>

        <section className="mt-7">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[.18em] text-cyan-200/60">
                My reading orbit
              </p>
              <h2 className="mt-1 text-lg font-semibold text-white">我的拓展书架</h2>
            </div>
            <span className="text-xs text-slate-500">{items.length} 本书</span>
          </div>
          {items.length === 0 ? (
            <div className="mt-4 flex min-h-64 flex-col items-center justify-center rounded-3xl border border-dashed border-white/10 bg-white/[0.02] text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-amber-300/10 text-amber-200">
                <BookOpen className="size-6" />
              </span>
              <h3 className="mt-4 font-semibold text-white">阅读轨道等待点亮</h3>
              <p className="mt-2 max-w-md text-xs leading-5 text-slate-400">
                输入学习主题获取推荐，或在首页构建一门新课程，系统会自动补充 1–2 本书。
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.035] p-5 transition hover:border-amber-200/25 hover:bg-white/[0.05]"
                >
                  <div className="pointer-events-none absolute right-0 top-0 h-24 w-24 bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,.13),transparent_65%)]" />
                  <div className="relative z-10 flex items-start gap-4">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-amber-200/15 bg-amber-300/10 text-amber-200">
                      <BookOpen className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-white">{item.title}</h3>
                          <p className="mt-1 text-xs text-slate-400">
                            {item.author}
                            {item.publisher ? ` · ${item.publisher}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            remove(item);
                          }}
                          aria-label={`删除 ${item.title}`}
                          className="relative z-20 flex size-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-rose-300/10 hover:text-rose-200"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <span className="rounded-full border border-amber-200/15 bg-amber-300/8 px-2 py-1 text-[10px] text-amber-100">
                          {item.level}
                        </span>
                        {item.topics.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-cyan-200/10 bg-cyan-300/5 px-2 py-1 text-[10px] text-cyan-100/70"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <p className="mt-4 text-xs leading-5 text-slate-300/80">{item.reason}</p>
                  <a
                    href={getReadingRecommendationUrl(item)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-amber-300/[0.07] px-3 py-1.5 text-xs font-medium text-amber-100 transition hover:border-amber-200/35 hover:bg-amber-300/[0.12]"
                  >
                    查看书籍
                    <ExternalLink className="size-3.5" />
                  </a>
                  <div className="mt-4 border-t border-white/8 pt-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                      配套资料方向
                    </p>
                    <p className="mt-1.5 text-xs leading-5 text-slate-400">
                      {item.companionMaterials.join(' · ') || '课程讲义与章节习题'}
                    </p>
                  </div>
                  <p className="mt-3 truncate text-[10px] text-slate-600" title={item.sourceTopic}>
                    源自：{item.sourceTopic}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
