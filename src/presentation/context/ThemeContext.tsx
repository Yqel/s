import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeColors {
  background: string;
  surface: string;
  primary: string;
  primaryLight: string;
  text: string;
  textSecondary: string;
  border: string;
  success: string;
  error: string;
  warning: string;
  info: string;
  overlay: string;
  card: string;
  inputBg: string;
}

const LightTheme: ThemeColors = {
  background: '#F3F4F6',
  surface: '#FFFFFF',
  primary: '#F5A623',
  primaryLight: '#FFF3E0',
  text: '#1E1E1E',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  success: '#10B981',
  error: '#EF4444',
  warning: '#F59E0B',
  info: '#3B82F6',
  overlay: 'rgba(30, 30, 30, 0.6)',
  card: '#FFFFFF',
  inputBg: '#F9FAFB'
};

const DarkTheme: ThemeColors = {
  background: '#0F0F0F',
  surface: '#1E1E1E',
  primary: '#F5A623',
  primaryLight: 'rgba(245, 166, 35, 0.15)',
  text: '#F9FAFB',
  textSecondary: '#9CA3AF',
  border: '#374151',
  success: '#34D399',
  error: '#F87171',
  warning: '#FBBF24',
  info: '#60A5FA',
  overlay: 'rgba(0, 0, 0, 0.7)',
  card: '#262626',
  inputBg: '#262626'
};

interface ThemeContextType {
  isDark: boolean;
  isDarkMode: boolean;
  colors: ThemeColors;
  paperTheme: MD3Theme;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  themeMode: ThemeMode;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const THEME_STORAGE_KEY = '@smt_theme_mode';

function isThemeMode(value: string): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    async function loadTheme() {
      try {
        const stored = await AsyncStorage.getItem(THEME_STORAGE_KEY);

        if (stored && isThemeMode(stored)) {
          setThemeModeState(stored);
        }
      } catch (error) {
        console.warn('Error loading theme:', error);
      }
    }

    loadTheme();
  }, []);

  const isDark = themeMode === 'system' ? systemColorScheme === 'dark' : themeMode === 'dark';
  const colors = isDark ? DarkTheme : LightTheme;

  const paperTheme = useMemo<MD3Theme>(() => {
    const baseTheme = isDark ? MD3DarkTheme : MD3LightTheme;

    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        primary: colors.primary,
        secondary: colors.primaryLight,
        background: colors.background,
        surface: colors.surface,
        error: colors.error,
        onBackground: colors.text,
        onSurface: colors.text
      }
    };
  }, [colors, isDark]);

  const setTheme = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);

    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch (error) {
      console.warn('Error saving theme:', error);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(isDark ? 'light' : 'dark');
  }, [isDark, setTheme]);

  useEffect(() => {
    const subscription = Appearance.addChangeListener(() => undefined);
    return () => subscription.remove();
  }, [themeMode]);

  const value = useMemo<ThemeContextType>(
    () => ({
      isDark,
      isDarkMode: isDark,
      colors,
      paperTheme,
      toggleTheme,
      setTheme,
      themeMode
    }),
    [colors, isDark, paperTheme, setTheme, themeMode, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const AppThemeProvider = ThemeProvider;

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme debe usarse dentro de ThemeProvider');
  }

  return context;
}

export const useAppTheme = useTheme;
