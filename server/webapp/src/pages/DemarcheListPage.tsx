import { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { demarcheService, type Category, type DemarcheListItem, type PaginatedResponse } from '@/services/demarches';
import { useLanguage } from '@/context';
import { HiOutlineClock, HiOutlineEye, HiOutlineSearch, HiOutlineDocumentText } from 'react-icons/hi';
import { FiAlertTriangle, FiX } from 'react-icons/fi';
import { BsBuilding } from 'react-icons/bs';

export default function DemarcheListPage() {
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<PaginatedResponse<DemarcheListItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Filter state from URL
  const query = searchParams.get('search') || '';
  const categoryFilter = searchParams.get('category') || '';
  const cityFilter = searchParams.get('city') || '';
  const page = searchParams.get('page') || '1';

  // Load categories when language changes
  useEffect(() => {
    demarcheService
      .getCategories()
      .then(({ data }) => setCategories(Array.isArray(data) ? data : (data as any).results ?? []))
      .catch(() => { /* non-blocking */ });
  }, [language]);

  // Fetch demarches when filters change
  useEffect(() => {
    setLoading(true);
    setError(null);
    const params: Record<string, string> = {};
    if (query) params.search = query;
    if (categoryFilter) params.category = categoryFilter;
    if (cityFilter) params.city = cityFilter;
    if (page !== '1') params.page = page;

    demarcheService.getDemarches(params)
      .then(({ data }) => setData({ ...data, results: data.results ?? [] }))
      .catch(() => setError(t('demarches.errorLoad')))
      .finally(() => setLoading(false));
  }, [query, categoryFilter, cityFilter, page, language, t]);

  // Sync search input when URL changes externally
  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  const updateFilter = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page');
    setSearchParams(params);
  }, [searchParams, setSearchParams]);

  const handleSearchInput = (value: string) => {
    setSearchInput(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => updateFilter('search', value), 400);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const goToPage = (p: number) => {
    const params = new URLSearchParams(searchParams);
    if (p > 1) params.set('page', String(p));
    else params.delete('page');
    setSearchParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentPage = Number(page);
  const totalPages = data ? Math.ceil(data.count / 20) : 1;
  const hasFilters = !!(query || categoryFilter || cityFilter);

  return (
    <div className="page demarches-page">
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
          <h1>{t('demarches.title')}</h1>
          <p className="demarches-hero-sub">
            {t('demarches.subtitle')}
          </p>
        </div>
      </section>

      {/* Filters bar */}
      <div className="filters-bar demarches-filters">
        <div className="filter-group filter-search">
          <label htmlFor="search-input" className="filter-label">{t('common.search')}</label>
          <input
            id="search-input"
            type="text"
            placeholder={t('demarches.searchPlaceholder')}
            value={searchInput}
            onChange={(e) => handleSearchInput(e.target.value)}
            className="filter-input"
          />
        </div>

        <div className="filter-group filter-categories-wrap">
          <label className="filter-label">{t('demarches.category')}</label>
          <div className="category-chips">
            <button
              type="button"
              className={`category-chip${categoryFilter === '' ? ' category-chip--active' : ''}`}
              onClick={() => updateFilter('category', '')}
            >
              {t('demarches.allCategories')}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`category-chip${String(c.id) === categoryFilter ? ' category-chip--active' : ''}`}
                onClick={() => updateFilter('category', String(c.id))}
              >
                {c.display_name} ({c.demarches_count})
              </button>
            ))}
          </div>
        </div>

        {hasFilters && (
          <button onClick={clearAllFilters} className="btn btn-sm btn-secondary filter-reset">
            <FiX /> {t('demarches.reset')}
          </button>
        )}
      </div>

      {/* Results count & active filters */}
      {data && !loading && (
        <div className="results-summary">
          <p className="results-count">
            {data.count} {t('demarches.procedureCount', { count: data.count })}
          </p>
          {hasFilters && (
            <div className="active-filters">
              {query && <span className="active-filter" onClick={() => { setSearchInput(''); updateFilter('search', ''); }}>{t('common.search')} : « {query} » <FiX /></span>}
              {categoryFilter && <span className="active-filter" onClick={() => updateFilter('category', '')}>{categories.find(c => String(c.id) === categoryFilter)?.display_name || t('demarches.category')} <FiX /></span>}
            </div>
          )}
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="error-state">
          <p className="error-icon"><FiAlertTriangle /></p>
          <p>{error}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary btn-sm">{t('demarches.retry')}</button>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="loader">
          <div className="spinner" />
          <p>{t('demarches.loading')}</p>
        </div>
      )}

      {/* Results grid */}
      {!loading && !error && data && (
        <>
          {data.results.length > 0 ? (
            <div className="card-grid demarches-grid">
              {data.results.map((d) => (
                <Link key={d.id} to={`/demarches/${d.id}`} className="card demarche-card">
                  {d.thumbnail && (
                    <div className="demarche-card-thumb">
                      <img src={d.thumbnail} alt="" />
                    </div>
                  )}
                  <div className="demarche-card-body">
                    <h3>{d.display_title}</h3>
                    <p className="demarche-card-desc">{d.display_description}</p>
                    <div className="card-footer">
                      {d.category_name && <span className="card-cat">{d.category_name}</span>}
                      {d.estimated_time && <span className="card-meta"><HiOutlineClock /> {d.estimated_time}</span>}
                      {d.administration && <span className="card-meta"><BsBuilding /> {d.administration}</span>}
                    </div>
                    <div className="demarche-card-views">
                      <HiOutlineEye /> {d.views_count} {t('demarches.viewCount', { count: d.views_count })}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p className="empty-icon"><HiOutlineSearch /></p>
              <h3>{t('demarches.noResults')}</h3>
              <p>{t('demarches.noResultsDesc')}</p>
              {hasFilters && (
                <button onClick={clearAllFilters} className="btn btn-primary btn-sm">
                  {t('demarches.clearFilters')}
                </button>
              )}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={!data.previous}
                className="btn btn-sm"
              >
                ← {t('common.previous')}
              </button>

              <div className="pagination-pages">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
                  .reduce<(number | '...')[]>((acc, p, i, arr) => {
                    if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push('...');
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((p, i) =>
                    p === '...' ? (
                      <span key={`e${i}`} className="pagination-ellipsis">…</span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => goToPage(p)}
                        className={`btn btn-sm pagination-btn ${p === currentPage ? 'pagination-active' : ''}`}
                      >
                        {p}
                      </button>
                    )
                  )}
              </div>

              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={!data.next}
                className="btn btn-sm"
              >
                {t('common.next')} →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
