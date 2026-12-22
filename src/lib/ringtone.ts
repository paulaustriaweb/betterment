/** Native rings through its notification; these are the web build's. See ringtone.web.ts. */
export type Tone = 'chime' | 'marimba' | 'alarm';

export const tonesSupported = false;

export function unlockSoundOnTap(): () => void {
  return () => {};
}

export function playTone(_tone: Tone, _repeats = 1): () => void {
  return () => {};
}
