import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  SEED_CATEGORIES,
  SEED_CONTENT,
  SEED_SETTINGS,
  SEED_SOFTWARE,
} from './src/data/seedData.ts';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AdminNotification,
  CategoryItem,
  ContentEntry,
  Platform,
  SiteSettings,
  SoftwareItem,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Both Firebase and Supabase are intentionally disabled.
const FIREBASE_ENABLED = false;
const SUPABASE_ENABLED = false;

function getSupabaseClient(_requireServiceRole = false): SupabaseClient | null {
  return null;
}

// --- Supabase row mappers ---
function mapSupabaseCategory(row: Record<string, unknown>): CategoryItem {
  return {
    id: String(row.id || ''),
    slug: String(row.slug || ''),
    name: String(row.name || ''),
    description: String(row.description || ''),
    iconKey: String(row.icon_key || 'globe'),
    order: Number(row.display_order || 0),
  };
}

function mapSupabaseSoftware(row: Record<string, unknown>): SoftwareItem {
  return {
    id: String(row.id || ''),
    name: String(row.name || ''),
    categoryId: String(row.category_id || ''),
    version: String(row.version || 'Latest'),
    architecture: (row.architecture || '64-bit') as SoftwareItem['architecture'],
    size: String(row.size || 'Varies'),
    platforms: Array.isArray(row.platforms) ? (row.platforms as Platform[]) : ['Windows'],
    isNew: Boolean(row.is_new),
    shortDescription: String(row.short_description || ''),
    description: String(row.description || ''),
    systemRequirements: String(row.system_requirements || ''),
    officialUrl: String(row.official_url || ''),
    directDownloadUrl: row.direct_download_url ? String(row.direct_download_url) : undefined,
    iconUrl: String(row.icon_url || ''),
    developer: String(row.developer || ''),
    license: String(row.license || 'Free'),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    downloadCount: Number(row.download_count || 0),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapSupabaseContent(row: Record<string, unknown>): ContentEntry {
  return {
    id: String(row.id || ''),
    type: (row.type || 'blog') as ContentEntry['type'],
    title: String(row.title || ''),
    summary: String(row.summary || ''),
    body: String(row.body || ''),
    author: String(row.author || 'App Bazar'),
    publishedAt: String(row.published_at || new Date().toISOString()),
    externalUrl: row.external_url ? String(row.external_url) : undefined,
    coverUrl: row.cover_url ? String(row.cover_url) : undefined,
    metaLabel: row.meta_label ? String(row.meta_label) : undefined,
  };
}

function mapSupabaseSettings(row: Record<string, unknown>): SiteSettings {
  const social = (row.social_links || {}) as Record<string, unknown>;
  return {
    brandName: String(row.brand_name || 'App Bazar'),
    logoUrl: String(row.logo_url || ''),
    heroTitle: String(row.hero_title || 'Find your next download'),
    heroSubtitle: String(row.hero_subtitle || ''),
    heroBannerUrl: String(row.hero_banner_url || ''),
    footerAbout: String(row.footer_about || ''),
    advertiseText: String(row.advertise_text || ''),
    copyrightText: String(row.copyright_text || ''),
    socialLinks: {
      facebook: String(social.facebook || 'https://facebook.com'),
      instagram: String(social.instagram || 'https://instagram.com'),
      twitter: String(social.twitter || 'https://x.com'),
      whatsapp: String(social.whatsapp || 'https://wa.me/8801993438786'),
      telegram: String(social.telegram || 'https://t.me'),
      github: String(social.github || ''),
      youtube: String(social.youtube || ''),
    },
    chatbotWelcome: String(row.chatbot_welcome || 'What kind of software do you need?'),
    chatbotEnabled: row.chatbot_enabled !== false,
  };
}

let cachedGenAi: GoogleGenAI | null = null;
let cachedGenAiKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!cachedGenAi || cachedGenAiKey !== apiKey) {
    cachedGenAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedGenAiKey = apiKey;
  }
  return cachedGenAi;
}

const SLANG_PATTERN =
  /\b(fuck|shit|bitch|asshole|bastard|dick|idiot|stupid|moron|dumb|cunt|whore|slut|motherfucker|mc|bc|bal|shala|choda|magi|khanki|harami|bokachoda|kuttar|chud|randi|gali|suar|gadha)\b/i;

// --- Firestore REST helpers (disabled) ---
async function fetchFirestoreCollection<T>(_collectionName: string, _pageSize = 200): Promise<T[]> {
  return [];
}

async function fetchFirestoreDoc<T>(_collectionName: string, _docId: string): Promise<T | null> {
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // --- Health & Integration Status ---
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'app-bazar-api',
      firebase: {
        enabled: FIREBASE_ENABLED,
        configured: false,
      },
      supabase: {
        enabled: SUPABASE_ENABLED,
        configured: false,
        writeEnabled: false,
      },
    });
  });

  // --- Categories ---
  app.get('/api/categories', async (_req, res) => {
    try {
      const sb = getSupabaseClient(false);
      if (sb) {
        const { data, error } = await sb
          .from('categories')
          .select('*')
          .order('display_order', { ascending: true });
        if (!error && data && data.length > 0) {
          res.json({ categories: data.map(mapSupabaseCategory), source: 'supabase' });
          return;
        }
      }

      const live = await fetchFirestoreCollection<CategoryItem>('categories', 50);
      const list = (live.length > 0 ? live : SEED_CATEGORIES).sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0)
      );
      res.json({ categories: list, source: live.length > 0 ? 'firestore' : 'seed' });
    } catch {
      res.status(500).json({ error: 'Failed to load categories' });
    }
  });

  // --- Software List & Filter ---
  app.get('/api/software', async (req, res) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const platform = typeof req.query.platform === 'string' ? req.query.platform.trim() : '';
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      let list: SoftwareItem[] = [];
      let source: 'supabase' | 'firestore' | 'seed' = 'seed';

      const sb = getSupabaseClient(false);
      if (sb) {
        const { data, error } = await sb.from('software').select('*').limit(250);
        if (!error && data && data.length > 0) {
          list = data.map(mapSupabaseSoftware);
          source = 'supabase';
        }
      }

      if (list.length === 0) {
        const live = await fetchFirestoreCollection<SoftwareItem>('software', 250);
        if (live.length > 0) {
          list = live;
          source = 'firestore';
        } else {
          list = SEED_SOFTWARE;
          source = 'seed';
        }
      }

      if (category) {
        list = list.filter((s) => s.categoryId === category);
      }
      if (platform) {
        list = list.filter((s) =>
          (s.platforms || []).some((p) => p.toLowerCase() === platform.toLowerCase())
        );
      }
      if (q) {
        list = list.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.shortDescription.toLowerCase().includes(q) ||
            (s.tags || []).some((t) => t.toLowerCase().includes(q))
        );
      }

      res.json({ total: list.length, software: list, source });
    } catch {
      res.status(500).json({ error: 'Failed to load software catalog' });
    }
  });

  // --- Single Software Detail ---
  app.get('/api/software/:id', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const sb = getSupabaseClient(false);
      if (sb) {
        const { data, error } = await sb.from('software').select('*').eq('id', id).maybeSingle();
        if (!error && data) {
          res.json({ software: mapSupabaseSoftware(data), source: 'supabase' });
          return;
        }
      }

      const live = await fetchFirestoreDoc<SoftwareItem>('software', id);
      const item = live || SEED_SOFTWARE.find((s) => s.id === id) || null;
      if (!item) {
        res.status(404).json({ error: 'Software not found' });
        return;
      }
      res.json({ software: item, source: live ? 'firestore' : 'seed' });
    } catch {
      res.status(500).json({ error: 'Failed to load software details' });
    }
  });

  // --- Content (E-books, Courses, Blog, About) ---
  app.get('/api/content', async (req, res) => {
    try {
      const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';
      let list: ContentEntry[] = [];
      let source: 'supabase' | 'firestore' | 'seed' = 'seed';

      const sb = getSupabaseClient(false);
      if (sb) {
        const { data, error } = await sb.from('content_entries').select('*').limit(100);
        if (!error && data && data.length > 0) {
          list = data.map(mapSupabaseContent);
          source = 'supabase';
        }
      }

      if (list.length === 0) {
        const live = await fetchFirestoreCollection<ContentEntry>('content', 100);
        if (live.length > 0) {
          list = live;
          source = 'firestore';
        } else {
          list = SEED_CONTENT;
          source = 'seed';
        }
      }

      if (type) {
        list = list.filter((c) => c.type === type);
      }
      res.json({ content: list, source });
    } catch {
      res.status(500).json({ error: 'Failed to load content' });
    }
  });

  // --- Site Settings ---
  app.get('/api/settings', async (_req, res) => {
    try {
      const sb = getSupabaseClient(false);
      if (sb) {
        const { data, error } = await sb
          .from('site_settings')
          .select('*')
          .eq('id', 'main')
          .maybeSingle();
        if (!error && data) {
          res.json({ settings: mapSupabaseSettings(data), source: 'supabase' });
          return;
        }
      }

      const live = await fetchFirestoreDoc<SiteSettings>('settings', 'main');
      res.json({ settings: live || SEED_SETTINGS, source: live ? 'firestore' : 'seed' });
    } catch {
      res.status(500).json({ error: 'Failed to load settings' });
    }
  });

  // --- Stats ---
  app.get('/api/stats', async (_req, res) => {
    try {
      const sb = getSupabaseClient(false);
      if (sb) {
        const [swRes, catRes] = await Promise.all([
          sb.from('software').select('download_count'),
          sb.from('categories').select('id', { count: 'exact', head: true }),
        ]);
        if (!swRes.error && swRes.data && swRes.data.length > 0) {
          const downloadClicks = swRes.data.reduce(
            (sum, row) => sum + Number((row as { download_count?: number }).download_count || 0),
            0
          );
          res.json({
            totalSoftware: swRes.data.length,
            totalCategories: catRes.count ?? SEED_CATEGORIES.length,
            downloadClicks,
            source: 'supabase',
          });
          return;
        }
      }

      const liveSw = await fetchFirestoreCollection<SoftwareItem>('software', 250);
      const liveCat = await fetchFirestoreCollection<CategoryItem>('categories', 50);
      const swList = liveSw.length > 0 ? liveSw : SEED_SOFTWARE;
      const catList = liveCat.length > 0 ? liveCat : SEED_CATEGORIES;
      const downloadClicks = swList.reduce((sum, item) => sum + (Number(item.downloadCount) || 0), 0);
      res.json({
        totalSoftware: swList.length,
        totalCategories: catList.length,
        downloadClicks,
        source: liveSw.length > 0 ? 'firestore' : 'seed',
      });
    } catch {
      res.status(500).json({ error: 'Failed to load stats' });
    }
  });

  // --- Supabase Write Endpoints (Server-Side Proxy) ---
  app.post('/api/downloads', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const softwareId = String(body.softwareId || '').trim().slice(0, 128);
    const softwareName = String(body.softwareName || '').trim().slice(0, 120);
    const platform = String(body.platform || 'Windows').trim().slice(0, 40);
    const userId = String(body.userId || 'visitor').trim().slice(0, 128);
    const id = String(body.id || `dl-${Date.now()}`).trim().slice(0, 128);

    if (!softwareId || !softwareName) {
      res.status(400).json({ error: 'Missing softwareId or softwareName' });
      return;
    }

    const sb = getSupabaseClient(true);
    if (!sb) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }

    try {
      await sb.from('download_logs').insert({
        id,
        user_id: userId,
        software_id: softwareId,
        software_name: softwareName,
        platform,
      });

      const { data: current } = await sb
        .from('software')
        .select('download_count')
        .eq('id', softwareId)
        .maybeSingle();
      if (current) {
        const nextCount = Number((current as { download_count?: number }).download_count || 0) + 1;
        await sb.from('software').update({ download_count: nextCount }).eq('id', softwareId);
      }

      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(500).json({ error: 'Failed to log download in Supabase' });
    }
  });

  app.get('/api/contact', async (_req, res) => {
    const sb = getSupabaseClient(true) || getSupabaseClient(false);
    if (!sb) {
      res.json({ feedback: [], messages: [], source: 'local' });
      return;
    }

    try {
      const [{ data, error }, { data: replyRows }, { data: likeRows }] = await Promise.all([
        sb
          .from('contact_messages')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
        sb
          .from('software_requests')
          .select('*')
          .eq('user_id', 'feedback-reply')
          .order('created_at', { ascending: true })
          .limit(400),
        sb
          .from('software_requests')
          .select('software_name, official_url')
          .eq('user_id', 'feedback-like')
          .limit(1000),
      ]);
      if (error || !data) {
        res.json({ feedback: [], messages: [], source: 'local' });
        return;
      }

      const likesByParent = new Map<string, Set<string>>();
      for (const l of likeRows || []) {
        const parentId = String(l.software_name || '');
        const liker = String(l.official_url || '');
        if (!parentId || !liker) continue;
        const set = likesByParent.get(parentId) || new Set<string>();
        set.add(liker);
        likesByParent.set(parentId, set);
      }

      const repliesByParent = new Map<
        string,
        Array<{
          id: string;
          parentMessageId: string;
          authorName: string;
          authorRole: 'admin' | 'customer' | 'visitor';
          mentionName?: string;
          message: string;
          createdAt: string;
        }>
      >();
      for (const r of replyRows || []) {
        const parentId = String(r.software_name || '');
        if (!parentId) continue;
        const list = repliesByParent.get(parentId) || [];
        list.push({
          id: String(r.id || ''),
          parentMessageId: parentId,
          authorName: String(r.user_name || 'Member'),
          authorRole: (r.platform === 'admin' || r.platform === 'customer' ? r.platform : 'visitor') as
            | 'admin'
            | 'customer'
            | 'visitor',
          mentionName: r.official_url ? String(r.official_url) : undefined,
          message: String(r.reason || ''),
          createdAt: String(r.created_at || new Date().toISOString()),
        });
        repliesByParent.set(parentId, list);
      }

      const messages = data.map((row) => {
        const id = String(row.id || '');
        const colReplies = Array.isArray((row as { replies?: unknown }).replies)
          ? ((row as { replies?: unknown[] }).replies as Array<{
              id: string;
              parentMessageId: string;
              authorName: string;
              authorRole: 'admin' | 'customer' | 'visitor';
              mentionName?: string;
              message: string;
              createdAt: string;
            }>)
          : [];
        const fallbackReplies = repliesByParent.get(id) || [];
        const mergedMap = new Map<string, (typeof fallbackReplies)[number]>();
        for (const r of colReplies) mergedMap.set(r.id, r);
        for (const r of fallbackReplies) mergedMap.set(r.id, r);

        const rawSubject = String(row.subject || 'User Feedback');
        const uidMatch = /^uid:([^\s|]+)/.exec(rawSubject);
        const authorUserId = uidMatch ? uidMatch[1] : undefined;
        const likeSet = likesByParent.get(id);

        return {
          id,
          name: String(row.name || 'Visitor'),
          email: String(row.email || 'feedback@appbazar.local'),
          subject: uidMatch ? 'User Feedback' : rawSubject,
          message: String(row.message || ''),
          authorRole: (row.email === 'admin@appbazar.local' ? 'admin' : authorUserId ? 'customer' : 'visitor') as
            | 'admin'
            | 'customer'
            | 'visitor',
          authorUserId,
          likesCount: likeSet ? likeSet.size : 0,
          likedBy: likeSet ? Array.from(likeSet) : [],
          replies: Array.from(mergedMap.values()).sort((a, b) =>
            a.createdAt.localeCompare(b.createdAt)
          ),
          status: (row.status === 'read' || row.status === 'replied' ? row.status : 'unread') as
            | 'unread'
            | 'read'
            | 'replied',
          createdAt: String(row.created_at || new Date().toISOString()),
        };
      });

      const feedback = messages.map((m) => ({
        id: m.id,
        name: m.name,
        message: m.message,
        likesCount: m.likesCount,
        replies: m.replies,
        createdAt: m.createdAt,
      }));
      res.json({ feedback, messages, source: 'supabase' });
    } catch {
      res.json({ feedback: [], messages: [], source: 'local' });
    }
  });

  app.post('/api/contact', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const id = String(body.id || `msg-${Date.now()}`).trim().slice(0, 128);
    const name = String(body.name || '').trim().slice(0, 100);
    const email = String(body.email || 'feedback@appbazar.local').trim().slice(0, 150);
    const authorUserId = String(body.authorUserId || '').trim().slice(0, 100);
    const subject = authorUserId ? `uid:${authorUserId}` : String(body.subject || 'User Feedback').trim().slice(0, 160);
    const message = String(body.message || '').trim().slice(0, 2000);

    if (!name || message.length < 2) {
      res.status(400).json({ error: 'Invalid feedback payload' });
      return;
    }

    const sb = getSupabaseClient(true);
    if (!sb) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }

    try {
      const { error } = await sb.from('contact_messages').insert({
        id,
        name,
        email,
        subject,
        message,
        status: 'unread',
      });
      if (error) {
        res.status(500).json({ error: 'Could not save message to Supabase' });
        return;
      }
      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(500).json({ error: 'Could not save message to Supabase' });
    }
  });

  app.post('/api/contact/:id/reply', async (req, res) => {
    const parentId = String(req.params.id || '').trim().slice(0, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    const replyId = String(body.id || `rep-${Date.now()}`).trim().slice(0, 128);
    const authorName = String(body.authorName || 'Member').trim().slice(0, 100);
    const authorRole =
      body.authorRole === 'admin' || body.authorRole === 'customer' ? body.authorRole : 'visitor';
    const mentionName = String(body.mentionName || '').trim().slice(0, 100);
    const message = String(body.message || '').trim().slice(0, 2000);

    if (!parentId || !authorName || message.length < 1) {
      res.status(400).json({ error: 'Invalid reply payload' });
      return;
    }

    const sb = getSupabaseClient(true);
    if (!sb) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }

    try {
      // Persist reply cleanly using software_requests channel so no schema migration block occurs
      await sb.from('software_requests').insert({
        id: replyId,
        user_id: 'feedback-reply',
        user_name: authorName,
        software_name: parentId,
        platform: authorRole,
        official_url: mentionName,
        reason: message,
        status: 'approved',
      });
      if (authorRole === 'admin') {
        await sb.from('contact_messages').update({ status: 'replied' }).eq('id', parentId);
      }
      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(202).json({ ok: true, persistedToSupabase: false });
    }
  });

  app.post('/api/contact/:id/like', async (req, res) => {
    const parentId = String(req.params.id || '').trim().slice(0, 128);
    const body = (req.body || {}) as Record<string, unknown>;
    const actorId = String(body.actorId || '').trim().slice(0, 100);
    const liked = Boolean(body.liked);

    if (!parentId || !actorId) {
      res.status(400).json({ error: 'Invalid like payload' });
      return;
    }

    const sb = getSupabaseClient(true);
    if (!sb) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }

    try {
      const likeId = `like_${parentId}_${actorId}`.slice(0, 128);
      if (liked) {
        await sb.from('software_requests').upsert({
          id: likeId,
          user_id: 'feedback-like',
          user_name: actorId.slice(0, 80),
          software_name: parentId,
          platform: 'love',
          official_url: actorId,
          reason: 'love',
          status: 'approved',
        });
      } else {
        await sb
          .from('software_requests')
          .delete()
          .eq('user_id', 'feedback-like')
          .eq('software_name', parentId)
          .eq('official_url', actorId);
      }
      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(202).json({ ok: true, persistedToSupabase: false });
    }
  });

  app.delete('/api/contact/:id', async (req, res) => {
    const id = String(req.params.id || '').trim().slice(0, 128);
    const sb = getSupabaseClient(true);
    if (!sb || !id) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }

    try {
      await Promise.all([
        sb.from('contact_messages').delete().eq('id', id),
        sb.from('software_requests').delete().eq('user_id', 'feedback-reply').eq('software_name', id),
        sb.from('software_requests').delete().eq('user_id', 'feedback-like').eq('software_name', id),
      ]);
      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(500).json({ error: 'Could not delete message from Supabase' });
    }
  });

  // --- Admin Missing-App Notifications ---
  app.get('/api/notifications', async (_req, res) => {
    const sb = getSupabaseClient(true);
    if (!sb) {
      res.json({ notifications: [], source: 'local' });
      return;
    }

    try {
      const { data, error } = await sb
        .from('admin_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (!error && data) {
        const notifications: AdminNotification[] = data.map((row) => ({
          id: String(row.id || ''),
          appName: String(row.app_name || ''),
          userQuery: String(row.user_query || ''),
          platform: (row.platform || 'Cross-Platform') as Platform | 'Cross-Platform',
          status: row.status === 'resolved' ? 'resolved' : 'unread',
          createdAt: String(row.created_at || new Date().toISOString()),
        }));
        res.json({ notifications, source: 'supabase' });
        return;
      }

      // Fallback if admin_notifications table hasn't been created yet: read chatbot alerts from software_requests
      const reqRes = await sb
        .from('software_requests')
        .select('*')
        .eq('user_id', 'chatbot-alert')
        .order('created_at', { ascending: false })
        .limit(100);
      if (!reqRes.error && reqRes.data) {
        const notifications: AdminNotification[] = reqRes.data.map((row) => ({
          id: String(row.id || ''),
          appName: String(row.software_name || ''),
          userQuery: String(row.reason || ''),
          platform: (row.platform || 'Cross-Platform') as Platform | 'Cross-Platform',
          status: row.status === 'approved' ? 'resolved' : 'unread',
          createdAt: String(row.created_at || new Date().toISOString()),
        }));
        res.json({ notifications, source: 'supabase-requests' });
        return;
      }
      res.json({ notifications: [], source: 'local' });
    } catch {
      res.json({ notifications: [], source: 'local' });
    }
  });

  app.post('/api/notifications', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const id = String(body.id || `notif-${Date.now()}`).trim().slice(0, 128);
    const appName = String(body.appName || '').trim().slice(0, 140);
    const userQuery = String(body.userQuery || appName).trim().slice(0, 500);
    const platform = String(body.platform || 'Cross-Platform').trim().slice(0, 40);

    if (!appName) {
      res.status(400).json({ error: 'Missing appName' });
      return;
    }

    const sb = getSupabaseClient(true);
    if (!sb) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }

    try {
      const { error } = await sb.from('admin_notifications').insert({
        id,
        app_name: appName,
        user_query: userQuery,
        platform,
        status: 'unread',
      });
      if (!error) {
        res.json({ ok: true, persistedToSupabase: true });
        return;
      }

      // Fallback into software_requests if user has not re-run updated schema.sql yet
      const fbRes = await sb.from('software_requests').insert({
        id,
        user_id: 'chatbot-alert',
        user_name: 'Chatbot Visitor',
        software_name: appName.slice(0, 120),
        platform,
        official_url: '',
        reason: `Missing app query: ${userQuery}`,
        status: 'pending',
      });
      if (!fbRes.error) {
        res.json({ ok: true, persistedToSupabase: true, fallback: true });
        return;
      }
      res.status(202).json({ ok: true, persistedToSupabase: false });
    } catch {
      res.status(202).json({ ok: true, persistedToSupabase: false });
    }
  });

  app.patch('/api/notifications/:id', async (req, res) => {
    const id = String(req.params.id || '').trim().slice(0, 128);
    const status = req.body?.status === 'resolved' ? 'resolved' : 'unread';
    const sb = getSupabaseClient(true);
    if (!sb || !id) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }

    try {
      const { error } = await sb.from('admin_notifications').update({ status }).eq('id', id);
      if (error) {
        await sb
          .from('software_requests')
          .update({ status: status === 'resolved' ? 'approved' : 'pending' })
          .eq('id', id);
      }
      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(500).json({ error: 'Could not update notification' });
    }
  });

  app.delete('/api/notifications/:id', async (req, res) => {
    const id = String(req.params.id || '').trim().slice(0, 128);
    const sb = getSupabaseClient(true);
    if (!sb || !id) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }

    try {
      const { error } = await sb.from('admin_notifications').delete().eq('id', id);
      if (error) {
        await sb.from('software_requests').delete().eq('id', id);
      }
      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(500).json({ error: 'Could not delete notification' });
    }
  });

  // --- Gemini AI Software & Hardware Assistant ---
  app.post('/api/chat', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const message = String(body.message || '').trim().slice(0, 1200);
    const lang = body.lang === 'bn' ? 'bn' : 'en';
    const history = Array.isArray(body.history)
      ? body.history
          .slice(-8)
          .map((h) => {
            const row = h as { sender?: string; text?: string };
            return `${row.sender === 'user' ? 'User' : 'Assistant'}: ${String(row.text || '').slice(0, 350)}`;
          })
          .join('\n')
      : '';
    const catalogRaw = Array.isArray(body.softwareCatalog) ? body.softwareCatalog : [];

    if (!message) {
      res.status(400).json({ error: 'Empty message' });
      return;
    }

    // Immediate slang / profanity protection
    if (SLANG_PATTERN.test(message)) {
      res.json({
        reply: "Sorry sir, for my fault — please don't use slang.",
        recommendedAppIds: [],
        notInCatalogApps: [],
        askForSimilar: false,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini AI is not configured on the server.' });
      return;
    }

    const wantsDetail =
      /(explain|detail|details|more info|elaborate|step by step|bistarito|boro kore|bujhaye|বিস্তারিত|বড় করে|বুঝিয়ে)/i.test(
        message
      );

    const catalogLines = (catalogRaw.length > 0 ? catalogRaw : SEED_SOFTWARE)
      .slice(0, 80)
      .map((item) => {
        const s = item as Partial<SoftwareItem>;
        return `${s.id}|${s.name}|${(s.platforms || []).join(',')}|${s.architecture || '64-bit'}|${(s.systemRequirements || '').slice(0, 75)}`;
      })
      .join('\n');

    const responseLangRule =
      lang === 'bn'
        ? 'Language: BANGLA (বাংলা script). Keep app names & technical terms (CPU, GPU, RAM, 64-bit) in English.'
        : 'Language: ENGLISH.';

    const outOfTopicPhrase =
      lang === 'bn'
        ? 'Sorry sir, আমার এই বিষয়ে জানা নেই তাই আমি বলতে পারব না।'
        : 'Sorry sir, amar ei bisoye jana nei tai ami bolte parbo na.';

    const lengthRule = wantsDetail
      ? 'The user asked for a detailed explanation: give a clear, thorough 8-12 line response.'
      : 'Keep the reply concise, direct, and simple: around 4-6 short lines max (easy to read fast, never long essays).';

    const systemInstruction = `You are "App Bazar Chat Help", the software & PC spec advisor for App Bazar.
${responseLangRule}

RULES:
1. SLANG: If profanity/insult -> reply strictly: "Sorry sir, for my fault — please don't use slang." and empty arrays.
2. OUT-OF-TOPIC: If unrelated to software/apps/PC/phone specs/App Bazar -> reply strictly: "${outOfTopicPhrase}" and empty arrays.
3. TASKS & SIMILAR APPS: Tell which app fits the task, what it does, and ask if they want similar apps (askForSimilar=true).
4. AVAILABILITY: Check Catalog (id|name|platforms|arch|sysReq). If available -> confirm & include id(s) in recommendedAppIds (max 3) so they get the direct link card. If missing -> state it is not added yet AND list missing app name(s) in notInCatalogApps to alert admin immediately.
5. HARDWARE SPECS: From any CPU/GPU/RAM/OS mentioned, advise the exact suitable app, build/architecture (32/64-bit, lightweight), whether available, and its id if in catalog.
6. LENGTH: ${lengthRule}

CATALOG:
${catalogLines}`;

    const promptInput = history ? `History:\n${history}\nUser: ${message}` : message;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: promptInput,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'minimal',
          max_output_tokens: wantsDetail ? 850 : 340,
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              recommendedAppIds: { type: 'array', items: { type: 'string' } },
              notInCatalogApps: { type: 'array', items: { type: 'string' } },
              askForSimilar: { type: 'boolean' },
            },
            required: ['reply', 'recommendedAppIds', 'notInCatalogApps', 'askForSimilar'],
          },
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawText) as {
        reply?: string;
        recommendedAppIds?: string[];
        notInCatalogApps?: string[];
        askForSimilar?: boolean;
      };

      res.json({
        reply: String(parsed.reply || '').trim(),
        recommendedAppIds: Array.isArray(parsed.recommendedAppIds)
          ? parsed.recommendedAppIds.map(String).slice(0, 4)
          : [],
        notInCatalogApps: Array.isArray(parsed.notInCatalogApps)
          ? parsed.notInCatalogApps.map(String).filter((s) => s.trim().length > 1).slice(0, 3)
          : [],
        askForSimilar: Boolean(parsed.askForSimilar),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gemini chat failed';
      res.status(502).json({ error: msg });
    }
  });

  // --- Sub-Admin Activity Logs ---
  app.get('/api/subadmin-logs', async (_req, res) => {
    const sb = getSupabaseClient(true);
    if (!sb) {
      res.json({ logs: [], source: 'local' });
      return;
    }
    try {
      const { data, error } = await sb
        .from('software_requests')
        .select('*')
        .eq('user_id', 'subadmin-log')
        .order('created_at', { ascending: false })
        .limit(250);
      if (error || !data) {
        res.json({ logs: [], source: 'local' });
        return;
      }
      const logs = data.map((row) => {
        const nameRaw = String(row.user_name || '');
        const sep = nameRaw.indexOf('|');
        const subAdminName = sep >= 0 ? nameRaw.slice(0, sep) : nameRaw;
        const subAdminLoginId = sep >= 0 ? nameRaw.slice(sep + 1) : '';
        return {
          id: String(row.id || ''),
          subAdminId: String(row.official_url || ''),
          subAdminLoginId,
          subAdminName,
          action: String(row.software_name || ''),
          details: String(row.reason || ''),
          createdAt: String(row.created_at || new Date().toISOString()),
        };
      });
      res.json({ logs, source: 'supabase' });
    } catch {
      res.json({ logs: [], source: 'local' });
    }
  });

  app.post('/api/subadmin-logs', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const id = String(body.id || `salog-${Date.now()}`).trim().slice(0, 128);
    const subAdminId = String(body.subAdminId || '').trim().slice(0, 128);
    const subAdminLoginId = String(body.subAdminLoginId || '').trim().slice(0, 80);
    const subAdminName = String(body.subAdminName || 'Sub-Admin').trim().slice(0, 80);
    const action = String(body.action || 'Action').trim().slice(0, 120);
    const details = String(body.details || '').trim().slice(0, 900);

    if (!subAdminId || !action) {
      res.status(400).json({ error: 'Missing subAdminId or action' });
      return;
    }

    const sb = getSupabaseClient(true);
    if (!sb) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }
    try {
      await sb.from('software_requests').insert({
        id,
        user_id: 'subadmin-log',
        user_name: `${subAdminName}|${subAdminLoginId}`.slice(0, 100),
        software_name: action.slice(0, 120),
        platform: 'log',
        official_url: subAdminId,
        reason: details,
        status: 'approved',
      });
      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(202).json({ ok: true, persistedToSupabase: false });
    }
  });

  // --- Direct Admin-to-User Alert Notifications ---
  app.get('/api/user-alerts', async (_req, res) => {
    const sb = getSupabaseClient(true);
    if (!sb) {
      res.json({ alerts: [], source: 'local' });
      return;
    }
    try {
      const { data, error } = await sb
        .from('software_requests')
        .select('*')
        .eq('user_id', 'user-alert')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error || !data) {
        res.json({ alerts: [], source: 'local' });
        return;
      }
      const alerts = data.map((row) => ({
        id: String(row.id || ''),
        feedbackId: 'direct-alert',
        kind: 'admin-alert' as const,
        targetUserId: String(row.official_url || ''),
        targetUserName: String(row.software_name || ''),
        fromName: String(row.user_name || 'App Bazar Admin'),
        fromRole: 'admin' as const,
        replyText: String(row.reason || ''),
        messagePreview: 'Admin Alert',
        read: row.status === 'approved',
        createdAt: String(row.created_at || new Date().toISOString()),
      }));
      res.json({ alerts, source: 'supabase' });
    } catch {
      res.json({ alerts: [], source: 'local' });
    }
  });

  app.post('/api/user-alerts', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const id = String(body.id || `ualert-${Date.now()}`).trim().slice(0, 128);
    const targetUserId = String(body.targetUserId || '').trim().slice(0, 128);
    const targetUserName = String(body.targetUserName || '').trim().slice(0, 100);
    const fromName = String(body.fromName || 'App Bazar Admin').trim().slice(0, 100);
    const replyText = String(body.replyText || '').trim().slice(0, 1000);

    if (!targetUserId || !replyText) {
      res.status(400).json({ error: 'Missing targetUserId or message' });
      return;
    }

    const sb = getSupabaseClient(true);
    if (!sb) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }
    try {
      await sb.from('software_requests').insert({
        id,
        user_id: 'user-alert',
        user_name: fromName,
        software_name: targetUserName.slice(0, 120) || 'User',
        platform: 'alert',
        official_url: targetUserId,
        reason: replyText,
        status: 'pending',
      });
      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(202).json({ ok: true, persistedToSupabase: false });
    }
  });

  app.post('/api/user-alerts/mark-read', async (req, res) => {
    const targetUserId = String(req.body?.userId || '').trim().slice(0, 128);
    const sb = getSupabaseClient(true);
    if (!sb || !targetUserId) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }
    try {
      await sb
        .from('software_requests')
        .update({ status: 'approved' })
        .eq('user_id', 'user-alert')
        .eq('official_url', targetUserId);
      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(202).json({ ok: true, persistedToSupabase: false });
    }
  });

  app.post('/api/admin/reset-analytics', async (_req, res) => {
    const sb = getSupabaseClient(true);
    if (!sb) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }

    try {
      await Promise.all([
        sb.from('download_logs').delete().neq('id', ''),
        sb.from('admin_notifications').delete().neq('id', ''),
        sb.from('contact_messages').delete().neq('id', ''),
        sb.from('software_requests').delete().neq('user_id', 'subadmin-log'),
        sb.from('software').update({ download_count: 0 }).neq('id', ''),
      ]);
      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(202).json({ ok: true, persistedToSupabase: false });
    }
  });

  app.post('/api/requests', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const id = String(body.id || `req-${Date.now()}`).trim().slice(0, 128);
    const userId = String(body.userId || '').trim().slice(0, 128);
    const userName = String(body.userName || '').trim().slice(0, 100);
    const softwareName = String(body.softwareName || '').trim().slice(0, 120);
    const platform = String(body.platform || 'Windows').trim().slice(0, 40);
    const officialUrl = String(body.officialUrl || '').trim().slice(0, 500);
    const reason = String(body.reason || '').trim().slice(0, 1000);

    if (!userId || softwareName.length < 2) {
      res.status(400).json({ error: 'Invalid software request payload' });
      return;
    }

    const sb = getSupabaseClient(true);
    if (!sb) {
      res.status(202).json({ ok: true, persistedToSupabase: false });
      return;
    }

    try {
      const { error } = await sb.from('software_requests').insert({
        id,
        user_id: userId,
        user_name: userName,
        software_name: softwareName,
        platform,
        official_url: officialUrl,
        reason,
        status: 'pending',
      });
      if (error) {
        res.status(500).json({ error: 'Could not save request to Supabase' });
        return;
      }
      res.json({ ok: true, persistedToSupabase: true });
    } catch {
      res.status(500).json({ error: 'Could not save request to Supabase' });
    }
  });

  app.post('/api/supabase/sync', (_req, res) => {
    res.status(400).json({
      ok: false,
      disabled: true,
      error: 'Supabase is currently disabled.',
    });
  });

  // --- Frontend serving (Vite dev middleware in dev, dist/ static in prod) ---
  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`App Bazar API & server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
