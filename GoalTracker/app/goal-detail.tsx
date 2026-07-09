import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radius, Shadows } from '../constants/Colors';
import { Typography } from '../constants/Typography';
import { getGoalWithProgress, updateGoalDirection } from '../database';
import { Goal, GoalPhoto } from '../types/goals';
import { computeProgressPercentage } from '../utils/progress';

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>['name'];

interface GoalProgress {
  id: number;
  goalId: number;
  currentValue: number;
  date: string;
}

interface GoalWithProgress extends Goal {
  progress: GoalProgress[];
  photos: GoalPhoto[];
}

function getGoalIcon(unit: string): MaterialIconName {
  if (['kg', 'lbs'].includes(unit)) return 'fitness-center';
  if (['km', 'miles', 'mins'].includes(unit)) return 'directions-run';
  return 'flag';
}

export default function GoalDetailScreen() {
  const router = useRouter();
  const { goalId } = useLocalSearchParams<{ goalId: string }>();
  const screenWidth = Dimensions.get('window').width;

  const [goal, setGoal] = useState<GoalWithProgress | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);

  const fetchGoalDetail = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await getGoalWithProgress(parseInt(goalId));
      setGoal(data);
    } catch (e) {
      console.error('fetchGoalDetail error:', e);
      Alert.alert('Error', 'Failed to load goal details.');
    } finally {
      setIsLoading(false);
    }
  }, [goalId]);

  useEffect(() => {
    if (goalId) fetchGoalDetail();
  }, [goalId, fetchGoalDetail]);

  const handleDirectionChange = async (direction: 'up' | 'down') => {
    if (!goal || (goal.direction ?? 'up') === direction) return;
    try {
      await updateGoalDirection(goal.id, direction);
      setGoal({ ...goal, direction });
    } catch (e) {
      console.error('handleDirectionChange error:', e);
      Alert.alert('Error', 'Failed to update goal type.');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingState}>
          <Text style={styles.loadingText}>Loading goal details…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!goal) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.errorState}>
          <Text style={styles.errorText}>Goal not found</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>← Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const latestProgress = goal.progress.length > 0
    ? goal.progress[goal.progress.length - 1].currentValue
    : 0;
  const progressPercentage = computeProgressPercentage(latestProgress, goal.targetNumber, goal.direction);

  const chartData = goal.progress.length > 0
    ? {
        labels: goal.progress.slice(-7).map(p => {
          const d = new Date(p.date);
          return `${d.getMonth() + 1}/${d.getDate()}`;
        }),
        datasets: [{
          data: goal.progress.slice(-7).map(p => p.currentValue),
          color: (opacity = 1) => `rgba(0, 99, 131, ${opacity})`,
          strokeWidth: 2,
        }],
      }
    : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <MaterialIcons name={'arrow-back' as MaterialIconName} size={24} color={Colors.primary} />
          </TouchableOpacity>
          <View style={styles.headerIcon}>
            <MaterialIcons name={getGoalIcon(goal.targetUnit)} size={22} color={Colors.primary} />
          </View>
        </View>

        {/* Goal Title Card */}
        <View style={styles.titleCard}>
          <Text style={styles.goalName}>{goal.name}</Text>
          <Text style={styles.goalDescription}>{goal.description}</Text>

          {/* Progress metric */}
          <Text style={styles.metricValue}>
            {latestProgress.toFixed(1)} <Text style={styles.metricUnit}>{goal.targetUnit}</Text>
          </Text>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.min(progressPercentage, 100)}%` as any }]} />
          </View>

          <View style={styles.progressFooter}>
            <Text style={styles.progressPct}>{progressPercentage.toFixed(1)}% complete</Text>
            <Text style={styles.progressTarget}>Target: {goal.targetNumber} {goal.targetUnit}</Text>
          </View>

          <Text style={styles.targetDate}>Target date: {goal.targetDate}</Text>

          {/* Direction toggle — lets older goals be corrected after creation */}
          <View style={styles.directionToggle}>
            <TouchableOpacity
              style={[styles.directionBtn, (goal.direction ?? 'up') === 'up' && styles.directionBtnActive]}
              onPress={() => handleDirectionChange('up')}
              activeOpacity={0.85}
            >
              <MaterialIcons
                name={'trending-up' as MaterialIconName}
                size={16}
                color={(goal.direction ?? 'up') === 'up' ? Colors.onPrimary : Colors.onSurfaceVariant}
              />
              <Text style={[styles.directionBtnText, (goal.direction ?? 'up') === 'up' && styles.directionBtnTextActive]}>
                Higher is better
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.directionBtn, goal.direction === 'down' && styles.directionBtnActive]}
              onPress={() => handleDirectionChange('down')}
              activeOpacity={0.85}
            >
              <MaterialIcons
                name={'trending-down' as MaterialIconName}
                size={16}
                color={goal.direction === 'down' ? Colors.onPrimary : Colors.onSurfaceVariant}
              />
              <Text style={[styles.directionBtnText, goal.direction === 'down' && styles.directionBtnTextActive]}>
                Lower is better
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Chart */}
        <View style={styles.chartSection}>
          <Text style={styles.sectionLabel}>Progress Chart</Text>
          {chartData ? (
            <View style={styles.chartCard}>
              <LineChart
                data={chartData}
                width={screenWidth - 64}
                height={200}
                chartConfig={{
                  backgroundColor: Colors.surfaceContainerLowest,
                  backgroundGradientFrom: Colors.surfaceContainerLowest,
                  backgroundGradientTo: Colors.surfaceContainerLowest,
                  decimalPlaces: 1,
                  color: (opacity = 1) => `rgba(0, 99, 131, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(57, 95, 123, ${opacity})`,
                  style: { borderRadius: Radius.lg },
                  propsForDots: {
                    r: '5',
                    strokeWidth: '2',
                    stroke: Colors.primary,
                    fill: Colors.primaryContainer,
                  },
                }}
                bezier
                style={styles.chart}
              />
            </View>
          ) : (
            <View style={styles.noDataCard}>
              <MaterialIcons name={'bar-chart' as MaterialIconName} size={40} color={Colors.outlineVariant} />
              <Text style={styles.noDataText}>No progress data yet</Text>
              <Text style={styles.noDataSub}>Log progress from the Tracking tab</Text>
            </View>
          )}
        </View>

        {/* Timeline */}
        {goal.progress.length > 0 && (
          <View style={styles.timelineSection}>
            <Text style={styles.sectionLabel}>Progress Timeline</Text>
            {[...goal.progress].reverse().map((entry) => {
              const date = new Date(entry.date);
              // Pair photos to progress entries by matching capture date.
              // A photo only appears in the timeline if it was attached on the
              // same day as this progress entry — no more index drift.
              const photoIndex = goal.photos.findIndex(p => p.date === entry.date);
              const hasPhoto = photoIndex >= 0;
              return (
                <View key={entry.id} style={styles.timelineItem}>
                  <View style={styles.timelineDot} />
                  <View style={styles.timelineContent}>
                    <View style={styles.timelineRow}>
                      <Text style={styles.timelineDate}>
                        {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </Text>
                      <Text style={styles.timelineValue}>
                        {entry.currentValue} {goal.targetUnit}
                      </Text>
                    </View>
                    {hasPhoto && (
                      <TouchableOpacity
                        style={styles.photoThumb}
                        onPress={() => setSelectedPhotoIndex(photoIndex)}
                        activeOpacity={0.85}
                      >
                        <Image source={{ uri: goal.photos[photoIndex].uri }} style={styles.photoThumbImg} />
                        <Text style={styles.photoLabel}>Tap to view</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Photo Modal */}
      <Modal
        visible={selectedPhotoIndex !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPhotoIndex(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalClose} onPress={() => setSelectedPhotoIndex(null)}>
            <MaterialIcons name={'close' as MaterialIconName} size={24} color="#fff" />
          </TouchableOpacity>
          {selectedPhotoIndex !== null && goal.photos[selectedPhotoIndex] && (() => {
            const photo = goal.photos[selectedPhotoIndex];
            // Find a progress entry on the same date for caption metadata
            const matchingEntry = photo.date
              ? goal.progress.find(p => p.date === photo.date)
              : undefined;
            return (
              <View style={styles.modalContent}>
                <Image
                  source={{ uri: photo.uri }}
                  style={styles.modalImage}
                  resizeMode="contain"
                />
                {photo.date && (
                  <Text style={styles.modalMeta}>
                    {new Date(photo.date).toLocaleDateString('en-US', {
                      month: 'long', day: 'numeric', year: 'numeric'
                    })}
                    {matchingEntry ? ` · ${matchingEntry.currentValue} ${goal.targetUnit}` : ''}
                  </Text>
                )}
              </View>
            );
          })()}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 48 },
  loadingState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 16, color: Colors.onSurfaceVariant },
  errorState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  errorText: { fontSize: 18, color: Colors.onSurface, marginBottom: 20, fontWeight: '600' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  backBtn: { padding: 4 },
  backBtnText: { color: Colors.primary, fontSize: 16, fontWeight: '600' },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    margin: 20,
    padding: 22,
    ...Shadows.card,
  },
  goalName: { ...Typography.headlineMd, color: Colors.onSurface, marginBottom: 6 },
  goalDescription: { ...Typography.bodyMd, color: Colors.onSurfaceVariant, marginBottom: 20 },
  metricValue: { ...Typography.displayMd, color: Colors.onSurface, marginBottom: 14 },
  metricUnit: { ...Typography.bodyLg, color: Colors.onSurfaceVariant },
  progressTrack: {
    height: 8,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 4 },
  progressFooter: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  progressPct: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  progressTarget: { fontSize: 13, color: Colors.onSurfaceVariant },
  targetDate: { fontSize: 12, color: Colors.onSurfaceVariant, marginTop: 4 },
  directionToggle: { flexDirection: 'row', gap: 8, marginTop: 14 },
  directionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surfaceContainerLow,
    gap: 6,
  },
  directionBtnActive: { backgroundColor: Colors.primary },
  directionBtnText: {
    ...Typography.labelMd,
    color: Colors.onSurfaceVariant,
    fontWeight: '600',
  },
  directionBtnTextActive: { color: Colors.onPrimary },
  chartSection: { paddingHorizontal: 20, marginBottom: 24 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  chartCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    padding: 12,
    alignItems: 'center',
    ...Shadows.card,
  },
  chart: { borderRadius: Radius.lg },
  noDataCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    padding: 40,
    alignItems: 'center',
    gap: 10,
    ...Shadows.card,
  },
  noDataText: { fontSize: 16, fontWeight: '600', color: Colors.onSurface },
  noDataSub: { fontSize: 13, color: Colors.onSurfaceVariant },
  timelineSection: { paddingHorizontal: 20, marginBottom: 24 },
  timelineItem: { flexDirection: 'row', marginBottom: 16 },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    marginTop: 5,
    marginRight: 14,
  },
  timelineContent: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.lg,
    padding: 14,
    ...Shadows.card,
  },
  timelineRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  timelineDate: { fontSize: 14, fontWeight: '600', color: Colors.onSurface },
  timelineValue: { fontSize: 15, fontWeight: '700', color: Colors.primary },
  photoThumb: { alignItems: 'center', marginTop: 4 },
  photoThumbImg: { width: 110, height: 147, borderRadius: Radius.md, marginBottom: 4 },
  photoLabel: { fontSize: 12, color: Colors.primary, fontWeight: '500' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 16, 27, 0.93)',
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
  modalMeta: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
    marginTop: 16,
    opacity: 0.85,
    textAlign: 'center',
  },
});
