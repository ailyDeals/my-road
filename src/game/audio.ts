import { VOICE_LINES } from './types';
import {
  VOICE_MP3_BY_EVENT,
  VOICE_MP3_LIST,
  type VoiceEventKey,
} from './voiceMap';

export type VoiceCategory = VoiceEventKey;

export class SoundEngine {
  private ctx: AudioContext | null = null;
  // Realistic "ভটভট" put-put motor pulse + electric brushless easy-bike whine
  private motorPutOsc: OscillatorNode | null = null;
  private motorPutGain: GainNode | null = null;
  private motorPutFilter: BiquadFilterNode | null = null;
  private motorLfo: OscillatorNode | null = null;
  private motorLfoGain: GainNode | null = null;
  private motorHumOsc: OscillatorNode | null = null;
  private motorHumGain: GainNode | null = null;
  private motorActive = false;

  // MP3 voice system (replaces robotic speechSynthesis)
  private availableManifestFiles = new Set<string>();
  private manifestLoaded = false;
  private customBlobUrls = new Map<VoiceCategory, string>();
  private audioCache = new Map<string, HTMLAudioElement>();
  private activeVoiceEl: HTMLAudioElement | null = null;

  private soundEnabled = true;
  private voiceEnabled = true;
  private vibrationEnabled = true;
  private lastVoiceAt = 0;
  private lastChargeTickAt = 0;
  private lastHornAt = 0;
  private lastBusWarnAt = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      void this.loadAudioManifest();
    }
  }

  private async loadAudioManifest(): Promise<void> {
    if (this.manifestLoaded) return;
    this.manifestLoaded = true;
    try {
      const res = await fetch('/audio/manifest.json', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { available?: string[] };
      if (Array.isArray(data.available)) {
        for (const name of data.available) {
          this.availableManifestFiles.add(String(name));
        }
      }
    } catch {
      // No manifest or offline; silently fall back to subtitle + SFX cue
    }
  }

  hasMp3ForEvent(category: VoiceCategory): boolean {
    if (this.customBlobUrls.has(category)) return true;
    const spec = VOICE_MP3_BY_EVENT[category];
    return Boolean(spec && this.availableManifestFiles.has(spec.fileName));
  }

  getLoadedMp3Events(): VoiceCategory[] {
    return VOICE_MP3_LIST.filter((s) => this.hasMp3ForEvent(s.event)).map(
      (s) => s.event,
    );
  }

  setCustomVoiceFile(category: VoiceCategory, file: File): void {
    const prev = this.customBlobUrls.get(category);
    if (prev) {
      URL.revokeObjectURL(prev);
      this.audioCache.delete(prev);
    }
    const url = URL.createObjectURL(file);
    this.customBlobUrls.set(category, url);
    const el = new Audio(url);
    el.preload = 'auto';
    this.audioCache.set(url, el);
  }

  clearCustomVoiceFile(category: VoiceCategory): void {
    const prev = this.customBlobUrls.get(category);
    if (prev) {
      URL.revokeObjectURL(prev);
      this.audioCache.delete(prev);
      this.customBlobUrls.delete(category);
    }
  }

  setOptions(sound: boolean, voice: boolean, vibration: boolean): void {
    this.soundEnabled = sound;
    this.voiceEnabled = voice;
    this.vibrationEnabled = vibration;
    if (!sound) {
      this.setMotorSpeed(0, false, false);
      this.stopActiveVoice();
    }
    if (!voice) {
      this.stopActiveVoice();
    }
  }

  private stopActiveVoice(): void {
    if (this.activeVoiceEl) {
      try {
        this.activeVoiceEl.pause();
        this.activeVoiceEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeVoiceEl = null;
    }
  }

  unlock(): void {
    if (!this.soundEnabled) return;
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.setupMotorLoop();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private setupMotorLoop(): void {
    if (!this.ctx) return;

    // 1) Low rhythmic "ভটভট" put-put motor oscillator modulated by LFO
    const putOsc = this.ctx.createOscillator();
    const putFilter = this.ctx.createBiquadFilter();
    const putGain = this.ctx.createGain();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();

    putOsc.type = 'sawtooth';
    putOsc.frequency.value = 54;

    putFilter.type = 'bandpass';
    putFilter.frequency.value = 185;
    putFilter.Q.value = 1.65;

    // Base silent gain modulated up/down by LFO for unmistakable chug-chug pulse
    putGain.gain.value = 0;

    lfo.type = 'square';
    lfo.frequency.value = 7.5; // idle put-put Hz
    lfoGain.gain.value = 0;

    lfo.connect(lfoGain);
    lfoGain.connect(putGain.gain);

    putOsc.connect(putFilter);
    putFilter.connect(putGain);
    putGain.connect(this.ctx.destination);

    // 2) Subtle battery easy-bike electric whine harmonic
    const humOsc = this.ctx.createOscillator();
    const humFilter = this.ctx.createBiquadFilter();
    const humGain = this.ctx.createGain();
    humOsc.type = 'triangle';
    humOsc.frequency.value = 115;
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 640;
    humGain.gain.value = 0;

    humOsc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(this.ctx.destination);

    putOsc.start();
    lfo.start();
    humOsc.start();

    this.motorPutOsc = putOsc;
    this.motorPutFilter = putFilter;
    this.motorPutGain = putGain;
    this.motorLfo = lfo;
    this.motorLfoGain = lfoGain;
    this.motorHumOsc = humOsc;
    this.motorHumGain = humGain;
  }

  /**
   * Drives the battery auto-rickshaw engine pitch and "ভটভট" chug rate smoothly.
   * Pressing gas pushes pitch & grit higher; braking or coasting brings pitch down.
   */
  setMotorSpeed(speedRatio: number, active: boolean, gasPressed = false): void {
    if (
      !this.ctx ||
      !this.motorPutOsc ||
      !this.motorPutGain ||
      !this.motorPutFilter ||
      !this.motorLfo ||
      !this.motorLfoGain ||
      !this.motorHumOsc ||
      !this.motorHumGain
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active || !this.soundEnabled) {
      if (this.motorActive) {
        this.motorPutGain.gain.setTargetAtTime(0, now, 0.08);
        this.motorLfoGain.gain.setTargetAtTime(0, now, 0.06);
        this.motorHumGain.gain.setTargetAtTime(0, now, 0.08);
        this.motorActive = false;
      }
      return;
    }

    this.motorActive = true;
    const s = Math.max(0, Math.min(1.2, speedRatio));
    const throttleBoost = gasPressed ? 1.16 : 0.94;

    // "ভটভট" core frequency & chop rate climb strongly with speed and gas
    const putFreq = (48 + s * 98) * throttleBoost;
    const lfoRate = (6.2 + s * 17.5) * (gasPressed ? 1.12 : 0.95);
    const filterFreq = 160 + s * 390 + (gasPressed ? 110 : 0);
    const putBaseVol = 0.022 + s * 0.036 + (gasPressed ? 0.012 : 0);
    const lfoDepth = 0.012 + s * 0.022;

    // Electric brushless hum rises in parallel
    const humFreq = (108 + s * 310) * throttleBoost;
    const humVol = 0.008 + s * 0.026 + (gasPressed ? 0.008 : 0);

    this.motorPutOsc.frequency.setTargetAtTime(putFreq, now, 0.055);
    this.motorPutFilter.frequency.setTargetAtTime(filterFreq, now, 0.06);
    this.motorLfo.frequency.setTargetAtTime(lfoRate, now, 0.055);
    this.motorPutGain.gain.setTargetAtTime(putBaseVol, now, 0.06);
    this.motorLfoGain.gain.setTargetAtTime(lfoDepth, now, 0.06);

    this.motorHumOsc.frequency.setTargetAtTime(humFreq, now, 0.05);
    this.motorHumGain.gain.setTargetAtTime(humVol, now, 0.06);
  }

  playHorn(hornId: string): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHornAt < 250) return;
    this.lastHornAt = nowMs;
    this.unlock();
    if (!this.soundEnabled || !this.ctx) return;
    const t = this.ctx.currentTime;

    if (hornId === 'truck') {
      // Loud BD highway dual-tone air horn
      [185, 233.1, 370].forEach((freq, i) => {
        const osc = this.ctx!.createOscillator();
        const filter = this.ctx!.createBiquadFilter();
        const gain = this.ctx!.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        filter.type = 'bandpass';
        filter.frequency.value = freq * 2.1;
        filter.Q.value = 1.5;
        const amp = i === 2 ? 0.05 : 0.1;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(amp, t + 0.025);
        gain.gain.setValueAtTime(amp * 0.9, t + 0.36);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(t);
        osc.stop(t + 0.55);
      });
      return;
    }

    if (hornId === 'melody') {
      // Playful BD street disco horn tune
      const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
      notes.forEach((freq, idx) => {
        const start = t + idx * 0.085;
        const osc = this.ctx!.createOscillator();
        const filter = this.ctx!.createBiquadFilter();
        const gain = this.ctx!.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, start);
        filter.type = 'bandpass';
        filter.frequency.value = freq * 1.5;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.075, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.08);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(start);
        osc.stop(start + 0.09);
      });
      return;
    }

    // Authentic BD easy-bike / auto-rickshaw dual-reed "পিঁ-পিঁ!" horn
    [0, 0.155].forEach((offset, idx) => {
      const start = t + offset;
      const dur = idx === 1 ? 0.16 : 0.105;
      [425, 515].forEach((baseFreq) => {
        const osc = this.ctx!.createOscillator();
        const filter = this.ctx!.createBiquadFilter();
        const gain = this.ctx!.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(baseFreq, start);
        osc.frequency.linearRampToValueAtTime(baseFreq * 1.045, start + 0.03);
        osc.frequency.linearRampToValueAtTime(baseFreq * 0.99, start + dur);

        // Metallic horn disc resonance
        filter.type = 'bandpass';
        filter.frequency.value = 1180;
        filter.Q.value = 1.9;

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.11, start + 0.012);
        gain.gain.setValueAtTime(0.095, start + dur * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      });
    });
  }

  playCrash(heavy = false, combo = 1): void {
    this.vibrate(heavy ? [90, 40, 90] : [45]);
    this.unlock();
    if (!this.soundEnabled || !this.ctx) return;
    const t = this.ctx.currentTime;

    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(heavy ? 120 : 165, t);
    thud.frequency.exponentialRampToValueAtTime(30, t + (heavy ? 0.42 : 0.24));
    thudGain.gain.setValueAtTime(heavy ? 0.48 : 0.36, t);
    thudGain.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.44 : 0.26));
    thud.connect(thudGain);
    thudGain.connect(this.ctx.destination);
    thud.start(t);
    thud.stop(t + 0.46);

    const len = Math.floor(this.ctx.sampleRate * (heavy ? 0.28 : 0.14));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = heavy ? 620 : 1100;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(heavy ? 0.24 : 0.15, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.28 : 0.14));
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(t);

    if (!heavy) {
      const pitch = Math.min(1200, 390 + combo * 75);
      const chime = this.ctx.createOscillator();
      const cGain = this.ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(pitch, t + 0.03);
      chime.frequency.exponentialRampToValueAtTime(pitch * 1.35, t + 0.15);
      cGain.gain.setValueAtTime(0.08, t + 0.03);
      cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      chime.connect(cGain);
      cGain.connect(this.ctx.destination);
      chime.start(t + 0.03);
      chime.stop(t + 0.18);
    }
  }

  playChargeTick(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastChargeTickAt < 240) return;
    this.lastChargeTickAt = nowMs;
    if (!this.soundEnabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280 + Math.random() * 140, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.08);
    gain.gain.setValueAtTime(0.03, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  playBusWarning(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastBusWarnAt < 1800) return;
    this.lastBusWarnAt = nowMs;
    if (!this.soundEnabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.setValueAtTime(165, t + 0.09);
    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  playDistrictFanfare(): void {
    if (!this.soundEnabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    [392, 523.25, 659.25, 783.99].forEach((freq, idx) => {
      const start = t + idx * 0.09;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.26);
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.start(start);
      osc.stop(start + 0.28);
    });
  }

  playPurchase(): void {
    this.unlock();
    if (!this.soundEnabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    [587.3, 880].forEach((freq, i) => {
      const start = t + i * 0.08;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.09, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.start(start);
      osc.stop(start + 0.22);
    });
  }

  playGameOverSting(): void {
    this.setMotorSpeed(0, false, false);
    this.vibrate([120, 60, 180]);
    if (!this.soundEnabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    [311.1, 277.2, 233.1, 185.0].forEach((freq, i) => {
      const start = t + i * 0.14;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 600;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.075, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  pickVoiceLine(category: VoiceCategory): string {
    const lines = VOICE_LINES[category];
    return lines[Math.floor(Math.random() * lines.length)];
  }

  /**
   * Plays a recorded Bangladeshi MP3 voice clip for the given event if available
   * (from `public/audio/` or uploaded in Settings for testing).
   * Falls back cleanly to a non-robotic subtle comic cue + subtitle popup.
   */
  speak(category: VoiceCategory, force = false): string | null {
    const spec = VOICE_MP3_BY_EVENT[category];
    const now = performance.now();
    const cooldown = spec?.cooldownMs ?? 1400;
    if (!force && now - this.lastVoiceAt < cooldown) return null;
    this.lastVoiceAt = now;
    const text = this.pickVoiceLine(category);

    if (this.soundEnabled && this.voiceEnabled) {
      this.playVoiceMp3(category);
    }
    return text;
  }

  playVoiceMp3(category: VoiceCategory): boolean {
    if (!this.soundEnabled || !this.voiceEnabled) return false;
    const customUrl = this.customBlobUrls.get(category);
    const spec = VOICE_MP3_BY_EVENT[category];
    const url =
      customUrl ||
      (spec && this.availableManifestFiles.has(spec.fileName) ? spec.path : null);

    if (!url) {
      // No MP3 placed yet — play a quick expressive comic SFX blip (NOT robotic TTS!)
      this.playEventCueBlip(category);
      return false;
    }

    try {
      this.stopActiveVoice();
      let el = this.audioCache.get(url);
      if (!el) {
        el = new Audio(url);
        el.preload = 'auto';
        this.audioCache.set(url, el);
      }
      el.currentTime = 0;
      el.volume = 1.0;
      this.activeVoiceEl = el;
      void el.play().catch(() => {
        // Autoplay restriction before first user tap
      });
      return true;
    } catch {
      return false;
    }
  }

  private playEventCueBlip(category: VoiceCategory): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    if (category === 'lowBattery') {
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.linearRampToValueAtTime(280, t + 0.16);
    } else if (category === 'charging') {
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.linearRampToValueAtTime(760, t + 0.14);
    } else if (category === 'chase') {
      osc.frequency.setValueAtTime(480, t);
      osc.frequency.setValueAtTime(640, t + 0.06);
    } else {
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.linearRampToValueAtTime(460, t + 0.09);
    }
    gain.gain.setValueAtTime(0.055, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  private vibrate(pattern: number[]): void {
    if (!this.vibrationEnabled || typeof navigator === 'undefined') return;
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore
      }
    }
  }

  dispose(): void {
    this.stopActiveVoice();
    for (const url of this.customBlobUrls.values()) {
      URL.revokeObjectURL(url);
    }
    this.customBlobUrls.clear();
    try {
      this.motorPutOsc?.stop();
      this.motorLfo?.stop();
      this.motorHumOsc?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.motorPutOsc = null;
    this.motorPutGain = null;
    this.motorPutFilter = null;
    this.motorLfo = null;
    this.motorLfoGain = null;
    this.motorHumOsc = null;
    this.motorHumGain = null;
  }
}
