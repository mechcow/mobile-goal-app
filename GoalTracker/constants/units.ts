import * as Localization from 'expo-localization';

export const validUnits = ['km', 'miles', 'mins', 'lbs', 'kg'];

// Regions where imperial measurements are standard
export const IMPERIAL_REGIONS = ['US', 'LR', 'MM'];

export function isImperialLocale(): boolean {
  return IMPERIAL_REGIONS.includes(Localization.getLocales()[0]?.regionCode ?? '');
}

export function defaultWeightUnit(): 'kg' | 'lbs' {
  return isImperialLocale() ? 'lbs' : 'kg';
}

export function defaultHeightUnit(): 'cm' | 'ft' {
  return isImperialLocale() ? 'ft' : 'cm';
}
