// Design System: "The Kinetic Editorial"
// Primary palette: blues, clean surfaces, editorial typography

export const Colors = {
  // Core brand
  primary: '#006383',
  primaryContainer: '#5ecdff',
  primaryDim: '#005673',
  onPrimary: '#e6f5ff',
  onPrimaryContainer: '#004258',

  // Secondary
  secondary: '#00618e',
  secondaryContainer: '#a5d7ff',
  onSecondary: '#e9f4ff',
  onSecondaryContainer: '#004c70',

  // Tertiary accent
  tertiary: '#4650b7',
  tertiaryContainer: '#a2aaff',
  onTertiary: '#f3f1ff',

  // Surfaces (layered — no 1px borders, use color shifts instead)
  background: '#f1f7ff',
  surface: '#f1f7ff',
  surfaceBright: '#f1f7ff',
  surfaceContainer: '#d5ebff',
  surfaceContainerHigh: '#c9e6ff',
  surfaceContainerLow: '#e6f2ff',
  surfaceContainerLowest: '#ffffff',
  surfaceDim: '#abdaff',

  // Text
  onSurface: '#00324b',
  onSurfaceVariant: '#395f7b',

  // Borders / outlines (use sparingly — "Ghost Border" rule: 15% opacity max)
  outline: '#557b97',
  outlineVariant: '#8bb2d0',

  // Error
  error: '#b31b25',
  errorContainer: '#fb5151',
  onError: '#ffefee',

  // Inverse
  inverseSurface: '#00101b',
  inverseOnSurface: '#7ba1bf',
  inversePrimary: '#5ecdff',

  // Legacy keys — kept for GoalCard/GoalForm backward compatibility
  text: '#00324b',
  tint: '#006383',
  tabIconDefault: '#395f7b',
  tabIconSelected: '#006383',
  border: '#d5ebff',           // was #ccc — now a soft surface shift
  card: '#ffffff',
  placeholderTextColor: '#8bb2d0',
};

// Shadow recipe — "blue-tinted, not grey"
export const Shadows = {
  card: {
    shadowColor: 'rgba(0, 50, 75, 1)',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  floating: {
    shadowColor: 'rgba(0, 50, 75, 1)',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.06,
    shadowRadius: 32,
    elevation: 4,
  },
};

// Font family references (requires @expo-google-fonts packages)
export const Fonts = {
  headline: 'PlusJakartaSans_700Bold',
  headlineSemiBold: 'PlusJakartaSans_600SemiBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
};

// Corner radius — nothing smaller than 20px on containers
export const Radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  full: 9999,
};

export default {
  light: Colors,
  dark: Colors,   // Single Kinetic theme (no dark variant)
};
