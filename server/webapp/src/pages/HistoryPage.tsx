import { useState, useMemo, type ReactElement } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useHistory, useToast, useLanguage } from '@/context';
import type { HistoryEntry } from '@/services/history';
import { FaEye, FaHourglassHalf, FaCheckCircle, FaBan, FaInbox, FaSearch, FaCalendarAlt, FaFlagCheckered, FaStopwatch, FaTrashAlt } from 'react-icons/fa';
import { FiX } from 'react-icons/fi';
import { HiOutlineClipboardList, HiOutlineClipboardCheck, HiOutlineClock, HiOutlineDocumentText } from 'react-icons/hi';
import Badge from '@/components/common/Badge';

/* ── Constants ──────────────────────────────────────────────── */
const STATUS_ICONS: Record<string, ReactElement> = {
  consulted: <FaEye color="var(--color-success, #22c55e)" />,
  in_progress: <FaHourglassHalf color="var(--color-warning, #f59e0b)" />,
  completed: <FaCheckCircle color="var(--color-primary, #2563EB)" />,
  abandoned: <FaBan color="var(--color-error, #ef4444)" />,
};

type SortKey = 'recent' | 'oldest' | 'alpha';

/* ── Component ──────────────────────────────────────────────── */
export default function HistoryPage() {
  const { entries, isLoading, markComplete, markAbandon, removeEntry } = useHistory();
  const { addToast } = useToast();
  const { t, language } = useLanguage();
  const location = useLocation();
  const isRecentPage = location.pathname === '/demarches-recentes';

  const [filter, setFilter] = useState<string>('all');
  const [sort, setSort] = useState<SortKey>('recent');
  const [search, setSearch] = useState('');
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Translation labels
  const STATUS_LABELS: Record<string, string> = {
    consulted: t('history.status.consulted'),
    in_progress: t('history.status.inProgress'),
    completed: t('history.status.completed'),
    abandoned: t('history.status.abandoned'),
  };
  const SORT_OPTIONS = [
    { value: 'recent', label: t('history.sort.recent') },
    { value: 'oldest', label: t('history.sort.oldest') },
    { value: 'alpha', label: t('history.sort.alpha') },
  ];

  // Helper functions with translations
  const dateLocale = language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : language === 'sw' ? 'sw-KE' : 'fr-FR';
  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString(dateLocale, { day: 'numeric', month: 'long', year: 'numeric' });
  };
  const timeAgo = (iso: string): string => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return t('history.timeAgo.minutes', { count: mins });
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return t('history.timeAgo.hours', { count: hrs });
    const days = Math.floor(hrs / 24);
    if (days < 30) return t('history.timeAgo.days', { count: days });
    const months = Math.floor(days / 30);
    return t('history.timeAgo.months', { count: months });
  };
  const durationLabel = (start: string, end: string | null): string => {
    const endDate = end ? new Date(end) : new Date();
    const days = Math.ceil((endDate.getTime() - new Date(start).getTime()) / 86400000);
    if (days < 1) return t('history.duration.today');
    if (days === 1) return t('history.duration.oneDay');
    if (days < 30) return t('history.duration.days', { count: days });
    const months = Math.floor(days / 30);
    return months === 1 ? t('history.duration.oneMonth') : t('history.duration.months', { count: months });
  };

  // Stats
  const stats = useMemo(() => ({
    total: entries.length,
    consulted: entries.filter(e => e.status === 'consulted').length,
    in_progress: entries.filter(e => e.status === 'in_progress').length,
    completed: entries.filter(e => e.status === 'completed').length,
    abandoned: entries.filter(e => e.status === 'abandoned').length,
  }), [entries]);

  // Filtered + sorted
  const displayed = useMemo(() => {
    let list = filter === 'all' ? [...entries] : entries.filter(e => e.status === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(e =>
        e.demarche_title.toLowerCase().includes(q) ||
        (e.demarche_category && e.demarche_category.toLowerCase().includes(q))
      );
    }
    switch (sort) {
      case 'oldest': list.sort((a, b) => new Date(a.started_at).getTime() - new Date(b.started_at).getTime()); break;
      case 'alpha': list.sort((a, b) => a.demarche_title.localeCompare(b.demarche_title, 'fr')); break;
      default: list.sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());
    }
    return list;
  }, [entries, filter, sort, search]);

  // Actions
  const handleAction = async (id: number, action: 'complete' | 'abandon' | 'remove') => {
    setActionLoading(id);
    try {
      if (action === 'complete') { await markComplete(id); addToast('success', t('history.toast.completed')); }
      else if (action === 'abandon') { await markAbandon(id); addToast('info', t('history.toast.abandoned')); }
      else { await removeEntry(id); addToast('success', t('history.toast.removed')); }
      setConfirmId(null);
    } catch { /* global handler */ }
    finally { setActionLoading(null); }
  };

  // Loading
  if (isLoading) {
    return (
      <div className="page">
        <div className="loader"><div className="spinner" /><p>{t('history.loading')}</p></div>
      </div>
    );
  }

  return (
    <div className="page hist-page">
      {/* Hero */}
      <section className="demarches-hero">
        <div className="demarches-hero-decor" aria-hidden="true">
          <span className="lp-float-doc lp-float-1"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-2"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-3"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-4"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-5"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-6"><HiOutlineDocumentText /></span>
        </div>
        <div className="demarches-hero-content">
          <h1>{isRecentPage ? t('landing.recentDemarches') : t('history.hero.title')}</h1>
          <p className="demarches-hero-sub">{t('history.hero.subtitle')}</p>
        </div>
      </section>

      <div className="hist-main-content">
        {/* ═══ Stats Cards ═══ */}
        {entries.length > 0 && (
          <div className="hist-stats">
            <div className={`hist-stat ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
              <span className="hist-stat-icon"><HiOutlineClipboardList /></span>
              <div>
                <strong>{stats.total}</strong>
                <span>{t('history.stats.total')}</span>
              </div>
            </div>
            <div className={`hist-stat hist-stat-progress ${filter === 'in_progress' ? 'active' : ''}`} onClick={() => setFilter('in_progress')}>
              <span className="hist-stat-icon"><HiOutlineClock /></span>
              <div>
                <strong>{stats.in_progress}</strong>
                <span>{t('history.stats.inProgress')}</span>
              </div>
            </div>
            <div className={`hist-stat hist-stat-done ${filter === 'completed' ? 'active' : ''}`} onClick={() => setFilter('completed')}>
              <span className="hist-stat-icon"><HiOutlineClipboardCheck /></span>
              <div>
                <strong>{stats.completed}</strong>
                <span>{t('history.stats.completed')}</span>
              </div>
            </div>
            <div className={`hist-stat hist-stat-consult ${filter === 'consulted' ? 'active' : ''}`} onClick={() => setFilter('consulted')}>
              <span className="hist-stat-icon"><FaEye /></span>
              <div>
                <strong>{stats.consulted}</strong>
                <span>{t('history.stats.consulted')}</span>
              </div>
            </div>
            <div className={`hist-stat hist-stat-abandon ${filter === 'abandoned' ? 'active' : ''}`} onClick={() => setFilter('abandoned')}>
              <span className="hist-stat-icon"><FaBan /></span>
              <div>
                <strong>{stats.abandoned}</strong>
                <span>{t('history.stats.abandoned')}</span>
              </div>
            </div>
          </div>
        )}

        {/* ═══ Toolbar: search + sort ═══ */}
        {entries.length > 0 && (
          <div className="hist-toolbar">
            <div className="hist-search-wrap">
              <span className="hist-search-icon"><FaSearch /></span>
              <input
                type="text"
                placeholder={t('history.searchPlaceholder')}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="hist-search"
              />
              {search && (
                <button className="hist-search-clear" onClick={() => setSearch('')} aria-label={t('common.clear')}><FiX /></button>
              )}
            </div>
            <select
              value={sort}
              onChange={e => setSort(e.target.value as SortKey)}
              className="hist-sort"
            >
              {SORT_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        )}

        {/* ═══ Results info ═══ */}
        {entries.length > 0 && (
          <div className="hist-results-info">
            {t('history.resultsCount', { count: displayed.length })}
            {filter !== 'all' && ` · ${STATUS_LABELS[filter]}`}
            {search && ` · "${search}"`}
          </div>
        )}

        {/* ═══ List ═══ */}
        {entries.length === 0 ? (
          <div className="hist-empty">
            <div className="hist-empty-icon"><FaInbox size={48} /></div>
            <h2>{t('history.empty.title')}</h2>
            <p>{t('history.empty.description')}</p>
            <Link to="/demarches" className="btn btn-accent">{t('history.empty.exploreButton')}</Link>
          </div>
        ) : displayed.length === 0 ? (
          <div className="hist-empty">
            <div className="hist-empty-icon"><FaSearch size={40} /></div>
            <h2>{t('history.noResults.title')}</h2>
            <p>{t('history.noResults.description')}</p>
            <button className="btn btn-secondary" onClick={() => { setFilter('all'); setSearch(''); }}>
              {t('history.noResults.resetButton')}
            </button>
          </div>
        ) : (
          <div className="hist-list">
            {displayed.map((entry, index) => (
              <HistoryCard
                key={entry.id}
                entry={entry}
                isConfirming={confirmId === entry.id}
                isLoading={actionLoading === entry.id}
                onConfirmToggle={() => setConfirmId(confirmId === entry.id ? null : entry.id)}
                onAction={(action) => handleAction(entry.id, action)}
                animationDelay={index * 0.05}
                t={t}
                formatDate={formatDate}
                timeAgo={timeAgo}
                durationLabel={durationLabel}
                STATUS_LABELS={STATUS_LABELS}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── HistoryCard sub-component ──────────────────────────────── */
interface CardProps {
  entry: HistoryEntry;
  isConfirming: boolean;
  isLoading: boolean;
  onConfirmToggle: () => void;
  onAction: (action: 'complete' | 'abandon' | 'remove') => void;
  animationDelay?: number;
  t: (key: string, params?: Record<string, string | number>) => string;
  formatDate: (iso: string) => string;
  timeAgo: (iso: string) => string;
  durationLabel: (start: string, end: string | null) => string;
  STATUS_LABELS: Record<string, string>;
}

function HistoryCard({ entry, isConfirming, isLoading, onConfirmToggle, onAction, animationDelay = 0, t, formatDate, timeAgo, durationLabel, STATUS_LABELS }: CardProps) {
  const isActive = entry.status === 'in_progress' || entry.status === 'consulted';

  return (
    <div 
      className={`hist-card hist-card-${entry.status}`}
      style={{ animationDelay: `${animationDelay}s` }}
    >
      {/* Top row */}
      <div className="hist-card-top">
        <div className="hist-card-left">
          <span className="hist-card-status-icon">{STATUS_ICONS[entry.status]}</span>
          <div>
            <Link to={`/demarches/${entry.demarche}`} className="hist-card-title">
              {entry.demarche_title}
            </Link>
            {entry.demarche_category && (
              <span className="hist-card-category">{entry.demarche_category}</span>
            )}
          </div>
        </div>
        <Badge className={`badge badge-${entry.status}`}>{STATUS_LABELS[entry.status]}</Badge>
      </div>

      {/* Meta row */}
      <div className="hist-card-meta">
        <div className="hist-card-meta-item">
          <span className="hist-meta-icon"><FaCalendarAlt /></span>
          <span>{t('history.card.startDate')} {formatDate(entry.started_at)}</span>
        </div>
        {entry.completed_at && (
          <div className="hist-card-meta-item">
            <span className="hist-meta-icon"><FaFlagCheckered /></span>
            <span>{t('history.card.endDate')} {formatDate(entry.completed_at)}</span>
          </div>
        )}
        <div className="hist-card-meta-item">
          <span className="hist-meta-icon"><FaStopwatch /></span>
          <span>{t('history.card.duration')} {durationLabel(entry.started_at, entry.completed_at)}</span>
        </div>
        <div className="hist-card-meta-item hist-card-ago">
          {timeAgo(entry.completed_at || entry.started_at)}
        </div>
      </div>

      {/* Progress visual for active entries */}
      {isActive && (
        <div className="hist-card-progress">
          <div className="hist-progress-bar">
            <div
              className="hist-progress-fill"
              style={{
                width: entry.status === 'in_progress' ? '60%' : '20%',
                background: entry.status === 'in_progress' ? 'var(--color-primary)' : '#ccc',
              }}
            />
          </div>
          <span className="hist-progress-label">
            {entry.status === 'in_progress' ? t('history.card.progressInProgress') : t('history.card.progressConsulted')}
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="hist-card-actions">
        <Link to={`/demarches/${entry.demarche}`} className="btn btn-sm btn-secondary">
          {t('history.card.viewButton')}
        </Link>

        {!isConfirming ? (
          <>
            {entry.status === 'in_progress' && (
              <button
                className="btn btn-sm btn-success"
                onClick={() => onAction('complete')}
                disabled={isLoading}
              >
                {isLoading ? '...' : t('history.card.completeButton')}
              </button>
            )}
            {isActive && (
              <button
                className="btn btn-sm btn-warning"
                onClick={() => onAction('abandon')}
                disabled={isLoading}
              >
                {t('history.card.abandonButton')}
              </button>
            )}
            <button
              className="btn btn-sm btn-ghost"
              onClick={onConfirmToggle}
              title={t('common.delete')}
              aria-label={t('common.delete')}
            >
              <FaTrashAlt />
            </button>
          </>
        ) : (
          <div className="hist-confirm">
            <span>{t('history.card.confirmDelete')}</span>
            <button
              className="btn btn-sm btn-danger"
              onClick={() => onAction('remove')}
              disabled={isLoading}
            >
              {isLoading ? '...' : t('common.confirm')}
            </button>
            <button className="btn btn-sm btn-secondary" onClick={onConfirmToggle}>
              {t('common.cancel')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
