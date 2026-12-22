import { AccessibilityInfo } from 'react-native';

let reduced = false;
AccessibilityInfo.isReduceMotionEnabled().then(
  (on) => (reduced = on),
  () => undefined
);

/** The phone's Reduce Motion setting, as it was when the app opened. */
export function reduceMotion(): boolean {
  return reduced;
}
