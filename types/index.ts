export interface FoodItem {
    id: string;
    name: string;
    weight: number;
    calories: number;
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
    sugar: number;
    sodium: number;
    confidence: number;
}

export interface MealRecord {
    id: string;
    timestamp: number;
    mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    imageUri: string;
    foods: FoodItem[];
    totalCalories: number;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface UserProfile {
    name: string;
    gender: 'male' | 'female';
    age: number;
    height: number;
    weight: number;
    activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'veryActive';
    goal: 'lose' | 'maintain' | 'gain';
    goalWeight: number;
}

export interface WeightRecord {
    id: string;
    timestamp: number;
    weight: number;
}

export interface ExerciseRecord {
    id: string;
    timestamp: number;
    type: string;
    duration: number;
    caloriesBurned: number;
}

export interface WaterRecord {
    id: string;
    timestamp: number;
    amount: number;
}

export interface SavedFood {
    id: string;
    name: string;
    calories: number;
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
    sugar: number;
    sodium: number;
    weight: number;
    usageCount: number;
    lastUsed: number;
}

export interface BarcodeFood {
    barcode: string;
    name: string;
    calories: number;
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
    sugar: number;
    sodium: number;
    weight: number;
}