import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radius, Shadows } from '../../constants/Colors';
import { Typography } from '../../constants/Typography';
import { defaultHeightUnit, defaultWeightUnit } from '../../constants/units';
import { getUserProfile, saveUserProfile } from '../../database';
import { UserProfile } from '../../types/goals';

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>['name'];

const GENDERS = [
  { label: 'Female', value: 'female' },
  { label: 'Male', value: 'male' },
  { label: 'Non-binary', value: 'nonbinary' },
  { label: 'Prefer not to say', value: 'prefer_not' },
];

const ACTIVITY_LEVELS = [
  { label: 'Sedentary', value: 'sedentary' },
  { label: 'Moderate', value: 'moderate' },
  { label: 'Active', value: 'active' },
  { label: 'Elite', value: 'elite' },
];

function getTitle(activityLevel: string): string {
  switch (activityLevel) {
    case 'elite': return 'Elite Athlete';
    case 'active': return 'Active Member';
    case 'moderate': return 'Regular Trainer';
    default: return 'Getting Started';
  }
}

const DEFAULT_PROFILE: UserProfile = {
  fullName: '',
  gender: '',
  age: 0,
  heightValue: 0,
  heightUnit: defaultHeightUnit(),
  weightValue: 0,
  weightUnit: defaultWeightUnit(),
  activityLevel: '',
  avatarUri: undefined,
};

export default function ProfileTab() {
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<'success' | 'error' | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [])
  );

  const loadProfile = async () => {
    try {
      const saved = await getUserProfile();
      if (saved) setProfile(saved);
    } catch (e) {
      console.error('loadProfile error:', e);
    }
  };

  const update = (field: keyof UserProfile, value: any) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      update('avatarUri', result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveMsg(null);
    try {
      await saveUserProfile(profile);
      setSaveMsg('success');
      setTimeout(() => setSaveMsg(null), 2500);
    } catch (e) {
      console.error('handleSave error:', e);
      setSaveMsg('error');
    } finally {
      setIsSaving(false);
    }
  };

  const initials = profile.fullName
    ? profile.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : 'GT';

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn}>
          <MaterialIcons name={'settings' as MaterialIconName} size={22} color={Colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <TouchableOpacity style={styles.avatarWrap} onPress={pickAvatar} activeOpacity={0.8}>
            {profile.avatarUri ? (
              <Image source={{ uri: profile.avatarUri }} style={styles.avatarImg} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
            )}
            <View style={styles.avatarEditBadge}>
              <MaterialIcons name={'edit' as MaterialIconName} size={14} color={Colors.onPrimary} />
            </View>
          </TouchableOpacity>
          <Text style={styles.displayName}>{profile.fullName || 'Your Name'}</Text>
          <Text style={styles.displayTitle}>{getTitle(profile.activityLevel)}</Text>
        </View>

        {/* Save message */}
        {saveMsg === 'success' && (
          <View style={styles.successBanner}>
            <MaterialIcons name={'check-circle' as MaterialIconName} size={16} color="#28a745" style={{ marginRight: 6 }} />
            <Text style={styles.successText}>Profile saved!</Text>
          </View>
        )}
        {saveMsg === 'error' && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>Failed to save. Please try again.</Text>
          </View>
        )}

        {/* Full Name */}
        <View style={styles.formSection}>
          <Text style={styles.formLabel}>Full Name</Text>
          <TextInput
            style={styles.formInput}
            placeholder="e.g. Alex Rivera"
            placeholderTextColor={Colors.outlineVariant}
            value={profile.fullName}
            onChangeText={v => update('fullName', v)}
          />
        </View>

        {/* Gender */}
        <View style={styles.formSection}>
          <Text style={styles.formLabel}>Gender</Text>
          <View style={styles.chipGrid}>
            {GENDERS.map(g => (
              <TouchableOpacity
                key={g.value}
                style={[styles.chip, profile.gender === g.value ? styles.chipSelected : null]}
                onPress={() => update('gender', g.value)}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipText, profile.gender === g.value ? styles.chipTextSelected : null]}>
                  {g.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Age */}
        <View style={styles.formSection}>
          <Text style={styles.formLabel}>Age</Text>
          <TextInput
            style={[styles.formInput, styles.formInputSmall]}
            placeholder="e.g. 28"
            placeholderTextColor={Colors.outlineVariant}
            keyboardType="numeric"
            value={profile.age > 0 ? profile.age.toString() : ''}
            onChangeText={v => update('age', parseInt(v) || 0)}
          />
        </View>

        {/* Height */}
        <View style={styles.formSection}>
          <Text style={styles.formLabel}>Height</Text>
          <View style={styles.unitRow}>
            <TextInput
              style={[styles.formInput, { flex: 1 }]}
              placeholder={profile.heightUnit === 'cm' ? 'e.g. 175' : 'e.g. 5.10'}
              placeholderTextColor={Colors.outlineVariant}
              keyboardType="numeric"
              value={profile.heightValue > 0 ? profile.heightValue.toString() : ''}
              onChangeText={v => update('heightValue', parseFloat(v) || 0)}
            />
            <View style={styles.toggleGroup}>
              {(['cm', 'ft'] as const).map(u => (
                <TouchableOpacity
                  key={u}
                  style={[styles.toggleBtn, profile.heightUnit === u ? styles.toggleBtnActive : null]}
                  onPress={() => update('heightUnit', u)}
                >
                  <Text style={[styles.toggleBtnText, profile.heightUnit === u ? styles.toggleBtnTextActive : null]}>
                    {u.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Weight */}
        <View style={styles.formSection}>
          <Text style={styles.formLabel}>Weight</Text>
          <View style={styles.unitRow}>
            <TextInput
              style={[styles.formInput, { flex: 1 }]}
              placeholder={profile.weightUnit === 'kg' ? 'e.g. 75' : 'e.g. 165'}
              placeholderTextColor={Colors.outlineVariant}
              keyboardType="numeric"
              value={profile.weightValue > 0 ? profile.weightValue.toString() : ''}
              onChangeText={v => update('weightValue', parseFloat(v) || 0)}
            />
            <View style={styles.toggleGroup}>
              {(['kg', 'lbs'] as const).map(u => (
                <TouchableOpacity
                  key={u}
                  style={[styles.toggleBtn, profile.weightUnit === u ? styles.toggleBtnActive : null]}
                  onPress={() => update('weightUnit', u)}
                >
                  <Text style={[styles.toggleBtnText, profile.weightUnit === u ? styles.toggleBtnTextActive : null]}>
                    {u.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Activity Level */}
        <View style={styles.formSection}>
          <Text style={styles.formLabel}>Activity Level</Text>
          <View style={styles.chipGrid}>
            {ACTIVITY_LEVELS.map(a => (
              <TouchableOpacity
                key={a.value}
                style={[styles.chip, profile.activityLevel === a.value ? styles.chipSelected : null]}
                onPress={() => update('activityLevel', a.value)}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipText, profile.activityLevel === a.value ? styles.chipTextSelected : null]}>
                  {a.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveBtn, isSaving ? styles.saveBtnDisabled : null]}
          onPress={handleSave}
          disabled={isSaving}
          activeOpacity={0.85}
        >
          <Text style={styles.saveBtnText}>{isSaving ? 'Saving…' : 'Save Profile'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: Colors.surfaceContainerLowest,
    ...Shadows.floating,
  },
  headerBtn: { padding: 4, width: 34 },
  headerTitle: { flex: 1, textAlign: 'center', ...Typography.headlineSm, color: Colors.onSurface },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 48 },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  avatarWrap: { position: 'relative', marginBottom: 14 },
  avatarImg: { width: 96, height: 96, borderRadius: Radius.full },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: { fontSize: 32, fontWeight: '700', color: Colors.onPrimaryContainer },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.card,
  },
  displayName: { ...Typography.headlineMd, color: Colors.onSurface, marginBottom: 4 },
  displayTitle: { ...Typography.bodyMd, color: Colors.onSurfaceVariant },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d4edda',
    borderRadius: Radius.md,
    marginHorizontal: 20,
    padding: 12,
    marginBottom: 8,
  },
  successText: { fontSize: 14, fontWeight: '600', color: '#155724' },
  errorBanner: {
    backgroundColor: '#f8d7da',
    borderRadius: Radius.md,
    marginHorizontal: 20,
    padding: 12,
    marginBottom: 8,
  },
  errorText: { fontSize: 14, fontWeight: '500', color: '#721c24' },
  formSection: { paddingHorizontal: 20, marginBottom: 20 },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: Colors.onSurface,
    ...Shadows.card,
  },
  formInputSmall: { width: 120 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.full,
    paddingVertical: 9,
    paddingHorizontal: 16,
    ...Shadows.card,
  },
  chipSelected: { backgroundColor: Colors.primaryContainer },
  chipText: { fontSize: 14, color: Colors.onSurface, fontWeight: '500' },
  chipTextSelected: { color: Colors.onPrimaryContainer, fontWeight: '700' },
  unitRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleGroup: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.full,
    padding: 3,
  },
  toggleBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
  },
  toggleBtnActive: { backgroundColor: Colors.primary },
  toggleBtnText: { fontSize: 13, fontWeight: '600', color: Colors.onSurfaceVariant },
  toggleBtnTextActive: { color: Colors.onPrimary },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 12,
    ...Shadows.floating,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: Colors.onPrimary, fontWeight: '700', fontSize: 16 },
});
