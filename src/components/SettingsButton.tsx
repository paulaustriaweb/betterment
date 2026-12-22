import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useNow } from '@/hooks/useNow';
import { useSetting } from '@/hooks/useSettings';
import { useTrackingStart } from '@/hooks/useTimeBlocks';
import { backupDue } from '@/lib/backupDue';
import { colors } from '@/lib/colors';
import { CategoriesSheet } from './CategoriesSheet';
import { GearIcon } from './icons';
import { ReminderSheet } from './ReminderSheet';
import { SettingsSheet } from './SettingsSheet';
import { IconButton } from './ui';

/** The gear, and every sheet behind it. A dot means a backup is due. */
export function SettingsButton() {
  const now = useNow();
  const { trackingStart } = useTrackingStart();
  const [lastBackup] = useSetting('last_backup_at', '');
  const [open, setOpen] = useState<'settings' | 'activities' | 'reminder' | null>(null);
  const due = backupDue(lastBackup ? new Date(lastBackup) : null, trackingStart, now);

  return (
    <>
      <IconButton label={due ? 'Settings. A backup is due.' : 'Settings'} onPress={() => setOpen('settings')}>
        <GearIcon color={colors.ink} size={21} />
        {due ? <View style={styles.dot} /> : null}
      </IconButton>
      <SettingsSheet
        visible={open === 'settings'}
        onClose={() => setOpen(null)}
        onOpenReminder={() => setOpen('reminder')}
        onOpenCategories={() => setOpen('activities')}
      />
      <CategoriesSheet visible={open === 'activities'} onClose={() => setOpen(null)} />
      <ReminderSheet visible={open === 'reminder'} onClose={() => setOpen(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  dot: { position: 'absolute', top: 9, right: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.rose },
});
