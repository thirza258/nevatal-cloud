import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Lightweight i18n for Nevatal Cloud.
 *
 * English is the source language and stays unprefixed (/). Every other locale
 * uses a path prefix (/id, /zh, /es, /hi) so search engines can index each
 * translation with its own URL, <html lang> and hreflang set.
 */

export type Locale = 'en' | 'id' | 'zh' | 'es' | 'hi';

export interface LocaleDefinition {
  code: Locale;
  /** Name shown in the switcher, in the language itself. */
  native: string;
  /** BCP 47 tag for <html lang>. */
  htmlLang: string;
  /** Open Graph locale. */
  ogLocale: string;
  /** Path prefix, empty for English. */
  prefix: string;
  /** Left-to-right or right-to-left. */
  dir: 'ltr' | 'rtl';
}

export const LOCALES: LocaleDefinition[] = [
  { code: 'en', native: 'English', htmlLang: 'en', ogLocale: 'en_US', prefix: '', dir: 'ltr' },
  { code: 'id', native: 'Bahasa Indonesia', htmlLang: 'id', ogLocale: 'id_ID', prefix: '/id', dir: 'ltr' },
  { code: 'zh', native: '简体中文', htmlLang: 'zh-Hans', ogLocale: 'zh_CN', prefix: '/zh', dir: 'ltr' },
  { code: 'es', native: 'Español', htmlLang: 'es', ogLocale: 'es_ES', prefix: '/es', dir: 'ltr' },
  { code: 'hi', native: 'हिन्दी', htmlLang: 'hi', ogLocale: 'hi_IN', prefix: '/hi', dir: 'ltr' },
];

export const DEFAULT_LOCALE: Locale = 'en';
export const STORAGE_KEY = 'nevatal_language';
export const SITE_ORIGIN = 'https://cloud.nevatal.id';

/** Name used in LLM prompts so the agent answers in the user's language. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
  en: 'English',
  id: 'Indonesian (Bahasa Indonesia)',
  zh: 'Simplified Chinese (简体中文)',
  es: 'Spanish (Español)',
  hi: 'Hindi (हिन्दी)',
};

const LOCALE_CODES = new Set<string>(LOCALES.map((l) => l.code));

export function isLocale(value: string | null | undefined): value is Locale {
  return !!value && LOCALE_CODES.has(value);
}

/** Locale encoded in a pathname: /id/docs -> "id"; anything else -> "en". */
export function localeFromPath(pathname: string): Locale {
  const segment = pathname.split('/')[1] || '';
  return isLocale(segment) ? segment : DEFAULT_LOCALE;
}

/** Removes a locale prefix from a pathname: /zh/docs -> /docs. */
export function stripLocalePrefix(pathname: string): string {
  const parts = pathname.split('/');
  if (isLocale(parts[1])) {
    const rest = '/' + parts.slice(2).join('/');
    return rest === '/' ? '/' : rest.replace(/\/+$/, '') || '/';
  }
  return pathname || '/';
}

/** Adds a locale prefix to a path (English is unprefixed). */
export function withLocalePrefix(path: string, locale: Locale): string {
  const def = LOCALES.find((l) => l.code === locale);
  if (!def || !def.prefix) return path;
  if (path === '/') return def.prefix;
  return def.prefix + path;
}

function detectLocale(): Locale {
  try {
    const fromUrl = localeFromPath(window.location.pathname);
    if (fromUrl !== DEFAULT_LOCALE) return fromUrl;
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(stored)) return stored;
    const nav = (navigator.language || 'en').toLowerCase();
    if (nav.startsWith('id')) return 'id';
    if (nav.startsWith('zh')) return 'zh';
    if (nav.startsWith('es')) return 'es';
    if (nav.startsWith('hi')) return 'hi';
  } catch {
    // Storage/browser APIs unavailable: stay in English.
  }
  return DEFAULT_LOCALE;
}

// ---------------------------------------------------------------------------
// Landing page copy (the public, indexable surface).
// ---------------------------------------------------------------------------

export interface Pillar {
  title: string;
  desc: string;
  metaLabel: string;
  metaValue: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface LandingCopy {
  meta: { title: string; description: string };
  nav: { compute: string; gameServers: string; android: string; docs: string; signIn: string; console: string; getStarted: string; freeBadge: string };
  hero: {
    badgeFree: string;
    badgeNoCard: string;
    badgeStack: string;
    headline1: string;
    headline2: string;
    subtitle: string;
    ctaDeploy: string;
    ctaDocs: string;
    freeNotePrefix: string;
    freeHighlight: string;
    freeNoteSuffix: string;
  };
  stats: {
    nodeLabel: string;
    provisionLabel: string;
    storageLabel: string;
    hypervisorLabel: string;
    provisionValue: string;
    restartHint: string;
  };
  pillars: { title: string; subtitle: string; items: Pillar[] };
  faq: { title: string; subtitle: string; items: FaqItem[] };
  cta: { badge: string; title: string; desc: string; primary: string; secondary: string };
  footer: { tagline: string; docs: string; api: string; console: string; privacy: string; terms: string; rights: string; node: string };
}

const en: LandingCopy = {
  meta: {
    title: 'Nevatal Cloud — Enterprise Cloud Infrastructure Control Plane',
    description:
      'Enterprise cloud infrastructure control plane running on Dell PowerEdge R640 bare-metal nodes and Proxmox VE. Deploy KVM Linux VPS, applications, object storage, and AI Cloud Agent.',
  },
  nav: { compute: 'Compute', gameServers: 'Game Servers', android: 'Android Cloud', docs: 'Docs', signIn: 'Sign In', console: 'Console', getStarted: 'Get Started', freeBadge: '100% Free · Dell R640 Cluster' },
  hero: {
    badgeFree: '100% FREE FOR NOW',
    badgeNoCard: 'NO CREDIT CARD REQUIRED',
    badgeStack: 'PROXMOX VE 8 · DELL R640',
    headline1: 'Cloud compute, game servers, and Android environments.',
    headline2: 'Bare-metal fast. 100% free.',
    subtitle:
      'Nevatal Cloud turns enterprise virtualization into a simple developer control plane. Deploy Linux VPS instances, one-click Minecraft & Terraria worlds, Waydroid Android containers, and AI agents in under 30 seconds — completely free.',
    ctaDeploy: 'Deploy a Server Now — Free',
    ctaDocs: 'Explore Documentation',
    freeNotePrefix: 'All workloads are currently',
    freeHighlight: '100% free',
    freeNoteSuffix: 'for developers. Zero billing or credit card setup.',
  },
  stats: {
    nodeLabel: 'Compute Node',
    provisionLabel: 'Provision Time',
    storageLabel: 'Storage Subsystem',
    hypervisorLabel: 'Hypervisor Core',
    provisionValue: '< 30 Seconds',
    restartHint: 'Cloud-Init to SSH Ready',
  },
  pillars: {
    title: 'Engineered for developer productivity.',
    subtitle: 'Six dedicated cloud pillars running on isolated, high-performance bare-metal hardware.',
    items: [
      {
        title: 'Bare-Metal Linux Compute',
        desc: 'Fast KVM virtual servers with automated cloud-init setup. Launch Ubuntu 24.04, Debian 12, Alpine, or WordPress LEMP with full root SSH and an HTML5 noVNC console.',
        metaLabel: 'Cloud-Init Templates',
        metaValue: '#9000 - #9003',
      },
      {
        title: 'Managed Game Servers',
        desc: 'Turnkey multiplayer servers for Minecraft Java (Paper, Purpur, Fabric, Forge) & Bedrock, plus Terraria. Visual properties editor, automated backups, and a live console.',
        metaLabel: 'Minecraft & Terraria',
        metaValue: '< 15ms Latency',
      },
      {
        title: 'Waydroid Android Cloud',
        desc: 'Containerized Android running directly on Linux without CPU emulation penalties. Stream interactive touch sessions in your browser and connect over network ADB.',
        metaLabel: 'Waydroid LXC',
        metaValue: 'ADB Port 5555',
      },
      {
        title: 'AI Cloud Agent & MCP',
        desc: 'Manage your cloud with natural language. Query telemetry, trigger rollbacks, and connect infrastructure to Claude Desktop & Cursor through the Model Context Protocol.',
        metaLabel: 'OpenRouter & MCP',
        metaValue: 'Claude / Cursor',
      },
      {
        title: 'Git Deploy & Automations',
        desc: 'Continuous deployment for Node.js, Python, and Go web apps straight from Git. Run dedicated n8n workflow engines with 400+ SaaS connectors and webhook triggers.',
        metaLabel: 'Git Push & n8n',
        metaValue: '400+ Nodes',
      },
      {
        title: 'S3 Object Storage',
        desc: 'High-throughput MinIO S3-compatible buckets. Manage access keys, pre-signed upload URLs, and browse files in the built-in file manager.',
        metaLabel: 'MinIO S3 Compatible',
        metaValue: 'AWS SDK Ready',
      },
    ],
  },
  faq: {
    title: 'Frequently Asked Questions',
    subtitle: 'Technical answers about architecture, networking, and platform operations.',
    items: [
      {
        q: 'Is Nevatal Cloud free to use?',
        a: 'Yes. Nevatal Cloud is 100% free for all registered developers during the public community phase. You get compute, memory, storage quotas, game servers, Waydroid Android containers, and S3 buckets without a credit card.',
      },
      {
        q: 'How does Nevatal Cloud compare to raw Proxmox VE?',
        a: 'Proxmox VE is an enterprise hypervisor for system administrators. Nevatal Cloud connects to it through the REST API v2 and adds a developer-friendly web control plane: cloud-init provisioning, quotas, network isolation, S3 storage, game servers, and Waydroid Android containers without manual Linux CLI work.',
      },
      {
        q: 'Can I upload custom ISOs and operating system images?',
        a: 'Yes. Administrators can upload custom ISO images in the ISO Catalog. Standard users can provision pre-baked cloud-init images such as Ubuntu 24.04 LTS, Debian 12, Alpine Linux 3.20, and WordPress 6.7 LEMP.',
      },
      {
        q: 'How are Minecraft and Terraria servers kept persistent?',
        a: 'Game servers run as isolated containerized daemons with world data on NVMe ZFS storage. Automated snapshots preserve worlds before software upgrades, and you can download or restore a world archive in one click.',
      },
      {
        q: 'What is Waydroid and how does browser streaming work?',
        a: 'Waydroid runs unmodified Android inside Linux containers on the host, so it shares the physical Xeon CPU instead of emulating it. The display is streamed to your browser with touch, mouse, and keyboard input. Network ADB is available on port 5555.',
      },
      {
        q: 'Is there an API and CLI for automated deployments?',
        a: 'Yes. Every action in the web control plane is backed by the versioned REST API (/api/v1). Authenticate with JWT tokens to create instances, reboot, read telemetry, and automate CI/CD workflows. A native Model Context Protocol server is available for Claude Desktop and Cursor.',
      },
    ],
  },
  cta: {
    badge: 'COMMUNITY ACCESS · 100% FREE FOR NOW',
    title: 'Ready to deploy your next workload?',
    desc: 'Experience bare-metal cloud performance on dedicated Dell PowerEdge R640 nodes. It is completely free for now — no payment or credit card required.',
    primary: 'Get Started for Free',
    secondary: 'Read Docs',
  },
  footer: {
    tagline: 'Self-hosted Proxmox VE Control Plane',
    docs: 'Documentation',
    api: 'API Reference',
    console: 'Console',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    rights: 'All rights reserved. · This project is under nevatal.id for educational purposes.',
    node: 'Node: Dell PowerEdge R640 · Hypervisor: Proxmox VE 9',
  },
};

const id: LandingCopy = {
  meta: {
    title: 'Nevatal Cloud — Control Plane Infrastruktur Cloud Enterprise',
    description:
      'Control plane infrastruktur cloud enterprise di atas server bare-metal Dell PowerEdge R640 dan Proxmox VE. Deploy VPS Linux KVM, aplikasi, object storage, dan AI Cloud Agent.',
  },
  nav: { compute: 'Komputasi', gameServers: 'Server Game', android: 'Android Cloud', docs: 'Dokumentasi', signIn: 'Masuk', console: 'Konsol', getStarted: 'Mulai Gratis', freeBadge: '100% Gratis · Klaster Dell R640' },
  hero: {
    badgeFree: '100% GRATIS UNTUK SEKARANG',
    badgeNoCard: 'TANPA KARTU KREDIT',
    badgeStack: 'PROXMOX VE 8 · DELL R640',
    headline1: 'Komputasi cloud, server game, dan lingkungan Android.',
    headline2: 'Secepat bare-metal. 100% gratis.',
    subtitle:
      'Nevatal Cloud mengubah virtualisasi enterprise menjadi control plane developer yang sederhana. Deploy VPS Linux, dunia Minecraft & Terraria sekali klik, kontainer Android Waydroid, dan agen AI dalam kurang dari 30 detik — sepenuhnya gratis.',
    ctaDeploy: 'Deploy Server Sekarang — Gratis',
    ctaDocs: 'Lihat Dokumentasi',
    freeNotePrefix: 'Semua beban kerja saat ini',
    freeHighlight: '100% gratis',
    freeNoteSuffix: 'untuk developer. Tanpa tagihan atau kartu kredit.',
  },
  stats: {
    nodeLabel: 'Node Komputasi',
    provisionLabel: 'Waktu Provisioning',
    storageLabel: 'Subsistem Penyimpanan',
    hypervisorLabel: 'Inti Hypervisor',
    provisionValue: '< 30 Detik',
    restartHint: 'Cloud-Init sampai SSH Siap',
  },
  pillars: {
    title: 'Dirancang untuk produktivitas developer.',
    subtitle: 'Enam pilar cloud khusus di atas perangkat bare-metal yang terisolasi dan berperforma tinggi.',
    items: [
      {
        title: 'Komputasi Linux Bare-Metal',
        desc: 'Server virtual KVM cepat dengan setup cloud-init otomatis. Jalankan Ubuntu 24.04, Debian 12, Alpine, atau WordPress LEMP dengan SSH root penuh dan konsol noVNC HTML5.',
        metaLabel: 'Templat Cloud-Init',
        metaValue: '#9000 - #9003',
      },
      {
        title: 'Server Game Terkelola',
        desc: 'Server multiplayer siap pakai untuk Minecraft Java (Paper, Purpur, Fabric, Forge) & Bedrock, serta Terraria. Editor properti visual, backup otomatis, dan konsol langsung.',
        metaLabel: 'Minecraft & Terraria',
        metaValue: 'Latensi < 15ms',
      },
      {
        title: 'Waydroid Android Cloud',
        desc: 'Android dalam kontainer yang berjalan langsung di Linux tanpa penalti emulasi CPU. Streaming sesi sentuh interaktif di browser dan koneksi melalui ADB jaringan.',
        metaLabel: 'Waydroid LXC',
        metaValue: 'Port ADB 5555',
      },
      {
        title: 'Agen Cloud AI & MCP',
        desc: 'Kelola cloud dengan bahasa alami. Periksa telemetri, jalankan rollback, dan hubungkan infrastruktur ke Claude Desktop & Cursor melalui Model Context Protocol.',
        metaLabel: 'OpenRouter & MCP',
        metaValue: 'Claude / Cursor',
      },
      {
        title: 'Deploy Git & Otomasi',
        desc: 'Deployment berkelanjutan untuk aplikasi web Node.js, Python, dan Go langsung dari Git. Jalankan mesin alur kerja n8n dengan 400+ konektor SaaS dan pemicu webhook.',
        metaLabel: 'Git Push & n8n',
        metaValue: '400+ Node',
      },
      {
        title: 'Object Storage S3',
        desc: 'Bucket MinIO kompatibel S3 dengan throughput tinggi. Kelola access key, URL unggah pre-signed, dan telusuri file di file manager bawaan.',
        metaLabel: 'Kompatibel MinIO S3',
        metaValue: 'Siap AWS SDK',
      },
    ],
  },
  faq: {
    title: 'Pertanyaan yang Sering Diajukan',
    subtitle: 'Jawaban teknis tentang arsitektur, jaringan, dan operasi platform.',
    items: [
      {
        q: 'Apakah Nevatal Cloud gratis?',
        a: 'Ya. Nevatal Cloud 100% gratis untuk semua developer terdaftar selama fase komunitas publik. Anda mendapat kuota komputasi, memori, penyimpanan, server game, kontainer Android Waydroid, dan bucket S3 tanpa kartu kredit.',
      },
      {
        q: 'Apa bedanya Nevatal Cloud dengan Proxmox VE biasa?',
        a: 'Proxmox VE adalah hypervisor enterprise untuk administrator sistem. Nevatal Cloud terhubung melalui REST API v2 dan menambahkan control plane web yang ramah developer: provisioning cloud-init, kuota, isolasi jaringan, penyimpanan S3, server game, dan kontainer Android Waydroid tanpa CLI Linux manual.',
      },
      {
        q: 'Bisakah saya mengunggah ISO dan image sistem operasi sendiri?',
        a: 'Bisa. Administrator dapat mengunggah ISO khusus di Katalog ISO. Pengguna biasa dapat membuat image cloud-init siap pakai seperti Ubuntu 24.04 LTS, Debian 12, Alpine Linux 3.20, dan WordPress 6.7 LEMP.',
      },
      {
        q: 'Bagaimana server Minecraft dan Terraria tetap awet?',
        a: 'Server game berjalan sebagai daemon dalam kontainer terisolasi dengan data dunia di penyimpanan NVMe ZFS. Snapshot otomatis menyimpan dunia sebelum pembaruan perangkat lunak, dan Anda dapat mengunduh atau memulihkan arsip dunia dengan satu klik.',
      },
      {
        q: 'Apa itu Waydroid dan bagaimana streaming browser bekerja?',
        a: 'Waydroid menjalankan Android asli di dalam kontainer Linux pada host, sehingga berbagi CPU Xeon fisik tanpa emulasi. Tampilan dialirkan ke browser dengan input sentuh, mouse, dan keyboard. ADB jaringan tersedia di port 5555.',
      },
      {
        q: 'Apakah ada API dan CLI untuk deployment otomatis?',
        a: 'Ada. Setiap aksi di control plane web didukung REST API berversi (/api/v1). Autentikasi dengan token JWT untuk membuat instance, reboot, membaca telemetri, dan mengotomatiskan alur CI/CD. Server Model Context Protocol tersedia untuk Claude Desktop dan Cursor.',
      },
    ],
  },
  cta: {
    badge: 'AKSES KOMUNITAS · 100% GRATIS UNTUK SEKARANG',
    title: 'Siap deploy beban kerja berikutnya?',
    desc: 'Rasakan performa cloud bare-metal di node Dell PowerEdge R640 khusus. Sepenuhnya gratis untuk sekarang — tanpa pembayaran atau kartu kredit.',
    primary: 'Mulai Gratis',
    secondary: 'Baca Dokumentasi',
  },
  footer: {
    tagline: 'Control Plane Proxmox VE yang Dihosting Sendiri',
    docs: 'Dokumentasi',
    api: 'Referensi API',
    console: 'Konsol',
    privacy: 'Kebijakan Privasi',
    terms: 'Ketentuan Layanan',
    rights: 'Seluruh hak dilindungi. · Proyek ini berada di bawah nevatal.id untuk tujuan edukasi.',
    node: 'Node: Dell PowerEdge R640 · Hypervisor: Proxmox VE 9',
  },
};

const zh: LandingCopy = {
  meta: {
    title: 'Nevatal Cloud — 企业级云基础设施控制台',
    description:
      '运行在 Dell PowerEdge R640 裸金属节点与 Proxmox VE 上的企业级云基础设施控制台。部署 KVM Linux 云服务器、应用、对象存储与 AI 云代理。',
  },
  nav: { compute: '计算', gameServers: '游戏服务器', android: '安卓云', docs: '文档', signIn: '登录', console: '控制台', getStarted: '立即开始', freeBadge: '100% 免费 · Dell R640 集群' },
  hero: {
    badgeFree: '当前 100% 免费',
    badgeNoCard: '无需信用卡',
    badgeStack: 'PROXMOX VE 8 · DELL R640',
    headline1: '云服务器、游戏服务器和安卓环境。',
    headline2: '裸金属速度。完全免费。',
    subtitle:
      'Nevatal Cloud 将企业级虚拟化变成简单的开发者控制台。30 秒内即可部署 Linux 云服务器、一键创建 Minecraft 与 Terraria 世界、Waydroid 安卓容器和 AI 代理，完全免费。',
    ctaDeploy: '立即部署服务器 — 免费',
    ctaDocs: '浏览文档',
    freeNotePrefix: '目前所有工作负载',
    freeHighlight: '100% 免费',
    freeNoteSuffix: '面向开发者。无需计费或信用卡。',
  },
  stats: {
    nodeLabel: '计算节点',
    provisionLabel: '开通时间',
    storageLabel: '存储子系统',
    hypervisorLabel: '虚拟化核心',
    provisionValue: '< 30 秒',
    restartHint: 'Cloud-Init 到 SSH 就绪',
  },
  pillars: {
    title: '为开发者效率而设计。',
    subtitle: '六大云能力运行在隔离的高性能裸金属硬件上。',
    items: [
      {
        title: '裸金属 Linux 计算',
        desc: '带自动 cloud-init 配置的高速 KVM 云服务器。运行 Ubuntu 24.04、Debian 12、Alpine 或 WordPress LEMP，提供完整 root SSH 和 HTML5 noVNC 控制台。',
        metaLabel: 'Cloud-Init 模板',
        metaValue: '#9000 - #9003',
      },
      {
        title: '托管游戏服务器',
        desc: '开箱即用的 Minecraft Java（Paper、Purpur、Fabric、Forge）与基岩版以及 Terraria 多人服务器。可视化配置编辑器、自动备份和实时控制台。',
        metaLabel: 'Minecraft 与 Terraria',
        metaValue: '延迟 < 15ms',
      },
      {
        title: 'Waydroid 安卓云',
        desc: '容器化安卓直接运行在 Linux 上，没有 CPU 模拟损耗。在浏览器中串流交互式触控会话，并通过网络 ADB 连接。',
        metaLabel: 'Waydroid LXC',
        metaValue: 'ADB 端口 5555',
      },
      {
        title: 'AI 云代理与 MCP',
        desc: '用自然语言管理云资源。查询遥测数据、触发回滚，并通过模型上下文协议将基础设施连接到 Claude Desktop 与 Cursor。',
        metaLabel: 'OpenRouter 与 MCP',
        metaValue: 'Claude / Cursor',
      },
      {
        title: 'Git 部署与自动化',
        desc: '直接从 Git 为 Node.js、Python 和 Go 应用持续部署。运行专用 n8n 工作流引擎，支持 400+ SaaS 连接器和 Webhook 触发。',
        metaLabel: 'Git Push 与 n8n',
        metaValue: '400+ 节点',
      },
      {
        title: 'S3 对象存储',
        desc: '高吞吐的 MinIO S3 兼容存储桶。管理访问密钥、预签名上传链接，并在内置文件管理器中浏览文件。',
        metaLabel: '兼容 MinIO S3',
        metaValue: '支持 AWS SDK',
      },
    ],
  },
  faq: {
    title: '常见问题',
    subtitle: '关于架构、网络和平台运维的技术解答。',
    items: [
      {
        q: 'Nevatal Cloud 是免费的吗？',
        a: '是的。在公开社区阶段，Nevatal Cloud 对所有注册开发者 100% 免费。无需信用卡即可获得计算、内存、存储配额、游戏服务器、Waydroid 安卓容器和 S3 存储桶。',
      },
      {
        q: 'Nevatal Cloud 与原生 Proxmox VE 有何不同？',
        a: 'Proxmox VE 是面向系统管理员的企业级虚拟化平台。Nevatal Cloud 通过 REST API v2 连接它，并增加开发者友好的 Web 控制台：cloud-init 开通、配额、网络隔离、S3 存储、游戏服务器和 Waydroid 安卓容器，无需手动操作 Linux 命令行。',
      },
      {
        q: '可以上传自定义 ISO 和操作系统镜像吗？',
        a: '可以。管理员可在 ISO 目录中上传自定义 ISO 镜像。普通用户可开通预制的 cloud-init 镜像，例如 Ubuntu 24.04 LTS、Debian 12、Alpine Linux 3.20 和 WordPress 6.7 LEMP。',
      },
      {
        q: 'Minecraft 和 Terraria 服务器如何持久保存？',
        a: '游戏服务器作为隔离的容器守护进程运行，世界数据存放在 NVMe ZFS 存储上。自动快照会在软件升级前保存世界，您可以一键下载或恢复世界存档。',
      },
      {
        q: '什么是 Waydroid，浏览器串流如何工作？',
        a: 'Waydroid 在宿主机上的 Linux 容器中运行未修改的安卓系统，因此直接共享物理 Xeon CPU，而不是模拟。画面以触控、鼠标和键盘输入串流到浏览器。网络 ADB 位于端口 5555。',
      },
      {
        q: '是否提供 API 和 CLI 用于自动化部署？',
        a: '提供。Web 控制台的每个操作都有版本化 REST API（/api/v1）支持。使用 JWT 令牌进行认证，即可创建实例、重启、读取遥测并自动化 CI/CD 流程。原生模型上下文协议服务器可用于 Claude Desktop 和 Cursor。',
      },
    ],
  },
  cta: {
    badge: '社区访问 · 当前 100% 免费',
    title: '准备好部署下一个工作负载了吗？',
    desc: '在专用 Dell PowerEdge R640 节点上体验裸金属云性能。目前完全免费——无需付款或信用卡。',
    primary: '免费开始',
    secondary: '阅读文档',
  },
  footer: {
    tagline: '自托管 Proxmox VE 控制台',
    docs: '文档',
    api: 'API 参考',
    console: '控制台',
    privacy: '隐私政策',
    terms: '服务条款',
    rights: '保留所有权利。· 本项目属于 nevatal.id，用于教育目的。',
    node: '节点：Dell PowerEdge R640 · 虚拟化：Proxmox VE 9',
  },
};

const es: LandingCopy = {
  meta: {
    title: 'Nevatal Cloud — Plano de control de infraestructura cloud empresarial',
    description:
      'Plano de control de infraestructura cloud empresarial sobre nodos bare-metal Dell PowerEdge R640 y Proxmox VE. Despliega VPS Linux KVM, aplicaciones, almacenamiento de objetos y AI Cloud Agent.',
  },
  nav: { compute: 'Cómputo', gameServers: 'Servidores de juegos', android: 'Android Cloud', docs: 'Documentación', signIn: 'Iniciar sesión', console: 'Consola', getStarted: 'Comenzar gratis', freeBadge: '100% gratis · Clúster Dell R640' },
  hero: {
    badgeFree: '100% GRATIS POR AHORA',
    badgeNoCard: 'SIN TARJETA DE CRÉDITO',
    badgeStack: 'PROXMOX VE 8 · DELL R640',
    headline1: 'Cómputo cloud, servidores de juegos y entornos Android.',
    headline2: 'Velocidad bare-metal. 100% gratis.',
    subtitle:
      'Nevatal Cloud convierte la virtualización empresarial en un plano de control sencillo para desarrolladores. Despliega VPS Linux, mundos de Minecraft y Terraria con un clic, contenedores Android Waydroid y agentes de IA en menos de 30 segundos, totalmente gratis.',
    ctaDeploy: 'Desplegar un servidor ahora — Gratis',
    ctaDocs: 'Explorar documentación',
    freeNotePrefix: 'Todas las cargas de trabajo son actualmente',
    freeHighlight: '100% gratis',
    freeNoteSuffix: 'para desarrolladores. Sin facturación ni tarjeta de crédito.',
  },
  stats: {
    nodeLabel: 'Nodo de cómputo',
    provisionLabel: 'Tiempo de aprovisionamiento',
    storageLabel: 'Subsistema de almacenamiento',
    hypervisorLabel: 'Núcleo del hipervisor',
    provisionValue: '< 30 segundos',
    restartHint: 'Cloud-Init a SSH listo',
  },
  pillars: {
    title: 'Diseñado para la productividad del desarrollador.',
    subtitle: 'Seis pilares cloud dedicados sobre hardware bare-metal aislado y de alto rendimiento.',
    items: [
      {
        title: 'Cómputo Linux bare-metal',
        desc: 'Servidores virtuales KVM rápidos con configuración cloud-init automática. Ejecuta Ubuntu 24.04, Debian 12, Alpine o WordPress LEMP con SSH root completo y consola noVNC HTML5.',
        metaLabel: 'Plantillas Cloud-Init',
        metaValue: '#9000 - #9003',
      },
      {
        title: 'Servidores de juegos gestionados',
        desc: 'Servidores multijugador listos para Minecraft Java (Paper, Purpur, Fabric, Forge) y Bedrock, además de Terraria. Editor visual de propiedades, copias de seguridad automáticas y consola en vivo.',
        metaLabel: 'Minecraft y Terraria',
        metaValue: 'Latencia < 15ms',
      },
      {
        title: 'Waydroid Android Cloud',
        desc: 'Android en contenedores que se ejecuta directamente en Linux sin penalización de emulación de CPU. Transmite sesiones táctiles interactivas en el navegador y conéctate por ADB de red.',
        metaLabel: 'Waydroid LXC',
        metaValue: 'Puerto ADB 5555',
      },
      {
        title: 'Agente cloud de IA y MCP',
        desc: 'Gestiona tu nube con lenguaje natural. Consulta telemetría, activa reversiones y conecta la infraestructura a Claude Desktop y Cursor mediante el Model Context Protocol.',
        metaLabel: 'OpenRouter y MCP',
        metaValue: 'Claude / Cursor',
      },
      {
        title: 'Despliegue Git y automatizaciones',
        desc: 'Despliegue continuo para aplicaciones web Node.js, Python y Go directamente desde Git. Ejecuta motores de flujo n8n con más de 400 conectores SaaS y disparadores webhook.',
        metaLabel: 'Git Push y n8n',
        metaValue: '400+ nodos',
      },
      {
        title: 'Almacenamiento de objetos S3',
        desc: 'Buckets MinIO compatibles con S3 de alto rendimiento. Gestiona claves de acceso, URLs de carga pre-firmadas y explora archivos en el gestor integrado.',
        metaLabel: 'Compatible con MinIO S3',
        metaValue: 'Listo para AWS SDK',
      },
    ],
  },
  faq: {
    title: 'Preguntas frecuentes',
    subtitle: 'Respuestas técnicas sobre arquitectura, red y operación de la plataforma.',
    items: [
      {
        q: '¿Nevatal Cloud es gratis?',
        a: 'Sí. Nevatal Cloud es 100% gratis para todos los desarrolladores registrados durante la fase comunitaria pública. Obtienes cuotas de cómputo, memoria y almacenamiento, servidores de juegos, contenedores Android Waydroid y buckets S3 sin tarjeta de crédito.',
      },
      {
        q: '¿En qué se diferencia Nevatal Cloud de Proxmox VE?',
        a: 'Proxmox VE es un hipervisor empresarial para administradores de sistemas. Nevatal Cloud se conecta mediante la REST API v2 y añade un plano de control web para desarrolladores: aprovisionamiento cloud-init, cuotas, aislamiento de red, almacenamiento S3, servidores de juegos y contenedores Android Waydroid sin usar la CLI de Linux.',
      },
      {
        q: '¿Puedo subir ISOs e imágenes de sistema propias?',
        a: 'Sí. Los administradores pueden subir imágenes ISO personalizadas en el Catálogo de ISO. Los usuarios estándar pueden aprovisionar imágenes cloud-init preparadas como Ubuntu 24.04 LTS, Debian 12, Alpine Linux 3.20 y WordPress 6.7 LEMP.',
      },
      {
        q: '¿Cómo se mantienen los servidores de Minecraft y Terraria?',
        a: 'Los servidores de juegos se ejecutan como demonios en contenedores aislados con los datos del mundo en almacenamiento NVMe ZFS. Las instantáneas automáticas guardan el mundo antes de las actualizaciones, y puedes descargar o restaurar el archivo con un clic.',
      },
      {
        q: '¿Qué es Waydroid y cómo funciona la transmisión en el navegador?',
        a: 'Waydroid ejecuta Android sin modificaciones dentro de contenedores Linux en el host, por lo que comparte la CPU Xeon física en lugar de emularla. La pantalla se transmite al navegador con entrada táctil, ratón y teclado. El ADB de red está disponible en el puerto 5555.',
      },
      {
        q: '¿Hay API y CLI para despliegues automáticos?',
        a: 'Sí. Cada acción del plano de control web se apoya en la REST API versionada (/api/v1). Autentícate con tokens JWT para crear instancias, reiniciar, leer telemetría y automatizar flujos CI/CD. También hay un servidor nativo de Model Context Protocol para Claude Desktop y Cursor.',
      },
    ],
  },
  cta: {
    badge: 'ACCESO COMUNITARIO · 100% GRATIS POR AHORA',
    title: '¿Listo para desplegar tu próxima carga de trabajo?',
    desc: 'Prueba el rendimiento cloud bare-metal en nodos Dell PowerEdge R640 dedicados. Es totalmente gratis por ahora: sin pagos ni tarjeta de crédito.',
    primary: 'Comenzar gratis',
    secondary: 'Leer documentación',
  },
  footer: {
    tagline: 'Plano de control Proxmox VE autoalojado',
    docs: 'Documentación',
    api: 'Referencia de API',
    console: 'Consola',
    privacy: 'Política de privacidad',
    terms: 'Términos del servicio',
    rights: 'Todos los derechos reservados. · Este proyecto está bajo nevatal.id con fines educativos.',
    node: 'Nodo: Dell PowerEdge R640 · Hipervisor: Proxmox VE 9',
  },
};

const hi: LandingCopy = {
  meta: {
    title: 'Nevatal Cloud — एंटरप्राइज़ क्लाउड इन्फ्रास्ट्रक्चर कंट्रोल प्लेन',
    description:
      'Dell PowerEdge R640 बेयर-मेटल नोड्स और Proxmox VE पर चलने वाला एंटरप्राइज़ क्लाउड इन्फ्रास्ट्रक्चर कंट्रोल प्लेन। KVM Linux VPS, ऐप्स, ऑब्जेक्ट स्टोरेज और AI क्लाउड एजेंट डिप्लॉय करें।',
  },
  nav: { compute: 'कंप्यूट', gameServers: 'गेम सर्वर', android: 'एंड्रॉइड क्लाउड', docs: 'दस्तावेज़', signIn: 'साइन इन', console: 'कंसोल', getStarted: 'मुफ़्त शुरू करें', freeBadge: '100% मुफ़्त · Dell R640 क्लस्टर' },
  hero: {
    badgeFree: 'अभी 100% मुफ़्त',
    badgeNoCard: 'क्रेडिट कार्ड की ज़रूरत नहीं',
    badgeStack: 'PROXMOX VE 8 · DELL R640',
    headline1: 'क्लाउड कंप्यूट, गेम सर्वर और एंड्रॉइड वातावरण।',
    headline2: 'बेयर-मेटल जितना तेज़। 100% मुफ़्त।',
    subtitle:
      'Nevatal Cloud एंटरप्राइज़ वर्चुअलाइज़ेशन को एक सरल डेवलपर कंट्रोल प्लेन बनाता है। 30 सेकंड से कम में Linux VPS, एक क्लिक में Minecraft और Terraria वर्ल्ड, Waydroid एंड्रॉइड कंटेनर और AI एजेंट डिप्लॉय करें — पूरी तरह मुफ़्त।',
    ctaDeploy: 'अभी सर्वर डिप्लॉय करें — मुफ़्त',
    ctaDocs: 'दस्तावेज़ देखें',
    freeNotePrefix: 'सभी वर्कलोड अभी डेवलपर्स के लिए',
    freeHighlight: '100% मुफ़्त',
    freeNoteSuffix: 'हैं। कोई बिलिंग या क्रेडिट कार्ड नहीं।',
  },
  stats: {
    nodeLabel: 'कंप्यूट नोड',
    provisionLabel: 'प्रोविज़निंग समय',
    storageLabel: 'स्टोरेज सबसिस्टम',
    hypervisorLabel: 'हाइपरवाइज़र कोर',
    provisionValue: '< 30 सेकंड',
    restartHint: 'Cloud-Init से SSH तैयार',
  },
  pillars: {
    title: 'डेवलपर उत्पादकता के लिए बनाया गया।',
    subtitle: 'आइसोलेटेड, उच्च-प्रदर्शन बेयर-मेटल हार्डवेयर पर छह समर्पित क्लाउड स्तंभ।',
    items: [
      {
        title: 'बेयर-मेटल Linux कंप्यूट',
        desc: 'स्वचालित cloud-init सेटअप के साथ तेज़ KVM वर्चुअल सर्वर। Ubuntu 24.04, Debian 12, Alpine या WordPress LEMP चलाएँ, पूरे root SSH और HTML5 noVNC कंसोल के साथ।',
        metaLabel: 'Cloud-Init टेम्पलेट',
        metaValue: '#9000 - #9003',
      },
      {
        title: 'प्रबंधित गेम सर्वर',
        desc: 'Minecraft Java (Paper, Purpur, Fabric, Forge) और Bedrock तथा Terraria के लिए तैयार मल्टीप्लेयर सर्वर। विज़ुअल प्रॉपर्टी एडिटर, स्वचालित बैकअप और लाइव कंसोल।',
        metaLabel: 'Minecraft और Terraria',
        metaValue: '< 15ms लेटेंसी',
      },
      {
        title: 'Waydroid एंड्रॉइड क्लाउड',
        desc: 'Linux पर सीधे चलने वाला कंटेनरीकृत एंड्रॉइड, बिना CPU एमुलेशन की लागत। ब्राउज़र में इंटरैक्टिव टच सेशन स्ट्रीम करें और नेटवर्क ADB से जुड़ें।',
        metaLabel: 'Waydroid LXC',
        metaValue: 'ADB पोर्ट 5555',
      },
      {
        title: 'AI क्लाउड एजेंट और MCP',
        desc: 'सरल भाषा में अपना क्लाउड प्रबंधित करें। टेलीमेट्री देखें, रोलबैक चलाएँ और Model Context Protocol से इन्फ्रास्ट्रक्चर को Claude Desktop और Cursor से जोड़ें।',
        metaLabel: 'OpenRouter और MCP',
        metaValue: 'Claude / Cursor',
      },
      {
        title: 'Git डिप्लॉय और ऑटोमेशन',
        desc: 'Node.js, Python और Go वेब ऐप्स के लिए सीधे Git से लगातार डिप्लॉयमेंट। 400+ SaaS कनेक्टर और वेबहुक ट्रिगर के साथ समर्पित n8n वर्कफ़्लो इंजन चलाएँ।',
        metaLabel: 'Git Push और n8n',
        metaValue: '400+ नोड',
      },
      {
        title: 'S3 ऑब्जेक्ट स्टोरेज',
        desc: 'उच्च थ्रूपुट वाले MinIO S3-संगत बकेट। एक्सेस की, प्री-साइन्ड अपलोड URL प्रबंधित करें और अंतर्निहित फ़ाइल मैनेजर में फ़ाइलें देखें।',
        metaLabel: 'MinIO S3 संगत',
        metaValue: 'AWS SDK तैयार',
      },
    ],
  },
  faq: {
    title: 'अक्सर पूछे जाने वाले प्रश्न',
    subtitle: 'आर्किटेक्चर, नेटवर्किंग और प्लेटफ़ॉर्म संचालन पर तकनीकी उत्तर।',
    items: [
      {
        q: 'क्या Nevatal Cloud मुफ़्त है?',
        a: 'हाँ। सार्वजनिक समुदाय चरण में सभी पंजीकृत डेवलपर्स के लिए Nevatal Cloud 100% मुफ़्त है। आपको क्रेडिट कार्ड के बिना कंप्यूट, मेमोरी, स्टोरेज कोटा, गेम सर्वर, Waydroid एंड्रॉइड कंटेनर और S3 बकेट मिलते हैं।',
      },
      {
        q: 'Nevatal Cloud और सामान्य Proxmox VE में क्या अंतर है?',
        a: 'Proxmox VE सिस्टम एडमिनिस्ट्रेटर के लिए एंटरप्राइज़ हाइपरवाइज़र है। Nevatal Cloud REST API v2 से जुड़ता है और एक डेवलपर-अनुकूल वेब कंट्रोल प्लेन जोड़ता है: cloud-init प्रोविज़निंग, कोटा, नेटवर्क आइसोलेशन, S3 स्टोरेज, गेम सर्वर और Waydroid एंड्रॉइड कंटेनर, बिना मैनुअल Linux CLI के।',
      },
      {
        q: 'क्या मैं कस्टम ISO और OS इमेज अपलोड कर सकता हूँ?',
        a: 'हाँ। एडमिनिस्ट्रेटर ISO कैटलॉग में कस्टम ISO इमेज अपलोड कर सकते हैं। सामान्य उपयोगकर्ता तैयार cloud-init इमेज जैसे Ubuntu 24.04 LTS, Debian 12, Alpine Linux 3.20 और WordPress 6.7 LEMP बना सकते हैं।',
      },
      {
        q: 'Minecraft और Terraria सर्वर कैसे सुरक्षित रहते हैं?',
        a: 'गेम सर्वर आइसोलेटेड कंटेनर डेमॉन के रूप में चलते हैं और वर्ल्ड डेटा NVMe ZFS स्टोरेज पर रहता है। सॉफ़्टवेयर अपग्रेड से पहले स्वचालित स्नैपशॉट वर्ल्ड सुरक्षित रखते हैं, और आप एक क्लिक में वर्ल्ड आर्काइव डाउनलोड या रिस्टोर कर सकते हैं।',
      },
      {
        q: 'Waydroid क्या है और ब्राउज़र स्ट्रीमिंग कैसे काम करती है?',
        a: 'Waydroid होस्ट पर Linux कंटेनर के अंदर बिना बदलाव वाला एंड्रॉइड चलाता है, इसलिए यह एमुलेशन के बजाय सीधे फ़िज़िकल Xeon CPU साझा करता है। डिस्प्ले टच, माउस और कीबोर्ड इनपुट के साथ ब्राउज़र में स्ट्रीम होता है। नेटवर्क ADB पोर्ट 5555 पर उपलब्ध है।',
      },
      {
        q: 'क्या स्वचालित डिप्लॉयमेंट के लिए API और CLI है?',
        a: 'हाँ। वेब कंट्रोल प्लेन की हर क्रिया संस्करणित REST API (/api/v1) पर आधारित है। JWT टोकन से प्रमाणित होकर इंस्टेंस बनाएँ, रीबूट करें, टेलीमेट्री पढ़ें और CI/CD वर्कफ़्लो स्वचालित करें। Claude Desktop और Cursor के लिए नेटिव Model Context Protocol सर्वर उपलब्ध है।',
      },
    ],
  },
  cta: {
    badge: 'समुदाय पहुँच · अभी 100% मुफ़्त',
    title: 'अपना अगला वर्कलोड डिप्लॉय करने के लिए तैयार हैं?',
    desc: 'समर्पित Dell PowerEdge R640 नोड्स पर बेयर-मेटल क्लाउड प्रदर्शन अनुभव करें। अभी पूरी तरह मुफ़्त — कोई भुगतान या क्रेडिट कार्ड नहीं।',
    primary: 'मुफ़्त शुरू करें',
    secondary: 'दस्तावेज़ पढ़ें',
  },
  footer: {
    tagline: 'स्व-होस्टेड Proxmox VE कंट्रोल प्लेन',
    docs: 'दस्तावेज़',
    api: 'API संदर्भ',
    console: 'कंसोल',
    privacy: 'गोपनीयता नीति',
    terms: 'सेवा की शर्तें',
    rights: 'सर्वाधिकार सुरक्षित। · यह प्रोजेक्ट शैक्षिक उद्देश्यों के लिए nevatal.id के अंतर्गत है।',
    node: 'नोड: Dell PowerEdge R640 · हाइपरवाइज़र: Proxmox VE 9',
  },
};

export const LANDING_COPY: Record<Locale, LandingCopy> = { en, id, zh, es, hi };

// ---------------------------------------------------------------------------
// Dashboard navigation labels (keep English as fallback).
// ---------------------------------------------------------------------------

const NAV_LABELS: Record<Exclude<Locale, 'en'>, Record<string, string>> = {
  id: {
    OVERVIEW: 'RINGKASAN',
    ACADEMY: 'AKADEMI',
    COMPUTE: 'KOMPUTASI',
    'PLATFORM SERVICES': 'LAYANAN PLATFORM',
    'AI & AUTOMATION': 'AI & OTOMASI',
    ACCOUNT: 'AKUN',
    INFRASTRUCTURE: 'INFRASTRUKTUR',
    GOVERNANCE: 'TATA KELOLA',
    OPERATIONS: 'OPERASI',
    'AI OPERATIONS': 'OPERASI AI',
    Dashboard: 'Dasbor',
    Academy: 'Akademi',
    'My Labs': 'Lab Saya',
    Certifications: 'Sertifikasi',
    'AI Tutor': 'Tutor AI',
    Instances: 'Instance',
    'Create Instance': 'Buat Instance',
    'SSH Keys': 'Kunci SSH',
    'Cloud Resources': 'Sumber Daya Cloud',
    Applications: 'Aplikasi',
    Domains: 'Domain',
    Networking: 'Jaringan',
    'Load Balancers': 'Load Balancer',
    'Object Storage': 'Object Storage',
    'Automations (n8n)': 'Otomasi (n8n)',
    'Game Servers': 'Server Game',
    'Android Cloud': 'Android Cloud',
    Operations: 'Operasi',
    Observability: 'Observabilitas',
    Developer: 'Developer',
    'AI Cloud Agent': 'Agen Cloud AI',
    'AI Assistant': 'Asisten AI',
    'AI Agents': 'Agen AI',
    'MCP Integrations': 'Integrasi MCP',
    'Usage & Quotas': 'Penggunaan & Kuota',
    'Activity Log': 'Log Aktivitas',
    'Admin Dashboard': 'Dasbor Admin',
    'Academy Admin': 'Admin Akademi',
    Nodes: 'Node',
    'Docker Viewer': 'Penampil Docker',
    'OS Templates': 'Templat OS',
    'OS ISOs & Media': 'ISO OS & Media',
    'Resource Plans': 'Paket Sumber Daya',
    'Users & Quotas': 'Pengguna & Kuota',
    'Job Queue': 'Antrean Tugas',
    'Audit Logs': 'Log Audit',
  },
  zh: {
    OVERVIEW: '概览',
    ACADEMY: '学院',
    COMPUTE: '计算',
    'PLATFORM SERVICES': '平台服务',
    'AI & AUTOMATION': 'AI 与自动化',
    ACCOUNT: '账户',
    INFRASTRUCTURE: '基础设施',
    GOVERNANCE: '治理',
    OPERATIONS: '运维',
    'AI OPERATIONS': 'AI 运维',
    Dashboard: '仪表板',
    Academy: '学院',
    'My Labs': '我的实验',
    Certifications: '认证',
    'AI Tutor': 'AI 导师',
    Instances: '实例',
    'Create Instance': '创建实例',
    'SSH Keys': 'SSH 密钥',
    'Cloud Resources': '云资源',
    Applications: '应用',
    Domains: '域名',
    Networking: '网络',
    'Load Balancers': '负载均衡',
    'Object Storage': '对象存储',
    'Automations (n8n)': '自动化 (n8n)',
    'Game Servers': '游戏服务器',
    'Android Cloud': '安卓云',
    Operations: '运维',
    Observability: '可观测性',
    Developer: '开发者',
    'AI Cloud Agent': 'AI 云代理',
    'AI Assistant': 'AI 助手',
    'AI Agents': 'AI 代理',
    'MCP Integrations': 'MCP 集成',
    'Usage & Quotas': '用量与配额',
    'Activity Log': '活动日志',
    'Admin Dashboard': '管理仪表板',
    'Academy Admin': '学院管理',
    Nodes: '节点',
    'Docker Viewer': 'Docker 查看器',
    'OS Templates': '操作系统模板',
    'OS ISOs & Media': '系统 ISO 与媒体',
    'Resource Plans': '资源套餐',
    'Users & Quotas': '用户与配额',
    'Job Queue': '任务队列',
    'Audit Logs': '审计日志',
  },
  es: {
    OVERVIEW: 'RESUMEN',
    ACADEMY: 'ACADEMIA',
    COMPUTE: 'CÓMPUTO',
    'PLATFORM SERVICES': 'SERVICIOS DE PLATAFORMA',
    'AI & AUTOMATION': 'IA Y AUTOMATIZACIÓN',
    ACCOUNT: 'CUENTA',
    INFRASTRUCTURE: 'INFRAESTRUCTURA',
    GOVERNANCE: 'GOBIERNO',
    OPERATIONS: 'OPERACIONES',
    'AI OPERATIONS': 'OPERACIONES DE IA',
    Dashboard: 'Panel',
    Academy: 'Academia',
    'My Labs': 'Mis laboratorios',
    Certifications: 'Certificaciones',
    'AI Tutor': 'Tutor de IA',
    Instances: 'Instancias',
    'Create Instance': 'Crear instancia',
    'SSH Keys': 'Claves SSH',
    'Cloud Resources': 'Recursos cloud',
    Applications: 'Aplicaciones',
    Domains: 'Dominios',
    Networking: 'Red',
    'Load Balancers': 'Balanceadores',
    'Object Storage': 'Almacenamiento de objetos',
    'Automations (n8n)': 'Automatizaciones (n8n)',
    'Game Servers': 'Servidores de juegos',
    'Android Cloud': 'Android Cloud',
    Operations: 'Operaciones',
    Observability: 'Observabilidad',
    Developer: 'Desarrollador',
    'AI Cloud Agent': 'Agente cloud de IA',
    'AI Assistant': 'Asistente de IA',
    'AI Agents': 'Agentes de IA',
    'MCP Integrations': 'Integraciones MCP',
    'Usage & Quotas': 'Uso y cuotas',
    'Activity Log': 'Registro de actividad',
    'Admin Dashboard': 'Panel de administración',
    'Academy Admin': 'Admin de academia',
    Nodes: 'Nodos',
    'Docker Viewer': 'Visor Docker',
    'OS Templates': 'Plantillas de SO',
    'OS ISOs & Media': 'ISO y medios del SO',
    'Resource Plans': 'Planes de recursos',
    'Users & Quotas': 'Usuarios y cuotas',
    'Job Queue': 'Cola de trabajos',
    'Audit Logs': 'Registros de auditoría',
  },
  hi: {
    OVERVIEW: 'अवलोकन',
    ACADEMY: 'अकादमी',
    COMPUTE: 'कंप्यूट',
    'PLATFORM SERVICES': 'प्लेटफ़ॉर्म सेवाएँ',
    'AI & AUTOMATION': 'AI और ऑटोमेशन',
    ACCOUNT: 'खाता',
    INFRASTRUCTURE: 'इन्फ्रास्ट्रक्चर',
    GOVERNANCE: 'गवर्नेंस',
    OPERATIONS: 'संचालन',
    'AI OPERATIONS': 'AI संचालन',
    Dashboard: 'डैशबोर्ड',
    Academy: 'अकादमी',
    'My Labs': 'मेरी लैब',
    Certifications: 'प्रमाणन',
    'AI Tutor': 'AI ट्यूटर',
    Instances: 'इंस्टेंस',
    'Create Instance': 'इंस्टेंस बनाएँ',
    'SSH Keys': 'SSH कुंजियाँ',
    'Cloud Resources': 'क्लाउड संसाधन',
    Applications: 'एप्लिकेशन',
    Domains: 'डोमेन',
    Networking: 'नेटवर्किंग',
    'Load Balancers': 'लोड बैलेंसर',
    'Object Storage': 'ऑब्जेक्ट स्टोरेज',
    'Automations (n8n)': 'ऑटोमेशन (n8n)',
    'Game Servers': 'गेम सर्वर',
    'Android Cloud': 'एंड्रॉइड क्लाउड',
    Operations: 'संचालन',
    Observability: 'ऑब्ज़र्वेबिलिटी',
    Developer: 'डेवलपर',
    'AI Cloud Agent': 'AI क्लाउड एजेंट',
    'AI Assistant': 'AI सहायक',
    'AI Agents': 'AI एजेंट',
    'MCP Integrations': 'MCP एकीकरण',
    'Usage & Quotas': 'उपयोग और कोटा',
    'Activity Log': 'गतिविधि लॉग',
    'Admin Dashboard': 'एडमिन डैशबोर्ड',
    'Academy Admin': 'अकादमी एडमिन',
    Nodes: 'नोड',
    'Docker Viewer': 'Docker व्यूअर',
    'OS Templates': 'OS टेम्पलेट',
    'OS ISOs & Media': 'OS ISO और मीडिया',
    'Resource Plans': 'संसाधन प्लान',
    'Users & Quotas': 'उपयोगकर्ता और कोटा',
    'Job Queue': 'जॉब क्यू',
    'Audit Logs': 'ऑडिट लॉग',
  },
};

export function translateNavLabel(label: string, locale: Locale): string {
  if (locale === 'en') return label;
  return NAV_LABELS[locale]?.[label] || label;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

export interface LocaleContextValue {
  locale: Locale;
  definition: LocaleDefinition;
  copy: LandingCopy;
  setLocale: (locale: Locale) => void;
  /** Translate a dashboard navigation label. */
  tNav: (label: string) => string;
  /** Language name for backend agent prompts. */
  languageName: string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(() => detectLocale());

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors.
    }
    // Keep the URL in sync so the locale has its own indexable address.
    try {
      const path = window.location.pathname;
      const bare = stripLocalePrefix(path);
      const target = withLocalePrefix(bare, next) + window.location.search + window.location.hash;
      if (target !== path + window.location.search + window.location.hash) {
        window.history.replaceState({}, '', target);
      }
    } catch {
      // Ignore history errors.
    }
  }, []);

  // Follow browser back/forward navigation between locale URLs.
  useEffect(() => {
    const onPop = () => setLocaleState(localeFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const def = LOCALES.find((l) => l.code === locale) || LOCALES[0];
    document.documentElement.lang = def.htmlLang;
    document.documentElement.dir = def.dir;
  }, [locale]);

  const value = useMemo<LocaleContextValue>(() => {
    const definition = LOCALES.find((l) => l.code === locale) || LOCALES[0];
    return {
      locale,
      definition,
      copy: LANDING_COPY[locale],
      setLocale,
      tNav: (label: string) => translateNavLabel(label, locale),
      languageName: LANGUAGE_NAMES[locale],
    };
  }, [locale, setLocale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

// Fallback so isolated component renders (tests, storybook) still work in English.
const DEFAULT_CONTEXT: LocaleContextValue = {
  locale: DEFAULT_LOCALE,
  definition: LOCALES[0],
  copy: LANDING_COPY[DEFAULT_LOCALE],
  setLocale: () => {},
  tNav: (label: string) => label,
  languageName: LANGUAGE_NAMES[DEFAULT_LOCALE],
};

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext) || DEFAULT_CONTEXT;
}
