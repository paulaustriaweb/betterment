/**
 * Ringtones made on the spot with Web Audio: no sound files to download, and they work
 * offline. Browsers keep sound off until the page has been tapped, so the first tap
 * after opening switches it on; a ring before that is silent.
 */
export type Tone = 'chime' | 'marimba' | 'alarm';

interface Note {
  at: number;
  hz: number;
  length: number;
}

const TONES: Record<Tone, { wave: OscillatorType; every: number; notes: Note[] }> = {
  chime: {
    wave: 'sine',
    every: 2.6,
    notes: [
      { at: 0, hz: 1046.5, length: 1.6 },
      { at: 0.28, hz: 784, length: 1.8 },
      { at: 0.56, hz: 1318.5, length: 2 },
    ],
  },
  marimba: {
    wave: 'triangle',
    every: 1.8,
    notes: [523.3, 659.3, 784, 1046.5, 784, 659.3].map((hz, i) => ({ at: i * 0.15, hz, length: 0.4 })),
  },
  alarm: {
    wave: 'square',
    every: 1.2,
    notes: [0, 0.16, 0.32].map((at) => ({ at, hz: 988, length: 0.11 })),
  },
};

export const tonesSupported = true;

let audio: AudioContext | null = null;

function unlock(): void {
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => undefined);
  } catch (error) {
    console.warn('sound is not available here', error);
  }
}

/** Every tap, not just the first: iOS stops sound again when the app goes to the background. */
export function unlockSoundOnTap(): () => void {
  window.addEventListener('click', unlock, true);
  return () => window.removeEventListener('click', unlock, true);
}

/** iOS 17+: "playback" is heard with the ringer switched off, "auto" gives music its turn back. */
function session(type: 'playback' | 'auto'): void {
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  if (nav.audioSession) nav.audioSession.type = type;
}

function strike(ctx: AudioContext, out: AudioNode, wave: OscillatorType, start: number, note: Note): void {
  const osc = ctx.createOscillator();
  const level = ctx.createGain();
  osc.type = wave;
  osc.frequency.value = note.hz;
  level.gain.setValueAtTime(0.0001, start);
  level.gain.exponentialRampToValueAtTime(wave === 'square' ? 0.25 : 0.7, start + 0.012);
  level.gain.exponentialRampToValueAtTime(0.0001, start + note.length);
  osc.connect(level).connect(out);
  osc.start(start);
  osc.stop(start + note.length + 0.02);
}

/** Plays a tone, once or over and over. Returns the way to stop it. */
export function playTone(tone: Tone, repeats = 1): () => void {
  unlock();
  const ctx = audio;
  if (!ctx) return () => {};
  const { wave, every, notes } = TONES[tone] ?? TONES.chime;
  const asked = Date.now();
  let out: GainNode | null = null;
  let stopped = false;
  let done: ReturnType<typeof setTimeout> | undefined;

  const start = () => {
    // Sound still locked: better silent than going off at some later tap.
    if (stopped || Date.now() - asked > 1000) return;
    session('playback');
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(ctx.destination);
    for (let i = 0; i < repeats; i += 1) {
      for (const note of notes) strike(ctx, out, wave, ctx.currentTime + 0.05 + i * every + note.at, note);
    }
    done = setTimeout(stop, (repeats * every + 1) * 1000);
  };
  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(done);
    if (!out) return;
    out.disconnect();
    session('auto');
  };

  if (ctx.state === 'running') start();
  else ctx.resume().then(start, () => undefined);
  return stop;
}
