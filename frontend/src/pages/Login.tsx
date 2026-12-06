import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Moon, Server, ShieldCheck, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSystemConfig } from '../context/SystemConfigContext';
import { useTheme } from '../design-system';
import { AlertBanner, Button, DemoBadge, Input } from '../components/ui';

interface LoginProps {
  onNavigate: (path: string) => void;
}

export const Login: React.FC<LoginProps> = ({ onNavigate }) => {
  const { login, loginWithOAuth, switchDemoUser } = useAuth();
  const { config } = useSystemConfig();
  const { resolvedTheme, toggleTheme } = useTheme();
  const showSocialLogin = config.auth.social_login;
  const showDemoAccess = config.demo_mode;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      onNavigate('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthLogin = async (provider: 'google' | 'github' | 'wordpress') => {
    setError(null);
    setLoading(true);
    try {
      await loginWithOAuth(provider);
      onNavigate('/dashboard');
    } catch (err: any) {
      setError(err?.message || `Failed to sign in with ${provider}`);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (role: 'customer' | 'admin') => {
    setError(null);
    setLoading(true);
    try {
      await switchDemoUser(role);
      onNavigate(role === 'admin' ? '/admin' : '/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Quick login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--nc-bg-app)] text-[var(--nc-text-primary)] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="fixed top-4 right-4">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
          className="h-9 w-9 inline-flex items-center justify-center rounded-[8px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] cursor-pointer"
        >
          {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-[8px] bg-[var(--nc-primary)] text-[var(--nc-primary-text)] font-bold text-[14px] tracking-tight mb-3">
          NV
        </div>
        <h1 className="text-[24px] leading-[32px] font-semibold text-[var(--nc-text-primary)] tracking-tight">
          Sign in to Nevatal Cloud
        </h1>
        <p className="mt-1 text-[12px] font-mono text-[var(--nc-text-muted)]">
          Infrastructure Control Plane · Proxmox VE
        </p>
        {config.demo_mode && (
          <div className="mt-3 flex justify-center">
            <DemoBadge />
          </div>
        )}
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div
          className="bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] py-6 px-5 rounded-[10px] sm:px-8 space-y-5"
          style={{ boxShadow: 'var(--nc-shadow-panel)' }}
        >
          {error && <AlertBanner tone="error">{error}</AlertBanner>}

          {showSocialLogin && (
            <>
              <div className="space-y-2">
                <Button
                  variant="secondary"
                  size="md"
                  className="w-full"
                  disabled={loading}
                  onClick={() => void handleOAuthLogin('google')}
                >
                  Continue with Google
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  className="w-full"
                  disabled={loading}
                  onClick={() => void handleOAuthLogin('github')}
                >
                  Continue with GitHub
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  className="w-full"
                  disabled={loading}
                  onClick={() => void handleOAuthLogin('wordpress')}
                >
                  Continue with WordPress
                </Button>
              </div>
              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-[var(--nc-border-subtle)]" />
                <span className="flex-shrink mx-3 text-[11px] uppercase font-mono tracking-wider text-[var(--nc-text-muted)]">
                  Or email
                </span>
                <div className="flex-grow border-t border-[var(--nc-border-subtle)]" />
              </div>
            </>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <Input
              label="Email Address"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              leftAddon={<Mail className="w-4 h-4" />}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              leftAddon={<Lock className="w-4 h-4" />}
              rightAddon={
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="p-1 text-[var(--nc-text-muted)] hover:text-[var(--nc-text-primary)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              className="w-full"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              {loading ? 'Authenticating...' : 'Sign In'}
            </Button>
          </form>

          {showDemoAccess && (
            <div className="pt-4 border-t border-[var(--nc-border-subtle)] space-y-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--nc-text-muted)] block text-center">
                Instant Demo Access
              </span>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={loading}
                  onClick={() => void handleQuickLogin('customer')}
                  leftIcon={<Server className="w-3.5 h-3.5" />}
                >
                  Customer
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={loading}
                  onClick={() => void handleQuickLogin('admin')}
                  leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
                >
                  Admin
                </Button>
              </div>
            </div>
          )}

          <div className="text-center pt-2 space-y-2.5 text-[12px]">
            <div>
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] cursor-pointer"
              >
                Don&apos;t have an account?{' '}
                <span className="font-semibold text-[var(--nc-primary)] hover:underline">
                  Create one
                </span>
              </button>
            </div>
            <div className="flex items-center justify-center gap-3 text-[11px] text-[var(--nc-text-muted)] font-mono">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="hover:text-[var(--nc-text-primary)] cursor-pointer"
              >
                ← Home
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => onNavigate('/docs')}
                className="hover:text-[var(--nc-text-primary)] cursor-pointer"
              >
                Documentation
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
