import type {
  CategoryItem,
  ContactMessage,
  ContentEntry,
  SiteSettings,
  SoftwareItem,
  SoftwareRequest,
} from '../types.ts';

export const DEFAULT_LOGO_PATH = '/assets/aistudio/image_5a7e1a7a.png';
export const HERO_BANNER_PATH = '/src/assets/images/hero_app_bazar_banner_1798451693116.jpg';
export const EBOOKS_COVER_PATH = '/src/assets/images/ebooks_library_cover_1798451697022.jpg';
export const COURSES_COVER_PATH = '/src/assets/images/courses_studio_banner_1798451695400.jpg';
export const BLOG_COVER_PATH = '/src/assets/images/blog_editorial_banner_1798451699338.jpg';

export const SEED_SETTINGS: SiteSettings = {
  brandName: 'App Bazar',
  logoUrl: DEFAULT_LOGO_PATH,
  heroTitle: 'Find your next download',
  heroSubtitle: 'Explore free software and apps',
  heroBannerUrl: HERO_BANNER_PATH,
  footerAbout:
    'App Bazar is an independent directory highlighting free and open-source software across Windows, Android, Mac, and Linux. Every download button links straight to the developer’s official website.',
  advertiseText:
    'We welcome open-source sponsorships, ethical privacy-respecting tool listings, and educational partner placements. No pop-ups, trackers, or misleading download buttons. Reach out through the Contact page with your product URL and campaign goals.',
  copyrightText: '© 2026 App Bazar. Links go directly to official developers.',
  socialLinks: {
    facebook: 'https://facebook.com',
    instagram: 'https://instagram.com',
    twitter: 'https://x.com',
    whatsapp: 'https://wa.me/8801993438786',
    telegram: 'https://t.me',
    github: 'https://github.com',
    youtube: 'https://youtube.com',
  },
  chatbotWelcome:
    'হাই! কোন কাজের জন্য অ্যাপ লাগবে বা আপনার PC/ফোনের কনফিগারেশন (CPU, GPU, RAM) বলুন, আমি সঠিক অ্যাপ ও লিংক বলে দিচ্ছি।',
  chatbotEnabled: true,
};

export const SEED_CATEGORIES: CategoryItem[] = [
  { id: 'cat-browsers', slug: 'browsers', name: 'Browsers', description: 'Fast, private, and open web browsers for daily browsing.', iconKey: 'globe', order: 1 },
  { id: 'cat-messaging', slug: 'messaging', name: 'Messaging', description: 'Encrypted chat, voice, and team messaging applications.', iconKey: 'message', order: 2 },
  { id: 'cat-audio-video', slug: 'audio-video', name: 'Audio & Video', description: 'Media players, video editors, screen recorders, and audio studios.', iconKey: 'video', order: 3 },
  { id: 'cat-file-transfer', slug: 'file-transfer', name: 'File Transfer', description: 'Local sharing, FTP/SFTP clients, and download managers.', iconKey: 'transfer', order: 4 },
  { id: 'cat-photos-design', slug: 'photos-design', name: 'Photos & Design', description: 'Photo editors, vector illustration, 3D modeling, and raw tools.', iconKey: 'image', order: 5 },
  { id: 'cat-office', slug: 'office', name: 'Office', description: 'Documents, spreadsheets, PDF readers, and note-taking suites.', iconKey: 'file', order: 6 },
  { id: 'cat-compression', slug: 'compression', name: 'Compression', description: 'Fast ZIP, 7Z, RAR, and TAR archiving tools.', iconKey: 'archive', order: 7 },
  { id: 'cat-developer-tools', slug: 'developer-tools', name: 'Developer Tools', description: 'Code editors, Git clients, API testers, and terminals.', iconKey: 'code', order: 8 },
  { id: 'cat-system-utilities', slug: 'system-utilities', name: 'System Utilities', description: 'Disk analyzers, backup tools, password managers, and tweaks.', iconKey: 'wrench', order: 9 },
  { id: 'cat-games', slug: 'games', name: 'Games', description: 'Free open-source strategy, racing, and puzzle games.', iconKey: 'gamepad', order: 10 },
  { id: 'cat-linux', slug: 'linux', name: 'Linux', description: 'Popular desktop distributions and Linux-first open utilities.', iconKey: 'terminal', order: 11 },
];

export const SEED_SOFTWARE: SoftwareItem[] = [];

export const SEED_CONTENT: ContentEntry[] = [
  // About Page
  {
    id: 'about-main',
    type: 'about',
    title: 'About App Bazar',
    summary: 'A clean, trustworthy directory built to help everyone discover free and open-source software.',
    body: 'App Bazar was created to make finding free, legal, and open-source software simple for students, creators, developers, and everyday computer users.\n\nUnlike crowded download portals filled with deceptive mirror links and bundled installers, App Bazar never re-hosts executable files. Every single download button points straight to the official developer website or release page.\n\nOur directory supports instant search, platform filters, and a built-in AI assistant (App Bazar Chat Help) that understands English, Bangla (বাংলা), and Banglish queries.\n\nAdministrators can manage listings, categories, user accounts, sub-admins, feedback replies, analytics, and site branding directly from the dashboard.',
    author: 'App Bazar Team',
    publishedAt: '2026-01-01T00:00:00Z',
    coverUrl: HERO_BANNER_PATH,
    metaLabel: 'Mission · Free & Open Directory',
  },
];

export const SEED_MESSAGES: ContactMessage[] = [];

export const SEED_REQUESTS: SoftwareRequest[] = [];
