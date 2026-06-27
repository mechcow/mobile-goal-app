/**
 * Typography helpers for "The Kinetic Editorial" design system.
 *
 * Usage:
 *   import { Typography } from '../constants/Typography';
 *   <Text style={[Typography.displayLg, { color: Colors.onSurface }]}>5,280</Text>
 */

export const Typography = {
  // Display — Plus Jakarta Sans Bold (hero numbers, milestones)
  displayLg: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 56,
    lineHeight: 64,
  },
  displayMd: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 42,
    lineHeight: 48,
  },
  displaySm: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 32,
    lineHeight: 40,
  },

  // Headlines — Plus Jakarta Sans
  headlineLg: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 28,
    lineHeight: 36,
  },
  headlineMd: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 22,
    lineHeight: 30,
  },
  headlineSm: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 18,
    lineHeight: 26,
  },

  // Title — Plus Jakarta Sans SemiBold
  titleLg: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 16,
    lineHeight: 24,
  },
  titleMd: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
    lineHeight: 22,
  },

  // Body — Inter (data-dense UI)
  bodyLg: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    lineHeight: 24,
  },
  bodyMd: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 21,
  },
  bodySm: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
  },

  // Label — Inter Medium/SemiBold (chips, tags, buttons)
  labelLg: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    lineHeight: 20,
  },
  labelMd: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    lineHeight: 18,
    letterSpacing: 0.5,
  },
  labelSm: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.8,
  },
} as const;
