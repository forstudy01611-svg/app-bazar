export type Platform = 'Windows' | 'Android' | 'Mac' | 'Linux';

export type Architecture = '64-bit' | '32-bit' | '32/64-bit' | 'Universal' | 'ARM64' | 'Cross-Platform';

export type ContentType = 'ebook' | 'course' | 'blog' | 'about';

export type UserRole = 'admin' | 'customer';

export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  iconKey: string;
  order: number;
}

export interface SoftwareItem {
  id: string;
  name: string;
  categoryId: string;
  version: string;
  architecture: Architecture;
  size: string;
  platforms: Platform[];
  isNew: boolean;
  shortDescription: string;
  description: string;
  systemRequirements: string;
  officialUrl: string;
  directDownloadUrl?: string;
  platformDownloadUrls?: Partial<Record<Platform, string>>;
  iconUrl: string;
  developer: string;
  license: string;
  tags: string[]; // English, Bangla, and Banglish keywords
  downloadCount: number;
  createdAt: string;
}

export interface ContentEntry {
  id: string;
  type: ContentType;
  title: string;
  summary: string;
  body: string;
  author: string;
  publishedAt: string;
  externalUrl?: string;
  coverUrl?: string;
  metaLabel?: string; // e.g., "PDF · Free", "6 Hours · Beginner", "5 min read"
}

export interface UserAccount {
  id: string;
  loginId: string; // e.g. sazzad or email
  email: string;
  name: string;
  role: UserRole;
  isPrimaryAdmin?: boolean;
  blocked: boolean;
  mustChangePassword?: boolean;
  passwordHash: string;
  passwordSalt: string;
  favourites: string[];
  createdAt: string;
  authProvider: 'password' | 'google';
}

export interface DownloadRecord {
  id: string;
  userId: string;
  softwareId: string;
  softwareName: string;
  platform: string;
  downloadedAt: string;
}

export interface FeedbackReply {
  id: string;
  parentMessageId: string;
  authorName: string;
  authorUserId?: string;
  authorRole: 'admin' | 'customer' | 'visitor';
  mentionName?: string;
  message: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  authorRole?: 'admin' | 'customer' | 'visitor';
  authorUserId?: string;
  likesCount?: number;
  likedBy?: string[];
  replies?: FeedbackReply[];
  status: 'unread' | 'read' | 'replied';
  createdAt: string;
}

export interface UserNotification {
  id: string;
  feedbackId: string;
  kind?: 'reply' | 'admin-alert';
  targetUserName?: string;
  targetUserId?: string;
  fromName: string;
  fromRole: 'admin' | 'user';
  replyText: string;
  messagePreview: string;
  read: boolean;
  createdAt: string;
}

export interface SubAdminActivityLog {
  id: string;
  subAdminId: string;
  subAdminLoginId: string;
  subAdminName: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface SoftwareRequest {
  id: string;
  userId: string;
  userName: string;
  softwareName: string;
  platform: Platform;
  officialUrl?: string;
  reason: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt: string;
}

export interface AdminNotification {
  id: string;
  appName: string;
  userQuery: string;
  platform: Platform | 'Cross-Platform';
  status: 'unread' | 'resolved';
  createdAt: string;
}

export interface SiteSettings {
  brandName: string;
  logoUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  heroBannerUrl: string;
  footerAbout: string;
  advertiseText: string;
  copyrightText: string;
  socialLinks: {
    facebook?: string;
    instagram?: string;
    twitter: string;
    whatsapp?: string;
    telegram: string;
    github: string;
    youtube: string;
  };
  chatbotWelcome: string;
  chatbotEnabled: boolean;
}

export type AppPage =
  | { view: 'home' }
  | { view: 'category'; categorySlug?: string; platform?: Platform }
  | { view: 'detail'; softwareId: string }
  | { view: 'ebooks' }
  | { view: 'courses' }
  | { view: 'blog' }
  | { view: 'about' }
  | { view: 'advertise' }
  | { view: 'contact' }
  | { view: 'auth' }
  | { view: 'admin'; section?: AdminSection }
  | { view: 'customer'; section?: CustomerSection }
  | { view: 'setup-guide' };

export type AdminSection =
  | 'overview'
  | 'subadmins'
  | 'software'
  | 'categories'
  | 'content'
  | 'users'
  | 'messages'
  | 'requests'
  | 'notifications'
  | 'settings'
  | 'password'
  | 'firebase-guide';

export type CustomerSection =
  | 'profile'
  | 'favourites'
  | 'history'
  | 'requests';
