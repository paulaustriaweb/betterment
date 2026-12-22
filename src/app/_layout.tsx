import { Stack, useRouter, type ErrorBoundaryProps } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';

import { ErrorScreen } from '@/components/ErrorScreen';
import { NightRing } from '@/components/NightRing';
import { ToastProvider } from '@/components/Toast';
import { listCategories } from '@/db/categories';
import { ALREADY_OPEN, initDb } from '@/db/init';
import { listSettings } from '@/db/settings';
import { CATEGORIES_KEY } from '@/hooks/useCategories';
import { primeQuery } from '@/hooks/useDbQuery';
import { SETTINGS_KEY } from '@/hooks/useSettings';
import { colors } from '@/lib/colors';
import { addReminderTapListener } from '@/lib/notifications';
import { setHapticsEnabled } from '@/lib/haptics';
import { registerServiceWorker } from '@/lib/serviceWorker';
import {
  hideLaunchScreen,
  markStarted,
  requestPersistentStorage,
  restartApp,
  retryWithFreshPage,
  setLaunchStatus,
} from '@/lib/webShell';

/**
 * Settings and categories are tiny and every screen reads them, so they load
 * before the first render — no flash of the default currency or a missing chip.
 */
async function startDb(): Promise<void> {
  requestPersistentStorage();
  setLaunchStatus('Opening your day…');
  await initDb();
  setLaunchStatus('Counting the hours…');
  const settings = await listSettings();
  primeQuery(SETTINGS_KEY, settings);
  setHapticsEnabled(settings.haptics !== '0');
  primeQuery(CATEGORIES_KEY, await listCategories());
}

SplashScreen.preventAutoHideAsync();
registerServiceWorker();

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <ErrorScreen error={error} retry={retry} />;
}

export default function RootLayout() {
  const router = useRouter();
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<Error | null>(null);
  const [dbAttempt, setDbAttempt] = useState(0);

  useEffect(() => {
    startDb().then(
      () => {
        markStarted();
        setDbReady(true);
      },
      (e: Error) => {
        // Usually the previous page still letting go: reload quietly and try again.
        if (e.name === ALREADY_OPEN && retryWithFreshPage()) return;
        setDbError(e);
      }
    );
  }, [dbAttempt]);

  useEffect(() => {
    if (dbReady || dbError) {
      SplashScreen.hideAsync();
      hideLaunchScreen();
    }
  }, [dbReady, dbError]);

  // Tapping the nightly reminder goes straight into filling in the day.
  useEffect(
    () => addReminderTapListener(() => router.push({ pathname: '/', params: { fill: String(Date.now()) } })),
    [router]
  );

  return (
    // Head sits outside the readiness gate so the exported HTML carries a title —
    // static rendering never gets as far as opening the database.
    <>
      <Head>
        <title>Betterment</title>
      </Head>
      {dbError ? (
        <ErrorScreen
          error={dbError}
          retry={() => {
            // On web the database worker can't reopen after a failed open; a fresh
            // page is the only real retry.
            if (restartApp()) return;
            setDbError(null);
            setDbAttempt((n) => n + 1);
          }}
        />
      ) : dbReady ? (
        <ToastProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ground } }}>
            <Stack.Screen name="(tabs)" />
          </Stack>
          <NightRing />
        </ToastProvider>
      ) : null}
    </>
  );
}
