export type PlatformId = 'mac' | 'windows' | 'linux';

export interface PlatformOption {
  id: PlatformId;
  name: string;
  shortLabel: string;
  subtitle: string;
  browsers: string;
  launchHint: string;
  chromeSteps: string[];
  altLabel: string;
  altSteps: string[];
}

export const PLATFORM_OPTIONS: PlatformOption[] = [
  {
    id: 'mac',
    name: 'macOS',
    shortLabel: 'Download for Mac',
    subtitle: 'Opens from Spotlight & Dock',
    browsers: 'Chrome, Safari, Edge, Brave, Arc',
    launchHint: 'Press Cmd + Space, type "Karyaply", and press Enter — just like YouTube Music.',
    chromeSteps: [
      'Click the Install / App icon on the right side of the browser address bar (or open ⋮ → Cast, save, and share → Install page as app…).',
      'Click "Install" in the popup window.',
      'Karyaply is added to Applications / Launchpad and opens directly from Spotlight Search!',
    ],
    altLabel: 'Using Safari on Mac?',
    altSteps: [
      'In the top menu bar, click File → Add to Dock…',
      'Name it "Karyaply" and click Add — it appears in both your Dock and Spotlight!',
    ],
  },
  {
    id: 'windows',
    name: 'Windows',
    shortLabel: 'Download for Windows',
    subtitle: 'Opens from Start Menu & Taskbar',
    browsers: 'Chrome, Edge, Brave',
    launchHint: 'Press the Windows key, type "Karyaply", and launch it in its own clean window.',
    chromeSteps: [
      'Click the Install icon inside the address bar (or open ⋮ → Apps → Install Karyaply).',
      'Click "Install" to confirm.',
      'Find Karyaply in your Start Menu, Desktop, or pin it to the Taskbar.',
    ],
    altLabel: 'Using Microsoft Edge?',
    altSteps: [
      'Click … → Apps → Install this site as an app.',
      'Check "Pin to taskbar" or "Start menu" for 1-click launch.',
    ],
  },
  {
    id: 'linux',
    name: 'Linux',
    shortLabel: 'Download for Linux',
    subtitle: 'Opens from App Launcher',
    browsers: 'Chromium, Chrome, Brave',
    launchHint: 'Launch Karyaply directly from your desktop app drawer in a standalone window.',
    chromeSteps: [
      'Click the Install icon on the right side of the address bar.',
      'Click "Install" to create a native desktop shortcut.',
      'Open Karyaply anytime from your application launcher.',
    ],
    altLabel: 'Shortcut missing?',
    altSteps: [
      'Open browser menu ⋮ → Save and share → Create shortcut…',
      'Check "Open as window" and click Create.',
    ],
  },
];

export function detectPlatform(): PlatformId {
  if (typeof navigator === 'undefined') return 'mac';
  const ua = navigator.userAgent.toLowerCase();
  const platform = (navigator.platform || '').toLowerCase();
  if (ua.includes('win') || platform.includes('win')) return 'windows';
  if (ua.includes('linux') && !ua.includes('android')) return 'linux';
  return 'mac';
}

export function getPlatformOption(id: PlatformId): PlatformOption {
  return PLATFORM_OPTIONS.find((p) => p.id === id) ?? PLATFORM_OPTIONS[0];
}
