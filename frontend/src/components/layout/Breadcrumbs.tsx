import React from 'react';
import { ChevronRight } from 'lucide-react';
import { getBreadcrumbs } from './navigation';

interface BreadcrumbsProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ currentPath, onNavigate }) => {
  const segments = getBreadcrumbs(currentPath);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0">
      <button
        type="button"
        onClick={() => onNavigate(currentPath.startsWith('/admin') ? '/admin' : '/dashboard')}
        className="text-[var(--nc-text-muted)] hover:text-[var(--nc-text-primary)] font-medium transition-colors hidden sm:inline cursor-pointer"
      >
        Nevatal
      </button>
      {segments.map((seg, idx) => {
        const isLast = idx === segments.length - 1;
        return (
          <React.Fragment key={`${seg.label}-${idx}`}>
            <ChevronRight
              className={`w-3.5 h-3.5 text-[var(--nc-text-muted)] flex-shrink-0 ${
                idx === 0 ? 'hidden sm:block' : ''
              }`}
              aria-hidden="true"
            />
            {seg.path && !isLast ? (
              <button
                type="button"
                onClick={() => onNavigate(seg.path!)}
                className="text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] transition-colors truncate cursor-pointer"
              >
                {seg.label}
              </button>
            ) : (
              <span
                aria-current={isLast ? 'page' : undefined}
                className={`truncate capitalize ${
                  isLast
                    ? 'font-semibold text-[var(--nc-text-primary)]'
                    : 'text-[var(--nc-text-muted)]'
                }`}
              >
                {seg.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
