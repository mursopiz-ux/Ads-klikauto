import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  PlayCircle,
  Search,
  Type,
} from 'lucide-react';
import { PUBLISHER_ARTICLES } from '../../data/articles';
import type { AdSdkConfig, Article } from '../../types/publisher';
import { BannerAdSlot } from '../ads/BannerAdSlot';

interface ContentViewProps {
  adConfig: AdSdkConfig;
  readArticleIds: string[];
  unlockedArticleIds: string[];
  onMarkRead: (articleId: string) => void;
  onImpressionRecorded: (placement: string) => {
    ok: boolean;
    statusMessage: string;
  };
  onRequestRewardedUnlock: (article: Article) => void;
  onNavigateSettings: () => void;
}

const CATEGORIES: Array<'Semua' | Article['category']> = [
  'Semua',
  'Monetisasi',
  'Desain UI',
  'Performa',
  'Strategi',
];

function ArticleCover({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#dbeafe] via-[#eef2f8] to-slate-200 dark:from-[#1e3a8a]/40 dark:via-[#131c31] dark:to-slate-900 flex flex-col items-center justify-center p-6 text-center gap-2">
        <BookOpen className="w-7 h-7 text-[var(--md-primary)]" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300 line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function ContentView({
  adConfig,
  readArticleIds,
  unlockedArticleIds,
  onMarkRead,
  onImpressionRecorded,
  onRequestRewardedUnlock,
  onNavigateSettings,
}: ContentViewProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<'Semua' | Article['category']>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base');

  const filteredArticles = useMemo(() => {
    return PUBLISHER_ARTICLES.filter((art) => {
      const matchCat =
        selectedCategory === 'Semua' || art.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        art.title.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

  const activeArticle = PUBLISHER_ARTICLES.find((a) => a.id === activeArticleId);

  const handleOpenArticle = (article: Article) => {
    setActiveArticleId(article.id);
    onMarkRead(article.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (activeArticle) {
    const isUnlocked = unlockedArticleIds.includes(activeArticle.id);
    const proseSizeClass =
      fontSize === 'sm'
        ? 'text-[15px] leading-relaxed'
        : fontSize === 'lg'
          ? 'text-[18px] leading-relaxed'
          : 'text-[16px] leading-[1.7]';

    return (
      <article className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveArticleId(null)}
            className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--md-surface-container-high)] text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Daftar</span>
          </button>

          <div
            role="group"
            aria-label="Ukuran huruf bacaan"
            className="flex items-center gap-1 p-1 rounded-xl bg-[var(--md-surface-container)]"
          >
            <Type className="w-4 h-4 text-slate-500 ml-2 mr-1" aria-hidden="true" />
            {(
              [
                { id: 'sm', label: 'Kecil' },
                { id: 'base', label: 'Sedang' },
                { id: 'lg', label: 'Besar' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFontSize(opt.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors ${
                  fontSize === opt.id
                    ? 'bg-[var(--md-surface-container-high)] text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-[var(--md-primary)]">
              {activeArticle.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeArticle.readTimeMinutes} menit baca</span>
            <span aria-hidden="true">·</span>
            <span>{activeArticle.publishedAt}</span>
            <span aria-hidden="true">·</span>
            <span>Oleh {activeArticle.author}</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            {activeArticle.title}
          </h1>

          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {activeArticle.summary}
          </p>
        </header>

        <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 aspect-[16/9]">
          <ArticleCover
            src={activeArticle.imageUrl}
            alt={activeArticle.title}
            className="w-full h-full object-cover"
          />
        </div>

        <div className={`space-y-5 text-slate-800 dark:text-slate-200 max-w-[65ch] ${proseSizeClass}`}>
          {activeArticle.paragraphs.map((p, index) => (
            <p key={index}>{p}</p>
          ))}
        </div>

        {/* Voluntary Rewarded Ad Bonus Takeaway Card */}
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-[var(--md-surface-container)] p-5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Award className="w-5 h-5 text-[var(--md-primary)] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {activeArticle.exclusiveTakeawayTitle}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {isUnlocked
                    ? 'Ringkasan praktis terbuka melalui dukungan sukarela Anda.'
                    : 'Opsional: tonton 1 iklan singkat secara sukarela untuk membuka checklist praktis artikel ini.'}
                </p>
              </div>
            </div>
          </div>

          {isUnlocked ? (
            <ul className="space-y-2.5 pt-1">
              {activeArticle.exclusiveTakeawayPoints.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Tidak memengaruhi artikel utama di atas.
              </span>
              <button
                type="button"
                onClick={() => onRequestRewardedUnlock(activeArticle)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-sm font-semibold transition-colors flex items-center gap-2"
              >
                <PlayCircle className="w-4 h-4" />
                <span>Buka Ringkasan (Rewarded Ad)</span>
              </button>
            </div>
          )}
        </section>

        {/* Non-intrusive Ethical Banner Placement at the Bottom of Reader */}
        <BannerAdSlot
          placement={`reader_${activeArticle.id}`}
          adConfig={adConfig}
          onImpressionRecorded={onImpressionRecorded}
          onNavigateSettings={onNavigateSettings}
        />
      </article>
    );
  }

  return (
    <div className="space-y-6">
      <section className="space-y-1 max-w-2xl">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Ruang Baca Konten
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Pilih artikel untuk menikmati pengalaman baca yang nyaman, bersih, dan terukur.
        </p>
      </section>

      {/* Search & Category Segmented Filters */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)]'
                    : 'bg-[var(--md-surface-container-high)] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <label className="relative block w-full md:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul atau topik..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--md-surface-container-high)] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          />
        </label>
      </section>

      {/* Articles Grid */}
      {filteredArticles.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-[var(--md-surface-container-high)] p-8 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            Tidak ada artikel yang cocok dengan pencarian Anda.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Semua');
              setSearchQuery('');
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#eef2f8] dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Tampilkan Semua Artikel
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredArticles.map((article) => {
            const isRead = readArticleIds.includes(article.id);
            const isUnlocked = unlockedArticleIds.includes(article.id);
            return (
              <article
                key={article.id}
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-[var(--md-surface-container-high)] overflow-hidden flex flex-col justify-between transition-colors hover:border-blue-300 dark:hover:border-blue-700"
              >
                <button
                  type="button"
                  onClick={() => handleOpenArticle(article)}
                  className="text-left flex-1 flex flex-col focus:outline-none group"
                >
                  <div className="w-full aspect-[4/3] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                    <ArticleCover
                      src={article.imageUrl}
                      alt={article.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5 space-y-2.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-[var(--md-primary)]">
                        {article.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readTimeMinutes} mnt baca</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.publishedAt}</span>
                    </div>

                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#1a56db] dark:group-hover:text-blue-400 transition-colors">
                      {article.title}
                    </h2>

                    <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {article.summary}
                    </p>
                  </div>
                </button>

                <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {isRead ? 'Sudah dibaca' : 'Belum dibaca'}
                    {isUnlocked ? ' · Bonus terbuka' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenArticle(article)}
                    className="min-h-[36px] px-3 rounded-lg font-semibold text-[var(--md-primary)] hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                  >
                    Baca Artikel
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Non-intrusive Ethical Banner Placement below feed */}
      <BannerAdSlot
        placement="content_feed_bottom"
        adConfig={adConfig}
        onImpressionRecorded={onImpressionRecorded}
        onNavigateSettings={onNavigateSettings}
      />
    </div>
  );
}
