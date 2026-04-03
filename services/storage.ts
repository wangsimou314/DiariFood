import AsyncStorage from '@react-native-async-storage/async-storage';
import { MealRecord, FoodItem } from '../types';
import { saveFood } from './savedFoods';

const MEALS_KEY = 'meals';

export async function saveMeal(meal: MealRecord): Promise<void> {
    const existing = await getMeals();
    const updated = [meal, ...existing];
    await AsyncStorage.setItem(MEALS_KEY, JSON.stringify(updated));
    // 自动保存食物到收藏
    for (const food of meal.foods) {
        await saveFood(food);
    }
}

export async function getMeals(): Promise<MealRecord[]> {
    const data = await AsyncStorage.getItem(MEALS_KEY);
    return data ? JSON.parse(data) : [];
}

export async function getTodayMeals(): Promise<MealRecord[]> {
    const meals = await getMeals();
    const today = new Date();
    return meals.filter(meal => {
        const mealDate = new Date(meal.timestamp);
        return (
            mealDate.getDate() === today.getDate() &&
            mealDate.getMonth() === today.getMonth() &&
            mealDate.getFullYear() === today.getFullYear()
        );
    });
}

export async function deleteMeal(id: string): Promise<void> {
    const meals = await getMeals();
    const updated = meals.filter(meal => meal.id !== id);
    await AsyncStorage.setItem(MEALS_KEY, JSON.stringify(updated));
}