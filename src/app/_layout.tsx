import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useStrings } from '@/i18n';
import { configureReminders, useReminderNavigation } from '@/lib/reminders';
import { AppStoreProvider, useAppStore } from '@/store/AppStore';
import { AuthProvider } from '@/store/Auth';
import { SettingsProvider, useSettings } from '@/store/Settings';
import { useTheme } from '@/theme/useTheme';

/** Экран, открытый по ссылке (greenroute://tasks, перезагрузка страницы), лежит поверх вкладок — с него можно вернуться */
export const unstable_settings = { anchor: '(tabs)' };

// Сплэш держим, пока не прочитаны сохранённые настройки и данные
SplashScreen.preventAutoHideAsync().catch(() => {});
// Напоминания о задачах показываются и при открытом приложении
configureReminders();

export default function RootLayout() {
  return (
    <SettingsProvider>
      <AppStoreProvider>
        {/* Вход нужен только профилю: остальные вкладки не ждут проверки входа */}
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </AppStoreProvider>
    </SettingsProvider>
  );
}

function RootNavigator() {
  const t = useTheme();
  const { hydrated: settingsHydrated, fontScale } = useSettings();
  const { hydrated: storeHydrated } = useAppStore();
  const s = useStrings();
  // Ждём сохранённые настройки и данные: иначе при запуске мигают тема устройства и цели по умолчанию
  const hydrated = settingsHydrated && storeHydrated;

  useEffect(() => {
    if (hydrated) SplashScreen.hide();
  }, [hydrated]);
  // Нажатие на напоминание открывает «Учебные задачи», когда навигация уже показана
  useReminderNavigation(hydrated);

  if (!hydrated) return null;

  const base = t.dark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: { ...base.colors, primary: t.primary, background: t.background, card: t.card, text: t.text, border: t.border },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.background },
          headerTintColor: t.text,
          headerTitleStyle: { fontSize: 17 * fontScale },
          headerShadowVisible: false,
          headerBackTitle: s.common.back,
          contentStyle: { backgroundColor: t.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="challenges" options={{ title: s.challenges.title }} />
        <Stack.Screen name="challenge/[id]" options={{ title: s.challenge.screenTitle }} />
        <Stack.Screen name="news/[id]" options={{ title: s.news.detailsTitle }} />
        <Stack.Screen name="favorites" options={{ title: s.favorites.title }} />
        <Stack.Screen name="tasks" options={{ title: s.tasks.title }} />
        <Stack.Screen name="new-task" options={{ title: s.taskForm.screenTitle }} />
        <Stack.Screen name="new-event" options={{ title: s.eventForm.screenTitle }} />
        <Stack.Screen name="trip-result" options={{ presentation: 'modal', headerShown: false }} />
      </Stack>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}
