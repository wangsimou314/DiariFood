import { CLAUDE_API_KEY } from '../constants/config';
import { FoodItem } from '../types';

const SYSTEM_PROMPT = `You are a professional nutritionist and food recognition expert.
The user will send you a photo. First determine if the image contains food.

If the image does NOT contain food, return exactly:
{
  "error": "no_food",
  "message": "No food detected in this image. Please take a photo of your meal."
}

If the image contains food, identify all items and return ONLY:
{
  "foods": [
    {
      "id": "1",
      "name": "Peanut butter toast",
      "weight": 120,
      "calories": 320,
      "protein": 10,
      "fat": 14,
      "carbs": 38,
      "fiber": 3,
      "sugar": 5,
      "sodium": 200,
      "confidence": 0.9
    }
  ],
  "totalCalories": 320
}

Return JSON only, no other text.`;

export async function recognizeFood(imageBase64: string): Promise<FoodItem[]> {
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
            system: SYSTEM_PROMPT,
            messages: [
                {
                    role: 'user',
                    content: [
                        {
                            type: 'image',
                            source: {
                                type: 'base64',
                                media_type: 'image/jpeg',
                                data: imageBase64,
                            },
                        },
                        {
                            type: 'text',
                            text: 'Please identify the food in this image and calculate calories and nutrition.',
                        },
                    ],
                },
            ],
        }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        console.log('API response error:', response.status, errorText);
        throw new Error(`API error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const result = JSON.parse(data.content[0].text);

    if (result.error === 'no_food') {
        throw new Error(result.message);
    }

    return result.foods;
}