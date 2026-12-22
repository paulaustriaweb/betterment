import { Platform, type TextStyle } from 'react-native';

// Design tokens. Neutral surfaces, one rose for actions, and activity colours that
// only ever mean an activity. See CLAUDE.md §3.
export const colors = {
  ground: '#F6F3F4',
  surface: '#FFFFFF',
  /** Fields, segmented controls and quiet buttons sitting on a white card. */
  well: '#F1ECEE',
  ink: '#211A1D',
  inkSoft: '#6A5F64',
  /** Icons and disabled marks only — too light for text. */
  inkFaint: '#A1969A',
  line: '#EBE5E7',
  rose: '#C43C6E',
  roseDeep: '#9E2A55',
  roseTint: '#FBE9F0',
  /** Unlogged time on bars. */
  gap: '#DDD5D8',
  danger: '#B3261E',
} as const;

/**
 * Chosen by search so every pair stays apart, colour-blind eyes included (worst pair
 * ΔE 9.6). The previous set had Sleep and Work all but identical. Always shown
 * next to the activity's name.
 */
export const categoryColors = {
  work: '#2282FB',
  study: '#C292EF',
  reading: '#2F601F',
  sleep: '#344F8F',
  gaming: '#D8A02C',
  scrolling: '#3FB8A4',
  watching: '#B6615B',
  other: '#8C8488',
} as const;

// Phones and backups from before the redesign store the old hexes.
const REPLACED: Record<string, string> = {
  '#5271C4': categoryColors.work,
  '#8663C4': categoryColors.study,
  '#4E9B77': categoryColors.reading,
  '#5E6BA8': categoryColors.sleep,
  '#CE9440': categoryColors.gaming,
  '#4C9A96': categoryColors.scrolling,
  '#C97361': categoryColors.watching,
  '#93858A': categoryColors.other,
};

/** The colour to show for a stored category colour. */
export function currentColor(stored: string): string {
  return REPLACED[stored] ?? stored;
}

export const radius = {
  bar: 4,
  control: 12,
  card: 18,
  sheet: 24,
} as const;

export const spacing = {
  gutter: 18,
  cardGap: 12,
  sectionGap: 26,
  cardPadding: 16,
  touchTarget: 44,
} as const;

// The phone's own typeface: nothing to download, and it has every currency sign.
// Titles and figures use its rounded cut, which only Apple browsers have.
const rounded = Platform.select({
  web: 'ui-rounded, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  default: undefined,
});

// Six sizes. Body matches iOS; nothing goes below caption.
export const type: Record<'display' | 'title' | 'heading' | 'body' | 'sub' | 'caption', TextStyle> = {
  display: { fontFamily: rounded, fontSize: 34, fontWeight: '700', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  title: { fontFamily: rounded, fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  heading: { fontFamily: rounded, fontSize: 19, fontWeight: '700', letterSpacing: -0.2 },
  body: { fontSize: 16.5, fontWeight: '500' },
  sub: { fontSize: 14, fontWeight: '400' },
  caption: { fontSize: 12.5, fontWeight: '500' },
};

// Reduce Motion collapses these; see the components that animate.
export const motion = {
  quick: 160,
  base: 240,
  sheet: 320,
} as const;
