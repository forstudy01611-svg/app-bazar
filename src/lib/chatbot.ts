import { CategoryItem, Platform, SoftwareItem } from '../types';
import { getCategoryName, Language } from './i18n';

export interface ChatRecommendation {
  software: SoftwareItem;
  reason: string;
}

export interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  recommendations?: ChatRecommendation[];
  notInCatalogApps?: string[];
  askPlatform?: boolean;
  quickCategories?: CategoryItem[];
  pendingQuery?: string;
}

const SLANG_REGEX =
  /\b(fuck|shit|bitch|asshole|bastard|dick|idiot|stupid|moron|dumb|cunt|whore|slut|motherfucker|mc|bc|bal|shala|choda|magi|khanki|harami|bokachoda|kuttar|chud|randi|suar|gadha)\b/i;

const SOFTWARE_TECH_HINT =
  /(app|apps|software|softwere|program|tool|download|link|version|install|pc|laptop|desktop|computer|phone|mobile|android|windows|mac|macos|linux|ubuntu|cpu|gpu|ram|intel|amd|ryzen|nvidia|gtx|rtx|core i|i3|i5|i7|i9|graphics|ssd|hdd|bit|32-bit|64-bit|arm|browser|video|photo|audio|music|pdf|office|word|excel|zip|rar|game|code|coding|edit|player|chat|transfer|vpn|cleaner|antivirus|photoshop|premiere|capcut|filmora|after effects|blender|vlc|obs|gimp|vscode|android studio|অ্যাপ|সফটওয়্যার|ডাউনলোড|লিংক|ভার্সন|পিসি|ল্যাপটপ|কম্পিউটার|ফোন|মোবাইল|উইন্ডোজ|অ্যান্ড্রয়েড|ম্যাক|লিনাক্স|ব্রাউজার|ভিডিও|ছবি|অডিও|গেম|কোডিং|এডিট|ফাইল|পাসওয়ার্ড|সাহায্য|সাজেস্ট|recommend|suggest|alternative|similar|explain|bistarito|detail|kivabe|chai|lagbe|dorkar|korar)/i;

// Intent synonyms across English, Bangla (বাংলা), and Banglish
const INTENT_MAP: Record<string, string[]> = {
  'cat-browsers': [
    'browser', 'browsers', 'web', 'internet', 'browse', 'chrome', 'firefox', 'brave', 'net', 'website', 'adblock', 'ad free', 'surf',
    'ব্রাউজার', 'ইন্টারনেট', 'নেট', 'ওয়েব', 'ওয়েব', 'browsing', 'net chalano', 'web browser', 'internet chalano',
  ],
  'cat-messaging': [
    'chat', 'message', 'messaging', 'call', 'email', 'mail', 'talk', 'whatsapp', 'telegram', 'signal', 'team',
    'মেসেজ', 'চ্যাট', 'কথা', 'কল', 'ইমেইল', 'মেইল', 'kotha', 'sms', 'msg', 'chatting', 'kotha bola',
  ],
  'cat-audio-video': [
    'video', 'vdo', 'edit', 'editor', 'audio', 'music', 'sound', 'player', 'movie', 'mp4', 'mkv', 'record', 'screen', 'stream', 'podcast', 'obs', 'vlc', 'song', 'youtube', 'cut',
    'ভিডিও', 'এডিট', 'এডিটিং', 'অডিও', 'গান', 'রেকর্ড', 'প্লেয়ার', 'মুভি', 'সাউন্ড', 'ভয়েস',
    'video edit', 'video editor', 'video korar', 'gan', 'gaan', 'gan shona', 'video dekha', 'screen record', 'record korar', 'sound edit', 'voice record', 'montage',
  ],
  'cat-file-transfer': [
    'transfer', 'share', 'send', 'ftp', 'sftp', 'torrent', 'download', 'sync', 'airdrop', 'wifi', 'localsend',
    'ফাইল', 'শেয়ার', 'ট্রান্সফার', 'পাঠানো', 'টরেন্ট', 'ডাউনলোড', 'সিঙ্ক', 'file share', 'file pathano', 'pc to phone', 'phone to pc',
  ],
  'cat-photos-design': [
    'photo', 'pic', 'image', 'picture', 'design', 'logo', 'vector', 'draw', 'paint', '3d', 'blender', 'gimp', 'photoshop', 'illustrator', 'art', 'svg', 'retouch', 'raw',
    'ছবি', 'ফটো', 'ডিজাইন', 'লোগো', 'আঁকা', 'এডিট', 'ইমেজ', 'থ্রিডি', 'photo edit', 'chobi edit', 'logo banano', 'design korar', 'chobi',
  ],
  'cat-office': [
    'office', 'word', 'excel', 'powerpoint', 'pdf', 'doc', 'document', 'spreadsheet', 'notes', 'note', 'ebook', 'book', 'write', 'reader', 'markdown', 'slide',
    'অফিস', 'ওয়ার্ড', 'এক্সেল', 'পিডিএফ', 'নোট', 'বই', 'লেখা', 'ডকুমেন্ট', 'pdf reader', 'pdf porar', 'note likha',
  ],
  'cat-compression': [
    'zip', 'rar', '7z', 'tar', 'compress', 'extract', 'unzip', 'archive', 'unrar', 'open zip',
    'জিপ', 'আনজিপ', 'কম্প্রেস', 'রার', 'আর্কাইভ', 'খোলা', 'zip file', 'zip kholar', 'rar kholar',
  ],
  'cat-developer-tools': [
    'code', 'coding', 'developer', 'programming', 'ide', 'editor', 'git', 'api', 'database', 'sql', 'vscode', 'python', 'javascript', 'web dev', 'terminal',
    'কোড', 'কোডিং', 'প্রোগ্রামিং', 'ডেভেলপার', 'ডাটাবেস', 'code likha', 'code likhar', 'programming korar',
  ],
  'cat-system-utilities': [
    'utility', 'utilities', 'password', 'clean', 'cleaner', 'usb', 'bootable', 'iso', 'backup', 'cache', 'storage', 'security', 'tweak', 'windows tool', 'speed', 'rufus',
    'পাসওয়ার্ড', 'ক্লিনার', 'ইউটিলিটি', 'পেনড্রাইভ', 'সিকিউরিটি', 'স্টোরেজ', 'ব্যাকআপ', 'pc clean', 'pendrive', 'bootable usb', 'slow pc',
  ],
  'cat-games': [
    'game', 'games', 'play', 'gaming', 'racing', 'strategy', 'puzzle', 'offline game', 'car', 'war',
    'গেম', 'খেলা', 'রেসিং', 'গেমিং', 'game khelte', 'khela', 'gari game', 'khelte chai',
  ],
  'cat-linux': [
    'linux', 'ubuntu', 'mint', 'fedora', 'pop os', 'distro', 'os', 'operating system',
    'লিনাক্স', 'উবুন্টু', 'অপারেটিং সিস্টেম', 'linux install', 'best linux', 'ubuntu download',
  ],
};

// Popular apps not in seed catalog so offline fallback can also recognize them & notify admin
const KNOWN_EXTERNAL_APPS = [
  'photoshop', 'adobe photoshop', 'premiere', 'premiere pro', 'after effects', 'illustrator', 'capcut',
  'filmora', 'davinci resolve', 'coreldraw', 'autocad', 'matlab', 'android studio', 'pycharm',
  'intellij', 'idman', 'idm', 'internet download manager', 'winrar', 'spotify', 'discord',
  'zoom', 'teamviewer', 'anydesk', 'kmplayer', 'potplayer', 'mx player', 'kineMaster',
  'lightroom', 'canva', 'figma', 'notion', 'chrome', 'google chrome', 'edge',
];

const FILLER_WORDS = new Set([
  'i', 'want', 'need', 'find', 'me', 'a', 'an', 'the', 'for', 'to', 'best', 'free', 'good', 'software', 'softwere',
  'app', 'apps', 'program', 'tool', 'please', 'plz', 'pls', 'can', 'you', 'suggest', 'give', 'bro', 'friend', 'sir',
  'chai', 'dorkar', 'lagbe', 'lagto', 'amar', 'ekta', 'ektu', 'valo', 'bhalo', 'korte', 'korar', 'korbo', 'jono', 'jonno',
  'kono', 'ache', 'ase', 'naki', 'dao', 'den', 'bolo', 'bolun', 'vai', 'bhaiya', 'kisu', 'kichu', 'deben', 'diben', 'ki', 'ei', 'website', 'e',
  'আমার', 'একটা', 'একটু', 'ভালো', 'চাই', 'দরকার', 'লাগবে', 'সফটওয়্যার', 'অ্যাপ', 'ফ্রি', 'করার', 'জন্য', 'দাও', 'দিন', 'ভাই', 'প্লিজ', 'কি', 'আছে', 'এই', 'ওয়েবসাইটে',
]);

export function detectPlatform(text: string): Platform | null {
  const lower = text.toLowerCase();
  if (/(windows|win10|win11|win 10|win 11|\bwin\b|\bpc\b|laptop|desktop|উইন্ডোজ|পিসি|ল্যাপটপ)/.test(lower)) {
    return 'Windows';
  }
  if (/(android|androed|phone|mobile|mobail|apk|অ্যান্ড্রয়েড|ফোন|মোবাইল)/.test(lower)) {
    return 'Android';
  }
  if (/(mac|macos|macbook|apple|ম্যাক|অ্যাপল)/.test(lower)) {
    return 'Mac';
  }
  if (/(linux|ubuntu|fedora|mint|debian|লিনাক্স|উবুন্টু)/.test(lower)) {
    return 'Linux';
  }
  return null;
}

function buildDetailedReason(sw: SoftwareItem, categories: CategoryItem[], siteLang: Language): string {
  const cat = categories.find((c) => c.id === sw.categoryId);
  const catName = cat ? getCategoryName(cat, siteLang) : 'Software';
  return `${catName} · ${sw.version} (${sw.architecture}) · ${sw.size}`;
}

function scoreSoftware(
  query: string,
  tokens: string[],
  sw: SoftwareItem,
  categories: CategoryItem[],
  platform: Platform | null
): number {
  const lowerQ = query.toLowerCase();
  let score = 0;

  const nameLower = sw.name.toLowerCase();
  if (nameLower === lowerQ) {
    score += 42;
  } else if (nameLower.includes(lowerQ) && lowerQ.length >= 2) {
    score += 24;
  } else if (tokens.some((tok) => tok.length >= 3 && nameLower.includes(tok))) {
    score += 18;
  }

  const cat = categories.find((c) => c.id === sw.categoryId);
  if (cat) {
    const catEnLower = cat.name.toLowerCase();
    const catBn = getCategoryName(cat, 'bn');
    if (lowerQ === catEnLower || lowerQ === catBn || lowerQ.includes(catEnLower) || lowerQ.includes(catBn)) {
      score += 22;
    }
  }

  const catKeywords = INTENT_MAP[sw.categoryId] || [];
  for (const kw of catKeywords) {
    if (lowerQ.includes(kw)) {
      score += kw.includes(' ') ? 14 : 9;
    }
  }

  for (const tag of sw.tags) {
    const tLower = tag.toLowerCase();
    if (lowerQ.includes(tLower)) {
      score += tLower.includes(' ') ? 16 : 10;
    } else if (tokens.some((tok) => tok.length >= 3 && (tLower.includes(tok) || tok.includes(tLower)))) {
      score += 5;
    }
  }

  const descLower = `${sw.shortDescription} ${sw.description} ${sw.developer}`.toLowerCase();
  for (const tok of tokens) {
    if (tok.length >= 3 && descLower.includes(tok)) {
      score += 4;
    }
  }

  if (platform) {
    if (sw.platforms.includes(platform)) {
      if (score > 0) score += 6;
    } else {
      score = 0;
    }
  }

  return score;
}

export function runChatbotQuery(
  rawInput: string,
  softwareList: SoftwareItem[],
  categories: CategoryItem[],
  explicitPlatform?: Platform | null,
  siteLang: Language = 'en'
): ChatMessage {
  const input = rawInput.trim();
  const normalized = input.toLowerCase().replace(/[?!.,।]+/g, ' ').replace(/\s+/g, ' ').trim();
  const detectedPlatform = explicitPlatform ?? detectPlatform(input);

  // 1. Slang / abuse check
  if (SLANG_REGEX.test(normalized)) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text: "Sorry sir, for my fault — please don't use slang.",
    };
  }

  // 2. Greetings
  if (
    /^(hi|hello|hey|yo|salam|assalamualaikum|kemon acho|kemon achen|ki khobor|হাই|হ্যালো|সালাম|আসসালামু আলাইকুম|কেমন আছো|কেমন আছেন)$/.test(
      normalized
    )
  ) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? 'হাই! ভালো আছি। কোন কাজের জন্য অ্যাপ দরকার বা আপনার PC/ফোনের কনফিগারেশন (CPU, GPU, RAM, OS) বলুন—আমি সঠিক অ্যাপ, ভার্সন এবং ডাউনলোড লিংক দিয়ে সাহায্য করছি।'
          : 'Hello! I am App Bazar Chat Help. Tell me what task you need an app for, or share your PC/phone specs (CPU, GPU, RAM, OS), and I will recommend the best software, suitable version, and direct link.',
      quickCategories: categories.slice(0, 5),
    };
  }

  // 3. Thanks / Goodbye
  if (/^(thanks|thank you|thx|ty|dhonnobad|shukriya|ধন্যবাদ|থ্যাংকস)$/.test(normalized)) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? 'স্বাগতম! আপনার আর কোনো সফটওয়্যার বা পিসি স্পেক্স নিয়ে প্রশ্ন থাকলে নির্দ্বিধায় জানাবেন।'
          : "You're welcome! Let me know anytime if you need another app recommendation or PC compatibility check.",
    };
  }

  if (/^(bye|ok bye|tata|allah hafez|goodbye|বাই|আল্লাহ হাফেজ|বিদায়)$/.test(normalized)) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? 'ভালো থাকবেন! প্রয়োজন হলে আবার App Bazar Chat Help-এ আসবেন।'
          : 'Take care! Come back anytime you need software help on App Bazar.',
    };
  }

  // 4. Explicit known external app missing from catalog
  const matchedExternal = KNOWN_EXTERNAL_APPS.find((ext) => normalized.includes(ext));
  const catalogDirectMatch = softwareList.find((sw) =>
    normalized.includes(sw.name.toLowerCase())
  );

  if (matchedExternal && !catalogDirectMatch) {
    const cleanAppTitle = matchedExternal.replace(/\b\w/g, (c) => c.toUpperCase());
    const altRanked = softwareList
      .map((sw) => ({
        software: sw,
        score: scoreSoftware(input, normalized.split(/\s+/), sw, categories, detectedPlatform),
        reason: buildDetailedReason(sw, categories, siteLang),
      }))
      .filter((r) => r.score >= 6)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);

    const bnText = `আপনি যে "${cleanAppTitle}" অ্যাপটি খুঁজছেন, সেটি এখনও আমাদের ওয়েবসাইটে যুক্ত করা হয়নি। তবে চিন্তা করবেন না—আপনার এই রিকোয়েস্টটি দ্রুত অ্যাডমিনের কাছে নোটিফিকেশন হিসেবে পাঠানো হয়েছে যাতে এটি শীঘ্রই যুক্ত করা হয়।${
      altRanked.length > 0
        ? ` আপাতত একই কাজের জন্য আমাদের সাইটে থাকা নিচের ফ্রি বিকল্পগুলো দেখতে পারেন। আপনি কি এই ধরনের আরও অ্যাপ সম্পর্কে জানতে চান?`
        : ' আপনি চাইলে আমাদের সাইটের অন্য ক্যাটাগরিগুলো দেখতে পারেন অথবা এর মতো আরও অ্যাপ সম্পর্কে জানতে চাইলে বলুন।'
    }`;

    const enText = `"${cleanAppTitle}" has not been added to App Bazar yet. I have immediately sent an alert to our admin so they know visitors are looking for this app.${
      altRanked.length > 0
        ? ' In the meantime, here are free verified alternatives already available on App Bazar that handle similar work. Would you like to know about more similar apps?'
        : ' Would you like me to suggest similar free alternatives for your task?'
    }`;

    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text: siteLang === 'bn' ? bnText : enText,
      recommendations: altRanked.map((r) => ({ software: r.software, reason: r.reason })),
      notInCatalogApps: [cleanAppTitle],
    };
  }

  // 5. Tokenize & search catalog
  const tokens = normalized
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !FILLER_WORDS.has(w));

  const ranked = softwareList
    .map((sw) => ({
      software: sw,
      score: scoreSoftware(input, tokens, sw, categories, detectedPlatform),
      reason: buildDetailedReason(sw, categories, siteLang),
    }))
    .filter((entry) => entry.score >= 8)
    .sort((a, b) => b.score - a.score);

  // 6. Out-of-topic detection when no software matches and no tech intent exists
  if (ranked.length === 0 && !SOFTWARE_TECH_HINT.test(normalized)) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? 'Sorry sir, আমার এই বিষয়ে জানা নেই তাই আমি বলতে পারব না।'
          : 'Sorry sir, amar ei bisoye jana nei tai ami bolte parbo na.',
    };
  }

  // 7. Hardware spec detection (offline helper)
  const hasSpecs = /(cpu|gpu|ram|core i|ryzen|gtx|rtx|gb|32-bit|64-bit|intel|amd)/i.test(normalized);
  const top3 = ranked.slice(0, 3);

  if (ranked.length === 0) {
    const missingGuess = tokens.slice(0, 3).join(' ').trim() || input.slice(0, 40);
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? `আপনার চাওয়া "${missingGuess}" অ্যাপটি এই মুহূর্তে আমাদের ওয়েবসাইটে যুক্ত করা হয়নি। আমি অ্যাডমিনের কাছে দ্রুত নোটিফিকেশন পাঠিয়ে দিয়েছি যাতে এই অ্যাপটি অ্যাড করা হয়। আপনি চাইলে কাজটির ধরন বা আপনার PC স্পেক্স লিখে দিলে আমি এর মতো বিকল্প অ্যাপ বলে দিতে পারি।`
          : `"${missingGuess}" is not added to App Bazar yet, so I've notified the admin immediately to consider adding it. Tell me what task it's for or your PC specs, and I'll recommend the best similar apps available.`,
      notInCatalogApps: [missingGuess],
      quickCategories: categories.slice(0, 5),
    };
  }

  const wantsDetail =
    /(explain|detail|details|more info|elaborate|bistarito|boro kore|bujhaye|বিস্তারিত|বড় করে|বুঝিয়ে)/i.test(
      normalized
    );

  // Found in catalog — concise & direct, or detailed if explicitly requested
  const primary = top3[0].software;
  const specAdviceBn = hasSpecs
    ? ` আপনার হার্ডওয়্যার অনুযায়ী ${primary.architecture} ভার্সন (${primary.version}) উপযুক্ত।`
    : '';
  const specAdviceEn = hasSpecs
    ? ` For your hardware, the ${primary.architecture} build (${primary.version}) fits cleanly.`
    : '';

  const bnSummary = wantsDetail
    ? `আপনার কাজের জন্য "${primary.name}" দারুণ একটি অ্যাপ—${primary.description}${specAdviceBn} সিস্টেম রিকোয়ারমেন্টস: ${primary.systemRequirements}। এটি আমাদের App Bazar-এ অ্যাভেইলেবল আছে, নিচের কার্ড থেকে সরাসরি ডাউনলোড করতে পারেন। আপনি কি এই ধরনের আরও বিকল্প অ্যাপ জানতে চান?`
    : `"${primary.name}" আপনার কাজের জন্য সেরা চয়েস (${primary.shortDescription})${specAdviceBn} এটি App Bazar-এ আছে—নিচের কার্ডে লিংক পাবেন। এরকম আরও অ্যাপ জানতে চান?`;

  const enSummary = wantsDetail
    ? `For your task, "${primary.name}" is an ideal pick: ${primary.description}${specAdviceEn} System requirements: ${primary.systemRequirements}. It is available right now on App Bazar—click the card below to download. Would you like to explore similar apps too?`
    : `"${primary.name}" is a great fit—${primary.shortDescription}${specAdviceEn} It's available on App Bazar via the card below. Want similar apps?`;

  return {
    id: `bot-${Date.now()}`,
    sender: 'bot',
    text: siteLang === 'bn' ? bnSummary : enSummary,
    askPlatform: !detectedPlatform && !hasSpecs,
    pendingQuery: !detectedPlatform ? input : undefined,
    recommendations: top3.map((t) => ({ software: t.software, reason: t.reason })),
  };
}
