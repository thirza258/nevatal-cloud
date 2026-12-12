import React from 'react';
import { Check, Globe } from 'lucide-react';
import { LOCALES, useLocale } from '../../i18n';

interface LanguageSwitcherProps {
  /** "light" for the dark landing header, "muted" for the console header. */
  tone?: 'light' | 'muted';
  className?: string;
}

/** Compact language picker. Writes the choice to localStorage and the URL. */
export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ tone = 'light', className = '' }) => {
  const { locale, setLocale } = useLocale();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const current = LOCALES.find((l) => l.code === locale) || LOCALES[0];
  const buttonClass =
    tone === 'light'
      ? 'text-zinc-400 hover:text-white border-zinc-800 hover:border-zinc-700'
      : 'text-[var(--nc-text-secondary)] hover:text-[var(--nc-text-primary)] border-[var(--nc-border)] hover:border-[var(--nc-primary)]';
  const menuClass =
    tone === 'light'
      ? 'bg-zinc-900 border-zinc-800 text-zinc-300'
      : 'bg-[var(--nc-bg-elevated)] border-[var(--nc-border)] text-[var(--nc-text-primary)]';

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Select language: ${current.native}`}
        className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs transition-colors ${buttonClass}`}
      >
        <Globe className="w-3.5 h-3.5" />
        <span>{current.native}</span>
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute right-0 mt-1.5 min-w-[11rem] rounded-md border shadow-xl py-1 z-50 ${menuClass}`}
        >
          {LOCALES.map((l) => (
            <button
              key={l.code}
              role="menuitemradio"
              aria-checked={l.code === locale}
              onClick={() => {
                setLocale(l.code);
                setOpen(false);
              }}
              className="w-full flex items-center justify-between gap-2 px-3 py-1.5 text-xs text-left hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
            >
              <span>{l.native}</span>
              {l.code === locale && <Check className="w-3.5 h-3.5" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
