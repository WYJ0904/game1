import type { ReactNode } from 'react';

export interface StatusBadgeProps {
  readonly tone?: 'neutral' | 'evidence' | 'info' | 'success' | 'warn';
  readonly className?: string;
  readonly children: ReactNode;
}

/**
 * Restrained typographic label (no pill shape, no fill, no border).
 */
export function StatusBadge({ tone = 'neutral', className, children }: StatusBadgeProps) {
  const toneClass =
    tone === 'evidence'
      ? 'status-text--accent'
      : tone === 'success'
        ? 'status-text--bright'
        : '';
  const classes = ['status-text', toneClass, className ?? ''].filter(Boolean).join(' ');
  return <span className={classes}>{children}</span>;
}
