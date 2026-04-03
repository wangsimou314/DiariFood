import AsyncStorage from '@react-native-async-storage/async-storage';
import { SavedFood, FoodItem } from '../types';

const SAVED_FOODS_KEY = 'saved_foods';

export async function getSavedFoods(): Promise<SavedFood[]> {
    const data = await AsyncStorage.getItem(SAVED_FOODS_KEY);
    if (!data) return [];
    const foods: SavedFood[] = JSON.parse(data);
    return foods.sort((a, b) => b.usageCount - a.usageCount);
}

export async function saveFood(food: FoodItem): Promise<void> {
    const existing = await getSavedFoods();
    const found = existing.find((f) => f.name.toLowerCase() === food.name.toLowerCase());
    if (found) {
        found.usageCount += 1;
        found.lastUsed = Date.now();
        found.calories = food.calories;
        found.protein = food.protein;
        found.fat = food.fat;
        found.carbs = food.carbs;
        found.fiber = food.fiber || 0;
        found.sugar = food.sugar || 0;
        found.sodium = food.sodium || 0;
        found.weight = food.weight;
    } else {
        existing.push({
            id: Date.now().toString(),
            name: food.name,
            calories: food.calories,
            protein: food.protein,
            fat: food.fat,
            carbs: food.carbs,
            fiber: food.fiber || 0,
            sugar: food.sugar || 0,
            sodium: food.sodium || 0,
            weight: food.weight,
            usageCount: 1,
            lastUsed: Date.now(),
        });
    }
    await AsyncStorage.setItem(SAVED_FOODS_KEY, JSON.stringify(existing));
}

export async function deleteSavedFood(id: string): Promise<void> {
    const existing = await getSavedFoods();
    const updated = existing.filter((f) => f.id !== id);
    await AsyncStorage.setItem(SAVED_FOODS_KEY, JSON.stringify(updated));
}

export async function searchFoodByText(query: string, apiKey: string): Promise<FoodItem[]> {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1000,
            messages: [
                {
                    role: 'user',
                    content: `You are a nutritionist. The user wants to log this food: "${query}".
Estimate the nutrition for a standard serving size.
Return ONLY this JSON, no other text:
{
  "foods": [
    {
      "id": "1",
      "name": "${query}",
      "weight": 100,
      "calories": 0,
      "protein": 0,
      "fat": 0,
      "carbs": 0,
      "fiber": 0,
      "sugar": 0,
      "sodium": 0,
      "confidence": 0.8
    }
  ]
}`,
                },
            ],
        }),
    });

    if (!response.ok) throw new Error('Search failed');
    const data = await response.json();
    const result = JSON.parse(data.content[0].text);
    return result.foods;
}

export async function lookupBarcode(barcode: string): Promise<FoodItem | null> {
    try {
        const response = await fetch(
            `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`
        );
        const data = await response.json();

        if (data.status !== 1 || !data.product) return null;

        const p = data.product;
        const nutrients = p.nutriments || {};

        return {
            id: barcode,
            name: p.product_name || p.abbreviated_product_name || 'Unknown Product',
            weight: nutrients.serving_size ? parseFloat(nutrients.serving_size) : 100,
            calories: Math.round(nutrients['energy-kcal_serving'] || nutrients['energy-kcal_100g'] || 0),
            protein: Math.round(nutrients.proteins_serving || nutrients.proteins_100g || 0),
            fat: Math.round(nutrients.fat_serving || nutrients.fat_100g || 0),
            carbs: Math.round(nutrients.carbohydrates_serving || nutrients.carbohydrates_100g || 0),
            fiber: Math.round(nutrients.fiber_serving || nutrients.fiber_100g || 0),
            sugar: Math.round(nutrients.sugars_serving || nutrients.sugars_100g || 0),
            sodium: Math.round((nutrients.sodium_serving || nutrients.sodium_100g || 0) * 1000),
            confidence: 1.0,
        };
    } catch {
        return null;
    }
}