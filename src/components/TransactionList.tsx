import { format } from 'date-fns/format';
import { isSameDay } from 'date-fns/isSameDay';
import { subDays } from 'date-fns/subDays';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { moneyColor } from '@/constants/money';
import { colors, radius, spacing, type } from '@/lib/colors';
import { formatCurrency, formatSigned } from '@/lib/currency';
import { groupByDay, transactionLabel } from '@/lib/money';
import type { Transaction } from '@/lib/types';
import { ActivityIcon } from './ActivityIcon';
import { SwipeRow } from './SwipeRow';
import { TextButton } from './ui';

/** A year can hold a lot of rows, and each one listens for a swipe. */
const PAGE = 60;

/** Newest first, a card per day. */
export function TransactionList({
  transactions,
  currency,
  now,
  onEdit,
  onDelete,
}: {
  transactions: Transaction[];
  currency: string;
  now: Date;
  onEdit: (t: Transaction) => void;
  onDelete: (t: Transaction) => void;
}) {
  const [limit, setLimit] = useState(PAGE);
  const dayName = (d: Date) =>
    isSameDay(d, now) ? 'Today' : isSameDay(d, subDays(now, 1)) ? 'Yesterday' : format(d, 'EEEE, MMM d');

  return (
    <View>
      {groupByDay(transactions.slice(0, limit)).map(({ day, items }) => (
        <View key={day.getTime()} style={styles.group}>
          <Text style={styles.day}>{dayName(day)}</Text>
          <View style={styles.card}>
            {items.map((t, i) => {
              const label = transactionLabel(t);
              const amount = t.type === 'income' ? formatSigned(t.amount, currency) : formatCurrency(t.amount, currency);
              return (
                <SwipeRow key={t.id} onDelete={() => onDelete(t)}>
                  <Pressable
                    style={({ pressed }) => [styles.row, i > 0 && styles.line, pressed && styles.pressed]}
                    onPress={() => onEdit(t)}
                    accessibilityRole="button"
                    accessibilityLabel={`${label}, ${amount}${t.note ? `, ${t.note}` : ''}. Edit.`}
                  >
                    <ActivityIcon name={label} color={moneyColor(label)} />
                    <View style={styles.text}>
                      <Text style={styles.name} numberOfLines={1}>
                        {label}
                      </Text>
                      {t.note ? (
                        <Text style={styles.note} numberOfLines={1}>
                          {t.note}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={[styles.amount, t.type === 'income' && styles.income]}>{amount}</Text>
                  </Pressable>
                </SwipeRow>
              );
            })}
          </View>
        </View>
      ))}
      {transactions.length > limit ? <TextButton label="Show more" onPress={() => setLimit(limit + PAGE)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 16 },
  day: { ...type.sub, fontWeight: '500', color: colors.inkSoft, marginBottom: 6, marginLeft: 4 },
  card: { backgroundColor: colors.surface, borderRadius: radius.card, paddingHorizontal: spacing.cardPadding, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingVertical: 10 },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  pressed: { opacity: 0.6 },
  text: { flex: 1 },
  name: { ...type.body, fontWeight: '600', color: colors.ink },
  note: { ...type.sub, color: colors.inkSoft, marginTop: 1 },
  amount: { ...type.body, color: colors.ink, fontVariant: ['tabular-nums'] },
  income: { fontWeight: '700' },
});
