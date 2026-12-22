import { addMonths } from 'date-fns/addMonths';
import { eachDayOfInterval } from 'date-fns/eachDayOfInterval';
import { endOfMonth } from 'date-fns/endOfMonth';
import { format } from 'date-fns/format';
import { isAfter } from 'date-fns/isAfter';
import { isBefore } from 'date-fns/isBefore';
import { isSameDay } from 'date-fns/isSameDay';
import { isSameMonth } from 'date-fns/isSameMonth';
import { startOfDay } from 'date-fns/startOfDay';
import { startOfMonth } from 'date-fns/startOfMonth';
import { startOfWeek } from 'date-fns/startOfWeek';
import { endOfWeek } from 'date-fns/endOfWeek';
import * as haptics from '@/lib/haptics';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, type } from '@/lib/colors';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

interface Props {
  value: Date;
  onChange: (date: Date) => void;
  /** Days before this can't be picked — a deadline in the past is a typo. */
  minDate?: Date;
  /** Days after this can't be picked — money that hasn't moved yet. */
  maxDate?: Date;
  weekStartsOn?: 0 | 1;
}

/** Month grid built from Views. No date-picker dependency. */
export function MonthCalendar({ value, onChange, minDate, maxDate, weekStartsOn = 0 }: Props) {
  const [month, setMonth] = useState(() => startOfMonth(value));

  // Whole weeks, so every row has seven cells and the grid never goes ragged.
  const days = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn });
    const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn });
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [month, weekStartsOn]);

  const dayLabels = useMemo(
    () => days.slice(0, 7).map((d) => format(d, 'EEEEE')),
    [days]
  );

  const floor = minDate ? startOfDay(minDate) : null;
  const ceiling = maxDate ? startOfDay(maxDate) : null;

  return (
    <View>
      <View style={styles.header}>
        <Pressable
          style={styles.nav}
          onPress={() => setMonth(addMonths(month, -1))}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          hitSlop={8}
        >
          <ChevronLeftIcon color={colors.ink} />
        </Pressable>

        <Text style={styles.monthLabel}>{format(month, 'MMMM yyyy')}</Text>

        <Pressable
          style={styles.nav}
          onPress={() => setMonth(addMonths(month, 1))}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          hitSlop={8}
        >
          <ChevronRightIcon color={colors.ink} />
        </Pressable>
      </View>

      <View style={styles.week}>
        {dayLabels.map((label, i) => (
          <Text key={i} style={styles.weekLabel}>
            {label}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {days.map((day) => {
          const selected = isSameDay(day, value);
          const outside = !isSameMonth(day, month);
          const disabled = (floor ? isBefore(day, floor) : false) || (ceiling ? isAfter(day, ceiling) : false);
          return (
            <Pressable
              key={day.toISOString()}
              style={styles.cell}
              disabled={disabled}
              onPress={() => {
                haptics.tick();
                onChange(startOfDay(day));
              }}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled }}
              accessibilityLabel={format(day, 'EEEE, MMMM d')}
            >
              <View style={[styles.dayPill, selected && styles.dayPillSelected]}>
                <Text
                  style={[
                    styles.dayText,
                    outside && styles.dayTextOutside,
                    disabled && styles.dayTextDisabled,
                    selected && styles.dayTextSelected,
                  ]}
                >
                  {format(day, 'd')}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const CELL = `${100 / 7}%`;

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nav: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  monthLabel: { ...type.body, fontWeight: '600', color: colors.ink },
  week: { flexDirection: 'row', marginTop: 4 },
  weekLabel: { ...type.caption, fontWeight: '400', width: CELL, textAlign: 'center', color: colors.inkSoft },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  cell: { width: CELL, height: 44, alignItems: 'center', justifyContent: 'center' },
  dayPill: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  dayPillSelected: { backgroundColor: colors.rose },
  dayText: { ...type.body, color: colors.ink, fontVariant: ['tabular-nums'] },
  dayTextOutside: { color: colors.inkSoft },
  dayTextDisabled: { color: colors.inkFaint, opacity: 0.6 },
  dayTextSelected: { fontWeight: '700', color: colors.surface },
});
