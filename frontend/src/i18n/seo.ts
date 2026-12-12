import { LOCALES, SITE_ORIGIN, type LandingCopy, type Locale } from './index';

/**
 * Applies localized SEO tags for the public landing page: title, description,
 * canonical URL, hreflang alternates (x-default = English), Open Graph and
 * Twitter fields. Each locale gets its own indexable URL (/id, /zh, /es, /hi).
 */
export function applyLandingSeo(locale: Locale, copy: LandingCopy): void {
  const path = locale === 'en' ? '/' : `/${locale}`;
  const url = `${SITE_ORIGIN}${path}`;
  const def = LOCALES.find((l) => l.code === locale) || LOCALES[0];

  document.title = copy.meta.title;
  setMeta('name', 'description', copy.meta.description);
  setMeta('property', 'og:title', copy.meta.title);
  setMeta('property', 'og:description', copy.meta.description);
  setMeta('property', 'og:url', url);
  setMeta('property', 'og:locale', def.ogLocale);
  setMeta('name', 'twitter:title', copy.meta.title);
  setMeta('name', 'twitter:description', copy.meta.description);

  setLink('canonical', url);

  for (const l of LOCALES) {
    const alt = `${SITE_ORIGIN}${l.prefix || '/'}`;
    setLink('alternate', alt, 'hreflang', l.htmlLang);
  }
  setLink('alternate', `${SITE_ORIGIN}/`, 'hreflang', 'x-default');
}

function setMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLink(rel: string, href: string, extraAttr?: string, extraValue?: string): void {
  const selector = extraAttr
    ? `link[rel="${rel}"][${extraAttr}="${extraValue}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    if (extraAttr && extraValue) el.setAttribute(extraAttr, extraValue);
    document.head.appendChild(el);
  }
  el.href = href;
}
