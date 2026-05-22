import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FiSearch, FiMapPin, FiEye, FiStar,
  FiBriefcase, FiGrid, FiList, FiX, FiChevronRight,
  FiFilter, FiCheck, FiFileText
} from 'react-icons/fi';
import { HiOutlineOfficeBuilding, HiOutlineDocumentText } from 'react-icons/hi';
import directoryService from '../services/directory';
import type { BusinessCategory, BusinessListItem } from '../services/directory';
import { useAuth, useLanguage } from '../context';
import useSeenBusinesses from '../hooks/useSeenBusinesses';
import '../styles/DirectoryPage.css';

const DirectoryPage: React.FC = () => {
  useAuth();
  const { t, language } = useLanguage();
  const { hasNewPosts, markAsSeen, getNewPostsCount } = useSeenBusinesses();
  const [businesses, setBusinesses] = useState<BusinessListItem[]>([]);
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');

  // Handle business card click - mark as seen
  const handleBusinessClick = (business: BusinessListItem) => {
    markAsSeen(business.slug, business.posts_count);
  };

  useEffect(() => {
    loadData();
  }, [language]);

  useEffect(() => {
    loadBusinesses();
  }, [selectedCategory, searchTerm, language]);

  const loadData = async () => {
    try {
      const categoriesData = await directoryService.getCategories();
      setCategories(categoriesData);
      await loadBusinesses();
    } catch (error) {
      console.error('Error loading directory data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadBusinesses = async () => {
    try {
      const params: { category_slug?: string; search?: string } = {};
      if (selectedCategory) params.category_slug = selectedCategory;
      if (searchTerm) params.search = searchTerm;
      
      const data = await directoryService.getBusinesses(params);
      setBusinesses(data);
    } catch (error) {
      console.error('Error loading businesses:', error);
    }
  };

  const featuredBusinesses = businesses.filter(b => b.is_featured);
  const regularBusinesses = businesses.filter(b => !b.is_featured);

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
  };

  const hasActiveFilters = searchTerm || selectedCategory;
  const selectedCategoryName = categories.find(c => c.slug === selectedCategory)?.name;
  const filteredCategories = categories.filter(c => 
    c.name.toLowerCase().includes(categorySearch.toLowerCase())
  );

  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug);
    setShowCategoryModal(false);
    setCategorySearch('');
  };

  return (
    <div className="directory-page">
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
          <h1>{t('directory.title')}</h1>
          <p className="demarches-hero-sub">
            {t('directory.subtitle')}
          </p>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="dir-main-container">
        {/* Barre de recherche et contrôles */}
        <section className="dir-controls">
          <div className="dir-search-wrapper">
            <FiSearch className="dir-search-icon" />
            <input
              type="text"
              className="dir-search-input"
              placeholder={t('directory.searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button className="dir-search-clear" onClick={() => setSearchTerm('')}>
                <FiX />
              </button>
            )}
          </div>

          <div className="dir-controls-right">
            <div className="dir-view-toggle">
              <button 
                className={`dir-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
                title={t('directory.gridView')}
              >
                <FiGrid />
              </button>
              <button 
                className={`dir-view-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
                title={t('directory.listView')}
              >
                <FiList />
              </button>
            </div>

            {hasActiveFilters && (
              <button className="dir-clear-filters" onClick={clearFilters}>
                <FiX /> {t('common.clear')}
              </button>
            )}
          </div>
        </section>

        {/* Filtres par catégorie */}
        <section className="dir-categories-section">
          <button 
            className="dir-category-trigger"
            onClick={() => setShowCategoryModal(true)}
          >
            <FiFilter />
            <span>{selectedCategoryName || t('directory.allCategories')}</span>
            <span className="dir-category-trigger-count">{categories.length} {t('directory.sectors')}</span>
          </button>
        </section>

        {/* Modal de sélection de catégorie */}
        {showCategoryModal && (
          <div className="dir-modal-overlay" onClick={() => setShowCategoryModal(false)}>
            <div className="dir-modal" onClick={(e) => e.stopPropagation()}>
              <div className="dir-modal-header">
                <h3>{t('directory.chooseCategory')}</h3>
                <button className="dir-modal-close" onClick={() => setShowCategoryModal(false)}>
                  <FiX />
                </button>
              </div>
              <div className="dir-modal-search">
                <FiSearch />
                <input
                  type="text"
                  placeholder={t('directory.searchCategory')}
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  autoFocus
                />
              </div>
              <ul className="dir-modal-list">
                <li 
                  className={`dir-modal-item ${!selectedCategory ? 'active' : ''}`}
                  onClick={() => handleSelectCategory('')}
                >
                  <span className="dir-modal-item-icon"><FiGrid /></span>
                  <span className="dir-modal-item-name">{t('directory.allCategories')}</span>
                  <span className="dir-modal-item-count">{businesses.length}</span>
                  {!selectedCategory && <FiCheck className="dir-modal-item-check" />}
                </li>
                {filteredCategories.map((category) => (
                  <li 
                    key={category.id}
                    className={`dir-modal-item ${selectedCategory === category.slug ? 'active' : ''}`}
                    onClick={() => handleSelectCategory(category.slug)}
                  >
                    <span className="dir-modal-item-icon"><FiBriefcase /></span>
                    <span className="dir-modal-item-name">{category.name}</span>
                    <span className="dir-modal-item-count">{category.businesses_count}</span>
                    {selectedCategory === category.slug && <FiCheck className="dir-modal-item-check" />}
                  </li>
                ))}
                {filteredCategories.length === 0 && categorySearch && (
                  <li className="dir-modal-empty">{t('directory.noCategoryFound')}</li>
                )}
              </ul>
            </div>
          </div>
        )}

        {/* Entreprises en vedette */}
        {featuredBusinesses.length > 0 && !hasActiveFilters && (
          <section className="dir-section dir-featured-section">
            <div className="dir-section-header">
              <div className="dir-section-title">
                <FiStar className="dir-section-icon featured" />
                <h2>{t('directory.featured')}</h2>
              </div>
              <span className="dir-section-badge featured">{featuredBusinesses.length} {t('directory.premium')}</span>
            </div>
            <div className={`dir-grid dir-grid-${viewMode}`}>
              {featuredBusinesses.map((business, index) => (
                <Link 
                  key={business.id} 
                  to={`/directory/${business.slug}`}
                  className={`dir-card dir-card-featured ${hasNewPosts(business.slug, business.posts_count) ? 'has-new-posts' : ''}`}
                  style={{ animationDelay: `${index * 0.05}s` }}
                  onClick={() => handleBusinessClick(business)}
                >
                  <div className="dir-card-premium-bar" />
                  {hasNewPosts(business.slug, business.posts_count) && (
                    <div className="dir-card-new-indicator">
                      <span className="dir-new-badge">
                        <FiFileText />
                        <span className="dir-new-badge-text">{t('directory.newPosts')}</span>
                        <span className="dir-new-badge-count">+{getNewPostsCount(business.slug, business.posts_count)}</span>
                      </span>
                    </div>
                  )}
                  <div className="dir-card-inner">
                    <div className="dir-card-logo">
                      {business.logo_url ? (
                        <img src={business.logo_url} alt={business.name} />
                      ) : (
                        <HiOutlineOfficeBuilding />
                      )}
                      <span className="dir-card-star"><FiStar /></span>
                    </div>
                    <div className="dir-card-body">
                      <h3 className="dir-card-name">{business.name}</h3>
                      {business.category_name && (
                        <span className="dir-card-category">
                          <FiBriefcase /> {business.category_name}
                        </span>
                      )}
                      <p className="dir-card-desc">
                        {business.short_description || t('directory.noDescription')}
                      </p>
                      <div className="dir-card-footer">
                        {business.city && (
                          <span className="dir-card-location"><FiMapPin /> {business.city}</span>
                        )}
                        <span className="dir-card-views"><FiEye /> {business.views_count}</span>
                      </div>
                    </div>
                    <FiChevronRight className="dir-card-arrow" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Toutes les entreprises */}
        <section className="dir-section">
          <div className="dir-section-header">
            <div className="dir-section-title">
              <HiOutlineOfficeBuilding className="dir-section-icon" />
              <h2>{hasActiveFilters ? t('directory.searchResults') : t('directory.allBusinesses')}</h2>
            </div>
            <span className="dir-section-badge">{regularBusinesses.length} {t('common.results')}</span>
          </div>

          {loading ? (
            <div className="dir-loading">
              <div className="dir-spinner" />
              <p>{t('common.loading')}</p>
            </div>
          ) : regularBusinesses.length === 0 && !hasActiveFilters ? (
            <div className="dir-empty">
              <div className="dir-empty-icon-wrapper">
                <HiOutlineOfficeBuilding className="dir-empty-icon" />
              </div>
              <h3>{t('directory.noBusinesses')}</h3>
              <p>{t('directory.emptyDirectoryMsg')}</p>
            </div>
          ) : regularBusinesses.length === 0 ? (
            <div className="dir-empty">
              <div className="dir-empty-icon-wrapper">
                <FiSearch className="dir-empty-icon" />
              </div>
              <h3>{t('common.noResults')}</h3>
              <p>{t('demarches.tryAdjustFilters')}</p>
              <button className="dir-empty-btn" onClick={clearFilters}>
                <FiX /> {t('demarches.clearFilters')}
              </button>
            </div>
          ) : (
            <div className={`dir-grid dir-grid-${viewMode}`}>
              {regularBusinesses.map((business, index) => (
                <Link 
                  key={business.id} 
                  to={`/directory/${business.slug}`}
                  className={`dir-card ${hasNewPosts(business.slug, business.posts_count) ? 'has-new-posts' : ''}`}
                  style={{ animationDelay: `${index * 0.03}s` }}
                  onClick={() => handleBusinessClick(business)}
                >
                  {hasNewPosts(business.slug, business.posts_count) && (
                    <div className="dir-card-new-indicator">
                      <span className="dir-new-badge">
                        <FiFileText />
                        <span className="dir-new-badge-text">{t('directory.newPosts')}</span>
                        <span className="dir-new-badge-count">+{getNewPostsCount(business.slug, business.posts_count)}</span>
                      </span>
                    </div>
                  )}
                  <div className="dir-card-inner">
                    <div className="dir-card-logo">
                      {business.logo_url ? (
                        <img src={business.logo_url} alt={business.name} />
                      ) : (
                        <HiOutlineOfficeBuilding />
                      )}
                      {hasNewPosts(business.slug, business.posts_count) && (
                        <span className="dir-card-new-dot" />
                      )}
                    </div>
                    <div className="dir-card-body">
                      <h3 className="dir-card-name">{business.name}</h3>
                      {business.category_name && (
                        <span className="dir-card-category">
                          <FiBriefcase /> {business.category_name}
                        </span>
                      )}
                      <p className="dir-card-desc">
                        {business.short_description || t('directory.noDescription')}
                      </p>
                      <div className="dir-card-footer">
                        {business.city && (
                          <span className="dir-card-location"><FiMapPin /> {business.city}</span>
                        )}
                        <span className="dir-card-views"><FiEye /> {business.views_count}</span>
                      </div>
                    </div>
                    <FiChevronRight className="dir-card-arrow" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default DirectoryPage;
