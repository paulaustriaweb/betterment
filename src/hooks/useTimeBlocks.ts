import { useCallback, useMemo } from 'react';

import {
  deleteTimeBlock,
  getFirstStart,
  insertTimeBlock,
  listTimeBlocksForRange,
  updateTimeBlock,
  type TimeBlockInput,
} from '@/db/timeBlocks';
import type { TimeBlock } from '@/lib/types';
import { useWrite, type Table } from './tableVersions';
import { useDbQuery } from './useDbQuery';

const NONE: TimeBlock[] = [];
const TIME: Table[] = ['time'];

export function useTimeBlockEdits() {
  const write = useWrite(TIME);
  const add = useCallback((input: TimeBlockInput) => write(() => insertTimeBlock(input)), [write]);
  const update = useCallback(
    (id: number, input: TimeBlockInput) => write(() => updateTimeBlock(id, input)),
    [write]
  );
  const remove = useCallback((id: number) => write(() => deleteTimeBlock(id)), [write]);
  return { add, update, remove };
}

export function useTimeBlocksForRange(rangeStart: Date, rangeEnd: Date) {
  const startIso = rangeStart.toISOString();
  const endIso = rangeEnd.toISOString();
  const read = useCallback(() => listTimeBlocksForRange(startIso, endIso), [startIso, endIso]);
  const { data, current, loaded } = useDbQuery(`range:${startIso}:${endIso}`, TIME, read, NONE);
  return { blocks: data, ready: current, loaded };
}

/**
 * When tracking began: the first entry's start. Days before it aren't "not logged" —
 * the app didn't exist for you yet. Null until the first entry is saved.
 */
export function useTrackingStart(): { trackingStart: Date | null; loaded: boolean } {
  const { data: iso, loaded } = useDbQuery<string | null>('firstStart', TIME, getFirstStart, null);
  const trackingStart = useMemo(() => (iso ? new Date(iso) : null), [iso]);
  return { trackingStart, loaded };
}
