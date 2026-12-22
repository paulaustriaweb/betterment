import { addDays } from 'date-fns/addDays';
import { addHours } from 'date-fns/addHours';
import { differenceInMinutes } from 'date-fns/differenceInMinutes';
import { format } from 'date-fns/format';
import { isSameDay } from 'date-fns/isSameDay';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { TimeBlockInput } from '@/db/timeBlocks';
import { useSubmitGuard } from '@/hooks/useSubmitGuard';
import { colors, type } from '@/lib/colors';
import * as haptics from '@/lib/haptics';
import { needsNote, recentNotes } from '@/lib/otherNotes';
import { detectOverlap, formatDuration, formatSpan, type Stretch } from '@/lib/time';
import { clockAfter, clockNear } from '@/lib/timeInput';
import type { Category, TimeBlock } from '@/lib/types';
import { ActivityGrid } from './ActivityGrid';
import { Banner } from './Banner';
import { NoteField } from './NoteField';
import { TimeField } from './TimeField';
import { PrimaryButton, Sheet, TextButton } from './ui';

const DAY = 24 * 60;

/** A new entry with a suggested span, or an existing one to change. */
export interface EntryTarget {
  span: Stretch;
  block: TimeBlock | null;
}

interface Props {
  /** Null while closed. */
  target: EntryTarget | null;
  categories: Category[];
  /** Entries around it, to warn about overlaps. */
  nearby: TimeBlock[];
  /** The last few weeks, for notes written on Other before. */
  recent: TimeBlock[];
  onClose: () => void;
  /** Rejects on a failed write; the sheet stays open and says so. */
  onSave: (input: TimeBlockInput, id?: number) => Promise<void>;
  onDelete: (block: TimeBlock) => void;
}

/** One entry by hand. Start and end are absolute moments, so crossing midnight is safe. */
export function EntrySheet({ target, categories, nearby, recent, onClose, onSave, onDelete }: Props) {
  const [from, setFrom] = useState(() => new Date());
  const [to, setTo] = useState(() => new Date());
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const submit = useSubmitGuard();

  // Loaded when it opens, during render rather than in an effect. Closing keeps the
  // values so nothing blanks while the sheet slides away.
  const [opened, setOpened] = useState<EntryTarget | null>(null);
  const [editing, setEditing] = useState<TimeBlock | null>(null);
  if (target !== opened) {
    setOpened(target);
    if (target) {
      setEditing(target.block);
      setFrom(target.span.start);
      setTo(target.span.end);
      setCategoryId(target.block?.categoryId ?? null);
      setNote(target.block?.note ?? '');
      setNotice(null);
    }
  }

  const minutes = differenceInMinutes(to, from);
  const category = categories.find((c) => c.id === categoryId);
  const asks = needsNote(category);
  const overlap = detectOverlap(nearby, from, to, editing?.id);
  const overlapName = categories.find((c) => c.id === overlap?.categoryId)?.name ?? 'another entry';

  function moveStart(next: Date) {
    // Keep the end if it still makes sense, otherwise keep the length.
    const keep = to > next && differenceInMinutes(to, next) <= DAY;
    if (!keep) setTo(new Date(next.getTime() + Math.max(5, minutes) * 60_000));
    setFrom(next);
    setNotice(null);
  }

  function flipEnd() {
    let next = addHours(to, to.getHours() < 12 ? 12 : -12);
    if (next <= from) next = addDays(next, 1);
    if (differenceInMinutes(next, from) > DAY) next = addDays(next, -1);
    setTo(next);
  }

  function save() {
    if (categoryId === null) return;
    if (minutes < 1 || minutes > DAY) {
      setNotice('The end has to be after the start, and within a day of it.');
      return;
    }
    const input: TimeBlockInput = {
      startTime: from.toISOString(),
      endTime: to.toISOString(),
      categoryId,
      note: note.trim() || null,
    };
    const id = editing?.id;
    submit(async () => {
      try {
        await onSave(input, id);
        onClose();
      } catch (error) {
        console.error('entry save failed', error);
        setNotice("Couldn't save that — try again.");
      }
    });
  }

  return (
    <Sheet
      visible={target !== null}
      title={editing ? 'Edit entry' : 'Add an entry'}
      subtitle={format(from, 'EEEE, MMMM d')}
      onClose={onClose}
      footer={
        <>
          <PrimaryButton
            label={categoryId === null ? 'Pick an activity' : `Save ${formatDuration(Math.max(0, minutes))}`}
            onPress={save}
            disabled={categoryId === null}
          />
          {editing ? <TextButton label="Delete entry" danger onPress={() => onDelete(editing)} /> : null}
        </>
      }
    >
      <ActivityGrid
        categories={categories}
        selected={categoryId}
        onPick={(c) => {
          haptics.tick();
          setCategoryId(c.id);
        }}
      />

      <View style={styles.times}>
        <TimeField
          label="From"
          value={from}
          onCommit={(clock) => moveStart(clockNear(clock, from))}
          onFlip={() => moveStart(addHours(from, from.getHours() < 12 ? 12 : -12))}
        />
        <TimeField
          label="To"
          value={to}
          hint={isSameDay(from, to) ? undefined : format(to, 'EEEE')}
          onCommit={(clock) => {
            setTo(clockAfter(clock, from));
            setNotice(null);
          }}
          onFlip={flipEnd}
        />
      </View>

      {overlap ? (
        <Text style={styles.overlap}>
          Overlaps {overlapName}, {formatSpan(new Date(overlap.startTime), new Date(overlap.endTime))}. You can still
          save it.
        </Text>
      ) : null}

      <View style={styles.note}>
        <NoteField
          value={note}
          onChange={setNote}
          placeholder={asks ? 'What was it?' : 'Add a note'}
          suggestions={asks && category ? recentNotes(recent, category.id) : []}
        />
      </View>

      {notice ? (
        <View style={styles.notice}>
          <Banner message={notice} />
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  times: { flexDirection: 'row', gap: 10, marginTop: 14 },
  overlap: { ...type.sub, color: colors.roseDeep, marginTop: 10, lineHeight: 20 },
  note: { marginTop: 10 },
  notice: { marginTop: 12 },
});
