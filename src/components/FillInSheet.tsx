import { addMinutes } from 'date-fns/addMinutes';
import { differenceInMinutes } from 'date-fns/differenceInMinutes';
import { format } from 'date-fns/format';
import { isSameDay } from 'date-fns/isSameDay';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { TimeBlockInput } from '@/db/timeBlocks';
import { useSubmitGuard } from '@/hooks/useSubmitGuard';
import { colors, radius, type } from '@/lib/colors';
import { minutesLeft, nextStretch } from '@/lib/day';
import * as haptics from '@/lib/haptics';
import { needsNote, recentNotes } from '@/lib/otherNotes';
import { usualFrom, type Routine } from '@/lib/routines';
import { formatDuration, formatSpan, type Stretch } from '@/lib/time';
import { clockAfter } from '@/lib/timeInput';
import type { Category, TimeBlock } from '@/lib/types';
import { ActivityGrid } from './ActivityGrid';
import { ActivityIcon } from './ActivityIcon';
import { Banner } from './Banner';
import { NoteField } from './NoteField';
import { TimeField } from './TimeField';
import { PrimaryButton, Sheet, TextButton } from './ui';

const QUICK = [30, 60, 120];
/** A gap this short is most likely one thing, so it's offered whole. */
const ONE_THING = 120;

interface Props {
  /** What to walk through, as it stood when opened. Null while closed. */
  stretches: Stretch[] | null;
  now: Date;
  categories: Category[];
  /** Repeated entries — the ones that usually start here are offered as one tap. */
  routines: Routine[];
  /** The last few weeks, for notes written on Other before. */
  recent: TimeBlock[];
  add: (input: TimeBlockInput) => Promise<number>;
  remove: (id: number) => Promise<void>;
  onClose: () => void;
}

/** Other was picked: what it was still has to be asked. */
interface Asking {
  category: Category;
  to: Date;
}

interface Step {
  id: number;
  start: Date;
  minutes: number;
}

/**
 * Filling in unlogged time as one repeated question: from here until when, doing what?
 * Tapping the activity saves that part and moves to the next, through every open
 * stretch. Back undoes the last one; Skip leaves a part unlogged on purpose.
 */
export function FillInSheet({ stretches, now, categories, routines, recent, add, remove, onClose }: Props) {
  const [plan, setPlan] = useState<Stretch[]>([]);
  const [cursor, setCursor] = useState<Date | null>(null);
  const [untilChoice, setUntil] = useState<Date | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const [note, setNote] = useState('');
  const submit = useSubmitGuard(250);

  // The sheet stays mounted: start fresh each time it opens, during render rather than
  // in an effect. `stretches` is a snapshot, so saving doesn't move it underfoot.
  const [opened, setOpened] = useState<Stretch[] | null>(null);
  if (stretches !== opened) {
    setOpened(stretches);
    if (stretches) {
      setPlan(stretches);
      setCursor(null);
      setUntil(null);
      setSteps([]);
      setAsking(null);
      setNotice(null);
    }
  }

  const current = nextStretch(plan, cursor);
  const total = steps.reduce((sum, s) => sum + s.minutes, 0);

  function moveTo(to: Date) {
    setCursor(to);
    setUntil(null);
    setNotice(null);
    setAsking(null);
  }

  function back() {
    const last = steps[steps.length - 1];
    if (!last) return;
    submit(async () => {
      try {
        await remove(last.id);
        setSteps((prev) => prev.slice(0, -1));
        moveTo(last.start);
      } catch (error) {
        console.error('fill-in undo failed', error);
        setNotice("Couldn't undo that — try again.");
      }
    });
  }

  if (!current) {
    return (
      <Sheet
        visible={stretches !== null}
        title="All filled in"
        onClose={onClose}
        footer={
          <>
            <PrimaryButton label="Done" onPress={onClose} />
            {steps.length > 0 ? <TextButton label="Undo the last one" onPress={back} /> : null}
          </>
        }
      >
        <Text style={styles.done}>
          {steps.length === 0
            ? 'There was nothing left to log here.'
            : `You logged ${formatDuration(total)} in ${steps.length} ${steps.length === 1 ? 'entry' : 'entries'}.`}
        </Text>
        {notice ? <Banner message={notice} /> : null}
      </Sheet>
    );
  }

  const { start, end } = current;
  const room = differenceInMinutes(end, start);
  const until = untilChoice ?? (room <= ONE_THING ? end : addMinutes(start, 60));
  const endsNow = Math.abs(differenceInMinutes(now, end)) < 2;
  const endLabel = endsNow ? 'Now' : format(end, 'h:mm a');
  const usual = usualFrom(routines, start, end).flatMap((u) => {
    const category = categories.find((c) => c.id === u.categoryId && c.isActive);
    return category ? [{ category, until: u.until }] : [];
  });

  function chooseUntil(next: Date) {
    // Past the end is either the future or on top of the next entry.
    const past = next > end;
    setUntil(past ? end : next);
    setNotice(past ? `This stretch ends at ${format(end, 'h:mm a')}, so it stops there.` : null);
  }

  function pick(category: Category, to: Date = until) {
    if (needsNote(category)) {
      setNote('');
      setNotice(null);
      setAsking({ category, to });
    } else {
      logAs(category, to, null);
    }
  }

  function logAs(category: Category, to: Date, written: string | null) {
    submit(async () => {
      try {
        const id = await add({ startTime: start.toISOString(), endTime: to.toISOString(), categoryId: category.id, note: written?.trim() || null });
        haptics.tick();
        setSteps((prev) => [...prev, { id, start, minutes: differenceInMinutes(to, start) }]);
        moveTo(to);
      } catch (error) {
        console.error('fill-in save failed', error);
        setNotice("Couldn't save that — try again.");
      }
    });
  }

  if (asking) {
    const { category, to } = asking;
    return (
      <Sheet
        visible={stretches !== null}
        title="What was it?"
        subtitle={`${formatSpan(start, to)}, ${formatDuration(differenceInMinutes(to, start))}`}
        onClose={onClose}
        footer={
          <>
            <PrimaryButton
              label={note.trim() ? 'Save' : 'Save without a note'}
              onPress={() => logAs(category, to, note)}
            />
            <TextButton label="Pick something else" onPress={() => setAsking(null)} />
          </>
        }
      >
        <NoteField
          value={note}
          onChange={setNote}
          placeholder="Like groceries, or a family visit"
          suggestions={recentNotes(recent, category.id)}
          onSuggest={(s) => logAs(category, to, s)}
          onSubmit={() => logAs(category, to, note)}
          autoFocus
        />
        {notice ? (
          <View style={styles.notice}>
            <Banner message={notice} />
          </View>
        ) : null}
      </Sheet>
    );
  }

  return (
    <Sheet
      visible={stretches !== null}
      title="What were you doing?"
      subtitle={`${formatDuration(minutesLeft(plan, cursor))} left to fill in`}
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          <TextButton label="Back" onPress={back} disabled={steps.length === 0} />
          <Text style={styles.progress}>{steps.length > 0 ? `${formatDuration(total)} logged` : ''}</Text>
          <TextButton label={`Skip to ${format(until, 'h:mm a')}`} onPress={() => moveTo(until)} />
        </View>
      }
    >
      <View style={styles.span}>
        <View style={styles.from}>
          <Text style={styles.fromLabel}>From</Text>
          <Text style={styles.fromTime}>{format(start, 'h:mm a')}</Text>
          <Text style={styles.fromLabel}>{isSameDay(start, now) ? 'Today' : format(start, 'EEE, MMM d')}</Text>
        </View>
        <TimeField
          label="Until"
          value={until}
          hint={formatDuration(differenceInMinutes(until, start))}
          onCommit={(clock) => chooseUntil(clockAfter(clock, start))}
          onFlip={() => {
            const flipped = addMinutes(until, until.getHours() < 12 ? 720 : -720);
            chooseUntil(flipped > start ? flipped : addMinutes(flipped, 1440));
          }}
        />
      </View>

      <View style={styles.quickRow}>
        {QUICK.filter((m) => m < room).map((m) => (
          <Quick
            key={m}
            label={formatDuration(m)}
            on={differenceInMinutes(until, start) === m}
            onPress={() => chooseUntil(addMinutes(start, m))}
          />
        ))}
        <Quick
          label={endsNow ? 'Until now' : `Until ${endLabel}`}
          on={until.getTime() === end.getTime()}
          onPress={() => chooseUntil(end)}
        />
      </View>

      {notice ? (
        <View style={styles.notice}>
          <Banner message={notice} />
        </View>
      ) : null}

      {usual.map(({ category, until: to }) => (
        <Pressable
          key={`${category.id}-${to.getTime()}`}
          style={({ pressed }) => [styles.usual, pressed && styles.pressed]}
          onPress={() => pick(category, to)}
          accessibilityRole="button"
          accessibilityLabel={`Your usual: log ${category.name} until ${format(to, 'h:mm a')}`}
        >
          <ActivityIcon name={category.name} color={category.color} size={34} />
          <View style={styles.usualText}>
            <Text style={styles.usualName}>
              {category.name} until {format(to, 'h:mm a')}
            </Text>
            <Text style={styles.usualSub}>Your usual</Text>
          </View>
          <Text style={styles.usualAction}>Log it</Text>
        </Pressable>
      ))}

      <View style={styles.grid}>
        <ActivityGrid categories={categories} onPick={(c) => pick(c)} />
      </View>
    </Sheet>
  );
}

function Quick({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.quick, on && styles.quickOn, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={label}
    >
      <Text style={[styles.quickLabel, on && styles.quickLabelOn]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  span: { flexDirection: 'row', gap: 10 },
  from: { flex: 1, paddingVertical: 10 },
  fromLabel: { ...type.caption, fontWeight: '400', color: colors.inkSoft },
  fromTime: { ...type.display, fontSize: 26, lineHeight: 36, color: colors.ink },
  quickRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  quick: {
    flexGrow: 1,
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: radius.control,
    backgroundColor: colors.well,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickOn: { backgroundColor: colors.roseTint },
  quickLabel: { ...type.sub, fontWeight: '500', color: colors.ink },
  quickLabelOn: { color: colors.roseDeep, fontWeight: '700' },
  pressed: { opacity: 0.6 },
  notice: { marginTop: 12 },
  usual: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    padding: 11,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.line,
  },
  usualText: { flex: 1 },
  usualName: { ...type.body, color: colors.ink },
  usualSub: { ...type.sub, color: colors.inkSoft },
  usualAction: { ...type.sub, fontWeight: '600', color: colors.roseDeep },
  grid: { marginTop: 14 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progress: { ...type.sub, color: colors.inkSoft },
  done: { ...type.body, color: colors.inkSoft, paddingBottom: 12 },
});
