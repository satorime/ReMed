// ============================================================
// Theme Context
// Manages accessibility settings: High Contrast, Large Text
// ============================================================

import React, { createContext, useContext, useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Theme } from '../types';
import { Colors } from '../constants/colors';
import { FontSize, FontSizeLarge } from '../constants/typography';

const THEME_STORAGE_KEY = '@medicare_theme_settings';

// ─── Default Theme ────────────────────────────────────────────

const buildTheme = (isHighContrast: boolean, isLargeText: boolean): Theme => {
  const fonts = isLargeText ? FontSizeLarge : FontSize;

  return {
    colors: {
      primary: isHighContrast ? Colors.highContrast.primary : Colors.primary,
      primaryLight: Colors.primaryLight,
      primaryDark: Colors.primaryDark,
      secondary: Colors.secondary,
      secondaryLight: Colors.secondaryLight,
      background: isHighContrast ? Colors.highContrast.background : Colors.background,
      surface: Colors.surface,
      text: isHighContrast ? Colors.highContrast.text : Colors.textPrimary,
      textSecondary: isHighContrast ? Colors.textBody : Colors.textSecondary,
      textMuted: Colors.textMuted,
      border: isHighContrast ? Colors.highContrast.border : Colors.border,
      error: Colors.error,
      warning: Colors.warning,
      success: Colors.success,
      white: Colors.white,
    },
    fontSizes: {
      xs: fonts.xs,
      sm: fonts.sm,
      md: fonts.md,
      lg: fonts.lg,
      xl: fonts.xl,
      xxl: fonts.xxl,
      xxxl: fonts.xxxl,
    },
    spacing: {
      xs: 4,
      sm: 8,
      md: 16,
      lg: 24,
      xl: 32,
      xxl: 48,
    },
    borderRadius: {
      sm: 6,
      md: 12,
      lg: 16,
      xl: 24,
      full: 9999,
    },
    isHighContrast,
    isLargeText,
  };
};

// ─── Context Interface ────────────────────────────────────────

interface ThemeContextType {
  theme: Theme;
  isHighContrast: boolean;
  isLargeText: boolean;
  toggleHighContrast: () => void;
  toggleLargeText: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isHighContrast, setIsHighContrast] = useState(false);
  const [isLargeText, setIsLargeText] = useState(false);

  // Load saved preferences on mount
  useEffect(() => {
    loadThemeSettings();
  }, []);

  const loadThemeSettings = async () => {
    try {
      const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (saved) {
        const { highContrast, largeText } = JSON.parse(saved);
        setIsHighContrast(highContrast ?? false);
        setIsLargeText(largeText ?? false);
      }
    } catch (error) {
      console.error('Error loading theme settings:', error);
    }
  };

  const saveThemeSettings = async (highContrast: boolean, largeText: boolean) => {
    try {
      await AsyncStorage.setItem(
        THEME_STORAGE_KEY,
        JSON.stringify({ highContrast, largeText })
      );
    } catch (error) {
      console.error('Error saving theme settings:', error);
    }
  };

  const toggleHighContrast = () => {
    const newValue = !isHighContrast;
    setIsHighContrast(newValue);
    saveThemeSettings(newValue, isLargeText);
  };

  const toggleLargeText = () => {
    const newValue = !isLargeText;
    setIsLargeText(newValue);
    saveThemeSettings(isHighContrast, newValue);
  };

  const theme = buildTheme(isHighContrast, isLargeText);

  return (
    <ThemeContext.Provider
      value={{ theme, isHighContrast, isLargeText, toggleHighContrast, toggleLargeText }}
    >
      <View
        style={[
          themeStyles.root,
          isHighContrast && { backgroundColor: Colors.highContrast.background },
        ]}
      >
        {children}
      </View>
    </ThemeContext.Provider>
  );
};

const themeStyles = StyleSheet.create({
  root: { flex: 1 },
});

// ─── Hook ─────────────────────────────────────────────────────

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
