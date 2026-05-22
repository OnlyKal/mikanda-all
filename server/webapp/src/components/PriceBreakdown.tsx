import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { HiOutlineCurrencyDollar, HiOutlineInformationCircle } from 'react-icons/hi';
import styles from './PriceBreakdown.module.css';

interface PriceBreakdownProps {
  officialCost?: number | string | null;
  accompanimentPrice?: number | string | null;
  showLabel?: boolean;
}

export default function PriceBreakdown({
  officialCost,
  accompanimentPrice,
  showLabel = true,
}: PriceBreakdownProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
  const wrapperRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const parsePrice = (value: number | string | null | undefined): number => {
    if (!value) return 0;
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      const parsed = parseFloat(value);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  };

  const officialCostNum = parsePrice(officialCost);
  const accompanimentPriceNum = parsePrice(accompanimentPrice);
  const total = officialCostNum + accompanimentPriceNum;

  if (!total) return null;

  // Update tooltip position when it shows
  useEffect(() => {
    if (showTooltip && wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      setTooltipPos({
        top: rect.top + window.scrollY - 32, // Position more above
        left: rect.left + window.scrollX + rect.width / 2,
      });
    }
  }, [showTooltip]);

  // Clear hide timeout on unmount
  useEffect(() => {
    return () => {
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    };
  }, []);

  const handleShowTooltip = () => {
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    setShowTooltip(true);
  };

  const handleHideTooltip = () => {
    hideTimeoutRef.current = setTimeout(() => {
      setShowTooltip(false);
    }, 150);
  };

  const tooltipElement = showTooltip && createPortal(
    <div
      ref={tooltipRef}
      className={styles.tooltipPortal}
      style={{
        top: `${tooltipPos.top}px`,
        left: `${tooltipPos.left}px`,
      }}
      onMouseEnter={handleShowTooltip}
      onMouseLeave={handleHideTooltip}
    >
      <div className={styles.tooltipContent}>
        {officialCostNum > 0 && (
          <div className={styles.item}>
            <span className={styles.itemLabel}>Prix de la démarche:</span>
            <span className={styles.itemValue}>${officialCostNum.toFixed(2)}</span>
          </div>
        )}
        {accompanimentPriceNum > 0 && (
          <div className={styles.item}>
            <span className={styles.itemLabel}>Prix accompagnement:</span>
            <span className={styles.itemValue}>${accompanimentPriceNum.toFixed(2)}</span>
          </div>
        )}
        <div className={styles.separator} />
        <div className={styles.total}>
          <span className={styles.itemLabel}>Total:</span>
          <strong className={styles.totalValue}>${total.toFixed(2)}</strong>
        </div>
      </div>
    </div>,
    document.body
  );

  return (
    <>
      <div
        ref={wrapperRef}
        className={styles.priceWrapper}
        onMouseEnter={handleShowTooltip}
        onMouseLeave={handleHideTooltip}
      >
        <span className={styles.icon}><HiOutlineCurrencyDollar /></span>
        <div className={styles.priceContent}>
          {showLabel && <span className={styles.label}>Prix total</span>}
          <div className={styles.priceDisplay}>
            <strong className={styles.amount}>${total.toFixed(2)}</strong>
            <button 
              className={styles.infoBtn}
              onClick={() => setShowTooltip(!showTooltip)}
              onMouseEnter={handleShowTooltip}
              onMouseLeave={handleHideTooltip}
              title="Voir le détail des prix"
            >
              <HiOutlineInformationCircle />
            </button>
          </div>
        </div>
      </div>

      {tooltipElement}
    </>
  );
}
