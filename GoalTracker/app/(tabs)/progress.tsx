import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radius, Shadows } from '../../constants/Colors';
import { Typography } from '../../constants/Typography';
import { getGoalProgress, getGoals } from '../../database';
import { Goal, GoalPhoto, GoalProgress, GoalWithProgress } from '../../types/goals';
import { computeProgressPercentage, isPersonalBest } from '../../utils/progress';

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>['name'];

const VOLUME_LABELS = ['Upper Body', 'Lower Body', 'Core + Cardio'];
const VOLUME_ICONS: MaterialIconName[] = ['fitness-center', 'directions-run', 'self-improvement'];

function getGoalIcon(unit: string): MaterialIconName {
  if (['kg', 'lbs'].includes(unit)) return 'fitness-center';
  if (['km', 'miles', 'mins'].includes(unit)) return 'directions-run';
  return 'flag';
}

function getDelta(progress: GoalProgress[]): string | null {
  if (progress.length < 2) return null;
  const diff = progress[progress.length - 1].currentValue - progress[progress.length - 2].currentValue;
  const sign = diff >= 0 ? '+' : '';
  return `${sign}${diff.toFixed(1)}`;
}

// Direction-aware delegate so the call sites read naturally
function isNewPB(progress: GoalProgress[], direction: 'up' | 'down' = 'up'): boolean {
  return isPersonalBest(progress, direction);
}

// Weekly volume: sum of last-7-days progress entries for weight-unit goals
function weeklyVolume(progress: GoalProgress[], unit: string): number | null {
  if (!['kg', 'lbs'].includes(unit)) return null;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  const cutoffStr = cutoff.toISOString().split('T')[0];
  const recent = progress.filter(p => p.date >= cutoffStr);
  if (recent.length === 0) return null;
  return recent.reduce((sum, p) => sum + p.currentValue, 0);
}

export default function ProgressTab() {
  const router = useRouter();
  const [goalsWithProgress, setGoalsWithProgress] = useState<GoalWithProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<{ uri: string; date: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [])
  );

  const handleShareProgress = async () => {
    if (goalsWithProgress.length === 0) {
      await Share.share({ message: 'Tracking my fitness progress on GoalTracker! 💪' });
      return;
    }
    const lines = goalsWithProgress.slice(0, 3).map(g => {
      const delta = getDelta(g.progress);
      const deltaStr = delta ? ` (${delta} ${g.targetUnit} since last)` : '';
      return `• ${g.name}: ${g.latestProgress?.toFixed(1) ?? '0'} ${g.targetUnit} — ${g.progressPercentage.toFixed(0)}% of target${deltaStr}`;
    });
    const message = `My GoalTracker Progress 💪\n\n${lines.join('\n')}`;
    await Share.share({ message, title: 'My GoalTracker Progress' });
  };

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const goals = await getGoals();
      const result: GoalWithProgress[] = [];
      for (const goal of goals) {
        const progress = await getGoalProgress(goal.id);
        const latest = progress.length > 0 ? progress[progress.length - 1].currentValue : 0;
        const pct = computeProgressPercentage(latest, goal.targetNumber, goal.direction);
        // Parse photos from goal (tolerates legacy string entries)
        let photos: GoalPhoto[] = [];
        const raw = (goal as any).photos;
        if (typeof raw === 'string' && raw.length > 0) {
          try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              photos = parsed.map((p: any) =>
                typeof p === 'string' ? { uri: p, date: '' } : { uri: String(p?.uri ?? ''), date: String(p?.date ?? '') }
              ).filter(p => p.uri.length > 0);
            }
          } catch { /* ignore */ }
        }
        result.push({ ...goal, photos, progress, latestProgress: latest, progressPercentage: pct });
      }
      setGoalsWithProgress(result);
    } catch (e) {
      console.error('fetchData error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Top 3 goals for metric cards
  const metricGoals = goalsWithProgress.slice(0, 3);

  // All photos across all goals, flattened with their captured dates
  const allPhotos: { uri: string; date: string; goalName: string }[] = [];
  for (const g of goalsWithProgress) {
    const photos: GoalPhoto[] = Array.isArray(g.photos) ? g.photos : [];
    photos.forEach(p => {
      allPhotos.push({ uri: p.uri, date: p.date, goalName: g.name });
    });
  }

  // Volume data: first 3 goals with lbs/kg units
  const volumeGoals = goalsWithProgress.filter(g => ['kg', 'lbs'].includes(g.targetUnit)).slice(0, 3);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <View style={styles.avatarCircle}><Text style={styles.avatarText}>GT</Text></View>
          <Text style={styles.appName}>GoalTracker</Text>
          <View style={{ width: 34 }} />
        </View>
        <View style={styles.loadingState}>
          <Text style={styles.loadingText}>Loading your progress…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>GT</Text>
        </View>
        <Text style={styles.appName}>GoalTracker</Text>
        <TouchableOpacity style={styles.headerAction} onPress={handleShareProgress}>
          <MaterialIcons name={'ios-share' as MaterialIconName} size={22} color={Colors.onSurface} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {goalsWithProgress.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialIcons name={'insights' as MaterialIconName} size={64} color={Colors.outlineVariant} />
            <Text style={styles.emptyTitle}>No Progress Yet</Text>
            <Text style={styles.emptySub}>
              Add goals and track progress to see your performance here.
            </Text>
          </View>
        ) : (
          <>
            {/* Metric Cards */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Goal Performance</Text>
              {metricGoals.map(goal => {
                const delta = getDelta(goal.progress);
                const pb = isNewPB(goal.progress, goal.direction);
                return (
                  <TouchableOpacity
                    key={goal.id}
                    style={styles.metricCard}
                    onPress={() => router.push(`/goal-detail?goalId=${goal.id}`)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.metricCardTop}>
                      <View style={styles.metricIconWrap}>
                        <MaterialIcons name={getGoalIcon(goal.targetUnit)} size={22} color={Colors.primary} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.metricName}>{goal.name}</Text>
                        {pb && (
                          <View style={styles.pbBadge}>
                            <Text style={styles.pbBadgeText}>New PB</Text>
                          </View>
                        )}
                      </View>
                      <MaterialIcons name={'chevron-right' as MaterialIconName} size={20} color={Colors.onSurfaceVariant} />
                    </View>

                    <Text style={styles.metricValue}>
                      {goal.latestProgress?.toFixed(1) || '0'} <Text style={styles.metricUnit}>{goal.targetUnit}</Text>
                    </Text>

                    {/* Progress bar */}
                    <View style={styles.metricProgressTrack}>
                      <View style={[styles.metricProgressFill, { width: `${Math.min(goal.progressPercentage, 100)}%` as any }]} />
                    </View>

                    <View style={styles.metricFooter}>
                      <Text style={styles.metricPct}>{goal.progressPercentage.toFixed(0)}% of {goal.targetNumber} {goal.targetUnit}</Text>
                      {delta && (
                        <Text style={[styles.metricDelta, parseFloat(delta) >= 0 ? styles.metricDeltaPos : styles.metricDeltaNeg]}>
                          {delta} {goal.targetUnit} from last
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Progress Photo Gallery */}
            {allPhotos.length > 0 && (
              <View style={styles.gallerySection}>
                <View style={styles.galleryHeader}>
                  <Text style={styles.sectionLabel}>Progress Photos</Text>
                  <TouchableOpacity style={styles.addUpdateBtn} onPress={() => router.push('/(tabs)/tracking' as any)}>
                    <MaterialIcons name={'add-a-photo' as MaterialIconName} size={16} color={Colors.primary} />
                    <Text style={styles.addUpdateText}>Add Update</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryScroll}>
                  {allPhotos.map((item, i) => (
                    <TouchableOpacity key={i} style={styles.photoThumb} onPress={() => setSelectedPhoto(item)} activeOpacity={0.85}>
                      <Image source={{ uri: item.uri }} style={styles.photoThumbImg} />
                      {item.date ? (
                        <Text style={styles.photoThumbDate}>
                          {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {allPhotos.length === 0 && (
              <View style={styles.gallerySection}>
                <View style={styles.galleryHeader}>
                  <Text style={styles.sectionLabel}>Progress Photos</Text>
                  <TouchableOpacity style={styles.addUpdateBtn} onPress={() => router.push('/(tabs)/tracking' as any)}>
                    <MaterialIcons name={'add-a-photo' as MaterialIconName} size={16} color={Colors.primary} />
                    <Text style={styles.addUpdateText}>Add Update</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.noPhotosState}>
                  <MaterialIcons name={'camera-alt' as MaterialIconName} size={32} color={Colors.outlineVariant} />
                  <Text style={styles.noPhotosText}>No photos yet — snap one from Tracking!</Text>
                </View>
              </View>
            )}

            {/* Weekly Volume */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Weekly Volume</Text>
              <View style={styles.volumeRow}>
                {VOLUME_LABELS.map((label, i) => {
                  const vGoal = volumeGoals[i];
                  const vol = vGoal ? weeklyVolume(vGoal.progress, vGoal.targetUnit) : null;
                  return (
                    <View key={i} style={styles.volumeCard}>
                      <MaterialIcons name={VOLUME_ICONS[i]} size={22} color={Colors.primary} style={{ marginBottom: 6 }} />
                      <Text style={styles.volumeValue}>
                        {vol !== null ? `${vol.toFixed(0)} ${vGoal!.targetUnit}` : '--'}
                      </Text>
                      <Text style={styles.volumeLabel}>{label}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Full-screen photo modal */}
      <Modal visible={!!selectedPhoto} transparent animationType="fade" onRequestClose={() => setSelectedPhoto(null)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalClose} onPress={() => setSelectedPhoto(null)}>
            <MaterialIcons name={'close' as MaterialIconName} size={24} color="#fff" />
          </TouchableOpacity>
          {selectedPhoto && (
            <View style={styles.modalContent}>
              <Image source={{ uri: selectedPhoto.uri }} style={styles.modalImage} resizeMode="contain" />
              {selectedPhoto.date ? (
                <Text style={styles.modalDate}>
                  {new Date(selectedPhoto.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </Text>
              ) : null}
            </View>
          )}
        </View>
      </Modal>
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
  loadingState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 16, color: Colors.onSurfaceVariant },
  emptyState: { alignItems: 'center', paddingVertical: 72, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: Colors.onSurface, marginTop: 16, marginBottom: 10 },
  emptySub: { fontSize: 14, color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 21 },
  section: { paddingHorizontal: 20, paddingTop: 24, marginBottom: 8 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  metricCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    padding: 18,
    marginBottom: 12,
    ...Shadows.card,
  },
  metricCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  metricIconWrap: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  metricName: { ...Typography.titleMd, color: Colors.onSurface },
  pbBadge: {
    marginTop: 3,
    backgroundColor: Colors.tertiaryContainer,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  pbBadgeText: { fontSize: 10, fontWeight: '700', color: Colors.tertiary },
  metricValue: { ...Typography.displaySm, color: Colors.onSurface, marginBottom: 10 },
  metricUnit: { ...Typography.bodyLg, color: Colors.onSurfaceVariant },
  metricProgressTrack: {
    height: 6,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 3,
    marginBottom: 8,
    overflow: 'hidden',
  },
  metricProgressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  metricFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metricPct: { fontSize: 12, color: Colors.onSurfaceVariant },
  metricDelta: { fontSize: 12, fontWeight: '600' },
  metricDeltaPos: { color: '#28a745' },
  metricDeltaNeg: { color: Colors.error },
  gallerySection: { paddingTop: 24, marginBottom: 8 },
  galleryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  addUpdateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  addUpdateText: { color: Colors.primary, fontSize: 13, fontWeight: '600' },
  galleryScroll: { paddingHorizontal: 20, gap: 12 },
  photoThumb: {
    backgroundColor: Colors.surfaceContainer,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    width: 120,
  },
  photoThumbImg: { width: 120, height: 160 },
  photoThumbDate: {
    fontSize: 11,
    color: Colors.onSurfaceVariant,
    fontWeight: '500',
    padding: 6,
    textAlign: 'center',
  },
  noPhotosState: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
    marginHorizontal: 20,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.xl,
    gap: 8,
  },
  noPhotosText: { fontSize: 13, color: Colors.onSurfaceVariant, textAlign: 'center' },
  volumeRow: { flexDirection: 'row', gap: 12 },
  volumeCard: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    padding: 16,
    alignItems: 'center',
    ...Shadows.card,
  },
  volumeValue: { fontSize: 15, fontWeight: '700', color: Colors.onSurface, marginBottom: 4, textAlign: 'center' },
  volumeLabel: { fontSize: 11, color: Colors.onSurfaceVariant, textAlign: 'center', fontWeight: '500' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 16, 27, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalClose: {
    position: 'absolute',
    top: 52,
    right: 20,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: Radius.full,
    width: 42,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: { alignItems: 'center', padding: 20, width: '100%' },
  modalImage: { width: '100%', aspectRatio: 3 / 4, borderRadius: Radius.xl },
  modalDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginTop: 16,
    opacity: 0.85,
  },
});
