import { create } from 'zustand';
import { MealRecord, FoodItem, MealType } from '../types';
import { getTodayMeals, saveMeal, deleteMeal } from '../services/storage';
import { DAILY_CALORIE_GOAL } from '../constants/config';

interface DailyStore {
    meals: MealRecord[];
    totalCalories: number;
    calorieGoal: number;
    isLoading: boolean;
    loadTodayMeals: () => Promise<void>;
    addMeal: (meal: MealRecord) => Promise<void>;
    addFoodsAsMeal: (foods: FoodItem[], mealType: MealType) => Promise<void>;
    removeMeal: (id: string) => Promise<void>;
}

export const useDailyStore = create<DailyStore>((set, get) => ({
    meals: [],
    totalCalories: 0,
    calorieGoal: DAILY_CALORIE_GOAL,
    isLoading: false,

    loadTodayMeals: async () => {
        set({ isLoading: true });
        const meals = await getTodayMeals();
        const totalCalories = meals.reduce((sum, meal) => sum + meal.totalCalories, 0);
        set({ meals, totalCalories, isLoading: false });
    },

    addMeal: async (meal: MealRecord) => {
        await saveMeal(meal);
        await get().loadTodayMeals();
    },

    addFoodsAsMeal: async (foods: FoodItem[], mealType: MealType) => {
        const totalCalories = foods.reduce((sum, f) => sum + f.calories, 0);
        const meal: MealRecord = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            mealType,
            imageUri: '',
            foods,
            totalCalories,
        };
        await saveMeal(meal);
        await get().loadTodayMeals();
    },

    removeMeal: async (id: string) => {
        await deleteMeal(id);
        await get().loadTodayMeals();
    },
}));