import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors, type } from '@/lib/colors';

// Matched on the name rather than the id: categories can be renamed, and "Gym"
// must not keep a game controller.
const DRAWINGS: [RegExp, React.ReactNode][] = [
  [/\b(work|freelance|job|client)/i, <><Rect key="a" x={3} y={8} width={18} height={12} rx={2.5} /><Path key="b" d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" /></>],
  [/\b(study|school|class|thesis)/i, <><Path key="a" d="m2.5 9.5 9.5-5 9.5 5-9.5 5Z" /><Path key="b" d="M6.5 12v4.5c3 2.6 8 2.6 11 0V12" /></>],
  [/\b(read|book)/i, <Path key="a" d="M12 6.5C9.5 4.7 6.5 4.5 3.5 5v13c3-.5 6-.3 8.5 1.5 2.5-1.8 5.5-2 8.5-1.5V5c-3-.5-6-.3-8.5 1.5Zm0 0V19" />],
  [/\b(sleep|nap)/i, <Path key="a" d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />],
  [/\b(gam)/i, <><Rect key="a" x={2.5} y={7} width={19} height={11} rx={5.5} /><Path key="b" d="M8 10.5v4M6 12.5h4M15.5 11.5h.01M17.5 13.8h.01" /></>],
  [/\b(scroll|phone|social)/i, <><Rect key="a" x={6.5} y={2.5} width={11} height={19} rx={3} /><Path key="b" d="M10.5 18h3" /></>],
  [/\b(watch|video|tv|movie)/i, <><Rect key="a" x={3} y={5} width={18} height={14} rx={3} /><Path key="b" d="m10.5 9.3 4.3 2.7-4.3 2.7Z" /></>],
  [/\b(gym|workout|exercise|run)/i, <Path key="a" d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12" />],
  [/\b(food|eat|meal|cook)/i, <Path key="a" d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2.5 1.5-3.5 4.5-3.5 9H17" />],
  [/^other/i, <><Circle key="a" cx={6} cy={12} r={1} /><Circle key="b" cx={12} cy={12} r={1} /><Circle key="c" cx={18} cy={12} r={1} /></>],
];

/** White on the darker activity colours, ink on the light ones, so the drawing stays readable. */
function markOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 155 ? colors.ink : colors.surface;
}

/** The coloured tile that stands for an activity everywhere it appears. */
export function ActivityIcon({ name, color, size = 38 }: { name: string; color: string; size?: number }) {
  const drawing = DRAWINGS.find(([pattern]) => pattern.test(name))?.[1];
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.29, backgroundColor: color }]}>
      {drawing ? (
        <Svg
          width={size * 0.55}
          height={size * 0.55}
          viewBox="0 0 24 24"
          stroke={markOn(color)}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          {drawing}
        </Svg>
      ) : (
        <Text style={[styles.initial, { fontSize: size * 0.45, color: markOn(color) }]}>{name.trim().charAt(0).toUpperCase()}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
  initial: { ...type.heading },
});
