import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HealthAdvice, generateWeeklyAdvice } from '../services/advice';
import { MealRecord, UserProfile, WeightRecord } from '../types';

const ADVICE_KEY = 'weekly_advice';
const SELECTED_PLAN_KEY = 'selected_plan';

interface AdviceStore {
    advice: HealthAdvice | null;
    selectedPlanId: string | null;
    isLoading: boolean;
    lastGenerated: number | null;
    loadAdvice: () => Promise<void>;
    generateAdvice: (
        meals: MealRecord[],
        profile: UserProfile,
        weightRecords: WeightRecord[],
        calorieTarget: number
    ) => Promise<void>;
    selectPlan: (planId: string) => Promise<void>;
}

export const useAdviceStore = create<AdviceStore>((set, get) => ({
    advice: null,
    selectedPlanId: null,
    isLoading: false,
    lastGenerated: null,

    loadAdvice: async () => {
        const adviceData = await AsyncStorage.getItem(ADVICE_KEY);
        const planData = await AsyncStorage.getItem(SELECTED_PLAN_KEY);
        if (adviceData) {
            const parsed = JSON.parse(adviceData);
            set({
                advice: parsed.advice,
                lastGenerated: parsed.timestamp,
                selectedPlanId: planData || null,
            });
        }
    },

    generateAdvice: async (meals, profile, weightRecords, calorieTarget) => {
        set({ isLoading: true });
        try {
            const advice = await generateWeeklyAdvice(
                meals,
                profile,
                weightRecords,
                calorieTarget
            );
            const timestamp = Date.now();
            await AsyncStorage.setItem(
                ADVICE_KEY,
                JSON.stringify({ advice, timestamp })
            );
            set({ advice, lastGenerated: timestamp, isLoading: false });
        } catch (error) {
            set({ isLoading: false });
            throw error;
        }
    },

    selectPlan: async (planId: string) => {
        await AsyncStorage.setItem(SELECTED_PLAN_KEY, planId);
        set({ selectedPlanId: planId });
    },
}));