import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, MessageCircle, Send, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ChatMessage, detectPlatform, runChatbotQuery } from '../lib/chatbot';
import { detectVisitorDevice } from '../lib/crypto';
import { getCategoryName, Language, TRANSLATIONS } from '../lib/i18n';
import { AppPage, CategoryItem, Platform, SiteSettings, SoftwareItem } from '../types';
import { WhatsAppOfficialIcon } from './Footer';
import { SoftwareIcon } from './SoftwareIcon';

interface ChatbotWidgetProps {
  settings: SiteSettings;
  categories: CategoryItem[];
  software: SoftwareItem[];
  lang: Language;
  onNavigate: (page: AppPage) => void;
  onMissingAppDetected?: (appName: string, userQuery: string, platform: Platform | 'Cross-Platform') => void;
}

const PLATFORM_OPTIONS: Platform[] = ['Windows', 'Android', 'Mac', 'Linux'];

export function ChatbotWidget({
  settings,
  categories,
  software,
  lang,
  onNavigate,
  onMissingAppDetected,
}: ChatbotWidgetProps) {
  const t = TRANSLATIONS[lang].chatbot;
  const bnBot = TRANSLATIONS.bn.chatbot;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const isEnglishDefaultWelcome =
    !settings.chatbotWelcome ||
    settings.chatbotWelcome === 'What kind of software do you need?' ||
    settings.chatbotWelcome ===
      'Hi! Tell me what work you need software for, or your PC/phone specs, and I will guide you.';
  const welcomeText = isEnglishDefaultWelcome ? bnBot.welcome : settings.chatbotWelcome;

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'bot',
      text: welcomeText,
      quickCategories: categories.slice(0, 5),
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === 'welcome' ? { ...m, text: welcomeText } : m))
    );
  }, [welcomeText]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, open]);

  if (!settings.chatbotEnabled) return null;

  const sendQuery = async (text: string, explicitPlatform?: Platform) => {
    const clean = text.trim();
    if (!clean || isTyping) return;

    const lastBot = [...messages].reverse().find((m) => m.sender === 'bot');
    const lastRecBot = [...messages]
      .reverse()
      .find((m) => m.sender === 'bot' && m.recommendations && m.recommendations.length > 0);
    const visitorDevice = detectVisitorDevice();
    const typedPlatform = explicitPlatform ?? detectPlatform(clean);
    const isShortPlatformReply =
      !explicitPlatform &&
      Boolean(lastBot?.askPlatform && lastBot?.pendingQuery) &&
      Boolean(typedPlatform) &&
      clean.split(/\s+/).length <= 3;

    const queryToRun = isShortPlatformReply && lastBot?.pendingQuery
      ? `${lastBot.pendingQuery} (${explicitPlatform || typedPlatform})`
      : clean;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: explicitPlatform ? `${explicitPlatform}` : clean,
    };

    const nextHistory = [...messages, userMsg].slice(-10).map((m) => ({
      sender: m.sender,
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const resp = await apiFetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryToRun,
          lang: 'bn',
          visitorDevice,
          history: nextHistory,
          categories: categories.map((c) => ({
            id: c.id,
            name: c.name,
            bnName: getCategoryName(c, 'bn'),
          })),
          softwareCatalog: software.map((s) => ({
            id: s.id,
            name: s.name,
            categoryId: s.categoryId,
            version: s.version,
            architecture: s.architecture,
            size: s.size,
            platforms: s.platforms,
            shortDescription: s.shortDescription,
            systemRequirements: s.systemRequirements,
            directDownloadUrl: s.directDownloadUrl,
            officialUrl: s.officialUrl,
          })),
        }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as {
          reply?: string;
          recommendedAppIds?: string[];
          notInCatalogApps?: string[];
          suggestedCategoryIds?: string[];
          askForSimilar?: boolean;
          suggestedFollowUps?: string[];
        };

        const recs = (data.recommendedAppIds || [])
          .map((id) => software.find((s) => s.id === id))
          .filter((s): s is SoftwareItem => Boolean(s))
          .map((s) => ({
            software: s,
            reason: `${s.version} · ${s.architecture} · ${s.platforms.join(', ')}`,
          }));

        const quickCats = (data.suggestedCategoryIds || [])
          .map((id) => categories.find((c) => c.id === id))
          .filter((c): c is CategoryItem => Boolean(c));

        const missingApps = (data.notInCatalogApps || []).filter((a) => a.trim().length > 1);
        if (missingApps.length > 0 && onMissingAppDetected) {
          const plat = typedPlatform || 'Cross-Platform';
          missingApps.forEach((appName) => {
            onMissingAppDetected(appName, clean, plat);
          });
        }

        const followUps =
          data.suggestedFollowUps && data.suggestedFollowUps.length > 0
            ? data.suggestedFollowUps
            : data.askForSimilar
              ? ['একই ধরনের আরও অ্যাপ দেখাও', 'বিস্তারিত বলো']
              : undefined;

        const aiMsg: ChatMessage = {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: data.reply || bnBot.welcome,
          recommendations: recs,
          notInCatalogApps: missingApps,
          quickCategories: quickCats.length > 0 ? quickCats : undefined,
          suggestedFollowUps: followUps,
        };
        setMessages((prev) => [...prev, aiMsg]);
        setIsTyping(false);
        return;
      }
    } catch {
      // Fall back smoothly to offline engine if server or Gemini API is unavailable
    }

    const fallbackReply = runChatbotQuery(
      queryToRun,
      software,
      categories,
      explicitPlatform ?? (isShortPlatformReply ? typedPlatform : null),
      'bn',
      {
        visitorDevice,
        history: nextHistory,
        lastRecommendations: lastRecBot?.recommendations?.map((r) => r.software),
      }
    );

    if (fallbackReply.notInCatalogApps && fallbackReply.notInCatalogApps.length > 0 && onMissingAppDetected) {
      const plat = typedPlatform || 'Cross-Platform';
      fallbackReply.notInCatalogApps.forEach((appName) => {
        onMissingAppDetected(appName, clean, plat);
      });
    }

    setMessages((prev) => [...prev, fallbackReply]);
    setIsTyping(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuery(input);
  };

  const whatsappUrl =
    settings.socialLinks.whatsapp && settings.socialLinks.whatsapp.trim().length > 0
      ? settings.socialLinks.whatsapp
      : 'https://wa.me/8801993438786';

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-2">
      {/* Chat panel */}
      {open && (
        <div
          role="dialog"
          aria-label={t.title}
          className="mb-1 w-[calc(100vw-2rem)] sm:w-[390px] h-[530px] max-h-[72vh] flex flex-col rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-700 shadow-2xl shadow-black/40 overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#084070] text-white flex items-center justify-between gap-3">
            <h2 className="font-display text-sm font-semibold">{t.title}</h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.close}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-medium'
                      : 'bg-slate-100 dark:bg-[#0C3359] text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>

                {/* Quick platform picker when no platform was mentioned */}
                {msg.askPlatform && msg.pendingQuery && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {PLATFORM_OPTIONS.map((plat) => (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => void sendQuery(msg.pendingQuery!, plat)}
                        className="rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-medium px-2.5 py-1.5 transition-colors"
                      >
                        {plat}
                      </button>
                    ))}
                  </div>
                )}

                {/* Recommended software cards with direct detail/download navigation */}
                {msg.recommendations && msg.recommendations.length > 0 && (
                  <div className="mt-2.5 w-full space-y-2">
                    {msg.recommendations.map((rec) => (
                      <button
                        key={rec.software.id}
                        type="button"
                        onClick={() => {
                          onNavigate({ view: 'detail', softwareId: rec.software.id });
                          setOpen(false);
                        }}
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-[#05192D] border border-slate-200 dark:border-slate-700/80 hover:border-sky-500 text-left transition-colors"
                      >
                        <SoftwareIcon
                          name={rec.software.name}
                          iconUrl={rec.software.iconUrl}
                          categoryId={rec.software.categoryId}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {rec.software.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                            {rec.reason}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Quick categories */}
                {msg.quickCategories && msg.quickCategories.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {msg.quickCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => void sendQuery(getCategoryName(cat, 'bn'))}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#05192D] hover:border-sky-500 text-xs font-medium text-slate-700 dark:text-slate-300 px-2.5 py-1.5 transition-colors"
                      >
                        {getCategoryName(cat, 'bn')}
                      </button>
                    ))}
                  </div>
                )}

                {/* Smart conversational follow-up suggestions */}
                {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.suggestedFollowUps.map((promptText) => (
                      <button
                        key={promptText}
                        type="button"
                        onClick={() => void sendQuery(promptText)}
                        className="rounded-lg border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-medium text-sky-700 dark:text-sky-300 px-2.5 py-1.5 transition-colors"
                      >
                        {promptText}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {isTyping && (
              <div className="flex items-start">
                <div className="rounded-xl px-3.5 py-2.5 bg-slate-100 dark:bg-[#0C3359] flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:240ms]" />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-[#082644]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.placeholder}
              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={isTyping}
              className="h-9 w-9 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 flex items-center justify-center shrink-0 transition-colors"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Stack: Chat Help Button + WhatsApp Support right underneath */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? t.close : t.button}
        className="h-11 px-4 rounded-full bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-semibold text-sm shadow-xl shadow-sky-900/30 inline-flex items-center gap-2 transition-transform active:scale-95"
      >
        {open ? <X className="h-4 w-4 shrink-0" /> : <MessageCircle className="h-4 w-4 shrink-0" />}
        <span>{open ? t.close : t.button}</span>
      </button>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.whatsappLabel}
        className="h-10 px-3.5 rounded-full bg-white dark:bg-[#082644] hover:bg-slate-50 dark:hover:bg-[#0C3359] border border-emerald-500/40 text-slate-900 dark:text-white font-semibold text-xs sm:text-sm shadow-xl shadow-black/25 inline-flex items-center gap-2 transition-transform active:scale-95"
      >
        <WhatsAppOfficialIcon className="h-5 w-5 shrink-0" />
        <span>{t.whatsappLabel}</span>
      </a>
    </div>
  );
}
