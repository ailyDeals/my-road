import {
  Check,
  Home,
  Lock,
  Mic,
  Play,
  RotateCcw,
  Upload,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  AUTO_COLORS,
  DISTRICTS,
  HORN_OPTIONS,
  type GameOverReason,
  type HudSnapshot,
  type PlayerProgress,
  type SettingsState,
} from '../game/types';
import { formatTaka } from '../game/rules';
import { VOICE_MP3_LIST, type VoiceEventKey } from '../game/voiceMap';

interface PauseModalProps {
  lang: 'bn' | 'en';
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onCustomizeHud?: () => void;
}

export function PauseModal({
  lang,
  onResume,
  onRestart,
  onHome,
  onCustomizeHud,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-4 pointer-events-auto">
      <div className="w-full max-w-sm rounded-3xl bg-[#fff8e7] p-6 border-4 border-[#0f172a] shadow-[0_12px_0_#0f172a] text-[#0f172a]">
        <h2 className="font-display text-3xl font-extrabold text-center mb-5">
          {lang === 'bn' ? 'বিরতি' : 'PAUSED'}
        </h2>
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#0ea65c] px-5 py-3.5 text-lg font-extrabold text-white border-2 border-[#0f172a] shadow-[0_5px_0_#0f172a] active:translate-y-1 active:shadow-[0_1px_0_#0f172a] cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            {lang === 'bn' ? 'আবার চালাও' : 'Resume'}
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#facc15] px-5 py-3.5 text-lg font-extrabold text-[#0f172a] border-2 border-[#0f172a] shadow-[0_5px_0_#0f172a] active:translate-y-1 active:shadow-[0_1px_0_#0f172a] cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            {lang === 'bn' ? 'নতুন করে শুরু' : 'Restart'}
          </button>
          {onCustomizeHud && (
            <button
              type="button"
              onClick={onCustomizeHud}
              className="flex items-center justify-center gap-2 rounded-2xl bg-[#f97316] px-5 py-3 text-base font-extrabold text-white border-2 border-[#0f172a] shadow-[0_4px_0_#0f172a] active:translate-y-1 cursor-pointer"
            >
              {lang === 'bn' ? 'কন্ট্রোল বাটন সাজাও (Free Fire)' : 'Customize Controls'}
            </button>
          )}
          <button
            type="button"
            onClick={onHome}
            className="flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-base font-bold text-[#0f172a] border-2 border-[#0f172a] shadow-[0_4px_0_#0f172a] active:translate-y-1 active:shadow-[0_1px_0_#0f172a] cursor-pointer"
          >
            <Home className="w-5 h-5" />
            {lang === 'bn' ? 'হোম স্ক্রিন' : 'Title Screen'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  hud: HudSnapshot;
  progress: PlayerProgress;
  lang: 'bn' | 'en';
  onRestart: () => void;
  onHome: () => void;
}

function reasonText(reason: GameOverReason | null, lang: 'bn' | 'en'): string {
  if (reason === 'bus')
    return lang === 'bn' ? 'বাসে ধাক্কা খাইছো!' : 'Hit by a Bus!';
  if (reason === 'truck')
    return lang === 'bn' ? 'ট্রাকের নিচে শেষ!' : 'Hit by a Truck!';
  if (reason === 'crowd')
    return lang === 'bn'
      ? 'পাবলিকের গণধোলাই! ধরা পড়ে গেছো!'
      : 'Caught by the Crowd (Mob Beatdown)!';
  if (reason === 'battery')
    return lang === 'bn' ? 'ব্যাটারি একদম শেষ!' : 'Battery Dead!';
  return lang === 'bn' ? 'খেলা শেষ!' : 'Game Over!';
}

export function GameOverModal({
  hud,
  progress,
  lang,
  onRestart,
  onHome,
}: GameOverModalProps) {
  const district = DISTRICTS[hud.districtIndex] || DISTRICTS[0];
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 pointer-events-auto">
      {/* Brutalism yellow-black high-impact card */}
      <div className="w-full max-w-md bg-[#facc15] text-[#0f172a] border-4 border-[#0f172a] shadow-[10px_10px_0_#0f172a] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div className="inline-block bg-[#dc2626] text-white font-extrabold text-xs sm:text-sm px-2.5 py-0.5 border-2 border-[#0f172a] uppercase tracking-wide mb-1">
              {reasonText(hud.gameOverReason, lang)}
            </div>
            <h2 className="font-display text-4xl sm:text-5xl font-extrabold leading-none">
              {lang === 'bn' ? 'আজকে আর রেহাই নাই!' : 'BUSTED!'}
            </h2>
          </div>
          {hud.isNewBest && (
            <span className="bg-[#0ea65c] text-white text-xs font-extrabold px-2 py-1 border-2 border-[#0f172a] shrink-0">
              {lang === 'bn' ? 'নতুন রেকর্ড!' : 'NEW BEST'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 my-4">
          <div className="bg-[#0f172a] text-[#facc15] p-3 border-2 border-[#0f172a]">
            <div className="text-[11px] font-bold uppercase opacity-80">
              {lang === 'bn' ? 'জাতীয় ক্ষতি' : 'TOTAL DAMAGE'}
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums">
              ৳ {formatTaka(hud.score)}
            </div>
          </div>
          <div className="bg-white text-[#0f172a] p-3 border-2 border-[#0f172a]">
            <div className="text-[11px] font-bold uppercase opacity-70">
              {lang === 'bn' ? 'সেরা স্কোর' : 'BEST SCORE'}
            </div>
            <div className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums">
              ৳ {formatTaka(progress.bestScore)}
            </div>
          </div>
          <div className="bg-white text-[#0f172a] p-2.5 border-2 border-[#0f172a]">
            <div className="text-[11px] font-bold uppercase opacity-70">
              {lang === 'bn' ? 'দূরত্ব ও জেলা' : 'DISTRICT'}
            </div>
            <div className="font-display text-lg font-extrabold tabular-nums">
              {lang === 'bn' ? district.nameBn : district.nameEn} • {hud.distance}m
            </div>
          </div>
          <div className="bg-[#0ea65c] text-white p-2.5 border-2 border-[#0f172a]">
            <div className="text-[11px] font-bold uppercase opacity-90">
              {lang === 'bn' ? 'আয় (গ্যারেজ)' : 'EARNED'}
            </div>
            <div className="font-display text-lg font-extrabold tabular-nums">
              + ৳ {formatTaka(hud.finalCoinsEarned)}
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="flex-1 flex items-center justify-center gap-2 bg-[#0f172a] text-[#facc15] font-display text-xl font-extrabold py-3.5 px-4 border-2 border-[#0f172a] shadow-[4px_4px_0_#ffffff] active:translate-y-0.5 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            {lang === 'bn' ? 'আবার খেলো' : 'Play Again'}
          </button>
          <button
            type="button"
            onClick={onHome}
            className="flex items-center justify-center gap-2 bg-white text-[#0f172a] font-bold px-4 py-3.5 border-2 border-[#0f172a] shadow-[4px_4px_0_#0f172a] active:translate-y-0.5 cursor-pointer"
            aria-label={lang === 'bn' ? 'হোম স্ক্রিন' : 'Title Screen'}
          >
            <Home className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface GarageModalProps {
  progress: PlayerProgress;
  lang: 'bn' | 'en';
  onClose: () => void;
  onSelectOrBuyColor: (colorId: string) => void;
  onSelectOrBuyHorn: (hornId: string) => void;
  onPreviewHorn: (hornId: string) => void;
}

export function GarageModal({
  progress,
  lang,
  onClose,
  onSelectOrBuyColor,
  onSelectOrBuyHorn,
  onPreviewHorn,
}: GarageModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3 sm:p-5 pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#f8fafc] text-[#0f172a] border-4 border-[#0f172a] shadow-[0_12px_0_#0f172a] p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-none">
              {lang === 'bn' ? 'অটো গ্যারেজ' : 'AUTO GARAGE'}
            </h2>
            <p className="text-sm font-bold text-[#0ea65c] tabular-nums mt-0.5">
              {lang === 'bn' ? 'হাতে আছে:' : 'Balance:'} ৳ {formatTaka(progress.totalCoins)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'bn' ? 'বন্ধ করো' : 'Close Garage'}
            className="w-10 h-10 rounded-xl bg-white border-2 border-[#0f172a] flex items-center justify-center shadow-[0_3px_0_#0f172a] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Bento Grid: Colors */}
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
          {lang === 'bn' ? 'অটোর রঙ' : 'Auto Paint'}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-5">
          {AUTO_COLORS.map((skin) => {
            const owned = progress.unlockedColors.includes(skin.id);
            const selected = progress.selectedColor === skin.id;
            const affordable = progress.totalCoins >= skin.price;
            return (
              <button
                key={skin.id}
                type="button"
                onClick={() => onSelectOrBuyColor(skin.id)}
                disabled={!owned && !affordable}
                className={`rounded-2xl p-3 border-2 text-left transition cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                  selected
                    ? 'border-[#0f172a] bg-[#fef08a] shadow-[0_4px_0_#0f172a]'
                    : 'border-slate-300 bg-white hover:border-[#0f172a]'
                }`}
              >
                <div
                  className="relative w-full h-11 rounded-xl border-2 border-[#0f172a] mb-2 flex items-center justify-center"
                  style={{ background: skin.swatch }}
                >
                  {skin.badgeBn && (
                    <span className="absolute top-1 left-1 rounded bg-[#0f172a]/85 text-[#facc15] text-[9px] font-extrabold px-1.5 py-0.5 leading-none">
                      {skin.badgeBn}
                    </span>
                  )}
                  {selected ? (
                    <Check className="w-5 h-5 text-white drop-shadow" />
                  ) : !owned ? (
                    <Lock className="w-4 h-4 text-white/90 drop-shadow" />
                  ) : null}
                </div>
                <div className="font-bold text-xs leading-tight">
                  {lang === 'bn' ? skin.nameBn : skin.nameEn}
                </div>
                <div className="text-[11px] font-extrabold text-slate-600 tabular-nums mt-0.5">
                  {owned
                    ? selected
                      ? lang === 'bn'
                        ? 'লাগানো'
                        : 'Equipped'
                      : lang === 'bn'
                        ? 'কেনা আছে'
                        : 'Owned'
                    : `৳ ${formatTaka(skin.price)}`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Bento Grid: Horns */}
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
          {lang === 'bn' ? 'হর্ন সাউন্ড' : 'Horns'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {HORN_OPTIONS.map((horn) => {
            const owned = progress.unlockedHorns.includes(horn.id);
            const selected = progress.selectedHorn === horn.id;
            const affordable = progress.totalCoins >= horn.price;
            return (
              <div
                key={horn.id}
                className={`rounded-2xl p-3 border-2 flex flex-col justify-between gap-2 ${
                  selected
                    ? 'border-[#0f172a] bg-[#dcfce7] shadow-[0_4px_0_#0f172a]'
                    : 'border-slate-300 bg-white'
                }`}
              >
                <div>
                  <div className="font-extrabold text-sm">
                    {lang === 'bn' ? horn.nameBn : horn.nameEn}
                  </div>
                  <div className="text-xs text-slate-600">
                    {lang === 'bn' ? horn.descBn : horn.descEn}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPreviewHorn(horn.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 border border-[#0f172a] text-xs font-bold cursor-pointer"
                  >
                    {lang === 'bn' ? 'শোনো' : 'Test'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectOrBuyHorn(horn.id)}
                    disabled={!owned && !affordable}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0f172a] text-[#facc15] text-xs font-extrabold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    {owned
                      ? selected
                        ? lang === 'bn'
                          ? 'এক্টিভ'
                          : 'Active'
                        : lang === 'bn'
                          ? 'ব্যবহার'
                          : 'Equip'
                      : `৳ ${formatTaka(horn.price)}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface SettingsModalProps {
  settings: SettingsState;
  onChange: (next: SettingsState) => void;
  onClose: () => void;
  onCustomizeHud?: () => void;
  onPickMp3?: (event: VoiceEventKey, file: File) => void;
  onPreviewMp3?: (event: VoiceEventKey) => void;
}

export function SettingsModal({
  settings,
  onChange,
  onClose,
  onCustomizeHud,
  onPickMp3,
  onPreviewMp3,
}: SettingsModalProps) {
  const lang = settings.language;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3 sm:p-4 pointer-events-auto">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-white text-[#0f172a] border-4 border-[#0f172a] shadow-[0_10px_0_#0f172a] p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-extrabold">
            {lang === 'bn' ? 'সেটিংস' : 'SETTINGS'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'bn' ? 'বন্ধ করো' : 'Close Settings'}
            className="w-9 h-9 rounded-xl bg-slate-100 border-2 border-[#0f172a] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <ToggleRow
            label={lang === 'bn' ? 'সাউন্ড ইফেক্ট' : 'Sound Effects'}
            icon={settings.sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            checked={settings.sound}
            onToggle={() => onChange({ ...settings, sound: !settings.sound })}
          />
          <ToggleRow
            label={lang === 'bn' ? 'বাংলা মজার ভয়েস' : 'Bengali Voice Lines'}
            icon={<Zap className="w-4 h-4" />}
            checked={settings.voice}
            onToggle={() => onChange({ ...settings, voice: !settings.voice })}
          />
          <ToggleRow
            label={lang === 'bn' ? 'ভাইব্রেশন' : 'Vibration'}
            checked={settings.vibration}
            onToggle={() =>
              onChange({ ...settings, vibration: !settings.vibration })
            }
          />

          <div className="flex items-center justify-between rounded-2xl border-2 border-slate-200 px-3.5 py-2.5">
            <span className="font-bold text-sm">
              {lang === 'bn' ? 'গ্রাফিক্স' : 'Graphics'}
            </span>
            <div className="flex rounded-xl bg-slate-100 p-0.5 border border-[#0f172a]">
              {(['low', 'high'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChange({ ...settings, graphics: g })}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                    settings.graphics === g
                      ? 'bg-[#0f172a] text-[#facc15]'
                      : 'text-slate-600'
                  }`}
                >
                  {g === 'low'
                    ? lang === 'bn'
                      ? 'লো'
                      : 'Low'
                    : lang === 'bn'
                      ? 'হাই'
                      : 'High'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border-2 border-slate-200 px-3.5 py-2.5">
            <span className="font-bold text-sm">
              {lang === 'bn' ? 'ভাষা / Language' : 'Language'}
            </span>
            <div className="flex rounded-xl bg-slate-100 p-0.5 border border-[#0f172a]">
              <button
                type="button"
                onClick={() => onChange({ ...settings, language: 'bn' })}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                  settings.language === 'bn'
                    ? 'bg-[#0f172a] text-[#facc15]'
                    : 'text-slate-600'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...settings, language: 'en' })}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                  settings.language === 'en'
                    ? 'bg-[#0f172a] text-[#facc15]'
                    : 'text-slate-600'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          {onCustomizeHud && (
            <button
              type="button"
              onClick={onCustomizeHud}
              className="w-full rounded-2xl bg-[#facc15] text-[#0f172a] border-2 border-[#0f172a] shadow-[0_4px_0_#0f172a] py-2.5 px-4 font-display font-extrabold text-sm cursor-pointer active:translate-y-0.5"
            >
              {lang === 'bn'
                ? 'কন্ট্রোল বাটন ছোট-বড় / সাজাও (Free Fire)'
                : 'Customize Control Buttons'}
            </button>
          )}

          {/* Custom Real-Voice MP3 Event List & Tester */}
          <div className="pt-2 border-t-2 border-slate-200">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0f172a] mb-1">
              <Mic className="w-4 h-4 text-[#0ea65c]" />
              {lang === 'bn'
                ? 'আসল বাংলা MP3 ভয়েস লিস্ট (public/audio/)'
                : 'Custom MP3 Voice Map (public/audio/)'}
            </div>
            <p className="text-[11px] text-slate-500 mb-2">
              {lang === 'bn'
                ? 'রোবট ভয়েস বাদ দেওয়া হয়েছে। নিচের নামে MP3 রাখুন অথবা এখনই ফোন থেকে MP3 টেস্ট করুন।'
                : 'Robotic TTS removed. Add these MP3 files or preview from your device:'}
            </p>
            <div className="space-y-1.5">
              {VOICE_MP3_LIST.map((item) => (
                <div
                  key={item.event}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#0f172a] truncate">
                      {lang === 'bn' ? item.titleBn : item.titleEn}{' '}
                      <span className="font-mono text-[10px] text-[#0ea65c]">
                        {item.fileName}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      “{item.sampleLineBn}”
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {onPreviewMp3 && (
                      <button
                        type="button"
                        onClick={() => onPreviewMp3(item.event)}
                        className="px-2 py-1 rounded-lg bg-[#0f172a] text-[#facc15] text-[10px] font-extrabold cursor-pointer"
                      >
                        {lang === 'bn' ? 'শোনো' : 'Play'}
                      </button>
                    )}
                    {onPickMp3 && (
                      <label className="px-2 py-1 rounded-lg bg-[#0ea65c] text-white text-[10px] font-extrabold cursor-pointer flex items-center gap-1">
                        <Upload className="w-3 h-3" />
                        <span>MP3</span>
                        <input
                          type="file"
                          accept="audio/mpeg,audio/mp3,audio/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) onPickMp3(item.event, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  icon,
  checked,
  onToggle,
}: {
  label: string;
  icon?: React.ReactNode;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-full flex items-center justify-between rounded-2xl border-2 border-slate-200 px-3.5 py-2.5 cursor-pointer"
    >
      <span className="flex items-center gap-2 font-bold text-sm">
        {icon}
        {label}
      </span>
      <span
        className={`w-11 h-6 rounded-full border-2 border-[#0f172a] relative transition ${
          checked ? 'bg-[#0ea65c]' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-white border border-[#0f172a] transition-all ${
            checked ? 'left-5' : 'left-0.5'
          }`}
        />
      </span>
    </button>
  );
}
