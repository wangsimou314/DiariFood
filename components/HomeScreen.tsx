import { useEffect, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
} from 'react-native';
import { useDailyStore } from '../store/dailyStore';
import { useUserStore } from '../store/userStore';
import { MEAL_TYPES } from '../constants/config';
import { MealRecord, MealType } from '../types';
import { calculateMacroTargets } from '../services/healthCalc';

const C = {
    bg: '#F5F5F3',
    card: '#FFFFFF',
    text: '#2C3E50',
    textLight: '#8E9BAE',
    textMuted: '#B8C1CC',
    gold: '#C9A96E',
    goldLight: '#F5EFE6',
    border: '#EEEEEA',
    red: '#C0392B',
};

export default function HomeScreen() {
    const { meals, totalCalories, loadTodayMeals, removeMeal } = useDailyStore();
    const {
        profile,
        todayWater,
        todayExerciseCalories,
        loadProfile,
        getDailyCalorieTarget,
        getWaterTarget,
    } = useUserStore();

    const [expandedMealTypes, setExpandedMealTypes] = useState<Record<string, boolean>>({
        breakfast: true,
        lunch: true,
        dinner: true,
        snack: true,
    });

    useEffect(() => {
        loadTodayMeals();
        loadProfile();
    }, []);

    const toggleMealType = (type: string) => {
        setExpandedMealTypes((prev) => ({ ...prev, [type]: !prev[type] }));
    };

    const calorieTarget = getDailyCalorieTarget();
    const netCalories = totalCalories - todayExerciseCalories;
    const remaining = calorieTarget - netCalories;
    const percentage = Math.min((netCalories / calorieTarget) * 100, 100);
    const waterTarget = getWaterTarget();
    const waterPercentage = Math.min((todayWater / waterTarget) * 100, 100);

    const totalProtein = meals.reduce((sum, m) => sum + m.foods.reduce((s, f) => s + (f.protein || 0), 0), 0);
    const totalFat = meals.reduce((sum, m) => sum + m.foods.reduce((s, f) => s + (f.fat || 0), 0), 0);
    const totalCarbs = meals.reduce((sum, m) => sum + m.foods.reduce((s, f) => s + (f.carbs || 0), 0), 0);
    const totalFiber = meals.reduce((sum, m) => sum + m.foods.reduce((s, f) => s + (f.fiber || 0), 0), 0);
    const totalSugar = meals.reduce((sum, m) => sum + m.foods.reduce((s, f) => s + (f.sugar || 0), 0), 0);
    const totalSodium = meals.reduce((sum, m) => sum + m.foods.reduce((s, f) => s + (f.sodium || 0), 0), 0);

    const macroTargets = profile ? calculateMacroTargets(profile) : { protein: 150, fat: 65, carbs: 250 };

    // 按餐次分组
    const mealGroups = (Object.keys(MEAL_TYPES) as MealType[]).map((type) => ({
        type,
        label: MEAL_TYPES[type],
        meals: meals.filter((m) => m.mealType === type),
        totalCalories: meals
            .filter((m) => m.mealType === type)
            .reduce((sum, m) => sum + m.totalCalories, 0),
    })).filter((g) => g.meals.length > 0);

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

            <View style={styles.header}>
                <Text style={styles.headerDate}>
                    {new Date().toLocaleDateString('en-NZ', { weekday: 'long' }).toUpperCase()}
                </Text>
                <Text style={styles.headerFull}>
                    {new Date().toLocaleDateString('en-NZ', { month: 'long', day: 'numeric' })}
                </Text>
            </View>

            <View style={styles.card}>
                <View style={styles.calorieMain}>
                    <Text style={[styles.remainingNumber, remaining < 0 && { color: C.red }]}>
                        {Math.abs(remaining)}
                    </Text>
                    <Text style={styles.remainingLabel}>
                        {remaining < 0 ? 'over goal' : 'kcal remaining'}
                    </Text>
                </View>

                <View style={styles.calorieStats}>
                    <View style={styles.calorieStat}>
                        <Text style={styles.calorieStatValue}>{totalCalories}</Text>
                        <Text style={styles.calorieStatLabel}>eaten</Text>
                    </View>
                    <View style={styles.calorieDivider} />
                    <View style={styles.calorieStat}>
                        <Text style={styles.calorieStatValue}>{todayExerciseCalories}</Text>
                        <Text style={styles.calorieStatLabel}>burned</Text>
                    </View>
                    <View style={styles.calorieDivider} />
                    <View style={styles.calorieStat}>
                        <Text style={styles.calorieStatValue}>{calorieTarget}</Text>
                        <Text style={styles.calorieStatLabel}>goal</Text>
                    </View>
                </View>

                <View style={styles.progressTrack}>
                    <View style={[
                        styles.progressFill,
                        { width: `${percentage}%` },
                        percentage >= 100 && { backgroundColor: C.red },
                    ]} />
                </View>
            </View>

            <View style={styles.card}>
                <Text style={styles.cardLabel}>NUTRITION</Text>
                <View style={styles.macroRow}>
                    {[
                        { label: 'Protein', value: Math.round(totalProtein), target: macroTargets.protein, unit: 'g' },
                        { label: 'Carbs', value: Math.round(totalCarbs), target: macroTargets.carbs, unit: 'g' },
                        { label: 'Fat', value: Math.round(totalFat), target: macroTargets.fat, unit: 'g' },
                    ].map((macro) => (
                        <View key={macro.label} style={styles.macroItem}>
                            <Text style={styles.macroValue}>{macro.value}{macro.unit}</Text>
                            <View style={styles.macroTrack}>
                                <View style={[
                                    styles.macroFill,
                                    { width: `${Math.min((macro.value / macro.target) * 100, 100)}%` },
                                ]} />
                            </View>
                            <Text style={styles.macroLabel}>{macro.label}</Text>
                            <Text style={styles.macroTarget}>of {macro.target}{macro.unit}</Text>
                        </View>
                    ))}
                </View>

                <View style={styles.microRow}>
                    {[
                        { label: 'Fiber', value: Math.round(totalFiber), unit: 'g' },
                        { label: 'Sugar', value: Math.round(totalSugar), unit: 'g' },
                        { label: 'Sodium', value: Math.round(totalSodium), unit: 'mg' },
                    ].map((micro, i) => (
                        <View key={micro.label} style={[styles.microItem, i < 2 && styles.microBorder]}>
                            <Text style={styles.microValue}>{micro.value}{micro.unit}</Text>
                            <Text style={styles.microLabel}>{micro.label}</Text>
                        </View>
                    ))}
                </View>
            </View>

            <View style={styles.card}>
                <View style={styles.waterRow}>
                    <Text style={styles.cardLabel}>HYDRATION</Text>
                    <Text style={styles.waterValue}>{todayWater} / {waterTarget} ml</Text>
                </View>
                <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${waterPercentage}%`, backgroundColor: '#7EB5C8' }]} />
                </View>
            </View>

            <Text style={styles.sectionTitle}>TODAY'S MEALS</Text>

            {mealGroups.length === 0 ? (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyIcon}>◎</Text>
                    <Text style={styles.emptyText}>No meals recorded</Text>
                    <Text style={styles.emptySubtext}>Tap the button below to snap your meal</Text>
                </View>
            ) : (
                mealGroups.map((group) => (
                    <View key={group.type} style={styles.mealCard}>
                        <TouchableOpacity
                            style={styles.mealHeader}
                            onPress={() => toggleMealType(group.type)}
                        >
                            <View style={styles.mealHeaderLeft}>
                                <Text style={styles.mealType}>{group.label.toUpperCase()}</Text>
                                <Text style={styles.mealCalories}>{group.totalCalories} kcal</Text>
                            </View>
                            <Text style={styles.mealChevron}>
                                {expandedMealTypes[group.type] ? '↑' : '↓'}
                            </Text>
                        </TouchableOpacity>

                        {expandedMealTypes[group.type] && (
                            <View>
                                <View style={styles.mealDivider} />
                                {group.meals.map((meal: MealRecord) => (
                                    <View key={meal.id} style={styles.mealEntry}>
                                        {meal.foods.map((food, index) => (
                                            <View key={index} style={styles.foodRow}>
                                                <Text style={styles.foodName}>{food.name}</Text>
                                                <Text style={styles.foodCal}>{food.calories} kcal</Text>
                                            </View>
                                        ))}
                                        <TouchableOpacity onPress={() => removeMeal(meal.id)}>
                                            <Text style={styles.removeText}>Remove</Text>
                                        </TouchableOpacity>
                                        {group.meals.indexOf(meal) < group.meals.length - 1 && (
                                            <View style={styles.entryDivider} />
                                        )}
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>
                ))
            )}

            <View style={{ height: 20 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
    headerDate: { fontSize: 11, letterSpacing: 2, color: C.gold, fontWeight: '600' },
    headerFull: { fontSize: 26, fontWeight: '300', color: C.text, marginTop: 2 },

    card: {
        backgroundColor: C.card,
        marginHorizontal: 16,
        marginBottom: 12,
        borderRadius: 12,
        padding: 20,
        shadowColor: '#000',
        shadowOpacity: 0.04,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
    },
    cardLabel: { fontSize: 10, letterSpacing: 2, color: C.textMuted, fontWeight: '600', marginBottom: 16 },

    calorieMain: { alignItems: 'center', marginBottom: 24 },
    remainingNumber: { fontSize: 56, fontWeight: '200', color: C.text, letterSpacing: -2 },
    remainingLabel: { fontSize: 12, color: C.textLight, letterSpacing: 1, marginTop: 4 },

    calorieStats: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
    calorieStat: { flex: 1, alignItems: 'center' },
    calorieDivider: { width: 1, backgroundColor: C.border },
    calorieStatValue: { fontSize: 18, fontWeight: '500', color: C.text },
    calorieStatLabel: { fontSize: 11, color: C.textMuted, marginTop: 3, letterSpacing: 0.5 },

    progressTrack: { height: 2, backgroundColor: C.border, borderRadius: 1, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: C.gold, borderRadius: 1 },

    macroRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
    macroItem: { flex: 1, alignItems: 'center', gap: 6 },
    macroValue: { fontSize: 18, fontWeight: '500', color: C.text },
    macroTrack: { width: '70%', height: 2, backgroundColor: C.border, borderRadius: 1, overflow: 'hidden' },
    macroFill: { height: '100%', backgroundColor: C.gold, borderRadius: 1 },
    macroLabel: { fontSize: 11, color: C.textLight },
    macroTarget: { fontSize: 10, color: C.textMuted },

    microRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.border, paddingTop: 16 },
    microItem: { flex: 1, alignItems: 'center' },
    microBorder: { borderRightWidth: 1, borderRightColor: C.border },
    microValue: { fontSize: 15, fontWeight: '500', color: C.text, marginBottom: 4 },
    microLabel: { fontSize: 10, letterSpacing: 1, color: C.textMuted },

    waterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    waterValue: { fontSize: 13, color: C.textLight },

    sectionTitle: {
        fontSize: 10,
        letterSpacing: 2,
        color: C.textMuted,
        fontWeight: '600',
        marginHorizontal: 20,
        marginBottom: 10,
        marginTop: 4,
    },

    emptyState: { alignItems: 'center', paddingVertical: 48 },
    emptyIcon: { fontSize: 32, color: C.textMuted, marginBottom: 12 },
    emptyText: { fontSize: 15, color: C.textLight, marginBottom: 4 },
    emptySubtext: { fontSize: 13, color: C.textMuted },

    mealCard: {
        backgroundColor: C.card,
        marginHorizontal: 16,
        marginBottom: 10,
        borderRadius: 12,
        padding: 16,
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowRadius: 6,
        elevation: 1,
    },
    mealHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    mealHeaderLeft: { flex: 1 },
    mealType: { fontSize: 10, letterSpacing: 2, color: C.gold, fontWeight: '600', marginBottom: 2 },
    mealCalories: { fontSize: 15, fontWeight: '300', color: C.text },
    mealChevron: { fontSize: 14, color: C.textMuted },
    mealDivider: { height: 1, backgroundColor: C.border, marginVertical: 12 },
    mealEntry: { marginBottom: 4 },
    entryDivider: { height: 1, backgroundColor: C.border, marginVertical: 10 },
    foodRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
    foodName: { fontSize: 14, color: C.text },
    foodCal: { fontSize: 13, color: C.textLight },
    removeText: { fontSize: 12, color: C.textMuted, marginTop: 6 },
});