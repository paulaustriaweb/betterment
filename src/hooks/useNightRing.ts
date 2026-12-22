import { remindersSupported } from '@/lib/notifications';
import type { Tone } from '@/lib/ringtone';
import { useSetting } from './useSettings';

/** The nightly question's settings. On from the start on web; native has to ask permission first. */
export function useNightRing() {
  const [on, setOn] = useSetting('ring_on', remindersSupported ? '0' : '1');
  const [time, setTime] = useSetting('ring_time', '0:00');
  const [tone, setTone] = useSetting('ring_tone', 'chime');
  const [answered, setAnswered] = useSetting('ring_answered', '');
  return { on: on === '1', setOn, time, setTime, tone: tone as Tone, setTone, answered, setAnswered };
}
