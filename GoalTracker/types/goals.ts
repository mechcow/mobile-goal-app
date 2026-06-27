export interface Goal {
    id: number;
    name: string;
    description: string;
    targetDate: string;
    targetNumber: number;
    targetUnit: string;
    direction?: 'up' | 'down'; // 'up' = more is better (default), 'down' = less is better
    completed?: number; // 0 = not completed, 1 = completed
    photos?: GoalPhoto[]; // array of photo entries (uri + capture date)
}

export interface GoalPhoto {
    uri: string;
    date: string; // ISO date (YYYY-MM-DD) captured at attach time
}

export interface ValidationErrors {
    name?: string;
    description?: string;
    targetDate?: string;
    targetNumber?: string;
    targetUnit?: string;
}

export interface GoalProgress {
    id: number;
    goalId: number;
    currentValue: number;
    date: string;
}

export interface GoalWithProgress extends Goal {
    progress: GoalProgress[];
    latestProgress?: number;
    progressPercentage: number;
}

export interface UserProfile {
    id?: number;
    fullName: string;
    gender: string;           // 'female' | 'male' | 'nonbinary' | 'prefer_not'
    age: number;
    heightValue: number;
    heightUnit: 'cm' | 'ft';
    weightValue: number;
    weightUnit: 'kg' | 'lbs';
    activityLevel: string;    // 'sedentary' | 'moderate' | 'active' | 'elite'
    avatarUri?: string;
}
