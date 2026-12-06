import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = 'h-4 w-full' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-[6px] bg-[var(--nc-bg-secondary)] ${className}`}
  />
);

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 5,
  cols = 5,
}) => (
  <div className="p-4 space-y-3" aria-busy="true" aria-label="Loading table data">
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {Array.from({ length: cols }).map((_, idx) => (
        <Skeleton key={`h-${idx}`} className="h-3 w-3/4" />
      ))}
    </div>
    <div className="border-t border-[var(--nc-border-subtle)] pt-3 space-y-3">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div
          key={`r-${rIdx}`}
          className="grid gap-3 items-center"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((__, cIdx) => (
            <Skeleton key={`c-${rIdx}-${cIdx}`} className="h-4 w-full" />
          ))}
        </div>
      ))}
    </div>
  </div>
);
