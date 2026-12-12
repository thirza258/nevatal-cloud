import React from 'react';
import {
  BookOpen,
  ChevronsLeft,
  ChevronsRight,
  Globe,
  Shield,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { SystemConfig, User } from '../../types';
import { useLocale } from '../../i18n';
import {
  getAdminNavGroups,
  getCustomerNavGroups,
  isNavItemActive,
  type NavGroup,
} from './navigation';

interface SidebarProps {
  currentPath: string;
  user: User | null;
  config: SystemConfig;
  collapsed: boolean;
  mobileOpen: boolean;
  workspaceMode: 'customer' | 'admin';
  onChangeWorkspaceMode: (mode: 'customer' | 'admin') => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onNavigate: (path: string) => void;
  onSwitchDemoUser: (role: 'admin' | 'customer') => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPath,
  user,
  config,
  collapsed,
  mobileOpen,
  workspaceMode,
  onChangeWorkspaceMode,
  onToggleCollapse,
  onCloseMobile,
  onNavigate,
  onSwitchDemoUser,
}) => {
  const { tNav } = useLocale();
  const isAdmin = user?.role === 'admin';
  const showAdminNav = isAdmin && workspaceMode === 'admin';
  const groups: NavGroup[] = showAdminNav
    ? getAdminNavGroups(config)
    : getCustomerNavGroups(config);

  const handleNav = (path: string) => {
    onNavigate(path);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[var(--nc-bg-sidebar)] border-r border-[var(--nc-border)] transition-all duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-[248px] lg:w-[68px]' : 'w-[248px]'}`}
      >
        {/* Brand Header (60px) */}
        <div className="h-[60px] px-4 flex items-center justify-between border-b border-[var(--nc-border)] flex-shrink-0">
          <button
            type="button"
            onClick={() => handleNav(showAdminNav ? '/admin' : '/dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
          >
            <div className="w-7 h-7 rounded-[6px] bg-[var(--nc-primary)] text-[var(--nc-primary-text)] flex items-center justify-center font-bold text-[12px] tracking-tight flex-shrink-0">
              NV
            </div>
            {!collapsed && (
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-semibold text-[14px] tracking-tight text-[var(--nc-text-primary)] truncate">
                  Nevatal
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--nc-bg-surface)] text-[var(--nc-text-muted)] border border-[var(--nc-border)]">
                  Cloud
                </span>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-[6px] text-[var(--nc-text-muted)] hover:text-[var(--nc-text-primary)] hover:bg-[var(--nc-bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Workspace Switcher (Admins only — separates Customer & Admin workflows) */}
        {isAdmin && (
          <div className="px-3 pt-3 pb-1 flex-shrink-0">
            {collapsed ? (
              <button
                type="button"
                onClick={() => {
                  const next = workspaceMode === 'admin' ? 'customer' : 'admin';
                  onChangeWorkspaceMode(next);
                  handleNav(next === 'admin' ? '/admin' : '/dashboard');
                }}
                title={
                  workspaceMode === 'admin'
                    ? 'Switch to Customer Console'
                    : 'Switch to Admin Operations'
                }
                className="w-full h-9 rounded-[6px] flex items-center justify-center border border-[var(--nc-border)] bg-[var(--nc-bg-surface)] text-[var(--nc-text-primary)] hover:bg-[var(--nc-bg-hover)] transition-colors cursor-pointer"
              >
                {workspaceMode === 'admin' ? (
                  <Shield className="w-4 h-4 text-[var(--nc-warning)]" />
                ) : (
                  <UserIcon className="w-4 h-4 text-[var(--nc-primary)]" />
                )}
              </button>
            ) : (
              <div
                role="tablist"
                aria-label="Console workspace"
                className="grid grid-cols-2 gap-1 p-1 rounded-[8px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border)]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!showAdminNav}
                  onClick={() => {
                    onChangeWorkspaceMode('customer');
                    if (currentPath.startsWith('/admin')) handleNav('/dashboard');
                  }}
                  className={`flex items-center justify-center gap-1.5 h-7 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                    !showAdminNav
                      ? 'bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)] font-semibold'
                      : 'text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)]'
                  }`}
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span>Customer</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={showAdminNav}
                  onClick={() => {
                    onChangeWorkspaceMode('admin');
                    if (!currentPath.startsWith('/admin')) handleNav('/admin');
                  }}
                  className={`flex items-center justify-center gap-1.5 h-7 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                    showAdminNav
                      ? 'bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)] font-semibold'
                      : 'text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Navigation Groups */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
          {groups.map((group) => (
            <div key={group.id}>
              {!collapsed && (
                <div className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--nc-text-muted)]">
                  {tNav(group.label)}
                </div>
              )}
              <nav className="space-y-0.5" aria-label={tNav(group.label)}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(currentPath, item);
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => handleNav(item.path)}
                      title={collapsed ? tNav(item.label) : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full flex items-center ${
                        collapsed ? 'lg:justify-center px-2' : 'px-2.5'
                      } gap-2.5 h-[34px] rounded-[6px] text-[13px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)] font-semibold'
                          : 'text-[var(--nc-text-secondary)] hover:bg-[var(--nc-bg-hover)] hover:text-[var(--nc-text-primary)] font-medium'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 flex-shrink-0 ${
                          active ? 'text-[var(--nc-primary)]' : 'text-[var(--nc-text-muted)]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>
                        {tNav(item.label)}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}

          {/* Documentation & Portal */}
          <div>
            {!collapsed && (
              <div className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--nc-text-muted)]">
                RESOURCES
              </div>
            )}
            <nav className="space-y-0.5" aria-label="Resources">
              <button
                type="button"
                onClick={() => handleNav('/docs')}
                title={collapsed ? 'Documentation' : undefined}
                className={`w-full flex items-center ${
                  collapsed ? 'lg:justify-center px-2' : 'px-2.5'
                } gap-2.5 h-[34px] rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer ${
                  currentPath.startsWith('/docs')
                    ? 'bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)] font-semibold'
                    : 'text-[var(--nc-text-secondary)] hover:bg-[var(--nc-bg-hover)] hover:text-[var(--nc-text-primary)]'
                }`}
              >
                <BookOpen className="w-4 h-4 flex-shrink-0 text-[var(--nc-text-muted)]" />
                <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>Documentation</span>
              </button>
              <button
                type="button"
                onClick={() => handleNav('/')}
                title={collapsed ? 'Public Portal' : undefined}
                className={`w-full flex items-center ${
                  collapsed ? 'lg:justify-center px-2' : 'px-2.5'
                } gap-2.5 h-[34px] rounded-[6px] text-[13px] font-medium text-[var(--nc-text-secondary)] hover:bg-[var(--nc-bg-hover)] hover:text-[var(--nc-text-primary)] transition-colors cursor-pointer`}
              >
                <Globe className="w-4 h-4 flex-shrink-0 text-[var(--nc-text-muted)]" />
                <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>Public Portal</span>
              </button>
            </nav>
          </div>
        </div>

        {/* Demo Switcher (only when demo_mode is explicitly enabled) */}
        {config.demo_mode && !collapsed && (
          <div className="mx-3 mb-2 p-2.5 rounded-[8px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border)]">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--nc-text-muted)] mb-1.5 flex items-center justify-between">
              <span>Demo Role</span>
              <span className="text-[var(--nc-text-primary)] font-semibold">{user?.role}</span>
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onSwitchDemoUser('customer')}
                className={`h-7 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                  user?.role === 'customer'
                    ? 'bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)] font-semibold'
                    : 'bg-[var(--nc-bg-secondary)] text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)]'
                }`}
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => onSwitchDemoUser('admin')}
                className={`h-7 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer ${
                  user?.role === 'admin'
                    ? 'bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)] font-semibold'
                    : 'bg-[var(--nc-bg-secondary)] text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)]'
                }`}
              >
                Admin
              </button>
            </div>
          </div>
        )}

        {/* Sidebar Collapse Toggle (Desktop) */}
        <div className="hidden lg:flex items-center justify-between px-3 py-2.5 border-t border-[var(--nc-border)] flex-shrink-0">
          {!collapsed && (
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--nc-text-muted)] truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--nc-success)] flex-shrink-0" />
              <span className="truncate">pve-dell-r640</span>
            </div>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`p-1.5 rounded-[6px] text-[var(--nc-text-muted)] hover:text-[var(--nc-text-primary)] hover:bg-[var(--nc-bg-hover)] transition-colors cursor-pointer ${
              collapsed ? 'mx-auto' : ''
            }`}
          >
            {collapsed ? (
              <ChevronsRight className="w-4 h-4" />
            ) : (
              <ChevronsLeft className="w-4 h-4" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
};
