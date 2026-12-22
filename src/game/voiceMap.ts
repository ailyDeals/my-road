export type VoiceEventKey =
  | 'hit'
  | 'chase'
  | 'bus'
  | 'lowBattery'
  | 'charging'
  | 'gameover';

export interface VoiceMp3Spec {
  event: VoiceEventKey;
  fileName: string;
  path: string;
  titleBn: string;
  titleEn: string;
  sampleLineBn: string;
  triggerDescBn: string;
  cooldownMs: number;
}

/**
 * আসল বাংলাদেশি মানুষের গলার MP3 ভয়েস ফাইলের সম্পূর্ণ লিস্ট।
 * ফাইলগুলো `public/audio/` ফোল্ডারে রেখে `public/audio/manifest.json` এ নাম লিখে দিলেই বাজবে।
 */
export const VOICE_MP3_LIST: VoiceMp3Spec[] = [
  {
    event: 'hit',
    fileName: 'hit.mp3',
    path: '/audio/hit.mp3',
    titleBn: 'ধাক্কা',
    titleEn: 'Crash / Smash',
    sampleLineBn: 'ওই মামা, দেখে চালান!',
    triggerDescBn: 'গাড়ি, CNG, বাইক, রিকশা বা দোকানে ধাক্কা দিলে',
    cooldownMs: 1200,
  },
  {
    event: 'chase',
    fileName: 'chase.mp3',
    path: '/audio/chase.mp3',
    titleBn: 'পাবলিক দৌড়',
    titleEn: 'Public Chase',
    sampleLineBn: 'ধর ধর, পালাইতেছে!',
    triggerDescBn: 'ক্ষুব্ধ পাবলিক পিছনে দৌড়ালে বা অটো ধরলে',
    cooldownMs: 2200,
  },
  {
    event: 'bus',
    fileName: 'bus.mp3',
    path: '/audio/bus.mp3',
    titleBn: 'বাস আসা',
    titleEn: 'Bus / Truck Warning',
    sampleLineBn: 'বাস আইতেছে, সর সর!',
    triggerDescBn: 'সামনে লাল রিং-ওয়ালা বাস বা ট্রাক এলে',
    cooldownMs: 2600,
  },
  {
    event: 'lowBattery',
    fileName: 'low_battery.mp3',
    path: '/audio/low_battery.mp3',
    titleBn: 'ব্যাটারি কম',
    titleEn: 'Low Battery',
    sampleLineBn: 'চার্জ শেষ, খুঁটি খুঁজো!',
    triggerDescBn: 'ব্যাটারি ২২% এর নিচে নেমে গেলে',
    cooldownMs: 5000,
  },
  {
    event: 'charging',
    fileName: 'charge.mp3',
    path: '/audio/charge.mp3',
    titleBn: 'চার্জ',
    titleEn: 'Illegal Charging',
    sampleLineBn: 'চুরাই লাইন, কেউ দেখিস না!',
    triggerDescBn: 'হলুদ খুঁটির নিচে চার্জ শুরু হলে',
    cooldownMs: 3500,
  },
  {
    event: 'gameover',
    fileName: 'caught.mp3',
    path: '/audio/caught.mp3',
    titleBn: 'গণধোলাই',
    titleEn: 'Mob Beatdown / Game Over',
    sampleLineBn: 'আজকে আর রেহাই নাই!',
    triggerDescBn: 'পাবলিক ধরে ফেললে বা খেলা শেষ হলে',
    cooldownMs: 1500,
  },
];

export const VOICE_MP3_BY_EVENT: Record<VoiceEventKey, VoiceMp3Spec> =
  VOICE_MP3_LIST.reduce(
    (acc, item) => {
      acc[item.event] = item;
      return acc;
    },
    {} as Record<VoiceEventKey, VoiceMp3Spec>,
  );
