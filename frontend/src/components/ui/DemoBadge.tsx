import React from 'react';
import { FlaskConical } from 'lucide-react';
import { useSystemConfig } from '../../context/SystemConfigContext';

interface DemoBadgeProps {
  /** Show the short "Demo" label below the sm breakpoint. */
  compactOnMobile?: boolean;
  className?: string;
}

/** Small amber pill shown only when the backend reports demo_mode=true. */
export const DemoBadge: React.FC<DemoBadgeProps> = ({ compactOnMobile = false, className = '' }) => {
  const { config } = useSystemConfig();
  if (!config.demo_mode) return null;

  const label = config.proxmox_mock ? 'Demo · simulated hypervisor' : 'Demo environment';

  return (
    <span
      title={
        config.proxmox_mock
          ? 'This deployment runs in demo mode against a simulated Proxmox hypervisor. Data may be reset.'
          : 'This deployment runs in demo mode. Data may be reset.'
      }
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] border border-[var(--nc-warning-border)] bg-[var(--nc-warning-bg)] text-[11px] font-mono text-[var(--nc-warning)] whitespace-nowrap select-none ${className}`}
    >
      <FlaskConical className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
      {compactOnMobile ? (
        <>
          <span className="sm:hidden">Demo</span>
          <span className="hidden sm:inline">{label}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </span>
  );
};
