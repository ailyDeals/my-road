import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Flame,
  Gem,
  Move,
  Pause,
  Play,
  Settings,
  Sparkles,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import { RastaAmarEngine } from './game/engine';
import {
  AUTO_COLORS,
  DISTRICTS,
  HORN_OPTIONS,
  type AuthUser,
  type HudLayoutMap,
  type HudSnapshot,
  type LeaderboardEntry,
  type PlayerProgress,
  type SettingsState,
} from './game/types';
import {
  DEFAULT_PROGRESS,
  DEFAULT_SETTINGS,
  computePlayerLevel,
  formatTaka,
  loadHudLayout,
  loadProgress,
  loadSettings,
  resolveResponsiveHudPositions,
  saveHudLayout,
  saveProgress,
  saveSettings,
} from './game/rules';
import {
  fetchUserProfile,
  flushOfflineQueue,
  getSavedGuestUser,
  isFirebaseReady,
  loadOfflineQueue,
  loginWithGoogle,
  logoutUser,
  saveScoreWithOfflineFallback,
  subscribeAuth,
  subscribeLeaderboard,
} from './game/firebaseService';
import {
  GameOverModal,
  GarageModal,
  PauseModal,
  SettingsModal,
} from './components/GameModals';
import {
  HudCustomizerOverlay,
  LeaderboardModal,
  LoginModal,
  ProfileModal,
} from './components/AccountModals';
import { LoadingScreen } from './components/LoadingScreen';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  score: 0,
  combo: 0,
  comboTimer: 0,
  distance: 0,
  speedKmh: 0,
  battery: 100,
  isCharging: false,
  chaserCount: 0,
  grabCount: 0,
  districtIndex: 0,
  districtNameBn: DISTRICTS[0].nameBn,
  districtNameEn: DISTRICTS[0].nameEn,
  busWarning: false,
  voiceLine: null,
  voiceId: 0,
  districtBannerId: 0,
  hitFlash: 0,
  gameOverReason: null,
  finalCoinsEarned: 0,
  isNewBest: false,
};

type ActiveModal =
  | 'none'
  | 'garage'
  | 'settings'
  | 'leaderboard'
  | 'profile'
  | 'login'
  | 'customize';

async function requestLandscapeMode(): Promise<void> {
  try {
    const docEl = document.documentElement as HTMLElement & {
      requestFullscreen?: () => Promise<void>;
    };
    if (docEl.requestFullscreen && !document.fullscreenElement) {
      await docEl.requestFullscreen().catch(() => {});
    }
    const orient = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (orient?.lock) {
      await orient.lock('landscape').catch(() => {});
    }
  } catch {
    // Some desktop/iOS browsers disallow programmatic lock; fallback banner handles it.
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RastaAmarEngine | null>(null);

  const [settings, setSettings] = useState<SettingsState>(() =>
    typeof window !== 'undefined' ? loadSettings() : DEFAULT_SETTINGS,
  );
  const [progress, setProgress] = useState<PlayerProgress>(() =>
    typeof window !== 'undefined' ? loadProgress() : DEFAULT_PROGRESS,
  );
  const [hudLayout, setHudLayout] = useState<HudLayoutMap>(() => loadHudLayout());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [toast, setToast] = useState<{ msg: string; id: number } | null>(null);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [portraitBypassed, setPortraitBypassed] = useState(false);
  const [showLoader, setShowLoader] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1' && params.get('skipLoader') !== '1';
  });
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  });

  // Firebase Auth & Live Leaderboard state
  const [user, setUser] = useState<AuthUser | null>(null);
  const [boardEntries, setBoardEntries] = useState<LeaderboardEntry[]>([]);
  const [boardSource, setBoardSource] = useState<'firebase' | 'local'>('local');
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() =>
    typeof window !== 'undefined' ? loadOfflineQueue().length : 0,
  );

  const lang = settings.language;
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const userRef = useRef(user);
  userRef.current = user;
  const bypassRef = useRef(portraitBypassed);
  bypassRef.current = portraitBypassed;

  const showToast = useCallback((msg: string) => {
    setToast({ msg, id: Date.now() });
  }, []);

  // Resilient Portrait/Landscape detection (handles Android/iOS stale orientationchange dimensions)
  useEffect(() => {
    const check = () => {
      const vw = window.visualViewport?.width || window.innerWidth;
      const vh = window.visualViewport?.height || window.innerHeight;
      setViewport({ w: vw, h: vh });

      const mqLandscape =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(orientation: landscape)').matches;
      const angle =
        typeof screen !== 'undefined' && screen.orientation
          ? Math.abs(screen.orientation.angle % 180)
          : 0;
      const looksLandscape = vw >= vh || mqLandscape || angle === 90;
      const portrait = !looksLandscape && vw <= 900;

      if (!portrait) {
        setPortraitBypassed(false);
      }
      setIsPortraitMobile(portrait);
      engineRef.current?.setOrientationPaused(portrait && !bypassRef.current);
    };

    const delayedCheck = () => {
      check();
      window.setTimeout(check, 140);
      window.setTimeout(check, 360);
    };

    check();
    window.addEventListener('resize', delayedCheck);
    window.addEventListener('orientationchange', delayedCheck);
    window.visualViewport?.addEventListener('resize', delayedCheck);
    return () => {
      window.removeEventListener('resize', delayedCheck);
      window.removeEventListener('orientationchange', delayedCheck);
      window.visualViewport?.removeEventListener('resize', delayedCheck);
    };
  }, []);

  // Subscribe to Firebase Auth (or saved guest)
  useEffect(() => {
    const unsub = subscribeAuth(async (nextUser) => {
      setUser(nextUser);
      if (nextUser && !nextUser.isGuest) {
        const remote = await fetchUserProfile(nextUser.uid);
        if (remote) {
          const merged: PlayerProgress = {
            ...progressRef.current,
            bestScore: Math.max(progressRef.current.bestScore, remote.bestScore || 0),
            totalCoins: Math.max(progressRef.current.totalCoins, remote.totalCoins || 0),
            totalRuns: Math.max(progressRef.current.totalRuns, remote.totalRuns || 0),
            bestDistance: Math.max(
              progressRef.current.bestDistance,
              remote.bestDistance || 0,
            ),
            highestDistrictIndex: Math.max(
              progressRef.current.highestDistrictIndex,
              remote.highestDistrictIndex || 0,
            ),
          };
          saveProgress(merged);
          setProgress(merged);
        }
        const flushed = await flushOfflineQueue(nextUser);
        setPendingSyncCount(loadOfflineQueue().length);
        if (flushed > 0) {
          showToast(`অফলাইন স্কোর Firebase এ সেভ হইছে ✅`);
        }
      }
    });
    return unsub;
  }, [showToast]);

  // Flush offline score queue when internet reconnects
  useEffect(() => {
    const onOnline = async () => {
      if (userRef.current && !userRef.current.isGuest) {
        const flushed = await flushOfflineQueue(userRef.current);
        setPendingSyncCount(loadOfflineQueue().length);
        if (flushed > 0) {
          showToast(lang === 'bn' ? 'অফলাইন স্কোর সিঙ্ক হইছে ✅' : 'Offline scores synced ✅');
        }
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [lang, showToast]);

  // Live Leaderboard listener
  useEffect(() => {
    const unsub = subscribeLeaderboard(user?.uid || null, (entries, source) => {
      setBoardEntries(entries);
      setBoardSource(source);
    });
    return unsub;
  }, [user?.uid, activeModal]);

  // Mount isolated Three.js engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new RastaAmarEngine(el, settings, progressRef.current, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onRunFinished: (score, distance, districtIdx, coinsEarned) => {
        const prev = progressRef.current;
        const isNewBest = score > prev.bestScore;
        const next: PlayerProgress = {
          ...prev,
          bestScore: Math.max(prev.bestScore, score),
          bestDistance: Math.max(prev.bestDistance, distance),
          highestDistrictIndex: Math.max(prev.highestDistrictIndex, districtIdx),
          totalRuns: prev.totalRuns + 1,
          totalCoins: prev.totalCoins + coinsEarned,
          diamonds: (prev.diamonds ?? 25) + (districtIdx >= 1 ? 5 : 2),
        };
        saveProgress(next);
        setProgress(next);

        const activeUser = userRef.current || getSavedGuestUser();
        if (!userRef.current) setUser(activeUser);
        saveScoreWithOfflineFallback(
          activeUser,
          score,
          distance,
          districtIdx,
          next,
        ).then(({ syncedOnline }) => {
          setPendingSyncCount(loadOfflineQueue().length);
          showToast(
            syncedOnline
              ? lang === 'bn'
                ? 'Firebase এ স্কোর সেভ হইছে ✅'
                : 'Score saved to Firebase ✅'
              : lang === 'bn'
                ? 'অফলাইনে সেভ হইছে ✅'
                : 'Saved locally ✅',
          );
        });

        return { isNewBest };
      },
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewGame();
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartPlay = useCallback(() => {
    requestLandscapeMode();
    engineRef.current?.startNewGame();
  }, []);

  const handleSettingsChange = useCallback(
    (next: SettingsState) => {
      setSettings(next);
      saveSettings(next);
      engineRef.current?.updateSettings(next);
      showToast(next.language === 'bn' ? 'সেভ হইছে ✅' : 'Saved ✅');
    },
    [showToast],
  );

  const handleToggleSound = useCallback(() => {
    const next: SettingsState = { ...settings, sound: !settings.sound };
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  }, [settings]);

  const handleSelectOrBuyColor = useCallback(
    (colorId: string) => {
      const skin = AUTO_COLORS.find((c) => c.id === colorId);
      if (!skin) return;
      const cur = progressRef.current;
      let next = cur;
      if (cur.unlockedColors.includes(colorId)) {
        next = { ...cur, selectedColor: colorId };
      } else if (cur.totalCoins >= skin.price) {
        next = {
          ...cur,
          totalCoins: cur.totalCoins - skin.price,
          unlockedColors: [...cur.unlockedColors, colorId],
          selectedColor: colorId,
        };
      } else {
        return;
      }
      saveProgress(next);
      setProgress(next);
      engineRef.current?.updateProgress(next);
      showToast(lang === 'bn' ? 'সেভ হইছে ✅' : 'Saved ✅');
    },
    [lang, showToast],
  );

  const handleSelectOrBuyHorn = useCallback(
    (hornId: string) => {
      const horn = HORN_OPTIONS.find((h) => h.id === hornId);
      if (!horn) return;
      const cur = progressRef.current;
      let next = cur;
      if (cur.unlockedHorns.includes(hornId)) {
        next = { ...cur, selectedHorn: hornId };
      } else if (cur.totalCoins >= horn.price) {
        next = {
          ...cur,
          totalCoins: cur.totalCoins - horn.price,
          unlockedHorns: [...cur.unlockedHorns, hornId],
          selectedHorn: hornId,
        };
      } else {
        return;
      }
      saveProgress(next);
      setProgress(next);
      engineRef.current?.updateProgress(next);
      engineRef.current?.triggerHorn();
      showToast(lang === 'bn' ? 'সেভ হইছে ✅' : 'Saved ✅');
    },
    [lang, showToast],
  );

  const handleSaveHudLayout = useCallback(
    (next: HudLayoutMap) => {
      setHudLayout(next);
      saveHudLayout(next);
      setActiveModal('none');
      showToast(lang === 'bn' ? 'কন্ট্রোল সেভ হইছে ✅' : 'Controls saved ✅');
    },
    [lang, showToast],
  );

  const handleGoogleLogin = useCallback(async () => {
    const res = await loginWithGoogle();
    if (res.user) {
      setUser(res.user);
      setActiveModal('none');
      showToast(lang === 'bn' ? 'লগইন হইছে ✅' : 'Signed in ✅');
      return undefined;
    }
    return res.error || 'Login failed';
  }, [lang, showToast]);

  const handleGuestPlay = useCallback(() => {
    const guest = getSavedGuestUser();
    setUser(guest);
    setActiveModal('none');
    showToast(lang === 'bn' ? 'অতিথি হিসেবে শুরু ✅' : 'Playing as Guest ✅');
  }, [lang, showToast]);

  const handleLogout = useCallback(async () => {
    await logoutUser();
    const guest = getSavedGuestUser();
    setUser(guest);
    setActiveModal('none');
    showToast(lang === 'bn' ? 'লগআউট হইছে' : 'Signed out');
  }, [lang, showToast]);

  const currentDistrict = DISTRICTS[hud.districtIndex] || DISTRICTS[0];
  const { level, xpPct } = computePlayerLevel(progress);
  const selectedSkin =
    AUTO_COLORS.find((c) => c.id === progress.selectedColor) || AUTO_COLORS[0];
  const featuredSkins = AUTO_COLORS.slice(0, 3);
  const showPortraitOverlay = isPortraitMobile && !portraitBypassed;

  const bindTouch = (control: 'left' | 'right' | 'gas' | 'brake') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      engineRef.current?.setTouchControl(control, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      engineRef.current?.setTouchControl(control, false);
    },
    onPointerCancel: () => {
      engineRef.current?.setTouchControl(control, false);
    },
  });

  const resolvedBtns = resolveResponsiveHudPositions(
    hudLayout,
    viewport.w,
    viewport.h,
  );

  const btnStyle = (id: keyof HudLayoutMap): React.CSSProperties => {
    const p = resolvedBtns[id];
    return {
      position: 'fixed',
      left: `${p.xPx}px`,
      top: `${p.yPx}px`,
      opacity: p.opacity,
      transform: `translate(-50%, -50%) scale(${p.scale})`,
    };
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#172133]">
      {/* Isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        data-testid="game-canvas"
        className="w-full h-full"
      />

      {/* Red flash overlay on hits */}
      {hud.hitFlash > 0.02 && (
        <div
          className="fixed inset-0 z-20 pointer-events-none bg-red-600"
          style={{ opacity: Math.min(0.55, hud.hitFlash * 0.55) }}
        />
      )}

      {/* Startup Loading Screen (hero auto image, progress bar, Bengali tips) */}
      {showLoader && (
        <LoadingScreen lang={lang} onDone={() => setShowLoader(false)} />
      )}

      {/* Portrait lock overlay with animated rotating phone SVG + fallback bypass if phone Auto-Rotate is off */}
      {showPortraitOverlay && !showLoader && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#0f172a] text-[#facc15] p-6 text-center pointer-events-auto">
          <div className="mb-4 relative w-28 h-28 flex items-center justify-center">
            <svg
              viewBox="0 0 96 96"
              className="w-24 h-24 animate-rotate-phone"
              role="img"
              aria-label="Rotate phone to landscape"
            >
              <rect
                x="28"
                y="12"
                width="40"
                height="72"
                rx="8"
                fill="#1e293b"
                stroke="#facc15"
                strokeWidth="5"
              />
              <rect x="33" y="22" width="30" height="50" rx="3" fill="#0ea65c" />
              <circle cx="48" cy="77" r="3" fill="#facc15" />
              <path
                d="M14 48 A34 34 0 0 1 28 20"
                fill="none"
                stroke="#ffffff"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="4 4"
              />
            </svg>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl font-extrabold mb-2">
            {lang === 'bn' ? 'ফোনটা কাত করো 🔄' : 'Rotate Your Phone 🔄'}
          </h2>
          <p className="text-white/90 text-sm sm:text-base mb-1.5 max-w-xs">
            {lang === 'bn'
              ? 'ফোনটা আড়াআড়ি (Landscape) করলেই খেলা নিজে নিজে শুরু হবে!'
              : 'Turn your phone sideways to landscape to play.'}
          </p>
          <p className="text-[#fde047]/80 text-xs mb-5 max-w-xs">
            {lang === 'bn'
              ? 'কাত করলে না ঘুরলে ফোনের Auto-Rotate চালু আছে কিনা দেখো।'
              : 'If it does not rotate, check Auto-Rotate in phone settings.'}
          </p>
          <button
            type="button"
            onClick={() => {
              void requestLandscapeMode();
            }}
            className="rounded-2xl bg-[#facc15] text-[#0f172a] font-display text-lg font-extrabold px-6 py-3 border-3 border-white shadow-[0_6px_0_#000000] active:translate-y-0.5 cursor-pointer mb-3"
          >
            {lang === 'bn' ? 'কাত করে ফুলস্ক্রিন খোলো' : 'Enter Landscape Fullscreen'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPortraitBypassed(true);
              engineRef.current?.setOrientationPaused(false);
            }}
            className="rounded-xl bg-white/12 text-white border border-white/40 px-4 py-2 text-xs font-bold cursor-pointer"
          >
            {lang === 'bn' ? 'এইভাবেই খেলো (Portrait)' : 'Continue in Portrait'}
          </button>
        </div>
      )}

      {/* ================= FREE FIRE / CAR GAME STYLE 3D GARAGE LOBBY ================= */}
      {hud.phase === 'title' && activeModal === 'none' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between p-3 sm:p-5 pointer-events-none">
          {/* Top Lobby Bar: Profile + Level/XP on left, Coins + Diamonds + Controls on right */}
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveModal(user ? 'profile' : 'login')}
              className="pointer-events-auto flex items-center gap-2 rounded-xl bg-[#0f172a]/92 border-2 border-[#facc15] px-2.5 py-1.5 text-left shadow-[0_4px_0_#000000] cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-[#0ea65c] border-2 border-white flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-display font-extrabold text-white text-sm sm:text-base max-w-[115px] truncate">
                    {user ? user.name : lang === 'bn' ? 'রাস্তার রাজা' : 'Racer'}
                  </span>
                  <span className="rounded bg-[#facc15] text-[#0f172a] font-extrabold text-[10px] px-1.5 py-0.5 leading-none shrink-0">
                    Lv.{level}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="w-20 sm:w-28 h-2 rounded-full bg-slate-700 overflow-hidden border border-white/25">
                    <div
                      className="h-full bg-[#10b981]"
                      style={{ width: `${Math.max(12, xpPct)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-300 tabular-nums">
                    {xpPct}%
                  </span>
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
              {/* Coins */}
              <div className="flex items-center gap-1 rounded-xl bg-[#0f172a]/92 border-2 border-[#facc15] px-2.5 py-1.5 text-[#facc15] font-extrabold text-xs sm:text-sm tabular-nums shadow-[0_3px_0_#000000]">
                <span>৳</span>
                <span>{formatTaka(progress.totalCoins)}</span>
              </div>
              {/* Diamonds */}
              <div className="flex items-center gap-1 rounded-xl bg-[#0f172a]/92 border-2 border-[#38bdf8] px-2.5 py-1.5 text-[#38bdf8] font-extrabold text-xs sm:text-sm tabular-nums shadow-[0_3px_0_#000000]">
                <Gem className="w-3.5 h-3.5 fill-current" />
                <span>{progress.diamonds ?? 25}</span>
              </div>
              <button
                type="button"
                onClick={handleToggleSound}
                aria-label={settings.sound ? 'Mute sound' : 'Unmute sound'}
                className="w-9 h-9 rounded-xl bg-[#0f172a]/92 border-2 border-white/75 text-white flex items-center justify-center cursor-pointer"
              >
                {settings.sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('settings')}
                aria-label={lang === 'bn' ? 'সেটিংস' : 'Settings'}
                className="w-9 h-9 rounded-xl bg-[#0f172a]/92 border-2 border-white/75 text-white flex items-center justify-center cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center-Left Event Banner + Center-Right subtle selected auto tag */}
          <div className="flex items-center justify-between gap-2 my-auto py-1">
            {/* Left Event Banner Card */}
            <button
              type="button"
              onClick={() => setActiveModal('leaderboard')}
              className="pointer-events-auto w-[132px] sm:w-[164px] md:w-[196px] text-left rounded-2xl bg-[#0f172a]/90 border-2 border-[#f97316] p-2 sm:p-2.5 md:p-3 shadow-[0_5px_0_#000000] cursor-pointer active:translate-y-0.5"
            >
              <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#facc15] mb-0.5">
                <Sparkles className="w-3 h-3 shrink-0" />
                {lang === 'bn' ? 'আজকের ইভেন্ট' : 'EVENT'}
              </div>
              <div className="font-display text-xs sm:text-sm md:text-base font-extrabold text-white leading-tight">
                {lang === 'bn' ? '৮ জেলা র‍্যালি' : '8-District Rush'}
              </div>
              <div className="text-[10px] text-slate-300 mt-0.5 leading-snug hidden sm:block">
                {lang === 'bn'
                  ? 'ঢাকা থেকে ময়মনসিংহ ছুটে যাও!'
                  : 'Race across all 8 districts!'}
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-[#f97316] px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold text-white">
                <Gem className="w-2.5 h-2.5" />
                <span>{lang === 'bn' ? '+৫ ডায়মন্ড' : '+5 Gems'}</span>
              </div>
            </button>

            {/* Right Selected Auto Badge (shown on medium/large screens so small phones stay clean) */}
            <div className="hidden md:flex flex-col items-end pointer-events-none">
              <div className="rounded-xl bg-[#0f172a]/85 border-2 border-[#facc15] px-3 py-1.5 text-right">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#facc15]">
                  {lang === 'bn' ? 'রাস্তা আমার · ৩D গ্যারেজ' : 'RASTA AMAR · 3D'}
                </div>
                <div className="font-display text-lg font-extrabold text-white leading-tight">
                  {lang === 'bn' ? selectedSkin.nameBn : selectedSkin.nameEn}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Lobby Bar: Dock (single clean row) + Big Right "খেলা শুরু" CTA */}
          <div className="flex items-end justify-between gap-2 sm:gap-3">
            <div className="flex flex-col gap-1.5 pointer-events-auto min-w-0">
              {/* Quick showcase skin pills */}
              <div className="flex items-center gap-1">
                {featuredSkins.map((skin) => {
                  const isActive = progress.selectedColor === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => handleSelectOrBuyColor(skin.id)}
                      className={`flex items-center gap-1 rounded-lg px-2 py-0.5 sm:py-1 text-[10px] sm:text-xs font-extrabold border-2 cursor-pointer transition whitespace-nowrap ${
                        isActive
                          ? 'bg-[#facc15] text-[#0f172a] border-white shadow'
                          : 'bg-[#0f172a]/88 text-white border-white/40'
                      }`}
                    >
                      {skin.variant === 'gold' ? (
                        <Crown className="w-3 h-3 shrink-0" />
                      ) : skin.variant === 'fire' ? (
                        <Flame className="w-3 h-3 text-[#f97316] shrink-0" />
                      ) : null}
                      <span>
                        {skin.variant === 'gold'
                          ? lang === 'bn'
                            ? 'সোনার'
                            : 'Gold'
                          : skin.variant === 'fire'
                            ? lang === 'bn'
                              ? 'আগুন'
                              : 'Fire'
                            : lang === 'bn'
                              ? 'ক্লাসিক'
                              : 'Classic'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Navigation Dock (strict single horizontal row, zero wrapping!) */}
              <div className="flex items-center gap-1 sm:gap-2 flex-nowrap">
                <button
                  type="button"
                  onClick={() => setActiveModal('garage')}
                  className="flex items-center gap-1 rounded-xl bg-[#0f172a]/92 text-white border-2 border-[#0ea65c] px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-sm font-extrabold shadow-[0_3px_0_#000000] cursor-pointer active:translate-y-0.5 whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0ea65c]" />
                  {lang === 'bn' ? 'গ্যারেজ' : 'Garage'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('leaderboard')}
                  className="flex items-center gap-1 rounded-xl bg-[#0f172a]/92 text-white border-2 border-[#38bdf8] px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-sm font-extrabold shadow-[0_3px_0_#000000] cursor-pointer active:translate-y-0.5 whitespace-nowrap"
                >
                  <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#facc15]" />
                  {lang === 'bn' ? 'লিডারবোর্ড' : 'Rank'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('profile')}
                  className="flex items-center gap-1 rounded-xl bg-[#0f172a]/92 text-white border-2 border-white/70 px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-sm font-extrabold shadow-[0_3px_0_#000000] cursor-pointer active:translate-y-0.5 whitespace-nowrap"
                >
                  <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#a78bfa]" />
                  {lang === 'bn' ? 'প্রোফাইল' : 'Profile'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('customize')}
                  className="flex items-center gap-1 rounded-xl bg-[#0f172a]/92 text-white border-2 border-[#f97316] px-2 py-1.5 sm:py-2 text-[11px] sm:text-xs font-extrabold shadow-[0_3px_0_#000000] cursor-pointer active:translate-y-0.5 whitespace-nowrap"
                  aria-label={lang === 'bn' ? 'কন্ট্রোল' : 'Controls'}
                >
                  <Move className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#f97316]" />
                  <span className="hidden md:inline">
                    {lang === 'bn' ? 'কন্ট্রোল' : 'HUD'}
                  </span>
                </button>
              </div>
            </div>

            {/* Big Right-Bottom Free Fire Style "খেলা শুরু" Button */}
            <button
              type="button"
              data-start="true"
              onClick={handleStartPlay}
              className="pointer-events-auto shrink-0 flex items-center gap-1.5 sm:gap-2.5 rounded-2xl bg-[#facc15] text-[#0f172a] font-display text-lg sm:text-2xl md:text-3xl font-extrabold px-4 sm:px-8 md:px-10 py-2.5 sm:py-3.5 md:py-4 border-4 border-white shadow-[0_6px_0_#b45309,0_10px_24px_rgba(250,204,21,0.35)] active:translate-y-1 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 sm:w-7 sm:h-7 fill-current" />
              <span>{lang === 'bn' ? 'খেলা শুরু' : 'PLAY'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ================= ACTIVE PLAYING HUD ================= */}
      {(hud.phase === 'playing' || hud.phase === 'paused') &&
        activeModal !== 'customize' && (
          <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
            {/* Top perimeter corners */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col items-start">
                <div className="rounded-xl bg-[#0f172a]/88 border-2 border-[#facc15] px-3 py-1.5 shadow-[0_3px_0_rgba(15,23,42,0.5)]">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#facc15] leading-none">
                    {lang === 'bn' ? 'জাতীয় ক্ষতি' : 'DAMAGE'}
                  </div>
                  <div
                    data-testid="hud-score"
                    className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight tabular-nums"
                  >
                    ৳ {formatTaka(hud.score)}
                  </div>
                </div>
                {hud.combo > 1 && (
                  <div className="mt-1 inline-flex items-center bg-[#facc15] text-[#0f172a] font-display text-sm font-extrabold px-2 py-0.5 rounded-lg border-2 border-[#0f172a]">
                    COMBO x{hud.combo}
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center">
                <div className="rounded-xl bg-[#0f172a]/85 border-2 border-[#facc15] px-3 py-1 text-center">
                  <div className="font-display text-sm sm:text-base font-extrabold text-[#facc15] leading-tight">
                    {lang === 'bn' ? currentDistrict.nameBn : currentDistrict.nameEn}
                  </div>
                  <div className="text-[11px] font-bold text-white tabular-nums leading-none">
                    {hud.distance} m · {hud.speedKmh} km/h
                  </div>
                </div>
                {hud.busWarning && (
                  <div className="mt-1.5 rounded-lg bg-[#dc2626] border-2 border-white px-2.5 py-0.5 text-white font-extrabold text-xs">
                    {lang === 'bn' ? 'বাস/ট্রাক সামনে! সরো!' : 'BUS / TRUCK AHEAD!'}
                  </div>
                )}
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-1.5 pointer-events-auto">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleToggleSound();
                    }}
                    aria-label="Toggle mute"
                    className="w-9 h-9 rounded-xl bg-[#0f172a]/88 border-2 border-white/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    {settings.sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      engineRef.current?.togglePause();
                    }}
                    aria-label="Pause game"
                    className="w-9 h-9 rounded-xl bg-[#facc15] border-2 border-[#0f172a] text-[#0f172a] flex items-center justify-center cursor-pointer"
                  >
                    <Pause className="w-4 h-4 fill-current" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 rounded-lg bg-[#0f172a]/88 border-2 border-white/70 px-2 py-1">
                  <Zap
                    className={`w-4 h-4 ${
                      hud.isCharging
                        ? 'text-[#facc15]'
                        : hud.battery < 25
                          ? 'text-red-400'
                          : 'text-emerald-400'
                    }`}
                  />
                  <div className="w-16 sm:w-20 h-2.5 rounded bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-100 ${
                        hud.isCharging
                          ? 'bg-[#facc15]'
                          : hud.battery < 25
                            ? 'bg-red-500'
                            : 'bg-emerald-400'
                      }`}
                      style={{ width: `${hud.battery}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-extrabold text-white tabular-nums w-8 text-right">
                    {hud.battery}%
                  </span>
                </div>

                {hud.chaserCount > 0 && (
                  <div className="rounded-lg bg-[#dc2626] border-2 border-white px-2.5 py-0.5 text-xs font-extrabold text-white tabular-nums shadow">
                    {lang === 'bn'
                      ? `পাবলিক ধাওয়া! (${hud.grabCount}/3)`
                      : `CROWD CHASE (${hud.grabCount}/3)`}
                  </div>
                )}
              </div>
            </div>

            {hud.districtBannerId > 0 && hud.phase === 'playing' && (
              <div
                key={`district-${hud.districtBannerId}`}
                className="fixed top-20 left-1/2 animate-district-banner pointer-events-none text-center"
              >
                <div className="font-display text-4xl sm:text-5xl font-extrabold text-[#facc15] hud-text-stroke leading-none">
                  {lang === 'bn' ? currentDistrict.nameBn : currentDistrict.nameEn}
                </div>
                <div className="text-sm sm:text-base font-extrabold text-white hud-text-stroke-sm">
                  {lang === 'bn' ? currentDistrict.taglineBn : currentDistrict.taglineEn}
                </div>
              </div>
            )}

            {hud.voiceLine && hud.voiceId > 0 && hud.phase === 'playing' && (
              <div
                key={`voice-${hud.voiceId}`}
                className="fixed bottom-28 left-1/2 animate-voice-pop pointer-events-none"
              >
                <div className="rounded-2xl bg-[#fffbeb] text-[#0f172a] font-display text-base sm:text-lg font-extrabold px-4 py-1.5 border-3 border-[#0f172a] shadow-[0_4px_0_#0f172a] whitespace-nowrap">
                  “{hud.voiceLine}”
                </div>
              </div>
            )}

            {/* Free Fire-style Customizable Positioned & Resized Controls */}
            <button
              type="button"
              aria-label="Steer left"
              style={btnStyle('left')}
              {...bindTouch('left')}
              className="pointer-events-auto w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#0f172a]/80 border-3 border-[#facc15] text-[#facc15] flex items-center justify-center active:bg-[#facc15] active:text-[#0f172a] cursor-pointer"
            >
              <ChevronLeft className="w-8 h-8" />
            </button>

            <button
              type="button"
              aria-label="Steer right"
              style={btnStyle('right')}
              {...bindTouch('right')}
              className="pointer-events-auto w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#0f172a]/80 border-3 border-[#facc15] text-[#facc15] flex items-center justify-center active:bg-[#facc15] active:text-[#0f172a] cursor-pointer"
            >
              <ChevronRight className="w-8 h-8" />
            </button>

            <button
              type="button"
              aria-label="Horn"
              style={btnStyle('horn')}
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.triggerHorn();
              }}
              className="pointer-events-auto px-5 h-12 sm:h-14 rounded-2xl bg-[#facc15] border-3 border-[#0f172a] text-[#0f172a] font-display font-extrabold text-base sm:text-lg shadow-[0_4px_0_#0f172a] active:brightness-95 cursor-pointer"
            >
              {lang === 'bn' ? 'হর্ন!' : 'HORN!'}
            </button>

            <button
              type="button"
              aria-label="Brake"
              style={btnStyle('brake')}
              {...bindTouch('brake')}
              className="pointer-events-auto w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#dc2626]/92 border-3 border-[#0f172a] text-white font-display font-extrabold text-xs sm:text-sm shadow-[0_4px_0_#0f172a] cursor-pointer"
            >
              {lang === 'bn' ? 'ব্রেক' : 'BRK'}
            </button>

            <button
              type="button"
              aria-label="Gas"
              style={btnStyle('gas')}
              {...bindTouch('gas')}
              className="pointer-events-auto w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#0ea65c]/92 border-3 border-[#0f172a] text-white font-display font-extrabold text-sm sm:text-base shadow-[0_4px_0_#0f172a] cursor-pointer"
            >
              {lang === 'bn' ? 'গ্যাস' : 'GAS'}
            </button>
          </div>
        )}

      {/* ================= MODALS ================= */}
      {hud.phase === 'paused' && activeModal === 'none' && !showPortraitOverlay && (
        <PauseModal
          lang={lang}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={handleStartPlay}
          onHome={() => engineRef.current?.returnToTitle()}
          onCustomizeHud={() => setActiveModal('customize')}
        />
      )}

      {hud.phase === 'gameover' && (
        <GameOverModal
          hud={hud}
          progress={progress}
          lang={lang}
          onRestart={handleStartPlay}
          onHome={() => engineRef.current?.returnToTitle()}
        />
      )}

      {activeModal === 'garage' && (
        <GarageModal
          progress={progress}
          lang={lang}
          onClose={() => setActiveModal('none')}
          onSelectOrBuyColor={handleSelectOrBuyColor}
          onSelectOrBuyHorn={handleSelectOrBuyHorn}
          onPreviewHorn={(hornId) => {
            const temp = { ...progressRef.current, selectedHorn: hornId };
            engineRef.current?.updateProgress(temp);
            engineRef.current?.triggerHorn();
            engineRef.current?.updateProgress(progressRef.current);
          }}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setActiveModal('none')}
          onCustomizeHud={() => setActiveModal('customize')}
          onPickMp3={(ev, file) => {
            engineRef.current?.setCustomVoiceFile(ev, file);
            showToast(lang === 'bn' ? `${file.name} লোড হইছে ✅` : `Loaded ${file.name}`);
          }}
          onPreviewMp3={(ev) => {
            const ok = engineRef.current?.previewVoiceEvent(ev);
            if (!ok) {
              showToast(
                lang === 'bn'
                  ? 'আগে এই ইভেন্টের MP3 ফাইল দিন'
                  : 'Add an MP3 file for this event first',
              );
            }
          }}
        />
      )}

      {activeModal === 'leaderboard' && (
        <LeaderboardModal
          lang={lang}
          entries={boardEntries}
          source={boardSource}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'profile' && (
        <ProfileModal
          lang={lang}
          user={user}
          progress={progress}
          pendingSyncCount={pendingSyncCount}
          onLoginClick={() => setActiveModal('login')}
          onLogout={handleLogout}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'login' && (
        <LoginModal
          lang={lang}
          firebaseConfigured={isFirebaseReady()}
          onGoogleLogin={handleGoogleLogin}
          onGuestPlay={handleGuestPlay}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'customize' && (
        <HudCustomizerOverlay
          lang={lang}
          layout={hudLayout}
          onSave={handleSaveHudLayout}
          onCancel={() => setActiveModal('none')}
        />
      )}

      {/* Save Toast */}
      {toast && (
        <div
          key={toast.id}
          className="fixed bottom-6 left-1/2 z-50 animate-toast-up pointer-events-none"
        >
          <div className="rounded-xl bg-[#0f172a] text-[#facc15] font-extrabold text-sm px-4 py-2 border-2 border-[#facc15] shadow-lg whitespace-nowrap">
            {toast.msg}
          </div>
        </div>
      )}
    </div>
  );
}
