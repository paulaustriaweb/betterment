import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, spacing, type } from '@/lib/colors';
import { useCountedSheet } from '@/lib/openSheets';
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon, MinusIcon, PlusIcon } from './icons';

/** Every tab: a title, content that scrolls, and at most one action pinned below it. */
export function Screen({
  title,
  subtitle,
  onTitlePress,
  titleHint,
  right,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  onTitlePress?: () => void;
  titleHint?: string;
  right?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  // Zero where the view already starts below the status bar.
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top + 8, 20) }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Pressable
            style={styles.headerText}
            onPress={onTitlePress}
            disabled={!onTitlePress}
            accessibilityRole={onTitlePress ? 'button' : 'header'}
            accessibilityHint={titleHint}
          >
            <Text style={styles.title}>{title}</Text>
            <View style={styles.subtitleRow}>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
              {onTitlePress ? <ChevronDownIcon color={colors.inkSoft} size={15} /> : null}
            </View>
          </Pressable>
          {right}
        </View>
        {children}
      </ScrollView>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {children}
      </Text>
      {right}
    </View>
  );
}

export interface SegmentOption {
  key: string;
  label: string;
}

export function Segmented({
  options,
  value,
  onChange,
}: {
  options: SegmentOption[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.label}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Week/Month or Month/Year, and arrows to step back through them. */
export function PeriodBar({
  options,
  value,
  onChange,
  label,
  onStep,
  canGoForward,
}: {
  options: SegmentOption[];
  value: string;
  onChange: (key: string) => void;
  label: string;
  onStep: (direction: -1 | 1) => void;
  canGoForward: boolean;
}) {
  return (
    <View style={styles.period}>
      <Segmented options={options} value={value} onChange={onChange} />
      <View style={styles.periodNav}>
        <IconButton label="Earlier" onPress={() => onStep(-1)}>
          <ChevronLeftIcon color={colors.ink} />
        </IconButton>
        <Text style={styles.periodLabel}>{label}</Text>
        <IconButton label="Later" onPress={() => onStep(1)} disabled={!canGoForward}>
          <ChevronRightIcon color={colors.ink} />
        </IconButton>
      </View>
    </View>
  );
}

export function IconButton({
  label,
  onPress,
  disabled = false,
  children,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed, disabled && styles.disabled]}
    >
      {children}
    </Pressable>
  );
}

/** One line in a card: what it is on the left, its value or a chevron on the right. */
export function Row({
  icon,
  title,
  hint,
  value,
  danger = false,
  first = false,
  onPress,
}: {
  icon?: ReactNode;
  title: string;
  hint?: string;
  value?: string;
  danger?: boolean;
  /** No divider above it. */
  first?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, !first && styles.rowLine, pressed && styles.pressed]}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={[title, value, hint].filter(Boolean).join('. ')}
    >
      {icon}
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, danger && { color: colors.danger }]}>{title}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      {onPress ? <ChevronRightIcon color={colors.inkFaint} size={15} /> : null}
    </Pressable>
  );
}

// Web only, and not in React Native's types: without it the thumb turns teal when on.
const WEB_THUMB = { activeThumbColor: colors.surface };

export function Toggle({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Switch
      {...WEB_THUMB}
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      trackColor={{ true: colors.rose, false: colors.gap }}
      thumbColor={colors.surface}
      accessibilityLabel={label}
    />
  );
}

export function Stepper({
  direction,
  onPress,
  label,
}: {
  direction: 'up' | 'down';
  onPress: () => void;
  /** What this steps — a plus sign on its own tells a screen reader nothing. */
  label: string;
}) {
  const Icon = direction === 'up' ? PlusIcon : MinusIcon;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.stepper, pressed && styles.pressed]}
    >
      <Icon color={colors.ink} size={16} />
    </Pressable>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.primary,
        pressed && { backgroundColor: colors.roseDeep },
        disabled && styles.primaryDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      {icon}
      <Text style={[styles.primaryLabel, disabled && { color: colors.inkSoft }]}>{label}</Text>
    </Pressable>
  );
}

export function TextButton({
  label,
  onPress,
  danger = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.textButton, pressed && styles.pressed, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={[styles.textButtonLabel, danger && { color: colors.danger }]}>{label}</Text>
    </Pressable>
  );
}

/** Bottom sheet for one self-contained task. The footer stays put while the rest scrolls. */
export function Sheet({
  visible,
  title,
  subtitle,
  onClose,
  footer,
  counted = true,
  children,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: ReactNode;
  /** False only for the nightly ring, which waits for every other sheet. */
  counted?: boolean;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  useCountedSheet(counted && visible);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <KeyboardAvoidingView
        style={styles.sheetWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        pointerEvents="box-none"
      >
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.sheetHeader}>
            <View style={styles.rowText}>
              <Text style={styles.sheetTitle} accessibilityRole="header">
                {title}
              </Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            <Pressable
              style={({ pressed }) => [styles.sheetClose, pressed && styles.pressed]}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={`Close ${title}`}
              hitSlop={6}
            >
              <CloseIcon color={colors.inkSoft} />
            </Pressable>
          </View>
          <ScrollView
            style={styles.sheetScroll}
            contentContainerStyle={styles.sheetContent}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ground },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.gutter, paddingBottom: 24 },
  action: { paddingHorizontal: spacing.gutter, paddingTop: 8, paddingBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  headerText: { flex: 1 },
  title: { ...type.title, color: colors.ink },
  subtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  subtitle: { ...type.sub, color: colors.inkSoft, marginTop: 2 },

  card: { backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.cardPadding },
  section: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.sectionGap,
    marginBottom: 10,
  },
  sectionTitle: { ...type.heading, color: colors.ink },

  segmented: { flexDirection: 'row', backgroundColor: '#E9E3E5', borderRadius: radius.control, padding: 3 },
  segment: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 10, paddingHorizontal: 6 },
  segmentActive: { backgroundColor: colors.surface },
  segmentLabel: { ...type.sub, fontWeight: '500', color: colors.inkSoft },
  segmentLabelActive: { fontWeight: '600', color: colors.ink },

  period: { gap: 6, marginBottom: 10 },
  periodNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  periodLabel: { ...type.body, fontWeight: '600', color: colors.ink },
  iconButton: {
    width: spacing.touchTarget,
    height: spacing.touchTarget,
    borderRadius: spacing.touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10 },
  rowLine: { borderTopWidth: 1, borderTopColor: colors.line },
  rowText: { flex: 1 },
  rowTitle: { ...type.body, color: colors.ink },
  rowHint: { ...type.sub, color: colors.inkSoft, marginTop: 1 },
  rowValue: { ...type.sub, color: colors.inkSoft, fontVariant: ['tabular-nums'] },

  stepper: {
    width: spacing.touchTarget,
    height: spacing.touchTarget,
    borderRadius: spacing.touchTarget / 2,
    backgroundColor: colors.well,
    alignItems: 'center',
    justifyContent: 'center',
  },

  primary: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.rose,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  primaryDisabled: { backgroundColor: '#E9E3E5' },
  primaryLabel: { ...type.body, fontWeight: '600', color: colors.surface },
  textButton: { minHeight: spacing.touchTarget, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  textButtonLabel: { ...type.sub, fontWeight: '600', color: colors.roseDeep },

  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.3 },

  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(33,26,29,0.42)' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', paddingTop: 48 },
  sheet: {
    flexShrink: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingTop: 18,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: spacing.gutter, paddingBottom: 14 },
  sheetTitle: { ...type.heading, fontSize: 22, color: colors.ink },
  sheetClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.well,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetScroll: { flexGrow: 0, flexShrink: 1 },
  sheetContent: { paddingHorizontal: spacing.gutter, paddingBottom: 8 },
  sheetFooter: { paddingHorizontal: spacing.gutter, paddingTop: 10 },
});
