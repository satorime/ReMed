// ============================================================
// Validation Utilities
// Reusable form validation helpers
// ============================================================

/**
 * Validate an email address format
 */
export const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

/**
 * Validate password strength (minimum 6 chars)
 */
export const isValidPassword = (password: string): boolean => {
  return password.length >= 6;
};

/**
 * Check if a string is non-empty after trimming
 */
export const isNonEmpty = (value: string): boolean => {
  return value.trim().length > 0;
};

/**
 * Validate a Philippine mobile number
 * Accepts: 09XXXXXXXXX or +639XXXXXXXXX
 */
export const isValidPhilippineNumber = (number: string): boolean => {
  return /^(\+63|0)9\d{9}$/.test(number.replace(/\s/g, ''));
};

/**
 * Validate time string (HH:mm format)
 */
export const isValidTimeString = (time: string): boolean => {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
};

/**
 * Clamp a number between min and max
 */
export const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};

/**
 * Format Firebase error codes to user-friendly messages
 */
export const formatFirebaseError = (code: string): string => {
  const errorMap: Record<string, string> = {
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/invalid-email': 'Invalid email address format.',
    'auth/email-already-in-use': 'This email is already registered.',
    'auth/weak-password': 'Password is too weak. Use at least 6 characters.',
    'auth/too-many-requests': 'Too many failed attempts. Try again later.',
    'auth/network-request-failed': 'No internet connection.',
    'auth/invalid-credential': 'Invalid email or password.',
    'permission-denied': 'You do not have permission to perform this action.',
    'unavailable': 'Service temporarily unavailable. Please try again.',
  };
  return errorMap[code] ?? 'An unexpected error occurred. Please try again.';
};
