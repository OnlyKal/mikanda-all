import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineFolderOpen, HiOutlineRefresh, HiOutlineDocumentText, HiOutlineUpload, HiOutlineCheckCircle, HiOutlineDownload, HiOutlinePaperClip, HiOutlineCalendar, HiOutlineLocationMarker, HiOutlineSearch, HiOutlineX, HiOutlineBell, HiOutlineClock, HiOutlineAnnotation, HiOutlineLightningBolt, HiOutlineFlag, HiOutlineCreditCard } from 'react-icons/hi';
import {
  predossierService,
  type PreDossierListItem,
  type PreDossierDetail,
  type PreDossierStats,
  type PaymentCurrency,
  type PaymentStatus,
} from '@/services/predossiers';
import { demarcheService, type DemarcheListItem } from '@/services/demarches';
import { useToast, useLanguage } from '@/context';
import AccompanimentRequestModal from '@/components/AccompanimentRequestModal';
import PaymentModal from '@/components/PaymentModal';

type View = 'list' | 'detail' | 'create';

export default function PreDossiersPage() {
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | 'idle' | 'checking' | 'timeout'>('idle');
    const [paymentMessage, setPaymentMessage] = useState<string | null>(null);

    const resetPaymentState = () => {
      setPaymentLoading(false);
      setPaymentStatus('idle');
      setPaymentMessage(null);
    };

    const wait = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms));

    const PAYMENT_USER_MESSAGES = {
      pending: 'Vérification du paiement...',
      success: 'Votre transaction a été validée.',
      failed: 'Impossible de finaliser la transaction. Veuillez réessayer.',
    } as const;

    const handleFlexPayPayment = async (phone: string, currency: PaymentCurrency) => {
      if (!detail?.id) return;
      setPaymentLoading(true);
      setPaymentStatus('pending');
      setPaymentMessage(PAYMENT_USER_MESSAGES.pending);
      try {
        const { data } = await predossierService.startFlexPayPayment(detail.id, { phone, currency, type: 1 });
        setPaymentStatus('pending');
        setPaymentMessage(PAYMENT_USER_MESSAGES.pending);

        for (let attempt = 0; attempt < 20; attempt += 1) {
          await wait(attempt === 0 ? 3500 : 5000);
          setPaymentStatus('checking');
          setPaymentMessage(PAYMENT_USER_MESSAGES.pending);

          const check = await predossierService.checkFlexPayPayment(detail.id, data.orderNumber);
          if (check.data.status === 'success') {
            setPaymentStatus('success');
            setPaymentMessage(PAYMENT_USER_MESSAGES.success);
            addToast('success', PAYMENT_USER_MESSAGES.success);
            await openDetail(detail.id);
            window.setTimeout(() => {
              setIsPaymentModalOpen(false);
              resetPaymentState();
            }, 1400);
            return;
          }

          if (check.data.status === 'failed') {
            setPaymentStatus('failed');
            setPaymentMessage(PAYMENT_USER_MESSAGES.failed);
            addToast('error', PAYMENT_USER_MESSAGES.failed);
            await openDetail(detail.id);
            return;
          }

          setPaymentStatus('pending');
          setPaymentMessage(PAYMENT_USER_MESSAGES.pending);
        }

        setPaymentStatus('timeout');
        setPaymentMessage(PAYMENT_USER_MESSAGES.pending);
        addToast('info', PAYMENT_USER_MESSAGES.pending);
      } catch (err) {
        const data = (err as any)?.response?.data;
        setPaymentStatus('failed');
        setPaymentMessage(PAYMENT_USER_MESSAGES.failed);
        addToast('error', PAYMENT_USER_MESSAGES.failed);
        if (data?.status === 'failed' && detail?.id) {
          await openDetail(detail.id);
        }
      } finally {
        setPaymentLoading(false);
      }
    };
  const { addToast } = useToast();
  const { t, language } = useLanguage();

  // Translation labels
  const STATUS_LABELS: Record<string, string> = {
    not_started: t('predossiers.status.notStarted'),
    in_progress: t('predossiers.status.inProgress'),
    documents_ready: t('predossiers.status.documentsReady'),
    submitted: t('predossiers.status.submitted'),
    completed: t('predossiers.status.completed'),
    cancelled: t('predossiers.status.cancelled'),
    pending: t('predossiers.status.pending') || 'En attente',
    accompaniment_accepted_unpaid: t('predossiers.status.accompanimentAcceptedUnpaid') || 'Accompagnement accepté – Non payé',
    awaiting_payment: t('predossiers.status.awaitingPayment') || 'Attente de paiement',
  };
  const dateLocale = language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : language === 'sw' ? 'sw-KE' : 'fr-FR';

  const [view, setView] = useState<View>('list');
  const [predossiers, setPredossiers] = useState<PreDossierListItem[]>([]);
  const [detail, setDetail] = useState<PreDossierDetail | null>(null);
  const [stats, setStats] = useState<PreDossierStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isAccompanimentModalOpen, setIsAccompanimentModalOpen] = useState(false);

  // Create form
  const [createForm, setCreateForm] = useState({ demarche: '', title: '', target_date: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);

  // Demarche selection
  const [demarches, setDemarches] = useState<DemarcheListItem[]>([]);
  const [demarcheSearch, setDemarcheSearch] = useState('');
  const [showDemarcheDropdown, setShowDemarcheDropdown] = useState(false);
  const [selectedDemarche, setSelectedDemarche] = useState<DemarcheListItem | null>(null);
  const [loadingDemarches, setLoadingDemarches] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Note form
  const [noteText, setNoteText] = useState('');
  const [noteType, setNoteType] = useState<'note' | 'reminder' | 'progress'>('note');
  const [addingNote, setAddingNote] = useState(false);

  const fetchList = useCallback(async () => {
    try {
      const params: Record<string, string> = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      const { data } = await predossierService.getAll(params);
      const list = Array.isArray(data) ? data : (data as any).results ?? [];
      setPredossiers(list);
    } catch { /* global handler */ }
  }, [statusFilter]);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await predossierService.getStats();
      setStats(data);
    } catch { /* ignore */ }
  }, []);

  // Refresh data when language changes
  useEffect(() => {
    setLoading(true);
    Promise.all([fetchList(), fetchStats()]).finally(() => setLoading(false));
  }, [fetchList, fetchStats, language]);

  // Charger les démarches quand on ouvre le formulaire de création
  useEffect(() => {
    if (view === 'create' && demarches.length === 0) {
      setLoadingDemarches(true);
      demarcheService.getDemarches()
        .then(({ data }) => {
          const list = Array.isArray(data) ? data : (data as any).results ?? [];
          setDemarches(list);
        })
        .catch(() => addToast('error', t('predossiers.toast.loadDemarchesError')))
        .finally(() => setLoadingDemarches(false));
    }
  }, [view, demarches.length, addToast, t]);

  // Fermer le dropdown quand on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDemarcheDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filtrer les démarches selon la recherche
  const filteredDemarches = demarches.filter(d =>
    d.display_title.toLowerCase().includes(demarcheSearch.toLowerCase()) ||
    d.category_name?.toLowerCase().includes(demarcheSearch.toLowerCase())
  );

  const handleSelectDemarche = (demarche: DemarcheListItem) => {
    setSelectedDemarche(demarche);
    setCreateForm({ ...createForm, demarche: String(demarche.id) });
    setDemarcheSearch('');
    setShowDemarcheDropdown(false);
  };

  const clearDemarcheSelection = () => {
    setSelectedDemarche(null);
    setCreateForm({ ...createForm, demarche: '' });
    setDemarcheSearch('');
  };

  const openDetail = async (id: string) => {
    setLoading(true);
    try {
      const { data } = await predossierService.getOne(id);
      setDetail(data);
      setView('detail');
    } catch {
      addToast('error', t('predossiers.toast.loadError'));
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.demarche || !createForm.title) {
      addToast('error', t('predossiers.toast.requiredFields'));
      return;
    }
    setSubmitting(true);
    try {
      await predossierService.create({
        demarche: Number(createForm.demarche),
        title: createForm.title,
        target_date: createForm.target_date || undefined,
        notes: createForm.notes || undefined,
      });
      addToast('success', t('predossiers.toast.created'));
      setCreateForm({ demarche: '', title: '', target_date: '', notes: '' });
      setView('list');
      fetchList();
      fetchStats();
    } catch {
      addToast('error', t('predossiers.toast.createError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitDossier = async (id: string) => {
    try {
      const { data } = await predossierService.submit(id);
      setDetail(data);
      addToast('success', t('predossiers.toast.submitted'));
      fetchList();
      fetchStats();
    } catch {
      addToast('error', t('predossiers.toast.submitError'));
    }
  };

  const handleAddNote = async () => {
    if (!detail || !noteText.trim() || addingNote) return;
    setAddingNote(true);
    try {
      await predossierService.addNote(detail.id, { content: noteText.trim(), note_type: noteType });
      const { data } = await predossierService.getOne(detail.id);
      setDetail(data);
      setNoteText('');
      addToast('success', t('predossiers.toast.noteAdded'));
    } catch { /* global handler */ }
    finally {
      setAddingNote(false);
    }
  };

  const handleUploadDoc = async (file: File) => {
    if (!detail) return;
    try {
      await predossierService.addDocument(detail.id, file, file.name);
      const { data } = await predossierService.getOne(detail.id);
      setDetail(data);
      addToast('success', t('predossiers.toast.docAdded'));
    } catch {
      addToast('error', t('predossiers.toast.uploadError'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await predossierService.remove(id);
      addToast('success', t('predossiers.toast.deleted'));
      setView('list');
      setDetail(null);
      fetchList();
      fetchStats();
    } catch { /* global handler */ }
  };

  if (loading) return <div className="page"><div className="loader"><div className="spinner" /><p>{t('common.loading')}</p></div></div>;

  // ── CREATE VIEW ──
  if (view === 'create') {
    return (
      <div className="page predossiers-page">
        <button className="back-link" onClick={() => { setView('list'); clearDemarcheSelection(); }}>← {t('predossiers.backToList')}</button>
        <h1>{t('predossiers.newTitle')}</h1>
        <form onSubmit={handleCreate} className="auth-form">
          <label>{t('predossiers.form.title')} * <input type="text" value={createForm.title} onChange={e => setCreateForm({ ...createForm, title: e.target.value })} required /></label>
          
          {/* Sélection de démarche avec recherche */}
          <div className="form-field">
            <label>{t('predossiers.form.demarche')} *</label>
            {selectedDemarche ? (
              <div className="selected-demarche">
                <div className="selected-demarche-info">
                  <span className="selected-demarche-title">{selectedDemarche.display_title}</span>
                  <span className="selected-demarche-category">{selectedDemarche.category_name}</span>
                </div>
                <button type="button" className="clear-selection" onClick={clearDemarcheSelection} aria-label={t('predossiers.form.clearSelection')}>
                  <HiOutlineX />
                </button>
              </div>
            ) : (
              <div className="demarche-selector" ref={dropdownRef}>
                <div className="search-input-wrapper">
                  <HiOutlineSearch className="search-icon" />
                  <input
                    type="text"
                    className="search-input"
                    placeholder={loadingDemarches ? t('predossiers.form.loadingDemarches') : t('predossiers.form.searchDemarche')}
                    value={demarcheSearch}
                    onChange={e => setDemarcheSearch(e.target.value)}
                    onFocus={() => setShowDemarcheDropdown(true)}
                    disabled={loadingDemarches}
                  />
                </div>
                {showDemarcheDropdown && !loadingDemarches && (
                  <div className="demarche-dropdown">
                    {filteredDemarches.length === 0 ? (
                      <div className="dropdown-empty">
                        {demarcheSearch ? t('predossiers.form.noDemarcheFound') : t('predossiers.form.typeToSearch')}
                      </div>
                    ) : (
                      <ul className="dropdown-list">
                        {filteredDemarches.slice(0, 10).map(d => (
                          <li
                            key={d.id}
                            className="dropdown-item"
                            onClick={() => handleSelectDemarche(d)}
                          >
                            <span className="dropdown-item-title">{d.display_title}</span>
                            <span className="dropdown-item-meta">
                              <span className="dropdown-item-category">{d.category_name}</span>
                            </span>
                          </li>
                        ))}
                        {filteredDemarches.length > 10 && (
                          <li className="dropdown-more">+ {filteredDemarches.length - 10} {t('predossiers.form.moreResults')}</li>
                        )}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}
            {!selectedDemarche && <span className="field-hint">{t('predossiers.form.demarcheHint')}</span>}
          </div>
          <label>{t('predossiers.form.targetDate')} <input type="date" value={createForm.target_date} onChange={e => setCreateForm({ ...createForm, target_date: e.target.value })} /></label>
          <label>{t('predossiers.form.notes')} <textarea value={createForm.notes} onChange={e => setCreateForm({ ...createForm, notes: e.target.value })} rows={3} className="filter-input" /></label>
          <div className="profile-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? t('predossiers.form.creating') : t('predossiers.form.create')}</button>
            <button type="button" className="btn btn-secondary" onClick={() => setView('list')}>{t('common.cancel')}</button>
          </div>
        </form>
      </div>
    );
  }

  // ── DETAIL VIEW ──
  if (view === 'detail' && detail) {
    return (
      <div className="page predossiers-page">
        <button className="back-link" onClick={() => { setView('list'); setDetail(null); }}>← {t('predossiers.backToList')}</button>
        <div className="detail-header">
          <h1>{detail.title}</h1>
          <div className="meta">
            <span className={`badge badge-${detail.status}`}>{STATUS_LABELS[detail.status] || detail.status}</span>
            <span className="card-date">{t('predossiers.detail.ref')}: {detail.reference_number}</span>
          </div>
        </div>

        <div className="detail-info-grid">
          <div className="info-card">
            <h3>{t('predossiers.detail.info')}</h3>
            <p><strong>{t('predossiers.form.demarche')} :</strong> <Link to={`/demarches/${detail.demarche}`}>{detail.demarche_title}</Link></p>
            {detail.target_date && <p><strong>{t('predossiers.form.targetDate')} :</strong> {new Date(detail.target_date).toLocaleDateString(dateLocale)}</p>}
            <p><strong>{t('predossiers.detail.createdAt')} :</strong> {new Date(detail.created_at).toLocaleDateString(dateLocale)}</p>
            {detail.notes && <p><strong>{t('predossiers.form.notes')} :</strong> {detail.notes}</p>}
          </div>
          <div className="info-card">
            <h3>{t('predossiers.detail.documents')} ({detail.documents.length})</h3>
            {detail.documents.length === 0 ? <p>{t('predossiers.detail.noDocuments')}</p> : (
              <ul className="docs-list">
                {detail.documents.map(doc => (
                  <li key={doc.id}>
                    <span>{doc.title}</span>
                    <span className={`badge badge-${doc.status}`}>{doc.status}</span>
                    {doc.file && <a href={doc.file} target="_blank" rel="noopener noreferrer" className="btn btn-sm"><HiOutlineDownload /></a>}
                  </li>
                ))}
              </ul>
            )}
            <label className="btn btn-sm btn-secondary" style={{ marginTop: 8, cursor: 'pointer' }}>
              <HiOutlinePaperClip /> {t('predossiers.detail.addDocument')}
              <input type="file" style={{ display: 'none' }} onChange={e => { if (e.target.files?.[0]) handleUploadDoc(e.target.files[0]); }} />
            </label>
          </div>
        </div>

        {/* Timeline / Notes */}
        <section className="detail-section timeline-section">
          <div className="timeline-header">
            <h2><HiOutlineClock className="section-icon" /> {t('predossiers.detail.timeline')}</h2>
            <span className="timeline-count">{detail.timeline_notes.length} {t('predossiers.detail.entries', { count: detail.timeline_notes.length })}</span>
          </div>
          
          {detail.timeline_notes.length === 0 ? (
            <div className="timeline-empty">
              <div className="timeline-empty-icon">
                <HiOutlineAnnotation />
              </div>
              <p>{t('predossiers.detail.noActivity')}</p>
              <span>{t('predossiers.detail.activityHint')}</span>
            </div>
          ) : (
            <div className="timeline-container">
              <div className="timeline-line" />
              {detail.timeline_notes.map((note, index) => (
                <div 
                  key={note.id} 
                  className={`timeline-item timeline-item-${note.note_type}`}
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="timeline-marker">
                    <div className="timeline-dot">
                      {note.note_type === 'progress' && <HiOutlineLightningBolt />}
                      {note.note_type === 'reminder' && <HiOutlineBell />}
                      {note.note_type === 'note' && <HiOutlineAnnotation />}
                      {!['progress', 'reminder', 'note'].includes(note.note_type) && <HiOutlineFlag />}
                    </div>
                  </div>
                  <div className="timeline-content">
                    <div className="timeline-content-header">
                      <span className={`timeline-badge timeline-badge-${note.note_type}`}>
                        {note.note_type === 'progress' && t('predossiers.detail.noteTypes.progress')}
                        {note.note_type === 'reminder' && t('predossiers.detail.noteTypes.reminder')}
                        {note.note_type === 'note' && t('predossiers.detail.noteTypes.note')}
                        {!['progress', 'reminder', 'note'].includes(note.note_type) && (note.note_type || 'info')}
                      </span>
                      <span className="timeline-date">
                        <HiOutlineCalendar />
                        {new Date(note.created_at).toLocaleDateString(dateLocale, {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <p className="timeline-text">{note.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          <div className="timeline-add-note">
            <div className="note-form-row">
              <div className="note-form-group">
                <label className="note-form-label">{t('predossiers.detail.noteType') || 'Type'}</label>
                <select
                  className="filter-select"
                  value={noteType}
                  onChange={e => setNoteType(e.target.value as 'note' | 'reminder' | 'progress')}
                  style={{ minWidth: '160px' }}
                >
                  <option value="note">{t('predossiers.detail.typeNote') || 'Note'}</option>
                  <option value="reminder">{t('predossiers.detail.typeReminder') || 'Rappel'}</option>
                  <option value="progress">{t('predossiers.detail.typeProgress') || 'Progression'}</option>
                </select>
              </div>
              <div className="note-form-group" style={{ flex: 1 }}>
                <label className="note-form-label">{t('predossiers.detail.noteContent') || 'Contenu'}</label>
                <div className="note-input-wrapper">
                  <HiOutlineAnnotation className="note-input-icon" />
                  <input
                    type="text"
                    className="note-input"
                    placeholder={t('predossiers.detail.addNotePlaceholder')}
                    value={noteText}
                    onChange={e => setNoteText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddNote(); } }}
                  />
                </div>
              </div>
              <button 
                className="btn btn-primary btn-add-note" 
                onClick={handleAddNote} 
                disabled={!noteText.trim() || addingNote}
                style={{ alignSelf: 'flex-end' }}
              >
                {addingNote ? (
                  <><span className="spinner-small" /> {t('common.sending') || 'Envoi...'}</>
                ) : (
                  <><HiOutlineFlag /> {t('common.add')}</>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Appointments */}
        {detail.appointments.length > 0 && (
          <section className="detail-section">
            <h2>{t('predossiers.detail.appointments')}</h2>
            <div className="card-grid">
              {detail.appointments.map(apt => (
                <div key={apt.id} className="card">
                  <h3>{apt.title}</h3>
                  <p>{apt.description}</p>
                  <div className="card-footer">
                    <span><HiOutlineCalendar /> {new Date(apt.scheduled_date).toLocaleDateString(dateLocale)} {t('predossiers.detail.at')} {apt.scheduled_time}</span>
                    <span><HiOutlineLocationMarker /> {apt.location}</span>
                    <span className={`badge badge-${apt.status}`}>{apt.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Actions */}
        <div className="profile-actions" style={{ marginTop: 24 }}>
          {(detail.status === 'in_progress' || detail.status === 'documents_ready') && (
            <button
              className="btn btn-primary"
              onClick={() => handleSubmitDossier(detail.id)}
              disabled={!!detail.accompaniment_request && detail.accompaniment_request.status === 'awaiting_payment'}
              title={detail.accompaniment_request?.status === 'awaiting_payment' ? (t('predossiers.detail.paymentRequired') || 'Paiement requis avant soumission') : undefined}
            >
              {t('predossiers.detail.submitButton')}
            </button>
          )}
          {detail.demarche_accompaniment_price && !detail.accompaniment_request && (
            <button className="btn btn-primary" onClick={() => setIsAccompanimentModalOpen(true)}>{t('accompanimentRequest.requestSupport') || 'Request Support'}</button>
          )}
          {detail.accompaniment_request && (
            <div className="accompaniment-status" style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '8px',
              padding: '10px 16px',
              background: detail.accompaniment_request.status === 'approved' ? '#e6f4ed' : 
                         detail.accompaniment_request.status === 'rejected' ? '#fce8e6' : 
                         detail.accompaniment_request.status === 'awaiting_payment' ? '#e8f4ff' : '#fff8e6',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: detail.accompaniment_request.status === 'approved' ? '#1e6b45' : 
                     detail.accompaniment_request.status === 'rejected' ? '#c0392b' : 
                     detail.accompaniment_request.status === 'awaiting_payment' ? '#374f71' : '#856404'
            }}>
              <span>{t('accompanimentRequest.status') || 'Accompagnement'}:</span>
              <span className={`badge badge-${detail.accompaniment_request.status}`}>
                {detail.accompaniment_request.status === 'pending' && (t('status.pending') || 'En attente')}
                {detail.accompaniment_request.status === 'approved' && (t('status.approved') || 'Approuvée')}
                {detail.accompaniment_request.status === 'awaiting_payment' && (t('status.awaitingPayment') || 'Attente de paiement')}
                {detail.accompaniment_request.status === 'in_progress' && (t('status.inProgress') || 'En cours')}
                {detail.accompaniment_request.status === 'completed' && (t('status.completed') || 'Terminée')}
                {detail.accompaniment_request.status === 'rejected' && (t('status.rejected') || 'Rejetée')}
                {detail.accompaniment_request.status === 'cancelled' && (t('status.cancelled') || 'Annulée')}
              </span>
            </div>
          )}
          {/* Payment button - visible when accompaniment is approved and awaiting payment */}
          {detail.accompaniment_request && detail.accompaniment_request.status === 'awaiting_payment' && (
            <>
              <button
                className="btn btn-primary"
                onClick={() => {
                  resetPaymentState();
                  setIsPaymentModalOpen(true);
                }}
                style={{
                  background: 'linear-gradient(135deg, #27ae60 0%, #2ecc71 100%)',
                  border: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <HiOutlineCreditCard /> {t('payment.makePayment') || 'Faire le paiement'}
              </button>
              <PaymentModal
                isOpen={isPaymentModalOpen}
                onClose={() => {
                  setIsPaymentModalOpen(false);
                  if (!paymentLoading) resetPaymentState();
                }}
                totalAmount={
                  (typeof detail.demarche_official_cost === 'number' ? detail.demarche_official_cost : parseFloat(String(detail.demarche_official_cost || 0))) +
                  (typeof detail.demarche_accompaniment_price === 'number' ? detail.demarche_accompaniment_price : parseFloat(String(detail.demarche_accompaniment_price || 0)))
                }
                demarchePrice={typeof detail.demarche_official_cost === 'number' ? detail.demarche_official_cost : parseFloat(String(detail.demarche_official_cost || 0))}
                accompanimentPrice={typeof detail.demarche_accompaniment_price === 'number' ? detail.demarche_accompaniment_price : parseFloat(String(detail.demarche_accompaniment_price || 0))}
                onConfirm={handleFlexPayPayment}
                loading={paymentLoading}
                paymentStatus={paymentStatus}
                statusMessage={paymentMessage}
                onRetry={resetPaymentState}
              />
            </>
          )}
          <button className="btn btn-danger" onClick={() => handleDelete(detail.id)}>{t('common.delete')}</button>
        </div>

        <AccompanimentRequestModal
          isOpen={isAccompanimentModalOpen}
          onClose={() => setIsAccompanimentModalOpen(false)}
          predossierId={detail.id}
          demarchePrice={detail.demarche_official_cost}
          accompanimentPrice={detail.demarche_accompaniment_price}
          demarcheTitle={detail.demarche_title}
          onSuccess={() => {
             openDetail(detail.id);
          }}
        />
      </div>
    );
  }

  // ── LIST VIEW ──
  return (
    <div className="page predossiers-page">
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
          <h1>{t('predossiers.title')}</h1>
          <p className="demarches-hero-sub">{t('predossiers.subtitle')}</p>
        </div>
      </section>
      <div style={{ textAlign: 'right', marginBottom: 'var(--space-4)' }}>
        <button className="btn btn-primary" onClick={() => setView('create')}>+ {t('predossiers.newButton')}</button>
      </div>

      {stats && (
        <div className="stats-bar">
          <span className="stat"><span className="stat-icon"><HiOutlineFolderOpen /></span> {stats.total} {t('predossiers.stats.total')}</span>
          <span className="stat"><span className="stat-icon"><HiOutlineRefresh /></span> {stats.in_progress} {t('predossiers.stats.inProgress')}</span>
          <span className="stat"><span className="stat-icon"><HiOutlineDocumentText /></span> {stats.documents_ready} {t('predossiers.stats.documentsReady')}</span>
          <span className="stat"><span className="stat-icon"><HiOutlineUpload /></span> {stats.submitted} {t('predossiers.stats.submitted')}</span>
          <span className="stat"><span className="stat-icon"><HiOutlineCheckCircle /></span> {stats.completed} {t('predossiers.stats.completed')}</span>
        </div>
      )}

      <div className="history-filters">
        {['all', 'not_started', 'in_progress', 'documents_ready', 'submitted', 'completed'].map(s => (
          <button key={s} className={`tab ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
            {s === 'all' ? t('common.all') : STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      {predossiers.length === 0 ? (
        <div className="empty-state">
          <p>{t('predossiers.empty')}</p>
          <button className="btn btn-primary" onClick={() => setView('create')}>{t('predossiers.createButton')}</button>
        </div>
      ) : (
        <div className="card-grid">
          {predossiers.map(pd => (
            <div key={pd.id} className="card" style={{ cursor: 'pointer' }} onClick={() => openDetail(pd.id)}>
              <div className="card-top">
                <span className={`badge badge-${pd.status}`}>{STATUS_LABELS[pd.status] || pd.status}</span>
              </div>
              <h3>{pd.title}</h3>
              <p>{pd.demarche_title}</p>
              <div className="card-footer">
                <span>{t('predossiers.detail.ref')}: {pd.reference_number}</span>
                <span>{pd.documents_count} {t('predossiers.docs')}</span>
                <span className="card-date">{new Date(pd.created_at).toLocaleDateString(dateLocale)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
