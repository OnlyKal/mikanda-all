import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth, useToast, useLanguage } from '@/context';
import { HiOutlineMail, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeOff, HiOutlineClipboardList, HiOutlineBell, HiOutlineCloudUpload } from 'react-icons/hi';
import { FiAlertTriangle, FiArrowRight } from 'react-icons/fi';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) navigate(from, { replace: true });
  }, [isAuthenticated, navigate, from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) { setError(t('auth.errorEmail')); return; }
    if (!password) { setError(t('auth.errorPassword')); return; }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      addToast('success', t('auth.loginSuccess'));
      navigate(from, { replace: true });
    } catch {
      setError(t('auth.loginError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-left">
        <div className="auth-left-content">
          <h2>{t('auth.simplifyTitle')}</h2>
          <p>{t('auth.simplifyDesc')}</p>
          <div className="auth-features">
            <div className="auth-feature">
              <span className="auth-feature-icon"><HiOutlineClipboardList /></span>
              <div>
                <strong>{t('auth.featureTracking')}</strong>
                <p>{t('auth.featureTrackingDesc')}</p>
              </div>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon"><HiOutlineBell /></span>
              <div>
                <strong>{t('auth.featureNotifications')}</strong>
                <p>{t('auth.featureNotificationsDesc')}</p>
              </div>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon"><HiOutlineCloudUpload /></span>
              <div>
                <strong>{t('auth.featureCloud')}</strong>
                <p>{t('auth.featureCloudDesc')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-brand">
            <Link to="/" className="auth-brand-link">
              <img src="/Mikanda.png" alt="Mikanda" className="auth-brand-image" />
            </Link>
          </div>
          <div className="auth-header">
            <h1>{t('auth.login')}</h1>
            <p className="auth-subtitle">{t('auth.loginSubtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {error && (
              <div className="auth-error">
                <FiAlertTriangle className="auth-error-icon" />
                <span>{error}</span>
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="login-email">{t('auth.emailLabel')}</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><HiOutlineMail /></span>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={t('auth.emailPlaceholder')}
                  autoComplete="email"
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="login-pw">{t('auth.passwordLabel')}</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><HiOutlineLockClosed /></span>
                <input
                  id="login-pw"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="auth-pw-toggle"
                  onClick={() => setShowPw(!showPw)}
                  aria-label={showPw ? t('auth.hidePassword') : t('auth.showPassword')}
                >
                  {showPw ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
              {submitting ? (
                <><span className="auth-spinner" /> {t('auth.loggingIn')}</>
              ) : (
                <>{t('auth.loginButton')} <FiArrowRight /></>
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>{t('auth.noAccount')} <Link to="/register">{t('auth.createAccount')}</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}
