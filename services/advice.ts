import { CLAUDE_API_KEY } from '../constants/config';
import { MealRecord, UserProfile, WeightRecord } from '../types';

export interface HealthAdvice {
    summary: string;
    issues: string[];
    plans: {
        id: string;
        title: string;
        description: string;
        actions: string[];
    }[];
}

export async function generateWeeklyAdvice(
    meals: MealRecord[],
    profile: UserProfile,
    weightRecords: WeightRecord[],
    calorieTarget: number
): Promise<HealthAdvice> {
    const totalDays = 7;
    const avgCalories = meals.reduce((sum, m) => sum + m.totalCalories, 0) / totalDays;
    const avgProtein = meals.reduce((sum, m) =>
        sum + m.foods.reduce((s, f) => s + f.protein, 0), 0) / totalDays;
    const avgCarbs = meals.reduce((sum, m) =>
        sum + m.foods.reduce((s, f) => s + f.carbs, 0), 0) / totalDays;
    const avgFat = meals.reduce((sum, m) =>
        sum + m.foods.reduce((s, f) => s + f.fat, 0), 0) / totalDays;

    const latestWeight = weightRecords.length > 0
        ? weightRecords[weightRecords.length - 1].weight
        : profile.weight;

    const prompt = `You are a professional nutritionist. Analyze this user's weekly health data and provide personalized advice.

User Profile:
- Name: ${profile.name}
- Age: ${profile.age}, Gender: ${profile.gender}
- Height: ${profile.height}cm, Current Weight: ${latestWeight}kg, Goal Weight: ${profile.goalWeight}kg
- Goal: ${profile.goal}
- Daily Calorie Target: ${calorieTarget} kcal

This Week's Average (per day):
- Calories: ${Math.round(avgCalories)} kcal
- Protein: ${Math.round(avgProtein)}g
- Carbs: ${Math.round(avgCarbs)}g
- Fat: ${Math.round(avgFat)}g
- Total meals logged: ${meals.length}

Return ONLY this JSON format, no other text:
{
  "summary": "2-3 sentence overview of their week",
  "issues": [
    "specific issue 1",
    "specific issue 2"
  ],
  "plans": [
    {
      "id": "1",
      "title": "Plan name (max 5 words)",
      "description": "One sentence describing this approach",
      "actions": [
        "Specific action 1",
        "Specific action 2",
        "Specific action 3"
      ]
    },
    {
      "id": "2",
      "title": "Plan name (max 5 words)",
      "description": "One sentence describing this approach",
      "actions": [
        "Specific action 1",
        "Specific action 2",
        "Specific action 3"
      ]
    },
    {
      "id": "3",
      "title": "Plan name (max 5 words)",
      "description": "One sentence describing this approach",
      "actions": [
        "Specific action 1",
        "Specific action 2",
        "Specific action 3"
      ]
    }
  ]
}`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': CLAUDE_API_KEY,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1000,
            messages: [
                {
                    role: 'user',
                    content: prompt,
                },
            ],
        }),
    });

    if (!response.ok) {
        throw new Error('Failed to generate advice');
    }

    const data = await response.json();
    return JSON.parse(data.content[0].text);
}