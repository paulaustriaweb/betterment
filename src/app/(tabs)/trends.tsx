import { addDays } from 'date-fns/addDays';
import { addMonths } from 'date-fns/addMonths';
import { eachDayOfInterval } from 'date-fns/eachDayOfInterval';
import { format } from 'date-fns/format';
import { startOfDay } from 'date-fns/startOfDay';
import { startOfMonth } from 'date-fns/startOfMonth';
import { startOfWeek } from 'date-fns/startOfWeek';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ActivityBars } from '@/components/ActivityBars';
import { ActivityChart } from '@/components/ActivityChart';
import { ActivityIcon } from '@/components/ActivityIcon';
import { TargetsSheet } from '@/components/TargetsSheet';
import { Card, PeriodBar, Row, Screen, SectionTitle, TextButton } from '@/components/ui';
import { useCategories } from '@/hooks/useCategories';
import { useNow } from '@/hooks/useNow';
import { useSetting } from '@/hooks/useSettings';
import { useTimeBlocksForRange, useTrackingStart } from '@/hooks/useTimeBlocks';
import { dailyColumns } from '@/lib/chartData';
import { colors, type } from '@/lib/colors';
import { awakeLate, compareSlices } from '@/lib/insights';
import { buildReport } from '@/lib/report';
import { evaluateTargets, parseTargets } from '@/lib/targets';
import { formatDuration, minutesByCategory } from '@/lib/time';

const PERIODS = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];

/** A week or a month: how much was logged, what it went on, and what changed. */
export default function TrendsScreen() {
  const now = useNow();
  const categories = useCategories();
  const { trackingStart, loaded: trackingLoaded } = useTrackingStart();
  const [weekStart] = useSetting('week_starts_on', '0');
  const [nightEnds] = useSetting('night_ends', '5');
  const [targetsJson] = useSetting('targets', '[]');
  const [period, setPeriod] = useState('week');
  /** 0 is the current week or month, −1 the one before. */
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [targetsOpen, setTargetsOpen] = useState(false);

  const month = period === 'month';
  const shift = (d: Date, by: number) => (month ? addMonths(d, by) : addDays(d, by * 7));
  const thisStart = month ? startOfMonth(now) : startOfWeek(now, { weekStartsOn: weekStart === '1' ? 1 : 0 });
  const start = shift(thisStart, offset);
  const end = shift(thisStart, offset + 1);
  const lastStart = shift(thisStart, offset - 1);
  // A week in progress is compared up to the same point in the last one.
  const lastEnd = offset === 0 ? new Date(Math.min(shift(now, -1).getTime(), start.getTime())) : start;

  const { blocks, loaded } = useTimeBlocksForRange(start, end);
  const { blocks: lastBlocks } = useTimeBlocksForRange(lastStart, lastEnd);

  // One blank frame on a cold start beats figures computed from nothing.
  if (!loaded || !trackingLoaded) return <View style={styles.blank} />;

  const report = buildReport(blocks, start, end, now, trackingStart);
  const days = eachDayOfInterval({ start, end: addDays(end, -1) });
  const tracked = days.filter((d) => d <= now && trackingStart !== null && addDays(d, 1) > trackingStart);
  // Finished days only: this morning would drag the average down.
  const finished = tracked.filter((d) => d < startOfDay(now));
  // Days before tracking began look like days to come: empty, not missed.
  const columns = dailyColumns(blocks, days, now).map((c, i) => ({ ...c, future: !tracked.includes(days[i]) }));
  const finishedMinutes = columns.filter((c) => finished.some((d) => d.getTime() === c.start.getTime()));
  const average =
    finishedMinutes.length > 0 ? finishedMinutes.reduce((sum, c) => sum + c.total, 0) / finishedMinutes.length : 0;

  // Only a last time that was tracked from its start is fair to compare against.
  const comparable = trackingStart !== null && trackingStart <= lastStart;
  const last = comparable
    ? [...minutesByCategory(lastBlocks, lastStart, lastEnd)].map(([categoryId, minutes]) => ({ categoryId, minutes }))
    : [];
  const changes = compareSlices(report.slices, last).filter((c) => c.now > 0);
  const than = !comparable ? null : offset === 0 ? (month ? 'last month' : 'last week') : month ? 'the month before' : 'the week before';

  const sleep = new Set(categories.filter((c) => /sleep/i.test(c.name)).map((c) => c.id));
  const late = awakeLate(blocks, tracked, now, sleep, Number(nightEnds) || 0);
  const targets = evaluateTargets(parseTargets(targetsJson), blocks, finished);
  const nameOf = (id: number) => categories.find((c) => c.id === id)?.name ?? 'Unknown';

  const bar = selected !== null ? columns[selected] : null;
  const top = bar ? [...bar.segments].sort((a, b) => b.minutes - a.minutes).slice(0, 2) : [];
  const label = month ? format(start, 'MMMM yyyy') : `${format(start, 'MMM d')} – ${format(addDays(end, -1), 'MMM d')}`;

  function show(nextPeriod: string, nextOffset: number) {
    setPeriod(nextPeriod);
    setOffset(nextOffset);
    setSelected(null);
  }

  return (
    <View style={styles.blank}>
      <Screen title="Trends">
        <PeriodBar
          options={PERIODS}
          value={period}
          onChange={(p) => show(p, 0)}
          label={label}
          onStep={(d) => show(period, offset + d)}
          canGoForward={offset < 0}
        />

        <Card>
          <Text style={styles.big}>
            {formatDuration(bar ? bar.total : average)}
            <Text style={styles.bigWord}>{bar ? ` on ${format(bar.start, 'EEE, MMM d')}` : ' logged a day'}</Text>
          </Text>
          <Text style={styles.sub}>
            {bar
              ? top.map((s) => `${nameOf(s.categoryId)} ${formatDuration(s.minutes)}`).join(' · ') || 'Nothing logged'
              : tracked.length === 0
                ? "You weren't tracking yet."
                : finished.length === 0
                  ? 'The average starts once a day is over.'
                  : 'Average of finished days. Tap a bar to read it.'}
          </Text>
          <View style={styles.chart}>
            <ActivityChart
              columns={columns}
              categories={categories}
              average={average}
              selected={selected}
              onSelect={setSelected}
            />
          </View>
          <Text style={styles.key}>
            Each bar is 24 hours. Gray is time not logged
            {report.unloggedPast > 0 ? `, ${formatDuration(report.unloggedPast)} on finished days` : ''}.
          </Text>
        </Card>

        <SectionTitle>Where it went</SectionTitle>
        <Card>
          {changes.length === 0 ? (
            <Text style={styles.sub}>Nothing logged in this {period} yet.</Text>
          ) : (
            <ActivityBars changes={changes} categories={categories} than={than} />
          )}
        </Card>

        <SectionTitle right={<TextButton label={targets.length ? 'Edit' : 'Set one'} onPress={() => setTargetsOpen(true)} />}>
          Daily targets
        </SectionTitle>
        <Card style={targets.length ? styles.rows : undefined}>
          {targets.length === 0 ? (
            <Text style={styles.sub}>
              Decide what a good day looks like, such as at least 7h of sleep, and see here how often it happened.
            </Text>
          ) : (
            targets.map((r, i) => {
              const category = categories.find((c) => c.id === r.target.categoryId);
              return category ? (
                <Row
                  key={category.id}
                  first={i === 0}
                  icon={<ActivityIcon name={category.name} color={category.color} size={36} />}
                  title={category.name}
                  hint={`${r.target.kind === 'atLeast' ? 'At least' : 'At most'} ${formatDuration(r.target.minutes)} a day`}
                  value={r.days.length === 0 ? 'No finished days' : `${r.metDays} of ${r.days.length} days`}
                />
              ) : null;
            })
          )}
        </Card>

        {late.minutes > 0 ? (
          <>
            <SectionTitle>Awake after 11 PM</SectionTitle>
            <Card style={styles.rows}>
              {late.slices.slice(0, 3).map((s, i) => {
                const category = categories.find((c) => c.id === s.categoryId);
                return (
                  <Row
                    key={s.categoryId}
                    first={i === 0}
                    icon={<ActivityIcon name={nameOf(s.categoryId)} color={category?.color ?? colors.inkFaint} size={36} />}
                    title={nameOf(s.categoryId)}
                    value={formatDuration(s.minutes)}
                  />
                );
              })}
            </Card>
          </>
        ) : null}
      </Screen>
      <TargetsSheet visible={targetsOpen} categories={categories} onClose={() => setTargetsOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  blank: { flex: 1, backgroundColor: colors.ground },
  big: { ...type.display, color: colors.ink },
  bigWord: { ...type.body, fontWeight: '400', letterSpacing: 0, color: colors.inkSoft },
  sub: { ...type.sub, color: colors.inkSoft, lineHeight: 20, marginTop: 2 },
  chart: { marginTop: 16 },
  key: { ...type.sub, color: colors.inkSoft, lineHeight: 20, marginTop: 10 },
  rows: { paddingVertical: 4 },
});
