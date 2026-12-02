// Tiny sounds, made with the Web Audio oscillator — no audio files, no network.
// The game plays fine with sound off; every sound is a short blip.
export function createSound() {
  let context = null;
  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = AudioContext ? new AudioContext() : null;
    } catch {
      context = null;
    }
    return context;
  }
  function blip(frequency, ms, kind = 'sine', gain = 0.06) {
    const audio = ensure();
    if (audio === null) return;
    try {
      const oscillator = audio.createOscillator();
      const volume = audio.createGain();
      oscillator.type = kind;
      oscillator.frequency.value = frequency;
      volume.gain.value = gain;
      oscillator.connect(volume);
      volume.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + ms / 1000);
    } catch {
      // Sound is decoration: a failure never stops the game.
    }
  }
  return {
    pick() { blip(520, 50); },
    good(chain) { blip(440 + chain * 60, 120, 'triangle', 0.09); },
    bad() { blip(160, 140, 'sawtooth', 0.05); },
    win() { blip(660, 120, 'triangle', 0.09); setTimeout(() => blip(880, 180, 'triangle', 0.09), 130); },
  };
}
