import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, XCircle, Loader2, ShieldCheck, Copy, Check, Search, BadgeCheck } from 'lucide-react';
import { claimCertificate, listCertifications, myCertificates, verifyCertificate } from '../../lib/academyApi';
import type { CertificateVerification, CertificationView, UserCertification } from '../../types/academy';

interface CertificatesPageProps {
  onNavigate: (path: string) => void;
}

export const CertificatesPage: React.FC<CertificatesPageProps> = ({ onNavigate }) => {
  const [tab, setTab] = useState<'certifications' | 'certificates' | 'verify'>('certifications');
  const [certifications, setCertifications] = useState<CertificationView[]>([]);
  const [certificates, setCertificates] = useState<UserCertification[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [code, setCode] = useState('');
  const [verification, setVerification] = useState<CertificateVerification | null>(null);
  const [copied, setCopied] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([listCertifications(), myCertificates()])
      .then(([certDefs, issued]) => {
        setCertifications((certDefs ?? []).map((cert) => ({
          ...cert,
          requirements: {
            ...cert.requirements,
            course_slugs: cert.requirements?.course_slugs ?? [],
            lab_slugs: cert.requirements?.lab_slugs ?? [],
            practical_course_slugs: cert.requirements?.practical_course_slugs ?? [],
          },
          evaluation: cert.evaluation ? {
            ...cert.evaluation,
            checks: cert.evaluation.checks ?? [],
            missing: cert.evaluation.missing ?? [],
          } : cert.evaluation,
        })));
        setCertificates(issued ?? []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load certifications'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const claim = async (cert: CertificationView) => {
    setBusy(cert.slug);
    try {
      await claimCertificate(cert.slug);
      setNotice(`${cert.name} certificate issued.`);
      load();
      setTab('certificates');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Claim failed');
    } finally {
      setBusy('');
    }
  };

  const verify = async (value?: string) => {
    const lookup = (value ?? code).trim();
    if (!lookup) return;
    setBusy('verify');
    try {
      setVerification(await verifyCertificate(lookup));
      setError('');
    } catch (err) {
      setVerification(null);
      setError(err instanceof Error ? err.message : 'Certificate not found');
    } finally {
      setBusy('');
    }
  };

  const copy = (value: string) => {
    navigator.clipboard?.writeText(value).then(() => {
      setCopied(value);
      setTimeout(() => setCopied(''), 1500);
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-zinc-500">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-white">Certifications & certificates</h1>
        <p className="mt-1 text-xs text-zinc-500">
          Professional certification requires practical examinations and verified laboratory work — not just course completion.
        </p>
      </div>

      <div className="flex gap-1 border-b border-zinc-800">
        {(
          [
            { id: 'certifications', label: 'Certification paths' },
            { id: 'certificates', label: `My certificates (${certificates.filter((cert) => cert.status === 'issued').length})` },
            { id: 'verify', label: 'Verify a certificate' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`px-3 py-2 text-[11px] ${tab === item.id ? 'border-b-2 border-cyan-400 text-cyan-300' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-[11px] text-rose-300">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-[11px] text-emerald-300">{notice}</div>}

      {tab === 'certifications' && (
        <div className="grid gap-3 lg:grid-cols-2">
          {certifications.map((cert) => {
            const issued = cert.certificate?.status === 'issued';
            return (
              <div key={cert.id} className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg border ${issued ? 'border-amber-500/30 bg-amber-500/10 text-amber-300' : 'border-zinc-800 bg-zinc-950 text-zinc-500'}`}>
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-zinc-500">Level {cert.level}</p>
                      <h2 className="text-sm font-semibold text-white">{cert.name}</h2>
                      <p className="mt-0.5 text-[11px] text-zinc-500">{cert.description}</p>
                    </div>
                  </div>
                  {issued && <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] text-emerald-300">issued</span>}
                </div>

                <div className="mt-3">
                  <div className="flex items-center justify-between text-[10px] text-zinc-500">
                    <span>{cert.evaluation.completed}/{cert.evaluation.total} requirements met</span>
                    <span>{cert.evaluation.progress.toFixed(0)}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div className={`h-full rounded-full ${cert.evaluation.eligible ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-400 to-blue-500'}`} style={{ width: `${cert.evaluation.progress}%` }} />
                  </div>
                </div>

                <div className="mt-3 space-y-1">
                  {cert.evaluation.checks.slice(0, 6).map((check, index) => (
                    <div key={`${check.kind}-${check.target}-${index}`} className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="flex min-w-0 items-center gap-1.5">
                        {check.met ? <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-400" /> : <XCircle className="w-3 h-3 shrink-0 text-zinc-600" />}
                        <span className="truncate text-zinc-400">{check.kind}: {check.label}</span>
                      </span>
                      <span className="shrink-0 text-zinc-600">{check.met ? 'met' : check.detail || 'missing'}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <button onClick={() => onNavigate('/dashboard/academy/courses')} className="text-[10px] text-cyan-400 hover:text-cyan-300">
                    Continue required courses
                  </button>
                  {issued ? (
                    <span className="font-mono text-[10px] text-amber-300">{cert.certificate?.certificate_number}</span>
                  ) : (
                    <button
                      onClick={() => claim(cert)}
                      disabled={!cert.evaluation.eligible || busy === cert.slug}
                      className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-2.5 py-1.5 text-[10px] font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-40"
                    >
                      {busy === cert.slug ? <Loader2 className="w-3 h-3 animate-spin" /> : <BadgeCheck className="w-3 h-3" />} Claim certificate
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'certificates' && (
        <div className="space-y-3">
          {certificates.length === 0 && (
            <div className="rounded-xl border border-dashed border-zinc-800 p-10 text-center text-xs text-zinc-500">
              No certificates issued yet. Complete the practical requirements of a certification path to claim one.
            </div>
          )}
          {certificates.map((cert) => (
            <div key={cert.id} className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-300">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white">{cert.certification?.name ?? 'Certification'}</h2>
                    <p className="mt-0.5 font-mono text-[10px] text-zinc-500">{cert.certificate_number}</p>
                    <p className="text-[10px] text-zinc-600">Issued {new Date(cert.issued_at).toLocaleDateString()} · {cert.status}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => copy(cert.verification_code)}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2 py-1.5 text-[10px] text-zinc-300"
                  >
                    {copied === cert.verification_code ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />} Copy verification code
                  </button>
                  <button
                    onClick={() => {
                      setCode(cert.verification_code);
                      setTab('verify');
                      verify(cert.verification_code);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2 py-1.5 text-[10px] text-zinc-300"
                  >
                    <Search className="w-3 h-3" /> Verify
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'verify' && (
        <div className="max-w-xl space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="Certificate number or verification code"
              className="flex-1 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-[11px] text-zinc-200 outline-none focus:border-cyan-500/40"
            />
            <button
              onClick={() => verify()}
              disabled={busy === 'verify'}
              className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-2 text-[11px] font-semibold text-zinc-950 disabled:opacity-40"
            >
              {busy === 'verify' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />} Verify
            </button>
          </div>
          {verification && (
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
              <div className="flex items-center gap-2 text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                <p className="text-xs font-semibold">Certificate valid — {verification.status}</p>
              </div>
              <div className="mt-2 space-y-1 text-[11px] text-zinc-400">
                <p>Holder: <span className="text-zinc-200">{verification.holder_name}</span></p>
                <p>Certification: <span className="text-zinc-200">{verification.certification.name}</span></p>
                <p>Number: <span className="font-mono text-zinc-200">{verification.certificate_number}</span></p>
                <p>Issued: {new Date(verification.issued_at).toLocaleDateString()}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};