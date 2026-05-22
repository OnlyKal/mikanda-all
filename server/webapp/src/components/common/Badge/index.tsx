import React from 'react';
import styles from './Badge.module.css';

interface BadgeProps {
  children: React.ReactNode;
  className?: string;
  icon?: React.ComponentType<any>;
}

export default function Badge({ children, className, icon: Icon }: BadgeProps) {
  return (
    <span className={[styles.badge, className || ''].join(' ')}>
      {Icon && <Icon className={styles['badge__icon']} />}
      {children}
    </span>
  );
}
