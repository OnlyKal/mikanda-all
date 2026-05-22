import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  FiArrowLeft, FiMapPin, FiPhone, FiMail, FiGlobe, FiEye,
  FiPlus, FiX, FiImage, FiVideo, FiFile,
  FiFacebook, FiInstagram, FiLinkedin, FiTwitter, FiStar,
  FiCalendar, FiFileText, FiZoomIn, FiClock
} from 'react-icons/fi';
import { HiOutlineOfficeBuilding } from 'react-icons/hi';
import directoryService from '../services/directory';
import type { BusinessDetail, PostCreateData } from '../services/directory';
import { useLanguage } from '@/context';
import { useSeenBusinesses } from '../hooks/useSeenBusinesses';
import { ImageViewer, VideoPlayer } from '../components/MediaPlayer';
import '../styles/DirectoryPage.css';
import '../styles/MediaPlayer.css';

const BusinessDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { markAsSeen } = useSeenBusinesses();
  
  const [business, setBusiness] = useState<BusinessDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Post creation
  const [showPostForm, setShowPostForm] = useState(false);
  const [newPost, setNewPost] = useState<PostCreateData>({ title: '', description: '' });
  const [postLoading, setPostLoading] = useState(false);
  
  // Media upload
  const [actionError, setActionError] = useState<string | null>(null);
  
  // Image viewer
  const [viewerImages, setViewerImages] = useState<{ url: string; caption?: string }[]>([]);
  const [viewerIndex, setViewerIndex] = useState<number>(-1);

  // Post view tracking
  const viewedPostsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (slug) {
      loadBusiness();
    }
  }, [slug, language]);

  // Mark business as seen when loaded
  useEffect(() => {
    if (business && slug) {
      markAsSeen(slug, business.posts_count || 0);
    }
  }, [business, slug, markAsSeen]);

  // Progressive scroll reveal + auto view counter
  useEffect(() => {
    if (!business) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('post-visible');
            const postId = Number(entry.target.getAttribute('data-post-id'));
            if (postId && !viewedPostsRef.current.has(postId)) {
              viewedPostsRef.current.add(postId);
              directoryService.recordPostView(postId).catch(() => {});
            }
          }
        });
      },
      { threshold: 0.3 }
    );
    const cards = document.querySelectorAll('.post-card[data-post-id]');
    cards.forEach(card => observer.observe(card));
    return () => observer.disconnect();
  }, [business]);

  const loadBusiness = async () => {
    try {
      setLoading(true);
      const data = await directoryService.getBusinessBySlug(slug!);
      setBusiness(data);
    } catch (err) {
      setError(t('business.notFound'));
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business || !newPost.title || !newPost.description) return;

    try {
      setPostLoading(true);
      setActionError(null);
      const createdPost = await directoryService.createPost(business.slug, newPost);
      // Reset form only after confirmed success
      setNewPost({ title: '', description: '' });
      setShowPostForm(false);
      // Targeted state update instead of full reload
      setBusiness(prev => prev ? { ...prev, posts: [createdPost, ...prev.posts], posts_count: prev.posts_count + 1 } : prev);
    } catch (err) {
      console.error('Error creating post:', err);
      setActionError(t('business.errorCreatingPost') || 'Erreur lors de la création du post');
    } finally {
      setPostLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString(language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : language === 'sw' ? 'sw-KE' : 'fr-CD', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const getMediaIcon = (type: string) => {
    switch (type) {
      case 'image': return <FiImage />;
      case 'video': return <FiVideo />;
      case 'pdf': return <FiFile />;
      default: return <FiFile />;
    }
  };

  const timeAgo = (dateStr: string) => {
    const now = new Date();
    const d = new Date(dateStr);
    const diffMs = now.getTime() - d.getTime();
    const mins = Math.floor(diffMs / 60000);
    const hrs = Math.floor(diffMs / 3600000);
    const days = Math.floor(diffMs / 86400000);
    if (mins < 1) return t('time.justNow') || 'à l\'instant';
    if (mins < 60) return `${mins} min`;
    if (hrs < 24) return `${hrs}h`;
    if (days < 7) return `${days}j`;
    return formatDate(dateStr);
  };

  if (loading) {
    return (
      <div className="business-detail-page">
        <div className="business-loading">
          <div className="spinner" aria-hidden="true" />
          <p>{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="business-detail-page">
        <div className="business-error">
          <HiOutlineOfficeBuilding className="error-icon" />
          <h2>{error || t('business.notFound')}</h2>
          <Link to="/directory" className="back-link">
            <FiArrowLeft /> {t('business.backToDirectory')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="business-detail-page">
      {/* Back Button */}
      <div className="business-back">
        <button onClick={() => navigate('/directory')}>
          <FiArrowLeft /> {t('business.backToDirectory')}
        </button>
      </div>

      {/* Hero Section */}
      <section className="business-hero">
        <div className="business-hero-bg">
          <svg className="hero-pattern" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="biz-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#biz-grid)"/>
          </svg>
        </div>

        <div className="business-hero-content">
          <div className="business-logo-large">
            {business.logo_url ? (
              <img src={business.logo_url} alt={business.name} />
            ) : (
              <HiOutlineOfficeBuilding />
            )}
          </div>

          <div className="business-info">
            <div className="business-badges">
              {business.is_featured && (
                <span className="badge-featured"><FiStar /> {t('business.featured')}</span>
              )}
              {business.category_name && (
                <span className="badge-category">{business.category_name}</span>
              )}
            </div>
            
            <h1>{business.name}</h1>
            
            <div className="business-stats-row">
              <span><FiEye /> {business.views_count} {t('business.views')}</span>
              <span><FiFileText /> {business.posts_count} {t('business.publications')}</span>
              <span><FiCalendar /> {t('business.since')} {formatDate(business.created_at)}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="business-content-wrapper">
        {/* Main Content */}
        <div className="business-main">
          {/* Description */}
          <section className="business-section">
            <h2>{t('business.about')}</h2>
            <p className="business-description">{business.description}</p>
          </section>

          {/* Posts Section */}
          <section className="business-section">
            <div className="section-header-with-action">
              <h2><FiFileText /> {t('business.publications')} ({business.posts.length})</h2>
              {business.is_owner && (
                <button 
                  className="btn-add-post"
                  onClick={() => setShowPostForm(true)}
                >
                  <FiPlus /> {t('business.newPost')}
                </button>
              )}
            </div>

            {/* Action Error Banner */}
            {actionError && (
              <div className="action-error-banner" style={{ background: '#fee', color: '#c00', padding: '10px 16px', borderRadius: '8px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem' }}>
                <span>{actionError}</span>
                <button onClick={() => setActionError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#c00', fontSize: '1.1rem' }}><FiX /></button>
              </div>
            )}

            {/* New Post Form */}
            {showPostForm && (
              <div className="post-form-card">
                <div className="post-form-header">
                  <h3>{t('business.newPost')}</h3>
                  <button onClick={() => setShowPostForm(false)}><FiX /></button>
                </div>
                <form onSubmit={handleCreatePost}>
                  <div className="form-group">
                    <label>{t('business.postTitle')}</label>
                    <input
                      type="text"
                      value={newPost.title}
                      onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                      placeholder={t('business.postTitlePlaceholder')}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>{t('business.postDescription')}</label>
                    <textarea
                      value={newPost.description}
                      onChange={(e) => setNewPost({ ...newPost, description: e.target.value })}
                      placeholder={t('business.postDescriptionPlaceholder')}
                      rows={4}
                      required
                    />
                  </div>
                  <div className="form-actions">
                    <button type="button" onClick={() => setShowPostForm(false)} className="btn-cancel">
                      {t('common.cancel')}
                    </button>
                    <button type="submit" disabled={postLoading} className="btn-submit">
                      {postLoading ? t('business.publishing') : t('business.publish')}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Posts List */}
            {business.posts.length === 0 ? (
              <div className="posts-empty">
                <FiFileText className="empty-icon" />
                <p>{t('business.noPosts')}</p>
              </div>
            ) : (
              <div className="posts-feed">
                {business.posts.map((post) => (
                  <article
                    key={post.id}
                    className="post-card"
                    data-post-id={post.id}
                  >
                    {/* Facebook-style author header */}
                    <div className="post-card-author">
                      <div className="post-card-avatar">
                        {business.logo_url ? (
                          <img src={business.logo_url} alt={business.name} />
                        ) : (
                          <HiOutlineOfficeBuilding />
                        )}
                      </div>
                      <div className="post-card-meta">
                        <span className="post-card-name">{business.name}</span>
                        <span className="post-card-date">
                          <FiClock size={11} /> {timeAgo(post.created_at)}
                        </span>
                      </div>
                    </div>

                    <h3 className="post-card-title">{post.title}</h3>
                    <p className="post-card-text">{post.description}</p>

                    {/* Media Gallery */}
                    {post.media_files.length > 0 && (
                      <div className={`mk-media-grid mk-media-count-${post.media_files.length}`}>
                        {post.media_files.map((media) => (
                          <div key={media.id} className={`mk-media-item${media.media_type ? ` mk-media-item-${media.media_type}` : ''}`}>
                            {media.media_type === 'image' ? (
                              <>
                                <img 
                                  src={media.file_url} 
                                  alt={media.caption || 'Image'}
                                />
                                <div className="mk-media-image-overlay" onClick={() => {
                                  const imgs = post.media_files
                                    .filter(m => m.media_type === 'image')
                                    .map(m => ({ url: m.file_url, caption: m.caption }));
                                  const idx = imgs.findIndex(m => m.url === media.file_url);
                                  setViewerImages(imgs);
                                  setViewerIndex(idx >= 0 ? idx : 0);
                                }}>
                                  <span className="mk-media-zoom-icon"><FiZoomIn /></span>
                                </div>
                              </>
                            ) : media.media_type === 'video' ? (
                              <VideoPlayer
                                src={media.file_url}
                                caption={media.caption}
                                isFirst={post.media_files.filter(m => m.media_type === 'video').findIndex(m => m.id === media.id) === 0}
                              />
                            ) : (
                              <a href={media.file_url} target="_blank" rel="noopener noreferrer" className="mk-media-pdf-content">
                                <FiFile className="mk-media-pdf-icon" />
                                <span className="mk-media-pdf-label">{t('business.viewPdf')}</span>
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Engagement footer */}
                    <div className="post-card-engagement">
                      <div className="post-card-stats">
                        <span><FiEye size={14} /> {post.views_count}</span>
                        {post.media_files.length > 0 && (
                          <span>{getMediaIcon(post.media_files[0]?.media_type || 'image')} {post.media_files.length} {t('business.mediaCount')}</span>
                        )}
                      </div>
                    </div>

                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="business-sidebar">
          {/* Contact Info */}
          <div className="sidebar-card">
            <h3>{t('business.contact')}</h3>
            <div className="contact-list">
              {business.city && (
                <div className="contact-item">
                  <FiMapPin />
                  <span>{business.address ? `${business.address}, ` : ''}{business.city}</span>
                </div>
              )}
              {business.phone && (
                <div className="contact-item">
                  <FiPhone />
                  <a href={`tel:${business.phone}`}>{business.phone}</a>
                </div>
              )}
              {business.email && (
                <div className="contact-item">
                  <FiMail />
                  <a href={`mailto:${business.email}`}>{business.email}</a>
                </div>
              )}
              {business.website && (
                <div className="contact-item">
                  <FiGlobe />
                  <a href={business.website} target="_blank" rel="noopener noreferrer">
                    {t('business.website')}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Social Links */}
          {(business.facebook || business.instagram || business.linkedin || business.twitter) && (
            <div className="sidebar-card">
              <h3>{t('business.socialNetworks')}</h3>
              <div className="social-links">
                {business.facebook && (
                  <a href={business.facebook} target="_blank" rel="noopener noreferrer" className="social-link facebook">
                    <FiFacebook />
                  </a>
                )}
                {business.instagram && (
                  <a href={business.instagram} target="_blank" rel="noopener noreferrer" className="social-link instagram">
                    <FiInstagram />
                  </a>
                )}
                {business.linkedin && (
                  <a href={business.linkedin} target="_blank" rel="noopener noreferrer" className="social-link linkedin">
                    <FiLinkedin />
                  </a>
                )}
                {business.twitter && (
                  <a href={business.twitter} target="_blank" rel="noopener noreferrer" className="social-link twitter">
                    <FiTwitter />
                  </a>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Image Viewer */}
      {viewerIndex >= 0 && viewerImages.length > 0 && (
        <ImageViewer
          images={viewerImages}
          initialIndex={viewerIndex}
          onClose={() => setViewerIndex(-1)}
        />
      )}
    </div>
  );
};

export default BusinessDetailPage;
