import { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Image,
    ScrollView,
    ActivityIndicator,
    Alert,
    TextInput,
} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { recognizeFood } from '../services/claude';
import { useDailyStore } from '../store/dailyStore';
import { FoodItem, MealType } from '../types';
import { MEAL_TYPES } from '../constants/config';
import AddFoodModal from './AddFoodModal';

const C = {
    bg: '#F5F5F3',
    card: '#FFFFFF',
    text: '#2C3E50',
    textLight: '#8E9BAE',
    textMuted: '#B8C1CC',
    gold: '#C9A96E',
    goldLight: '#F5EFE6',
    border: '#EEEEEA',
};

interface FoodItemWithSelection extends FoodItem {
    selected: boolean;
    portion: number;
    editingCalories: boolean;
    customCalories: string;
}

const PORTION_OPTIONS = [
    { label: '¼', value: 0.25 },
    { label: '½', value: 0.5 },
    { label: '1', value: 1 },
    { label: '1½', value: 1.5 },
    { label: '2×', value: 2 },
];

export default function CameraScreen({ route }: any) {
    const [imageUri, setImageUri] = useState<string | null>(route?.params?.imageUri || null);
    const [foods, setFoods] = useState<FoodItemWithSelection[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedMealType, setSelectedMealType] = useState<MealType>('lunch');
    const [showAddModal, setShowAddModal] = useState(false);
    const { addMeal, addFoodsAsMeal } = useDailyStore();

    useEffect(() => {
        if (route?.params?.imageUri) {
            setImageUri(route.params.imageUri);
            setFoods([]);
            analyzeImage(route.params.imageUri);
        }
        if (route?.params?.openManual) {
            setShowAddModal(true);
        }
    }, [route?.params?.imageUri, route?.params?.openManual]);

    const analyzeImage = async (uri: string) => {
        setIsLoading(true);
        try {
            const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
            const result = await recognizeFood(base64);
            setFoods(result.map((food) => ({
                ...food,
                selected: true,
                portion: 1,
                editingCalories: false,
                customCalories: String(food.calories),
            })));
        } catch (error) {
            Alert.alert('Notice', String(error));
        } finally {
            setIsLoading(false);
        }
    };

    const toggleFood = (id: string) =>
        setFoods((prev) => prev.map((f) => (f.id === id ? { ...f, selected: !f.selected } : f)));

    const setPortion = (id: string, portion: number) =>
        setFoods((prev) => prev.map((f) =>
            f.id === id ? { ...f, portion, customCalories: String(Math.round(f.calories * portion)) } : f
        ));

    const setCustomCalories = (id: string, value: string) =>
        setFoods((prev) => prev.map((f) => (f.id === id ? { ...f, customCalories: value } : f)));

    const toggleEditing = (id: string) =>
        setFoods((prev) => prev.map((f) => (f.id === id ? { ...f, editingCalories: !f.editingCalories } : f)));

    const getEffectiveCalories = (food: FoodItemWithSelection) =>
        Number(food.customCalories) || Math.round(food.calories * food.portion);

    const totalCalories = foods.filter((f) => f.selected).reduce((sum, f) => sum + getEffectiveCalories(f), 0);
    const selectedCount = foods.filter((f) => f.selected).length;

    const saveMeal = async () => {
        if (!imageUri || selectedCount === 0) {
            Alert.alert('Please select at least one food item.');
            return;
        }
        const selectedFoods: FoodItem[] = foods.filter((f) => f.selected).map((f) => ({
            ...f,
            calories: getEffectiveCalories(f),
            weight: Math.round(f.weight * f.portion),
            protein: Math.round(f.protein * f.portion),
            fat: Math.round(f.fat * f.portion),
            carbs: Math.round(f.carbs * f.portion),
            fiber: Math.round((f.fiber || 0) * f.portion),
            sugar: Math.round((f.sugar || 0) * f.portion),
            sodium: Math.round((f.sodium || 0) * f.portion),
        }));
        await addMeal({
            id: Date.now().toString(),
            timestamp: Date.now(),
            mealType: selectedMealType,
            imageUri,
            foods: selectedFoods,
            totalCalories,
        });
        setImageUri(null);
        setFoods([]);
        Alert.alert('Recorded', 'Meal logged successfully.');
    };

    if (!imageUri) {
        return (
            <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>◉</Text>
                <Text style={styles.emptyText}>Tap the button below to snap your meal</Text>
                <TouchableOpacity
                    style={styles.addManualBtn}
                    onPress={() => setShowAddModal(true)}
                >
                    <Text style={styles.addManualBtnText}>ADD MANUALLY</Text>
                </TouchableOpacity>
                <AddFoodModal
                    visible={showAddModal}
                    onClose={() => setShowAddModal(false)}
                    onAdd={async (foods, mealType) => {
                        await addFoodsAsMeal(foods, mealType);
                        Alert.alert('Recorded', 'Meal logged successfully.');
                    }}
                />
            </View>
        );
    }

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
            <View style={styles.imageContainer}>
                <Image source={{ uri: imageUri }} style={styles.image} />
                <TouchableOpacity
                    style={styles.retakeBtn}
                    onPress={() => { setImageUri(null); setFoods([]); }}
                >
                    <Text style={styles.retakeBtnText}>✕ Retake</Text>
                </TouchableOpacity>
            </View>

            {isLoading ? (
                <View style={styles.loadingCard}>
                    <ActivityIndicator size="small" color={C.gold} />
                    <Text style={styles.loadingText}>Analysing your meal...</Text>
                </View>
            ) : foods.length > 0 ? (
                <View style={styles.resultsContainer}>

                    <View style={styles.resultHeader}>
                        <Text style={styles.sectionLabel}>
                            DETECTED FOODS ({selectedCount}/{foods.length})
                        </Text>
                        <TouchableOpacity onPress={() => {
                            const allSelected = foods.every((f) => f.selected);
                            setFoods((prev) => prev.map((f) => ({ ...f, selected: !allSelected })));
                        }}>
                            <Text style={styles.linkText}>
                                {foods.every((f) => f.selected) ? 'Deselect all' : 'Select all'}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {foods.map((food) => (
                        <View key={food.id} style={[styles.foodCard, !food.selected && styles.foodCardOff]}>
                            <TouchableOpacity style={styles.foodHeader} onPress={() => toggleFood(food.id)}>
                                <View style={[styles.checkbox, food.selected && styles.checkboxOn]}>
                                    {food.selected && <Text style={styles.checkmark}>✓</Text>}
                                </View>
                                <Text style={[styles.foodName, !food.selected && { color: C.textMuted }]}>
                                    {food.name}
                                </Text>
                                <TouchableOpacity onPress={() => food.selected && toggleEditing(food.id)}>
                                    <Text style={[styles.calBadge, !food.selected && { color: C.textMuted }]}>
                                        {getEffectiveCalories(food)} kcal{food.selected ? ' ↗' : ''}
                                    </Text>
                                </TouchableOpacity>
                            </TouchableOpacity>

                            {food.selected && (
                                <>
                                    {food.editingCalories && (
                                        <View style={styles.editRow}>
                                            <Text style={styles.editLabel}>CALORIES</Text>
                                            <TextInput
                                                style={styles.editInput}
                                                value={food.customCalories}
                                                onChangeText={(v) => setCustomCalories(food.id, v)}
                                                keyboardType="numeric"
                                            />
                                            <TouchableOpacity onPress={() => toggleEditing(food.id)}>
                                                <Text style={styles.linkText}>Done</Text>
                                            </TouchableOpacity>
                                        </View>
                                    )}

                                    <View style={styles.portionRow}>
                                        <Text style={styles.portionLabel}>PORTION</Text>
                                        {PORTION_OPTIONS.map((opt) => (
                                            <TouchableOpacity
                                                key={opt.value}
                                                style={[styles.portionBtn, food.portion === opt.value && styles.portionBtnOn]}
                                                onPress={() => setPortion(food.id, opt.value)}
                                            >
                                                <Text style={[styles.portionText, food.portion === opt.value && styles.portionTextOn]}>
                                                    {opt.label}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>

                                    <Text style={styles.macroText}>
                                        P {Math.round(food.protein * food.portion)}g · C {Math.round(food.carbs * food.portion)}g · F {Math.round(food.fat * food.portion)}g
                                    </Text>
                                </>
                            )}
                        </View>
                    ))}

                    <View style={styles.totalRow}>
                        <Text style={styles.sectionLabel}>TOTAL SELECTED</Text>
                        <Text style={styles.totalValue}>{totalCalories} kcal</Text>
                    </View>

                    <Text style={[styles.sectionLabel, { marginBottom: 10 }]}>MEAL TYPE</Text>
                    <View style={styles.mealTypeRow}>
                        {(Object.keys(MEAL_TYPES) as MealType[]).map((type) => (
                            <TouchableOpacity
                                key={type}
                                style={[styles.mealTypeBtn, selectedMealType === type && styles.mealTypeBtnOn]}
                                onPress={() => setSelectedMealType(type)}
                            >
                                <Text style={[styles.mealTypeText, selectedMealType === type && styles.mealTypeTextOn]}>
                                    {MEAL_TYPES[type]}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity style={styles.logBtn} onPress={saveMeal}>
                        <Text style={styles.logBtnText}>LOG MEAL</Text>
                    </TouchableOpacity>

                    <View style={{ height: 32 }} />
                </View>
            ) : null}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },

    emptyContainer: {
        flex: 1,
        backgroundColor: C.bg,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 40,
        gap: 16,
    },
    emptyIcon: { fontSize: 40, color: C.textMuted },
    emptyText: { fontSize: 15, color: C.textMuted, textAlign: 'center', lineHeight: 24 },
    addManualBtn: {
        marginTop: 8,
        borderWidth: 1,
        borderColor: C.border,
        borderRadius: 8,
        paddingHorizontal: 24,
        paddingVertical: 12,
    },
    addManualBtnText: { fontSize: 11, letterSpacing: 2, color: C.textLight, fontWeight: '600' },

    imageContainer: { position: 'relative' },
    image: { width: '100%', height: 320, resizeMode: 'cover' },
    retakeBtn: {
        position: 'absolute',
        top: 16,
        right: 16,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 7,
    },
    retakeBtnText: { color: '#fff', fontSize: 12 },

    loadingCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: 40,
        backgroundColor: C.card,
        margin: 16,
        borderRadius: 12,
    },
    loadingText: { color: C.textLight, fontSize: 14 },

    resultsContainer: { padding: 20 },

    resultHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    sectionLabel: { fontSize: 10, letterSpacing: 2, color: C.textMuted, fontWeight: '600' },
    linkText: { fontSize: 13, color: C.gold },

    foodCard: {
        backgroundColor: C.card,
        borderRadius: 10,
        padding: 16,
        marginBottom: 8,
    },
    foodCardOff: { opacity: 0.4 },
    foodHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 4,
        borderWidth: 1.5,
        borderColor: C.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkboxOn: { backgroundColor: C.gold, borderColor: C.gold },
    checkmark: { color: '#fff', fontSize: 12, fontWeight: '700' },
    foodName: { flex: 1, fontSize: 14, color: C.text },
    calBadge: { fontSize: 13, color: C.gold },

    editRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 12,
        backgroundColor: C.bg,
        borderRadius: 8,
        padding: 10,
    },
    editLabel: { fontSize: 10, letterSpacing: 1.5, color: C.textMuted, fontWeight: '600' },
    editInput: {
        flex: 1,
        borderBottomWidth: 1,
        borderBottomColor: C.border,
        paddingVertical: 4,
        fontSize: 15,
        color: C.text,
    },

    portionRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
    portionLabel: { fontSize: 10, letterSpacing: 1.5, color: C.textMuted, fontWeight: '600', marginRight: 4 },
    portionBtn: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 5,
        backgroundColor: C.bg,
        borderWidth: 1,
        borderColor: C.border,
    },
    portionBtnOn: { backgroundColor: C.gold, borderColor: C.gold },
    portionText: { fontSize: 12, color: C.textLight },
    portionTextOn: { color: '#fff', fontWeight: '600' },
    macroText: { fontSize: 11, color: C.textMuted, marginTop: 10, letterSpacing: 0.3 },

    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: C.border,
        marginTop: 8,
        marginBottom: 20,
    },
    totalValue: { fontSize: 22, fontWeight: '200', color: C.text },

    mealTypeRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
    mealTypeBtn: {
        flex: 1,
        padding: 10,
        borderRadius: 6,
        backgroundColor: C.card,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: C.border,
    },
    mealTypeBtnOn: { backgroundColor: C.gold, borderColor: C.gold },
    mealTypeText: { fontSize: 11, color: C.textLight, letterSpacing: 0.5 },
    mealTypeTextOn: { color: '#fff', fontWeight: '600' },

    logBtn: {
        backgroundColor: C.text,
        borderRadius: 8,
        padding: 18,
        alignItems: 'center',
    },
    logBtnText: { color: '#fff', fontSize: 12, letterSpacing: 2, fontWeight: '600' },
});