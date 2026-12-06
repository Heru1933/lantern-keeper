// Tiny synthesized sounds, no audio files: short WebAudio tones. The context is created on
// the first real click (browsers will not let it start before a gesture), and every helper
// silently does nothing until then.

export function createSound() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  /** Call from a user gesture so the browser lets the context run. */
  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(freq, at, dur, type, vol) {
    if (!ensure()) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t0 = context.currentTime + at;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function play(name) {
    if (!ensure()) return;
    if (name === 'click') tone(660, 0, 0.09, 'sine', 0.5);
    else if (name === 'pickup') { tone(523, 0, 0.12, 'sine', 0.5); tone(784, 0.07, 0.16, 'sine', 0.5); }
    else if (name === 'unlock') { tone(392, 0, 0.12, 'triangle', 0.6); tone(523, 0.08, 0.12, 'triangle', 0.6); tone(659, 0.16, 0.2, 'triangle', 0.6); }
    else if (name === 'light') { tone(523, 0, 0.25, 'sine', 0.5); tone(659, 0.1, 0.25, 'sine', 0.5); tone(784, 0.2, 0.4, 'sine', 0.55); tone(1047, 0.3, 0.5, 'sine', 0.4); }
    else if (name === 'chime') { tone(880, 0, 0.3, 'sine', 0.4); tone(1175, 0.12, 0.35, 'sine', 0.3); }
    else if (name === 'denied') tone(196, 0, 0.16, 'triangle', 0.5);
    else if (name === 'meow') {
      tone(620, 0, 0.14, 'sine', 0.45);
      tone(740, 0.12, 0.1, 'sine', 0.4);
      tone(520, 0.2, 0.22, 'sine', 0.4);
    }
  }

  return { unlock, play };
}
