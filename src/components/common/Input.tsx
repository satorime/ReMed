// ============================================================
// MD3 Filled Text Field
// Distinctive MD3 input style:
//   - Top corners rounded (14px), bottom corners SQUARE
//   - Subtle tonal fill (surfaceContainerLow)
//   - Bottom border only (2px on focus, 1px at rest)
//   - Floating label animates to small text on focus/filled
// ============================================================

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  TextStyle,
  KeyboardTypeOptions,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { TypeScale, FontSize, FontWeight } from '../../constants/typography';

interface InputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur?: () => void;
  error?: string;
  hint?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  onIconRightPress?: () => void;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
  editable?: boolean;
  required?: boolean;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  returnKeyType?: 'done' | 'next' | 'go' | 'search' | 'send';
  onSubmitEditing?: () => void;
  inputRef?: React.RefObject<TextInput>;
}

const Input: React.FC<InputProps> = ({
  label,
  placeholder,
  value,
  onChangeText,
  onBlur,
  error,
  hint,
  icon,
  iconRight,
  onIconRightPress,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  autoCorrect = true,
  multiline = false,
  numberOfLines = 1,
  maxLength,
  editable = true,
  required = false,
  containerStyle,
  inputStyle,
  returnKeyType,
  onSubmitEditing,
  inputRef,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isSecureVisible, setIsSecureVisible] = useState(false);
  const floatAnim = useRef(new Animated.Value(value ? 1 : 0)).current;

  const hasValue = value.length > 0;
  const isFloated = isFocused || hasValue;

  // Animate label floating
  useEffect(() => {
    Animated.timing(floatAnim, {
      toValue: isFloated ? 1 : 0,
      duration: 150,
      useNativeDriver: false,
    }).start();
  }, [isFloated]);

  const labelTop = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 6] });
  const labelSize = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] });
  const labelColor = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.onSurfaceVariant, error ? Colors.error : isFocused ? Colors.primary : Colors.onSurfaceVariant],
  });

  const hasError = !!error;
  const showPasswordToggle = secureTextEntry;

  // Bottom border — the defining MD3 filled field characteristic
  const bottomBorderColor = hasError
    ? Colors.error
    : isFocused
    ? Colors.primary
    : Colors.outline;
  const bottomBorderWidth = isFocused || hasError ? 2 : 1;

  return (
    <View style={[styles.container, containerStyle]}>
      {/* MD3 Filled Field Container */}
      <View
        style={[
          styles.fieldContainer,
          multiline && styles.fieldMultiline,
          !editable && styles.fieldDisabled,
          {
            borderBottomColor: bottomBorderColor,
            borderBottomWidth: bottomBorderWidth,
          },
          isFocused && styles.fieldFocused,
        ]}
      >
        {/* Floating Label */}
        {label && (
          <Animated.Text
            style={[
              styles.floatingLabel,
              icon ? styles.floatingLabelWithIcon : null,
              {
                top: labelTop,
                fontSize: labelSize,
                color: labelColor,
              },
            ]}
            numberOfLines={1}
          >
            {label}{required ? ' *' : ''}
          </Animated.Text>
        )}

        {/* Left Icon */}
        {icon && (
          <Ionicons
            name={icon}
            size={20}
            color={isFocused ? Colors.primary : Colors.onSurfaceVariant}
            style={styles.iconLeft}
          />
        )}

        {/* Text Input */}
        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            label && styles.inputWithLabel,
            icon && styles.inputWithLeftIcon,
            (iconRight || showPasswordToggle) && styles.inputWithRightIcon,
            multiline && styles.textAreaInput,
            inputStyle,
          ]}
          placeholder={isFloated || !label ? placeholder : ''}
          placeholderTextColor={Colors.onSurfaceVariant + '80'}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            onBlur?.();
          }}
          secureTextEntry={secureTextEntry && !isSecureVisible}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          multiline={multiline}
          numberOfLines={multiline ? numberOfLines : 1}
          maxLength={maxLength}
          editable={editable}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          selectionColor={Colors.primary}
          cursorColor={Colors.primary}
        />

        {/* Right Icon / Password Toggle */}
        {showPasswordToggle ? (
          <TouchableOpacity
            onPress={() => setIsSecureVisible(!isSecureVisible)}
            style={styles.iconRight}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={isSecureVisible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={Colors.onSurfaceVariant}
            />
          </TouchableOpacity>
        ) : iconRight ? (
          <TouchableOpacity
            onPress={onIconRightPress}
            style={styles.iconRight}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            disabled={!onIconRightPress}
          >
            <Ionicons name={iconRight} size={20} color={Colors.onSurfaceVariant} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Error Message */}
      {hasError && (
        <View style={styles.supportingRow}>
          <Ionicons name="alert-circle-outline" size={13} color={Colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Hint / Supporting Text */}
      {hint && !hasError && (
        <Text style={styles.hintText}>{hint}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  // MD3 filled field: top-rounded, bottom SQUARE, tonal fill
  fieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderBottomLeftRadius: 0,   // ← square bottom corners — MD3 signature
    borderBottomRightRadius: 0,
    borderBottomColor: Colors.outline,
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingTop: 8,
    minHeight: 100,
  },
  fieldFocused: {
    backgroundColor: Colors.surfaceContainerLow,
  },
  fieldDisabled: {
    opacity: 0.38,
  },
  floatingLabel: {
    position: 'absolute',
    left: 16,
    color: Colors.onSurfaceVariant,
    fontWeight: '500',
    zIndex: 1,
  },
  floatingLabelWithIcon: {
    left: 44,
  },
  input: {
    flex: 1,
    ...TypeScale.bodyLarge,
    color: Colors.onSurface,
    paddingVertical: 0,
    paddingTop: 18,    // space for floating label above
    paddingBottom: 8,
  },
  inputWithLabel: {
    paddingTop: 20,
    paddingBottom: 8,
  },
  inputWithLeftIcon: {
    marginLeft: 8,
  },
  inputWithRightIcon: {
    marginRight: 8,
  },
  textAreaInput: {
    textAlignVertical: 'top',
    paddingTop: 20,
  },
  iconLeft: {
    marginRight: 0,
  },
  iconRight: {
    padding: 4,
  },
  supportingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    paddingHorizontal: 16,
    gap: 4,
  },
  errorText: {
    ...TypeScale.bodySmall,
    color: Colors.error,
    flex: 1,
  },
  hintText: {
    ...TypeScale.bodySmall,
    color: Colors.onSurfaceVariant,
    marginTop: 4,
    paddingHorizontal: 16,
  },
});

export default Input;
