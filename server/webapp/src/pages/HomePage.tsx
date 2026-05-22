import { useState, useEffect } from 'react';
import '../styles/LandingPage.css';
import '../styles/LandingPageExtra.css';
import { Link } from 'react-router-dom';
import { useAuth, useDemarches, useLanguage } from '@/context';
import testimonialService, { type Testimonial } from '@/services/testimonials';
import { HiOutlineLightningBolt, HiOutlineClipboardCheck, HiOutlineClipboardList, HiOutlineLocationMarker, HiOutlineChatAlt2, HiOutlineChartBar, HiOutlineClock, HiOutlineLockClosed, HiOutlineShieldCheck, HiOutlineRefresh, HiOutlineKey, HiOutlineCheck, HiOutlineDocumentText, HiOutlinePhotograph, HiOutlineHeart } from 'react-icons/hi';
import { FiTarget, FiEdit3, FiCheck, FiMapPin, FiMessageCircle, FiArrowRight } from 'react-icons/fi';
import { FaApple, FaGooglePlay } from 'react-icons/fa';
import { BsShieldLock } from 'react-icons/bs';
import phoneNewImage from '../assets/phone-new.png';

const CATEGORY_IMAGE_FALLBACK = '/Mikanda_icon.png';

const getCategoryImageSrc = (image: string | null | undefined): string => {
  if (!image) return CATEGORY_IMAGE_FALLBACK;
  return image;
};

const handleCategoryImageError = (event: React.SyntheticEvent<HTMLImageElement>) => {
  const image = event.currentTarget;
  if (image.src.endsWith(CATEGORY_IMAGE_FALLBACK)) return;
  image.src = CATEGORY_IMAGE_FALLBACK;
  image.classList.add('is-fallback');
};

// Témoignages par défaut (utilisés si l'API ne retourne rien)
const DEFAULT_TESTIMONIALS: Testimonial[] = [
  { id: '0', name: 'Marie K.', role: 'Entrepreneuse, Kinshasa', quote: 'Grâce à Mikanda, j\'ai obtenu mon registre de commerce en 3 jours au lieu de 3 semaines. Tout était clair dès le départ.', rating: 5, is_active: true, order: 1, created_at: '', updated_at: '' },
  { id: '0', name: 'Patrick M.', role: 'Étudiant, Lubumbashi', quote: 'J\'avais peur des démarches administratives. Mikanda m\'a guidé étape par étape pour mon passeport. Incroyable !', rating: 5, is_active: true, order: 2, created_at: '', updated_at: '' },
  { id: '0', name: 'Grâce N.', role: 'Fonctionnaire, Goma', quote: 'L\'application m\'a fait économiser un temps fou. Plus besoin de se déplacer pour savoir quels documents préparer.', rating: 4, is_active: true, order: 3, created_at: '', updated_at: '' },
];

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const { categories, popular, isLoading, error, refreshCategories } = useDemarches();
  const { t, language } = useLanguage();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(DEFAULT_TESTIMONIALS);
  const [testimonialsLoading, setTestimonialsLoading] = useState(true);

  // Dynamic content that uses translations
  const BENEFITS = [
    { icon: <HiOutlineLightningBolt />, title: t('landing.benefitTimeSave'), desc: t('landing.benefitTimeSaveDesc') },
    { icon: <FiTarget />, title: t('landing.benefitSimple'), desc: t('landing.benefitSimpleDesc') },
    { icon: <HiOutlineClipboardCheck />, title: t('landing.benefitNoError'), desc: t('landing.benefitNoErrorDesc') },
    { icon: <HiOutlineClipboardList />, title: t('landing.benefitCentralized'), desc: t('landing.benefitCentralizedDesc') },
  ];

  const FEATURES = [
    {
      icon: <FiEdit3 />,
      title: t('landing.featureChecklist'),
      desc: t('landing.featureChecklistDesc'),
      cta: t('landing.featureChecklistCta'),
      visual: (
        <div className="lp-fv-checklist">
          <div className="lp-fv-check-item lp-fv-done"><FiCheck /><span>{t('landing.checklistItems.birthCert')}</span><HiOutlineDocumentText /></div>
          <div className="lp-fv-check-item lp-fv-done"><FiCheck /><span>{t('landing.checklistItems.photos')}</span><HiOutlinePhotograph /></div>
          <div className="lp-fv-check-item"><span className="lp-fv-circle" /><span>{t('landing.checklistItems.form')}</span><HiOutlineDocumentText /></div>
          <div className="lp-fv-progress"><div className="lp-fv-bar" style={{ width: '66%' }} /><span>2/3 {t('landing.checklistItems.ready')}</span></div>
        </div>
      ),
    },
    {
      icon: <HiOutlineLocationMarker />,
      title: t('landing.featureGeo'),
      desc: t('landing.featureGeoDesc'),
      cta: t('landing.featureGeoCta'),
      visual: (
        <div className="lp-fv-map">
          <div className="lp-fv-map-dot lp-fv-map-dot-1"><FiMapPin /></div>
          <div className="lp-fv-map-dot lp-fv-map-dot-2"><FiMapPin /></div>
          <div className="lp-fv-map-dot lp-fv-map-dot-3"><FiMapPin /></div>
          <div className="lp-fv-map-label">
            <strong>{t('landing.mapLabel')}</strong>
            <small>{t('landing.mapDistance')}</small>
          </div>
        </div>
      ),
    },
    {
      icon: <HiOutlineChatAlt2 />,
      title: t('landing.featureSupport'),
      desc: t('landing.featureSupportDesc'),
      cta: t('landing.featureSupportCta'),
      visual: (
        <div className="lp-fv-chat">
          <div className="lp-fv-chat-bubble lp-fv-chat-bot"><FiMessageCircle /> {t('landing.chatHelp')}</div>
          <div className="lp-fv-chat-bubble lp-fv-chat-user">{t('landing.chatQuestion')}</div>
          <div className="lp-fv-chat-bubble lp-fv-chat-bot">{t('landing.chatAnswer')}</div>
        </div>
      ),
    },
    {
      icon: <HiOutlineChartBar />,
      title: t('landing.featureTracking'),
      desc: t('landing.featureTrackingDesc'),
      cta: t('landing.featureTrackingCta'),
      visual: (
        <div className="lp-fv-timeline">
          <div className="lp-fv-tl-step lp-fv-tl-done"><span className="lp-fv-tl-dot" /><span>{t('landing.timelineCreated')}</span></div>
          <div className="lp-fv-tl-step lp-fv-tl-done"><span className="lp-fv-tl-dot" /><span>{t('landing.timelineSubmitted')}</span></div>
          <div className="lp-fv-tl-step lp-fv-tl-active"><span className="lp-fv-tl-dot" /><span>{t('landing.timelineProcessing')}</span></div>
          <div className="lp-fv-tl-step"><span className="lp-fv-tl-dot" /><span>{t('landing.timelineCompleted')}</span></div>
        </div>
      ),
    },
  ];

  const STEPS = [
    { num: '01', title: t('landing.step1Title'), desc: t('landing.step1Desc') },
    { num: '02', title: t('landing.step2Title'), desc: t('landing.step2Desc') },
    { num: '03', title: t('landing.step3Title'), desc: t('landing.step3Desc') },
    { num: '04', title: t('landing.step4Title'), desc: t('landing.step4Desc') },
  ];

  const FAQS = [
    { q: t('landing.faq1Q'), a: t('landing.faq1A') },
    { q: t('landing.faq2Q'), a: t('landing.faq2A') },
    { q: t('landing.faq3Q'), a: t('landing.faq3A') },
    { q: t('landing.faq4Q'), a: t('landing.faq4A') },
    { q: t('landing.faq5Q'), a: t('landing.faq5A') },
  ];

  // Charger les témoignages depuis l'API
  useEffect(() => {
    const loadTestimonials = async () => {
      try {
        const data = await testimonialService.getAll();
        if (data.length > 0) {
          setTestimonials(data);
        }
      } catch (err) {
     null;
     } finally {
        setTestimonialsLoading(false);
      }
    };
    loadTestimonials();
  }, [language]);

  useEffect(() => {
    if (!['#download-app', '#offers'].includes(window.location.hash)) return;

    const targetId = window.location.hash.slice(1);
    const scrollToSection = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    }, 80);

    return () => window.clearTimeout(scrollToSection);
  }, []);

  return (
    <div className="landing-page">

      {/* ═══════ HERO ═══════ */}
      <section className="lp-hero" id="home">
        <div className="lp-hero-decor" aria-hidden="true">
          <span className="lp-float-doc lp-float-1"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-2"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-3"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-4"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-5"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-6"><HiOutlineDocumentText /></span>
        </div>
        <div className="lp-hero-content">
          <span className="lp-hero-badge">{t('landing.badge')}</span>
          <h1>
            {t('landing.heroTitle')}
            <br />
            <span className="lp-highlight"><span className="lp-highlight-initial">{(t('landing.heroHighlight') || '').charAt(0)}</span>{(t('landing.heroHighlight') || '').slice(1)}</span>
          </h1>
          <p className="lp-hero-sub">
            {t('landing.heroDesc')}
          </p>
          <div className="lp-hero-cta">
            <Link to="/demarches" className="btn btn-accent btn-lg">{t('landing.startDemarche')}</Link>
            <a href="#how-it-works" className="btn btn-outline-white btn-lg">{t('landing.howItWorks')}</a>
          </div>
          <div className="lp-hero-stats">
            <div className="lp-stat-item"><strong>5 000+</strong><span>{t('landing.statsUsers')}</span></div>
            <div className="lp-stat-divider" />
            <div className="lp-stat-item"><strong>1 200+</strong><span>{t('landing.statsCompleted')}</span></div>
            <div className="lp-stat-divider" />
            <div className="lp-stat-item"><strong>98%</strong><span>{t('landing.statsSatisfaction')}</span></div>
          </div>
        </div>
        <div className="lp-hero-visual">
          <img src={phoneNewImage} alt="Apercu de l'application Mikanda" className="lp-phone-image" />
        </div>
      </section>

      {/* ═══════ CATEGORIES ═══════ */}
      <section className="lp-section lp-categories">
        <div className="lp-container">
          <div className="lp-section-intro">
            <span className="lp-tag">{t('landing.categoriesTag')}</span>
            <h2>{t('landing.categoriesTitle')}</h2>
          </div>

          {isLoading && categories.length === 0 && (
            <div className="card-grid categories-grid lp-categories-skeleton" aria-live="polite" aria-busy="true">
              {[...Array(6)].map((_, index) => (
                <div key={index} className="card card-category" aria-hidden="true">
                  <div className="lp-category-image-wrap lp-skeleton-block" />
                  <div className="lp-skeleton-line lp-skeleton-line-title" />
                  <div className="lp-skeleton-line" />
                  <div className="lp-skeleton-line lp-skeleton-line-short" />
                </div>
              ))}
            </div>
          )}

          {!isLoading && !!error && categories.length === 0 && (
            <div className="lp-categories-error" role="alert">
              <p>{t('landing.loadError')}</p>
              <button type="button" className="btn btn-primary" onClick={refreshCategories}>
                {t('landing.retry')}
              </button>
            </div>
          )}

          {!isLoading && !error && categories.length === 0 && (
            <div className="lp-categories-empty">
              <p>{t('landing.noCategories')}</p>
            </div>
          )}

          {categories.length > 0 && (
            <div className="card-grid categories-grid">
              {categories.map((c) => (
                <Link
                  key={c.id}
                  to={`/categories/${c.id}`}
                  className="card card-category"
                  aria-label={`${t('common.view')} ${c.display_name}`}
                >
                  <div className="lp-category-image-wrap" aria-hidden="true">
                    <img
                      src={getCategoryImageSrc(c.representative_image)}
                      alt={c.display_name}
                      className="lp-category-image"
                      loading="lazy"
                      onError={handleCategoryImageError}
                    />
                  </div>
                  <h3>{c.display_name}</h3>
                  <p>{c.description || t('landing.descriptionSoon')}</p>
                  <div className="lp-category-meta">
                    <span className="badge">{c.demarches_count} {t('nav.demarches').toLowerCase()}</span>
                    <span className="lp-category-arrow" aria-hidden="true"><FiArrowRight /></span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ═══════ ADDRESS BOOK / KINSHASA MAP ═══════ */}
      <section className="lp-section lp-address-book">
        <div className="lp-container">
          <div className="lp-address-inner">
            <div className="lp-address-copy">
              <span className="lp-tag">{t('landing.addressTag')}</span>
              <h2>{t('landing.addressTitle')}</h2>
              <p>{t('landing.addressDesc')}</p>
              <div className="lp-address-points">
                <span><FiMapPin /> {t('landing.addressPointNearby')}</span>
                <span><HiOutlineClipboardCheck /> {t('landing.addressPointVerified')}</span>
                <span><HiOutlineLocationMarker /> {t('landing.addressPointGuided')}</span>
              </div>
              <Link to="/directory" className="btn btn-accent btn-lg lp-address-cta">
                {t('landing.addressCta')} <FiArrowRight />
              </Link>
            </div>
            <div className="lp-address-map" aria-label={t('landing.addressMapAria')}>
              <svg viewBox="0 0 620 460" role="img" aria-hidden="true" className="lp-kin-map">
                <defs>
                  <linearGradient id="kinshasaMapFill" x1="120" y1="70" x2="520" y2="390" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="rgba(108, 160, 235, 0.18)" />
                    <stop offset="1" stopColor="rgba(160, 94, 75, 0.14)" />
                  </linearGradient>
                  <filter id="kinshasaMapShadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="18" stdDeviation="18" floodColor="rgba(22, 10, 10, 0.16)" />
                  </filter>
                </defs>
                <path
                  className="lp-kin-map-shape"
                  d="M67 265 L92 231 L127 217 L136 179 L178 174 L219 181 L249 171 L278 135 L283 102 L304 74 L339 61 L381 53 L426 44 L447 29 L459 38 L482 23 L500 39 L519 45 L517 64 L539 67 L561 78 L586 80 L606 93 L616 111 L597 125 L610 148 L592 168 L610 192 L596 209 L602 234 L581 249 L548 241 L520 225 L503 239 L497 283 L481 310 L472 352 L451 362 L448 395 L465 425 L438 445 L400 439 L367 439 L339 421 L316 437 L294 432 L284 397 L262 388 L244 411 L213 406 L179 412 L160 382 L132 380 L124 351 L91 349 L80 323 L52 306 L62 290 L48 278 Z"
                />
                <path className="lp-kin-map-road lp-kin-road-1" d="M130 252 C202 230 250 241 301 213 C349 186 393 178 486 194" />
                <path className="lp-kin-map-road lp-kin-road-2" d="M219 181 C252 222 258 271 244 338" />
                <path className="lp-kin-map-road lp-kin-road-3" d="M352 63 C386 120 390 168 374 246 C365 288 377 339 414 425" />
                <g className="lp-kin-pin lp-kin-pin-1">
                  <circle cx="245" cy="210" r="18" />
                  <path d="M245 200a8 8 0 1 1 0 16a8 8 0 0 1 0-16z" />
                </g>
                <g className="lp-kin-pin lp-kin-pin-2">
                  <circle cx="374" cy="190" r="18" />
                  <path d="M374 180a8 8 0 1 1 0 16a8 8 0 0 1 0-16z" />
                </g>
                <g className="lp-kin-pin lp-kin-pin-3">
                  <circle cx="460" cy="282" r="18" />
                  <path d="M460 272a8 8 0 1 1 0 16a8 8 0 0 1 0-16z" />
                </g>
              </svg>
              <div className="lp-address-floating-card">
                <strong>{t('landing.addressCardTitle')}</strong>
                <span>{t('landing.addressCardDesc')}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════ BENEFITS ═══════ */}
      <section className="lp-section lp-benefits">
        <div className="lp-container">
          <div className="lp-section-intro">
            <span className="lp-tag">{t('landing.whyMikanda')}</span>
            <h2>{t('landing.whyMikandaTitle')}<br />{t('landing.whyMikandaTitleBr')}</h2>
            <p>{t('landing.whyMikandaDesc')}</p>
          </div>
          <div className="lp-benefits-grid">
            {BENEFITS.map((b, i) => (
              <div key={i} className="lp-benefit-card">
                <span className="lp-benefit-icon">{b.icon}</span>
                <h3>{b.title}</h3>
                <p>{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ FEATURES ═══════ */}
      <section className="lp-section lp-features">
        <div className="lp-container">
          <div className="lp-section-intro">
            <span className="lp-tag">{t('landing.featuresTag')}</span>
            <h2>{t('landing.featuresTitle')}<br />{t('landing.featuresTitleBr')}</h2>
            <p>{t('landing.featuresDesc')}</p>
          </div>
          <div className="lp-features-list">
            {FEATURES.map((f, i) => (
              <div key={i} className={`lp-feature-row ${i % 2 === 1 ? 'lp-feature-reverse' : ''}`}>
                <div className="lp-feature-text">
                  <span className="lp-feature-num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="lp-feature-icon">{f.icon}</span>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                  <span className="lp-feature-cta">{f.cta} <FiArrowRight /></span>
                </div>
                <div className="lp-feature-visual">
                  <div className="lp-feature-card">{f.visual}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ POPULAR DEMARCHES ═══════ */}
      {popular.length > 0 && (
        <section className="lp-section lp-popular">
          <div className="lp-container">
            <div className="lp-section-intro">
              <span className="lp-tag">{t('landing.popularTag')}</span>
              <h2>{t('landing.popularTitle')}</h2>
            </div>
            <div className="card-grid">
              {(popular || []).slice(0, 6).map((d) => (
                <Link key={d.id} to={`/demarches/${d.id}`} className="card">
                  <div className="card-top">
                    <span className="badge">{d.views_count} {t('common.views')}</span>
                  </div>
                  <h3>{d.display_title}</h3>
                  <p>{d.display_description}</p>
                  <div className="card-footer">
                    {d.estimated_time && <span><HiOutlineClock /> {d.estimated_time}</span>}
                  </div>
                </Link>
              ))}
            </div>
            <div className="lp-center" style={{ marginTop: 24 }}>
              <Link to="/demarches" className="btn btn-primary">{t('landing.viewAllDemarches')}</Link>
            </div>
          </div>
        </section>
      )}

      {/* ═══════ HOW IT WORKS ═══════ */}
      <section className="lp-section lp-how" id="how-it-works">
        <div className="lp-container">
          <div className="lp-section-intro">
            <span className="lp-tag">{t('landing.howItWorksTag')}</span>
            <h2>{t('landing.howItWorksTitle')}</h2>
            <p>{t('landing.howItWorksDesc')}</p>
          </div>
          <div className="lp-steps">
            {STEPS.map((s, i) => (
              <div key={i} className="lp-step">
                <div className="lp-step-num">{s.num}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
          <div className="lp-center" style={{ marginTop: 40 }}>
            <Link to="/demarches" className="btn btn-accent btn-lg">{t('landing.startNow')}</Link>
          </div>
        </div>
      </section>

      {/* ═══════ TESTIMONIALS ═══════ */}
      <section className="lp-section lp-testimonials">
        <div className="lp-container">
          <div className="lp-section-intro">
            <span className="lp-tag">{t('landing.testimonialsTag')}</span>
            <h2>{t('landing.testimonialsTitle')}</h2>
          </div>
          <div className="lp-testimonials-grid">
            {testimonialsLoading ? (
              // Skeleton loading
              [...Array(3)].map((_, i) => (
                <div key={i} className="lp-testimonial-card lp-testimonial-skeleton">
                  <div className="lp-skeleton-line" style={{ width: '60%', height: '20px' }} />
                  <div className="lp-skeleton-line" style={{ width: '100%', height: '60px', marginTop: '12px' }} />
                  <div className="lp-skeleton-line" style={{ width: '80%', height: '16px', marginTop: '8px' }} />
                  <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                    <div className="lp-skeleton-line" style={{ width: '40px', height: '40px', borderRadius: '50%' }} />
                    <div>
                      <div className="lp-skeleton-line" style={{ width: '80px', height: '14px' }} />
                      <div className="lp-skeleton-line" style={{ width: '100px', height: '12px', marginTop: '4px' }} />
                    </div>
                  </div>
                </div>
              ))
            ) : (
              testimonials.map((testi) => (
                <div key={testi.id} className="lp-testimonial-card">
                  <div className="lp-stars">{'★'.repeat(testi.rating)}{'☆'.repeat(5 - testi.rating)}</div>
                  <blockquote>« {testi.quote} »</blockquote>
                  <div className="lp-testimonial-author">
                    {testi.avatar ? (
                      <img src={testi.avatar} alt={testi.name} className="lp-avatar-img" />
                    ) : (
                      <div className="lp-avatar">{testi.name.charAt(0)}</div>
                    )}
                    <div>
                      <strong>{testi.name}</strong>
                      <span>{testi.role}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* ═══════ OFFRES ═══════ */}
      <section className="lp-section lp-offers" id="offers">
        <div className="lp-container">
          <div className="lp-section-intro">
            <span className="lp-tag">{t('landing.offersTag')}</span>
            <h2>{t('landing.offersTitle')}</h2>
            <p>{t('landing.offersDesc')}</p>
          </div>
          <div className="lp-offers-grid">
            <div className="lp-offers-panel">
              <h3>{t('landing.offersBenefitsTitle')}</h3>
              <ul className="lp-offers-list">
                <li><FiCheck /> {t('landing.offersBenefitDocs')}</li>
                <li><FiCheck /> {t('landing.offersBenefitReview')}</li>
                <li><FiCheck /> {t('landing.offersBenefitFollowup')}</li>
                <li><FiCheck /> {t('landing.offersBenefitTime')}</li>
              </ul>
            </div>
            <div className="lp-offers-premium">
              <span className="lp-offers-badge">{t('landing.offersPremiumBadge')}</span>
              <h3>{t('landing.offersPremiumTitle')}</h3>
              <p>{t('landing.offersPremiumDesc')}</p>
              <ul className="lp-offers-list">
                <li><FiCheck /> {t('landing.offersPremiumPriority')}</li>
                <li><FiCheck /> {t('landing.offersPremiumRates')}</li>
                <li><FiCheck /> {t('landing.offersPremiumLoyalty')}</li>
              </ul>
              <div className="lp-offers-contact">
                <strong>{t('landing.offersContactTitle')}</strong>
                <p>
                  {t('landing.offersContactDesc')}{' '}
                  <a href="mailto:support@mikanda.app">support@mikanda.app</a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════ ACCOMPAGNEMENT ═══════ */}
      <section className="lp-section lp-support" id="support">
        <div className="lp-container">
          <div className="lp-section-intro">
            <span className="lp-tag">{t('landing.supportTag')}</span>
            <h2>{t('landing.supportTitle')}</h2>
            <p>{t('landing.supportDesc')}</p>
          </div>
          <div className="lp-support-content">
            <div className="lp-support-main">
              <h3>{t('landing.supportHeading')}</h3>
              <p className="lp-support-highlight">{t('landing.supportHighlight')}</p>
              <ul className="lp-support-features">
                <li><FiCheck /> {t('landing.supportFree')}</li>
                <li><FiCheck /> {t('landing.supportTools')}</li>
                <li><FiCheck /> {t('landing.supportGuides')}</li>
                <li><FiCheck /> {t('landing.supportChecklists')}</li>
                <li><FiCheck /> {t('landing.supportSearch')}</li>
                <li><FiCheck /> {t('landing.supportHistory')}</li>
              </ul>
            </div>
            <div className="lp-support-accompaniment">
              <h3>{t('landing.accompTitle')}</h3>
              <p className="lp-support-subtitle">{t('landing.accompSubtitle')}</p>
              <div className="lp-accomp-card">
                <div className="lp-accomp-icon"><HiOutlineHeart /></div>
                <h4>{t('landing.accompPersonalized')}</h4>
                <p>{t('landing.accompPersonalizedDesc')}</p>
                <ul className="lp-accomp-list">
                  <li>{t('landing.accompComplexity')}</li>
                  <li>{t('landing.accompDocuments')}</li>
                  <li>{t('landing.accompTime')}</li>
                  <li>{t('landing.accompSpecimen')}</li>
                </ul>
              </div>
              <div className="lp-accomp-note">
                <strong>{t('landing.accompNote')}</strong>
                <p>{t('landing.accompNoteDesc')}</p>
              </div>
              <Link to="/demarches" className="btn btn-accent btn-lg">{t('landing.accompCta')}</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════ FAQ ═══════ */}
      <section className="lp-section lp-faq" id="faq">
        <div className="lp-container">
          <div className="lp-section-intro">
            <span className="lp-tag">{t('landing.faqTag')}</span>
            <h2>{t('landing.faqTitle')}</h2>
          </div>
          <div className="lp-faq-list">
            {FAQS.map((f, i) => (
              <div key={i} className={`lp-faq-item ${openFaq === i ? 'open' : ''}`}>
                <button className="lp-faq-q" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  <span>{f.q}</span>
                  <span className="lp-faq-arrow">{openFaq === i ? '−' : '+'}</span>
                </button>
                {openFaq === i && <div className="lp-faq-a">{f.a}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ SECURITY ═══════ */}
      <section className="lp-section lp-security">
        <div className="lp-container">
          <h2 className="lp-section-title"><BsShieldLock /> {t('landing.securityTitle')}</h2>
          <p className="lp-section-subtitle">{t('landing.securityDesc')}</p>
          <div className="lp-security-grid">
            <div className="lp-security-item">
              <span className="lp-security-icon"><HiOutlineLockClosed /></span>
              <h3>{t('landing.securityEncrypted')}</h3>
              <p>{t('landing.securityEncryptedDesc')}</p>
            </div>
            <div className="lp-security-item">
              <span className="lp-security-icon"><HiOutlineShieldCheck /></span>
              <h3>{t('landing.securityPrivacy')}</h3>
              <p>{t('landing.securityPrivacyDesc')}</p>
            </div>
            <div className="lp-security-item">
              <span className="lp-security-icon"><HiOutlineCheck /></span>
              <h3>{t('landing.securityVerified')}</h3>
              <p>{t('landing.securityVerifiedDesc')}</p>
            </div>
            <div className="lp-security-item">
              <span className="lp-security-icon"><HiOutlineRefresh /></span>
              <h3>{t('landing.securityUpdates')}</h3>
              <p>{t('landing.securityUpdatesDesc')}</p>
            </div>
            <div className="lp-security-item">
              <span className="lp-security-icon"><HiOutlineKey /></span>
              <h3>{t('landing.securityPassword')}</h3>
              <p>{t('landing.securityPasswordDesc')}</p>
            </div>
            <div className="lp-security-item">
              <span className="lp-security-icon"><HiOutlineClipboardList /></span>
              <h3>{t('landing.securityTransparency')}</h3>
              <p>{t('landing.securityTransparencyDesc')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════ DOWNLOAD APP ═══════ */}
      <section className="lp-section lp-download-app" id="download-app">
        <div className="lp-container">
          <div className="lp-download-inner">
            <div className="lp-download-copy">
              <span className="lp-tag">{t('landing.downloadTag')}</span>
              <h2>{t('landing.downloadTitle')}</h2>
              <p>{t('landing.downloadDesc')}</p>
              <div className="lp-store-buttons" aria-label={t('landing.downloadOptions')}>
                <a className="lp-store-button" href="https://play.google.com/store/search?q=Mikanda&c=apps" target="_blank" rel="noreferrer" aria-label={t('landing.playStoreAria')}>
                  <FaGooglePlay aria-hidden="true" />
                  <span>
                    <small>{t('landing.getItOn')}</small>
                    <strong>Google Play</strong>
                  </span>
                </a>
                <a className="lp-store-button" href="https://www.apple.com/app-store/" target="_blank" rel="noreferrer" aria-label={t('landing.appStoreAria')}>
                  <FaApple aria-hidden="true" />
                  <span>
                    <small>{t('landing.downloadOn')}</small>
                    <strong>App Store</strong>
                  </span>
                </a>
              </div>
            </div>
            <div className="lp-download-visual" aria-hidden="true">
              <div className="lp-download-phone">
                <img src={phoneNewImage} alt="" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════ CTA / SIGN UP ═══════ */}
      <section className="lp-section lp-cta-final">
        <div className="lp-hero-decor lp-cta-final-bg" aria-hidden="true">
          <span className="lp-float-doc lp-float-1"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-2"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-3"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-4"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-5"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-6"><HiOutlineDocumentText /></span>
        </div>
        <div className="lp-container">
          <div className="lp-cta-final-inner">
            <div className="lp-cta-final-content">
              <span className="lp-hero-badge">{t('landing.ctaBadge')}</span>
              <h2>{t('landing.ctaTitle')}<br /><span className="lp-highlight">{t('landing.ctaTitleHighlight')}</span></h2>
              <p>{t('landing.ctaDesc')}</p>
              <div className="lp-hero-cta">
                {isAuthenticated ? (
                  <Link to="/demarches" className="btn btn-accent btn-lg">{t('landing.startNow')}</Link>
                ) : (
                  <>
                    <Link to="/register" className="btn btn-accent btn-lg">{t('landing.createAccountFree')}</Link>
                    <Link to="/login" className="btn btn-outline-white btn-lg">{t('auth.login')}</Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
