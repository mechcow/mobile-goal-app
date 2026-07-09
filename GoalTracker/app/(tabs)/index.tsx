import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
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
import { validUnits } from '../../constants/units';
import { deleteGoal, getGoalProgress, getGoals, saveGoal } from '../../database';
import { Goal, GoalWithProgress, ValidationErrors } from '../../types/goals';
import { computeProgressPercentage } from '../../utils/progress';
import { hasValidationErrors, validateGoal } from '../../utils/validation';

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>['name'];

const TIP_CARDS = [
  { icon: 'trending-up' as MaterialIconName, text: 'Consistency is better than intensity.' },
  { icon: 'groups' as MaterialIconName, text: '85% of users hit targets with weekly tracking.' },
  { icon: 'photo-camera' as MaterialIconName, text: "Photos show progress scales can't." },
];

function getGoalIcon(unit: string): MaterialIconName {
  if (['kg', 'lbs'].includes(unit)) return 'fitness-center';
  if (['km', 'miles', 'mins'].includes(unit)) return 'directions-run';
  return 'flag';
}

function emptyGoal(): Partial<Goal> {
  return { name: '', description: '', targetDate: '', targetNumber: 0, targetUnit: '', direction: 'up' };
}

// Sensible default direction per unit: time-based goals usually want "down".
function defaultDirectionForUnit(unit: string): 'up' | 'down' {
  return unit === 'mins' ? 'down' : 'up';
}

export default function GoalsTab() {
  const router = useRouter();
  const [goalsWithProgress, setGoalsWithProgress] = useState<GoalWithProgress[]>([]);
  const [isLoadingGoals, setIsLoadingGoals] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newGoals, setNewGoals] = useState<Partial<Goal>[]>([emptyGoal()]);
  const [showPickers, setShowPickers] = useState<boolean[]>([false]);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors[]>([{}]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchGoals();
    }, [])
  );

  const fetchGoals = async () => {
    try {
      setIsLoadingGoals(true);
      const fetched = await getGoals();
      const withProgress: GoalWithProgress[] = [];
      for (const goal of fetched) {
        const progress = await getGoalProgress(goal.id);
        const latest = progress.length > 0 ? progress[progress.length - 1].currentValue : 0;
        const pct = computeProgressPercentage(latest, goal.targetNumber, goal.direction);
        withProgress.push({ ...goal, progress, latestProgress: latest, progressPercentage: pct });
      }
      setGoalsWithProgress(withProgress);
      if (fetched.length === 0) setShowAddForm(true);
    } catch (e) {
      console.error('fetchGoals error:', e);
    } finally {
      setIsLoadingGoals(false);
    }
  };

  const handleGoalChange = (index: number, field: keyof Goal, value: string | number) => {
    const updated = [...newGoals];
    updated[index] = { ...updated[index], [field]: value };
    // When the user picks a unit, suggest a sensible direction (down for time goals).
    // The toggle remains user-editable afterward.
    if (field === 'targetUnit' && typeof value === 'string') {
      updated[index].direction = defaultDirectionForUnit(value);
    }
    setNewGoals(updated);
    const errs = [...validationErrors];
    errs[index] = validateGoal(updated[index] as Goal);
    setValidationErrors(errs);
  };

  const handleAddAnotherGoal = () => {
    setNewGoals([...newGoals, emptyGoal()]);
    setShowPickers([...showPickers, false]);
    setValidationErrors([...validationErrors, {}]);
  };

  const handleRemoveGoal = (index: number) => {
    setNewGoals(newGoals.filter((_, i) => i !== index));
    setShowPickers(showPickers.filter((_, i) => i !== index));
    setValidationErrors(validationErrors.filter((_, i) => i !== index));
  };

  const onChangeDate = (index: number, event: any, selectedDate?: Date) => {
    setShowPickers(showPickers.map((_, i) => (i === index ? false : _)));
    if (event.type === 'set' && selectedDate) {
      handleGoalChange(index, 'targetDate', selectedDate.toISOString().split('T')[0]);
    }
  };

  const handleShare = async () => {
    if (goalsWithProgress.length === 0) {
      await Share.share({ message: 'I\'m tracking my fitness goals on GoalTracker! 🎯' });
      return;
    }
    const lines = goalsWithProgress.map(g =>
      `• ${g.name}: ${g.progressPercentage.toFixed(0)}% of ${g.targetNumber} ${g.targetUnit}`
    );
    const message = `My GoalTracker goals 🎯\n\n${lines.join('\n')}`;
    await Share.share({ message });
  };

  const handleSaveGoals = async () => {
    const allErrors = newGoals.map(g => validateGoal(g as Goal));
    setValidationErrors(allErrors);
    if (allErrors.some(e => hasValidationErrors(e))) {
      setSubmitMessage({ type: 'error', text: 'Please fix the errors before saving.' });
      return;
    }
    try {
      setIsSubmitting(true);
      setSubmitMessage(null);
      for (const g of newGoals) {
        await saveGoal(g.name!, g.description!, g.targetDate!, g.targetNumber!, g.targetUnit!, g.direction ?? 'up');
      }
      setSubmitMessage({ type: 'success', text: 'Goals saved successfully!' });
      setNewGoals([emptyGoal()]);
      setShowPickers([false]);
      setValidationErrors([{}]);
      setShowAddForm(false);
      setTimeout(() => {
        setSubmitMessage(null);
        fetchGoals();
      }, 1200);
    } catch (e) {
      console.error('saveGoals error:', e);
      setSubmitMessage({ type: 'error', text: 'Failed to save goals. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteGoal = (goal: GoalWithProgress) => {
    Alert.alert(
      'Delete Goal',
      `Delete "${goal.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteGoal(goal.id);
            fetchGoals();
          },
        },
      ]
    );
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

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Your Fitness Goals</Text>
          <Text style={styles.heroSub}>
            Define your path. Let's set your physical benchmarks for the journey ahead.
          </Text>
        </View>

        {/* Existing Goals */}
        {goalsWithProgress.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Active Goals</Text>
            {goalsWithProgress.map(goal => (
              <TouchableOpacity
                key={goal.id}
                style={styles.goalRow}
                onPress={() => router.push(`/goal-detail?goalId=${goal.id}`)}
                activeOpacity={0.8}
              >
                <View style={styles.goalRowIconWrap}>
                  <MaterialIcons name={getGoalIcon(goal.targetUnit)} size={20} color={Colors.primary} />
                </View>
                <View style={styles.goalRowBody}>
                  <Text style={styles.goalRowName}>{goal.name}</Text>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${Math.min(goal.progressPercentage, 100)}%` as any }]} />
                  </View>
                  <Text style={styles.goalRowMeta}>
                    {goal.progressPercentage.toFixed(0)}% · Target: {goal.targetNumber} {goal.targetUnit}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => handleDeleteGoal(goal)} style={styles.deleteBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <MaterialIcons name={'delete-outline' as MaterialIconName} size={18} color={Colors.onSurfaceVariant} />
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Add Goal Toggle */}
        {!showAddForm && (
          <TouchableOpacity style={styles.addGoalBtn} onPress={() => setShowAddForm(true)} activeOpacity={0.85}>
            <MaterialIcons name={'add' as MaterialIconName} size={20} color={Colors.onPrimary} />
            <Text style={styles.addGoalBtnText}>Add New Goal</Text>
          </TouchableOpacity>
        )}

        {/* New Goal Form */}
        {showAddForm && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionLabel}>New Goal</Text>
              {goalsWithProgress.length > 0 && (
                <TouchableOpacity onPress={() => setShowAddForm(false)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              )}
            </View>

            {submitMessage && (
              <View style={[styles.msgBox, submitMessage.type === 'success' ? styles.msgSuccess : styles.msgError]}>
                <Text style={styles.msgText}>{submitMessage.text}</Text>
              </View>
            )}

            {newGoals.map((goal, index) => (
              <View key={index} style={styles.formCard}>
                {index > 0 && (
                  <TouchableOpacity onPress={() => handleRemoveGoal(index)} style={styles.removeGoalBtn}>
                    <Text style={styles.removeGoalText}>Remove</Text>
                  </TouchableOpacity>
                )}

                <Text style={styles.formLabel}>Goal Name</Text>
                <TextInput
                  style={[styles.formInput, validationErrors[index]?.name ? styles.formInputError : null]}
                  placeholder="e.g. Lose weight"
                  placeholderTextColor={Colors.outlineVariant}
                  value={goal.name}
                  onChangeText={v => handleGoalChange(index, 'name', v)}
                />
                {validationErrors[index]?.name ? (
                  <Text style={styles.errorText}>{validationErrors[index].name}</Text>
                ) : null}

                <Text style={styles.formLabel}>Description</Text>
                <TextInput
                  style={[styles.formInput, validationErrors[index]?.description ? styles.formInputError : null]}
                  placeholder="e.g. Get to 75kg by summer"
                  placeholderTextColor={Colors.outlineVariant}
                  value={goal.description}
                  onChangeText={v => handleGoalChange(index, 'description', v)}
                />

                <Text style={styles.formLabel}>Target Date</Text>
                <TouchableOpacity
                  style={[styles.formInput, styles.dateTouchable, validationErrors[index]?.targetDate ? styles.formInputError : null]}
                  onPress={() => setShowPickers(showPickers.map((_, i) => i === index))}
                >
                  <Text style={{ color: goal.targetDate ? Colors.onSurface : Colors.outlineVariant }}>
                    {goal.targetDate || 'Select date'}
                  </Text>
                </TouchableOpacity>
                {showPickers[index] && (
                  <DateTimePicker
                    value={new Date(goal.targetDate || new Date())}
                    mode="date"
                    display="spinner"
                    onChange={(e, d) => onChangeDate(index, e, d)}
                  />
                )}

                <View style={styles.formRow}>
                  <View style={styles.formRowLeft}>
                    <Text style={styles.formLabel}>Target Value</Text>
                    <TextInput
                      style={[styles.formInput, validationErrors[index]?.targetNumber ? styles.formInputError : null]}
                      placeholder="0"
                      placeholderTextColor={Colors.outlineVariant}
                      keyboardType="numeric"
                      value={goal.targetNumber ? goal.targetNumber.toString() : ''}
                      onChangeText={v => handleGoalChange(index, 'targetNumber', parseFloat(v) || 0)}
                    />
                  </View>
                  <View style={styles.formRowRight}>
                    <Text style={styles.formLabel}>Unit</Text>
                    <View style={[styles.pickerWrap, validationErrors[index]?.targetUnit ? styles.formInputError : null]}>
                      <Picker
                        selectedValue={goal.targetUnit}
                        onValueChange={v => handleGoalChange(index, 'targetUnit', v)}
                        style={styles.picker}
                        mode="dropdown"
                      >
                        <Picker.Item label="Unit…" value="" />
                        {validUnits.map(u => (
                          <Picker.Item key={u} label={u} value={u} />
                        ))}
                      </Picker>
                    </View>
                  </View>
                </View>
                {(validationErrors[index]?.targetNumber || validationErrors[index]?.targetUnit) ? (
                  <Text style={styles.errorText}>
                    {validationErrors[index]?.targetNumber || validationErrors[index]?.targetUnit}
                  </Text>
                ) : null}

                <Text style={styles.formLabel}>Goal Type</Text>
                <View style={styles.directionToggle}>
                  <TouchableOpacity
                    style={[styles.directionBtn, (goal.direction ?? 'up') === 'up' && styles.directionBtnActive]}
                    onPress={() => handleGoalChange(index, 'direction', 'up' as any)}
                    activeOpacity={0.85}
                  >
                    <MaterialIcons
                      name={'trending-up' as MaterialIconName}
                      size={18}
                      color={(goal.direction ?? 'up') === 'up' ? Colors.onPrimary : Colors.onSurfaceVariant}
                    />
                    <Text style={[styles.directionBtnText, (goal.direction ?? 'up') === 'up' && styles.directionBtnTextActive]}>
                      Reach higher
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.directionBtn, goal.direction === 'down' && styles.directionBtnActive]}
                    onPress={() => handleGoalChange(index, 'direction', 'down' as any)}
                    activeOpacity={0.85}
                  >
                    <MaterialIcons
                      name={'trending-down' as MaterialIconName}
                      size={18}
                      color={goal.direction === 'down' ? Colors.onPrimary : Colors.onSurfaceVariant}
                    />
                    <Text style={[styles.directionBtnText, goal.direction === 'down' && styles.directionBtnTextActive]}>
                      Reach lower
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            <TouchableOpacity style={styles.addAnotherBtn} onPress={handleAddAnotherGoal}>
              <MaterialIcons name={'add-circle-outline' as MaterialIconName} size={18} color={Colors.primary} />
              <Text style={styles.addAnotherText}>Add Another Goal</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, isSubmitting ? styles.saveBtnDisabled : null]}
              onPress={handleSaveGoals}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              <Text style={styles.saveBtnText}>{isSubmitting ? 'Saving…' : 'Save Goals'}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Tip Cards */}
        <View style={styles.tipsWrap}>
          <Text style={[styles.sectionLabel, { paddingHorizontal: 20 }]}>Tips</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tipsScroll}>
            {TIP_CARDS.map((tip, i) => (
              <View key={i} style={styles.tipCard}>
                <MaterialIcons name={tip.icon} size={26} color={Colors.primary} style={{ marginBottom: 10 }} />
                <Text style={styles.tipText}>{tip.text}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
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
  avatarText: {
    color: Colors.onPrimaryContainer,
    fontWeight: '700',
    fontSize: 13,
  },
  appName: {
    flex: 1,
    textAlign: 'center',
    ...Typography.headlineSm,
    color: Colors.onSurface,
  },
  headerAction: { padding: 4 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 48 },
  hero: {
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 20,
  },
  heroTitle: {
    ...Typography.headlineLg,
    color: Colors.onSurface,
    marginBottom: 8,
  },
  heroSub: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  cancelText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: 12,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    padding: 14,
    marginBottom: 10,
    ...Shadows.card,
  },
  goalRowIconWrap: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  goalRowBody: { flex: 1 },
  goalRowName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.onSurface,
    marginBottom: 6,
  },
  progressTrack: {
    height: 4,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 2,
    marginBottom: 5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  goalRowMeta: {
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  deleteBtn: { padding: 6, marginLeft: 4 },
  addGoalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 15,
    paddingHorizontal: 28,
    marginHorizontal: 20,
    marginBottom: 28,
    ...Shadows.floating,
  },
  addGoalBtnText: {
    color: Colors.onPrimary,
    fontWeight: '700',
    fontSize: 16,
    marginLeft: 8,
  },
  formCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    padding: 20,
    marginBottom: 16,
    ...Shadows.card,
  },
  removeGoalBtn: { alignSelf: 'flex-end', marginBottom: 4 },
  removeGoalText: { color: Colors.error, fontSize: 13, fontWeight: '600' },
  formLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurfaceVariant,
    marginBottom: 6,
    marginTop: 14,
  },
  formInput: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: Colors.onSurface,
  },
  formInputError: { backgroundColor: '#fff0f0' },
  dateTouchable: { justifyContent: 'center' },
  formRow: { flexDirection: 'row', gap: 10 },
  formRowLeft: { flex: 1 },
  formRowRight: { flex: 1 },
  pickerWrap: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  picker: { height: 50, color: Colors.onSurface },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    marginTop: 4,
  },
  directionToggle: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
    marginBottom: 4,
  },
  directionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surfaceContainerLow,
    gap: 6,
  },
  directionBtnActive: {
    backgroundColor: Colors.primary,
  },
  directionBtnText: {
    ...Typography.labelMd,
    color: Colors.onSurfaceVariant,
    fontWeight: '600',
  },
  directionBtnTextActive: {
    color: Colors.onPrimary,
  },
  addAnotherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  addAnotherText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 6,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingVertical: 16,
    alignItems: 'center',
    ...Shadows.floating,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: {
    color: Colors.onPrimary,
    fontWeight: '700',
    fontSize: 16,
  },
  msgBox: {
    borderRadius: Radius.sm,
    padding: 12,
    marginBottom: 12,
  },
  msgSuccess: { backgroundColor: '#d4edda' },
  msgError: { backgroundColor: '#f8d7da' },
  msgText: { fontSize: 14, fontWeight: '500', color: Colors.onSurface },
  tipsWrap: { marginBottom: 16 },
  tipsScroll: { paddingHorizontal: 20, gap: 12 },
  tipCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.xl,
    padding: 18,
    width: 162,
    ...Shadows.card,
  },
  tipText: {
    fontSize: 13,
    color: Colors.onSurface,
    lineHeight: 19,
    fontWeight: '500',
  },
});
