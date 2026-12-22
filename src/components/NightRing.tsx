import { addDays } from 'date-fns/addDays';
import { format } from 'date-fns/format';
import { subDays } from 'date-fns/subDays';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { useNightRing } from '@/hooks/useNightRing';
import { useNow } from '@/hooks/useNow';
import { useTimeBlocksForRange, useTrackingStart } from '@/hooks/useTimeBlocks';
import { colors, type } from '@/lib/colors';
import { minutesLeft, stretchesToFill } from '@/lib/day';
import * as haptics from '@/lib/haptics';
import { dayAsked, ringDue } from '@/lib/nightRing';
import { useSheetOpen } from '@/lib/openSheets';
import { playTone, unlockSoundOnTap } from '@/lib/ringtone';
import { formatDuration } from '@/lib/time';
import { RingingBell } from './RingingBell';
import { PrimaryButton, Sheet, TextButton } from './ui';

/** Less than this unlogged isn't worth ringing about. */
const WORTH_ASKING = 30;
const RINGS = 10;

/**
 * Rings at the chosen time and asks what the day was. Only while the app is open — or
 * when it's next opened that night; iOS lets nothing on a closed web app make a sound.
 */
export function NightRing() {
  const router = useRouter();
  const now = useNow();
  const busy = useSheetOpen();
  const { on, time, tone, answered, setAnswered } = useNightRing();
  const { trackingStart, loaded } = useTrackingStart();
  // Remembered here too: the saved answer takes a moment to come back.
  const [closed, setClosed] = useState(0);

  const ring = on ? ringDue(now, time, answered) : null;
  const day = dayAsked(ring ?? now);
  const { blocks, ready } = useTimeBlocksForRange(subDays(day, 1), addDays(day, 2));
  const unlogged = minutesLeft(stretchesToFill(blocks, day, false, trackingStart, now), null);
  const ringing =
    ring !== null && ring.getTime() !== closed && ready && loaded && trackingStart !== null && !busy && unlogged >= WORTH_ASKING;

  useEffect(() => (on ? unlockSoundOnTap() : undefined), [on]);

  useEffect(() => {
    if (!ringing) return;
    haptics.warning();
    return playTone(tone, RINGS);
  }, [ringing, tone]);

  function answer() {
    if (!ring) return;
    setClosed(ring.getTime());
    setAnswered(ring.toISOString()).catch((e: unknown) => console.error('ring answer save failed', e));
  }

  function fillIn() {
    if (!ring) return;
    answer();
    router.navigate({ pathname: '/', params: { fill: ring.toISOString(), day: format(day, 'yyyy-MM-dd') } });
  }

  return (
    <Sheet
      visible={ringing}
      counted={false}
      title="What did you do today?"
      subtitle={format(day, 'EEEE, MMMM d')}
      onClose={answer}
      footer={
        <>
          <PrimaryButton label="Fill in the day" onPress={fillIn} />
          <TextButton label="Not tonight" onPress={answer} />
        </>
      }
    >
      <RingingBell ringing={ringing} />
      <Text style={styles.time}>{format(now, 'h:mm a')}</Text>
      <Text style={styles.left}>{formatDuration(unlogged)} not logged yet</Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  time: { ...type.display, color: colors.ink, textAlign: 'center', marginTop: 4 },
  left: { ...type.body, fontWeight: '400', color: colors.inkSoft, textAlign: 'center', marginTop: 2, marginBottom: 12 },
});
