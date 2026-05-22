import React from 'react';
import styles from './Card.module.css';
import type { IconType } from 'react-icons';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  elevation?: 'low' | 'medium' | 'high';
  icon?: IconType;
}

export default function Card({
  children,
  className,
  onClick,
  elevation = 'medium',
  icon: Icon,
}: CardProps) {
  return (
    <div
      className={[
        styles.card,
        styles[`card--${elevation}`],
        className || '',
      ].join(' ')}
      onClick={onClick}
    >
      {Icon && <Icon className={styles['card__icon']} />}
      {children}
    </div>
  );
}
