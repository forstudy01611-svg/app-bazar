import { CategoryItem, Platform, SoftwareItem } from '../types';
import { DetectedDevice } from './crypto';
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
  suggestedFollowUps?: string[];
  pendingQuery?: string;
}

export interface ChatTurnContext {
  visitorDevice?: DetectedDevice;
  history?: { sender: 'user' | 'bot'; text: string }[];
  lastRecommendations?: SoftwareItem[];
}

const SLANG_REGEX =
  /\b(fuck|shit|bitch|asshole|bastard|dick|idiot|stupid|moron|dumb|cunt|whore|slut|motherfucker|mc|bc|bal|shala|choda|magi|khanki|harami|bokachoda|kuttar|chud|randi|suar|gadha)\b/i;

const SOFTWARE_TECH_HINT =
  /(app|apps|software|softwere|program|tool|download|link|version|install|pc|laptop|desktop|computer|phone|mobile|android|windows|mac|macos|linux|ubuntu|cpu|gpu|ram|intel|amd|ryzen|gtx|rtx|core i|i3|i5|i7|i9|graphics|ssd|hdd|bit|32-bit|64-bit|arm|browser|video|photo|audio|music|pdf|office|word|excel|zip|rar|game|code|coding|edit|player|chat|transfer|vpn|cleaner|antivirus|photoshop|premiere|capcut|filmora|after effects|blender|vlc|obs|gimp|vscode|android studio|অ্যাপ|সফটওয়্যার|ডাউনলোড|লিংক|ভার্সন|পিসি|ল্যাপটপ|কম্পিউটার|ফোন|মোবাইল|উইন্ডোজ|অ্যান্ড্রয়েড|ম্যাক|লিনাক্স|ব্রাউজার|ভিডিও|ছবি|অডিও|গেম|কোডিং|এডিট|ফাইল|পাসওয়ার্ড|সাহায্য|সাজেস্ট|recommend|suggest|alternative|similar|explain|bistarito|detail|kivabe|chai|lagbe|dorkar|korar)/i;

// Intent synonyms across English, Bangla (বাংলা), and Banglish
const INTENT_MAP: Record<string, string[]> = {
  'cat-browsers': [
    'browser', 'browsers', 'web', 'internet', 'browse', 'chrome', 'firefox', 'brave', 'net', 'website', 'adblock', 'ad free', 'surf', 'private',
    'ব্রাউজার', 'ইন্টারনেট', 'নেট', 'ওয়েব', 'ওয়েব', 'browsing', 'net chalano', 'web browser', 'internet chalano',
  ],
  'cat-messaging': [
    'chat', 'message', 'messaging', 'call', 'email', 'mail', 'talk', 'whatsapp', 'telegram', 'signal', 'team', 'meeting',
    'মেসেজ', 'চ্যাট', 'কথা', 'কল', 'ইমেইল', 'মেইল', 'kotha', 'sms', 'msg', 'chatting', 'kotha bola',
  ],
  'cat-audio-video': [
    'video', 'vdo', 'edit', 'editor', 'audio', 'music', 'sound', 'player', 'movie', 'mp4', 'mkv', 'record', 'screen', 'stream', 'podcast', 'obs', 'vlc', 'song', 'youtube', 'cut', 'vlog', 'reels', 'tiktok',
    'ভিডিও', 'এডিট', 'এডিটিং', 'অডিও', 'গান', 'রেকর্ড', 'প্লেয়ার', 'মুভি', 'সাউন্ড', 'ভয়েস', 'সিনেমা',
    'video edit', 'video editor', 'video korar', 'gan', 'gaan', 'gan shona', 'video dekha', 'screen record', 'record korar', 'sound edit', 'voice record', 'montage',
  ],
  'cat-file-transfer': [
    'transfer', 'share', 'send', 'ftp', 'sftp', 'torrent', 'download', 'sync', 'airdrop', 'wifi', 'localsend', 'shareit',
    'ফাইল', 'শেয়ার', 'ট্রান্সফার', 'পাঠানো', 'টরেন্ট', 'ডাউনলোড', 'সিঙ্ক', 'file share', 'file pathano', 'pc to phone', 'phone to pc',
  ],
  'cat-photos-design': [
    'photo', 'pic', 'image', 'picture', 'design', 'logo', 'vector', 'draw', 'paint', '3d', 'blender', 'gimp', 'photoshop', 'illustrator', 'art', 'svg', 'retouch', 'raw', 'thumbnail', 'poster', 'banner',
    'ছবি', 'ফটো', 'ডিজাইন', 'লোগো', 'আঁকা', 'এডিট', 'ইমেজ', 'থ্রিডি', 'photo edit', 'chobi edit', 'logo banano', 'design korar', 'chobi',
  ],
  'cat-office': [
    'office', 'word', 'excel', 'powerpoint', 'pdf', 'doc', 'document', 'spreadsheet', 'notes', 'note', 'ebook', 'book', 'write', 'reader', 'markdown', 'slide', 'assignment', 'cv', 'resume', 'study',
    'অফিস', 'ওয়ার্ড', 'এক্সেল', 'পিডিএফ', 'নোট', 'বই', 'লেখা', 'ডকুমেন্ট', 'পড়াশোনা', 'অ্যাসাইনমেন্ট', 'pdf reader', 'pdf porar', 'note likha',
  ],
  'cat-compression': [
    'zip', 'rar', '7z', 'tar', 'compress', 'extract', 'unzip', 'archive', 'unrar', 'open zip',
    'জিপ', 'আনজিপ', 'কম্প্রেস', 'রার', 'আর্কাইভ', 'খোলা', 'zip file', 'zip kholar', 'rar kholar',
  ],
  'cat-developer-tools': [
    'code', 'coding', 'developer', 'programming', 'ide', 'editor', 'git', 'api', 'database', 'sql', 'vscode', 'python', 'javascript', 'web dev', 'terminal', 'freelancing', 'software banano',
    'কোড', 'কোডিং', 'প্রোগ্রামিং', 'ডেভেলপার', 'ডাটাবেস', 'ফ্রিল্যান্সিং', 'code likha', 'code likhar', 'programming korar',
  ],
  'cat-system-utilities': [
    'utility', 'utilities', 'password', 'clean', 'cleaner', 'usb', 'bootable', 'iso', 'backup', 'cache', 'storage', 'security', 'tweak', 'windows tool', 'speed', 'rufus', 'ram', 'hang', 'slow', 'lag',
    'পাসওয়ার্ড', 'ক্লিনার', 'ইউটিলিটি', 'পেনড্রাইভ', 'সিকিউরিটি', 'স্টোরেজ', 'ব্যাকআপ', 'pc clean', 'pendrive', 'bootable usb', 'slow pc',
  ],
  'cat-games': [
    'game', 'games', 'play', 'gaming', 'racing', 'strategy', 'puzzle', 'offline game', 'car', 'war', 'bore', 'time pass',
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
  'zoom', 'teamviewer', 'anydesk', 'kmplayer', 'potplayer', 'mx player', 'kinemaster',
  'lightroom', 'canva', 'figma', 'notion', 'chrome', 'google chrome', 'edge', 'vlc', 'obs', 'gimp', 'blender', '7-zip', '7zip',
];

const FILLER_WORDS = new Set([
  'i', 'want', 'need', 'find', 'me', 'a', 'an', 'the', 'for', 'to', 'best', 'free', 'good', 'software', 'softwere',
  'app', 'apps', 'program', 'tool', 'tools', 'please', 'plz', 'pls', 'can', 'you', 'suggest', 'give', 'bro', 'friend', 'sir',
  'all', 'available', 'list', 'show', 'what', 'which', 'are', 'is', 'here', 'your', 'our', 'site', 'my', 'with', 'about', 'help',
  'chai', 'dorkar', 'lagbe', 'lagto', 'amar', 'ekta', 'ektu', 'valo', 'bhalo', 'korte', 'korar', 'korbo', 'jono', 'jonno',
  'kono', 'kon', 'koto', 'gulo', 'sob', 'ache', 'ase', 'naki', 'dao', 'den', 'bolo', 'bolun', 'vai', 'bhaiya', 'apu', 'kisu', 'kichu',
  'deben', 'diben', 'ki', 'ei', 'ekhane', 'apnader', 'website', 'e', 'pawa', 'pawya', 'jay', 'jai', 'dekhao', 'dekhaw', 'dekhun',
  'mon', 'chay', 'kore', 'hobe', 'hoye', 'geche', 'parchi', 'na', 'bujhte', 'ami', 'tumi', 'apni', 'tomar', 'apnar',
  'windows', 'android', 'mac', 'linux', 'pc', 'phone', 'mobile', 'download', 'link', 'version',
  'আমার', 'একটা', 'একটু', 'ভালো', 'চাই', 'দরকার', 'লাগবে', 'সফটওয়্যার', 'অ্যাপ', 'অ্যাপস', 'ফ্রি', 'করার', 'জন্য', 'দাও', 'দিন', 'ভাই',
  'প্লিজ', 'কি', 'কী', 'কোন', 'সব', 'কতগুলো', 'আছে', 'এই', 'এখানে', 'ওয়েবসাইটে', 'পাওয়া', 'যায়', 'দেখাও', 'বলুন', 'মনে', 'হচ্ছে', 'আমি', 'তুমি',
]);

const CATALOG_LIST_QUERY_RE =
  /((ki ki|kon kon|koto gulo|sob|all|available|list|show|what|which|দেখাও|কি কি|কী কী|কোন কোন|কতগুলো|সব).*(app|apps|software|softwere|সফটওয়্যার|অ্যাপ|অ্যাপস|আছে|পাওয়া যায়))|((app|apps|software|softwere|সফটওয়্যার|অ্যাপ|অ্যাপস).*(ki ki|kon kon|ache|ase|available|list|pawa jay|আছে|পাওয়া যায়|দেখাও))/i;

interface EmotionalThoughtIntent {
  id: string;
  pattern: RegExp;
  targetCategories: string[];
  preferredArch?: '32-bit' | '64-bit';
  bnReply: (catNames: string, deviceHint: string) => string;
  enReply: (catNames: string, deviceHint: string) => string;
  followUpsBn: string[];
  followUpsEn: string[];
}

const HUMAN_THOUGHT_INTENTS: EmotionalThoughtIntent[] = [
  {
    id: 'bored-mood',
    pattern:
      /(bore|boring|mon kharap|ekgheye|time pass|somoy kat|somoy jay na|ektu moja|entertainment|relax|fresh lag|বোর|বিরক্ত লাগ|মন খারাপ|সময় কাটছে না|একঘেয়ে|বিনোদন|মজা লাগ)/i,
    targetCategories: ['cat-games', 'cat-audio-video'],
    bnReply: (catNames) =>
      `বুঝতে পারছি—কখনো কখনো একটু রিফ্রেশমেন্ট বা বিনোদন সত্যিই দরকার হয়! মন ভালো করতে আপনি হালকা গেম খেলতে পারেন বা পছন্দের মুভি/গান শুনতে পারেন।${catNames ? ` নিচের ${catNames} ক্যাটাগরিগুলো দেখতে পারেন,` : ''} অথবা বলুন আপনার পিসি না ফোন—সেই অনুযায়ী মজার কিছু সাজেস্ট করি!`,
    enReply: (catNames) =>
      `I get that—sometimes you just need a break to refresh your mind! Playing a fun game or watching a movie / listening to music helps a lot.${catNames ? ` Check ${catNames} below,` : ''} or tell me whether you are on PC or phone and I'll pick something fun!`,
    followUpsBn: ['হালকা গেম চাই', 'মুভি ও গান শোনার অ্যাপ', 'অ্যান্ড্রয়েড অ্যাপ দেখাও'],
    followUpsEn: ['Suggest light games', 'Movie & music players', 'Android apps'],
  },
  {
    id: 'slow-device-frustration',
    pattern:
      /(pc slow|laptop slow|computer slow|phone slow|\bhang\b|\bhang\s*(kor|hoy)|\blag(s|gy|ging)?\b|\blag\s*(kor|hoy)|ram kom|low ram|low spec|purono pc|old pc|space nei|storage full|memory full|gorom hoy|ফোন স্লো|পিসি স্লো|ল্যাপটপ স্লো|হ্যাং করে|ল্যাগ করে|র‍্যাম কম|পুরনো পিসি|স্টোরেজ ফুল)/i,
    targetCategories: ['cat-system-utilities', 'cat-browsers'],
    preferredArch: '32-bit',
    bnReply: (_catNames, deviceHint) =>
      `পিসি বা ফোন স্লো/হ্যাং করলে কাজ করতে সত্যিই খুব বিরক্ত লাগে—একদম বুঝতে পারছি!${deviceHint} আপনার ডিভাইসের চাপ কমাতে হালকা (lightweight) ব্রাউজার, সিস্টেম ক্লিনার ও কম RAM খাওয়া অ্যাপ ব্যবহার করা সবচেয়ে বুদ্ধিমানের কাজ। আপনার ডিভাইসে কত GB RAM আছে বললে একদম মানানসই হালকা সফটওয়্যার বলে দেব!`,
    enReply: (_catNames, deviceHint) =>
      `A slow or lagging device is genuinely frustrating—I completely understand!${deviceHint} Using lightweight tools and low-RAM browsers keeps things smooth. Share how much RAM your device has and I'll pick the lightest matching software!`,
    followUpsBn: ['আমার ৪ জিবি র‍্যাম, ভালো ব্রাউজার কোনটা?', 'সিস্টেম ইউটিলিটি দেখাও', 'হালকা ভিডিও এডিটর'],
    followUpsEn: ['Best browser for 4GB RAM?', 'Show System Utilities', 'Lightweight video editor'],
  },
  {
    id: 'creator-ambition',
    pattern:
      /(youtube|youtuber|vlog|content|reels|tiktok|shorts|thumbnail|banner|podcast|stream|video banabo|chobi sundor|ইউটিউব|কন্টেন্ট|ভ্লগ|থাম্বনেইল|ভিডিও বানাবো|ছবি সুন্দর|পোস্টার)/i,
    targetCategories: ['cat-audio-video', 'cat-photos-design'],
    bnReply: (catNames) =>
      `দারুণ ভাবনা! কনটেন্ট তৈরি বা ক্রিয়েটিভ কাজ শুরু করার জন্য সঠিক ও ঝামেলামুক্ত টুলস পেলে কাজ অনেক সহজ হয়ে যায়।${catNames ? ` আমি আপনার জন্য ${catNames} ক্যাটাগরিগুলো সাজিয়ে দিলাম।` : ''} আপনি কি ভিডিও এডিট, স্ক্রিন রেকর্ড নাকি থাম্বনেইল/ছবি ডিজাইন দিয়ে শুরু করতে চাচ্ছেন?`,
    enReply: (catNames) =>
      `That's an awesome goal! Starting content creation with clean, reliable tools makes everything smoother.${catNames ? ` I've surfaced ${catNames} for you.` : ''} Are you focusing first on video editing, screen recording, or thumbnail/photo design?`,
    followUpsBn: ['ভিডিও এডিটর দরকার', 'ছবি ও ডিজাইন অ্যাপ', 'স্ক্রিন রেকর্ডার'],
    followUpsEn: ['Need a video editor', 'Photo & design tools', 'Screen recorder'],
  },
  {
    id: 'career-coding-goal',
    pattern:
      /(freelanc|coding sikh|programming sikh|web dev|developer ho|software banab|skill barab|notun kisu sikh|ফ্রিল্যান্সিং|কোডিং শিখব|প্রোগ্রামিং শিখব|ওয়েব ডেভেলপমেন্ট|নতুন কিছু শিখতে)/i,
    targetCategories: ['cat-developer-tools', 'cat-office'],
    bnReply: () =>
      `খুব সুন্দর সিদ্ধান্ত! নতুন স্কিল শেখা বা কোডিং শুরু করার জন্য ফ্রি ও ওপেন-সোর্স কোড এডিটর এবং ডকুমেন্টেশন টুলসই সবচেয়ে ভালো। আপনি কি ওয়েব ডেভেলপমেন্ট, পাইথন নাকি সাধারণ প্রোগ্রামিং শুরু করতে চাচ্ছেন? বলুন, আমি সেরা টুলস সাজেস্ট করছি!`,
    enReply: () =>
      `Great mindset! Free open-source code editors and dev tools are the best way to start coding or freelancing. Are you starting with web development, Python, or general coding? Tell me and I'll guide you!`,
    followUpsBn: ['ডেভেলপার টুলস দেখাও', 'হালকা কোড এডিটর চাই', 'পিসি স্পেক্স ৪ জিবি র‍্যাম'],
    followUpsEn: ['Show Developer Tools', 'Lightweight code editor', '4GB RAM PC specs'],
  },
  {
    id: 'study-work-focus',
    pattern:
      /(porashona|exam|study|assignment|presentation|thesis|boi por|ebook|note kor|chakri|office er kaj|পড়াশোনা|পরীক্ষা|অ্যাসাইনমেন্ট|বই পড়ব|নোট করতে|অফিসের কাজ|প্রেজেন্টেশন)/i,
    targetCategories: ['cat-office', 'cat-file-transfer'],
    bnReply: () =>
      `পড়াশোনা বা অফিসের কাজের চাপ থাকলে গুছানো ও দ্রুত কাজ করা যায় এমন অ্যাপ সময় বাঁচিয়ে দেয়! PDF পড়া, ডকুমেন্ট লেখা বা নোট সাজিয়ে রাখার জন্য অফিস ও প্রোডাক্টিভিটি টুলস খুব কাজে আসবে। আপনার কি ফোনের জন্য নাকি ল্যাপটপের জন্য অ্যাপ দরকার?`,
    enReply: () =>
      `When studying or handling work deadlines, clean distraction-free document and PDF tools save a lot of time! Are you looking for PDF readers, note-takers, or full office suites on PC or phone?`,
    followUpsBn: ['অফিস ও PDF টুলস দেখাও', 'ফাইল ট্রান্সফার অ্যাপ', 'ল্যাপটপের জন্য অ্যাপ চাই'],
    followUpsEn: ['Show Office & PDF tools', 'File transfer apps', 'Apps for laptop'],
  },
  {
    id: 'privacy-safety-worry',
    pattern:
      /(virus|hack|track|safe|privacy|ad block|popup|nirapod|bhoy lag|ভাইরাস|হ্যাক|নিরাপদ|প্রাইভেসি|বিজ্ঞাপন বন্ধ)/i,
    targetCategories: ['cat-browsers', 'cat-system-utilities'],
    bnReply: () =>
      `অনলাইনে নিরাপত্তা ও প্রাইভেসি নিয়ে সচেতন থাকা খুবই জরুরি। নিরাপদ ব্রাউজিং ও বিজ্ঞাপনমুক্ত অভিজ্ঞতার জন্য প্রাইভেসি-ফোকাসড ব্রাউজার এবং নিরাপদ পাসওয়ার্ড/ইউটিলিটি টুল ব্যবহার করা সেরা উপায়। App Bazar-এ শুধুমাত্র যাচাইকৃত সোর্সের সফটওয়্যারই রাখা হয়!`,
    enReply: () =>
      `Staying safe and protecting your privacy online is smart. Privacy-focused browsers and trusted security utilities keep ads and trackers out. App Bazar prioritizes verified safe sources!`,
    followUpsBn: ['প্রাইভেসি ব্রাউজার দেখাও', 'পাসওয়ার্ড ও ইউটিলিটি', 'নিরাপদ অ্যান্ড্রয়েড অ্যাপ'],
    followUpsEn: ['Privacy browsers', 'Password & utilities', 'Safe Android apps'],
  },
];

function formatDeviceContextNote(device?: DetectedDevice, lang: Language = 'bn'): string {
  if (!device || device === 'Unknown') return '';
  if (lang === 'bn') {
    if (device === 'Android') return ' (দেখছি আপনি Android ফোনে আছেন, তাই আপনার ফোনের উপযোগী হালকা অপশনই ভালো হবে!)';
    return ` (দেখছি আপনি ${device} ডিভাইসে আছেন!)`;
  }
  return ` (I noticed you're on ${device}!)`;
}

export function detectPlatform(text: string): Platform | null {
  const lower = text.toLowerCase();
  if (/(windows|win10|win11|win 10|win 11|\bwin\b|\bpc\b|laptop|desktop|কম্পিউটার|উইন্ডোজ|পিসি|ল্যাপটপ)/.test(lower)) {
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
  siteLang: Language = 'bn',
  context?: ChatTurnContext
): ChatMessage {
  const input = rawInput.trim();
  const normalized = input.toLowerCase().replace(/[?!.,।]+/g, ' ').replace(/\s+/g, ' ').trim();
  const detectedPlatform = explicitPlatform ?? detectPlatform(input);
  const deviceHint = formatDeviceContextNote(context?.visitorDevice, siteLang);

  // 1. Slang / abuse check
  if (SLANG_REGEX.test(normalized)) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? 'দুঃখিত, অনুগ্রহ করে ভদ্র ভাষায় কথা বলুন। আমি আপনাকে সাহায্য করতেই এখানে আছি।'
          : "Sorry sir, please keep the conversation respectful. I'm here to help you.",
    };
  }

  // 2. Identity, capability & natural human conversation checks ("tumi ke?", "bangla bujho?", "manusher kotha bujho?")
  if (
    /(tumi ke|tui ke|apni ke|tomar nam|apnar nam|who are you|what are you|tumi ki bot|tumi ki ai|tumi ki manush|manusher kotha|vabna|vabna bujho|kotha bujho|bangla bujho|banglish bujho|smart hoyecho|ami kotha bolte chai|ekta kotha bolbo|তুমি কে|আপনি কে|তোমার নাম|তুমি কি মানুষ|মানুষের কথা|ভাবনা বুঝ|কথা বুঝতে|বাংলা বুঝ)/i.test(
      normalized
    ) &&
    !/(app|software|download|সফটওয়্যার|ডাউনলোড)/.test(normalized)
  ) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? `আমি App Bazar-এর স্মার্ট বন্ধু ও অ্যাসিস্ট্যান্ট! বাংলা, বাংলিশ কিংবা ইংরেজি—আপনি যেভাবে মনের কথা বা কাজের ধরন বলবেন, আমি আপনার ভাবনা ও প্রয়োজন বুঝে সাহায্য করার চেষ্টা করি।${deviceHint} বলুন তো, আজকে আপনার মন কী চাইছে বা কোন কাজটা সহজ করতে চান?`
          : `I'm your friendly App Bazar Assistant! Whether you write in English, Bangla, or Banglish, I try to understand what's on your mind and guide you to the right tools.${deviceHint} Tell me what you're feeling or trying to get done today!`,
      quickCategories: categories.slice(0, 4),
      suggestedFollowUps:
        siteLang === 'bn'
          ? ['পিসি খুব স্লো হয়ে গেছে', 'মন খারাপ, গেম/বিনোদন চাই', 'ওয়েবসাইটে কী কী অ্যাপ আছে?']
          : ['My PC feels slow', 'Bored, want entertainment', 'What apps are available?'],
    };
  }

  // 3. Natural & casual greetings (matches full phrases like "vai kemon achen?", "ki obostha?", "assalamualaikum bro")
  if (
    /^(o?i|hi+|hello+|hey+|yo|salam|assalam[ua]?laikum|nomoshkar|subho\s+\w+|good\s+(morning|afternoon|evening|night)|((vai|bhaiya|apu|bro|friend|sir)\s+)?(kemon\s*(acho|achen|asen)|ki\s*(obostha|khobor)|valo\s*(acho|achen)|valoto)|হাই|হ্যালো|সালাম|আসসালামু আলাইকুম|নমস্কার|কেমন আছো|কেমন আছেন|কি অবস্থা|কী খবর)(\s+(vai|bhaiya|bro|friend|sir|ভাই|ভাইয়া))?$/i.test(
      normalized
    )
  ) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? `ওয়ালাইকুম আসসালাম / হ্যালো! আলহামদুলিল্লাহ ভালো আছি—আশা করি আপনিও ভালো আছেন।${deviceHint} আপনার মনের মতো কোনো কাজ, পড়াশোনা, বিনোদন বা ডিভাইসের সমস্যা থাকলে নির্দ্বিধায় সাধারণ মানুষের মতোই লিখে ফেলুন—আমি বুঝে সেরা সমাধান দেব!`
          : `Hello! Doing great and happy to help you.${deviceHint} Just tell me naturally what's on your mind—whether it's work, study, fun, or a slow device—and I'll guide you!`,
      quickCategories: categories.slice(0, 5),
      suggestedFollowUps:
        siteLang === 'bn'
          ? ['কী কী অ্যাপ আছে?', 'ইউটিউব/ভিডিও এডিট করতে চাই', 'পিসি স্লো, হালকা অ্যাপ চাই']
          : ['What apps are available?', 'Want to edit videos', 'Light apps for slow PC'],
    };
  }

  // 4. Positive feedback / compliments / thanks / confusion / goodbye
  if (/(darun|osthir|onek valo|khub valo|good job|smart|intelligent|love you|valobashi|thank|thx|ty|dhonnobad|shukriya|দারুণ|অস্থির|অনেক ভালো|খুব ভালো|ধন্যবাদ|থ্যাংকস|শুকরিয়া)/i.test(normalized) && normalized.split(/\s+/).length <= 7) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? 'অসংখ্য ধন্যবাদ! আপনার কাজে আসতে পারাটাই আমার সবচেয়ে বড় আনন্দ। আর কোনো অ্যাপ, ডিভাইস পরামর্শ বা সাহায্য লাগলে নির্দ্বিধায় বলুন!'
          : "Thank you so much! I'm really glad I could help. Anytime you need another app or device advice, just ask!",
    };
  }

  if (/^(bye|ok bye|tata|allah hafez|khoda hafez|goodbye|see you|চলি|বাই|আল্লাহ হাফেজ|বিদায়|ভালো থেকো)$/i.test(normalized)) {
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? 'আল্লাহ হাফেজ! ভালো থাকবেন, নিজের খেয়াল রাখবেন। আবার কখনো সাহায্য লাগলে চলে আসবেন।'
          : 'Take care! Come back anytime you want to chat or find useful software.',
    };
  }

  // 5. Multi-turn follow-up resolution ("ar kono?", "similar", "bistarito", "android e cholbe?")
  const lastRecs = context?.lastRecommendations || [];
  const wantsDetail =
    /(explain|detail|details|more info|elaborate|bistarito|boro kore|bujhaye|keno valo|etar kaj|বিস্তারিত|বড় করে|বুঝিয়ে|কেন ভালো|এটার কাজ|বলে দাও)/i.test(
      normalized
    );
  const asksSimilarOrMore =
    /^(ar kono|aro|aro dao|aro dekhao|onno kisu|onno kono|similar|same type|ekoi rokom|ekoi dhoroner|more|another|আরও|আর কোন|অন্য কিছু|একই রকম|একই ধরনের|একই রকম আরও)/i.test(
      normalized
    );

  if (asksSimilarOrMore && lastRecs.length > 0) {
    const anchor = lastRecs[0];
    const shownIds = new Set(lastRecs.map((r) => r.id));
    const siblings = softwareList
      .filter((sw) => sw.categoryId === anchor.categoryId && !shownIds.has(sw.id))
      .filter((sw) => !detectedPlatform || sw.platforms.includes(detectedPlatform))
      .slice(0, 3);

    if (siblings.length > 0) {
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text:
          siteLang === 'bn'
            ? `"${anchor.name}"-এর মতোই একই ক্যাটাগরির আরও কিছু চমৎকার বিকল্প নিচে দিলাম:`
            : `Here are more great alternatives similar to "${anchor.name}":`,
        recommendations: siblings.map((s) => ({
          software: s,
          reason: buildDetailedReason(s, categories, siteLang),
        })),
      };
    }

    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? `এই মুহূর্তে "${anchor.name}"-এর ক্যাটাগরিতে আর অতিরিক্ত অ্যাপ যুক্ত নেই। তবে চাইলে নিচের অন্য ক্যাটাগরিগুলো দেখতে পারেন অথবা নির্দিষ্ট কোনো অ্যাপের নাম বললে অ্যাডমিনকে রিকোয়েস্ট পাঠিয়ে দেব!`
          : `There aren't additional apps in "${anchor.name}"'s category right now, though you can explore the categories below or name a specific app to request it!`,
      quickCategories: categories.filter((c) => c.id !== anchor.categoryId).slice(0, 4),
    };
  }

  if (wantsDetail && lastRecs.length > 0 && normalized.split(/\s+/).length <= 6) {
    const primary = lastRecs[0];
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? `"${primary.name}" সম্পর্কে বিস্তারিত:\n• কাজ: ${primary.description}\n• প্ল্যাটফর্ম: ${primary.platforms.join(', ')} (${primary.architecture})\n• সাইজ ও ভার্সন: ${primary.size} · v${primary.version}\n• সিস্টেম রিকোয়ারমেন্টস: ${primary.systemRequirements}\n\nনিচের কার্ডে ক্লিক করলেই সরাসরি ডাউনলোড পেজে যেতে পারবেন!`
          : `Details for "${primary.name}":\n• About: ${primary.description}\n• Platforms: ${primary.platforms.join(', ')} (${primary.architecture})\n• Size & Version: ${primary.size} · v${primary.version}\n• Requirements: ${primary.systemRequirements}`,
      recommendations: [
        { software: primary, reason: buildDetailedReason(primary, categories, siteLang) },
      ],
    };
  }

  // 6. General catalog overview queries ("ki ki app ache?", "what apps are available?", etc.)
  const preTokens = normalized
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !FILLER_WORDS.has(w));
  const isCatalogOverviewQuery =
    CATALOG_LIST_QUERY_RE.test(normalized) ||
    (preTokens.length === 0 && SOFTWARE_TECH_HINT.test(normalized));

  if (isCatalogOverviewQuery) {
    const filteredList = detectedPlatform
      ? softwareList.filter((sw) => sw.platforms.includes(detectedPlatform))
      : softwareList;

    if (filteredList.length === 0) {
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text:
          siteLang === 'bn'
            ? detectedPlatform
              ? `এই মুহূর্তে আমাদের ওয়েবসাইটে ${detectedPlatform}-এর জন্য কোনো সফটওয়্যার এখনো যুক্ত করা হয়নি, তবে সব ক্যাটাগরি প্রস্তুত আছে। আপনার নির্দিষ্ট কোনো অ্যাপ দরকার হলে নাম লিখে জানান—আমি অ্যাডমিনকে রিকোয়েস্ট পাঠিয়ে দেব।`
              : 'এই মুহূর্তে আমাদের ওয়েবসাইটে কোনো সফটওয়্যার এখনো যুক্ত করা হয়নি, তবে সব ক্যাটাগরি প্রস্তুত আছে। আপনার কী ধরনের কাজ বা মন কী চাইছে তা বলুন—আমি সঠিক পথ দেখিয়ে দিচ্ছি, আর নির্দিষ্ট অ্যাপ চাইলে অ্যাডমিনকে জানিয়ে দেব!'
            : detectedPlatform
              ? `No software has been added for ${detectedPlatform} yet, though all categories are ready. Tell me any specific app name you need and I can alert the admin.`
              : 'No software has been added to App Bazar yet, though all categories are ready. Tell me what task or app you have in mind!',
        quickCategories: categories.slice(0, 6),
      };
    }

    const preview = filteredList.slice(0, 5);
    const names = preview.map((s) => s.name).join(', ');
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? `আমাদের ওয়েবসাইটে এখন মোট ${filteredList.length}টি${detectedPlatform ? ` (${detectedPlatform})` : ''} সফটওয়্যার আছে — যেমন: ${names}। নিচের কার্ড থেকে সরাসরি ডাউনলোড করতে পারেন অথবা আপনার কাজের ধরন লিখুন:`
          : `We currently have ${filteredList.length} ${detectedPlatform ? `${detectedPlatform} ` : ''}apps listed — including ${names}. Open any card below or tell me what task you need help with:`,
      recommendations: preview.map((s) => ({
        software: s,
        reason: buildDetailedReason(s, categories, siteLang),
      })),
      quickCategories: categories.slice(0, 5),
    };
  }

  // 7. Empathetic Human Thought / Mood / Implied Goal Detection ("vabna bujha")
  const matchedThought = HUMAN_THOUGHT_INTENTS.find((intent) => intent.pattern.test(normalized));
  if (matchedThought) {
    const matchedCats = categories.filter((c) => matchedThought.targetCategories.includes(c.id));
    const catNames = matchedCats.map((c) => getCategoryName(c, siteLang)).join(', ');

    // Find matching catalog apps across those target categories (preferring lightweight if requested)
    const thoughtApps = softwareList
      .filter((sw) => matchedThought.targetCategories.includes(sw.categoryId))
      .filter((sw) => !detectedPlatform || sw.platforms.includes(detectedPlatform))
      .sort((a, b) => {
        if (matchedThought.preferredArch) {
          const aMatch = a.architecture === matchedThought.preferredArch ? 1 : 0;
          const bMatch = b.architecture === matchedThought.preferredArch ? 1 : 0;
          if (aMatch !== bMatch) return bMatch - aMatch;
        }
        return b.downloadCount - a.downloadCount;
      })
      .slice(0, 3);

    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? matchedThought.bnReply(catNames, deviceHint)
          : matchedThought.enReply(catNames, deviceHint),
      recommendations:
        thoughtApps.length > 0
          ? thoughtApps.map((s) => ({
              software: s,
              reason: buildDetailedReason(s, categories, siteLang),
            }))
          : undefined,
      quickCategories: matchedCats.length > 0 ? matchedCats : categories.slice(0, 4),
      suggestedFollowUps: siteLang === 'bn' ? matchedThought.followUpsBn : matchedThought.followUpsEn,
    };
  }

  // 8. Indecision / asking chatbot to decide ("ki korbo bujhte parchi na", "best konta")
  if (/(ki korbo|bujhte parchi na|confused|decide|tumi bole dao|কোনটা ভালো|বুঝতে পারছি না|কী করব|তুমি বলে দাও)/i.test(normalized)) {
    const topAvailable = softwareList.slice(0, 3);
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? `চিন্তা করবেন না, একসাথে ঠিক করে ফেলি! আপনি আসলে এখন কী করতে চাচ্ছেন—যেমন: কাজ/পড়াশোনা, ভিডিও বা ছবি এডিট, ইন্টারনেট ব্রাউজিং নাকি একটু গেম খেলে সময় কাটানো? নিচের যেকোনো একটা বেছে নিন অথবা নিজের ভাষায় বলুন:`
          : `No worries, let's figure it out together! What would you like to do right now—study/work, edit videos or photos, browse safely, or relax with a game? Pick below or tell me in your own words:`,
      recommendations:
        topAvailable.length > 0
          ? topAvailable.map((s) => ({
              software: s,
              reason: buildDetailedReason(s, categories, siteLang),
            }))
          : undefined,
      quickCategories: categories.slice(0, 5),
      suggestedFollowUps:
        siteLang === 'bn'
          ? ['পড়াশোনা বা অফিসের কাজ', 'ছবি ও ভিডিও এডিট', 'সময় কাটানোর জন্য গেম']
          : ['Study or office work', 'Photo & video editing', 'Games to pass time'],
    };
  }

  // 9. Explicit known external app missing from catalog
  const matchedExternal = KNOWN_EXTERNAL_APPS.find((ext) => {
    const escaped = ext.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|\\s)${escaped}(\\s|$)`, 'i').test(normalized);
  });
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

    const bnText = `আপনি যে "${cleanAppTitle}" অ্যাপটি খুঁজছেন, সেটি এখনও আমাদের ওয়েবসাইটে যুক্ত করা হয়নি। তবে চিন্তা করবেন না—আপনার এই চাহিদার কথা অ্যাডমিনের কাছে নোটিফিকেশন হিসেবে পাঠিয়ে দিয়েছি যাতে শীঘ্রই যুক্ত করা হয়।${
      altRanked.length > 0
        ? ` আপাতত একই কাজের জন্য নিচের বিকল্পগুলো ব্যবহার করে দেখতে পারেন!`
        : ' চাইলে আমাকে আপনার কাজের ধরন বা ডিভাইসের স্পেক্স বলুন, আমি দারুণ কোনো বিকল্প বলে দিচ্ছি!'
    }`;

    const enText = `"${cleanAppTitle}" has not been added to App Bazar yet. I have sent a quick notification to our admin so they know you're looking for it.${
      altRanked.length > 0
        ? ' Meanwhile, here are great alternatives already on App Bazar:'
        : ' Tell me your exact task or device specs and I can suggest an alternative!'
    }`;

    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text: siteLang === 'bn' ? bnText : enText,
      recommendations: altRanked.map((r) => ({ software: r.software, reason: r.reason })),
      notInCatalogApps: [cleanAppTitle],
      suggestedFollowUps:
        siteLang === 'bn'
          ? [`${cleanAppTitle}-এর মতো বিকল্প কী আছে?`, 'হালকা পিসির জন্য সাজেস্ট করো']
          : [`What are alternatives to ${cleanAppTitle}?`, 'Suggest lightweight options'],
    };
  }

  // 10. Tokenize & search catalog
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

  // 11. Hardware spec detection (offline helper)
  const hasSpecs = /(cpu|gpu|ram|core i|ryzen|gtx|rtx|gb|32-bit|64-bit|intel|amd)/i.test(normalized);
  const top3 = ranked.slice(0, 3);

  // 12. Conversational steering when query has no tech terms & no catalog match
  if (ranked.length === 0 && !SOFTWARE_TECH_HINT.test(normalized)) {
    // Check if any category intent matched even without exact tech hint keywords
    const matchedCatIds = Object.entries(INTENT_MAP)
      .filter(([, words]) => words.some((w) => normalized.includes(w)))
      .map(([id]) => id);

    if (matchedCatIds.length > 0) {
      const cats = categories.filter((c) => matchedCatIds.includes(c.id));
      const catNames = cats.map((c) => getCategoryName(c, siteLang)).join(', ');
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text:
          siteLang === 'bn'
            ? `আপনার কথা শুনে মনে হচ্ছে আপনার "${catNames}" ধরনের টুলস বা অ্যাপ প্রয়োজন! এই ক্যাটাগরিতে এখনো সফটওয়্যার যুক্ত হলে নিচে দেখতে পাবেন—নাকি নির্দিষ্ট কোনো অ্যাপ খুঁজছেন? নাম বললে আমি এখনই খুঁজে বা অ্যাডমিনকে জানিয়ে দিচ্ছি।`
            : `It sounds like you're looking for "${catNames}" tools! Tell me the specific task or app name and I'll help right away.`,
        quickCategories: cats,
      };
    }

    // Warm conversational response rather than robotic rejection for general human thoughts
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? 'আমি আপনার কথাটা মনোযোগ দিয়ে শুনছি! তবে আমি মূলত সফটওয়্যার, অ্যাপ, গেম ও পিসি/মোবাইলের সমস্যা সমাধানে সবচেয়ে ভালো সাহায্য করতে পারি। আপনার মন কী করতে চাইছে—ভিডিও/ছবি এডিট, পড়াশোনা, কোডিং, নাকি পিসি স্লো হওয়ার সমাধান? একটু খুলে বলুন!'
          : "I'm listening! I'm at my best helping with apps, games, creative work, and PC/phone issues. Tell me what you're hoping to do—edit, study, code, or fix a slow device?",
      quickCategories: categories.slice(0, 4),
    };
  }

  // 13. Tech hint matched, but nothing found in catalog
  if (ranked.length === 0) {
    if (tokens.length === 0) {
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text:
          siteLang === 'bn'
            ? 'আপনার কথাটা আরেকটু পরিষ্কার করে বলবেন? কী ধরনের কাজ করতে চান বা কোন অ্যাপ খুঁজছেন তা লিখলেই আমি সাহায্য করছি!'
            : 'Could you share a bit more detail about what task or app you have in mind?',
        quickCategories: categories.slice(0, 5),
      };
    }

    // Only notify admin about a missing app if the user actually asked for a short/specific app name (<= 4 meaningful tokens), NOT a whole emotional sentence
    const looksLikeSpecificAppLookup = tokens.length >= 1 && tokens.length <= 3 && !hasSpecs;
    const missingGuess = tokens.slice(0, 3).join(' ').trim();

    if (!looksLikeSpecificAppLookup) {
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text:
          siteLang === 'bn'
            ? `আপনার প্রয়োজনটা বুঝতে পেরেছি${deviceHint ? deviceHint : ''}। এই মুহূর্তে ওয়েবসাইটে সেই কাজের উপযোগী সফটওয়্যার এখনো যুক্ত করা হয়নি। তবে আপনার নির্দিষ্ট কোনো অ্যাপ পছন্দ থাকলে সেটির নাম লিখুন—আমি অ্যাডমিনের কাছে রিকোয়েস্ট পাঠিয়ে দেব!`
            : 'I understand what you need! Suitable software for that specific setup is not added yet. If you have a specific app name in mind, type it and I will alert the admin!',
        quickCategories: categories.slice(0, 5),
      };
    }

    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text:
        siteLang === 'bn'
          ? `আপনার চাওয়া "${missingGuess}" অ্যাপটি এই মুহূর্তে আমাদের ওয়েবসাইটে যুক্ত করা হয়নি। আমি অ্যাডমিনের কাছে দ্রুত নোটিফিকেশন পাঠিয়ে দিয়েছি যাতে এটি যুক্ত করা হয়। আপনি চাইলে কাজটির ধরন বা আপনার PC/ফোনের স্পেক্স লিখলে আমি এর বিকল্প উপায়ও বলে দিতে পারি!`
          : `"${missingGuess}" is not added to App Bazar yet, so I've notified the admin immediately. Share your task or device specs and I'll suggest alternatives!`,
      notInCatalogApps: [missingGuess],
      quickCategories: categories.slice(0, 5),
    };
  }

  // 14. Found in catalog — warm, helpful, tailored reply
  const primary = top3[0].software;
  const specAdviceBn = hasSpecs
    ? ` আপনার হার্ডওয়্যার অনুযায়ী ${primary.architecture} ভার্সন (${primary.version}) খুব সুন্দর চলবে।`
    : '';
  const specAdviceEn = hasSpecs
    ? ` For your hardware, the ${primary.architecture} build (${primary.version}) fits cleanly.`
    : '';

  const bnSummary = wantsDetail
    ? `আপনার প্রয়োজন অনুযায়ী "${primary.name}" দারুণ মানানসই—${primary.description}${specAdviceBn} সিস্টেম রিকোয়ারমেন্টস: ${primary.systemRequirements}। নিচের কার্ড থেকে সরাসরি ডাউনলোড করতে পারেন। এই ধরনের আরও বিকল্প দেখতে চান?`
    : `আমার মনে হয় "${primary.name}" আপনার কাজের জন্য একদম পারফেক্ট (${primary.shortDescription})${specAdviceBn} নিচের কার্ড থেকেই সরাসরি ডাউনলোড করতে পারবেন!`;

  const enSummary = wantsDetail
    ? `For what you want to do, "${primary.name}" is an ideal fit: ${primary.description}${specAdviceEn} Requirements: ${primary.systemRequirements}. Click the card below to open it.`
    : `I think "${primary.name}" fits your needs really well—${primary.shortDescription}${specAdviceEn} Click the card below to grab it!`;

  return {
    id: `bot-${Date.now()}`,
    sender: 'bot',
    text: siteLang === 'bn' ? bnSummary : enSummary,
    askPlatform: !detectedPlatform && !hasSpecs,
    pendingQuery: !detectedPlatform ? input : undefined,
    recommendations: top3.map((t) => ({ software: t.software, reason: t.reason })),
    suggestedFollowUps:
      siteLang === 'bn'
        ? ['বিস্তারিত বলো', 'একই রকম আরও অ্যাপ দেখাও']
        : ['Tell me more', 'Show similar apps'],
  };
}
