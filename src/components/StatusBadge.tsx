import type { ReactNode } from 'react';

export interface StatusBadgeProps {
  readonly tone?: 'neutral' | 'evidence' | 'info' | 'success' | 'warn';
  readonly className?: string;
  readonly children: ReactNode;
}

export function StatusBadge({ tone = 'neutral', className, children }: StatusBadgeProps) {
  const toneClass = tone === 'neutral' ? '' : `badge-${tone}`;
  const classes = ['badge', toneClass, className ?? ''].filter(Boolean).join(' ');
  return <span className={classes}>{children}</span>;
}
