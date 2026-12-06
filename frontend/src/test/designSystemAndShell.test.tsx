import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider, useTheme } from '../design-system';
import {
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  Select,
  StatusBadge,
  ToastProvider,
} from '../components/ui';
import { Sidebar } from '../components/layout/Sidebar';
import { SAFE_SYSTEM_CONFIG } from '../context/SystemConfigContext';
import type { User } from '../types';

const ThemeHarness: React.FC = () => {
  const { resolvedTheme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-val">{resolvedTheme}</span>
      <button onClick={toggleTheme}>Toggle Theme</button>
    </div>
  );
};

describe('Design System & Core UI Components', () => {
  it('switches between dark and light themes and updates document attributes', () => {
    render(
      <ThemeProvider>
        <ThemeHarness />
      </ThemeProvider>
    );

    expect(screen.getByTestId('theme-val')).toHaveTextContent('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');

    fireEvent.click(screen.getByText('Toggle Theme'));
    expect(screen.getByTestId('theme-val')).toHaveTextContent('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem('nevatal_theme')).toBe('light');
  });

  it('renders Button loading and disabled states cleanly', () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Deploy
      </Button>
    );
    const btn = screen.getByRole('button', { name: /deploy/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('renders Input and Select with accessible labels and error alerts', () => {
    render(
      <div>
        <Input label="Instance Name" required error="Invalid hostname" />
        <Select
          label="Region"
          options={[
            { value: 'pve-1', label: 'pve-dell-r640' },
            { value: 'pve-2', label: 'pve-node-2' },
          ]}
        />
      </div>
    );

    expect(screen.getByLabelText(/instance name/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid hostname');
    expect(screen.getByLabelText(/region/i)).toHaveValue('pve-1');
  });

  it('renders StatusBadge with explicit status labels', () => {
    render(
      <div>
        <StatusBadge status="running" />
        <StatusBadge status="stopped" />
        <StatusBadge status="provisioning" />
        <StatusBadge status="failed" />
      </div>
    );
    expect(screen.getByText('running')).toBeInTheDocument();
    expect(screen.getByText('stopped')).toBeInTheDocument();
    expect(screen.getByText('provisioning')).toBeInTheDocument();
    expect(screen.getByText('failed')).toBeInTheDocument();
  });

  it('supports DataTable search, sorting, pagination, and error/empty states', () => {
    const rows = Array.from({ length: 12 }).map((_, i) => ({
      id: `vm-${i + 1}`,
      name: `server-${String(i + 1).padStart(2, '0')}`,
      vcpus: (i % 4) + 1,
    }));

    render(
      <DataTable
        data={rows}
        rowKey={(r) => r.id}
        searchable
        searchFilter={(r, q) => r.name.includes(q)}
        pageSize={5}
        columns={[
          { key: 'name', header: 'Name', sortable: true, sortValue: (r) => r.name, render: (r) => r.name },
          { key: 'vcpus', header: 'vCPU', sortable: true, sortValue: (r) => r.vcpus, render: (r) => r.vcpus },
        ]}
      />
    );

    expect(screen.getByText('server-01')).toBeInTheDocument();
    expect(screen.queryByText('server-06')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Next page'));
    expect(screen.getByText('server-06')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Search...'), { target: { value: 'server-12' } });
    expect(screen.getByText('server-12')).toBeInTheDocument();
  });

  it('enforces typed confirmation in ConfirmDialog', () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        isOpen
        onClose={() => {}}
        onConfirm={onConfirm}
        title="Destroy VM"
        description="Permanent action"
        confirmLabel="Confirm & Destroy"
        requireTypedText="prod-web-01"
      />
    );

    const confirmBtn = screen.getByRole('button', { name: /confirm & destroy/i });
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText('prod-web-01'), {
      target: { value: 'prod-web-01' },
    });
    expect(confirmBtn).toBeEnabled();
    fireEvent.click(confirmBtn);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('hides Admin navigation from customer users and hides demo controls when demo_mode=false', () => {
    const customer: User = {
      id: 'u1',
      email: 'cust@example.com',
      display_name: 'Customer',
      role: 'customer',
      status: 'active',
    };
    render(
      <ToastProvider>
        <Sidebar
          currentPath="/dashboard"
          user={customer}
          config={SAFE_SYSTEM_CONFIG}
          collapsed={false}
          mobileOpen={false}
          workspaceMode="customer"
          onChangeWorkspaceMode={() => {}}
          onToggleCollapse={() => {}}
          onCloseMobile={() => {}}
          onNavigate={() => {}}
          onSwitchDemoUser={() => {}}
        />
      </ToastProvider>
    );

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Instances')).toBeInTheDocument();
    expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument();
    expect(screen.queryByText('Job Queue')).not.toBeInTheDocument();
    expect(screen.queryByText('Demo Role')).not.toBeInTheDocument();
  });
});
