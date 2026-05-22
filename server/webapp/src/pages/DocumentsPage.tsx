import { useState, useEffect, useCallback, useMemo } from 'react';
import { documentService, type DocumentTemplate, type GeneratedDocument } from '@/services/documents';
import { demarcheService, type DemarcheListItem } from '@/services/demarches';
import { useAuth, useToast, useLanguage } from '@/context';
import { 
  HiOutlineDocumentText, 
  HiOutlineDocumentDuplicate,
  HiOutlineDownload,
  HiOutlineTrash,
  HiOutlineSearch,
  HiOutlineFilter,
  HiOutlineClock,
  HiOutlineCheckCircle,
  HiOutlineFolder
} from 'react-icons/hi';
import { FiFileText, FiChevronDown, FiX, FiFile } from 'react-icons/fi';
import '../styles/DocumentsPage.css';

type GenDoc = GeneratedDocument;
type Tab = 'templates' | 'my-documents';

export default function DocumentsPage() {
  useAuth();
  const { addToast } = useToast();
  const { t, language } = useLanguage();
  const [tab, setTab] = useState<Tab>('templates');
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [myDocs, setMyDocs] = useState<GenDoc[]>([]);
  const [demarches, setDemarches] = useState<DemarcheListItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDemarche, setSelectedDemarche] = useState<number | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [showDemarcheDropdown, setShowDemarcheDropdown] = useState(false);

  const dateLocale = language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : language === 'sw' ? 'sw-KE' : 'fr-FR';

  const fetchTemplates = useCallback(async () => {
    try {
      const { data } = await documentService.getTemplates();
      const list = Array.isArray(data) ? data : (data as any).results ?? [];
      setTemplates(list);
    } catch { /* global handler */ }
  }, []);

  const fetchMyDocs = useCallback(async () => {
    try {
      const { data } = await documentService.getGenerated();
      const list = Array.isArray(data) ? data : (data as any).results ?? [];
      setMyDocs(list);
    } catch { /* global handler */ }
  }, []);

  const fetchDemarches = useCallback(async () => {
    try {
      const { data } = await demarcheService.getDemarches();
      const list = Array.isArray(data) ? data : (data as any).results ?? [];
      setDemarches(list);
    } catch { /* global handler */ }
  }, []);

  useEffect(() => {
    fetchDemarches();
  }, [fetchDemarches, language]);

  useEffect(() => {
    setLoading(true);
    if (tab === 'templates') {
      fetchTemplates().finally(() => setLoading(false));
    } else {
      fetchMyDocs().finally(() => setLoading(false));
    }
  }, [tab, fetchTemplates, fetchMyDocs, language]);

  // Get unique template types
  const templateTypes = useMemo(() => {
    const types = new Set(templates.map(t => t.template_type || 'Général'));
    return Array.from(types);
  }, [templates]);

  // Filtered templates
  const filteredTemplates = useMemo(() => {
    return templates.filter(t => {
      const matchesSearch = !searchQuery || 
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDemarche = !selectedDemarche || t.demarche === selectedDemarche;
      const matchesType = !selectedType || (t.template_type || 'Général') === selectedType;
      return matchesSearch && matchesDemarche && matchesType;
    });
  }, [templates, searchQuery, selectedDemarche, selectedType]);

  // Filtered docs
  const filteredDocs = useMemo(() => {
    return myDocs.filter(d => {
      const matchesSearch = !searchQuery || 
        d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.template_name?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [myDocs, searchQuery]);

  const handleDelete = async (id: string) => {
    try {
      await documentService.deleteDocument(id);
      setMyDocs(prev => prev.filter(d => d.id !== id));
      addToast('success', t('documents.toast.deleted'));
    } catch { /* global handler */ }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedDemarche(null);
    setSelectedType(null);
  };

  const hasActiveFilters = searchQuery || selectedDemarche || selectedType;

  const statusConfig: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
    draft: { label: t('documents.status.draft'), icon: <HiOutlineClock />, className: 'status-draft' },
    generated: { label: t('documents.status.generated'), icon: <HiOutlineCheckCircle />, className: 'status-generated' },
    downloaded: { label: t('documents.status.downloaded'), icon: <HiOutlineDownload />, className: 'status-downloaded' },
    verified: { label: t('documents.status.verified'), icon: <HiOutlineCheckCircle />, className: 'status-verified' },
  };

  // Template type labels
  const templateTypeLabels: Record<string, { label: string; icon: React.ReactNode }> = {
    form: { label: t('documents.types.form'), icon: <FiFile /> },
    letter: { label: t('documents.types.letter'), icon: <FiFileText /> },
    certificate: { label: t('documents.types.certificate'), icon: <HiOutlineCheckCircle /> },
    declaration: { label: t('documents.types.declaration'), icon: <HiOutlineDocumentText /> },
    receipt: { label: t('documents.types.receipt'), icon: <HiOutlineDocumentDuplicate /> },
  };

  const getTemplateTypeLabel = (type: string) => {
    return templateTypeLabels[type] || { label: type || t('documents.types.general'), icon: <FiFile /> };
  };

  const handleDownloadTemplate = (templateFile: string, templateName: string) => {
    const link = document.createElement('a');
    link.href = templateFile;
    link.download = templateName || 'template';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('success', t('documents.toast.downloadStarted'));
  };

  return (
    <div className="documents-page">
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
          <h1>{t('documents.hero.title')}</h1>
          <p className="demarches-hero-sub">
            {t('documents.hero.subtitle')}
          </p>
        </div>
      </section>

      {/* Tabs & Filters Section */}
      <section className="docs-controls">
        <div className="docs-tabs">
          <button 
            className={`docs-tab ${tab === 'templates' ? 'active' : ''}`} 
            onClick={() => setTab('templates')}
          >
            <HiOutlineDocumentDuplicate />
            <span>{t('documents.tabs.templates')}</span>
            <span className="docs-tab-count">{templates.length}</span>
          </button>
        </div>

        <div className="docs-filters">
          {/* Search */}
          <div className="docs-search">
            <HiOutlineSearch className="docs-search-icon" />
            <input
              type="text"
              placeholder={t('documents.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="docs-search-input"
            />
            {searchQuery && (
              <button className="docs-search-clear" onClick={() => setSearchQuery('')}>
                <FiX />
              </button>
            )}
          </div>

          {/* Demarche Filter (only for templates) */}
          {tab === 'templates' && (
            <>
              <div className="docs-filter-dropdown">
                <button 
                  className={`docs-filter-btn ${selectedDemarche ? 'active' : ''}`}
                  onClick={() => setShowDemarcheDropdown(!showDemarcheDropdown)}
                >
                  <HiOutlineFilter />
                  <span>{selectedDemarche ? demarches.find(d => d.id === selectedDemarche)?.display_title?.slice(0, 20) + '...' : t('documents.filters.procedure')}</span>
                  <FiChevronDown className={showDemarcheDropdown ? 'rotated' : ''} />
                </button>
                {showDemarcheDropdown && (
                  <div className="docs-dropdown-menu">
                    <div 
                      className={`docs-dropdown-item ${!selectedDemarche ? 'active' : ''}`}
                      onClick={() => { setSelectedDemarche(null); setShowDemarcheDropdown(false); }}
                    >
                      {t('documents.filters.allProcedures')}
                    </div>
                    {demarches.map(d => (
                      <div 
                        key={d.id}
                        className={`docs-dropdown-item ${selectedDemarche === d.id ? 'active' : ''}`}
                        onClick={() => { setSelectedDemarche(d.id); setShowDemarcheDropdown(false); }}
                      >
                        {d.display_title}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Type Filter */}
              <div className="docs-type-filters">
                <button 
                  className={`docs-type-btn ${!selectedType ? 'active' : ''}`}
                  onClick={() => setSelectedType(null)}
                >
                  {t('common.all')}
                </button>
                {templateTypes.map(type => (
                  <button 
                    key={type}
                    className={`docs-type-btn ${selectedType === type ? 'active' : ''}`}
                    onClick={() => setSelectedType(type)}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Clear Filters */}
          {hasActiveFilters && (
            <button className="docs-clear-filters" onClick={clearFilters}>
              <FiX /> {t('documents.filters.clear')}
            </button>
          )}
        </div>
      </section>

      {/* Content */}
      <section className="docs-content">
        {loading ? (
          <div className="docs-loading">
            <div className="docs-spinner" />
            <p>{t('documents.loading')}</p>
          </div>
        ) : tab === 'templates' ? (
          filteredTemplates.length === 0 ? (
            <div className="docs-empty">
              <HiOutlineDocumentText className="docs-empty-icon" />
              <h3>{t('documents.empty.templates.title')}</h3>
              <p>
                {hasActiveFilters 
                  ? t('documents.empty.templates.filteredDescription')
                  : t('documents.empty.templates.description')
                }
              </p>
              {hasActiveFilters && (
                <button className="btn btn-outline" onClick={clearFilters}>
                  {t('documents.filters.clear')}
                </button>
              )}
            </div>
          ) : (
            <div className="docs-grid">
              {filteredTemplates.map((t_item, index) => {
                const typeInfo = getTemplateTypeLabel(t_item.template_type);
                return (
                <article 
                  key={t_item.id} 
                  className="docs-card"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="docs-card-header">
                    <div className="docs-card-icon">
                      {typeInfo.icon}
                    </div>
                    <div className="docs-card-badges">
                      <span className="docs-card-type">
                        {typeInfo.icon}
                        {typeInfo.label}
                      </span>
                      {t_item.is_active && <span className="docs-card-active">{t('documents.badges.active')}</span>}
                      {t_item.is_premium && <span className="docs-card-premium">{t('documents.badges.premium')}</span>}
                    </div>
                  </div>
                  <div className="docs-card-body">
                    <h3 className="docs-card-title">{t_item.name}</h3>
                    <p className="docs-card-desc">{t_item.description || t('documents.noDescription')}</p>
                    {t_item.demarche_title && (
                      <div className="docs-card-demarche">
                        <HiOutlineFolder />
                        <span>{t_item.demarche_title}</span>
                      </div>
                    )}
                  </div>
                  <div className="docs-card-footer docs-card-actions">
                    {/* Download template file if available */}
                    {t_item.template_file && (
                      <button
                        className="docs-action-btn download"
                        onClick={() => handleDownloadTemplate(t_item.template_file!, t_item.name)}
                      >
                        <HiOutlineDownload />
                        {t('common.download')}
                      </button>
                    )}
                  </div>
                </article>
                );
              })}
            </div>
          )
        ) : (
          filteredDocs.length === 0 ? (
            <div className="docs-empty">
              <HiOutlineFolder className="docs-empty-icon" />
              <h3>{t('documents.empty.myDocs.title')}</h3>
              <p>{t('documents.empty.myDocs.description')}</p>
              <button className="btn btn-primary" onClick={() => setTab('templates')}>
                <HiOutlineDocumentDuplicate />
                {t('documents.viewTemplates')}
              </button>
            </div>
          ) : (
            <div className="docs-grid">
              {filteredDocs.map((d, index) => {
                const status = statusConfig[d.status] || statusConfig.draft;
                return (
                  <article 
                    key={d.id} 
                    className="docs-card docs-card-generated"
                    style={{ animationDelay: `${index * 0.05}s` }}
                  >
                    <div className="docs-card-header">
                      <div className="docs-card-icon generated">
                        <FiFileText />
                      </div>
                      <span className={`docs-card-status ${status.className}`}>
                        {status.icon}
                        {status.label}
                      </span>
                    </div>
                    <div className="docs-card-body">
                      <h3 className="docs-card-title">{d.title}</h3>
                      {d.template_name && (
                        <p className="docs-card-template">
                          {t('documents.template')}: {d.template_name}
                        </p>
                      )}
                      <div className="docs-card-date">
                        <HiOutlineClock />
                        <span>{t('documents.createdOn')} {new Date(d.created_at).toLocaleDateString(dateLocale, { 
                          day: 'numeric', 
                          month: 'long', 
                          year: 'numeric' 
                        })}</span>
                      </div>
                    </div>
                    <div className="docs-card-footer docs-card-actions">
                      {d.generated_file && (
                        <a 
                          href={d.generated_file} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="docs-action-btn download"
                        >
                          <HiOutlineDownload />
                          {t('common.download')}
                        </a>
                      )}
                      <button 
                        className="docs-action-btn delete"
                        onClick={() => handleDelete(d.id)}
                      >
                        <HiOutlineTrash />
                        {t('common.delete')}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        )}
      </section>
    </div>
  );
}
