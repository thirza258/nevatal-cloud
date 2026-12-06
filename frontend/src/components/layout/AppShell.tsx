import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSystemConfig } from '../../context/SystemConfigContext';
import { useToast } from '../ui/Toast';
import { AIAssistantWidget } from '../ai/AIAssistantWidget';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { PageContainer } from './PageContainer';

interface AppShellProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

const SIDEBAR_COLLAPSED_KEY = 'nevatal_sidebar_collapsed';

export const AppShell: React.FC<AppShellProps> = ({ currentPath, onNavigate, children }) => {
  const { user, logout, switchDemoUser } = useAuth();
  const { config } = useSystemConfig();
  const { notify } = useToast();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [workspaceMode, setWorkspaceMode] = useState<'customer' | 'admin'>(() =>
    currentPath.startsWith('/admin') || currentPath.startsWith('/dashboard/admin')
      ? 'admin'
      : 'customer'
  );

  // Sync workspace mode with route changes and user role
  useEffect(() => {
    if (user?.role !== 'admin') {
      setWorkspaceMode('customer');
      return;
    }
    if (currentPath.startsWith('/admin') || currentPath.startsWith('/dashboard/admin')) {
      setWorkspaceMode('admin');
    } else if (
      currentPath.startsWith('/dashboard') &&
      !currentPath.startsWith('/dashboard/ai') &&
      !currentPath.startsWith('/dashboard/integrations/mcp')
    ) {
      setWorkspaceMode('customer');
    }
  }, [currentPath, user?.role]);

  const toggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleSwitchDemoUser = (role: 'admin' | 'customer') => {
    switchDemoUser(role)
      .then(() => {
        onNavigate(role === 'admin' ? '/admin' : '/dashboard');
      })
      .catch((err) => {
        notify({
          tone: 'error',
          title: 'Role switch failed',
          message: err?.message || 'Unable to switch demo role.',
        });
      });
  };

  return (
    <div className="flex h-screen bg-[var(--nc-bg-app)] text-[var(--nc-text-primary)] overflow-hidden">
      <Sidebar
        currentPath={currentPath}
        user={user}
        config={config}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        workspaceMode={workspaceMode}
        onChangeWorkspaceMode={setWorkspaceMode}
        onToggleCollapse={toggleCollapse}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigate={onNavigate}
        onSwitchDemoUser={handleSwitchDemoUser}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[var(--nc-bg-app)]">
        <Header
          currentPath={currentPath}
          user={user}
          config={config}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={onNavigate}
          onLogout={logout}
        />

        <PageContainer>{children}</PageContainer>
      </div>

      <AIAssistantWidget currentPath={currentPath} onNavigate={onNavigate} />
    </div>
  );
};
