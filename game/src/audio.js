// Tiny generated sound blips (WebAudio oscillators, no audio files): each garden action answers
// at once with its own little note so planting, watering and harvesting feel responsive.

let audioContext = null;

function ensureAudioContext() {
  if (!audioContext) {
    try { audioContext = new (window.AudioContext || window.webkitAudioContext)(); } catch { audioContext = null; }
  }
  return audioContext;
}

function playTone(frequency, durationSeconds, type, volume, slideTo) {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + durationSeconds);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSeconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + durationSeconds);
}

export function playPlantBlip() { playTone(320, 0.12, 'triangle', 0.12, 520); }
export function playWaterBlip() { playTone(700, 0.18, 'sine', 0.1, 300); }
export function playHarvestChime() { playTone(660, 0.12, 'triangle', 0.12); setTimeout(() => playTone(990, 0.16, 'triangle', 0.12), 70); }
export function playErrorBuzz() { playTone(140, 0.14, 'square', 0.05); }
export function playDawnArpeggio() { playTone(392, 0.14, 'sine', 0.1); setTimeout(() => playTone(587, 0.2, 'sine', 0.1), 110); }
export function playClickTick() { playTone(880, 0.05, 'sine', 0.06); }
