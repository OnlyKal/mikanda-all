import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { HiOutlineDocumentText, HiOutlineCheckCircle, HiOutlineCalculator } from 'react-icons/hi';
import { predossierService } from '@/services/predossiers';
import { useLanguage } from '@/context';
import styles from './AccompanimentRequestModal.module.css';

interface AccompanimentRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  predossierId?: string;
  demarchePrice?: number | string;
  accompanimentPrice?: number | string;
  demarcheTitle?: string;
  onSuccess?: () => void;
}

export default function AccompanimentRequestModal({
  isOpen,
  onClose,
  predossierId,
  demarchePrice,
  accompanimentPrice,
  demarcheTitle,
  onSuccess,
}: AccompanimentRequestModalProps) {
  const { t } = useLanguage();
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Calculate prices
  const demarchePriceNum = typeof demarchePrice === 'number' ? demarchePrice : (demarchePrice ? parseFloat(String(demarchePrice)) : 0);
  const accompanimentPriceNum = typeof accompanimentPrice === 'number' ? accompanimentPrice : (accompanimentPrice ? parseFloat(String(accompanimentPrice)) : 0);
  const totalPrice = demarchePriceNum + accompanimentPriceNum;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!predossierId) return;

    setLoading(true);
    setError(null);

    try {
      await predossierService.createAccompanimentRequest({
        predossier: String(predossierId),
        message: message.trim() || '',
      });

      setSuccess(true);
      setMessage('');
      
      // Auto-close after 2 seconds
      setTimeout(() => {
        setSuccess(false);
        onSuccess?.();
        onClose();
      }, 2000);
    } catch (err) {
      console.error('Error creating accompaniment request:', err);
      setError(t('accompanimentRequest.createError') || 'Erreur lors de la création de la demande');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setMessage('');
      setError(null);
      setSuccess(false);
      onClose();
    }
  };

  // Empêcher le scroll du body quand le modal est ouvert
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const modalContent = (
    <>
      <div className={styles.overlay} onClick={handleClose} />
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>{t('accompanimentRequest.requestSupport') || 'Demander un accompagnement'}</h2>
        </div>

        <div className={styles.content}>
          {success ? (
            <div className={styles.success}>
              <div className={styles.successIcon}>
                <HiOutlineCheckCircle />
              </div>
              <h3 className={styles.successTitle}>
                {t('accompanimentRequest.successTitle') || 'Demande envoyée !'}
              </h3>
              <p className={styles.successMessage}>
                {t('accompanimentRequest.successMessage') || 'Notre équipe vous contactera dans les plus brefs délais.'}
              </p>
            </div>
          ) : !predossierId ? (
            <div className={styles.error}>
              <p>{t('accompanimentRequest.needPredossier') || 'Vous devez créer ou sélectionner un pré-dossier d\'abord pour demander un accompagnement.'}</p>
            </div>
          ) : (
            <>
              {/* Demarche Info */}
              {demarcheTitle && (
                <div className={styles.infoCard}>
                  <div className={styles.infoIcon}>
                    <HiOutlineDocumentText />
                  </div>
                  <div className={styles.infoContent}>
                    <p className={styles.infoLabel}>{t('accompanimentRequest.demarche') || 'Démarche'}</p>
                    <p className={styles.infoValue}>{demarcheTitle}</p>
                  </div>
                </div>
              )}

              {/* Pricing Section - Only Total with tooltip for breakdown */}
              {totalPrice > 0 && (
                <div className={styles.pricingSection}>
                  <div className={styles.totalRow}>
                    <div className={styles.totalRowIcon}>
                      <HiOutlineCalculator />
                    </div>
                    <div className={styles.totalRowContent}>
                      <span className={styles.totalRowLabel}>{t('accompanimentRequest.totalCost') || 'Total à payer pour cet accompagnement'}</span>
                      <span className={styles.totalRowValue}>{totalPrice.toLocaleString()} USD</span>
                    </div>
                    {/* Tooltip on hover - shows breakdown */}
                    <div className={styles.totalTooltip}>
                      <div className={styles.tooltipTitle}>{t('accompanimentRequest.priceBreakdown') || 'Détail du montant'}</div>
                      {demarchePriceNum > 0 && (
                        <div className={styles.tooltipRow}>
                          <span>{t('accompanimentRequest.demarcheCost') || 'Démarche (frais officiels)'}</span>
                          <span>{demarchePriceNum.toLocaleString()} USD</span>
                        </div>
                      )}
                      {accompanimentPriceNum > 0 && (
                        <div className={styles.tooltipRow}>
                          <span>{t('accompanimentRequest.supportCost') || 'Accompagnement Mikanda'}</span>
                          <span>{accompanimentPriceNum.toLocaleString()} USD</span>
                        </div>
                      )}
                      <div className={styles.tooltipTotal}>
                        <span>{t('accompanimentRequest.totalCost') || 'Total'}</span>
                        <span>{totalPrice.toLocaleString()} USD</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit}>
                <div className={styles.formGroup}>
                  <label htmlFor="message">
                    {t('accompanimentRequest.message') || 'Message (optionnel)'}
                  </label>
                  <textarea
                    id="message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t('accompanimentRequest.messagePlaceholder') || 'Décrivez vos besoins spécifiques...'}
                    rows={4}
                    disabled={loading}
                  />
                </div>

                {error && <div className={styles.error}><p>{error}</p></div>}

                <div className={styles.actions}>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnSecondary}`}
                    onClick={handleClose}
                    disabled={loading}
                  >
                    {t('common.cancel') || 'Annuler'}
                  </button>
                  <button
                    type="submit"
                    className={`${styles.btn} ${styles.btnPrimary}`}
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span className={styles.spinner} />
                        {t('common.sending') || 'Envoi...'}
                      </>
                    ) : (
                      t('accompanimentRequest.submit') || 'Envoyer la demande'
                    )}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </>
  );

  // Render dans un portal pour éviter les problèmes de z-index
  return createPortal(modalContent, document.body);
}
