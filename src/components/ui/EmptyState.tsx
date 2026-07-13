import React from 'react';

interface EmptyStateProps {
  icon: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="empty-state">
    <div className="empty-state__icon">{icon}</div>
    <div className="empty-state__title">{title}</div>
    {description && <div className="empty-state__desc">{description}</div>}
    {actionLabel && onAction && (
      <button className="btn btn--primary" onClick={onAction}>
        {actionLabel}
      </button>
    )}
  </div>
);
