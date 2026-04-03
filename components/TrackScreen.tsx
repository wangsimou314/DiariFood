import { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Keyboard,
    TouchableWithoutFeedback,
} from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { useUserStore } from '../store/userStore';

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

const EXERCISE_TYPES = [
    { name: 'Walking', metValue: 3.5 },
    { name: 'Running', metValue: 8.0 },
    { name: 'Cycling', metValue: 6.0 },
    { name: 'Swimming', metValue: 7.0 },
    { name: 'Weight Training', metValue: 4.0 },
    { name: 'Yoga', metValue: 2.5 },
    { name: 'HIIT', metValue: 9.0 },
    { name: 'Other', metValue: 4.0 },
];

function SwipeableRow({ onDelete, children }: { onDelete: () => void; children: React.ReactNode }) {
    const renderRightActions = () => (
        <TouchableOpacity style={styles.deleteBackground} onPress={onDelete}>
            <Text style={styles.deleteBtnText}>DELETE</Text>
        </TouchableOpacity>
    );
    return (
        <Swipeable renderRightActions={renderRightActions}>
            {children}
        </Swipeable>
    );
}

export default function TrackScreen() {
    const {
        profile,
        weightRecords,
        waterRecords,
        todayWater,
        todayExerciseCalories,
        addWeightRecord,
        deleteWeightRecord,
        addExerciseRecord,
        addWater,
        deleteWaterRecord,
        getWaterTarget,
    } = useUserStore();

    const [activeTab, setActiveTab] = useState<'weight' | 'exercise' | 'water'>('weight');
    const [newWeight, setNewWeight] = useState('');
    const [selectedExercise, setSelectedExercise] = useState(EXERCISE_TYPES[0]);
    const [exerciseDuration, setExerciseDuration] = useState('');
    const [manualCalories, setManualCalories] = useState('');
    const [useManualCalories, setUseManualCalories] = useState(false);
    const [customWater, setCustomWater] = useState('');

    const waterTarget = getWaterTarget();
    const waterPercentage = Math.min((todayWater / waterTarget) * 100, 100);

    const calculateExerciseCalories = () => {
        if (!profile || !exerciseDuration) return 0;
        return Math.round(selectedExercise.metValue * profile.weight * (Number(exerciseDuration) / 60));
    };

    const handleAddWeight = async () => {
        if (!newWeight) return;
        await addWeightRecord(Number(newWeight));
        setNewWeight('');
        Keyboard.dismiss();
        Alert.alert('Saved', 'Weight recorded.');
    };

    const handleAddExercise = async () => {
        const calories = useManualCalories ? Number(manualCalories) : calculateExerciseCalories();
        if (!calories) { Alert.alert('Please enter duration or calories.'); return; }
        await addExerciseRecord(selectedExercise.name, Number(exerciseDuration) || 0, calories);
        setExerciseDuration('');
        setManualCalories('');
        Keyboard.dismiss();
        Alert.alert('Saved', `${selectedExercise.name} — ${calories} kcal burned`);
    };

    const handleAddCustomWater = async () => {
        if (!customWater) return;
        await addWater(Number(customWater));
        setCustomWater('');
        Keyboard.dismiss();
    };

    const recentWeights = weightRecords.slice(-7).reverse();
    const todayWaterRecords = waterRecords
        .filter((r) => new Date(r.timestamp).toDateString() === new Date().toDateString())
        .reverse();

    return (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View style={styles.container}>

                    <View style={styles.tabBar}>
                        {(['weight', 'exercise', 'water'] as const).map((tab) => (
                            <TouchableOpacity
                                key={tab}
                                style={[styles.tab, activeTab === tab && styles.tabActive]}
                                onPress={() => setActiveTab(tab)}
                            >
                                <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                                    {tab === 'weight' ? 'WEIGHT' : tab === 'exercise' ? 'EXERCISE' : 'WATER'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>

                        {activeTab === 'weight' && (
                            <View>
                                <View style={styles.card}>
                                    <Text style={styles.cardLabel}>LOG WEIGHT</Text>
                                    <View style={styles.inputRow}>
                                        <TextInput
                                            style={[styles.input, { flex: 1 }]}
                                            value={newWeight}
                                            onChangeText={setNewWeight}
                                            placeholder="Enter weight (kg)"
                                            placeholderTextColor={C.textMuted}
                                            keyboardType="numeric"
                                            returnKeyType="done"
                                        />
                                        <TouchableOpacity style={styles.actionBtn} onPress={handleAddWeight}>
                                            <Text style={styles.actionBtnText}>SAVE</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {recentWeights.length > 0 && (
                                    <View style={styles.card}>
                                        <Text style={styles.cardLabel}>RECENT</Text>
                                        {recentWeights.map((r, i) => (
                                            <SwipeableRow key={r.id} onDelete={() => deleteWeightRecord(r.id)}>
                                                <View style={[
                                                    styles.recordRow,
                                                    i < recentWeights.length - 1 && styles.recordBorder,
                                                    { backgroundColor: C.card },
                                                ]}>
                                                    <Text style={styles.recordDate}>
                                                        {new Date(r.timestamp).toLocaleDateString('en-NZ', { month: 'short', day: 'numeric' })}
                                                    </Text>
                                                    <Text style={styles.recordValue}>{r.weight} kg</Text>
                                                </View>
                                            </SwipeableRow>
                                        ))}
                                    </View>
                                )}
                            </View>
                        )}

                        {activeTab === 'exercise' && (
                            <View>
                                <View style={styles.card}>
                                    <Text style={styles.cardLabel}>TODAY'S BURN</Text>
                                    <Text style={styles.bigNumber}>{todayExerciseCalories}</Text>
                                    <Text style={styles.bigNumberLabel}>kcal burned</Text>
                                </View>

                                <View style={styles.card}>
                                    <Text style={styles.cardLabel}>LOG EXERCISE</Text>

                                    <Text style={styles.fieldLabel}>TYPE</Text>
                                    <View style={styles.exerciseGrid}>
                                        {EXERCISE_TYPES.map((ex) => (
                                            <TouchableOpacity
                                                key={ex.name}
                                                style={[styles.exerciseChip, selectedExercise.name === ex.name && styles.exerciseChipOn]}
                                                onPress={() => setSelectedExercise(ex)}
                                            >
                                                <Text style={[styles.exerciseChipText, selectedExercise.name === ex.name && styles.exerciseChipTextOn]}>
                                                    {ex.name}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>

                                    <View style={styles.toggleRow}>
                                        <TouchableOpacity
                                            style={[styles.toggleBtn, !useManualCalories && styles.toggleBtnOn]}
                                            onPress={() => setUseManualCalories(false)}
                                        >
                                            <Text style={[styles.toggleText, !useManualCalories && styles.toggleTextOn]}>By Duration</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.toggleBtn, useManualCalories && styles.toggleBtnOn]}
                                            onPress={() => setUseManualCalories(true)}
                                        >
                                            <Text style={[styles.toggleText, useManualCalories && styles.toggleTextOn]}>Manual kcal</Text>
                                        </TouchableOpacity>
                                    </View>

                                    {!useManualCalories ? (
                                        <View>
                                            <Text style={styles.fieldLabel}>DURATION (MINUTES)</Text>
                                            <TextInput
                                                style={styles.input}
                                                value={exerciseDuration}
                                                onChangeText={setExerciseDuration}
                                                keyboardType="numeric"
                                                placeholder="30"
                                                placeholderTextColor={C.textMuted}
                                                returnKeyType="done"
                                            />
                                            {exerciseDuration ? (
                                                <Text style={styles.estimate}>Estimated: {calculateExerciseCalories()} kcal</Text>
                                            ) : null}
                                        </View>
                                    ) : (
                                        <View>
                                            <Text style={styles.fieldLabel}>CALORIES BURNED</Text>
                                            <TextInput
                                                style={styles.input}
                                                value={manualCalories}
                                                onChangeText={setManualCalories}
                                                keyboardType="numeric"
                                                placeholder="Enter kcal"
                                                placeholderTextColor={C.textMuted}
                                                returnKeyType="done"
                                            />
                                        </View>
                                    )}

                                    <TouchableOpacity style={styles.primaryBtn} onPress={handleAddExercise}>
                                        <Text style={styles.primaryBtnText}>LOG EXERCISE</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        {activeTab === 'water' && (
                            <View>
                                <View style={styles.card}>
                                    <Text style={styles.cardLabel}>TODAY'S HYDRATION</Text>
                                    <View style={styles.waterHeader}>
                                        <Text style={styles.bigNumber}>{todayWater}</Text>
                                        <Text style={styles.waterTarget}>/ {waterTarget} ml</Text>
                                    </View>
                                    <Text style={styles.bigNumberLabel}>{Math.round(waterPercentage)}% of daily goal</Text>
                                    <View style={styles.progressTrack}>
                                        <View style={[styles.progressFill, { width: `${waterPercentage}%` }]} />
                                    </View>
                                    <View style={styles.progressLabels}>
                                        <Text style={styles.progressLabel}>0</Text>
                                        <Text style={styles.progressLabel}>{waterTarget} ml</Text>
                                    </View>
                                </View>

                                <View style={styles.card}>
                                    <Text style={styles.cardLabel}>QUICK ADD</Text>
                                    <View style={styles.waterPresets}>
                                        {[150, 250, 350, 500].map((amount) => (
                                            <TouchableOpacity
                                                key={amount}
                                                style={styles.waterPresetBtn}
                                                onPress={() => addWater(amount)}
                                            >
                                                <Text style={styles.waterPresetValue}>{amount}</Text>
                                                <Text style={styles.waterPresetUnit}>ml</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>

                                    <Text style={styles.fieldLabel}>CUSTOM AMOUNT</Text>
                                    <View style={styles.inputRow}>
                                        <TextInput
                                            style={[styles.input, { flex: 1 }]}
                                            value={customWater}
                                            onChangeText={setCustomWater}
                                            keyboardType="numeric"
                                            placeholder="Enter ml"
                                            placeholderTextColor={C.textMuted}
                                            returnKeyType="done"
                                        />
                                        <TouchableOpacity style={styles.actionBtn} onPress={handleAddCustomWater}>
                                            <Text style={styles.actionBtnText}>ADD</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {todayWaterRecords.length > 0 && (
                                    <View style={styles.card}>
                                        <Text style={styles.cardLabel}>TODAY'S LOG</Text>
                                        {todayWaterRecords.map((r, i) => (
                                            <SwipeableRow key={r.id} onDelete={() => deleteWaterRecord(r.id)}>
                                                <View style={[
                                                    styles.recordRow,
                                                    i < todayWaterRecords.length - 1 && styles.recordBorder,
                                                    { backgroundColor: C.card },
                                                ]}>
                                                    <Text style={styles.recordDate}>
                                                        {new Date(r.timestamp).toLocaleTimeString('en-NZ', { hour: '2-digit', minute: '2-digit' })}
                                                    </Text>
                                                    <Text style={styles.recordValue}>+{r.amount} ml</Text>
                                                </View>
                                            </SwipeableRow>
                                        ))}
                                    </View>
                                )}
                            </View>
                        )}

                        <View style={{ height: 32 }} />
                    </ScrollView>
                </View>
            </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },

    tabBar: {
        flexDirection: 'row',
        backgroundColor: C.card,
        borderBottomWidth: 1,
        borderBottomColor: C.border,
    },
    tab: {
        flex: 1,
        paddingVertical: 14,
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    tabActive: { borderBottomColor: C.gold },
    tabText: { fontSize: 10, letterSpacing: 2, color: C.textMuted, fontWeight: '600' },
    tabTextActive: { color: C.gold },

    content: { flex: 1 },

    card: {
        backgroundColor: C.card,
        marginHorizontal: 16,
        marginTop: 16,
        borderRadius: 12,
        padding: 20,
        overflow: 'hidden',
    },
    cardLabel: { fontSize: 10, letterSpacing: 2, color: C.textMuted, fontWeight: '600', marginBottom: 16 },

    waterHeader: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
    bigNumber: { fontSize: 48, fontWeight: '200', color: C.text },
    waterTarget: { fontSize: 16, color: C.textMuted, fontWeight: '300' },
    bigNumberLabel: { fontSize: 12, color: C.textMuted, marginTop: 4, marginBottom: 16 },

    progressTrack: {
        height: 4,
        backgroundColor: C.border,
        borderRadius: 2,
        overflow: 'hidden',
        marginBottom: 6,
    },
    progressFill: {
        height: '100%',
        backgroundColor: C.gold,
        borderRadius: 2,
    },
    progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
    progressLabel: { fontSize: 10, color: C.textMuted },

    fieldLabel: { fontSize: 10, letterSpacing: 2, color: C.textMuted, fontWeight: '600', marginBottom: 10, marginTop: 16 },

    input: {
        borderBottomWidth: 1,
        borderBottomColor: C.border,
        paddingVertical: 12,
        fontSize: 16,
        color: C.text,
    },

    inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },

    actionBtn: {
        backgroundColor: C.text,
        borderRadius: 6,
        paddingHorizontal: 16,
        paddingVertical: 10,
        marginBottom: 2,
    },
    actionBtnText: { color: '#fff', fontSize: 11, letterSpacing: 1.5, fontWeight: '600' },

    recordRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 14,
    },
    recordBorder: { borderBottomWidth: 1, borderBottomColor: C.border },
    recordDate: { fontSize: 13, color: C.textLight },
    recordValue: { fontSize: 13, color: C.text, fontWeight: '500' },

    deleteBackground: {
        backgroundColor: C.red,
        justifyContent: 'center',
        alignItems: 'center',
        width: 80,
    },
    deleteBtnText: { color: '#fff', fontSize: 11, fontWeight: '600', letterSpacing: 1 },

    exerciseGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
    exerciseChip: {
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: C.border,
        backgroundColor: C.bg,
    },
    exerciseChipOn: { backgroundColor: C.gold, borderColor: C.gold },
    exerciseChipText: { fontSize: 12, color: C.textLight },
    exerciseChipTextOn: { color: '#fff', fontWeight: '600' },

    toggleRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
    toggleBtn: {
        flex: 1,
        padding: 10,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: C.border,
        alignItems: 'center',
    },
    toggleBtnOn: { backgroundColor: C.gold, borderColor: C.gold },
    toggleText: { fontSize: 12, color: C.textLight },
    toggleTextOn: { color: '#fff', fontWeight: '600' },

    estimate: { fontSize: 13, color: C.gold, marginTop: 8 },

    primaryBtn: {
        backgroundColor: C.text,
        borderRadius: 8,
        padding: 16,
        alignItems: 'center',
        marginTop: 20,
    },
    primaryBtnText: { color: '#fff', fontSize: 11, letterSpacing: 2, fontWeight: '600' },

    waterPresets: { flexDirection: 'row', gap: 10 },
    waterPresetBtn: {
        flex: 1,
        alignItems: 'center',
        padding: 14,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: C.border,
        backgroundColor: C.bg,
    },
    waterPresetValue: { fontSize: 16, fontWeight: '300', color: C.text },
    waterPresetUnit: { fontSize: 10, color: C.textMuted, marginTop: 2 },
});