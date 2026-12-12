import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Search,
  Shield,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { SystemConfig, User } from '../../types';
import { useTheme } from '../../design-system';
import { DemoBadge } from '../ui/DemoBadge';
import { Button } from '../ui/Button';
import { Breadcrumbs } from './Breadcrumbs';
import { NotificationBell } from './NotificationBell';
import { getAdminNavGroups, getCustomerNavGroups } from './navigation';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useLocale } from '../../i18n';

interface HeaderProps {
  currentPath: string;
  user: User | null;
  config: SystemConfig;
  onOpenMobileMenu: () => void;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPath,
  user,
  config,
  onOpenMobileMenu,
  onNavigate,
  onLogout,
}) => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { tNav } = useLocale();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const searchableItems = useMemo(() => {
    const groups = [
      ...getCustomerNavGroups(config),
      ...(user?.role === 'admin' ? getAdminNavGroups(config) : []),
    ];
    const seen = new Set<string>();
    const list: { label: string; group: string; path: string }[] = [];
    for (const g of groups) {
      for (const item of g.items) {
        if (seen.has(item.path)) continue;
        seen.add(item.path);
        list.push({ label: item.label, group: g.label, path: item.path });
      }
    }
    return list;
  }, [config, user?.role]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return searchableItems.slice(0, 6);
    return searchableItems
      .filter(
        (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q) || i.path.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [searchableItems, searchQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setProfileOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const isAdminRoute = currentPath.startsWith('/admin');

  return (
    <header className="h-[60px] bg-[var(--nc-bg-surface)] border-b border-[var(--nc-border)] px-4 sm:px-6 flex items-center justify-between gap-3 flex-shrink-0">
      {/* Left: Mobile toggle + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-[6px] text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] hover:bg-[var(--nc-bg-hover)] cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>
        <Breadcrumbs currentPath={currentPath} onNavigate={onNavigate} />
      </div>

      {/* Right: Global Jump Search, Notifications, Theme, Quick Action, Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
        {/* Global Route & Resource Search */}
        <div ref={searchRef} className="relative hidden md:block w-56 lg:w-64">
          <Search
            className="w-3.5 h-3.5 text-[var(--nc-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Jump to service... (⌘K)"
            aria-label="Jump to service or route"
            className="w-full h-[34px] pl-8 pr-3 rounded-[6px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] text-[12px] text-[var(--nc-text-primary)] placeholder:text-[var(--nc-text-muted)] focus:outline-none focus:border-[var(--nc-primary)]"
          />

          {searchOpen && (
            <div
              className="absolute left-0 right-0 mt-1.5 rounded-[8px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] z-50 overflow-hidden"
              style={{ boxShadow: 'var(--nc-shadow-dropdown)' }}
            >
              {searchResults.length === 0 ? (
                <div className="px-3 py-4 text-center text-[12px] text-[var(--nc-text-muted)]">
                  No matching destinations
                </div>
              ) : (
                <div className="py-1 max-h-72 overflow-y-auto">
                  {searchResults.map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        onNavigate(item.path);
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-[var(--nc-bg-hover)] transition-colors cursor-pointer"
                    >
                      <span className="text-[13px] font-medium text-[var(--nc-text-primary)] truncate">
                        {tNav(item.label)}
                      </span>
                      <span className="text-[10px] font-mono uppercase text-[var(--nc-text-muted)] flex-shrink-0">
                        {tNav(item.group)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <DemoBadge compactOnMobile />

        <NotificationBell onNavigate={onNavigate} />

        <div className="hidden sm:block">
          <LanguageSwitcher tone="muted" />
        </div>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
          className="h-[34px] w-[34px] inline-flex items-center justify-center rounded-[6px] text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] hover:bg-[var(--nc-bg-hover)] border border-transparent hover:border-[var(--nc-border)] transition-colors cursor-pointer"
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        {/* Role-appropriate quick action */}
        {isAdminRoute ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigate('/admin/observability')}
            leftIcon={<Sparkles className="w-3.5 h-3.5 text-[var(--nc-primary)]" />}
            className="hidden sm:inline-flex"
          >
            Observability
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            onClick={() => onNavigate('/dashboard/instances/new')}
            leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
          >
            <span className="hidden sm:inline">New Instance</span>
          </Button>
        )}

        {/* User Profile Menu */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            className="h-[34px] pl-1.5 pr-2 rounded-[6px] flex items-center gap-2 border border-[var(--nc-border)] bg-[var(--nc-bg-secondary)] hover:bg-[var(--nc-bg-hover)] transition-colors cursor-pointer"
          >
            <div className="w-6 h-6 rounded-[5px] bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)] flex items-center justify-center font-mono text-[11px] font-semibold">
              {user?.display_name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <span className="hidden xl:inline text-[12px] font-medium text-[var(--nc-text-primary)] max-w-[120px] truncate">
              {user?.display_name}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--nc-text-muted)]" />
          </button>

          {profileOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-60 rounded-[8px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] z-50 overflow-hidden"
              style={{ boxShadow: 'var(--nc-shadow-dropdown)' }}
            >
              <div className="px-3.5 py-3 border-b border-[var(--nc-border-subtle)] bg-[var(--nc-bg-secondary)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[var(--nc-text-primary)] truncate">
                    {user?.display_name}
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-[var(--nc-selection-bg)] text-[var(--nc-selection-text)]">
                    {user?.role === 'admin' && <Shield className="w-2.5 h-2.5" />}
                    {user?.role}
                  </span>
                </div>
                <div className="text-[11px] font-mono text-[var(--nc-text-muted)] truncate mt-0.5">
                  {user?.email}
                </div>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    onNavigate('/dashboard/usage');
                  }}
                  className="w-full px-3.5 py-2 text-left text-[13px] text-[var(--nc-text-secondary)] hover:bg-[var(--nc-bg-hover)] hover:text-[var(--nc-text-primary)] cursor-pointer"
                >
                  Usage & Quotas
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    onNavigate('/docs');
                  }}
                  className="w-full px-3.5 py-2 text-left text-[13px] text-[var(--nc-text-secondary)] hover:bg-[var(--nc-bg-hover)] hover:text-[var(--nc-text-primary)] flex items-center gap-2 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Documentation</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    toggleTheme();
                  }}
                  className="w-full px-3.5 py-2 text-left text-[13px] text-[var(--nc-text-secondary)] hover:bg-[var(--nc-bg-hover)] hover:text-[var(--nc-text-primary)] flex items-center justify-between cursor-pointer"
                >
                  <span>Theme</span>
                  <span className="text-[11px] font-mono capitalize text-[var(--nc-text-muted)]">
                    {resolvedTheme}
                  </span>
                </button>
              </div>

              <div className="py-1 border-t border-[var(--nc-border-subtle)]">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="w-full px-3.5 py-2 text-left text-[13px] text-[var(--nc-danger)] hover:bg-[var(--nc-danger-bg)] flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
