import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Текущее время, которое обновляется при возвращении на экран и в приложение. Вкладки не размонтируются,
 * поэтому без этого приложение, открытое с воскресенья, в понедельник показывало бы прошлую неделю.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') setNow(new Date());
      });
      return () => subscription.remove();
    }, []),
  );
  return now;
}
