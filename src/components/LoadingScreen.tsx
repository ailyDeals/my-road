import { useEffect, useState } from 'react';
import { Zap } from 'lucide-react';
import loadingHeroImg from '../assets/images/loading_auto_hero_1797979550195.jpg';
import { LOADING_TIPS_BN, LOADING_TIPS_EN } from '../game/rules';

interface LoadingScreenProps {
  lang: 'bn' | 'en';
  onDone: () => void;
}

export function LoadingScreen({ lang, onDone }: LoadingScreenProps) {
  const [progress, setProgress] = useState(8);
  const [tipIndex, setTipIndex] = useState(0);
  const [fading, setFading] = useState(false);

  const tips = lang === 'bn' ? LOADING_TIPS_BN : LOADING_TIPS_EN;

  useEffect(() => {
    const start = performance.now();
    const durationMs = 2100;
    let raf = 0;
    let doneTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth ease-out curve for crisp game-loader feel
      const eased = 1 - Math.pow(1 - t, 2.2);
      const pct = Math.min(100, Math.round(8 + eased * 92));
      setProgress(pct);

      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setFading(true);
        doneTimer = window.setTimeout(onDone, 360);
      }
    };

    raf = requestAnimationFrame(tick);
    const tipTimer = window.setInterval(() => {
      setTipIndex((i) => (i + 1) % tips.length);
    }, 1000);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(doneTimer);
      window.clearInterval(tipTimer);
    };
  }, [onDone, tips.length]);

  return (
    <div
      data-testid="loading-screen"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-between overflow-hidden bg-[#0b1324] transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-bleed crisp low-poly golden auto hero illustration */}
      <img
        src={loadingHeroImg}
        alt={lang === 'bn' ? 'রাস্তা আমার অটো রিকশা' : 'Rasta Amar Auto Rickshaw'}
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Gradient scrim for strong legibility over top title & bottom bar */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(11,19,36,0.52) 0%, rgba(11,19,36,0.06) 26%, rgba(11,19,36,0.08) 62%, rgba(11,19,36,0.92) 86%, rgba(11,19,36,0.98) 100%)',
        }}
      />

      {/* Top Title Emblem (keeps center auto illustration 100% clear!) */}
      <div className="relative z-10 pt-5 sm:pt-7 px-4 text-center">
        <div className="inline-flex items-center gap-2 rounded-2xl bg-[#0f172a]/92 border-3 border-[#facc15] px-5 py-1.5 shadow-[0_5px_0_#000000]">
          <Zap className="w-5 h-5 sm:w-6 sm:h-6 text-[#facc15] fill-[#facc15]" />
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#facc15] tracking-tight leading-none">
            {lang === 'bn' ? 'রাস্তা আমার' : 'RASTA AMAR'}
          </h1>
        </div>
        <p className="mt-1.5 text-white font-semibold text-xs sm:text-sm drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          {lang === 'bn'
            ? 'বাংলাদেশের ৮ জেলার ব্যাটারি অটো অ্যাডভেঞ্চার'
            : '8-District Battery Auto Adventure'}
        </p>
      </div>

      {/* Bottom Loading Bar & Rotating Tip */}
      <div className="relative z-10 w-full max-w-xl px-5 pb-5 sm:pb-8 flex flex-col items-center gap-2">
        <div className="w-full flex items-center justify-between text-xs sm:text-sm font-bold text-white">
          <span className="text-[#facc15]">
            {lang === 'bn' ? 'লোড হচ্ছে...' : 'Loading...'}
          </span>
          <span className="tabular-nums text-white">{progress}%</span>
        </div>

        <div className="w-full h-4 sm:h-5 rounded-full bg-[#0f172a]/95 border-2 border-[#facc15] p-0.5 shadow-[0_4px_0_#000000] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #0ea65c 0%, #facc15 100%)',
            }}
          />
        </div>

        {/* Tip Pill */}
        <div className="rounded-xl bg-[#0f172a]/90 border border-white/25 px-4 py-1.5 text-center max-w-full">
          <span className="text-[#facc15] font-bold text-xs sm:text-sm mr-1.5">
            {lang === 'bn' ? 'টিপস:' : 'Tip:'}
          </span>
          <span className="text-white font-semibold text-xs sm:text-sm">
            {tips[tipIndex]}
          </span>
        </div>
      </div>
    </div>
  );
}
