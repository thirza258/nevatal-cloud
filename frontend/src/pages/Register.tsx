import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  Sun,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSystemConfig } from '../context/SystemConfigContext';
import { useTheme } from '../design-system';
import { AlertBanner, Button, Input } from '../components/ui';

interface RegisterProps {
  onNavigate: (path: string) => void;
}

export const Register: React.FC<RegisterProps> = ({ onNavigate }) => {
  const { register, loginWithOAuth } = useAuth();
  const { config } = useSystemConfig();
  const { resolvedTheme, toggleTheme } = useTheme();
  const showSocialLogin = config.auth?.social_login;
  const registrationEnabled = config.auth?.registration ?? true;
  const demoMode = config.demo_mode;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      await register(trimmedEmail, password);
      onNavigate('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Registration failed. Please check your input and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInstantSandbox = async () => {
    setError(null);
    setLoading(true);
    try {
      const rand = Math.random().toString(36).substring(2, 8);
      await register(`user_${rand}@cloud.nevatal.id`, `Nevatal_${rand}2026!`, `User ${rand}`);
      onNavigate('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Quick signup failed.');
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
          Create your Account
        </h1>
        <p className="mt-1 text-[12px] font-mono text-[var(--nc-text-muted)]">
          Self-Service Cloud Infrastructure · Instant Provisioning
        </p>
        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--nc-success-bg)] border border-[var(--nc-success-border)] text-[var(--nc-success)] text-[11px] font-medium">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Default allocation: 4 vCPU · 8 GB RAM · 100 GB SSD</span>
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div
          className="bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] py-6 px-5 rounded-[10px] sm:px-8 space-y-5"
          style={{ boxShadow: 'var(--nc-shadow-panel)' }}
        >
          {error && <AlertBanner tone="error">{error}</AlertBanner>}

          {!registrationEnabled ? (
            <div className="p-4 rounded-[8px] bg-[var(--nc-bg-secondary)] border border-[var(--nc-border)] text-center space-y-3">
              <p className="text-[13px] text-[var(--nc-text-secondary)]">
                Public registration is currently disabled by your administrator.
              </p>
              <Button
                variant="primary"
                size="md"
                className="w-full"
                onClick={() => onNavigate('/login')}
              >
                Go to Sign In
              </Button>
            </div>
          ) : (
            <>
              {showSocialLogin && (
                <>
                  <Button
                    variant="secondary"
                    size="md"
                    className="w-full"
                    disabled={loading}
                    onClick={() => void loginWithOAuth('google').then(() => onNavigate('/dashboard'))}
                  >
                    Continue with Google
                  </Button>
                  <div className="relative flex py-1 items-center">
                    <div className="flex-grow border-t border-[var(--nc-border-subtle)]" />
                    <span className="flex-shrink mx-3 text-[11px] uppercase font-mono tracking-wider text-[var(--nc-text-muted)]">
                      Or enter email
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
                  autoFocus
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
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  helperText={
                    password.length >= 8
                      ? 'Minimum 8 characters satisfied.'
                      : 'Minimum 8 characters required.'
                  }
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
                  {loading ? 'Creating Account...' : 'Create Account'}
                </Button>
              </form>

              {demoMode && (
                <div className="pt-3 border-t border-[var(--nc-border-subtle)]">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    disabled={loading}
                    onClick={() => void handleInstantSandbox()}
                    leftIcon={<Zap className="w-3.5 h-3.5 text-[var(--nc-warning)]" />}
                  >
                    1-Click Quick Start (Demo Account)
                  </Button>
                </div>
              )}
            </>
          )}

          <div className="text-center pt-2 space-y-2.5 text-[12px]">
            <div>
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] cursor-pointer"
              >
                Already have an account?{' '}
                <span className="font-semibold text-[var(--nc-primary)] hover:underline">
                  Sign In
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
