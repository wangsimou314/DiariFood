import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile, WeightRecord, ExerciseRecord, WaterRecord } from '../types';
import {
    calculateDailyCalorieTarget,
    calculateWaterTarget,
} from '../services/healthCalc';

const PROFILE_KEY = 'user_profile';
const WEIGHT_KEY = 'weight_records';
const EXERCISE_KEY = 'exercise_records';
const WATER_KEY = 'water_records';

interface UserStore {
    profile: UserProfile | null;
    weightRecords: WeightRecord[];
    exerciseRecords: ExerciseRecord[];
    waterRecords: WaterRecord[];
    todayWater: number;
    todayExerciseCalories: number;
    isProfileComplete: boolean;
    loadProfile: () => Promise<void>;
    saveProfile: (profile: UserProfile) => Promise<void>;
    addWeightRecord: (weight: number) => Promise<void>;
    deleteWeightRecord: (id: string) => Promise<void>;
    addExerciseRecord: (type: string, duration: number, caloriesBurned: number) => Promise<void>;
    addWater: (amount: number) => Promise<void>;
    deleteWaterRecord: (id: string) => Promise<void>;
    getDailyCalorieTarget: () => number;
    getWaterTarget: () => number;
    getTodayExerciseCalories: () => number;
}

export const useUserStore = create<UserStore>((set, get) => ({
    profile: null,
    weightRecords: [],
    exerciseRecords: [],
    waterRecords: [],
    todayWater: 0,
    todayExerciseCalories: 0,
    isProfileComplete: false,

    loadProfile: async () => {
        const profileData = await AsyncStorage.getItem(PROFILE_KEY);
        const weightData = await AsyncStorage.getItem(WEIGHT_KEY);
        const exerciseData = await AsyncStorage.getItem(EXERCISE_KEY);
        const waterData = await AsyncStorage.getItem(WATER_KEY);

        const profile = profileData ? JSON.parse(profileData) : null;
        const weightRecords = weightData ? JSON.parse(weightData) : [];
        const exerciseRecords = exerciseData ? JSON.parse(exerciseData) : [];
        const waterRecords = waterData ? JSON.parse(waterData) : [];

        const today = new Date();
        const todayWater = waterRecords
            .filter((r: WaterRecord) => new Date(r.timestamp).toDateString() === today.toDateString())
            .reduce((sum: number, r: WaterRecord) => sum + r.amount, 0);

        const todayExerciseCalories = exerciseRecords
            .filter((r: ExerciseRecord) => new Date(r.timestamp).toDateString() === today.toDateString())
            .reduce((sum: number, r: ExerciseRecord) => sum + r.caloriesBurned, 0);

        set({
            profile,
            weightRecords,
            exerciseRecords,
            waterRecords,
            todayWater,
            todayExerciseCalories,
            isProfileComplete: !!profile,
        });
    },

    saveProfile: async (profile: UserProfile) => {
        await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
        set({ profile, isProfileComplete: true });
    },

    addWeightRecord: async (weight: number) => {
        const record: WeightRecord = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            weight,
        };
        const records = [...get().weightRecords, record];
        await AsyncStorage.setItem(WEIGHT_KEY, JSON.stringify(records));
        set({ weightRecords: records });
    },

    deleteWeightRecord: async (id: string) => {
        const records = get().weightRecords.filter((r) => r.id !== id);
        await AsyncStorage.setItem(WEIGHT_KEY, JSON.stringify(records));
        set({ weightRecords: records });
    },

    addExerciseRecord: async (type: string, duration: number, caloriesBurned: number) => {
        const record: ExerciseRecord = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            type,
            duration,
            caloriesBurned,
        };
        const records = [...get().exerciseRecords, record];
        await AsyncStorage.setItem(EXERCISE_KEY, JSON.stringify(records));
        set({
            exerciseRecords: records,
            todayExerciseCalories: get().todayExerciseCalories + caloriesBurned,
        });
    },

    addWater: async (amount: number) => {
        const record: WaterRecord = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            amount,
        };
        const records = [...get().waterRecords, record];
        await AsyncStorage.setItem(WATER_KEY, JSON.stringify(records));
        set({
            waterRecords: records,
            todayWater: get().todayWater + amount,
        });
    },

    deleteWaterRecord: async (id: string) => {
        const records = get().waterRecords.filter((r) => r.id !== id);
        await AsyncStorage.setItem(WATER_KEY, JSON.stringify(records));
        const today = new Date();
        const todayWater = records
            .filter((r: WaterRecord) => new Date(r.timestamp).toDateString() === today.toDateString())
            .reduce((sum: number, r: WaterRecord) => sum + r.amount, 0);
        set({ waterRecords: records, todayWater });
    },

    getDailyCalorieTarget: () => {
        const { profile } = get();
        if (!profile) return 2000;
        return calculateDailyCalorieTarget(profile);
    },

    getWaterTarget: () => {
        const { profile } = get();
        if (!profile) return 2000;
        return calculateWaterTarget(profile);
    },

    getTodayExerciseCalories: () => get().todayExerciseCalories,
}));