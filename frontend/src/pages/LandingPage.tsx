import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSystemConfig } from '../context/SystemConfigContext';
import { useLocale } from '../i18n';
import { applyLandingSeo } from '../i18n/seo';
import { LanguageSwitcher } from '../components/layout/LanguageSwitcher';
import { R640Chassis, type R640Variant } from '../components/landing/R640Chassis';
import {
  Server,
  Zap,
  Gamepad2,
  Smartphone,
  Cpu,
  Layers,
  Terminal,
  Shield,
  Workflow,
  Database,
  Sparkles,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  ChevronDown,
  BookOpen,
  Code,
  Activity,
  HardDrive,
  Globe,
  PlusCircle,
  Radio,
} from 'lucide-react';

interface LandingPageProps {
  onNavigate: (path: string, param?: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const { config } = useSystemConfig();
  const { copy, locale } = useLocale();
  const telemetry = config.telemetry;
  const [activeTab, setActiveTab] = useState<'compute' | 'game' | 'android' | 'ai'>('compute');
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [chassisView, setChassisView] = useState<R640Variant>('blueprint');

  const copyCurl = () => {
    navigator.clipboard.writeText('curl -s https://cloud.nevatal.id/api/v1/health');
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  // Keep <title>, description, canonical, hreflang and Open Graph in sync.
  useEffect(() => {
    applyLandingSeo(locale, copy);
  }, [locale, copy]);

  const faqs = copy.faq.items;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-zinc-800 selection:text-white">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 bg-zinc-950/85 backdrop-blur-md border-b border-zinc-800/80 px-4 sm:px-8 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          {/* Brand Logo */}
          <div
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 cursor-pointer select-none"
          >
            <div className="w-6 h-6 rounded bg-zinc-100 flex items-center justify-center text-zinc-950 font-bold text-xs tracking-tighter">
              NV
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm tracking-tight text-white">Nevatal</span>
              <span className="text-[10px] font-mono text-zinc-400 px-1 py-0.2 rounded bg-zinc-900 border border-zinc-800">
                cloud
              </span>
            </div>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-5 text-xs text-zinc-400">
            <a href="#compute" className="hover:text-zinc-100 transition-colors">{copy.nav.compute}</a>
            <a href="#games" className="hover:text-zinc-100 transition-colors">{copy.nav.gameServers}</a>
            <a href="#android" className="hover:text-zinc-100 transition-colors">{copy.nav.android}</a>
            <button
              onClick={() => onNavigate('/docs')}
              className="text-zinc-300 hover:text-white flex items-center gap-1 transition-colors"
            >
              <BookOpen className="w-3 h-3" />
              <span>{copy.nav.docs}</span>
            </button>
          </nav>
        </div>

        {/* Right CTA / Auth Status */}
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-md bg-emerald-950/40 border border-emerald-800/60 text-[11px] font-mono text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{copy.nav.freeBadge}</span>
          </div>

          <LanguageSwitcher />

          {user ? (
            <button
              onClick={() => onNavigate('/dashboard')}
              className="flex items-center gap-1.5 text-xs font-medium px-3.5 py-1.5 rounded-md bg-white text-zinc-950 hover:bg-zinc-200 transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{copy.nav.console}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('/login')}
                className="text-xs text-zinc-400 hover:text-white px-2.5 py-1.5 transition-colors"
              >
                {copy.nav.signIn}
              </button>
              <button
                onClick={() => onNavigate('/register')}
                className="text-xs font-medium px-3.5 py-1.5 rounded-md bg-white text-zinc-950 hover:bg-zinc-200 transition-colors"
              >
                {copy.nav.getStarted}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-16 sm:pt-24 pb-16 px-4 sm:px-8 border-b border-zinc-850 overflow-hidden">

        <div className="max-w-5xl mx-auto text-center space-y-6 relative z-10">
          {/* Hardware & Engine Eyebrow */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-800/60 text-[11px] font-mono text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold text-emerald-300">{copy.hero.badgeFree}</span>
            <span className="text-emerald-700">·</span>
            <span>{copy.hero.badgeNoCard}</span>
            <span className="text-emerald-700">·</span>
            <span>{copy.hero.badgeStack}</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white max-w-4xl mx-auto leading-[1.12]">
            {copy.hero.headline1}
            <span className="block text-zinc-400 font-normal">{copy.hero.headline2}</span>
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            {copy.hero.subtitle}
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onNavigate(user ? '/dashboard/instances/new' : '/register')}
              className="flex items-center gap-2 text-xs sm:text-sm font-medium px-5 py-2.5 rounded-md bg-white text-zinc-950 hover:bg-zinc-200 transition-colors shadow-sm"
            >
              <span>{copy.hero.ctaDeploy}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('/docs')}
              className="flex items-center gap-2 text-xs sm:text-sm font-medium px-4 py-2.5 rounded-md bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>{copy.hero.ctaDocs}</span>
            </button>
          </div>

          <div className="text-xs text-zinc-400 font-mono">
            {copy.hero.freeNotePrefix}{' '}
            <span className="text-emerald-400 font-semibold">{copy.hero.freeHighlight}</span>{' '}
            {copy.hero.freeNoteSuffix}
          </div>

          {/* Curl Command Pill */}
          <div className="pt-2 flex items-center justify-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-zinc-900/80 border border-zinc-800 font-mono text-[11px] text-zinc-400">
              <span className="text-zinc-400">$</span>
              <span className="text-zinc-200">curl -s https://cloud.nevatal.id/api/v1/health</span>
              <button
                onClick={copyCurl}
                className="ml-1 text-zinc-400 hover:text-white transition-colors"
                title="Copy to clipboard"
              >
                {copiedCurl ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Dell PowerEdge R640 Hardware Blueprint Showcase */}
        <div className="max-w-5xl mx-auto mt-12 rounded-xl border border-zinc-800 bg-zinc-950/90 overflow-hidden shadow-2xl relative z-10">
          {/* Blueprint Chassis Header Bar */}
          <div className="flex flex-wrap items-center justify-between px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-white font-mono tracking-tight">
                DELL POWEREDGE R640
              </span>
              <span className="text-zinc-600 font-mono">·</span>
              <span className="text-[11px] font-mono text-zinc-400">
                1U RACK SERVER · FRONT PANEL · 10 × 2.5″ BAYS
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div
                role="radiogroup"
                aria-label="Chassis drawing style"
                className="flex items-center gap-0.5 bg-zinc-950 p-0.5 rounded border border-zinc-800 text-[10px] font-mono"
              >
                {([
                  ['blueprint', 'Blueprint'],
                  ['front', 'Front panel'],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    role="radio"
                    aria-checked={chassisView === value}
                    onClick={() => setChassisView(value)}
                    className={`px-2 py-0.5 rounded transition-colors ${
                      chassisView === value ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 pl-2 border-l border-zinc-800">
                <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">2x Xeon Gold</span>
                <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">10x NVMe U.2</span>
                <span className="px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-300">Proxmox VE 8</span>
              </div>
            </div>
          </div>

          {/* Chassis drawing stage (vector, drawn from Dell's R640 front-view reference) */}
          <div className="relative px-4 sm:px-8 py-6 sm:py-8 flex flex-col items-center justify-center bg-zinc-950 bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:20px_20px]">
            <R640Chassis variant={chassisView} className="w-full" />

            {/* Chassis Technical Callout Grid */}
            <div className="w-full grid grid-cols-2 md:grid-cols-4 gap-2.5 mt-6 pt-5 border-t border-zinc-850/80 font-mono text-[11px]">
              <div className="p-2.5 rounded-lg bg-zinc-900/50 border border-zinc-800/80">
                <div className="flex items-center gap-1.5 text-zinc-400 text-[10px] uppercase tracking-wider mb-0.5">
                  <Server className="w-3 h-3 text-zinc-400" />
                  <span>Chassis Form</span>
                </div>
                <div className="text-xs font-semibold text-white font-mono">1U Ultra-Dense Rack</div>
                <div className="text-[10px] text-zinc-400 mt-0.5">Dual Hot-Swap PSUs</div>
              </div>

              <div className="p-2.5 rounded-lg bg-zinc-900/50 border border-zinc-800/80">
                <div className="flex items-center gap-1.5 text-zinc-400 text-[10px] uppercase tracking-wider mb-0.5">
                  <Cpu className="w-3 h-3 text-zinc-400" />
                  <span>Compute Core</span>
                </div>
                <div className="text-xs font-semibold text-white font-mono">{telemetry?.cpu_model || 'Dual Intel Xeon Silver 4114'}</div>
                <div className="text-[10px] text-zinc-400 mt-0.5">{telemetry?.cpu_threads ? `${telemetry.cpu_cores || 20} Cores / ${telemetry.cpu_threads} Threads` : '20 Cores / 40 Threads'}</div>
              </div>

              <div className="p-2.5 rounded-lg bg-zinc-900/50 border border-zinc-800/80">
                <div className="flex items-center gap-1.5 text-zinc-400 text-[10px] uppercase tracking-wider mb-0.5">
                  <Layers className="w-3 h-3 text-zinc-400" />
                  <span>Memory Subsystem</span>
                </div>
                <div className="text-xs font-semibold text-white font-mono">{telemetry?.memory_total_gb ? `${telemetry.memory_total_gb} GB ECC DDR4` : '32 GB ECC DDR4'}</div>
                <div className="text-[10px] text-zinc-400 mt-0.5">High-Speed Registered DDR4</div>
              </div>

              <div className="p-2.5 rounded-lg bg-zinc-900/50 border border-zinc-800/80">
                <div className="flex items-center gap-1.5 text-zinc-400 text-[10px] uppercase tracking-wider mb-0.5">
                  <HardDrive className="w-3 h-3 text-zinc-400" />
                  <span>Storage Pool</span>
                </div>
                <div className="text-xs font-semibold text-white font-mono">{telemetry?.disk_total_tb ? `${telemetry.disk_total_tb} TB Storage Capacity` : '2.5 TB Storage Capacity'}</div>
                <div className="text-[10px] text-zinc-400 mt-0.5">Active Enterprise ZFS, M.2 SSD & HDD</div>
              </div>
            </div>
          </div>

          {/* Connected Virtual Control Plane Window Bar */}
          <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-zinc-900 border-t border-b border-zinc-800 gap-2">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              </div>
              <span className="text-[11px] font-mono text-zinc-400 ml-1.5">
                nevatal-cloud-control-plane · live workload telemetry
              </span>
            </div>

            {/* Segmented Tab Controls */}
            <div className="flex items-center gap-1 bg-zinc-950 p-0.5 rounded border border-zinc-800 text-[11px] font-mono">
              <button
                onClick={() => setActiveTab('compute')}
                className={`px-2 py-1 rounded transition-colors ${
                  activeTab === 'compute'
                    ? 'bg-zinc-800 text-white font-medium'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Linux VPS
              </button>
              <button
                onClick={() => setActiveTab('game')}
                className={`px-2 py-1 rounded transition-colors ${
                  activeTab === 'game'
                    ? 'bg-zinc-800 text-white font-medium'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Game Server
              </button>
              <button
                onClick={() => setActiveTab('android')}
                className={`px-2 py-1 rounded transition-colors ${
                  activeTab === 'android'
                    ? 'bg-zinc-800 text-white font-medium'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Android Cloud
              </button>
              <button
                onClick={() => setActiveTab('ai')}
                className={`px-2 py-1 rounded transition-colors ${
                  activeTab === 'ai'
                    ? 'bg-zinc-800 text-white font-medium'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                AI Agent &amp; MCP
              </button>
            </div>
          </div>

          {/* Tab Content Display */}
          <div className="p-5 font-mono text-xs text-zinc-300 min-h-[220px]">
            {activeTab === 'compute' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] text-zinc-400 border-b border-zinc-900 pb-2">
                  <span className="text-emerald-400">● RUNNING (VMID #104)</span>
                  <span>IP: 192.168.1.142 · Node: pve-dell-r640 · QEMU Guest Agent Active</span>
                </div>
                <div className="space-y-1 text-zinc-400">
                  <p className="text-zinc-300">$ ssh ubuntu@192.168.1.142</p>
                  <p className="text-zinc-400">Welcome to Ubuntu 24.04 LTS (GNU/Linux 6.8.0-31-generic x86_64)</p>
                  <p className="text-zinc-400">* System information: 2 vCPU · 4.0 GB RAM · 20.0 GB NVMe ZFS</p>
                  <p className="text-zinc-400">* Cloud-init bootstrap: FINISHED in 24.8s (SSH keys authorized)</p>
                  <p className="text-emerald-400">* WordPress LEMP Stack: Nginx 1.26 + PHP 8.3-FPM + MariaDB running</p>
                </div>
                <div className="pt-2 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300">
                    HTML5 noVNC Console Ready
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300">
                    ACPI Graceful Power Management
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'game' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] text-zinc-400 border-b border-zinc-900 pb-2">
                  <span className="text-emerald-400">● MINECRAFT PAPER 1.21 · ONLINE</span>
                  <span>Port: 25565 · Players: 14/20 · Latency: 11ms</span>
                </div>
                <div className="space-y-1 text-zinc-400">
                  <p className="text-zinc-400">[10:42:01 INFO]: Preparing start region for dimension minecraft:overworld</p>
                  <p className="text-zinc-400">[10:42:03 INFO]: Time elapsed: 1824 ms</p>
                  <p className="text-emerald-400">[10:42:04 INFO]: Done (4.212s)! For help, type "help"</p>
                  <p className="text-zinc-300">&gt; say Server backup completed. NVMe snapshot stored to S3.</p>
                  <p className="text-zinc-400">[10:42:15 INFO]: [Server] Server backup completed. NVMe snapshot stored to S3.</p>
                </div>
                <div className="pt-2 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300">
                    Auto-Snapshot: Enabled
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300">
                    RAM: 3.1 GB / 4.0 GB
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'android' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] text-zinc-400 border-b border-zinc-900 pb-2">
                  <span className="text-emerald-400">● WAYDROID LXC CONTAINER · ACTIVE</span>
                  <span>Android 13 (Tiramisu) · Resolution: 720x1280 (240 DPI)</span>
                </div>
                <div className="space-y-1 text-zinc-400">
                  <p className="text-zinc-300">$ adb connect 192.168.1.142:5555</p>
                  <p className="text-emerald-400">connected to 192.168.1.142:5555</p>
                  <p className="text-zinc-400">$ adb install -r staging-build-v2.4.apk</p>
                  <p className="text-zinc-400">Success · Application installed and launched in virtual display session</p>
                  <p className="text-zinc-400">* Browser Touch Streaming: 60 FPS WebRTC low-latency session open</p>
                </div>
                <div className="pt-2 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300">
                    Host Kernel LXC Acceleration
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300">
                    Zero QEMU Emulation Penalty
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] text-zinc-400 border-b border-zinc-900 pb-2">
                  <span className="text-purple-400">● NEVATAL AI CLOUD AGENT · READY</span>
                  <span>Model Context Protocol (MCP) Server Active</span>
                </div>
                <div className="space-y-1 text-zinc-400">
                  <p className="text-zinc-200">&gt; "Provision an Ubuntu 24.04 instance with 4GB RAM named web-prod-01"</p>
                  <p className="text-purple-400">* Tool Invocation: nevatal.provision_instance(os="ubuntu-24.04", ram_mb=4096, name="web-prod-01")</p>
                  <p className="text-zinc-400">* Checking quota allocations: 4 vCPU remaining, 8 GB RAM remaining... APPROVED</p>
                  <p className="text-emerald-400">✓ Instance #105 created on pve-dell-r640. IP assigned: 192.168.1.145</p>
                </div>
                <div className="pt-2 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300">
                    Claude Desktop / Cursor MCP Connected
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Hardware Telemetry Proof Bar */}
      <section className="py-10 px-4 sm:px-8 border-b border-zinc-850 bg-zinc-900/20">
        <div className="max-w-5xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-zinc-900/40 border border-zinc-850">
            <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-1">{copy.stats.nodeLabel}</div>
            <div className="text-sm sm:text-base font-semibold text-white">Dell PowerEdge R640</div>
            <div className="text-[11px] text-zinc-400 font-mono mt-0.5">{telemetry?.cpu_threads ? `${telemetry.cpu_threads} Threads · ${telemetry.cpu_model || 'Dual Intel Xeon Silver'}` : '40 Threads · Dual Intel Xeon Silver 4114'}</div>
          </div>
          <div className="p-4 rounded-lg bg-zinc-900/40 border border-zinc-850">
            <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-1">{copy.stats.provisionLabel}</div>
            <div className="text-sm sm:text-base font-semibold text-white">{copy.stats.provisionValue}</div>
            <div className="text-[11px] text-zinc-400 font-mono mt-0.5">{copy.stats.restartHint}</div>
          </div>
          <div className="p-4 rounded-lg bg-zinc-900/40 border border-zinc-850">
            <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-1">{copy.stats.storageLabel}</div>
            <div className="text-sm sm:text-base font-semibold text-white">{telemetry?.disk_total_tb ? `${telemetry.disk_total_tb} TB Multi-Tier Storage` : '2.5 TB Enterprise Storage'}</div>
            <div className="text-[11px] text-zinc-400 font-mono mt-0.5">ZFS Mirror, M.2 NVMe & HDD</div>
          </div>
          <div className="p-4 rounded-lg bg-zinc-900/40 border border-zinc-850">
            <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-1">{copy.stats.hypervisorLabel}</div>
            <div className="text-sm sm:text-base font-semibold text-white">Proxmox VE 9.x</div>
            <div className="text-[11px] text-zinc-400 font-mono mt-0.5">REST API v2 Orchestration</div>
          </div>
        </div>
      </section>

      {/* 6 Product Pillars */}
      <section id="compute" className="py-16 sm:py-24 px-4 sm:px-8 border-b border-zinc-850">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {copy.pillars.title}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              {copy.pillars.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* 1. Linux VPS */}
            <div className="p-5 rounded-lg border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 transition-colors flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-8 h-8 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200">
                  <Server className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-white">{copy.pillars.items[0].title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {copy.pillars.items[0].desc}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-zinc-850 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>{copy.pillars.items[0].metaLabel}</span>
                <span className="text-zinc-300">#9000 - #9003</span>
              </div>
            </div>

            {/* 2. Game Servers */}
            <div id="games" className="p-5 rounded-lg border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 transition-colors flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-8 h-8 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200">
                  <Gamepad2 className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-white">{copy.pillars.items[1].title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {copy.pillars.items[1].desc}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-zinc-850 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>{copy.pillars.items[1].metaLabel}</span>
                <span className="text-zinc-300">{copy.pillars.items[1].metaValue}</span>
              </div>
            </div>

            {/* 3. Android Cloud */}
            <div id="android" className="p-5 rounded-lg border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 transition-colors flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-8 h-8 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-white">{copy.pillars.items[2].title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {copy.pillars.items[2].desc}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-zinc-850 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>{copy.pillars.items[2].metaLabel}</span>
                <span className="text-zinc-300">{copy.pillars.items[2].metaValue}</span>
              </div>
            </div>

            {/* 4. AI Cloud Agent */}
            <div className="p-5 rounded-lg border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 transition-colors flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-8 h-8 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-white">{copy.pillars.items[3].title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {copy.pillars.items[3].desc}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-zinc-850 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>{copy.pillars.items[3].metaLabel}</span>
                <span className="text-zinc-300">{copy.pillars.items[3].metaValue}</span>
              </div>
            </div>

            {/* 5. App Deployments & Automation */}
            <div className="p-5 rounded-lg border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 transition-colors flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-8 h-8 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200">
                  <Workflow className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-white">{copy.pillars.items[4].title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {copy.pillars.items[4].desc}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-zinc-850 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>{copy.pillars.items[4].metaLabel}</span>
                <span className="text-zinc-300">{copy.pillars.items[4].metaValue}</span>
              </div>
            </div>

            {/* 6. Object Storage */}
            <div className="p-5 rounded-lg border border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 transition-colors flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-8 h-8 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200">
                  <Database className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-white">{copy.pillars.items[5].title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {copy.pillars.items[5].desc}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-zinc-850 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>{copy.pillars.items[5].metaLabel}</span>
                <span className="text-zinc-300">{copy.pillars.items[5].metaValue}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Developer FAQ */}
      <section className="py-16 sm:py-24 px-4 sm:px-8 border-b border-zinc-850">
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {copy.faq.title}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              {copy.faq.subtitle}
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-zinc-800 bg-zinc-900/30 overflow-hidden"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-4 text-left flex items-center justify-between text-xs sm:text-sm font-medium text-white hover:text-zinc-200 transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 transition-transform duration-200 flex-shrink-0 ml-3 ${
                      openFaq === idx ? 'rotate-180 text-white' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-4 pt-1 text-xs text-zinc-400 leading-relaxed border-t border-zinc-850/60">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-16 sm:py-20 px-4 sm:px-8 bg-zinc-900/30 text-center">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/40 border border-emerald-800/60 text-[11px] font-mono text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>{copy.cta.badge}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {copy.cta.title}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-lg mx-auto">
            {copy.cta.desc}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onNavigate(user ? '/dashboard' : '/register')}
              className="text-xs sm:text-sm font-medium px-5 py-2.5 rounded-md bg-white text-zinc-950 hover:bg-zinc-200 transition-colors"
            >
              {copy.cta.primary}
            </button>
            <button
              onClick={() => onNavigate('/docs')}
              className="text-xs sm:text-sm font-medium px-4 py-2.5 rounded-md bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white transition-colors"
            >
              {copy.cta.secondary}
            </button>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-zinc-850 px-4 sm:px-8 py-10 bg-zinc-950 text-xs text-zinc-400">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded bg-zinc-100 flex items-center justify-center text-zinc-950 font-bold text-[10px]">
              NV
            </div>
            <span className="font-semibold text-white">Nevatal Cloud</span>
            <span className="text-zinc-600">·</span>
            <span>{copy.footer.tagline}</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-zinc-400 font-mono text-[11px]">
            <button onClick={() => onNavigate('/docs')} className="hover:text-white transition-colors">
              {copy.footer.docs}
            </button>
            <button onClick={() => onNavigate('/docs/rest-api')} className="hover:text-white transition-colors">
              {copy.footer.api}
            </button>
            <button onClick={() => onNavigate('/dashboard')} className="hover:text-white transition-colors">
              {copy.footer.console}
            </button>
            <button
              onClick={() => onNavigate ? onNavigate('/privacy') : (window.location.href = '/privacy')}
              className="hover:text-white transition-colors"
            >
              {copy.footer.privacy}
            </button>
            <button
              onClick={() => onNavigate ? onNavigate('/terms') : (window.location.href = '/terms')}
              className="hover:text-white transition-colors"
            >
              {copy.footer.terms}
            </button>
            <a
              href="https://github.com/thirza258/nevatal-cloud"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors flex items-center gap-1"
            >
              <span>GitHub</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="max-w-6xl mx-auto mt-6 pt-6 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between text-[11px] text-zinc-400 gap-3">
          <div>&copy; {new Date().getFullYear()} Nevatal Cloud. {copy.footer.rights}</div>
          <div className="font-mono">{copy.footer.node}</div>
        </div>
      </footer>
    </div>
  );
};
