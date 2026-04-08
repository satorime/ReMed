// ============================================================
// MD3 Loading Spinner
// Uses tonal surface container card, no harsh white boxes
// ============================================================

import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AppText from './AppText';

interface LoadingSpinnerProps {
  fullScreen?: boolean;
  message?: string;
  size?: 'small' | 'large';
  color?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  fullScreen = false,
  message,
  size = 'large',
  color = Colors.primary,
}) => {
  if (fullScreen) {
    return (
      <View style={styles.fullScreenContainer}>
        <View style={styles.card}>
          <ActivityIndicator size={size} color={color} />
          {message && <AppText style={styles.message}>{message}</AppText>}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.inlineContainer}>
      <ActivityIndicator size={size} color={color} />
      {message && <AppText style={styles.message}>{message}</AppText>}
    </View>
  );
};

const styles = StyleSheet.create({
  fullScreenContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  card: {
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 28,
    padding: 36,
    alignItems: 'center',
    elevation: 3,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
  },
  inlineContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  message: {
    ...TypeScale.bodyMedium,
    color: Colors.onSurfaceVariant,
    marginTop: 14,
    textAlign: 'center',
  },
});

export default LoadingSpinner;
