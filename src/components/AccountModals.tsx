import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudOff,
  Crown,
  LogOut,
  Move,
  RotateCcw,
  Save,
  ShieldCheck,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  DISTRICTS,
  type AuthUser,
  type HudButtonId,
  type HudLayoutMap,
  type LeaderboardEntry,
  type PlayerProgress,
} from '../game/types';
import {
  DEFAULT_HUD_LAYOUT,
  clampHudLayout,
  formatTaka,
} from '../game/rules';

interface LoginModalProps {
  lang: 'bn' | 'en';
  firebaseConfigured: boolean;
  onGoogleLogin: () => Promise<string | undefined>;
  onGuestPlay: () => void;
  onClose?: () => void;
}

export function LoginModal({
  lang,
  firebaseConfigured,
  onGoogleLogin,
  onGuestPlay,
  onClose,
}: LoginModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    setLoading(true);
    setError(null);
    const err = await onGoogleLogin();
    setLoading(false);
    if (err === 'CONFIG_MISSING') {
      setError(
        lang === 'bn'
          ? 'আগে src/firebaseConfig.ts ফাইলে তোমার Firebase Config বসাও! আপাতত অতিথি হিসেবে খেলো।'
          : 'Paste your Firebase config in src/firebaseConfig.ts first, or play as Guest.',
      );
    } else if (err) {
      setError(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 pointer-events-auto">
      {/* Minimalist clean card */}
      <div className="w-full max-w-sm rounded-3xl bg-white text-slate-900 border-2 border-slate-200 shadow-2xl p-6 relative">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'bn' ? 'বন্ধ করো' : 'Close'}
            className="absolute right-4 top-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="text-center mb-5">
          <div className="w-12 h-12 rounded-2xl bg-[#facc15] border-2 border-[#0f172a] flex items-center justify-center mx-auto mb-3 font-display font-extrabold text-xl">
            রা
          </div>
          <h2 className="font-display text-2xl font-extrabold">
            {lang === 'bn' ? 'রাস্তা আমার — লগইন' : 'Sign In'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {lang === 'bn'
              ? 'স্কোর সেভ ও লিডারবোর্ডে নাম তুলতে লগইন করো'
              : 'Save scores & compete on the live leaderboard'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2.5 rounded-xl border-2 border-slate-900 bg-white hover:bg-slate-50 py-3 px-4 font-bold text-sm text-slate-900 transition cursor-pointer disabled:opacity-60 mb-3"
        >
          <span className="w-5 h-5 rounded-full bg-[#4285F4] text-white text-xs font-extrabold flex items-center justify-center">
            G
          </span>
          {loading
            ? lang === 'bn'
              ? 'লগইন হচ্ছে...'
              : 'Signing in...'
            : lang === 'bn'
              ? 'Google দিয়ে লগইন'
              : 'Continue with Google'}
        </button>

        <button
          type="button"
          onClick={onGuestPlay}
          className="w-full rounded-xl bg-[#0f172a] text-[#facc15] py-3 px-4 font-extrabold text-sm cursor-pointer hover:bg-slate-800"
        >
          {lang === 'bn' ? 'অতিথি হিসেবে খেলো' : 'Play as Guest'}
        </button>

        {!firebaseConfigured && (
          <div className="mt-4 rounded-xl bg-amber-50 border border-amber-300 p-2.5 text-[11px] text-amber-900">
            <strong>{lang === 'bn' ? 'Firebase Setup:' : 'Firebase Setup:'}</strong>{' '}
            {lang === 'bn'
              ? 'src/firebaseConfig.ts ফাইলে তোমার config বসালে Google Login ও লাইভ Leaderboard চালু হবে।'
              : 'Add your credentials in src/firebaseConfig.ts to enable live Google Login & Firestore.'}
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-xl bg-red-50 border border-red-300 p-2.5 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

interface LeaderboardModalProps {
  lang: 'bn' | 'en';
  entries: LeaderboardEntry[];
  source: 'firebase' | 'local';
  onClose: () => void;
}

export function LeaderboardModal({
  lang,
  entries,
  source,
  onClose,
}: LeaderboardModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-3 sm:p-5 pointer-events-auto">
      {/* Corporate / SaaS crisp list */}
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-white text-slate-900 border-2 border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-500" />
            <div>
              <h2 className="font-display text-xl font-extrabold leading-none">
                {lang === 'bn' ? 'লাইভ লিডারবোর্ড' : 'Live Leaderboard'}
              </h2>
              <div className="flex items-center gap-1 text-[11px] font-semibold mt-0.5 text-slate-500">
                {source === 'firebase' ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    {lang === 'bn' ? 'Firebase Firestore লাইভ' : 'Firebase Firestore Live'}
                  </>
                ) : (
                  <>
                    <CloudOff className="w-3.5 h-3.5 text-amber-600" />
                    {lang === 'bn'
                      ? 'অফলাইন / লোকাল স্কোর (Firebase config দিলে লাইভ হবে)'
                      : 'Local preview (add Firebase config for live sync)'}
                  </>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'bn' ? 'বন্ধ করো' : 'Close Leaderboard'}
            className="w-9 h-9 rounded-lg bg-white border border-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto divide-y divide-slate-100">
          {entries.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              {lang === 'bn' ? 'এখনো কোনো স্কোর নেই।' : 'No scores yet.'}
            </div>
          ) : (
            entries.map((item, idx) => {
              const rank = idx + 1;
              const rankStyle =
                rank === 1
                  ? 'bg-amber-400 text-slate-900 border-amber-600'
                  : rank === 2
                    ? 'bg-slate-200 text-slate-800 border-slate-400'
                    : rank === 3
                      ? 'bg-orange-200 text-orange-950 border-orange-400'
                      : 'bg-slate-50 text-slate-600 border-slate-200';
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 px-5 py-3 ${
                    item.isCurrentUser ? 'bg-emerald-50 ring-1 ring-inset ring-emerald-400' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-full border text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums ${rankStyle}`}
                    >
                      {rank === 1 ? <Crown className="w-4 h-4" /> : rank}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm truncate flex items-center gap-1.5">
                        {item.name}
                        {item.isCurrentUser && (
                          <span className="text-[10px] font-extrabold bg-emerald-600 text-white px-1.5 py-0.5 rounded">
                            {lang === 'bn' ? 'তুমি' : 'YOU'}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {item.districtNameBn} • {item.distance} m • {item.date}
                      </div>
                    </div>
                  </div>
                  <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums shrink-0">
                    ৳ {formatTaka(item.score)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

interface ProfileModalProps {
  lang: 'bn' | 'en';
  user: AuthUser | null;
  progress: PlayerProgress;
  pendingSyncCount: number;
  onLoginClick: () => void;
  onLogout: () => void;
  onClose: () => void;
}

export function ProfileModal({
  lang,
  user,
  progress,
  pendingSyncCount,
  onLoginClick,
  onLogout,
  onClose,
}: ProfileModalProps) {
  const highestDistrict = DISTRICTS[progress.highestDistrictIndex] || DISTRICTS[0];
  const level = Math.max(1, Math.floor(progress.bestScore / 5000) + 1);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 pointer-events-auto">
      {/* Material Design elevated card */}
      <div className="w-full max-w-md rounded-3xl bg-white text-slate-900 shadow-2xl overflow-hidden">
        <div className="bg-[#0ea65c] text-white p-5 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'bn' ? 'বন্ধ করো' : 'Close Profile'}
            className="absolute right-4 top-4 w-9 h-9 rounded-full bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3.5">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.name}
                className="w-14 h-14 rounded-full border-2 border-white object-cover"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#facc15] text-[#0f172a] border-2 border-white flex items-center justify-center">
                <User className="w-7 h-7" />
              </div>
            )}
            <div>
              <h2 className="font-display text-2xl font-extrabold leading-tight">
                {user?.name || (lang === 'bn' ? 'অতিথি ড্রাইভার' : 'Guest Driver')}
              </h2>
              <p className="text-xs font-semibold text-white/90">
                {lang === 'bn' ? `লেভেল ${level} ওস্তাদ` : `Level ${level} Driver`} •{' '}
                {user && !user.isGuest
                  ? lang === 'bn'
                    ? 'Google অ্যাকাউন্ট'
                    : 'Google Account'
                  : lang === 'bn'
                    ? 'অতিথি মোড'
                    : 'Guest Mode'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              label={lang === 'bn' ? 'সেরা স্কোর' : 'Best Score'}
              value={`৳ ${formatTaka(progress.bestScore)}`}
              accent="bg-amber-50 border-amber-300"
            />
            <StatCard
              label={lang === 'bn' ? 'মোট খেলা' : 'Total Games'}
              value={`${progress.totalRuns}`}
              accent="bg-slate-50 border-slate-200"
            />
            <StatCard
              label={lang === 'bn' ? 'সর্বোচ্চ জেলা' : 'Highest District'}
              value={lang === 'bn' ? highestDistrict.nameBn : highestDistrict.nameEn}
              accent="bg-emerald-50 border-emerald-300"
            />
            <StatCard
              label={lang === 'bn' ? 'সেরা দূরত্ব' : 'Best Distance'}
              value={`${progress.bestDistance} m`}
              accent="bg-sky-50 border-sky-200"
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-slate-50 border border-slate-200 px-4 py-2.5 text-sm">
            <span className="font-semibold text-slate-600">
              {lang === 'bn' ? 'হাতে জমা টাকা' : 'Garage Balance'}
            </span>
            <span className="font-display font-extrabold text-emerald-700 tabular-nums">
              ৳ {formatTaka(progress.totalCoins)}
            </span>
          </div>

          {pendingSyncCount > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs font-bold text-amber-800">
              {lang === 'bn'
                ? `${pendingSyncCount}টা স্কোর অফলাইনে আছে, নেট আসলেই আপলোড হবে।`
                : `${pendingSyncCount} offline score(s) queued for sync.`}
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            {!user || user.isGuest ? (
              <button
                type="button"
                onClick={onLoginClick}
                className="flex-1 rounded-xl bg-[#0f172a] text-[#facc15] font-extrabold py-2.5 text-sm cursor-pointer"
              >
                {lang === 'bn' ? 'Google দিয়ে কানেক্ট করো' : 'Connect Google'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onLogout}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-red-50 text-red-700 border border-red-200 font-bold py-2.5 text-sm cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                {lang === 'bn' ? 'লগআউট' : 'Sign Out'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className={`rounded-2xl border p-3 ${accent}`}>
      <div className="text-[11px] font-bold text-slate-500">{label}</div>
      <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums leading-tight mt-0.5">
        {value}
      </div>
    </div>
  );
}

interface HudCustomizerOverlayProps {
  lang: 'bn' | 'en';
  layout: HudLayoutMap;
  onSave: (next: HudLayoutMap) => void;
  onCancel: () => void;
}

const BUTTON_LABELS: Record<HudButtonId, { bn: string; en: string }> = {
  left: { bn: 'বাম', en: 'LEFT' },
  right: { bn: 'ডান', en: 'RIGHT' },
  horn: { bn: 'হর্ন', en: 'HORN' },
  brake: { bn: 'ব্রেক', en: 'BRAKE' },
  gas: { bn: 'গ্যাস', en: 'GAS' },
};

export function HudCustomizerOverlay({
  lang,
  layout,
  onSave,
  onCancel,
}: HudCustomizerOverlayProps) {
  const [draft, setDraft] = useState<HudLayoutMap>({ ...layout });
  const [selected, setSelected] = useState<HudButtonId>('gas');
  const [draggingId, setDraggingId] = useState<HudButtonId | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    setDraft((prev) => ({
      ...prev,
      [draggingId]: clampHudLayout({ ...prev[draggingId], xPct, yPct }),
    }));
  };

  const handleScaleChange = (scale: number) => {
    setDraft((prev) => ({
      ...prev,
      [selected]: clampHudLayout({ ...prev[selected], scale }),
    }));
  };

  const handleOpacityChange = (opacity: number) => {
    setDraft((prev) => ({
      ...prev,
      [selected]: clampHudLayout({ ...prev[selected], opacity }),
    }));
  };

  const renderBtnVisual = (id: HudButtonId) => {
    const isSel = selected === id;
    const cls = `flex items-center justify-center font-display font-extrabold border-3 cursor-grab active:cursor-grabbing shadow-lg ${
      isSel ? 'ring-4 ring-white border-cyan-300' : 'border-[#facc15]'
    }`;
    if (id === 'left')
      return (
        <div className={`w-14 h-14 rounded-2xl bg-[#0f172a]/85 text-[#facc15] ${cls}`}>
          <ChevronLeft className="w-8 h-8" />
        </div>
      );
    if (id === 'right')
      return (
        <div className={`w-14 h-14 rounded-2xl bg-[#0f172a]/85 text-[#facc15] ${cls}`}>
          <ChevronRight className="w-8 h-8" />
        </div>
      );
    if (id === 'horn')
      return (
        <div className={`px-5 h-12 rounded-2xl bg-[#facc15] text-[#0f172a] border-[#0f172a] ${cls}`}>
          {lang === 'bn' ? 'হর্ন!' : 'HORN!'}
        </div>
      );
    if (id === 'brake')
      return (
        <div className={`w-14 h-14 rounded-2xl bg-[#dc2626]/92 text-white border-[#0f172a] text-xs ${cls}`}>
          {lang === 'bn' ? 'ব্রেক' : 'BRK'}
        </div>
      );
    return (
      <div className={`w-16 h-16 rounded-2xl bg-[#0ea65c]/92 text-white border-[#0f172a] text-sm ${cls}`}>
        {lang === 'bn' ? 'গ্যাস' : 'GAS'}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 pointer-events-auto select-none touch-none"
      onPointerMove={handlePointerMove}
      onPointerUp={() => setDraggingId(null)}
      onPointerCancel={() => setDraggingId(null)}
    >
      {/* Top toolbar matching Free Fire Custom HUD editor */}
      <div className="fixed top-2.5 left-1/2 -translate-x-1/2 w-[min(96vw,740px)] rounded-2xl bg-[#0f172a] text-white border-2 border-[#facc15] p-2.5 sm:p-3 shadow-2xl flex flex-wrap items-center justify-between gap-2 z-10">
        <div className="flex items-center gap-2">
          <Move className="w-4 h-4 text-[#facc15] shrink-0" />
          <div>
            <div className="font-display font-extrabold text-xs sm:text-sm leading-none">
              {lang === 'bn' ? 'কন্ট্রোল কাস্টমাইজ (Free Fire)' : 'Custom Controls HUD'}
            </div>
            <div className="text-[10px] sm:text-[11px] text-slate-300 mt-0.5">
              {lang === 'bn'
                ? `সিলেক্ট: ${BUTTON_LABELS[selected].bn} · টেনে সরাও`
                : `Selected: ${BUTTON_LABELS[selected].en} · Drag to move`}
            </div>
          </div>
        </div>

        {/* Size control with - / slider / + */}
        <div className="flex items-center gap-1.5 min-w-[165px]">
          <button
            type="button"
            onClick={() => handleScaleChange(draft[selected].scale - 0.1)}
            aria-label="Shrink button"
            className="w-6 h-6 rounded bg-slate-700 text-white font-extrabold text-xs flex items-center justify-center cursor-pointer"
          >
            −
          </button>
          <input
            type="range"
            min={0.65}
            max={1.55}
            step={0.05}
            value={draft[selected].scale}
            onChange={(e) => handleScaleChange(parseFloat(e.target.value))}
            aria-label="Button size"
            className="w-20 sm:w-24 accent-[#facc15] cursor-pointer"
          />
          <button
            type="button"
            onClick={() => handleScaleChange(draft[selected].scale + 0.1)}
            aria-label="Enlarge button"
            className="w-6 h-6 rounded bg-slate-700 text-white font-extrabold text-xs flex items-center justify-center cursor-pointer"
          >
            +
          </button>
          <span className="text-[10px] font-bold text-[#facc15] tabular-nums w-8">
            {Math.round(draft[selected].scale * 100)}%
          </span>
        </div>

        {/* Opacity control */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-slate-300 font-bold">
            {lang === 'bn' ? 'স্বচ্ছতা' : 'Alpha'}
          </span>
          <input
            type="range"
            min={0.4}
            max={1}
            step={0.05}
            value={draft[selected].opacity ?? 0.95}
            onChange={(e) => handleOpacityChange(parseFloat(e.target.value))}
            aria-label="Button opacity"
            className="w-16 sm:w-20 accent-emerald-400 cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDraft({ ...DEFAULT_HUD_LAYOUT })}
            className="px-2.5 py-1.5 rounded-lg bg-slate-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'রিসেট' : 'Reset'}
          </button>
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="px-3 py-1.5 rounded-lg bg-[#0ea65c] text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'সেভ' : 'Save'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            aria-label={lang === 'bn' ? 'বাতিল' : 'Cancel'}
            className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Draggable buttons */}
      {(['left', 'right', 'horn', 'brake', 'gas'] as HudButtonId[]).map((id) => {
        const pos = draft[id];
        return (
          <div
            key={id}
            role="button"
            tabIndex={0}
            aria-label={`Move ${BUTTON_LABELS[id].en}`}
            onPointerDown={(e) => {
              e.stopPropagation();
              setSelected(id);
              setDraggingId(id);
            }}
            style={{
              position: 'fixed',
              left: `${pos.xPct}%`,
              top: `${pos.yPct}%`,
              opacity: pos.opacity ?? 0.95,
              transform: `translate(-50%, -50%) scale(${pos.scale})`,
            }}
          >
            {renderBtnVisual(id)}
          </div>
        );
      })}
    </div>
  );
}
