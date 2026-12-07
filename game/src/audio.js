// Procedural WebAudio sound: every effect is synthesised here, no audio
// files, no network. A kick is a filtered thump, a whistle is two tones,
// the crowd is shaped noise that swells with DERBY HEAT.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
    const ac = ensure(); if (!ac || muted) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur);
  }
  function noise(dur, gain = 0.1, filterFreq = 1200) {
    const ac = ensure(); if (!ac || muted) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq;
    const g = ac.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(ac.destination);
    src.start();
  }
  return {
    kick() { tone(160, 0.12, 'sine', 0.22, 60); noise(0.06, 0.08, 900); },
    pass() { tone(320, 0.07, 'triangle', 0.08, 240); },
    whistle(long = false) { tone(2200, long ? 0.5 : 0.18, 'square', 0.06); if (long) setTimeout(() => tone(2200, 0.4, 'square', 0.06), 220); },
    goalCheer(heat = 50) { noise(1.2, 0.10 + heat / 800, 1000); tone(523, 0.5, 'triangle', 0.08, 784); },
    save() { noise(0.4, 0.12, 1600); tone(440, 0.2, 'triangle', 0.08, 660); },
    tackle() { noise(0.1, 0.1, 700); },
    click() { tone(660, 0.05, 'square', 0.05); },
    toggleMute() { muted = !muted; return muted; },
  };
}
