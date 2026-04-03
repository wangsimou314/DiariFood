import { UserProfile } from '../types';

export function calculateBMR(profile: UserProfile): number {
    const { gender, age, height, weight } = profile;
    if (gender === 'male') {
        return 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
        return 10 * weight + 6.25 * height - 5 * age - 161;
    }
}

export function calculateTDEE(profile: UserProfile): number {
    const bmr = calculateBMR(profile);
    const activityMultipliers = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        active: 1.725,
        veryActive: 1.9,
    };
    return Math.round(bmr * activityMultipliers[profile.activityLevel]);
}

export function calculateDailyCalorieTarget(profile: UserProfile): number {
    const tdee = calculateTDEE(profile);
    if (profile.goal === 'lose') return tdee - 500;
    if (profile.goal === 'gain') return tdee + 300;
    return tdee;
}

export function calculateWeeklyChange(profile: UserProfile): number {
    const tdee = calculateTDEE(profile);
    const target = calculateDailyCalorieTarget(profile);
    const dailyDiff = target - tdee;
    return Math.round((dailyDiff * 7) / 7700 * 10) / 10;
}

export function calculateDaysToGoal(profile: UserProfile): number | null {
    const weeklyChange = calculateWeeklyChange(profile);
    if (weeklyChange === 0) return null;
    const diff = profile.goalWeight - profile.weight;
    if (
        (diff > 0 && weeklyChange < 0) ||
        (diff < 0 && weeklyChange > 0)
    ) return null;
    return Math.abs(Math.round((diff / weeklyChange) * 7));
}

export function calculateBMI(profile: UserProfile): number {
    const heightM = profile.height / 100;
    return Math.round((profile.weight / (heightM * heightM)) * 10) / 10;
}

export function getBMICategory(bmi: number): string {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
}

export function calculateWaterTarget(profile: UserProfile): number {
    return Math.round(profile.weight * 35);
}

export function calculateMacroTargets(profile: UserProfile): {
    protein: number;
    fat: number;
    carbs: number;
} {
    const calories = calculateDailyCalorieTarget(profile);
    const protein = Math.round((calories * 0.3) / 4);
    const fat = Math.round((calories * 0.25) / 9);
    const carbs = Math.round((calories * 0.45) / 4);
    return { protein, fat, carbs };
}