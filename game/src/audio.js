// Starlight Salvage — every sound and the music are synthesized with WebAudio:
// no audio files ship with the game. The music is a quiet bass pulse with a
// sparkle arpeggio that steps up a notch each wave.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let wave = 1;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, lowpass = 1200) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  const audio = {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
    isMuted() {
      return muted;
    },
    pickup(combo) {
      const base = 520 + Math.min(combo, 8) * 55;
      tone(base, 0.12, 'sine', 0.35);
      tone(base * 1.5, 0.16, 'sine', 0.22, 0.05);
    },
    shoot() {
      tone(880, 0.09, 'square', 0.10, 0, 320);
    },
    droneDown() {
      tone(220, 0.22, 'sawtooth', 0.22, 0, 60);
      noise(0.18, 0.25, 900);
    },
    mineDown() {
      noise(0.3, 0.3, 700);
      tone(140, 0.3, 'triangle', 0.25, 0, 45);
    },
    hurt() {
      tone(180, 0.35, 'sawtooth', 0.3, 0, 50);
      noise(0.3, 0.3, 500);
    },
    dash() {
      noise(0.14, 0.18, 2400);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.25, i * 0.09));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.25, i * 0.16));
    },
    startMusic(nextWave) {
      if (!ensure() || musicTimer !== null) return;
      wave = nextWave || 1;
      const roots = [55, 55, 65.41, 49];
      const sparkle = [880, 1108.7, 1318.5, 1760];
      let step = 0;
      const tick = () => {
        if (muted) return;
        const root = roots[Math.floor(step / 8) % roots.length] * (1 + 0.06 * Math.min(wave - 1, 5));
        if (step % 2 === 0) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = root;
          gain.gain.setValueAtTime(0.5, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
          osc.connect(gain);
          gain.connect(musicGain);
          osc.start();
          osc.stop(ctx.currentTime + 0.45);
        }
        if (step % 4 === 2) {
          const note = sparkle[(step / 4 | 0) % sparkle.length];
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = note;
          gain.gain.setValueAtTime(0.25, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
          osc.connect(gain);
          gain.connect(musicGain);
          osc.start();
          osc.stop(ctx.currentTime + 0.32);
        }
        step += 1;
      };
      musicTimer = window.setInterval(tick, 210);
    },
    setWave(nextWave) {
      wave = nextWave;
    },
    stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
  return audio;
}
