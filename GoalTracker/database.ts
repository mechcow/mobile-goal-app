
import * as SQLite from 'expo-sqlite';
import { Goal, GoalPhoto, GoalProgress, UserProfile } from './types/goals';

// Normalize raw photos JSON to GoalPhoto[]. Tolerates legacy string entries
// (older saves stored bare URIs) by hydrating them with an empty date.
const parsePhotosJson = (raw: unknown): GoalPhoto[] => {
  if (typeof raw !== 'string' || raw.length === 0) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p: any) =>
      typeof p === 'string' ? { uri: p, date: '' } : { uri: String(p?.uri ?? ''), date: String(p?.date ?? '') }
    ).filter(p => p.uri.length > 0);
  } catch (e) {
    console.warn('Failed to parse goal photos:', e);
    return [];
  }
};

let db: any = null;

const getDatabase = () => {
  if (!db) {
    db = SQLite.openDatabaseSync('goals.db');
  }
  return db;
};

export const initDatabase = async () => {
  try {
    await getDatabase().execAsync(
      "CREATE TABLE IF NOT EXISTS goals (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, description TEXT, targetDate TEXT, targetNumber REAL, targetUnit TEXT, completed INTEGER DEFAULT 0, photos TEXT, direction TEXT DEFAULT 'up');"
    );
    await getDatabase().execAsync(
      'CREATE TABLE IF NOT EXISTS goal_progress (id INTEGER PRIMARY KEY AUTOINCREMENT, goalId INTEGER, currentValue REAL, date TEXT, FOREIGN KEY (goalId) REFERENCES goals (id));'
    );
    await getDatabase().execAsync(
      'CREATE TABLE IF NOT EXISTS user_profile (id INTEGER PRIMARY KEY AUTOINCREMENT, fullName TEXT, gender TEXT, age INTEGER, heightValue REAL, heightUnit TEXT, weightValue REAL, weightUnit TEXT, activityLevel TEXT, avatarUri TEXT);'
    );
    // Migration: add `direction` column for databases created before the field existed.
    // SQLite errors if the column already exists, so we swallow that specific failure.
    try {
      await getDatabase().execAsync("ALTER TABLE goals ADD COLUMN direction TEXT DEFAULT 'up';");
    } catch {
      /* column already present — first-run-on-fresh-db path */
    }
    console.log('Database tables created successfully');
  } catch (error) {
    console.error('Error creating database tables:', error);
  }
};

export const saveGoal = async (
  name: string,
  description: string,
  targetDate: string,
  targetNumber: number,
  targetUnit: string,
  direction: 'up' | 'down' = 'up'
) => {
  const result = await getDatabase().runAsync(
    'INSERT INTO goals (name, description, targetDate, targetNumber, targetUnit, completed, direction) VALUES (?, ?, ?, ?, ?, 0, ?);',
    name,
    description,
    targetDate,
    targetNumber,
    targetUnit,
    direction
  );
  console.log('Goal saved successfully with ID:', result.lastInsertRowId);
  return result;
};

export const getGoals = async (): Promise<Goal[]> => {
  const allRows: Goal[] = await getDatabase().getAllAsync('SELECT * FROM goals;');
  console.log('Goals retrieved successfully:', allRows);
  return allRows;
};

export const updateGoalPhotos = async (goalId: number, photos: GoalPhoto[]) => {
  try {
    const photosJson = JSON.stringify(photos);
    await getDatabase().runAsync(
      'UPDATE goals SET photos = ? WHERE id = ?;',
      photosJson,
      goalId
    );
  } catch (error) {
    console.error('Error updating goal photos:', error);
    throw error;
  }
};

export const updateGoalDirection = async (goalId: number, direction: 'up' | 'down') => {
  try {
    await getDatabase().runAsync(
      'UPDATE goals SET direction = ? WHERE id = ?;',
      direction,
      goalId
    );
  } catch (error) {
    console.error('Error updating goal direction:', error);
    throw error;
  }
};

export const saveGoalProgress = async (goalId: number, currentValue: number, date: string) => {
  try {
    await getDatabase().runAsync(
      'INSERT INTO goal_progress (goalId, currentValue, date) VALUES (?, ?, ?);',
      goalId,
      currentValue,
      date
    );
  } catch (error) {
    console.error('Error saving goal progress:', error);
    throw error;
  }
};

export const getGoalProgress = async (goalId: number): Promise<GoalProgress[]> => {
  try {
    const progress: GoalProgress[] = await getDatabase().getAllAsync(
      'SELECT * FROM goal_progress WHERE goalId = ? ORDER BY date ASC;',
      goalId
    );
    return progress;
  } catch (error) {
    console.error('Error retrieving goal progress:', error);
    throw error;
  }
};

export const getGoalWithProgress = async (goalId: number): Promise<any> => {
  try {
    const goal = await getDatabase().getFirstAsync(
      'SELECT * FROM goals WHERE id = ?;',
      goalId
    );

    if (!goal) {
      throw new Error('Goal not found');
    }

    const progress = await getGoalProgress(goalId);
    const photos = parsePhotosJson(goal.photos);

    return {
      ...goal,
      progress,
      photos,
    };
  } catch (error) {
    console.error('Error retrieving goal with progress:', error);
    throw error;
  }
};

export const getGoalPhotos = async (goalId: number): Promise<GoalPhoto[]> => {
  try {
    const row: any = await getDatabase().getFirstAsync(
      'SELECT photos FROM goals WHERE id = ?;',
      goalId
    );
    return parsePhotosJson(row?.photos);
  } catch (e) {
    console.warn('getGoalPhotos error:', e);
    return [];
  }
};

export const deleteGoal = async (goalId: number) => {
  try {
    await getDatabase().runAsync(
      'DELETE FROM goal_progress WHERE goalId = ?;',
      goalId
    );
    await getDatabase().runAsync(
      'DELETE FROM goals WHERE id = ?;',
      goalId
    );
  } catch (error) {
    console.error('Error deleting goal:', error);
    throw error;
  }
};

// ─── User Profile ────────────────────────────────────────────────────────────

export const getUserProfile = async (): Promise<UserProfile | null> => {
  try {
    const profile = await getDatabase().getFirstAsync(
      'SELECT * FROM user_profile LIMIT 1;'
    );
    return profile ?? null;
  } catch (error) {
    console.error('Error retrieving user profile:', error);
    return null;
  }
};

export const saveUserProfile = async (profile: UserProfile): Promise<void> => {
  try {
    const existing = await getUserProfile();
    if (existing) {
      await getDatabase().runAsync(
        'UPDATE user_profile SET fullName=?, gender=?, age=?, heightValue=?, heightUnit=?, weightValue=?, weightUnit=?, activityLevel=?, avatarUri=? WHERE id=?;',
        profile.fullName,
        profile.gender,
        profile.age,
        profile.heightValue,
        profile.heightUnit,
        profile.weightValue,
        profile.weightUnit,
        profile.activityLevel,
        profile.avatarUri ?? null,
        existing.id
      );
    } else {
      await getDatabase().runAsync(
        'INSERT INTO user_profile (fullName, gender, age, heightValue, heightUnit, weightValue, weightUnit, activityLevel, avatarUri) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);',
        profile.fullName,
        profile.gender,
        profile.age,
        profile.heightValue,
        profile.heightUnit,
        profile.weightValue,
        profile.weightUnit,
        profile.activityLevel,
        profile.avatarUri ?? null
      );
    }
    console.log('User profile saved successfully');
  } catch (error) {
    console.error('Error saving user profile:', error);
    throw error;
  }
};
