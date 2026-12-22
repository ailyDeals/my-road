import {
  DISTRICT_LENGTH_METERS,
  DISTRICTS,
  SHOP_DAMAGE_VALUE,
  TRAFFIC_DAMAGE_MAP,
  type DistrictConfig,
  type GameOverReason,
  type HudButtonLayout,
  type HudLayoutMap,
  type PlayerProgress,
  type SettingsState,
  type TrafficKind,
} from './types';

export const ROAD_HALF_WIDTH = 6.6;
export const PLAYER_MAX_X = ROAD_HALF_WIDTH - 1.15;
export const MAX_SPEED_MS = 34; // ~122 km/h arcadey display speed
export const MIN_SPEED_MS = 0;
export const COMBO_WINDOW_SEC = 3.2;
export const MAX_COMBO = 10;
export const BATTERY_DRAIN_BASE = 2.0; // per second while rolling
export const BATTERY_CHARGE_RATE = 24; // per second on illegal charging pad
export const MAX_GRABBERS = 3;

export const DEFAULT_SETTINGS: SettingsState = {
  sound: true,
  voice: true,
  vibration: true,
  graphics: 'high',
  language: 'bn',
};

export const DEFAULT_PROGRESS: PlayerProgress = {
  bestScore: 0,
  totalCoins: 1500,
  diamonds: 25,
  totalRuns: 0,
  bestDistance: 0,
  highestDistrictIndex: 0,
  unlockedColors: ['gold', 'fire', 'emerald'],
  selectedColor: 'gold',
  unlockedHorns: ['classic'],
  selectedHorn: 'classic',
};

export function computePlayerLevel(progress: PlayerProgress): {
  level: number;
  xpPct: number;
} {
  const totalXp =
    progress.totalRuns * 120 +
    Math.floor(progress.bestScore / 50) +
    progress.highestDistrictIndex * 180;
  const level = Math.max(1, 1 + Math.floor(totalXp / 300));
  const xpPct = Math.min(100, Math.round(((totalXp % 300) / 300) * 100));
  return { level, xpPct };
}

export function computeChaseCameraTarget(
  playerX: number,
  speedNorm: number,
): { x: number; y: number; z: number; fov: number } {
  const clamped = Math.min(1, Math.max(0, speedNorm));
  return {
    x: playerX * 0.48,
    y: 5.2 - clamped * 0.45,
    z: 9.8 + clamped * 3.1,
    fov: 52 + clamped * 16,
  };
}

export const LOADING_TIPS_BN: string[] = [
  'বাস দেখলে সাবধান!',
  'ব্যাটারি শেষ হওয়ার আগে চার্জ দাও',
  'পাবলিক ৩ জন ধরলেই গণধোলাই!',
  'হর্ন দিলে রিকশা ও বাইক সরে যায়',
  'হলুদ চুরাই লাইনে স্পিড কমিয়ে চার্জ নাও',
];

export const LOADING_TIPS_EN: string[] = [
  'Watch out for oncoming buses!',
  'Recharge before the battery runs dry',
  '3 chasing people catching you means game over!',
  'Honk to scare rickshaws and bikes aside',
  'Slow down on yellow charging pads to recharge',
];

export function getDistrictIndexByDistance(distanceMeters: number): number {
  const safe = Math.max(0, distanceMeters);
  return Math.floor(safe / DISTRICT_LENGTH_METERS) % DISTRICTS.length;
}

export function getDistrictByDistance(distanceMeters: number): DistrictConfig {
  return DISTRICTS[getDistrictIndexByDistance(distanceMeters)];
}

export function calculateImpactDamage(
  baseDamage: number,
  currentCombo: number,
  comboTimer: number,
): { points: number; nextCombo: number; nextTimer: number } {
  const nextCombo =
    comboTimer > 0 ? Math.min(MAX_COMBO, currentCombo + 1) : 1;
  return {
    points: Math.round(baseDamage * nextCombo),
    nextCombo,
    nextTimer: COMBO_WINDOW_SEC,
  };
}

export function getTrafficDamageValue(kind: TrafficKind): number {
  return TRAFFIC_DAMAGE_MAP[kind];
}

export function getShopDamageValue(): number {
  return SHOP_DAMAGE_VALUE;
}

export function isFatalTrafficKind(kind: TrafficKind): boolean {
  return kind === 'bus' || kind === 'truck';
}

export function stepBattery(
  currentBattery: number,
  speedMs: number,
  isCharging: boolean,
  dt: number,
): number {
  if (isCharging) {
    return Math.min(100, currentBattery + BATTERY_CHARGE_RATE * dt);
  }
  const speedRatio = Math.min(1.5, Math.max(0.25, speedMs / 20));
  return Math.max(0, currentBattery - BATTERY_DRAIN_BASE * speedRatio * dt);
}

export function checkCrowdGameOver(
  grabCount: number,
  speedMs: number,
): GameOverReason | null {
  if (grabCount >= MAX_GRABBERS) return 'crowd';
  if (grabCount > 0 && speedMs <= 1.2) return 'crowd';
  return null;
}

export function speedToKmh(speedMs: number): number {
  return Math.round(Math.max(0, speedMs) * 3.1);
}

export function checkAabbOverlap(
  ax: number,
  az: number,
  ahw: number,
  ahd: number,
  bx: number,
  bz: number,
  bhw: number,
  bhd: number,
): boolean {
  return (
    Math.abs(ax - bx) < ahw + bhw && Math.abs(az - bz) < ahd + bhd
  );
}

export function pickWeightedTrafficKind(
  district: DistrictConfig,
  rng: () => number = Math.random,
): TrafficKind {
  const entries = Object.entries(district.weights) as [TrafficKind, number][];
  let total = 0;
  for (const [, w] of entries) total += w;
  let roll = rng() * total;
  for (const [kind, w] of entries) {
    roll -= w;
    if (roll <= 0) return kind;
  }
  return 'cng';
}

export function calculateDifficultyMultiplier(distanceMeters: number): number {
  return Math.min(1.65, 1 + Math.max(0, distanceMeters) / 9000);
}

export function calculateCoinsFromScore(score: number): number {
  return Math.max(50, Math.round(score * 0.25));
}

export function getSpawnIntervalSec(distanceMeters: number): number {
  const ramp = Math.min(1, Math.max(0, distanceMeters) / 6000);
  // Dense, lively Bangladesh road traffic right from the start (~0.78s -> ~0.38s)
  return 0.78 - ramp * 0.4;
}

export const DEFAULT_HUD_LAYOUT: HudLayoutMap = {
  left: { xPct: 8, yPct: 82, scale: 1.0, opacity: 0.9 },
  right: { xPct: 21, yPct: 82, scale: 1.0, opacity: 0.9 },
  horn: { xPct: 50, yPct: 85, scale: 1.0, opacity: 0.95 },
  brake: { xPct: 76, yPct: 82, scale: 1.0, opacity: 0.95 },
  gas: { xPct: 90, yPct: 81, scale: 1.1, opacity: 0.95 },
};

export function clampHudLayout(layout: HudButtonLayout): HudButtonLayout {
  return {
    xPct: Math.min(94, Math.max(6, layout.xPct)),
    yPct: Math.min(91, Math.max(16, layout.yPct)),
    scale: Math.min(1.55, Math.max(0.65, Number(layout.scale.toFixed(2)))),
    opacity:
      typeof layout.opacity === 'number'
        ? Math.min(1, Math.max(0.4, Number(layout.opacity.toFixed(2))))
        : 0.95,
  };
}

/**
 * Computes pixel coordinates and safe scale so driving controls
 * never overlap each other even on small landscape phones (e.g. 640px wide).
 */
export function resolveResponsiveHudPositions(
  layout: HudLayoutMap,
  viewportW: number,
  viewportH: number,
): Record<
  keyof HudLayoutMap,
  { xPx: number; yPx: number; scale: number; opacity: number }
> {
  const safeW = Math.max(320, viewportW);
  const safeH = Math.max(280, viewportH);
  // Gently scale down base buttons on compact phones so all 5 breathe nicely
  const viewportScale = safeW < 700 ? Math.max(0.76, safeW / 800) : 1;

  const baseSize: Record<keyof HudLayoutMap, number> = {
    left: 60,
    right: 60,
    horn: 84,
    brake: 60,
    gas: 72,
  };

  const toResolved = (id: keyof HudLayoutMap) => {
    const item = layout[id];
    const scale = Number((item.scale * viewportScale).toFixed(2));
    const half = (baseSize[id] * scale) / 2;
    const xPx = Math.min(
      safeW - half - 10,
      Math.max(half + 10, (item.xPct / 100) * safeW),
    );
    const yPx = Math.min(
      safeH - half - 10,
      Math.max(half + 10, (item.yPct / 100) * safeH),
    );
    return { xPx, yPx, scale, opacity: item.opacity ?? 0.95 };
  };

  const out = {
    left: toResolved('left'),
    right: toResolved('right'),
    horn: toResolved('horn'),
    brake: toResolved('brake'),
    gas: toResolved('gas'),
  };

  const gap = 12;
  // Guarantee steering pair (left/right) never overlap vertically close
  const steerSameBand = Math.abs(out.left.yPx - out.right.yPx) < 48;
  if (steerSameBand) {
    const minSteerDist =
      ((baseSize.left * out.left.scale) + (baseSize.right * out.right.scale)) / 2 + gap;
    if (out.right.xPx - out.left.xPx < minSteerDist) {
      out.right.xPx = Math.min(safeW - 40, out.left.xPx + minSteerDist);
    }
  }

  // Guarantee pedal pair (brake/gas) never overlap vertically close
  const pedalSameBand = Math.abs(out.brake.yPx - out.gas.yPx) < 52;
  if (pedalSameBand) {
    const minPedalDist =
      ((baseSize.brake * out.brake.scale) + (baseSize.gas * out.gas.scale)) / 2 + gap;
    if (out.gas.xPx - out.brake.xPx < minPedalDist) {
      out.brake.xPx = Math.max(40, out.gas.xPx - minPedalDist);
    }
  }

  return out;
}

const HUD_LAYOUT_KEY = 'rasta_amar_hud_layout_v2';

export function loadHudLayout(): HudLayoutMap {
  if (typeof window === 'undefined') return { ...DEFAULT_HUD_LAYOUT };
  try {
    const raw = window.localStorage.getItem(HUD_LAYOUT_KEY);
    if (!raw) return { ...DEFAULT_HUD_LAYOUT };
    const parsed = JSON.parse(raw) as Partial<HudLayoutMap>;
    return {
      left: clampHudLayout(parsed.left || DEFAULT_HUD_LAYOUT.left),
      right: clampHudLayout(parsed.right || DEFAULT_HUD_LAYOUT.right),
      horn: clampHudLayout(parsed.horn || DEFAULT_HUD_LAYOUT.horn),
      brake: clampHudLayout(parsed.brake || DEFAULT_HUD_LAYOUT.brake),
      gas: clampHudLayout(parsed.gas || DEFAULT_HUD_LAYOUT.gas),
    };
  } catch {
    return { ...DEFAULT_HUD_LAYOUT };
  }
}

export function saveHudLayout(layout: HudLayoutMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HUD_LAYOUT_KEY, JSON.stringify(layout));
  } catch {
    // ignore
  }
}

const PROGRESS_KEY = 'rasta_amar_progress_v1';
const SETTINGS_KEY = 'rasta_amar_settings_v1';

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return { ...DEFAULT_PROGRESS };
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const baseUnlocked = Array.isArray(parsed.unlockedColors)
      ? parsed.unlockedColors
      : [...DEFAULT_PROGRESS.unlockedColors];
    const mergedUnlocked = Array.from(
      new Set([...baseUnlocked, 'gold', 'fire', 'emerald']),
    );
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      diamonds:
        typeof parsed.diamonds === 'number'
          ? parsed.diamonds
          : DEFAULT_PROGRESS.diamonds,
      unlockedColors: mergedUnlocked,
      unlockedHorns: Array.isArray(parsed.unlockedHorns)
        ? parsed.unlockedHorns
        : [...DEFAULT_PROGRESS.unlockedHorns],
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings(): SettingsState {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<SettingsState>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: SettingsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatTaka(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}
