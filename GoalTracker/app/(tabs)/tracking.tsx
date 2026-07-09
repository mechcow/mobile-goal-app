import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radius, Shadows } from '../../constants/Colors';
import { Typography } from '../../constants/Typography';
import { getGoalPhotos, getGoals, saveGoalProgress, updateGoalPhotos } from '../../database';
import { Goal } from '../../types/goals';

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>['name'];

interface GoalProgressEntry {
  goalId: number;
  // Raw input text, parsed on save — keeps in-progress decimals like "39." intact
  currentValue: string;
  date: string;
}

function getGoalIcon(unit: string): MaterialIconName {
  if (['kg', 'lbs'].includes(unit)) return 'fitness-center';
  if (['km', 'miles', 'mins'].includes(unit)) return 'directions-run';
  return 'flag';
}

export default function TrackingTab() {
  const router = useRouter();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [goalProgress, setGoalProgress] = useState<GoalProgressEntry[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchGoals();
    }, [])
  );

  const handleShare = async () => {
    try {
      if (photo) {
        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(photo, {
            mimeType: 'image/jpeg',
            dialogTitle: 'Share progress photo',
          });
          return;
        }
      }
      // Text-only fallback (no photo, or sharing unavailable)
      const goalLines = goals.map(g => `• ${g.name}: target ${g.targetNumber} ${g.targetUnit}`);
      const message = goals.length > 0
        ? `Just logged my progress on GoalTracker! 💪\n\n${goalLines.join('\n')}`
        : 'Just logged my progress on GoalTracker! 💪';
      await Share.share({ message });
    } catch (e) {
      console.error('handleShare error:', e);
    }
  };

  const fetchGoals = async () => {
    try {
      const fetched = await getGoals();
      setGoals(fetched as Goal[]);
      setGoalProgress(
        fetched.map((g: Goal) => ({
          goalId: g.id,
          currentValue: '',
          date: new Date().toISOString().split('T')[0],
        }))
      );
    } catch (e) {
      console.error('fetchGoals error:', e);
    }
  };

  const requestCameraPermission = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera access is needed to take progress photos.');
      return false;
    }
    return true;
  };

  const takePhoto = async () => {
    const ok = await requestCameraPermission();
    if (!ok) return;
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        setPhoto(result.assets[0].uri);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const handleProgressChange = (goalId: number, value: string) => {
    // Keep digits and a single decimal point; normalize comma keyboards
    const sanitized = value.replace(',', '.').replace(/[^0-9.]/g, '');
    const firstDot = sanitized.indexOf('.');
    const cleaned = firstDot === -1
      ? sanitized
      : sanitized.slice(0, firstDot + 1) + sanitized.slice(firstDot + 1).replace(/\./g, '');
    setGoalProgress(prev =>
      prev.map(p => (p.goalId === goalId ? { ...p, currentValue: cleaned } : p))
    );
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const date = new Date().toISOString().split('T')[0];

      const entries = goalProgress
        .map(p => ({ ...p, numericValue: parseFloat(p.currentValue) }))
        .filter(p => !isNaN(p.numericValue) && p.numericValue > 0);
      if (entries.length === 0 && !photo) {
        Alert.alert('Nothing to Save', 'Enter a progress value or take a photo first.');
        setIsSubmitting(false);
        return;
      }

      // Save progress entries first
      for (const entry of entries) {
        await saveGoalProgress(entry.goalId, entry.numericValue, date);
      }

      // Attach photo only to goals that received progress this save.
      // Photo-only saves (no progress entries) fall back to attaching to all
      // goals — treats the snap as a general progress photo.
      if (photo) {
        const targetGoalIds = entries.length > 0
          ? entries.map(e => e.goalId)
          : goals.map(g => g.id);
        for (const goalId of targetGoalIds) {
          const existing = await getGoalPhotos(goalId);
          await updateGoalPhotos(goalId, [...existing, { uri: photo, date }]);
        }
      }

      setSuccessMsg('Progress saved!');
      setTimeout(() => setSuccessMsg(null), 2500);

      // Reset progress inputs but keep photo visible, then re-fetch to confirm persistence
      setGoalProgress(prev => prev.map(p => ({ ...p, currentValue: '' })));
      await fetchGoals();

      // Take the user to the progress overview to see the result of their save
      router.push('/(tabs)/progress' as any);
    } catch (e) {
      console.error('handleSave error:', e);
      Alert.alert('Error', 'Failed to save progress. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>GT</Text>
        </View>
        <Text style={styles.appName}>GoalTracker</Text>
        <TouchableOpacity style={styles.headerAction} onPress={handleShare}>
          <MaterialIcons name={'share' as MaterialIconName} size={22} color={Colors.onSurface} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Active Goals Strip */}
        {goals.length > 0 && (
          <View style={styles.goalsStrip}>
            <Text style={styles.sectionLabel}>Active Goals</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.goalsStripScroll}>
              {goals.map(goal => (
                <View key={goal.id} style={styles.goalChip}>
                  <MaterialIcons name={getGoalIcon(goal.targetUnit)} size={16} color={Colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.goalChipText} numberOfLines={1}>
                    {goal.name} · {goal.targetNumber} {goal.targetUnit}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Photo Section */}
        <View style={styles.photoSection}>
          {/* Photo preview */}
          <View style={styles.photoContainer}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.photoPreview} resizeMode="cover" />
            ) : (
              <View style={styles.photoPlaceholder}>
                <MaterialIcons name={'person' as MaterialIconName} size={64} color={Colors.outlineVariant} />
                <Text style={styles.photoPlaceholderText}>Add optional progress photo</Text>
              </View>
            )}
          </View>

          {/* Camera controls */}
          <View style={styles.cameraControls}>
            <TouchableOpacity style={styles.cameraBtn} onPress={takePhoto} activeOpacity={0.85}>
              <MaterialIcons name={'add-a-photo' as MaterialIconName} size={20} color={Colors.onPrimary} />
              <Text style={styles.cameraBtnText}>{photo ? 'Retake Photo' : 'Add Photo'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.switchBtn} onPress={takePhoto} activeOpacity={0.8}>
              <MaterialIcons name={'flip-camera-ios' as MaterialIconName} size={20} color={Colors.primary} />
              <Text style={styles.switchBtnText}>Switch</Text>
            </TouchableOpacity>
          </View>

          {/* Privacy note */}
          <View style={styles.privacyNote}>
            <MaterialIcons name={'lock' as MaterialIconName} size={13} color={Colors.onSurfaceVariant} style={{ marginRight: 5 }} />
            <Text style={styles.privacyText}>Photos are stored privately on your device.</Text>
          </View>
        </View>

        {/* Progress Inputs */}
        {goals.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Log Progress</Text>
            {goals.map(goal => {
              const entry = goalProgress.find(p => p.goalId === goal.id);
              return (
                <View key={goal.id} style={styles.progressCard}>
                  <View style={styles.progressCardHeader}>
                    <View style={styles.progressCardIconWrap}>
                      <MaterialIcons name={getGoalIcon(goal.targetUnit)} size={18} color={Colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.progressCardName}>{goal.name}</Text>
                      <Text style={styles.progressCardTarget}>Target: {goal.targetNumber} {goal.targetUnit}</Text>
                    </View>
                  </View>
                  <View style={styles.progressInputRow}>
                    <TextInput
                      style={styles.progressInput}
                      placeholder="0.0"
                      placeholderTextColor={Colors.outlineVariant}
                      keyboardType="decimal-pad"
                      value={entry?.currentValue ?? ''}
                      onChangeText={v => handleProgressChange(goal.id, v)}
                    />
                    <View style={styles.unitBadge}>
                      <Text style={styles.unitBadgeText}>{goal.targetUnit}</Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {goals.length === 0 && (
          <View style={styles.emptyState}>
            <MaterialIcons name={'flag' as MaterialIconName} size={48} color={Colors.outlineVariant} />
            <Text style={styles.emptyTitle}>No Goals Yet</Text>
            <Text style={styles.emptySub}>Add goals from the Goals tab to start tracking progress.</Text>
          </View>
        )}

        {/* Success message */}
        {successMsg && (
          <View style={styles.successBanner}>
            <MaterialIcons name={'check-circle' as MaterialIconName} size={18} color="#28a745" style={{ marginRight: 8 }} />
            <Text style={styles.successText}>{successMsg}</Text>
          </View>
        )}

        {/* Save Button */}
        {goals.length > 0 && (
          <TouchableOpacity
            style={[styles.saveBtn, isSubmitting ? styles.saveBtnDisabled : null]}
            onPress={handleSave}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            <Text style={styles.saveBtnText}>{isSubmitting ? 'Saving…' : 'Save Progress'}</Text>
          </TouchableOpacity>
        )}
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
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryContainer,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: Colors.onPrimaryContainer, fontWeight: '700', fontSize: 13 },
  appName: { flex: 1, textAlign: 'center', ...Typography.headlineSm, color: Colors.onSurface },
  headerAction: { padding: 4 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 48 },
  goalsStrip: { paddingTop: 20, paddingBottom: 4 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  goalsStripScroll: { paddingHorizontal: 20, gap: 8, paddingBottom: 4 },
  goalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.full,
    paddingVertical: 8,
    paddingHorizontal: 14,
    ...Shadows.card,
  },
  goalChipText: { fontSize: 13, color: Colors.onSurface, fontWeight: '500', maxWidth: 160 },
  photoSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 8,
  },
  photoContainer: {
    backgroundColor: Colors.surfaceContainer,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    height: 260,
    marginBottom: 14,
  },
  photoPreview: { width: '100%', height: '100%' },
  photoPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  photoPlaceholderText: { fontSize: 14, color: Colors.onSurfaceVariant, textAlign: 'center' },
  cameraControls: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
  },
  cameraBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 13,
    gap: 8,
    ...Shadows.card,
  },
  cameraBtnText: { color: Colors.onPrimary, fontWeight: '700', fontSize: 14 },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.full,
    paddingVertical: 13,
    paddingHorizontal: 18,
    gap: 6,
    ...Shadows.card,
  },
  switchBtnText: { color: Colors.primary, fontWeight: '600', fontSize: 14 },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 8,
  },
  privacyText: { fontSize: 12, color: Colors.onSurfaceVariant },
  section: { paddingHorizontal: 20, paddingTop: 16, marginBottom: 16 },
  progressCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    padding: 16,
    marginBottom: 12,
    ...Shadows.card,
  },
  progressCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressCardIconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  progressCardName: { fontSize: 15, fontWeight: '600', color: Colors.onSurface },
  progressCardTarget: { fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 2 },
  progressInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressInput: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...Typography.headlineSm,
    color: Colors.onSurface,
  },
  unitBadge: {
    backgroundColor: Colors.surfaceContainer,
    borderRadius: Radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  unitBadgeText: { fontSize: 14, fontWeight: '600', color: Colors.onSurfaceVariant },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 40,
  },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: Colors.onSurface, marginTop: 16, marginBottom: 8 },
  emptySub: { fontSize: 14, color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 20 },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d4edda',
    borderRadius: Radius.md,
    marginHorizontal: 20,
    padding: 12,
    marginBottom: 12,
  },
  successText: { fontSize: 14, fontWeight: '600', color: '#155724' },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 8,
    ...Shadows.floating,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: Colors.onPrimary, fontWeight: '700', fontSize: 16 },
});
