import {
  Activity,
  Award,
  Bot,
  Code,
  Container,
  Cpu,
  Database,
  Disc,
  FileText,
  Gamepad2,
  Globe,
  GraduationCap,
  HardDrive,
  Key,
  Layers,
  LayoutDashboard,
  MessageSquareCode,
  Network,
  PieChart,
  PlusCircle,
  RefreshCw,
  Server,
  Shield,
  Smartphone,
  Sparkles,
  Terminal,
  Users,
  Workflow,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { SystemConfig } from '../../types';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  matchPrefixes?: string[];
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export function getCustomerNavGroups(config: SystemConfig): NavGroup[] {
  return [
    {
      id: 'overview',
      label: 'OVERVIEW',
      items: [{ label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard }],
    },
    {
      id: 'academy',
      label: 'ACADEMY',
      items: [
        {
          label: 'Academy',
          path: '/dashboard/academy',
          icon: GraduationCap,
          matchPrefixes: [
            '/dashboard/academy/courses',
            '/dashboard/academy/learning-paths',
            '/dashboard/academy/learn',
          ],
        },
        {
          label: 'My Labs',
          path: '/dashboard/academy/environments',
          icon: Terminal,
          matchPrefixes: ['/dashboard/academy/labs'],
        },
        { label: 'Certifications', path: '/dashboard/academy/certificates', icon: Award },
        { label: 'AI Tutor', path: '/dashboard/academy/tutor', icon: Sparkles },
      ],
    },
    {
      id: 'compute',
      label: 'COMPUTE',
      items: [
        {
          label: 'Instances',
          path: '/dashboard/instances',
          icon: Server,
          matchPrefixes: ['/dashboard/jobs'],
        },
        { label: 'Create Instance', path: '/dashboard/instances/new', icon: PlusCircle },
        { label: 'SSH Keys', path: '/dashboard/ssh-keys', icon: Key },
        { label: 'Cloud Resources', path: '/dashboard/resources', icon: Zap },
      ],
    },
    {
      id: 'platform',
      label: 'PLATFORM SERVICES',
      items: [
        { label: 'Applications', path: '/dashboard/apps', icon: Globe },
        ...(config.domains.enabled
          ? [{ label: 'Domains', path: '/dashboard/domains', icon: Globe }]
          : []),
        { label: 'Networking', path: '/dashboard/networking', icon: Network },
        { label: 'Load Balancers', path: '/dashboard/load-balancers', icon: Cpu },
        { label: 'Object Storage', path: '/dashboard/storage', icon: Database },
        { label: 'Automations (n8n)', path: '/dashboard/automation', icon: Workflow },
        { label: 'Game Servers', path: '/dashboard/game-servers', icon: Gamepad2 },
        { label: 'Android Cloud', path: '/dashboard/android', icon: Smartphone },
        { label: 'Operations', path: '/dashboard/operations', icon: Activity },
        { label: 'Observability', path: '/dashboard/observability', icon: Activity },
        { label: 'Developer', path: '/dashboard/developer', icon: Terminal },
      ],
    },
    {
      id: 'ai',
      label: 'AI & AUTOMATION',
      items: [
        {
          label: 'AI Cloud Agent',
          path: '/dashboard/ai',
          icon: Sparkles,
          matchPrefixes: ['/dashboard/ai/'],
        },
        { label: 'AI Assistant', path: '/dashboard/ai-assistant', icon: MessageSquareCode },
        { label: 'AI Agents', path: '/dashboard/ai-agents', icon: Bot },
        { label: 'MCP Integrations', path: '/dashboard/integrations/mcp', icon: Code },
      ],
    },
    {
      id: 'account',
      label: 'ACCOUNT',
      items: [
        { label: 'Usage & Quotas', path: '/dashboard/usage', icon: PieChart },
        { label: 'Activity Log', path: '/dashboard/activity', icon: FileText },
      ],
    },
  ];
}

export function getAdminNavGroups(config: SystemConfig): NavGroup[] {
  return [
    {
      id: 'admin-overview',
      label: 'OVERVIEW',
      items: [
        { label: 'Admin Dashboard', path: '/admin', icon: Shield },
        {
          label: 'Academy Admin',
          path: '/admin/academy',
          icon: GraduationCap,
          matchPrefixes: ['/admin/academy/'],
        },
        {
          label: 'Observability',
          path: '/admin/observability',
          icon: Activity,
          matchPrefixes: ['/admin/observability/', '/dashboard/admin/observability'],
        },
      ],
    },
    {
      id: 'admin-infrastructure',
      label: 'INFRASTRUCTURE',
      items: [
        { label: 'Instances', path: '/admin/instances', icon: Server },
        { label: 'Nodes', path: '/admin/nodes', icon: Cpu },
        { label: 'Docker Viewer', path: '/admin/docker', icon: Container },
        { label: 'OS Templates', path: '/admin/templates', icon: Layers },
        { label: 'OS ISOs & Media', path: '/admin/isos', icon: Disc },
        { label: 'Resource Plans', path: '/admin/plans', icon: HardDrive },
        { label: 'Android Images', path: '/admin/android/images', icon: Smartphone },
      ],
    },
    {
      id: 'admin-governance',
      label: 'GOVERNANCE',
      items: [
        { label: 'Users & Quotas', path: '/admin/users', icon: Users },
        ...(config.domains.enabled
          ? [{ label: 'Domains', path: '/admin/domains', icon: Globe }]
          : []),
      ],
    },
    {
      id: 'admin-operations',
      label: 'OPERATIONS',
      items: [
        { label: 'Job Queue', path: '/admin/jobs', icon: RefreshCw },
        { label: 'Audit Logs', path: '/admin/audit-logs', icon: FileText },
      ],
    },
    {
      id: 'admin-ai',
      label: 'AI OPERATIONS',
      items: [
        {
          label: 'AI Cloud Agent',
          path: '/dashboard/ai',
          icon: Sparkles,
          matchPrefixes: ['/dashboard/ai/'],
        },
        { label: 'MCP Integrations', path: '/dashboard/integrations/mcp', icon: Code },
      ],
    },
  ];
}

export interface BreadcrumbSegment {
  label: string;
  path?: string;
}

const ROUTE_BREADCRUMBS: Record<string, BreadcrumbSegment[]> = {
  '/dashboard': [{ label: 'Overview', path: '/dashboard' }, { label: 'Dashboard' }],
  '/dashboard/instances': [{ label: 'Compute', path: '/dashboard/instances' }, { label: 'Instances' }],
  '/dashboard/instances/new': [
    { label: 'Compute', path: '/dashboard/instances' },
    { label: 'Instances', path: '/dashboard/instances' },
    { label: 'Create Instance' },
  ],
  '/dashboard/jobs': [
    { label: 'Compute', path: '/dashboard/instances' },
    { label: 'Provisioning Job' },
  ],
  '/dashboard/ssh-keys': [{ label: 'Compute', path: '/dashboard/instances' }, { label: 'SSH Keys' }],
  '/dashboard/resources': [{ label: 'Compute', path: '/dashboard/instances' }, { label: 'Cloud Resources' }],
  '/dashboard/academy': [{ label: 'Academy' }],
  '/dashboard/academy/courses': [{ label: 'Academy', path: '/dashboard/academy' }, { label: 'Courses' }],
  '/dashboard/academy/learning-paths': [{ label: 'Academy', path: '/dashboard/academy' }, { label: 'Learning Paths' }],
  '/dashboard/academy/environments': [{ label: 'Academy', path: '/dashboard/academy' }, { label: 'My Labs' }],
  '/dashboard/academy/certificates': [{ label: 'Academy', path: '/dashboard/academy' }, { label: 'Certifications' }],
  '/dashboard/academy/tutor': [{ label: 'Academy', path: '/dashboard/academy' }, { label: 'AI Tutor' }],
  '/dashboard/apps': [{ label: 'Platform Services' }, { label: 'Applications' }],
  '/dashboard/apps/new': [
    { label: 'Platform Services' },
    { label: 'Applications', path: '/dashboard/apps' },
    { label: 'Deploy App' },
  ],
  '/dashboard/domains': [{ label: 'Platform Services' }, { label: 'Domains' }],
  '/dashboard/networking': [{ label: 'Platform Services' }, { label: 'Networking' }],
  '/dashboard/load-balancers': [{ label: 'Platform Services' }, { label: 'Load Balancers' }],
  '/dashboard/storage': [{ label: 'Platform Services' }, { label: 'Object Storage' }],
  '/dashboard/storage/files': [
    { label: 'Platform Services' },
    { label: 'Object Storage', path: '/dashboard/storage' },
    { label: 'File Manager' },
  ],
  '/dashboard/storage/access-keys': [
    { label: 'Platform Services' },
    { label: 'Object Storage', path: '/dashboard/storage' },
    { label: 'Access Keys' },
  ],
  '/dashboard/automation': [{ label: 'Platform Services' }, { label: 'Automations (n8n)' }],
  '/dashboard/automation/new': [
    { label: 'Platform Services' },
    { label: 'Automations', path: '/dashboard/automation' },
    { label: 'New Workflow' },
  ],
  '/dashboard/game-servers': [{ label: 'Platform Services' }, { label: 'Game Servers' }],
  '/dashboard/game-servers/new': [
    { label: 'Platform Services' },
    { label: 'Game Servers', path: '/dashboard/game-servers' },
    { label: 'Deploy Server' },
  ],
  '/dashboard/android': [{ label: 'Platform Services' }, { label: 'Android Cloud' }],
  '/dashboard/android/create': [
    { label: 'Platform Services' },
    { label: 'Android Cloud', path: '/dashboard/android' },
    { label: 'Create Device' },
  ],
  '/dashboard/operations': [{ label: 'Platform Services' }, { label: 'Operations' }],
  '/dashboard/observability': [{ label: 'Platform Services' }, { label: 'Observability' }],
  '/dashboard/developer': [{ label: 'Platform Services' }, { label: 'Developer' }],
  '/dashboard/ai': [{ label: 'AI & Automation' }, { label: 'AI Cloud Agent' }],
  '/dashboard/ai-assistant': [{ label: 'AI & Automation' }, { label: 'AI Assistant' }],
  '/dashboard/ai-agents': [{ label: 'AI & Automation' }, { label: 'AI Agents' }],
  '/dashboard/ai-agents/new': [
    { label: 'AI & Automation' },
    { label: 'AI Agents', path: '/dashboard/ai-agents' },
    { label: 'New Agent' },
  ],
  '/dashboard/integrations/mcp': [{ label: 'AI & Automation' }, { label: 'MCP Integrations' }],
  '/dashboard/usage': [{ label: 'Account' }, { label: 'Usage & Quotas' }],
  '/dashboard/activity': [{ label: 'Account' }, { label: 'Activity Log' }],
  '/admin': [{ label: 'Admin', path: '/admin' }, { label: 'Admin Dashboard' }],
  '/admin/academy': [{ label: 'Admin', path: '/admin' }, { label: 'Academy Administration' }],
  '/admin/observability': [{ label: 'Admin', path: '/admin' }, { label: 'Observability' }],
  '/admin/users': [{ label: 'Admin', path: '/admin' }, { label: 'Users & Quotas' }],
  '/admin/instances': [{ label: 'Admin', path: '/admin' }, { label: 'All Instances' }],
  '/admin/nodes': [{ label: 'Admin', path: '/admin' }, { label: 'Nodes' }],
  '/admin/docker': [{ label: 'Admin', path: '/admin' }, { label: 'Docker Viewer' }],
  '/admin/domains': [{ label: 'Admin', path: '/admin' }, { label: 'Domains' }],
  '/admin/jobs': [{ label: 'Admin', path: '/admin' }, { label: 'Job Queue' }],
  '/admin/isos': [{ label: 'Admin', path: '/admin' }, { label: 'OS ISOs & Media' }],
  '/admin/templates': [{ label: 'Admin', path: '/admin' }, { label: 'OS Templates' }],
  '/admin/plans': [{ label: 'Admin', path: '/admin' }, { label: 'Resource Plans' }],
  '/admin/android/images': [{ label: 'Admin', path: '/admin' }, { label: 'Android Images' }],
  '/admin/audit-logs': [{ label: 'Admin', path: '/admin' }, { label: 'Audit Logs' }],
};

export function getBreadcrumbs(currentPath: string): BreadcrumbSegment[] {
  if (ROUTE_BREADCRUMBS[currentPath]) return ROUTE_BREADCRUMBS[currentPath];
  if (currentPath.startsWith('/dashboard/ai')) return ROUTE_BREADCRUMBS['/dashboard/ai'];
  if (currentPath.startsWith('/dashboard/android/')) {
    return [
      { label: 'Platform Services' },
      { label: 'Android Cloud', path: '/dashboard/android' },
      { label: 'Instance Details' },
    ];
  }
  if (
    currentPath.startsWith('/admin/observability') ||
    currentPath.startsWith('/dashboard/admin/observability')
  ) {
    return ROUTE_BREADCRUMBS['/admin/observability'];
  }
  const tail = currentPath.split('/').filter(Boolean).pop() || 'Dashboard';
  return [
    { label: currentPath.startsWith('/admin') ? 'Admin' : 'Console', path: currentPath.startsWith('/admin') ? '/admin' : '/dashboard' },
    { label: tail.replace(/-/g, ' ') },
  ];
}

export function isNavItemActive(currentPath: string, item: NavItem): boolean {
  if (currentPath === item.path) return true;
  if (item.path === '/dashboard' || item.path === '/admin') return false;
  if (item.path === '/dashboard/instances') {
    // Only match /dashboard/instances or /dashboard/jobs, NOT /dashboard/instances/new
    return (
      currentPath === '/dashboard/instances' ||
      (item.matchPrefixes?.some((p) => currentPath.startsWith(p)) ?? false)
    );
  }
  if (item.matchPrefixes?.some((p) => currentPath.startsWith(p))) return true;
  return false;
}
