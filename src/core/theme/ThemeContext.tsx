import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {Appearance, useColorScheme} from 'react-native';
import {applyPalette, darkColors, lightColors, ThemeColors} from './colors';
import {appStorage} from '@/core/storage/appStorage';

/** Resolved scheme actually painted on screen. */
export type ThemeMode = 'light' | 'dark';
/** What the user picked in Settings. */
export type ThemePreference = 'light' | 'dark' | 'system';

export interface ThemeContextValue {
  /** Resolved scheme ('light' | 'dark'). */
  mode: ThemeMode;
  /** User preference, including 'system'. */
  preference: ThemePreference;
  isDarkMode: boolean;
  colors: ThemeColors;
  toggleTheme: () => void;
  /** Force light or dark (kept for backwards compatibility). */
  setTheme: (mode: ThemeMode) => void;
  setThemePreference: (preference: ThemePreference) => void;
}

const THEME_STORAGE_KEY = 'user_theme_preference';

const initialSystemDark = Appearance.getColorScheme() === 'dark';
applyPalette(initialSystemDark);

const ThemeContext = createContext<ThemeContextValue>({
  mode: initialSystemDark ? 'dark' : 'light',
  preference: 'system',
  isDarkMode: initialSystemDark,
  colors: initialSystemDark ? darkColors : lightColors,
  toggleTheme: () => {},
  setTheme: () => {},
  setThemePreference: () => {},
});

const isPreference = (value: unknown): value is ThemePreference =>
  value === 'light' || value === 'dark' || value === 'system';

/**
 * Owns the theme preference (persisted), resolves it against the OS scheme,
 * swaps the live `colors` palette and remounts the tree on change so every
 * `createThemedStyles` sheet is rebuilt. Navigation state survives the remount
 * (see `navigationStateCache` in RootNavigator).
 */
export const ThemeProvider: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    appStorage
      .getItem(THEME_STORAGE_KEY)
      .then(saved => {
        if (isPreference(saved)) {
          setPreferenceState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const mode: ThemeMode =
    preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preference;
  const isDarkMode = mode === 'dark';

  // Swap the live palette synchronously, before children render.
  applyPalette(isDarkMode);

  const setThemePreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    appStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
  }, []);

  const setTheme = useCallback(
    (next: ThemeMode) => setThemePreference(next),
    [setThemePreference],
  );

  const toggleTheme = useCallback(
    () => setThemePreference(isDarkMode ? 'light' : 'dark'),
    [isDarkMode, setThemePreference],
  );

  const colors = isDarkMode ? darkColors : lightColors;

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      preference,
      isDarkMode,
      colors,
      toggleTheme,
      setTheme,
      setThemePreference,
    }),
    [
      mode,
      preference,
      isDarkMode,
      colors,
      toggleTheme,
      setTheme,
      setThemePreference,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>
      {/* Keyed remount: rebuilds every themed stylesheet for the new palette. */}
      <React.Fragment key={mode}>{children}</React.Fragment>
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => useContext(ThemeContext);

export default ThemeContext;
