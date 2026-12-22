import { Redirect } from 'expo-router';

// Old addresses (/log, /agenda) may still be on a home screen or in history.
export default function NotFound() {
  return <Redirect href="/" />;
}
