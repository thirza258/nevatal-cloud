import React from 'react';

interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
}

export const PageContainer: React.FC<PageContainerProps> = ({ children, className = '' }) => (
  <main className="nc-console-main flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
    <div className={`max-w-[1440px] mx-auto space-y-6 ${className}`}>{children}</div>
  </main>
);
