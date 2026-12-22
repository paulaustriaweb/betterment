import { addDays } from 'date-fns/addDays';
import { differenceInMinutes } from 'date-fns/differenceInMinutes';
import { format } from 'date-fns/format';
import { isSameDay } from 'date-fns/isSameDay';
import { startOfDay } from 'date-fns/startOfDay';
import { subDays } from 'date-fns/subDays';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CopyDaySheet } from '@/components/CopyDaySheet';
import { DayList } from '@/components/DayList';
import { DayRibbon } from '@/components/DayRibbon';
import { DayStrip } from '@/components/DayStrip';
import { EntrySheet, type EntryTarget } from '@/components/EntrySheet';
import { FillInSheet } from '@/components/FillInSheet';
import { CopyIcon, PlusIcon } from '@/components/icons';
import { MissedDays } from '@/components/MissedDays';
import { MonthCalendar } from '@/components/MonthCalendar';
import { SettingsButton } from '@/components/SettingsButton';
import { useToast } from '@/components/Toast';
import { Card, IconButton, PrimaryButton, Row, Screen, Sheet } from '@/components/ui';
import { useCategories } from '@/hooks/useCategories';
import { useNow } from '@/hooks/useNow';
import { useSetting } from '@/hooks/useSettings';
import { useTimeBlockEdits, useTimeBlocksForRange, useTrackingStart } from '@/hooks/useTimeBlocks';
import { colors, type } from '@/lib/colors';
import { copyDay } from '@/lib/copyDay';
import { dayRows, loggingDay, minutesLeft, newEntrySpan, stretchesToFill, stripDays } from '@/lib/day';
import { missedDays } from '@/lib/nightRing';
import { findRoutines } from '@/lib/routines';
import { capAtNow, formatDuration, loggedMinutesInRange, type Stretch } from '@/lib/time';
import type { TimeBlock } from '@/lib/types';

/** Less than this behind isn't worth a button. */
const BEHIND = 30;

/** One day: what was logged, what wasn't, and the one place either gets changed. */
export default function TodayScreen() {
  const now = useNow();
  const toast = useToast();
  const categories = useCategories();
  const { trackingStart, loaded: trackingLoaded } = useTrackingStart();
  const { add, update, remove } = useTimeBlockEdits();
  const [weekStart] = useSetting('week_starts_on', '0');
  const [nightEnds] = useSetting('night_ends', '5');
  const [skippedBefore, setSkippedBefore] = useSetting('missed_skipped_before', '');
  const [entryLength] = useSetting('default_duration', '60');

  // Null follows the day being logged, so an app left open overnight moves on by itself.
  const [picked, setPicked] = useState<Date | null>(null);
  const [filling, setFilling] = useState<Stretch[] | null>(null);
  const [entry, setEntry] = useState<EntryTarget | null>(null);
  const [copying, setCopying] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const currentDay = loggingDay(now, Number(nightEnds) || 0);
  const day = picked ?? currentDay;
  const isCurrent = isSameDay(day, currentDay);
  const dayEnd = addDays(day, 1);
  const days = stripDays(day, now);

  // The whole strip and a day either side, so nights that cross midnight are complete.
  const { blocks, ready, loaded } = useTimeBlocksForRange(subDays(days[0], 1), addDays(days[6], 2));
  const today = startOfDay(now).getTime();
  const recentRange = useMemo(() => [subDays(new Date(today), 21), addDays(new Date(today), 1)], [today]);
  const { blocks: recent, ready: recentReady } = useTimeBlocksForRange(recentRange[0], recentRange[1]);
  const routines = useMemo(() => findRoutines(recent, 10), [recent]);

  const dayBlocks = blocks.filter((b) => new Date(b.startTime) < dayEnd && new Date(b.endTime) > day);
  const rows = dayRows(dayBlocks, day, trackingStart, now);
  const stretches = stretchesToFill(blocks, day, isCurrent, trackingStart, now);
  const toFill = minutesLeft(stretches, null);
  const logged = loggedMinutesInRange(dayBlocks, day, capAtNow(dayEnd, now));
  const missing = rows.reduce((sum, r) => (r.kind === 'gap' ? sum + (r.end.getTime() - r.at.getTime()) / 60_000 : sum), 0);
  const beforeTracking = trackingStart !== null && dayEnd <= trackingStart;
  const drafts =
    dayBlocks.length === 0 && !beforeTracking ? copyDay(blocks, subDays(day, 1), day, dayBlocks, now) : [];

  // Going to a day and straight into filling it in: the nightly question lands here with
  // ?fill=…&day=…, a missed day with a tap. Adjusted during render, and the sheet only
  // opens once that day's entries are really loaded.
  const params = useLocalSearchParams<{ fill?: string; day?: string }>();
  const router = useRouter();
  const [handledFill, setHandledFill] = useState<string | undefined>(undefined);
  const [wanted, setWanted] = useState<Date | null>(null);
  if (params.fill !== handledFill) {
    setHandledFill(params.fill);
    if (params.fill) setWanted(params.day ? new Date(`${params.day}T00:00:00`) : currentDay);
  }
  if (wanted && !isSameDay(wanted, day)) {
    setPicked(isSameDay(wanted, currentDay) ? null : wanted);
  } else if (wanted && ready && trackingLoaded) {
    setWanted(null);
    if (toFill > 0) setFilling(stretches);
  }

  const missed = isCurrent && recentReady
    ? missedDays(recent, trackingStart, currentDay, skippedBefore ? new Date(skippedBefore) : null)
    : [];

  // One blank frame on a cold start beats a day computed from nothing.
  if (!loaded || !trackingLoaded) return <View style={styles.blank} />;

  function fillFrom(at: Date, end: Date) {
    // The stretch behind the gap may run past midnight, which is how sleep stays one entry.
    setFilling([stretches.find((s) => s.start <= at && s.end > at) ?? { start: at, end }]);
  }

  async function deleteEntry(block: TimeBlock) {
    try {
      await remove(block.id);
      setEntry(null);
      toast('Entry deleted.', {
        icon: 'removed',
        action: {
          label: 'Undo',
          onPress: () =>
            add({ startTime: block.startTime, endTime: block.endTime, categoryId: block.categoryId, note: block.note }),
        },
      });
    } catch (error) {
      console.error('entry delete failed', error);
      toast("Couldn't delete that — try again.", { tone: 'danger' });
    }
  }

  const addByHand = () =>
    setEntry({ span: newEntrySpan(day, dayBlocks, now, Number(entryLength) || 60), block: null });

  const title = isCurrent
    ? isSameDay(day, now)
      ? 'Today'
      : 'Tonight'
    : isSameDay(day, now)
      ? 'Today'
      : isSameDay(day, subDays(now, 1))
        ? 'Yesterday'
        : format(day, 'EEEE');
  const behind = toFill >= BEHIND && !beforeTracking;

  return (
    <View style={styles.blank}>
      <Screen
        title={title}
        subtitle={format(day, title === format(day, 'EEEE') ? 'MMMM d' : 'EEEE, MMMM d')}
        onTitlePress={() => setCalendarOpen(true)}
        titleHint="Opens a calendar to pick another day"
        right={
          <View style={styles.buttons}>
            {behind ? (
              <IconButton label="Add an entry by hand" onPress={addByHand}>
                <PlusIcon color={colors.ink} size={22} />
              </IconButton>
            ) : null}
            <SettingsButton />
          </View>
        }
        action={
          behind ? (
            <PrimaryButton label="Fill in what's missing" onPress={() => setFilling(stretches)} />
          ) : (
            <PrimaryButton label="Add an entry" onPress={addByHand} />
          )
        }
      >
        <DayStrip
          days={days}
          selected={day}
          blocks={blocks}
          now={now}
          onSelect={(d) => setPicked(isSameDay(d, currentDay) ? null : d)}
        />

        <MissedDays
          days={missed}
          onFill={setWanted}
          onSkip={() =>
            setSkippedBefore(currentDay.toISOString()).catch((error: unknown) => {
              console.error('skip missed days failed', error);
              toast("Couldn't save that — try again.", { tone: 'danger' });
            })
          }
        />

        <Card>
          <View
            style={styles.totals}
            accessible
            accessibilityLabel={`${formatDuration(logged)} logged, ${formatDuration(missing)} not logged`}
          >
            <Text style={styles.logged}>
              {formatDuration(logged)}
              <Text style={styles.loggedWord}> logged</Text>
            </Text>
            {missing > 0 ? <Text style={styles.missing}>{formatDuration(missing)} not logged</Text> : null}
          </View>
          <DayRibbon day={day} now={now} blocks={dayBlocks} categories={categories} />
        </Card>

        {trackingStart === null ? (
          <Text style={styles.hint}>
            Start with last night&apos;s sleep, then what you did after it. Gray time is time nothing was logged for.
          </Text>
        ) : beforeTracking ? (
          <Text style={styles.hint}>You started tracking on {format(trackingStart, 'MMMM d')}, so nothing is missing here.</Text>
        ) : null}

        {drafts.length > 0 ? (
          <Card style={styles.copy}>
            <Row
              first
              icon={<CopyIcon color={colors.inkSoft} />}
              title={`Copy ${format(subDays(day, 1), 'EEEE')}`}
              hint={`${drafts.length} ${drafts.length === 1 ? 'entry' : 'entries'} you can pick from`}
              onPress={() => setCopying(true)}
            />
          </Card>
        ) : null}

        {rows.length > 0 ? (
          <DayList
            day={day}
            rows={rows}
            categories={categories}
            onEdit={(block) => setEntry({ span: { start: new Date(block.startTime), end: new Date(block.endTime) }, block })}
            onDelete={deleteEntry}
            onFill={fillFrom}
          />
        ) : null}
      </Screen>

      <FillInSheet
        stretches={filling}
        now={now}
        categories={categories}
        routines={routines}
        recent={recent}
        add={add}
        remove={remove}
        onClose={() => {
          setFilling(null);
          // Off the address too, or reloading the page would open the sheet again.
          if (params.fill) router.setParams({ fill: undefined, day: undefined });
        }}
      />
      <EntrySheet
        target={entry}
        categories={categories}
        nearby={blocks}
        recent={recent}
        onClose={() => setEntry(null)}
        onSave={async (input, id) => {
          if (id) await update(id, input);
          else await add(input);
          const category = categories.find((c) => c.id === input.categoryId);
          const length = formatDuration(differenceInMinutes(new Date(input.endTime), new Date(input.startTime)));
          toast(`${id ? 'Updated' : 'Added'} ${category?.name ?? 'entry'}, ${length}.`, { icon: category });
        }}
        onDelete={deleteEntry}
      />
      <CopyDaySheet
        visible={copying}
        sourceDay={subDays(day, 1)}
        targetDay={day}
        drafts={drafts}
        categories={categories}
        add={add}
        remove={remove}
        onClose={() => setCopying(false)}
      />
      <Sheet visible={calendarOpen} title="Go to a day" onClose={() => setCalendarOpen(false)}>
        <MonthCalendar
          key={String(calendarOpen)}
          value={day}
          maxDate={now}
          weekStartsOn={weekStart === '1' ? 1 : 0}
          onChange={(d) => {
            setPicked(isSameDay(d, currentDay) ? null : d);
            setCalendarOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  blank: { flex: 1, backgroundColor: colors.ground },
  buttons: { flexDirection: 'row', marginRight: -10 },
  totals: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 },
  logged: { ...type.display, color: colors.ink },
  loggedWord: { ...type.body, fontWeight: '400', letterSpacing: 0, color: colors.inkSoft },
  missing: { ...type.sub, color: colors.inkSoft, fontVariant: ['tabular-nums'] },
  hint: { ...type.sub, color: colors.inkSoft, lineHeight: 21, marginTop: 14, marginHorizontal: 4 },
  copy: { paddingVertical: 4, marginTop: 12 },
});
