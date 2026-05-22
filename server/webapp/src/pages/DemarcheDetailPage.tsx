import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { demarcheService, type DemarcheDetail } from '@/services/demarches';
import { useAuth, useChecklist, useHistory, useLanguage } from '@/context';
import PriceBreakdown from '@/components/PriceBreakdown';
import AccompanimentRequestModal from '@/components/AccompanimentRequestModal';
import { HiOutlineClock, HiOutlineEye, HiOutlineDocumentText, HiOutlineClipboardList, HiOutlineLocationMarker, HiOutlineExclamation, HiOutlineBan, HiOutlineNewspaper, HiOutlinePhone, HiOutlineMail, HiOutlineLink, HiOutlinePaperClip, HiOutlineMap, HiOutlineCheckCircle, HiOutlineMinusCircle } from 'react-icons/hi';
import { FiTarget, FiEdit3, FiAlertTriangle, FiFileText } from 'react-icons/fi';
import { BsBuilding } from 'react-icons/bs';

type TabKey = 'overview' | 'steps' | 'docs' | 'locations' | 'faq' | 'assistance';
type SubmissionLocation = DemarcheDetail['submission_locations'][number];

export default function DemarcheDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const { addEntry: addHistoryEntry } = useHistory();
  const { loadChecklist, getChecklistData, toggleItem, resetChecklist, isItemCheckedLocal, toggleItemLocal, getCheckedLocal } = useChecklist();
  const { t, language } = useLanguage();
  
  const [demarche, setDemarche] = useState<DemarcheDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [isAccompanimentModalOpen, setIsAccompanimentModalOpen] = useState(false);
  
  // Ref to prevent duplicate API calls (React Strict Mode in dev calls effect twice)
  const demarcheLoadedRef = useRef<string | null>(null);
  const historyCreatedRef = useRef<string | null>(null);

  const demarcheId = id || '';

  useEffect(() => {
    if (!id) return;
    
    // Prevent duplicate getDemarche() call due to React Strict Mode
    if (demarcheLoadedRef.current === id) {
      return;
    }
    
    setLoading(true);
    setError(null);
    
    
    // Mark as loaded immediately to prevent double-call
    demarcheLoadedRef.current = id;
    
    demarcheService.getDemarche(Number(id))
      .then(({ data }) => {
        setDemarche(data);
        if (isAuthenticated) {
          // Only create history entry once per demarche id
          if (historyCreatedRef.current !== id) {
            historyCreatedRef.current = id;
            addHistoryEntry(Number(id))
              .then(() => {
              })
              .catch((err) => {
                console.error('[DemarcheDetail] History creation failed:', err);
                // Reset ref on error so it can retry on next navigation
                historyCreatedRef.current = null;
              });
          } else {
           }
          loadChecklist(id).catch(() => {});
        } else {
          }
      })
      .catch(() => setError(t('demarcheDetail.loadError')))
      .finally(() => setLoading(false));
  }, [id, isAuthenticated, loadChecklist, language]);

  // Checklist progress (API-backed or localStorage)
  const clData = getChecklistData(demarcheId);
  const localChecked = getCheckedLocal(demarcheId);
  const totalDocs = demarche?.required_documents.length || 0;
  let checkedCount: number;
  let progress: number;

  if (isAuthenticated && clData) {
    checkedCount = clData.items.filter(i => i.is_checked).length;
    const total = clData.items.length || totalDocs;
    progress = total > 0 ? Math.round((checkedCount / total) * 100) : 0;
  } else {
    checkedCount = totalDocs > 0 ? demarche!.required_documents.filter(d => localChecked[d.id]).length : 0;
    progress = totalDocs > 0 ? Math.round((checkedCount / totalDocs) * 100) : 0;
  }

  if (loading) return (
    <div className="page">
      <div className="loader"><div className="spinner" /><p>{t('demarcheDetail.loadingDemarche')}</p></div>
    </div>
  );

  if (error) return (
    <div className="page">
      <div className="error-state">
        <p className="error-icon"><FiAlertTriangle /></p>
        <p>{error}</p>
        <Link to="/demarches" className="btn btn-primary btn-sm">{t('demarcheDetail.backToDemarches')}</Link>
      </div>
    </div>
  );

  if (!demarche) return (
    <div className="page">
      <div className="empty-state">
        <p className="empty-icon"><FiFileText /></p>
        <h3>{t('demarcheDetail.notFound')}</h3>
        <p>{t('demarcheDetail.notFoundDesc')}</p>
        <Link to="/demarches" className="btn btn-primary">{t('demarcheDetail.seeDemarches')}</Link>
      </div>
    </div>
  );

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: 'overview', label: t('demarcheDetail.tabOverview') },
    { key: 'steps', label: t('demarcheDetail.tabSteps'), count: demarche.steps.length },
    { key: 'docs', label: t('demarcheDetail.tabDocuments'), count: totalDocs },
    { key: 'locations', label: t('demarcheDetail.tabLocations'), count: demarche.submission_locations.length },
    { key: 'faq', label: t('demarcheDetail.tabFaq'), count: demarche.faqs.length },
    { key: 'assistance', label: t('demarcheDetail.tabAssistance') },
  ];

  const buildLocationMapLink = (loc: SubmissionLocation): string => {
    const params = new URLSearchParams();
    if (loc.latitude) params.set('lat', loc.latitude);
    if (loc.longitude) params.set('lng', loc.longitude);
    if (loc.display_name) params.set('name', loc.display_name);
    if (loc.address) params.set('address', loc.address);
    if (loc.commune) params.set('commune', loc.commune);
    if (loc.city) params.set('city', loc.city);
    return `/carte?${params.toString()}`;
  };

  return (
    <div className="page demarche-detail dd-page">
      <Link to="/demarches" className="back-link">← {t('demarcheDetail.backToDemarches')}</Link>

      {/* ═══════ HERO HEADER ═══════ */}
      <header className="dd-hero">
        <div className="dd-hero-content">
          <div className="dd-badges">
            {demarche.category_name && <span className="badge dd-badge-cat">{demarche.category_name}</span>}
          </div>
          <h1>{demarche.display_title}</h1>
          {demarche.administration && (
            <p className="dd-admin"><BsBuilding /> {demarche.administration}</p>
          )}
        </div>

        {/* Quick stats */}
        <div className="dd-stats-bar">
          {demarche.estimated_time && (
            <div className="dd-stat">
              <span className="dd-stat-icon"><HiOutlineClock /></span>
              <div><span className="dd-stat-label">{t('demarcheDetail.estimatedTime')}</span><strong>{demarche.estimated_time}</strong></div>
            </div>
          )}
          {(demarche.official_cost || demarche.accompaniment_price) && (
            <div className="dd-stat">
              <PriceBreakdown
                officialCost={demarche.official_cost}
                accompanimentPrice={demarche.accompaniment_price}
                showLabel={true}
              />
            </div>
          )}
          {demarche.schedule && (
            <div className="dd-stat">
              <span className="dd-stat-icon"><HiOutlineClock /></span>
              <div><span className="dd-stat-label">{t('demarcheDetail.schedule')}</span><strong>{demarche.schedule}</strong></div>
            </div>
          )}
          <div className="dd-stat">
            <span className="dd-stat-icon"><HiOutlineEye /></span>
            <div><span className="dd-stat-label">{t('demarcheDetail.consultations')}</span><strong>{demarche.views_count}</strong></div>
          </div>
          {totalDocs > 0 && (
            <div className="dd-stat">
              <span className="dd-stat-icon"><HiOutlineDocumentText /></span>
              <div><span className="dd-stat-label">{t('demarcheDetail.requiredDocs')}</span><strong>{totalDocs}</strong></div>
            </div>
          )}
        </div>
      </header>

      {/* ═══════ PROGRESS BAR (if has docs) ═══════ */}
      {totalDocs > 0 && (
        <div className="dd-progress-card">
          <div className="dd-progress-header">
            <h3><HiOutlineClipboardList /> {t('demarcheDetail.checklistProgress')}</h3>
            <span className="dd-progress-pct">{progress}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%`, background: progress === 100 ? 'var(--success)' : 'var(--primary)' }} />
          </div>
          <p className="dd-progress-text">
            {checkedCount}/{totalDocs} {t('demarcheDetail.documentsPrepared', { count: checkedCount })}
            {progress === 100 && <span className="dd-progress-done"> — {t('demarcheDetail.dossierComplete')} <HiOutlineCheckCircle /></span>}
          </p>
        </div>
      )}



      {/* ═══════ TABS ═══════ */}
      <div className="detail-tabs dd-tabs">
        {tabs.map(t => (
          <button
            key={t.key}
            className={`tab ${activeTab === t.key ? 'active' : ''}`}
            onClick={() => setActiveTab(t.key)}
          >
            <span>{t.label}</span>
            {t.count !== undefined && <span className="dd-tab-count">{t.count}</span>}
          </button>
        ))}
      </div>

      {/* ═══════ TAB: OVERVIEW ═══════ */}
      {activeTab === 'overview' && (
        <div className="dd-tab-content">
          {/* Description */}
          <section className="dd-section">
            <h2><FiEdit3 /> {t('demarcheDetail.description')}</h2>
            <p className="dd-description">{demarche.display_description}</p>
          </section>

          {/* Objective & Use case */}
          {(demarche.display_objective || demarche.display_use_case) && (
            <div className="dd-info-grid">
              {demarche.display_objective && (
                <div className="dd-info-card">
                  <div className="dd-info-icon"><FiTarget /></div>
                  <div>
                    <h3>{t('demarcheDetail.objective')}</h3>
                    <p>{demarche.display_objective}</p>
                  </div>
                </div>
              )}
              {demarche.display_use_case && (
                <div className="dd-info-card">
                  <div className="dd-info-icon"><HiOutlineClipboardList /></div>
                  <div>
                    <h3>{t('demarcheDetail.useCase')}</h3>
                    <p>{demarche.display_use_case}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quick summary cards */}
          <div className="dd-summary-grid">
            {demarche.steps.length > 0 && (
              <button className="dd-summary-card" onClick={() => setActiveTab('steps')}>
                <span className="dd-summary-icon"><HiOutlineLocationMarker /></span>
                <strong>{demarche.steps.length} {t('demarcheDetail.stepsLabel')}</strong>
                <p>{t('demarcheDetail.detailedProcess')}</p>
              </button>
            )}
            {totalDocs > 0 && (
              <button className="dd-summary-card" onClick={() => setActiveTab('docs')}>
                <span className="dd-summary-icon"><HiOutlineDocumentText /></span>
                <strong>{totalDocs} {t('demarcheDetail.documentsLabel')}</strong>
                <p>{t('demarcheDetail.interactiveChecklist')}</p>
              </button>
            )}
            {demarche.submission_locations.length > 0 && (
              <button className="dd-summary-card" onClick={() => setActiveTab('locations')}>
                <span className="dd-summary-icon"><HiOutlineLocationMarker /></span>
                <strong>{demarche.submission_locations.length} {t('demarcheDetail.locationsLabel')}</strong>
                <p>{t('demarcheDetail.whereToGo')}</p>
              </button>
            )}
            {demarche.common_mistakes.length > 0 && (
              <div className="dd-summary-card dd-summary-warning">
                <span className="dd-summary-icon"><HiOutlineExclamation /></span>
                <strong>{demarche.common_mistakes.length} {t('demarcheDetail.mistakesLabel')}</strong>
                <p>{t('demarcheDetail.toAvoid')}</p>
              </div>
            )}
          </div>

          {/* Common mistakes */}
          {demarche.common_mistakes.length > 0 && (
            <section className="dd-section">
              <h2><HiOutlineExclamation /> {t('demarcheDetail.commonMistakes')}</h2>
              <div className="dd-mistakes-list">
                {demarche.common_mistakes.map((m) => (
                  <div key={m.id} className="dd-mistake-card">
                    <div className="dd-mistake-icon"><HiOutlineBan /></div>
                    <div>
                      <strong>{m.display_title}</strong>
                      <p>{m.display_description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Updates */}
          {demarche.updates.length > 0 && (
            <section className="dd-section">
              <h2><HiOutlineNewspaper /> {t('demarcheDetail.recentUpdates')}</h2>
              <div className="dd-updates-timeline">
                {demarche.updates.map((u) => (
                  <div key={u.id} className="dd-update-item">
                    <div className="dd-update-dot" />
                    <div>
                      <span className="dd-update-date">{new Date(u.updated_at).toLocaleDateString(language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : language === 'ln' ? 'fr-CD' : 'sw-CD', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                      <p>{u.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ═══════ TAB: STEPS ═══════ */}
      {activeTab === 'steps' && (
        <div className="dd-tab-content">
          {demarche.steps.length > 0 ? (
            <div className="dd-steps-timeline">
              {demarche.steps.map((s, i) => (
                <div key={s.id} className="dd-step">
                  <div className="dd-step-left">
                    <div className="dd-step-num">{s.step_number}</div>
                    {i < demarche.steps.length - 1 && <div className="dd-step-line" />}
                  </div>
                  <div className="dd-step-body">
                    <h3>{s.display_title}</h3>
                    <p>{s.display_description}</p>
                    {(s.location || s.step_duration || s.documents_needed) && (
                      <div className="dd-step-tags">
                        {s.location && <span className="dd-step-tag"><HiOutlineLocationMarker /> {s.location}</span>}
                        {s.step_duration && <span className="dd-step-tag"><HiOutlineClock /> {s.step_duration}</span>}
                        {s.documents_needed && <span className="dd-step-tag"><HiOutlineDocumentText /> {s.documents_needed}</span>}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="dd-empty">
              <p>{t('demarcheDetail.noSteps')}</p>
            </div>
          )}
        </div>
      )}

      {/* ═══════ TAB: DOCUMENTS (Interactive Checklist) ═══════ */}
      {activeTab === 'docs' && (
        <div className="dd-tab-content">
          {totalDocs > 0 ? (
            <>
              {/* Inline progress */}
              <div className="dd-checklist-header">
                <p>{checkedCount}/{isAuthenticated && clData ? clData.items.length : totalDocs} {t('demarcheDetail.prepared')}</p>
                {checkedCount > 0 && (
                  <button className="btn btn-sm btn-secondary" onClick={() => resetChecklist(demarcheId)}>
                    {t('demarcheDetail.reset')}
                  </button>
                )}
              </div>

              {/* Authenticated: show API checklist items */}
              {isAuthenticated && clData ? (
                <>
                  {clData.items.length > 0 ? (
                    <div className="dd-doc-list">
                      {clData.items.map((item) => {
                        const reqDoc = demarche!.required_documents.find(d => d.display_name === item.title);
                        return (
                          <div
                            key={item.id}
                            className={`dd-doc-item ${item.is_checked ? 'dd-doc-checked' : ''}`}
                            onClick={() => toggleItem(demarcheId, item.id)}
                          >
                            <input
                              type="checkbox"
                              checked={item.is_checked}
                              onChange={() => toggleItem(demarcheId, item.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="dd-doc-checkbox"
                            />
                            <div className="dd-doc-content">
                              <strong>{item.title}</strong>
                              {item.description && <p>{item.description}</p>}
                              <div className="dd-doc-tags">
                                {reqDoc?.is_mandatory ? (
                                  <span className="badge mandatory">{t('demarcheDetail.mandatory')}</span>
                                ) : reqDoc ? (
                                  <span className="badge">{t('demarcheDetail.optional')}</span>
                                ) : (
                                  <span className="badge">{t('demarcheDetail.personal')}</span>
                                )}
                                {reqDoc?.must_be_certified && <span className="badge certified">{t('demarcheDetail.certifiedRequired')}</span>}
                                {reqDoc && reqDoc.copies_needed > 1 && <span className="badge">{reqDoc.copies_needed} {t('demarcheDetail.copies')}</span>}
                              </div>
                            </div>
                            <div className="dd-doc-status">
                              {item.is_checked ? <HiOutlineCheckCircle /> : <HiOutlineMinusCircle />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="dd-empty"><p>{t('demarcheDetail.loadingChecklist')}</p></div>
                  )}
                </>
              ) : (
                <>
                  {/* Unauthenticated: localStorage fallback with required documents */}
                  {/* Mandatory docs */}
                  {demarche.required_documents.filter(d => d.is_mandatory).length > 0 && (
                    <div className="dd-doc-section">
                      <h3>{t('demarcheDetail.mandatoryDocs')}</h3>
                      <div className="dd-doc-list">
                        {demarche.required_documents.filter(d => d.is_mandatory).map((doc) => {
                          const isChecked = isItemCheckedLocal(demarcheId, doc.id);
                          return (
                            <div
                              key={doc.id}
                              className={`dd-doc-item ${isChecked ? 'dd-doc-checked' : ''}`}
                              onClick={() => toggleItemLocal(demarcheId, doc.id)}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleItemLocal(demarcheId, doc.id)}
                                onClick={(e) => e.stopPropagation()}
                                className="dd-doc-checkbox"
                              />
                              <div className="dd-doc-content">
                                <strong>{doc.display_name}</strong>
                                {doc.display_description && <p>{doc.display_description}</p>}
                                <div className="dd-doc-tags">
                                  <span className="badge mandatory">{t('demarcheDetail.mandatory')}</span>
                                  {doc.must_be_certified && <span className="badge certified">{t('demarcheDetail.certifiedRequired')}</span>}
                                  {doc.copies_needed > 1 && <span className="badge">{doc.copies_needed} {t('demarcheDetail.copies')}</span>}
                                </div>
                              </div>
                              <div className="dd-doc-status">
                                {isChecked ? <HiOutlineCheckCircle /> : <HiOutlineMinusCircle />}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Optional docs */}
                  {demarche.required_documents.filter(d => !d.is_mandatory).length > 0 && (
                    <div className="dd-doc-section">
                      <h3>{t('demarcheDetail.optionalDocs')}</h3>
                      <div className="dd-doc-list">
                        {demarche.required_documents.filter(d => !d.is_mandatory).map((doc) => {
                          const isChecked = isItemCheckedLocal(demarcheId, doc.id);
                          return (
                            <div
                              key={doc.id}
                              className={`dd-doc-item ${isChecked ? 'dd-doc-checked' : ''}`}
                              onClick={() => toggleItemLocal(demarcheId, doc.id)}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleItemLocal(demarcheId, doc.id)}
                                onClick={(e) => e.stopPropagation()}
                                className="dd-doc-checkbox"
                              />
                              <div className="dd-doc-content">
                                <strong>{doc.display_name}</strong>
                                {doc.display_description && <p>{doc.display_description}</p>}
                                <div className="dd-doc-tags">
                                  <span className="badge">{t('demarcheDetail.optional')}</span>
                                  {doc.must_be_certified && <span className="badge certified">{t('demarcheDetail.certifiedRequired')}</span>}
                                  {doc.copies_needed > 1 && <span className="badge">{doc.copies_needed} {t('demarcheDetail.copies')}</span>}
                                </div>
                              </div>
                              <div className="dd-doc-status">
                                {isChecked ? <HiOutlineCheckCircle /> : <HiOutlineMinusCircle />}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="dd-checklist-footer">
                <Link to={`/demarches/${demarche.id}/checklist`} className="btn btn-primary btn-sm">
                  <HiOutlineClipboardList /> {t('demarcheDetail.viewFullChecklist')}
                </Link>
              </div>
            </>
          ) : (
            <div className="dd-empty">
              <p>{t('demarcheDetail.noDocsRequired')}</p>
            </div>
          )}
        </div>
      )}

      {/* ═══════ TAB: LOCATIONS ═══════ */}
      {activeTab === 'locations' && (
        <div className="dd-tab-content">
          {demarche.submission_locations.length > 0 ? (
            <div className="dd-locations-grid">
              {demarche.submission_locations.map((loc) => (
                <div key={loc.id} className="dd-location-card">
                  <div className="dd-loc-header">
                    <span className="dd-loc-pin"><HiOutlineLocationMarker /></span>
                    <h3>{loc.display_name}</h3>
                  </div>
                  <div className="dd-loc-details">
                    {loc.address && (
                      <div className="dd-loc-row">
                        <span className="dd-loc-label">{t('demarcheDetail.address')}</span>
                        <span>{loc.address}</span>
                      </div>
                    )}
                    {loc.commune && (
                      <div className="dd-loc-row">
                        <span className="dd-loc-label">{t('demarcheDetail.commune')}</span>
                        <span>{loc.commune}</span>
                      </div>
                    )}
                    {loc.city && (
                      <div className="dd-loc-row">
                        <span className="dd-loc-label">{t('demarcheDetail.city')}</span>
                        <span>{loc.city}</span>
                      </div>
                    )}
                    {loc.opening_hours && (
                      <div className="dd-loc-row">
                        <span className="dd-loc-label">{t('demarcheDetail.openingHours')}</span>
                        <span>{loc.opening_hours}</span>
                      </div>
                    )}
                    {loc.phone && (
                      <div className="dd-loc-row">
                        <span className="dd-loc-label">{t('demarcheDetail.phone')}</span>
                        <a href={`tel:${loc.phone}`}>{loc.phone}</a>
                      </div>
                    )}
                    {loc.landmark && (
                      <div className="dd-loc-row">
                        <span className="dd-loc-label">{t('demarcheDetail.landmark')}</span>
                        <span>{loc.landmark}</span>
                      </div>
                    )}
                  </div>
                  {loc.latitude && loc.longitude && (
                    <Link
                      to={buildLocationMapLink(loc)}
                      className="btn btn-sm dd-map-btn"
                    >
                      <HiOutlineMap /> {t('demarcheDetail.locateOnMap')}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="dd-empty">
              <p>{t('demarcheDetail.noLocations')}</p>
            </div>
          )}
        </div>
      )}

      {/* ═══════ TAB: FAQ ═══════ */}
      {activeTab === 'faq' && (
        <div className="dd-tab-content">
          {demarche.faqs.length > 0 ? (
            <div className="dd-faq-list">
              {demarche.faqs.map((f) => (
                <details key={f.id} className="dd-faq-item">
                  <summary>{f.display_question}</summary>
                  <p>{f.display_answer}</p>
                </details>
              ))}
            </div>
          ) : (
            <div className="dd-empty">
              <p>{t('demarcheDetail.noFaq')}</p>
            </div>
          )}
        </div>
      )}

      {/* ═══════ TAB: ASSISTANCE ═══════ */}
      {activeTab === 'assistance' && (
        <div className="dd-tab-content">
          {demarche.assistances.length > 0 ? (
            <div className="dd-assist-grid">
              {demarche.assistances.map((a) => (
                <div key={a.id} className="dd-assist-card">
                  {a.contact && (
                    <div className="dd-assist-row">
                      <span className="dd-assist-icon"><HiOutlinePhone /></span>
                      <div>
                        <strong>{t('demarcheDetail.contact')}</strong>
                        <p>{a.contact}</p>
                      </div>
                    </div>
                  )}
                  {a.email && (
                    <div className="dd-assist-row">
                      <span className="dd-assist-icon"><HiOutlineMail /></span>
                      <div>
                        <strong>{t('demarcheDetail.email')}</strong>
                        <p><a href={`mailto:${a.email}`}>{a.email}</a></p>
                      </div>
                    </div>
                  )}
                  {a.useful_links && (
                    <div className="dd-assist-row">
                      <span className="dd-assist-icon"><HiOutlineLink /></span>
                      <div>
                        <strong>{t('demarcheDetail.usefulLinks')}</strong>
                        <ul className="dd-assist-links">
                          {a.useful_links.split('\n').filter(Boolean).map((l, i) => (
                            <li key={i}><a href={l.trim()} target="_blank" rel="noopener noreferrer">{l.trim()}</a></li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                  {a.related_documents && (
                    <div className="dd-assist-row">
                      <span className="dd-assist-icon"><HiOutlinePaperClip /></span>
                      <div>
                        <strong>{t('demarcheDetail.relatedDocuments')}</strong>
                        <p>{a.related_documents}</p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="dd-empty">
              <p>{t('demarcheDetail.noAssistance')}</p>
            </div>
          )}
        </div>
      )}

      {/* ═══════ ACCOMPANIMENT REQUEST MODAL ═══════ */}
      <AccompanimentRequestModal
        isOpen={isAccompanimentModalOpen}
        onClose={() => setIsAccompanimentModalOpen(false)}
        predossierId={undefined} // We'll get this from context when creating predossier
        demarchePrice={demarche?.official_cost ?? undefined}
        accompanimentPrice={demarche?.accompaniment_price ?? undefined}
        demarcheTitle={demarche?.display_title}
        onSuccess={() => {
         }}
      />
    </div>
  );
}
