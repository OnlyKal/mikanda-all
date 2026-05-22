import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth, useToast, useLanguage } from '@/context';
import { settingsService, type Province, type City } from '@/services/settings';
import { HiOutlineUser, HiOutlineMail, HiOutlinePhone, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeOff, HiOutlineMap, HiOutlineShieldCheck, HiOutlineDocumentText, HiOutlineLightningBolt } from 'react-icons/hi';
import { BsBuildingsFill } from 'react-icons/bs';
import { FiAlertTriangle, FiCheck, FiX, FiArrowRight, FiArrowLeft } from 'react-icons/fi';

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const PW_RULES = [
    { test: (v: string) => v.length >= 8, label: t('auth.pwRule8Chars') },
    { test: (v: string) => /[A-Z]/.test(v), label: t('auth.pwRuleUppercase') },
    { test: (v: string) => /[0-9]/.test(v), label: t('auth.pwRuleDigit') },
  ];

  const [form, setForm] = useState({
    email: '', password: '', password_confirm: '',
    first_name: '', last_name: '', phone: '',
    province: '', city: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showPwConfirm, setShowPwConfirm] = useState(false);
  const [step, setStep] = useState(1); // 1=identity, 2=location, 3=password
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [cities, setCities] = useState<City[]>([]);

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true });
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    settingsService.getProvinces().then(({ data }) => {
      const list = Array.isArray(data) ? data : (data as { results: Province[] }).results ?? [];
      setProvinces(list);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (form.province) {
      const prov = provinces.find(p => String(p.id) === form.province);
      if (prov) {
        settingsService.getProvinceCities(prov.id).then(({ data }) => {
          const list = Array.isArray(data) ? data : (data as { results: City[] }).results ?? [];
          setCities(list);
        }).catch(() => {});
      }
    } else {
      setCities([]);
    }
  }, [form.province, provinces]);

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }));

  const pwStrength = useMemo(() => {
    const passed = PW_RULES.filter(r => r.test(form.password)).length;
    return { passed, total: PW_RULES.length, pct: Math.round((passed / PW_RULES.length) * 100) };
  }, [form.password, t]);

  const canStep2 = form.email.includes('@') && form.first_name.trim().length > 0;
  const canStep3 = true; // location is optional
  const canSubmit = pwStrength.passed === pwStrength.total && form.password === form.password_confirm && form.password.length >= 8;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!canSubmit) {
      setError(t('auth.errorFillFields'));
      return;
    }
    setSubmitting(true);
    try {
      await register({
        email: form.email.trim(),
        password: form.password,
        password_confirm: form.password_confirm,
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
        phone: form.phone.trim() || undefined,
      });
      addToast('success', t('auth.registerSuccess'));
      navigate('/');
    } catch {
      setError(t('auth.registerErrorEmail'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-left">
        <div className="auth-left-content">
          <h2>{t('auth.registerWelcome')}</h2>
          <p>{t('auth.registerWelcomeDesc')}</p>
          <div className="auth-features">
            <div className="auth-feature">
              <span className="auth-feature-icon"><HiOutlineDocumentText /></span>
              <div>
                <strong>{t('auth.registerBenefit1')}</strong>
                <p>{t('auth.registerBenefit1Desc')}</p>
              </div>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon"><HiOutlineLightningBolt /></span>
              <div>
                <strong>{t('auth.registerBenefit2')}</strong>
                <p>{t('auth.registerBenefit2Desc')}</p>
              </div>
            </div>
            <div className="auth-feature">
              <span className="auth-feature-icon"><HiOutlineShieldCheck /></span>
              <div>
                <strong>{t('auth.registerBenefit3')}</strong>
                <p>{t('auth.registerBenefit3Desc')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card auth-card-register">
          <div className="auth-brand">
            <Link to="/" className="auth-brand-link">
              <img src="/Mikanda.png" alt="Mikanda" className="auth-brand-image" />
            </Link>
          </div>
          <div className="auth-header">
            <h1>{t('auth.createAccount')}</h1>
            <p className="auth-subtitle">{t('auth.registerSteps')}</p>
          </div>

          {/* Step indicators */}
          <div className="auth-steps">
            {[1, 2, 3].map(n => (
              <div
                key={n}
                className={`auth-step ${step === n ? 'auth-step-active' : ''} ${step > n ? 'auth-step-done' : ''}`}
                onClick={() => { if (n < step) setStep(n); }}
              >
                <span className="auth-step-num">{step > n ? <FiCheck /> : n}</span>
                <span className="auth-step-label">{n === 1 ? t('auth.stepIdentity') : n === 2 ? t('auth.stepLocation') : t('auth.stepSecurity')}</span>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {error && (
              <div className="auth-error">
                <FiAlertTriangle className="auth-error-icon" />
                <span>{error}</span>
              </div>
            )}

            {/* Step 1: Identity */}
            {step === 1 && (
              <>
                <div className="auth-row">
                  <div className="auth-field">
                    <label htmlFor="reg-fn">{t('auth.firstNameLabel')}</label>
                    <div className="auth-input-wrap">
                      <span className="auth-input-icon"><HiOutlineUser /></span>
                      <input id="reg-fn" type="text" value={form.first_name} onChange={set('first_name')} placeholder="Jean" autoFocus required />
                    </div>
                  </div>
                  <div className="auth-field">
                    <label htmlFor="reg-ln">{t('auth.lastNameLabel')}</label>
                    <div className="auth-input-wrap">
                      <span className="auth-input-icon"><HiOutlineUser /></span>
                      <input id="reg-ln" type="text" value={form.last_name} onChange={set('last_name')} placeholder="Mbokani" />
                    </div>
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="reg-email">{t('auth.emailLabel')}</label>
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon"><HiOutlineMail /></span>
                    <input id="reg-email" type="email" value={form.email} onChange={set('email')} placeholder={t('auth.emailPlaceholder')} autoComplete="email" required />
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="reg-phone">{t('auth.phoneLabel')}</label>
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon"><HiOutlinePhone /></span>
                    <input id="reg-phone" type="tel" value={form.phone} onChange={set('phone')} placeholder="+243 ..." />
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary auth-submit"
                  disabled={!canStep2}
                  onClick={() => setStep(2)}
                >
                  {t('common.continue')} <FiArrowRight />
                </button>
              </>
            )}

            {/* Step 2: Location */}
            {step === 2 && (
              <>
                <p className="auth-step-hint">{t('auth.locationHint')}</p>

                <div className="auth-field">
                  <label htmlFor="reg-prov">{t('auth.provinceLabel')}</label>
                  <div className="auth-input-wrap auth-select-wrap">
                    <span className="auth-input-icon"><HiOutlineMap /></span>
                    <select id="reg-prov" value={form.province} onChange={set('province')}>
                      <option value="">— {t('common.select')} —</option>
                      {provinces.map(p => <option key={p.id} value={String(p.id)}>{p.display_name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="reg-city">{t('auth.cityLabel')}</label>
                  <div className="auth-input-wrap auth-select-wrap">
                    <span className="auth-input-icon"><BsBuildingsFill /></span>
                    <select id="reg-city" value={form.city} onChange={set('city')} disabled={!form.province}>
                      <option value="">— {t('common.select')} —</option>
                      {cities.map(c => <option key={c.id} value={String(c.id)}>{c.display_name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="auth-nav-btns">
                  <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>
                    <FiArrowLeft /> {t('common.back')}
                  </button>
                  <button type="button" className="btn btn-primary" disabled={!canStep3} onClick={() => setStep(3)}>
                    {t('common.continue')} <FiArrowRight />
                  </button>
                </div>
              </>
            )}

            {/* Step 3: Password */}
            {step === 3 && (
              <>
                <div className="auth-field">
                  <label htmlFor="reg-pw">{t('auth.passwordLabel')}</label>
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon"><HiOutlineLockClosed /></span>
                    <input
                      id="reg-pw"
                      type={showPw ? 'text' : 'password'}
                      value={form.password}
                      onChange={set('password')}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      required
                    />
                    <button type="button" className="auth-pw-toggle" onClick={() => setShowPw(!showPw)}>
                      {showPw ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                    </button>
                  </div>
                </div>

                {/* Password strength */}
                {form.password.length > 0 && (
                  <div className="auth-pw-strength">
                    <div className="auth-pw-bar">
                      <div
                        className="auth-pw-fill"
                        style={{
                          width: `${pwStrength.pct}%`,
                          background: pwStrength.pct === 100 ? 'var(--color-success)' : pwStrength.pct >= 66 ? 'var(--color-warning)' : 'var(--color-error)',
                        }}
                      />
                    </div>
                    <ul className="auth-pw-rules">
                      {PW_RULES.map((r, i) => (
                        <li key={i} className={r.test(form.password) ? 'auth-rule-ok' : 'auth-rule-fail'}>
                          {r.test(form.password) ? <FiCheck /> : <FiX />} {r.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="auth-field">
                  <label htmlFor="reg-pwc">{t('auth.confirmPasswordLabel')}</label>
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon"><HiOutlineLockClosed /></span>
                    <input
                      id="reg-pwc"
                      type={showPwConfirm ? 'text' : 'password'}
                      value={form.password_confirm}
                      onChange={set('password_confirm')}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      required
                    />
                    <button type="button" className="auth-pw-toggle" onClick={() => setShowPwConfirm(!showPwConfirm)}>
                      {showPwConfirm ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                    </button>
                  </div>
                  {form.password_confirm && form.password !== form.password_confirm && (
                    <span className="auth-field-error"><FiX /> {t('auth.errorPasswordMismatch')}</span>
                  )}
                  {form.password_confirm && form.password === form.password_confirm && form.password.length >= 8 && (
                    <span className="auth-field-ok"><FiCheck /> {t('auth.passwordsMatch')}</span>
                  )}
                </div>

                <div className="auth-nav-btns">
                  <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>
                    <FiArrowLeft /> {t('common.back')}
                  </button>
                  <button type="submit" className="btn btn-primary auth-submit" disabled={!canSubmit || submitting}>
                    {submitting ? <><span className="auth-spinner" /> {t('auth.registering')}</> : <>{t('auth.registerButton')} <FiArrowRight /></>}
                  </button>
                </div>
              </>
            )}
          </form>

          <div className="auth-footer">
            <p>{t('auth.hasAccount')} <Link to="/login">{t('auth.loginButton')}</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}
