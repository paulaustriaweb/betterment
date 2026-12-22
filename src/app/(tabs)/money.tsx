import { addDays } from 'date-fns/addDays';
import { addMonths } from 'date-fns/addMonths';
import { addYears } from 'date-fns/addYears';
import { eachDayOfInterval } from 'date-fns/eachDayOfInterval';
import { eachMonthOfInterval } from 'date-fns/eachMonthOfInterval';
import { format } from 'date-fns/format';
import { startOfMonth } from 'date-fns/startOfMonth';
import { startOfYear } from 'date-fns/startOfYear';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AddTransactionSheet } from '@/components/AddTransactionSheet';
import { useToast } from '@/components/Toast';
import { TransactionList } from '@/components/TransactionList';
import { TrendChart } from '@/components/TrendChart';
import { Card, PeriodBar, PrimaryButton, Screen, SectionTitle } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { useSetting } from '@/hooks/useSettings';
import { useTransactionsForRange } from '@/hooks/useTransactions';
import { colors, type } from '@/lib/colors';
import { formatCurrency, formatSigned } from '@/lib/currency';
import { fitFontSize } from '@/lib/fit';
import { cumulative, netOf, sumByType, transactionLabel, withinRange } from '@/lib/money';
import type { Transaction } from '@/lib/types';

const PERIODS = [
  { key: 'month', label: 'Month' },
  { key: 'year', label: 'Year' },
];

/** What's left of the month, and right under it every transaction that got it there. */
export default function MoneyScreen() {
  const now = useNow();
  const toast = useToast();
  const [currency] = useSetting('currency', 'PHP');
  const [weekStart] = useSetting('week_starts_on', '0');
  const [period, setPeriod] = useState('month');
  const [offset, setOffset] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  // The id, not the row: holding the object would hand the edit sheet a snapshot
  // taken before the last save.
  const [editingId, setEditingId] = useState<number | null>(null);

  const year = period === 'year';
  const { start, end } = useMemo(() => {
    const step = year ? addYears : addMonths;
    const first = step(year ? startOfYear(now) : startOfMonth(now), offset);
    return { start: first, end: step(first, 1) };
  }, [year, offset, now]);
  const { transactions, loaded, add, update, remove } = useTransactionsForRange(start, end);

  // Running balance: a point per day, or per month for a year, drawn only up to now.
  const trend = useMemo(() => {
    const span = { start, end: addDays(end, -1) };
    const buckets = year ? eachMonthOfInterval(span) : eachDayOfInterval(span);
    const nets = buckets.map((b) => netOf(withinRange(transactions, b, year ? addMonths(b, 1) : addDays(b, 1))));
    return {
      values: cumulative(nets).slice(0, buckets.filter((b) => b <= now).length),
      labels: buckets.map((b) => format(b, year ? 'MMM' : 'MMM d')),
      slots: buckets.length,
    };
  }, [transactions, start, end, year, now]);

  // Hold the figures back until the first read lands, rather than flash ₱0.
  if (!loaded) return <View style={styles.blank} />;

  const spent = sumByType(transactions, 'expense');
  const earned = sumByType(transactions, 'income');
  const left = earned - spent;
  const headline = formatCurrency(Math.abs(left), currency);

  function open(id: number | null) {
    setEditingId(id);
    setSheetOpen(true);
  }

  async function deleteTransaction(gone: Transaction) {
    try {
      await remove(gone.id);
      setSheetOpen(false);
      toast(`Deleted ${transactionLabel(gone)}.`, {
        icon: 'removed',
        action: {
          label: 'Undo',
          onPress: () =>
            add({
              type: gone.type,
              amount: gone.amount,
              category: gone.category,
              source: gone.source,
              note: gone.note,
              date: gone.date,
            }),
        },
      });
    } catch (error) {
      console.error('transaction delete failed', error);
      toast("Couldn't delete that — try again.", { tone: 'danger' });
    }
  }

  return (
    <View style={styles.blank}>
      <Screen title="Money" action={<PrimaryButton label="Add a transaction" onPress={() => open(null)} />}>
        <PeriodBar
          options={PERIODS}
          value={period}
          onChange={(p) => {
            setPeriod(p);
            setOffset(0);
          }}
          label={format(start, year ? 'yyyy' : 'MMMM yyyy')}
          onStep={(d) => setOffset(offset + d)}
          canGoForward={offset < 0}
        />

        <Card>
          <Text style={[styles.big, { fontSize: fitFontSize(headline, 34, 12) }]} numberOfLines={1}>
            {headline}
            <Text style={styles.bigWord}>{left < 0 ? ' overspent' : ' left'}</Text>
          </Text>
          <View style={styles.flows}>
            <Flow label="In" value={formatCurrency(earned, currency)} />
            <Flow label="Out" value={formatCurrency(spent, currency)} />
          </View>
          {transactions.length > 0 && trend.values.length > 1 ? (
            <TrendChart
              values={trend.values}
              slots={trend.slots}
              labels={trend.labels}
              format={(v) => formatSigned(v, currency)}
            />
          ) : null}
        </Card>

        <SectionTitle>Transactions</SectionTitle>
        {transactions.length === 0 ? (
          <Card>
            <Text style={styles.empty}>
              Nothing here for {format(start, year ? 'yyyy' : 'MMMM')} yet. Add what came in first, then each thing you
              spend shows how much is left.
            </Text>
          </Card>
        ) : (
          <TransactionList
            key={`${period}${offset}`}
            transactions={transactions}
            currency={currency}
            now={now}
            onEdit={(t) => open(t.id)}
            onDelete={deleteTransaction}
          />
        )}
      </Screen>

      <AddTransactionSheet
        visible={sheetOpen}
        currency={currency}
        editing={transactions.find((t) => t.id === editingId) ?? null}
        weekStartsOn={weekStart === '1' ? 1 : 0}
        onClose={() => setSheetOpen(false)}
        onDelete={deleteTransaction}
        onSubmit={async (input, id) => {
          if (id) {
            await update(id, input);
            toast('Transaction updated.');
          } else {
            await add(input);
            toast(`Added ${formatCurrency(input.amount, currency)}.`);
          }
        }}
      />
    </View>
  );
}

function Flow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.flow}>
      <Text style={styles.flowLabel}>{label}</Text>
      <Text style={styles.flowValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  blank: { flex: 1, backgroundColor: colors.ground },
  big: { ...type.display, color: colors.ink },
  bigWord: { ...type.body, fontWeight: '400', letterSpacing: 0, color: colors.inkSoft },
  flows: { flexDirection: 'row', gap: 28, marginTop: 6, marginBottom: 14 },
  flow: { flexDirection: 'row', gap: 6 },
  flowLabel: { ...type.sub, color: colors.inkSoft },
  flowValue: { ...type.sub, fontWeight: '600', color: colors.ink, fontVariant: ['tabular-nums'] },
  empty: { ...type.sub, color: colors.inkSoft, lineHeight: 21 },
});
