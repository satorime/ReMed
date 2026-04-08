// ============================================================
// MD3 Top App Bar
// Flat surface (no gradient) — MD3 uses tonal surface + shadow
// for elevation, NOT gradient fills.
// Supports: CenterAligned · Small variants
// ============================================================

import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AppText from './AppText';

interface HeaderAction {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  badge?: number;
  label?: string;
}

interface HeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actions?: HeaderAction[];
  /** gradient: ignored in MD3 — kept for backward compat, has no effect */
  gradient?: boolean;
  backgroundColor?: string;
  textColor?: string;
  transparent?: boolean;
  /** MD3 variant: center-aligned (default) or small */
  variant?: 'center' | 'small';
  elevated?: boolean;
}

const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  onBack,
  actions = [],
  backgroundColor = Colors.surface,
  textColor = Colors.onSurface,
  transparent = false,
  variant = 'center',
  elevated = true,
}) => {
  const insets = useSafeAreaInsets();
  const paddingTop = insets.top + (Platform.OS === 'android' ? 4 : 0);

  const bg = transparent ? 'transparent' : backgroundColor;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: bg, paddingTop },
        elevated && !transparent && styles.elevated,
      ]}
    >
      <StatusBar
        barStyle={transparent || backgroundColor === Colors.primary ? 'light-content' : 'dark-content'}
        backgroundColor={bg}
      />
      <View style={styles.bar}>
        {/* Leading — back button */}
        <View style={styles.leading}>
          {onBack ? (
            <TouchableOpacity
              onPress={onBack}
              style={styles.iconBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="arrow-back" size={24} color={textColor} />
            </TouchableOpacity>
          ) : (
            <View style={styles.leadingPlaceholder} />
          )}
        </View>

        {/* Headline */}
        <View style={[styles.headline, variant === 'small' && styles.headlineSmall]}>
          <AppText
            style={[
              styles.title,
              { color: textColor },
              variant === 'small' && styles.titleSmall,
            ]}
            numberOfLines={1}
          >
            {title}
          </AppText>
          {subtitle && (
            <AppText style={[styles.subtitle, { color: textColor + 'AA' }]} numberOfLines={1}>
              {subtitle}
            </AppText>
          )}
        </View>

        {/* Trailing — action icons */}
        <View style={styles.trailing}>
          {actions.slice(0, 3).map((action, i) => (
            <TouchableOpacity
              key={i}
              onPress={action.onPress}
              style={styles.iconBtn}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              accessibilityLabel={action.label}
            >
              <Ionicons name={action.icon} size={24} color={textColor} />
              {action.badge !== undefined && action.badge > 0 && (
                <View style={styles.badge}>
                  <AppText style={styles.badgeText}>
                    {action.badge > 9 ? '9+' : action.badge}
                  </AppText>
                </View>
              )}
            </TouchableOpacity>
          ))}
          {/* Placeholder to maintain symmetry when no actions */}
          {actions.length === 0 && onBack && <View style={styles.trailingPlaceholder} />}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    zIndex: 10,
  },
  elevated: {
    // MD3 top app bar elevation: subtle shadow + surface tint
    ...Platform.select({
      android: { elevation: 2 },
      ios: {
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.8,
        shadowRadius: 3,
      },
    }),
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,                 // MD3 top app bar height
    paddingHorizontal: 4,
  },
  leading: {
    width: 48,
    alignItems: 'flex-start',
    paddingLeft: 4,
  },
  leadingPlaceholder: {
    width: 40,
  },
  headline: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  headlineSmall: {
    alignItems: 'flex-start',
    paddingLeft: 0,
  },
  title: {
    ...TypeScale.titleLarge,
    color: Colors.onSurface,
  },
  titleSmall: {
    ...TypeScale.headlineSmall,
  },
  subtitle: {
    ...TypeScale.labelMedium,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },
  trailing: {
    width: 48,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingRight: 4,
    gap: 0,
    // If multiple actions, expand width
    minWidth: 48,
  },
  trailingPlaceholder: {
    width: 40,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: Colors.error,
    borderRadius: 999,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: Colors.onError,
    fontSize: 9,
    fontWeight: '700',
  },
});

export default Header;
