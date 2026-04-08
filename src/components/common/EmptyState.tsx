// ============================================================
// MD3 Empty State Component
// Tonal icon container, proper type scale, pill CTAs
// ============================================================

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import Button from './Button';
import AppText from './AppText';

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'document-outline',
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}) => (
  <View style={styles.container}>
    {/* MD3 tonal icon container */}
    <View style={styles.iconContainer}>
      <Ionicons name={icon} size={52} color={Colors.primary} />
    </View>

    <AppText style={styles.title}>{title}</AppText>

    {description && (
      <AppText style={styles.description}>{description}</AppText>
    )}

    {actionLabel && onAction && (
      <Button
        title={actionLabel}
        onPress={onAction}
        variant="filled"
        size="md"
        fullWidth={false}
        style={styles.actionButton}
      />
    )}

    {secondaryActionLabel && onSecondaryAction && (
      <Button
        title={secondaryActionLabel}
        onPress={onSecondaryAction}
        variant="tonal"
        size="md"
        fullWidth={false}
        style={styles.secondaryButton}
      />
    )}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  // MD3: secondary container for icon background
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    ...TypeScale.headlineSmall,
    color: Colors.onSurface,
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    ...TypeScale.bodyMedium,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
    maxWidth: 280,
  },
  actionButton: {
    minWidth: 200,
    marginBottom: 12,
  },
  secondaryButton: {
    minWidth: 200,
  },
});

export default EmptyState;
