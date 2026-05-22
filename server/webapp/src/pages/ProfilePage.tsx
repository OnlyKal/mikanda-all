import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, useHistory, useToast, useLanguage } from '@/context';
import { authService } from '@/services/auth';
import { settingsService, type Province, type City } from '@/services/settings';
import { documentService, type Checklist } from '@/services/documents';
import { predossierService, type PreDossierListItem } from '@/services/predossiers';
import { HiOutlineUser, HiOutlineClipboardList, HiOutlineClipboardCheck, HiOutlineDocumentText, HiOutlineFolderOpen, HiOutlinePhone, HiOutlineMap, HiOutlineLockClosed, HiOutlineKey, HiOutlineEye, HiOutlineEyeOff } from 'react-icons/hi';
import { BsBuildingsFill } from 'react-icons/bs';
import { FiCheck, FiShield, FiLogOut, FiTrash2 } from 'react-icons/fi';
import { FaUserCircle, FaFileAlt, FaCog, FaHistory } from 'react-icons/fa';

type DashTab = 'overview' | 'profile' | 'password';

export default function ProfilePage() {
  const { user, logout, updateProfile } = useAuth();
  const { entries: history, isLoading: historyLoading } = useHistory();
  const { addToast } = useToast();
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const STATUS_LABELS: Record<string, string> = {
    not_started: t('predossiers.status.notStarted'),
    in_progress: t('predossiers.status.inProgress'),
    documents_ready: t('predossiers.status.documentsReady'),
    submitted: t('predossiers.status.submitted'),
    completed: t('predossiers.status.completed'),
    cancelled: t('predossiers.status.cancelled'),
  };

  const ROLE_LABELS: Record<string, string> = { 
    citizen: t('profile.citizen'), 
    agent: t('profile.agent'), 
    admin: t('profile.admin') 
  };

  const [tab, setTab] = useState<DashTab>('overview');
  const [submitting, setSubmitting] = useState(false);

  // Profile edit
  const [form, setForm] = useState({
    first_name: '', last_name: '', phone: '',
    province: '', city: '',
  });
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [cities, setCities] = useState<City[]>([]);

  // Password
  const [pwForm, setPwForm] = useState({ old_password: '', new_password: '', new_password_confirm: '' });
  const [showOldPw, setShowOldPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);

  // Dashboard data
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [predossiers, setPredossiers] = useState<PreDossierListItem[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  // Load user data into form
  useEffect(() => {
    if (user) {
      setForm({
        first_name: user.first_name, last_name: user.last_name,
        phone: user.phone || '',
        province: user.province || '', city: user.city || '',
      });
    }
  }, [user]);

  // Load provinces (refresh on language change)
  useEffect(() => {
    settingsService.getProvinces().then(({ data }) => {
      const list = Array.isArray(data) ? data : (data as { results: Province[] }).results ?? [];
      setProvinces(list);
    }).catch(() => {});
  }, [language]);

  // Load cities on province change (refresh on language change)
  useEffect(() => {
    if (form.province) {
      const prov = provinces.find(p => p.name === form.province || String(p.id) === form.province);
      if (prov) {
        settingsService.getProvinceCities(prov.id).then(({ data }) => {
          const list = Array.isArray(data) ? data : (data as { results: City[] }).results ?? [];
          setCities(list);
        }).catch(() => {});
      }
    } else {
      setCities([]);
    }
  }, [form.province, provinces, language]);

  // Load dashboard data (refresh on language change)
  useEffect(() => {
    setDataLoading(true);
    Promise.all([
      documentService.getChecklists().then(({ data }) => {
        const list = Array.isArray(data) ? data : (data as unknown as { results: Checklist[] }).results ?? [];
        setChecklists(list);
      }).catch(() => {}),
      predossierService.getAll().then(({ data }) => {
        const list = Array.isArray(data) ? data : (data as unknown as { results: PreDossierListItem[] }).results ?? [];
        setPredossiers(list);
      }).catch(() => {}),
    ]).finally(() => setDataLoading(false));
  }, [language]);

  const handleDeleteChecklist = async (id: string) => {
    try {
      await documentService.deleteChecklist(id);
      setChecklists(prev => prev.filter(c => c.id !== id));
      addToast('success', t('common.deleted'));
    } catch {
      addToast('error', t('common.error'));
    }
  };

  const handleLogout = () => {
    logout();
    addToast('info', t('profile.loggedOut'));
    navigate('/');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await updateProfile(form);
      addToast('success', t('profile.updateSuccess'));
      setTab('overview');
    } catch {
      addToast('error', t('profile.updateError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.new_password.length < 8) {
      addToast('error', t('profile.passwordTooShort'));
      return;
    }
    if (pwForm.new_password !== pwForm.new_password_confirm) {
      addToast('error', t('common.passwordMismatch'));
      return;
    }
    setSubmitting(true);
    try {
      await authService.changePassword(pwForm);
      addToast('success', t('profile.passwordChanged'));
      setTab('overview');
      setPwForm({ old_password: '', new_password: '', new_password_confirm: '' });
    } catch {
      addToast('error', t('profile.wrongOldPassword'));
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  const activeHistory = (history || []).filter(h => h.status === 'in_progress' || h.status === 'consulted');
  const completedHistory = (history || []).filter(h => h.status === 'completed');
  const activePredossiers = (predossiers || []).filter(p => p.status !== 'completed');
  const inProgressChecklists = checklists.filter(c => !c.is_completed);
  const completedChecklists = checklists.filter(c => c.is_completed);

  return (
    <div className="page dash-page">
      {/* ═══════ HERO SECTION ═══════ */}
      <div className="dash-hero">
        <div className="dash-hero-decor">
          <span className="dash-float-icon dash-float-1"><FaUserCircle /></span>
          <span className="dash-float-icon dash-float-2"><FaFileAlt /></span>
          <span className="dash-float-icon dash-float-3"><FaCog /></span>
          <span className="dash-float-icon dash-float-4"><FaHistory /></span>
        </div>
        <div className="dash-hero-content">
          <div className="dash-hero-avatar">
            <span>{(user.first_name?.[0] || user.email?.[0] || '?').toUpperCase()}</span>
          </div>
          <div className="dash-hero-info">
            <span className="dash-hero-badge">
              <FiShield /> {ROLE_LABELS[user.role] || user.role}
            </span>
            <h1>{user.first_name} {user.last_name || ''}</h1>
            <p className="dash-hero-email">{user.email}</p>
            <div className="dash-hero-meta">
              {user.is_verified && <span className="dash-verified"><FiCheck /> {t('profile.accountVerified')}</span>}
              {user.phone && <span><HiOutlinePhone /> {user.phone}</span>}
              {user.province && <span><HiOutlineMap /> {user.province}</span>}
            </div>
          </div>
          <button className="btn btn-logout-danger dash-logout-btn" onClick={handleLogout}>
            <FiLogOut /> {t('profile.logout')}
          </button>
        </div>
        <div className="dash-hero-stats">
          <div className="dash-hero-stat">
            <strong>{activeHistory.length}</strong>
            <span>{t('profile.activeDemarches')}</span>
          </div>
          <div className="dash-hero-stat-divider" />
          <div className="dash-hero-stat">
            <strong>{completedHistory.length}</strong>
            <span>{t('profile.completed')}</span>
          </div>
          <div className="dash-hero-stat-divider" />
          <div className="dash-hero-stat">
            <strong>{predossiers.length}</strong>
            <span>{t('predossiers.title')}</span>
          </div>
        </div>
      </div>

      <div className="dash-main-content">
        {/* ═══════ STATS CARDS ═══════ */}
        <div className="dash-stats">
        <div className="dash-stat-card">
          <span className="dash-stat-icon"><HiOutlineClipboardList /></span>
          <div>
            <strong>{activeHistory.length}</strong>
            <p>{t('profile.activeDemarches')}</p>
          </div>
        </div>
        <div className="dash-stat-card">
          <span className="dash-stat-icon"><HiOutlineClipboardCheck /></span>
          <div>
            <strong>{completedHistory.length}</strong>
            <p>{t('profile.completed')}</p>
          </div>
        </div>
        <div className="dash-stat-card">
          <span className="dash-stat-icon"><HiOutlineDocumentText /></span>
          <div>
            <strong>{checklists.length}</strong>
            <p>{t('profile.checklists')}</p>
          </div>
        </div>
        <div className="dash-stat-card">
          <span className="dash-stat-icon"><HiOutlineFolderOpen /></span>
          <div>
            <strong>{predossiers.length}</strong>
            <p>{t('predossiers.title')}</p>
          </div>
        </div>
      </div>

      {/* ═══════ TABS ═══════ */}
      <div className="dash-tabs">
        <button className={`tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>{t('profile.dashboard')}</button>
        <button className={`tab ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>{t('profile.editProfile')}</button>
        <button className={`tab ${tab === 'password' ? 'active' : ''}`} onClick={() => setTab('password')}>{t('profile.password')}</button>
      </div>

      {/* ═══════ TAB: OVERVIEW ═══════ */}
      {tab === 'overview' && (
        <div className="dash-content">
          {/* Profile info card */}
          <section className="dash-section">
            <h2><HiOutlineUser /> {t('profile.personalInfo')}</h2>
            <div className="dash-info-grid">
              <div className="dash-info-row"><span className="dash-info-label">{t('profile.email')}</span><span>{user.email}</span></div>
              <div className="dash-info-row"><span className="dash-info-label">{t('profile.phone')}</span><span>{user.phone || '—'}</span></div>
              <div className="dash-info-row"><span className="dash-info-label">{t('profile.province')}</span><span>{user.province || '—'}</span></div>
              <div className="dash-info-row"><span className="dash-info-label">{t('profile.city')}</span><span>{user.city || '—'}</span></div>
              <div className="dash-info-row"><span className="dash-info-label">{t('profile.memberSince')}</span><span>{new Date(user.created_at || '').toLocaleDateString(language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : language === 'sw' ? 'sw-KE' : 'fr-CD', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
            </div>
          </section>

          {/* Active démarches */}
          <section className="dash-section">
            <div className="dash-section-header">
              <h2><HiOutlineClipboardList /> {t('profile.activeDemarches')}</h2>
              <Link to="/history" className="btn btn-sm btn-secondary">{t('common.seeAll')} →</Link>
            </div>
            {historyLoading || dataLoading ? (
              <p className="dash-loading">{t('common.loading')}</p>
            ) : activeHistory.length > 0 ? (
              <div className="dash-list">
                {activeHistory.slice(0, 5).map(h => (
                  <Link key={h.id} to={`/demarches/${h.demarche}`} className="dash-list-item">
                    <div className="dash-list-info">
                      <strong>{h.demarche_title}</strong>
                      <span className="dash-list-date">
                        {new Date(h.started_at).toLocaleDateString(language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : language === 'sw' ? 'sw-KE' : 'fr-CD')}
                      </span>
                    </div>
                    <span className={`badge badge-${h.status}`}>
                      {h.status === 'in_progress' ? t('profile.inProgress') : t('profile.consulted')}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="dash-empty">
                <p>{t('profile.noDemarches')}</p>
                <Link to="/demarches" className="btn btn-sm btn-primary">{t('profile.exploreDemarches')}</Link>
              </div>
            )}
          </section>

          {/* Checklists */}
          <section className="dash-section">
            <div className="dash-section-header">
              <h2><HiOutlineClipboardCheck /> {t('profile.savedChecklists')}</h2>
            </div>
            {dataLoading ? (
              <p className="dash-loading">{t('common.loading')}</p>
            ) : checklists.length > 0 ? (
              <div className="dash-list">
                {inProgressChecklists.map(cl => (
                  <div key={cl.id} className="dash-list-item" style={{ display: 'flex', alignItems: 'center' }}>
                    <Link to={`/demarches/${cl.demarche}/checklist`} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', textDecoration: 'none', color: 'inherit' }}>
                      <div className="dash-list-info">
                        <strong>{cl.demarche_title}</strong>
                        <div className="dash-mini-progress">
                          <div className="dash-mini-bar"><div className="dash-mini-fill" style={{ width: `${cl.progress}%` }} /></div>
                          <span>{cl.progress}%</span>
                        </div>
                      </div>
                      <span className="badge">{t('profile.inProgress')}</span>
                    </Link>
                    <button
                      className="btn-icon-danger"
                      onClick={() => handleDeleteChecklist(cl.id)}
                      title={t('common.delete')}
                      style={{ marginLeft: 8, background: 'none', border: 'none', color: '#e53e3e', cursor: 'pointer', padding: 6 }}
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                ))
              }
                {completedChecklists.map(cl => (
                  <div key={cl.id} className="dash-list-item dash-list-done" style={{ display: 'flex', alignItems: 'center' }}>
                    <Link to={`/demarches/${cl.demarche}/checklist`} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', textDecoration: 'none', color: 'inherit' }}>
                      <div className="dash-list-info">
                        <strong>{cl.demarche_title}</strong>
                        <span className="dash-list-date">{t('profile.completedLabel')}</span>
                      </div>
                      <span className="badge badge-completed"><FiCheck /> 100%</span>
                    </Link>
                    <button
                      className="btn-icon-danger"
                      onClick={() => handleDeleteChecklist(cl.id)}
                      title={t('common.delete')}
                      style={{ marginLeft: 8, background: 'none', border: 'none', color: '#e53e3e', cursor: 'pointer', padding: 6 }}
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="dash-empty">
                <p>{t('profile.noChecklists')}</p>
                <Link to="/demarches" className="btn btn-sm btn-primary">{t('profile.startChecklist')}</Link>
              </div>
            )}
          </section>

          {/* Pre-dossiers */}
          {predossiers.length > 0 && (
            <section className="dash-section">
              <div className="dash-section-header">
                <h2><HiOutlineFolderOpen /> {t('predossiers.title')}</h2>
                <Link to="/predossiers" className="btn btn-sm btn-secondary">{t('common.seeAll')} →</Link>
              </div>
              <div className="dash-list">
                {activePredossiers.slice(0, 3).map(pd => (
                  <Link key={pd.id} to="/predossiers" className="dash-list-item">
                    <div className="dash-list-info">
                      <strong>{pd.title}</strong>
                      <span className="dash-list-date">{pd.demarche_title}</span>
                    </div>
                    <span className={`badge badge-${pd.status}`}>{STATUS_LABELS[pd.status] || pd.status}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ═══════ TAB: EDIT PROFILE ═══════ */}
      {tab === 'profile' && (
        <div className="dash-content">
          <form onSubmit={handleEditSubmit} className="dash-form">
            <div className="auth-row">
              <div className="auth-field">
                <label htmlFor="pf-fn">{t('auth.firstName')}</label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon"><HiOutlineUser /></span>
                  <input id="pf-fn" type="text" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
              </div>
              <div className="auth-field">
                <label htmlFor="pf-ln">{t('auth.lastName')}</label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon"><HiOutlineUser /></span>
                  <input id="pf-ln" type="text" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="pf-phone">{t('profile.phone')}</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><HiOutlinePhone /></span>
                <input id="pf-phone" type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>

            <div className="auth-row">
              <div className="auth-field">
                <label htmlFor="pf-prov">{t('profile.province')}</label>
                <div className="auth-input-wrap auth-select-wrap">
                  <span className="auth-input-icon"><HiOutlineMap /></span>
                  <select id="pf-prov" value={form.province} onChange={e => setForm({ ...form, province: e.target.value, city: '' })}>
                    <option value="">— {t('common.select')} —</option>
                    {provinces.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="auth-field">
                <label htmlFor="pf-city">{t('profile.city')}</label>
                <div className="auth-input-wrap auth-select-wrap">
                  <span className="auth-input-icon"><BsBuildingsFill /></span>
                  <select id="pf-city" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} disabled={!form.province}>
                    <option value="">— {t('common.select')} —</option>
                    {cities.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="dash-form-actions">
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? t('profile.saving') : t('profile.saveChanges')}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setTab('overview')}>{t('common.cancel')}</button>
            </div>
          </form>
        </div>
      )}

      {/* ═══════ TAB: PASSWORD ═══════ */}
      {tab === 'password' && (
        <div className="dash-content">
          <form onSubmit={handlePasswordSubmit} className="dash-form">
            <div className="auth-field">
              <label htmlFor="pw-old">{t('profile.oldPassword')}</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><HiOutlineLockClosed /></span>
                <input
                  id="pw-old"
                  type={showOldPw ? 'text' : 'password'}
                  value={pwForm.old_password}
                  onChange={e => setPwForm({ ...pwForm, old_password: e.target.value })}
                  autoComplete="current-password"
                  required
                />
                <button type="button" className="auth-pw-toggle" onClick={() => setShowOldPw(!showOldPw)}>
                  {showOldPw ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                </button>
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="pw-new">{t('profile.newPassword')}</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><HiOutlineKey /></span>
                <input
                  id="pw-new"
                  type={showNewPw ? 'text' : 'password'}
                  value={pwForm.new_password}
                  onChange={e => setPwForm({ ...pwForm, new_password: e.target.value })}
                  autoComplete="new-password"
                  required
                />
                <button type="button" className="auth-pw-toggle" onClick={() => setShowNewPw(!showNewPw)}>
                  {showNewPw ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                </button>
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="pw-confirm">{t('profile.confirmNewPassword')}</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><HiOutlineKey /></span>
                <input
                  id="pw-confirm"
                  type="password"
                  value={pwForm.new_password_confirm}
                  onChange={e => setPwForm({ ...pwForm, new_password_confirm: e.target.value })}
                  autoComplete="new-password"
                  required
                />
              </div>
              {pwForm.new_password_confirm && pwForm.new_password !== pwForm.new_password_confirm && (
                <span className="auth-field-error">{t('common.passwordMismatch')}</span>
              )}
            </div>

            <div className="dash-form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || pwForm.new_password.length < 8 || pwForm.new_password !== pwForm.new_password_confirm}
              >
                {submitting ? t('profile.changingPassword') : t('profile.changePassword')}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setTab('overview')}>{t('common.cancel')}</button>
            </div>
          </form>
        </div>
      )}
      </div>
    </div>
  );
}
