import { Link } from 'react-router-dom';
import { HiOutlineCheckCircle, HiOutlineClock, HiOutlineUserGroup, HiOutlineClipboardList, HiOutlineRefresh, HiOutlineLockClosed, HiOutlineShieldCheck } from 'react-icons/hi';
import { FiAlertTriangle, FiCheck } from 'react-icons/fi';
import { BsBuilding } from 'react-icons/bs';
import { type ReactNode } from 'react';
import { useLanguage } from '@/context';

/* ── Reliability badge ───────────────────────────────────────── */

const getReliabilityConfig = (t: (key: string) => string): Record<string, { icon: ReactNode; label: string; color: string; description: string }> => ({
  verified: {
    icon: <HiOutlineCheckCircle />,
    label: t('trust.badges.verified.label'),
    color: 'var(--success, #10b981)',
    description: t('trust.badges.verified.description'),
  },
  unverified: {
    icon: <FiAlertTriangle />,
    label: t('trust.badges.unverified.label'),
    color: 'var(--warning, #f59e0b)',
    description: t('trust.badges.unverified.description'),
  },
  outdated: {
    icon: <HiOutlineClock />,
    label: t('trust.badges.outdated.label'),
    color: 'var(--error, #ef4444)',
    description: t('trust.badges.outdated.description'),
  },
  community: {
    icon: <HiOutlineUserGroup />,
    label: t('trust.badges.community.label'),
    color: 'var(--accent, #8b5cf6)',
    description: t('trust.badges.community.description'),
  },
});

interface ReliabilityBadgeProps {
  status: string;
  showTooltip?: boolean;
  size?: 'sm' | 'md';
}

export function ReliabilityBadge({ status, showTooltip = false, size = 'sm' }: ReliabilityBadgeProps) {
  const { t } = useLanguage();
  const RELIABILITY_CONFIG = getReliabilityConfig(t);
  const config = RELIABILITY_CONFIG[status];
  if (!config) return null;

  return (
    <span
      className={`reliability-badge reliability-${status} reliability-${size}`}
      title={showTooltip ? config.description : undefined}
      style={{ '--reliability-color': config.color } as React.CSSProperties}
    >
      <span className="reliability-icon">{config.icon}</span>
      <span className="reliability-label">{config.label}</span>
    </span>
  );
}

/* ── Data source info (transparency) ─────────────────────────── */

interface DataSourceInfoProps {
  lastUpdated?: string;
  reliabilityStatus?: string;
  administration?: string;
}

export function DataSourceInfo({ lastUpdated, reliabilityStatus, administration }: DataSourceInfoProps) {
  const { t, language } = useLanguage();
  const RELIABILITY_CONFIG = getReliabilityConfig(t);
  const dateLocale = language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : language === 'sw' ? 'sw-KE' : 'fr-FR';
  const config = reliabilityStatus ? RELIABILITY_CONFIG[reliabilityStatus] : null;

  return (
    <div className="data-source-info">
      <div className="data-source-header">
        <span className="data-source-icon"><HiOutlineClipboardList /></span>
        <strong>{t('trust.sourcesTransparency')}</strong>
      </div>
      <div className="data-source-items">
        {config && (
          <div className="data-source-item">
            <span>{config.icon}</span>
            <div>
              <strong>{t('trust.reliability')}: {config.label}</strong>
              <p>{config.description}</p>
            </div>
          </div>
        )}
        {administration && (
          <div className="data-source-item">
            <span><BsBuilding /></span>
            <div>
              <strong>{t('trust.source')}</strong>
              <p>{administration}</p>
            </div>
          </div>
        )}
        {lastUpdated && (
          <div className="data-source-item">
            <span><HiOutlineRefresh /></span>
            <div>
              <strong>{t('trust.lastUpdated')}</strong>
              <p>{new Date(lastUpdated).toLocaleDateString(dateLocale, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Trust strip (compact horizontal) ────────────────────────── */

export function TrustStrip() {
  const { t } = useLanguage();
  return (
    <div className="trust-strip">
      <div className="trust-strip-item">
        <span><HiOutlineLockClosed /></span> {t('trust.strip.encryptedData')}
      </div>
      <div className="trust-strip-item">
        <span><HiOutlineShieldCheck /></span> {t('trust.strip.privacyGuaranteed')}
      </div>
      <div className="trust-strip-item">
        <span><FiCheck /></span> {t('trust.strip.verifiedSources')}
      </div>
      <div className="trust-strip-item">
        <Link to="/confidentialite">{t('trust.strip.privacyPolicy')}</Link>
      </div>
    </div>
  );
}
