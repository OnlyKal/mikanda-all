import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { demarcheService, type DemarcheDetail, type RequiredDocument } from '@/services/demarches';
import { useChecklist, useAuth, useToast, useLanguage } from '@/context';
import type { ChecklistItem } from '@/services/documents';
import { HiOutlineClipboardList, HiOutlineLockClosed, HiOutlineCheckCircle, HiOutlineMinusCircle, HiOutlineExclamation, HiOutlineLightBulb, HiOutlineDocumentText, HiOutlineLocationMarker } from 'react-icons/hi';
import { FiCheck, FiAlertCircle, FiX } from 'react-icons/fi';

export default function ChecklistPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const { loadChecklist, getChecklistData, toggleItem, addItem, removeItem, resetChecklist, getCheckedLocal, toggleItemLocal } = useChecklist();
  const { addToast } = useToast();
  const { t, language } = useLanguage();

  const [demarche, setDemarche] = useState<DemarcheDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [addingItem, setAddingItem] = useState(false);
  const prevCompleteRef = useRef(false);

  const demarcheId = id || '';
  const clData = getChecklistData(demarcheId);

  // Load demarche detail + checklist (refresh on language change)
  useEffect(() => {
    if (!id) return;
    setLoading(true);

    const loadDemarche = demarcheService.getDemarche(Number(id)).then(({ data }) => setDemarche(data));
    const loadCl = isAuthenticated ? loadChecklist(id) : Promise.resolve(null);

    Promise.all([loadDemarche, loadCl])
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id, isAuthenticated, loadChecklist, language]);

  // Build items list & metadata map from required docs
  const requiredDocsMap = new Map<string, RequiredDocument>();
  demarche?.required_documents.forEach(d => {
    requiredDocsMap.set(d.display_name, d);
  });

  // For authenticated: use API items; for unauthenticated: build from required_documents
  const localChecked = !isAuthenticated ? getCheckedLocal(demarcheId) : {};

  const items: Array<ChecklistItem & { reqDoc?: RequiredDocument }> = isAuthenticated && clData
    ? clData.items.map(item => ({
        ...item,
        reqDoc: requiredDocsMap.get(item.title),
      }))
    : (demarche?.required_documents || []).map(doc => ({
        id: String(doc.id),
        checklist: '',
        title: doc.display_name,
        description: doc.display_description,
        order: 0,
        is_checked: !!localChecked[doc.id],
        checked_at: null,
        created_at: '',
        reqDoc: doc,
      }));

  const totalItems = items.length;
  const checkedCount = items.filter(i => i.is_checked).length;
  const progress = totalItems > 0 ? Math.round((checkedCount / totalItems) * 100) : 0;
  const mandatoryItems = items.filter(i => i.reqDoc?.is_mandatory);
  const mandatoryUnchecked = mandatoryItems.filter(i => !i.is_checked);
  const optionalItems = items.filter(i => i.reqDoc && !i.reqDoc.is_mandatory);
  const customItems = items.filter(i => !i.reqDoc);
  const allMandatoryDone = mandatoryItems.length > 0 && mandatoryUnchecked.length === 0;

  // Toast when all completed
  useEffect(() => {
    if (progress === 100 && totalItems > 0 && !prevCompleteRef.current) {
      addToast('success', t('checklist.toast.complete'));
    }
    prevCompleteRef.current = progress === 100 && totalItems > 0;
  }, [progress, totalItems, addToast, t]);

  const handleToggle = async (item: typeof items[0]) => {
    if (isAuthenticated) {
      await toggleItem(demarcheId, item.id);
    } else {
      toggleItemLocal(demarcheId, Number(item.id));
    }
  };

  const handleAddItem = async () => {
    if (!newItemTitle.trim() || !isAuthenticated) return;
    setAddingItem(true);
    await addItem(demarcheId, newItemTitle.trim(), newItemDesc.trim());
    setNewItemTitle('');
    setNewItemDesc('');
    setShowAddForm(false);
    setAddingItem(false);
    addToast('success', t('checklist.toast.added'));
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!isAuthenticated) return;
    await removeItem(demarcheId, itemId);
    addToast('info', t('checklist.toast.removed'));
  };

  const handleReset = async () => {
    await resetChecklist(demarcheId);
    addToast('info', t('checklist.toast.reset'));
  };

  if (loading || (isAuthenticated && clData?.loading)) {
    return (
      <div className="page">
        <div className="loader"><div className="spinner" /><p>{t('checklist.loading')}</p></div>
      </div>
    );
  }

  if (!demarche) {
    return (
      <div className="page">
        <div className="empty-state">
          <p className="empty-icon"><HiOutlineDocumentText /></p>
          <h3>{t('checklist.demarcheNotFound')}</h3>
          <Link to="/demarches" className="btn btn-primary">{t('checklist.viewDemarches')}</Link>
        </div>
      </div>
    );
  }

  const getTip = (item: typeof items[0]): string | null => {
    const doc = item.reqDoc;
    if (!doc) return null;
    const tips: string[] = [];
    if (doc.must_be_certified) tips.push(t('checklist.tips.certified'));
    if (doc.copies_needed > 1) tips.push(t('checklist.tips.copies', { count: doc.copies_needed }));
    if (doc.is_mandatory && !item.is_checked) tips.push(t('checklist.tips.mandatory'));
    return tips.length > 0 ? tips.join(' ') : null;
  };

  return (
    <div className="page checklist-page cl-page">
      <Link to={`/demarches/${demarche.id}`} className="back-link">← {t('checklist.backToDemarche')}</Link>

      {/* Header */}
      <div className="cl-header">
        <h1><HiOutlineClipboardList /> {t('checklist.title')} — {demarche.display_title}</h1>
        {!isAuthenticated && (
          <div className="cl-auth-notice">
            <span className="cl-auth-icon"><HiOutlineLockClosed /></span>
            <p>
              <Link to="/login">{t('checklist.loginLink')}</Link> {t('checklist.loginHint')}
            </p>
          </div>
        )}
      </div>

      {/* Progress Section */}
      <div className="cl-progress-card">
        <div className="cl-progress-top">
          <div className="cl-progress-info">
            <span className="cl-progress-pct">{progress}%</span>
            <span className="cl-progress-label">{checkedCount}/{totalItems} documents</span>
          </div>
          {progress === 100 && (
            <div className="cl-complete-badge"><HiOutlineCheckCircle /> {t('checklist.dossierComplete')}</div>
          )}
        </div>
        <div className="progress-bar cl-progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${progress}%`,
              background: progress === 100 ? 'var(--success)' : progress >= 50 ? 'var(--primary)' : 'var(--warning, #f59e0b)',
            }}
          />
        </div>
        {progress === 100 && (
          <p className="cl-complete-msg">
            {t('checklist.completeMsg')}
          </p>
        )}
      </div>

      {/* Alert: missing mandatory documents */}
      {mandatoryUnchecked.length > 0 && (
        <div className="cl-alert cl-alert-warning">
          <div className="cl-alert-icon"><HiOutlineExclamation /></div>
          <div className="cl-alert-content">
            <strong>{t('checklist.missingMandatory', { count: mandatoryUnchecked.length })}</strong>
            <ul className="cl-alert-list">
              {mandatoryUnchecked.map(i => (
                <li key={i.id}>{i.title}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Alert: all mandatory done */}
      {allMandatoryDone && (
        <div className="cl-alert cl-alert-success">
          <div className="cl-alert-icon"><HiOutlineCheckCircle /></div>
          <div className="cl-alert-content">
            <strong>{t('checklist.allMandatoryDone')}</strong>
            <p>{t('checklist.checkOptional')}</p>
          </div>
        </div>
      )}

      {/* Mandatory Documents */}
      {mandatoryItems.length > 0 && (
        <section className="cl-section">
          <h2 className="cl-section-title">
            <span className="cl-section-icon"><FiAlertCircle /></span>
            {t('checklist.sections.mandatory')}
            <span className="cl-section-count">{mandatoryItems.filter(i => i.is_checked).length}/{mandatoryItems.length}</span>
          </h2>
          <div className="cl-items">
            {mandatoryItems.map(item => renderItem(item))}
          </div>
        </section>
      )}

      {/* Optional Documents */}
      {optionalItems.length > 0 && (
        <section className="cl-section">
          <h2 className="cl-section-title">
            <span className="cl-section-icon"><HiOutlineExclamation /></span>
            {t('checklist.sections.optional')}
            <span className="cl-section-count">{optionalItems.filter(i => i.is_checked).length}/{optionalItems.length}</span>
          </h2>
          <div className="cl-items">
            {optionalItems.map(item => renderItem(item))}
          </div>
        </section>
      )}

      {/* Custom Items (API only) */}
      {isAuthenticated && customItems.length > 0 && (
        <section className="cl-section">
          <h2 className="cl-section-title">
            <span className="cl-section-icon"><HiOutlineLocationMarker /></span>
            {t('checklist.sections.personal')}
            <span className="cl-section-count">{customItems.filter(i => i.is_checked).length}/{customItems.length}</span>
          </h2>
          <div className="cl-items">
            {customItems.map(item => renderItem(item, true))}
          </div>
        </section>
      )}

      {/* No items */}
      {totalItems === 0 && (
        <div className="cl-empty">
          <p className="empty-icon"><HiOutlineClipboardList /></p>
          <p>{t('checklist.noDocuments')}</p>
        </div>
      )}

      {/* Add custom item (API only) */}
      {isAuthenticated && (
        <div className="cl-add-section">
          {!showAddForm ? (
            <button className="btn btn-sm cl-add-btn" onClick={() => setShowAddForm(true)}>
              + {t('checklist.addPersonal')}
            </button>
          ) : (
            <div className="cl-add-form">
              <h3>{t('checklist.addDocument')}</h3>
              <input
                type="text"
                className="form-input"
                placeholder={t('checklist.placeholders.name')}
                value={newItemTitle}
                onChange={e => setNewItemTitle(e.target.value)}
                maxLength={300}
              />
              <textarea
                className="form-input"
                placeholder={t('checklist.placeholders.description')}
                value={newItemDesc}
                onChange={e => setNewItemDesc(e.target.value)}
                rows={2}
              />
              <div className="cl-add-actions">
                <button
                  className="btn btn-primary btn-sm"
                  onClick={handleAddItem}
                  disabled={!newItemTitle.trim() || addingItem}
                >
                  {addingItem ? t('checklist.adding') : t('common.add')}
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => { setShowAddForm(false); setNewItemTitle(''); setNewItemDesc(''); }}>
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Actions footer */}
      <div className="cl-footer">
        <button className="btn btn-secondary" onClick={handleReset}>{t('checklist.reset')}</button>
        <Link to={`/demarches/${demarche.id}`} className="btn btn-primary">{t('checklist.backToDemarche')}</Link>
      </div>
    </div>
  );

  function renderItem(item: typeof items[0], canDelete = false) {
    const tip = getTip(item);
    return (
      <div key={item.id} className={`cl-item ${item.is_checked ? 'cl-item-checked' : ''} ${item.reqDoc?.is_mandatory && !item.is_checked ? 'cl-item-alert' : ''}`}>
        <label className="cl-item-main" onClick={() => handleToggle(item)}>
          <div className={`cl-checkbox ${item.is_checked ? 'cl-checkbox-on' : ''}`}>
            {item.is_checked && <span><FiCheck /></span>}
          </div>
          <div className="cl-item-content">
            <strong className="cl-item-title">{item.title}</strong>
            {item.description && <p className="cl-item-desc">{item.description}</p>}
            <div className="cl-item-tags">
              {item.reqDoc?.is_mandatory ? (
                <span className="badge mandatory">{t('checklist.badges.mandatory')}</span>
              ) : item.reqDoc ? (
                <span className="badge">{t('checklist.badges.optional')}</span>
              ) : (
                <span className="badge">{t('checklist.badges.personal')}</span>
              )}
              {item.reqDoc?.must_be_certified && <span className="badge certified">{t('checklist.badges.certified')}</span>}
              {item.reqDoc && item.reqDoc.copies_needed > 1 && (
                <span className="badge">{item.reqDoc.copies_needed} {t('checklist.copies')}</span>
              )}
            </div>
          </div>
          <div className="cl-item-status">
            {item.is_checked ? <HiOutlineCheckCircle /> : <HiOutlineMinusCircle />}
          </div>
        </label>

        {/* Contextual tip */}
        {tip && !item.is_checked && (
          <div className="cl-tip">
            <span className="cl-tip-icon"><HiOutlineLightBulb /></span>
            <span>{tip}</span>
          </div>
        )}

        {/* Delete button for custom items */}
        {canDelete && isAuthenticated && (
          <button className="cl-item-delete" onClick={() => handleRemoveItem(item.id)} title={t('checklist.remove')}>
            <FiX />
          </button>
        )}
      </div>
    );
  }
}
