import React from 'react';
import styles from './Button.module.css';
import type { IconType } from 'react-icons';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  isLoading?: boolean;
  fullWidth?: boolean;
  leftIcon?: IconType;
  rightIcon?: IconType;
  children: React.ReactNode;
}

export default function Button({
  variant = 'primary',
  size = 'medium',
  isLoading = false,
  fullWidth = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={[
        styles.button,
        styles[`button--${variant}`],
        styles[`button--${size}`],
        fullWidth ? styles['button--full-width'] : '',
        disabled || isLoading ? styles['button--disabled'] : '',
        className || '',
      ].join(' ')}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <span className={styles['button__spinner']} />}
      {LeftIcon && <LeftIcon className={styles['button__icon']} />}
      {children}
      {RightIcon && <RightIcon className={styles['button__icon']} />}
    </button>
  );
}
