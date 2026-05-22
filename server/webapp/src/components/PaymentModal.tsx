import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import styles from './PaymentModal.module.css';
import type { PaymentCurrency, PaymentStatus } from '@/services/predossiers';
import airtelMoneyLogo from '@/assets/airtelmoney.jpeg';
import orangeMoneyLogo from '@/assets/orangemoney.png';
import mpesaLogo from '@/assets/mpesa.png';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalAmount: number;
  onConfirm: (phone: string, currency: PaymentCurrency) => Promise<void>;
  loading?: boolean;
  demarchePrice?: number;
  accompanimentPrice?: number;
  paymentStatus?: PaymentStatus | 'idle' | 'checking' | 'timeout';
  statusMessage?: string | null;
  onRetry?: () => void;
}

export default function PaymentModal({
  isOpen,
  onClose,
  totalAmount,
  onConfirm,
  loading = false,
  demarchePrice = 0,
  accompanimentPrice = 0,
  paymentStatus = 'idle',
  statusMessage = null,
  onRetry,
}: PaymentModalProps) {
  const [phone, setPhone] = useState('');
  const [currency, setCurrency] = useState<PaymentCurrency>('CDF');
  const [error, setError] = useState<string | null>(null);
  const amountRowRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Tooltip: always visible, always above the amount, never clipped
  useEffect(() => {
    const tooltip = tooltipRef.current;
    const row = amountRowRef.current;
    if (!tooltip || !row) return;

    const showTooltip = () => {
      const rowRect = row.getBoundingClientRect();
      const tooltipRect = tooltip.getBoundingClientRect();
      // Position strictement au-dessus du champ « Montant à payer »
      let top = rowRect.top - tooltipRect.height - 12;
      let left = rowRect.left + rowRect.width / 2 - tooltipRect.width / 2;
      // Clamp horizontalement pour ne jamais sortir de l'écran
      const margin = 12;
      if (left < margin) left = margin;
      if (left + tooltipRect.width > window.innerWidth - margin) left = window.innerWidth - margin - tooltipRect.width;
      // Si pas assez de place au-dessus, on colle le tooltip au bord supérieur
      if (top < margin) top = margin;
      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
      tooltip.style.opacity = '1';
      tooltip.style.visibility = 'visible';
    };
    showTooltip();
    window.addEventListener('resize', showTooltip);
    window.addEventListener('scroll', showTooltip, true);
    return () => {
      window.removeEventListener('resize', showTooltip);
      window.removeEventListener('scroll', showTooltip, true);
    };
  }, []);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const sanitizedPhone = phone.replace(/\s+/g, '');
    if (!sanitizedPhone.startsWith('243') || sanitizedPhone.length < 12 || !/^\d+$/.test(sanitizedPhone)) {
      setError('Le numéro doit commencer par 243 et être valide.');
      return;
    }
    if (!currency) {
      setError('Veuillez choisir une devise.');
      return;
    }
    await onConfirm(sanitizedPhone, currency);
  };

  const isTerminal = paymentStatus === 'success' || paymentStatus === 'failed' || paymentStatus === 'timeout';
  const isProcessing = loading || paymentStatus === 'pending' || paymentStatus === 'checking';
  const canClose = !isProcessing || isTerminal;
  const canRetry = paymentStatus === 'failed' || paymentStatus === 'timeout';
  const statusCopy = (() => {
    if (paymentStatus === 'success') {
      return {
        title: 'Paiement effectué avec succès',
        message: statusMessage || 'Votre transaction a été validée.',
      };
    }
    if (paymentStatus === 'failed') {
      return {
        title: 'Le paiement a échoué',
        message: statusMessage || 'Impossible de finaliser la transaction. Veuillez réessayer.',
      };
    }
    if (paymentStatus === 'timeout') {
      return {
        title: 'Transaction en cours...',
        message: statusMessage || 'Veuillez patienter...',
      };
    }
    if (paymentStatus === 'pending' || paymentStatus === 'checking') {
      return {
        title: paymentStatus === 'checking' ? 'Vérification du paiement...' : 'Transaction en cours...',
        message: statusMessage || 'Veuillez patienter...',
      };
    }
    return {
      title: 'Information',
      message: statusMessage || '',
    };
  })();
  const submitLabel = (() => {
    if (paymentStatus === 'pending') return 'Transaction en cours...';
    if (paymentStatus === 'checking') return 'Vérification...';
    if (loading) return 'Envoi...';
    return 'Confirmer le paiement';
  })();

  return createPortal(
    <>
      <div className={styles.overlay} onClick={canClose ? onClose : undefined} />
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>Paiement</h2>
        </div>
        <div className={styles.content}>
          <div
            className={styles.amountRow}
            tabIndex={0}
            aria-label="Détail du montant à payer"
            ref={amountRowRef}
            style={{ position: 'relative', zIndex: 10 }}
          >
            <span className={styles.amountLabel}>Montant à payer :</span>
            <span className={styles.amount}>{totalAmount.toLocaleString()} {currency}</span>
            {/* Tooltip toujours visible, positionné dynamiquement */}
            <div
              className={styles.totalTooltip}
              ref={tooltipRef}
              aria-live="polite"
              style={{ pointerEvents: 'none', position: 'fixed', zIndex: 99999 }}
            >
              <div className={styles.tooltipTitle}>Détail du montant</div>
              {demarchePrice > 0 && (
                <div className={styles.tooltipRow}>
                  <span>Démarche (frais officiels)</span>
                  <span>{demarchePrice.toLocaleString()} {currency}</span>
                </div>
              )}
              {accompanimentPrice > 0 && (
                <div className={styles.tooltipRow}>
                  <span>Accompagnement Mikanda</span>
                  <span>{accompanimentPrice.toLocaleString()} {currency}</span>
                </div>
              )}
              <div className={styles.tooltipTotal}>
                <span>Total</span>
                <span>{totalAmount.toLocaleString()} {currency}</span>
              </div>
            </div>
          </div>
          <form onSubmit={handleSubmit}>
            <div className={styles.formGroup}>
              <span className={styles.fieldLabel}>Modes de paiement acceptés</span>
              <div className={styles.paymentLogos} aria-label="Airtel Money, Orange Money et M-Pesa">
                <span className={styles.paymentLogoItem}>
                  <img src={airtelMoneyLogo} alt="Airtel Money" />
                </span>
                <span className={styles.paymentLogoItem}>
                  <img src={orangeMoneyLogo} alt="Orange Money" />
                </span>
                <span className={styles.paymentLogoItem}>
                  <img src={mpesaLogo} alt="M-Pesa" />
                </span>
              </div>
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="phone">Numéro de téléphone (format 243...)</label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="243xxxxxxxxx"
                disabled={isProcessing}
                required
                pattern="243[0-9]{9,}"
              />
            </div>
            <div className={styles.formGroup}>
              <span className={styles.fieldLabel}>Devise</span>
              <div className={styles.currencySwitch} role="radiogroup" aria-label="Devise de paiement">
                {(['CDF', 'USD'] as PaymentCurrency[]).map(option => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={currency === option}
                    className={`${styles.currencyButton} ${currency === option ? styles.currencyButtonActive : ''}`}
                    onClick={() => setCurrency(option)}
                    disabled={isProcessing}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
            {error && <div className={styles.error}>{error}</div>}
            {statusMessage && (
              <div className={`${styles.statusBox} ${styles[`status${paymentStatus.charAt(0).toUpperCase()}${paymentStatus.slice(1)}`] || ''}`}>
                {isProcessing && (
                  <div className={styles.progressTrack} aria-hidden="true">
                    <span className={styles.progressBar} />
                  </div>
                )}
                <strong>{statusCopy.title}</strong>
                <span>{statusCopy.message}</span>
              </div>
            )}
            <div className={styles.actions}>
              <button type="button" className={styles.btn + ' ' + styles.btnSecondary} onClick={onClose} disabled={!canClose}>
                {isTerminal ? 'Fermer' : 'Annuler'}
              </button>
              {canRetry && (
                <button
                  type="button"
                  className={styles.btn + ' ' + styles.btnRetry}
                  onClick={onRetry}
                >
                  Réessayer
                </button>
              )}
              <button type="submit" className={styles.btn + ' ' + styles.btnPrimary} disabled={isProcessing || paymentStatus === 'success'}>
                {submitLabel}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>,
    document.body
  );
}
