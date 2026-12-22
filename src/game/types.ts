export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type Language = 'bn' | 'en';

export type GraphicsQuality = 'low' | 'high';

export type GameOverReason = 'bus' | 'truck' | 'crowd' | 'battery';

export type TrafficKind = 'bus' | 'truck' | 'cng' | 'car' | 'bike' | 'rickshaw';

export interface DistrictConfig {
  id: string;
  order: number;
  nameBn: string;
  nameEn: string;
  taglineBn: string;
  taglineEn: string;
  skyColor: number;
  fogColor: number;
  groundColor: number;
  roadColor: string;
  sidewalkColor: number;
  buildingPalette: number[];
  awningPalette: number[];
  signTexts: string[];
  landmark: 'metro' | 'tea' | 'port' | 'sundarban' | 'mango' | 'river' | 'bridge' | 'campus';
  weights: Record<TrafficKind, number>;
  trafficSpeedFactor: number;
}

export interface AutoColorSkin {
  id: string;
  nameBn: string;
  nameEn: string;
  bodyHex: number;
  canopyHex: number;
  accentHex: number;
  swatch: string;
  price: number;
  variant?: 'classic' | 'gold' | 'fire';
  badgeBn?: string;
}

export interface HornOption {
  id: string;
  nameBn: string;
  nameEn: string;
  descBn: string;
  descEn: string;
  price: number;
}

export interface SettingsState {
  sound: boolean;
  voice: boolean;
  vibration: boolean;
  graphics: GraphicsQuality;
  language: Language;
}

export interface PlayerProgress {
  bestScore: number;
  totalCoins: number;
  diamonds?: number;
  totalRuns: number;
  bestDistance: number;
  highestDistrictIndex: number;
  unlockedColors: string[];
  selectedColor: string;
  unlockedHorns: string[];
  selectedHorn: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  combo: number;
  comboTimer: number;
  distance: number;
  speedKmh: number;
  battery: number;
  isCharging: boolean;
  chaserCount: number;
  grabCount: number;
  districtIndex: number;
  districtNameBn: string;
  districtNameEn: string;
  busWarning: boolean;
  voiceLine: string | null;
  voiceId: number;
  districtBannerId: number;
  hitFlash: number;
  gameOverReason: GameOverReason | null;
  finalCoinsEarned: number;
  isNewBest: boolean;
}

export type HudButtonId = 'left' | 'right' | 'horn' | 'brake' | 'gas';

export interface HudButtonLayout {
  xPct: number; // % from left (0..100)
  yPct: number; // % from top (0..100)
  scale: number; // 0.6..1.6
  opacity?: number; // 0.4..1.0
}

export type HudLayoutMap = Record<HudButtonId, HudButtonLayout>;

export interface AuthUser {
  uid: string;
  name: string;
  photoURL: string | null;
  email: string | null;
  isGuest: boolean;
}

export interface LeaderboardEntry {
  id: string;
  uid: string;
  name: string;
  photoURL: string | null;
  score: number;
  distance: number;
  districtIndex: number;
  districtNameBn: string;
  date: string;
  isCurrentUser?: boolean;
}

export interface PendingScoreRecord {
  id: string;
  uid: string;
  name: string;
  photoURL: string | null;
  score: number;
  distance: number;
  districtIndex: number;
  districtNameBn: string;
  createdAt: number;
}

export const DISTRICT_LENGTH_METERS = 2000;

export const DISTRICTS: DistrictConfig[] = [
  {
    id: 'dhaka',
    order: 1,
    nameBn: 'ঢাকা',
    nameEn: 'Dhaka',
    taglineBn: 'জ্যাম বেশি • মেট্রোরেল উপরে!',
    taglineEn: 'Heavy traffic • Metro Rail overhead!',
    skyColor: 0x7ec8f2,
    fogColor: 0x9ed4f0,
    groundColor: 0x78a956,
    roadColor: '#3a3f4b',
    sidewalkColor: 0xb9b6aa,
    buildingPalette: [0xe6d5b8, 0xd9a77e, 0xa8c3d8, 0xe8b5a2, 0xc9d1c2],
    awningPalette: [0xd93a30, 0x168a52, 0x1f6fd1, 0xeb9b13],
    signTexts: ['মামার চা স্টল', 'বিরিয়ানি হাউস', 'ফার্মেসি', 'ফ্লেক্সিলোড', 'বাস স্ট্যান্ড'],
    landmark: 'metro',
    weights: { bus: 22, truck: 10, cng: 22, car: 18, bike: 14, rickshaw: 14 },
    trafficSpeedFactor: 1.0,
  },
  {
    id: 'sylhet',
    order: 2,
    nameBn: 'সিলেট',
    nameEn: 'Sylhet',
    taglineBn: 'CNG বেশি • সবুজ চা বাগান!',
    taglineEn: 'Lots of CNGs • Lush tea gardens!',
    skyColor: 0x86d6d0,
    fogColor: 0xaae0d8,
    groundColor: 0x4f9d4c,
    roadColor: '#3f464e',
    sidewalkColor: 0x9fc28f,
    buildingPalette: [0xe9efe6, 0xbfd8bd, 0xf2dfc4, 0xc7dcd5],
    awningPalette: [0x15803d, 0x0f766e, 0xca8a04, 0xe11d48],
    signTexts: ['চা বাগান', 'সাত রঙা চা', 'শ্রীমঙ্গল টি', 'মাজার রোড', 'সিলেট স্টোর'],
    landmark: 'tea',
    weights: { bus: 12, truck: 8, cng: 34, car: 16, bike: 16, rickshaw: 14 },
    trafficSpeedFactor: 1.08,
  },
  {
    id: 'chattogram',
    order: 3,
    nameBn: 'চট্টগ্রাম',
    taglineBn: 'ট্রাক বেশি • পাহাড় ও বন্দর!',
    nameEn: 'Chattogram',
    taglineEn: 'Heavy trucks • Hills & Port!',
    skyColor: 0x7cbbe8,
    fogColor: 0xb1d4ea,
    groundColor: 0x6c9c5c,
    roadColor: '#383d46',
    sidewalkColor: 0xc2b59f,
    buildingPalette: [0xdde4e8, 0xd49c7c, 0xa8bcd0, 0xe8c796],
    awningPalette: [0x0369a1, 0xb91c1c, 0xd97706, 0x0f766e],
    signTexts: ['চট্টগ্রাম বন্দর', 'মেজবানি ঘর', 'কার্গো গেট', 'পতেঙ্গা মোড়', 'শিপিং অফিস'],
    landmark: 'port',
    weights: { bus: 14, truck: 28, cng: 18, car: 16, bike: 12, rickshaw: 12 },
    trafficSpeedFactor: 1.15,
  },
  {
    id: 'khulna',
    order: 4,
    nameBn: 'খুলনা',
    nameEn: 'Khulna',
    taglineBn: 'সুন্দরবনের ঘ্রাণ • রিকশার ভিড়!',
    taglineEn: 'Sundarban breeze • Busy rickshaws!',
    skyColor: 0x8fd1c4,
    fogColor: 0xb7dfd6,
    groundColor: 0x5c9650,
    roadColor: '#3d4248',
    sidewalkColor: 0xb5b29e,
    buildingPalette: [0xe6ebd8, 0xc7d6c0, 0xebd2b0, 0xbad0c7],
    awningPalette: [0x047857, 0xb45309, 0xbe123c, 0x1d4ed8],
    signTexts: ['সুন্দরবন ট্যুর', 'চিংড়ি বাজার', 'রূপসা ঘাট', 'খুলনা মিষ্টি', 'বাইক সার্ভিস'],
    landmark: 'sundarban',
    weights: { bus: 15, truck: 18, cng: 16, car: 14, bike: 15, rickshaw: 22 },
    trafficSpeedFactor: 1.18,
  },
  {
    id: 'rajshahi',
    order: 5,
    nameBn: 'রাজশাহী',
    nameEn: 'Rajshahi',
    taglineBn: 'আমের শহর • রেশমি রাস্তা!',
    taglineEn: 'Mango city • Wide sunny roads!',
    skyColor: 0x99cff5,
    fogColor: 0xc2def5,
    groundColor: 0x86ab54,
    roadColor: '#41454f',
    sidewalkColor: 0xd1c2aa,
    buildingPalette: [0xf2dfc8, 0xead0b0, 0xf5e8cf, 0xd8c2ae],
    awningPalette: [0xea580c, 0x65a30d, 0x0284c7, 0xdc2626],
    signTexts: ['ফজলি আম', 'রাজশাহী সিল্ক', 'পদ্মা পাড়', 'আমের আড়ত', 'চা-সিঙ্গারা'],
    landmark: 'mango',
    weights: { bus: 14, truck: 14, cng: 18, car: 16, bike: 20, rickshaw: 18 },
    trafficSpeedFactor: 1.22,
  },
  {
    id: 'barishal',
    order: 6,
    nameBn: 'বরিশাল',
    nameEn: 'Barishal',
    taglineBn: 'নদীর বাতাস • স্পিড হাই!',
    taglineEn: 'River breeze • Fast lane!',
    skyColor: 0x76c7ed,
    fogColor: 0xaad8ee,
    groundColor: 0x5c9b6e,
    roadColor: '#3a414c',
    sidewalkColor: 0xbfc7c8,
    buildingPalette: [0xddebf2, 0xe8dfd1, 0xc3dceb, 0xf0d6c2],
    awningPalette: [0x0284c7, 0x0d9488, 0xd97706, 0xe11d48],
    signTexts: ['লঞ্চ ঘাট', 'ইলিশ বাজার', 'কীর্তনখোলা', 'পেয়ারা বাগান', 'হোটেল নদী'],
    landmark: 'river',
    weights: { bus: 16, truck: 14, cng: 20, car: 16, bike: 18, rickshaw: 16 },
    trafficSpeedFactor: 1.26,
  },
  {
    id: 'rangpur',
    order: 7,
    nameBn: 'রংপুর',
    nameEn: 'Rangpur',
    taglineBn: 'উত্তরের হাওয়া • সাবধানে চালাও!',
    taglineEn: 'Northern wind • Watch the trucks!',
    skyColor: 0x8ccbe6,
    fogColor: 0xbddce8,
    groundColor: 0x75a65c,
    roadColor: '#3c4048',
    sidewalkColor: 0xc8c0ae,
    buildingPalette: [0xe6d8c3, 0xd2dfd1, 0xe8c7b5, 0xc4d0dc],
    awningPalette: [0x16a34a, 0xdc2626, 0x2563eb, 0xca8a04],
    signTexts: ['রংপুর মোড়', 'শতরঞ্জি ঘর', 'হাড়িভাঙ্গা আম', 'তিস্তা রোড', 'আলুর আড়ত'],
    landmark: 'bridge',
    weights: { bus: 18, truck: 22, cng: 14, car: 14, bike: 18, rickshaw: 14 },
    trafficSpeedFactor: 1.3,
  },
  {
    id: 'mymensingh',
    order: 8,
    nameBn: 'ময়মনসিংহ',
    nameEn: 'Mymensingh',
    taglineBn: 'ব্রহ্মপুত্রের পাড় • ফাইনাল চাপ!',
    taglineEn: 'Brahmaputra bank • Peak chaos!',
    skyColor: 0x80c9f0,
    fogColor: 0xb0d9ee,
    groundColor: 0x62a357,
    roadColor: '#383d47',
    sidewalkColor: 0xbfb8a8,
    buildingPalette: [0xeed9c4, 0xd9c2a8, 0xc5d8d0, 0xebd0c8],
    awningPalette: [0xbe123c, 0x15803d, 0x1d4ed8, 0xd97706],
    signTexts: ['ব্রহ্মপুত্র', 'মুক্তাগাছা মণ্ডা', 'গাঙ্গিনার পাড়', 'বাইপাস মোড়', 'টং দোকান'],
    landmark: 'campus',
    weights: { bus: 22, truck: 22, cng: 18, car: 14, bike: 12, rickshaw: 12 },
    trafficSpeedFactor: 1.35,
  },
];

export const AUTO_COLORS: AutoColorSkin[] = [
  {
    id: 'gold',
    nameBn: 'বাংলার সোনার অটো',
    nameEn: 'Golden Easy Bike',
    bodyHex: 0xf6b91c,
    canopyHex: 0xfacc15,
    accentHex: 0x18181b,
    swatch: 'linear-gradient(135deg,#fde047,#d97706)',
    price: 0,
    variant: 'gold',
    badgeBn: 'ক্রাউন',
  },
  {
    id: 'fire',
    nameBn: 'আগুন এডিশন',
    nameEn: 'Fire Edition',
    bodyHex: 0x1f242b,
    canopyHex: 0x181c22,
    accentHex: 0xf97316,
    swatch: 'linear-gradient(135deg,#18181b,#f97316,#ef4444)',
    price: 0,
    variant: 'fire',
    badgeBn: 'আগুন',
  },
  {
    id: 'emerald',
    nameBn: 'সবুজ বিস্ময়',
    nameEn: 'Emerald King',
    bodyHex: 0x0ea65c,
    canopyHex: 0xf4c430,
    accentHex: 0xe63946,
    swatch: '#0ea65c',
    price: 0,
    variant: 'classic',
  },
  {
    id: 'crimson',
    nameBn: 'লাল মরিচ',
    nameEn: 'Red Chili',
    bodyHex: 0xd92638,
    canopyHex: 0xfef08a,
    accentHex: 0x111827,
    swatch: '#d92638',
    price: 2500,
    variant: 'classic',
  },
  {
    id: 'royal',
    nameBn: 'নীল বাদশা',
    nameEn: 'Royal Blue',
    bodyHex: 0x1d68d8,
    canopyHex: 0xfb923c,
    accentHex: 0xf8fafc,
    swatch: '#1d68d8',
    price: 4500,
    variant: 'classic',
  },
  {
    id: 'magenta',
    nameBn: 'ঢাকাই পিংক',
    nameEn: 'Dhaka Magenta',
    bodyHex: 0xd92694,
    canopyHex: 0x38bdf8,
    accentHex: 0xfde047,
    swatch: '#d92694',
    price: 12000,
    variant: 'classic',
  },
];

export const HORN_OPTIONS: HornOption[] = [
  {
    id: 'classic',
    nameBn: 'ক্লাসিক পিপ-পিপ',
    nameEn: 'Classic Peep-Peep',
    descBn: 'পরিচিত অটোর মিষ্টি ডাবল হর্ন',
    descEn: 'Familiar double auto peep',
    price: 0,
  },
  {
    id: 'truck',
    nameBn: 'মামার এয়ার হর্ন',
    nameEn: 'Highway Air Horn',
    descBn: 'রাস্তা ফাঁকা করার জোরালো ব্লাস্ট',
    descEn: 'Loud bass highway blast',
    price: 3000,
  },
  {
    id: 'melody',
    nameBn: 'ডিস্কো পাগলা',
    nameEn: 'Disco Melody',
    descBn: 'সুরেলা কার্টুন টিউন হর্ন',
    descEn: 'Bouncy cartoon tune horn',
    price: 6000,
  },
];

export const VOICE_LINES = {
  hit: [
    'ওই মামা, দেখে চালান!',
    'আরে আমার গাড়িটা শেষ!',
    'অন্ধ নাকি ভাই?!',
    'এইডা রাস্তা না বাপের মাঠ!',
  ],
  chase: ['ধর ধর, পালাইতেছে!', 'অটোওয়ালা ধররে!', 'পালাইতে দিবি না!'],
  bus: ['বাস আইতেছে, সর সর!', 'সামনে ট্রাক, ব্রেক মারো!'],
  lowBattery: ['চার্জ শেষ, খুঁটি খুঁজো!', 'হলুদ খুঁটি দেখো ভাই!'],
  charging: ['চুরাই লাইন, কেউ দেখিস না!', 'তার লাগাও, ফুল চার্জ!'],
  gameover: ['আজকে আর রেহাই নাই!', 'মামা, ধরা খাইছেন!'],
};

export const TRAFFIC_DAMAGE_MAP: Record<TrafficKind, number> = {
  bus: 0, // Instant game over
  truck: 0, // Instant game over
  car: 1200,
  cng: 700,
  bike: 500,
  rickshaw: 350,
};

export const SHOP_DAMAGE_VALUE = 900;
