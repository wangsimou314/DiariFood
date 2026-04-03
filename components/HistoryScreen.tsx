import { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Modal,
    FlatList,
} from 'react-native';
import { getMeals } from '../services/storage';
import { MealRecord } from '../types';
import { MEAL_TYPES } from '../constants/config';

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

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

const YEARS = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i);

export default function HistoryScreen() {
    const [meals, setMeals] = useState<MealRecord[]>([]);
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [showPicker, setShowPicker] = useState(false);
    const [pickerMonth, setPickerMonth] = useState(new Date().getMonth());
    const [pickerYear, setPickerYear] = useState(new Date().getFullYear());

    useEffect(() => {
        getMeals().then(setMeals);
    }, []);

    const getMealsByDate = () => {
        const map: Record<string, MealRecord[]> = {};
        meals.forEach((meal) => {
            const date = new Date(meal.timestamp).toDateString();
            if (!map[date]) map[date] = [];
            map[date].push(meal);
        });
        return map;
    };

    const mealsByDate = getMealsByDate();

    const getDaysInMonth = () => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        let startDow = firstDay.getDay() - 1;
        if (startDow < 0) startDow = 6;
        const days: (Date | null)[] = [];
        for (let i = 0; i < startDow; i++) days.push(null);
        for (let d = 1; d <= lastDay.getDate(); d++) {
            days.push(new Date(year, month, d));
        }
        return days;
    };

    const days = getDaysInMonth();
    const today = new Date().toDateString();
    const selectedMeals = selectedDate ? mealsByDate[selectedDate] || [] : [];
    const totalCaloriesForDate = selectedMeals.reduce((sum, m) => sum + m.totalCalories, 0);

    const applyPicker = () => {
        setCurrentMonth(new Date(pickerYear, pickerMonth, 1));
        setSelectedDate(null);
        setShowPicker(false);
    };

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

            <View style={styles.card}>

                {/* Month Nav */}
                <View style={styles.monthNav}>
                    <TouchableOpacity
                        onPress={() => {
                            setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
                            setSelectedDate(null);
                        }}
                        style={styles.navBtn}
                    >
                        <Text style={styles.navArrow}>←</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.monthCenter} onPress={() => {
                        setPickerMonth(currentMonth.getMonth());
                        setPickerYear(currentMonth.getFullYear());
                        setShowPicker(true);
                    }}>
                        <Text style={styles.monthLabel}>
                            {MONTHS[currentMonth.getMonth()].toUpperCase()}
                        </Text>
                        <Text style={styles.yearLabel}>
                            {currentMonth.getFullYear()}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => {
                            setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
                            setSelectedDate(null);
                        }}
                        style={styles.navBtn}
                    >
                        <Text style={styles.navArrow}>→</Text>
                    </TouchableOpacity>
                </View>

                {/* Weekday Headers */}
                <View style={styles.weekRow}>
                    {WEEKDAYS.map((d) => (
                        <Text key={d} style={styles.weekday}>{d}</Text>
                    ))}
                </View>

                {/* Days Grid */}
                <View style={styles.daysGrid}>
                    {days.map((day, i) => {
                        if (!day) return <View key={`empty-${i}`} style={styles.dayCell} />;
                        const dateStr = day.toDateString();
                        const hasData = !!mealsByDate[dateStr];
                        const isToday = dateStr === today;
                        const isSelected = dateStr === selectedDate;

                        return (
                            <TouchableOpacity
                                key={dateStr}
                                style={[
                                    styles.dayCell,
                                    isSelected && styles.dayCellSelected,
                                    isToday && !isSelected && styles.dayCellToday,
                                ]}
                                onPress={() => hasData && setSelectedDate(isSelected ? null : dateStr)}
                                disabled={!hasData}
                            >
                                <Text style={[
                                    styles.dayNumber,
                                    isSelected && styles.dayNumberSelected,
                                    isToday && !isSelected && styles.dayNumberToday,
                                    !hasData && styles.dayNumberEmpty,
                                ]}>
                                    {day.getDate()}
                                </Text>
                                {hasData && (
                                    <View style={[styles.dateDot, isSelected && styles.dateDotSelected]} />
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <View style={styles.legend}>
                    <View style={styles.legendItem}>
                        <View style={styles.legendDot} />
                        <Text style={styles.legendText}>Has data</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.gold }]} />
                        <Text style={styles.legendText}>Today</Text>
                    </View>
                </View>
            </View>

            {/* Selected Date Detail */}
            {selectedDate && selectedMeals.length > 0 && (
                <View style={styles.card}>
                    <View style={styles.dateDetailHeader}>
                        <Text style={styles.sectionLabel}>
                            {new Date(selectedDate).toLocaleDateString('en-NZ', {
                                weekday: 'long', month: 'long', day: 'numeric',
                            }).toUpperCase()}
                        </Text>
                        <Text style={styles.dateTotalCal}>{totalCaloriesForDate} kcal</Text>
                    </View>

                    {selectedMeals.map((meal) => (
                        <View key={meal.id} style={styles.mealBlock}>
                            <View style={styles.mealBlockHeader}>
                                <Text style={styles.mealTypeLabel}>
                                    {MEAL_TYPES[meal.mealType].toUpperCase()}
                                </Text>
                                <Text style={styles.mealCal}>{meal.totalCalories} kcal</Text>
                            </View>
                            <View style={styles.mealDivider} />
                            {meal.foods.map((food, i) => (
                                <View key={i} style={styles.foodRow}>
                                    <Text style={styles.foodName}>{food.name}</Text>
                                    <Text style={styles.foodCal}>{food.calories} kcal</Text>
                                </View>
                            ))}
                        </View>
                    ))}
                </View>
            )}

            {!selectedDate && (
                <View style={styles.hintCard}>
                    <Text style={styles.hintText}>Tap a date with a dot to see details</Text>
                </View>
            )}

            <View style={{ height: 32 }} />

            {/* Year/Month Picker Modal */}
            <Modal visible={showPicker} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>SELECT DATE</Text>

                        <View style={styles.pickerRow}>
                            {/* Month Picker */}
                            <View style={styles.pickerCol}>
                                <Text style={styles.pickerLabel}>MONTH</Text>
                                <FlatList
                                    data={MONTHS}
                                    keyExtractor={(_, i) => String(i)}
                                    showsVerticalScrollIndicator={false}
                                    style={styles.pickerList}
                                    initialScrollIndex={pickerMonth}
                                    getItemLayout={(_, index) => ({ length: 44, offset: 44 * index, index })}
                                    renderItem={({ item, index }) => (
                                        <TouchableOpacity
                                            style={[styles.pickerItem, pickerMonth === index && styles.pickerItemOn]}
                                            onPress={() => setPickerMonth(index)}
                                        >
                                            <Text style={[styles.pickerItemText, pickerMonth === index && styles.pickerItemTextOn]}>
                                                {item}
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                />
                            </View>

                            {/* Year Picker */}
                            <View style={styles.pickerCol}>
                                <Text style={styles.pickerLabel}>YEAR</Text>
                                <FlatList
                                    data={YEARS}
                                    keyExtractor={(y) => String(y)}
                                    showsVerticalScrollIndicator={false}
                                    style={styles.pickerList}
                                    initialScrollIndex={YEARS.indexOf(pickerYear)}
                                    getItemLayout={(_, index) => ({ length: 44, offset: 44 * index, index })}
                                    renderItem={({ item }) => (
                                        <TouchableOpacity
                                            style={[styles.pickerItem, pickerYear === item && styles.pickerItemOn]}
                                            onPress={() => setPickerYear(item)}
                                        >
                                            <Text style={[styles.pickerItemText, pickerYear === item && styles.pickerItemTextOn]}>
                                                {item}
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                />
                            </View>
                        </View>

                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={styles.modalCancelBtn}
                                onPress={() => setShowPicker(false)}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.modalConfirmBtn} onPress={applyPicker}>
                                <Text style={styles.modalConfirmText}>CONFIRM</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },

    card: {
        backgroundColor: C.card,
        marginHorizontal: 16,
        marginTop: 16,
        borderRadius: 12,
        padding: 20,
    },

    monthNav: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    navBtn: { padding: 8 },
    navArrow: { fontSize: 18, color: C.textLight },
    monthCenter: { alignItems: 'center' },
    monthLabel: { fontSize: 13, letterSpacing: 3, color: C.text, fontWeight: '600' },
    yearLabel: { fontSize: 11, color: C.gold, marginTop: 2 },

    weekRow: { flexDirection: 'row', marginBottom: 8 },
    weekday: {
        flex: 1,
        textAlign: 'center',
        fontSize: 10,
        letterSpacing: 1,
        color: C.textMuted,
        fontWeight: '600',
    },

    daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
    dayCell: {
        width: '14.28%',
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
        marginVertical: 2,
    },
    dayCellSelected: { backgroundColor: C.gold },
    dayCellToday: { borderWidth: 1, borderColor: C.gold },
    dayNumber: { fontSize: 13, color: C.text },
    dayNumberSelected: { color: '#fff', fontWeight: '600' },
    dayNumberToday: { color: C.gold, fontWeight: '600' },
    dayNumberEmpty: { color: C.textMuted },
    dateDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: C.gold,
        marginTop: 2,
    },
    dateDotSelected: { backgroundColor: '#fff' },

    legend: { flexDirection: 'row', gap: 16, marginTop: 16, justifyContent: 'center' },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.gold },
    legendText: { fontSize: 11, color: C.textMuted },

    dateDetailHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionLabel: { fontSize: 10, letterSpacing: 2, color: C.textMuted, fontWeight: '600' },
    dateTotalCal: { fontSize: 18, fontWeight: '300', color: C.text },

    mealBlock: { marginBottom: 16 },
    mealBlockHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    mealTypeLabel: { fontSize: 10, letterSpacing: 2, color: C.gold, fontWeight: '600' },
    mealCal: { fontSize: 12, color: C.textLight },
    mealDivider: { height: 1, backgroundColor: C.border, marginBottom: 8 },
    foodRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
    foodName: { fontSize: 13, color: C.text },
    foodCal: { fontSize: 13, color: C.textLight },

    hintCard: { alignItems: 'center', paddingVertical: 24 },
    hintText: { fontSize: 13, color: C.textMuted },

    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
    },
    modalCard: {
        backgroundColor: C.card,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 24,
        paddingBottom: 40,
    },
    modalTitle: {
        fontSize: 11,
        letterSpacing: 3,
        color: C.textMuted,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 20,
    },
    pickerRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
    pickerCol: { flex: 1 },
    pickerLabel: {
        fontSize: 10,
        letterSpacing: 2,
        color: C.textMuted,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 8,
    },
    pickerList: { height: 220 },
    pickerItem: {
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 8,
    },
    pickerItemOn: { backgroundColor: C.goldLight },
    pickerItemText: { fontSize: 14, color: C.textLight },
    pickerItemTextOn: { color: C.gold, fontWeight: '600' },

    modalActions: { flexDirection: 'row', gap: 12 },
    modalCancelBtn: {
        flex: 1,
        padding: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: C.border,
        alignItems: 'center',
    },
    modalCancelText: { fontSize: 13, color: C.textLight },
    modalConfirmBtn: {
        flex: 1,
        padding: 16,
        borderRadius: 8,
        backgroundColor: C.text,
        alignItems: 'center',
    },
    modalConfirmText: { fontSize: 12, letterSpacing: 2, color: '#fff', fontWeight: '600' },
});