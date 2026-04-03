import { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Alert,
    Linking,
} from 'react-native';
import { useUserStore } from '../store/userStore';
import { UserProfile } from '../types';
import {
    calculateBMR,
    calculateTDEE,
    calculateDailyCalorieTarget,
    calculateBMI,
    getBMICategory,
    calculateWeeklyChange,
    calculateDaysToGoal,
} from '../services/healthCalc';
import NotificationSettings from './NotificationSettings';
import AdviceCard from './AdviceCard';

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

export default function ProfileScreen() {
    const { profile, saveProfile } = useUserStore();
    const [editing, setEditing] = useState(!profile);
    const [form, setForm] = useState<UserProfile>(
        profile || {
            name: '',
            gender: 'male',
            age: 25,
            height: 170,
            weight: 70,
            activityLevel: 'moderate',
            goal: 'maintain',
            goalWeight: 70,
        }
    );

    const activityLabels = {
        sedentary: 'Sedentary (desk job)',
        light: 'Light (1–3x/week)',
        moderate: 'Moderate (3–5x/week)',
        active: 'Active (6–7x/week)',
        veryActive: 'Very Active (athlete)',
    };

    const goalLabels = {
        lose: 'Lose Weight',
        maintain: 'Maintain',
        gain: 'Gain Muscle',
    };

    const handleSave = async () => {
        if (!form.name) {
            Alert.alert('Please enter your name');
            return;
        }
        await saveProfile(form);
        setEditing(false);
    };

    const bmr = calculateBMR(form);
    const tdee = calculateTDEE(form);
    const target = calculateDailyCalorieTarget(form);
    const bmi = calculateBMI(form);
    const weeklyChange = calculateWeeklyChange(form);
    const daysToGoal = calculateDaysToGoal(form);

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
            {editing ? (
                <View style={styles.form}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <Text style={styles.sectionTitle}>Personal Info</Text>
                        {profile && (
                            <TouchableOpacity onPress={() => setEditing(false)}>
                                <Text style={{ fontSize: 13, color: C.textMuted }}>Cancel</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    <Text style={styles.label}>NAME</Text>
                    <TextInput
                        style={styles.input}
                        value={form.name}
                        onChangeText={(v) => setForm({ ...form, name: v })}
                        placeholder="Your name"
                        placeholderTextColor={C.textMuted}
                    />

                    <Text style={styles.label}>GENDER</Text>
                    <View style={styles.optionRow}>
                        {(['male', 'female'] as const).map((g) => (
                            <TouchableOpacity
                                key={g}
                                style={[styles.option, form.gender === g && styles.optionActive]}
                                onPress={() => setForm({ ...form, gender: g })}
                            >
                                <Text style={[styles.optionText, form.gender === g && styles.optionTextActive]}>
                                    {g === 'male' ? 'Male' : 'Female'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={styles.fieldRow}>
                        <View style={styles.fieldHalf}>
                            <Text style={styles.label}>AGE</Text>
                            <TextInput
                                style={styles.input}
                                value={String(form.age)}
                                onChangeText={(v) => setForm({ ...form, age: Number(v) })}
                                keyboardType="numeric"
                                placeholderTextColor={C.textMuted}
                            />
                        </View>
                        <View style={styles.fieldHalf}>
                            <Text style={styles.label}>HEIGHT (CM)</Text>
                            <TextInput
                                style={styles.input}
                                value={String(form.height)}
                                onChangeText={(v) => setForm({ ...form, height: Number(v) })}
                                keyboardType="numeric"
                                placeholderTextColor={C.textMuted}
                            />
                        </View>
                    </View>

                    <View style={styles.fieldRow}>
                        <View style={styles.fieldHalf}>
                            <Text style={styles.label}>WEIGHT (KG)</Text>
                            <TextInput
                                style={styles.input}
                                value={String(form.weight)}
                                onChangeText={(v) => setForm({ ...form, weight: Number(v) })}
                                keyboardType="numeric"
                                placeholderTextColor={C.textMuted}
                            />
                        </View>
                        <View style={styles.fieldHalf}>
                            <Text style={styles.label}>GOAL WEIGHT (KG)</Text>
                            <TextInput
                                style={styles.input}
                                value={String(form.goalWeight)}
                                onChangeText={(v) => setForm({ ...form, goalWeight: Number(v) })}
                                keyboardType="numeric"
                                placeholderTextColor={C.textMuted}
                            />
                        </View>
                    </View>

                    <Text style={styles.label}>ACTIVITY LEVEL</Text>
                    {(Object.keys(activityLabels) as (keyof typeof activityLabels)[]).map((level) => (
                        <TouchableOpacity
                            key={level}
                            style={[styles.activityCard, form.activityLevel === level && styles.activityCardOn]}
                            onPress={() => setForm({ ...form, activityLevel: level })}
                        >
                            <Text style={[styles.activityText, form.activityLevel === level && styles.activityTextOn]}>
                                {activityLabels[level]}
                            </Text>
                            <View style={[styles.activityDot, form.activityLevel === level && styles.activityDotOn]} />
                        </TouchableOpacity>
                    ))}

                    <Text style={styles.label}>GOAL</Text>
                    <View style={styles.optionRow}>
                        {(Object.keys(goalLabels) as (keyof typeof goalLabels)[]).map((g) => (
                            <TouchableOpacity
                                key={g}
                                style={[styles.option, form.goal === g && styles.optionActive]}
                                onPress={() => setForm({ ...form, goal: g })}
                            >
                                <Text style={[styles.optionText, form.goal === g && styles.optionTextActive]}>
                                    {goalLabels[g]}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                        <Text style={styles.saveButtonText}>SAVE PROFILE</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <View style={styles.profileView}>
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.nameEyebrow}>YOUR PROFILE</Text>
                            <Text style={styles.name}>{profile?.name}</Text>
                        </View>
                        <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(true)}>
                            <Text style={styles.editBtnText}>Edit</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.statsGrid}>
                        <View style={styles.statCard}>
                            <Text style={styles.statValue}>{bmi}</Text>
                            <Text style={styles.statLabel}>BMI</Text>
                            <Text style={styles.statSub}>{getBMICategory(bmi)}</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statValue}>{bmr}</Text>
                            <Text style={styles.statLabel}>BMR</Text>
                            <Text style={styles.statSub}>kcal/day</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statValue}>{tdee}</Text>
                            <Text style={styles.statLabel}>TDEE</Text>
                            <Text style={styles.statSub}>kcal/day</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={[styles.statValue, { color: C.gold }]}>{target}</Text>
                            <Text style={styles.statLabel}>TARGET</Text>
                            <Text style={styles.statSub}>kcal/day</Text>
                        </View>
                    </View>

                    <View style={styles.predictionCard}>
                        <Text style={styles.predictionLabel}>PROGRESS PREDICTION</Text>
                        <Text style={styles.predictionText}>
                            At your current target, you will{' '}
                            {weeklyChange > 0 ? 'gain' : 'lose'}{' '}
                            <Text style={styles.highlight}>{Math.abs(weeklyChange)} kg/week</Text>
                        </Text>
                        {daysToGoal && (
                            <Text style={styles.predictionText}>
                                Estimated to reach{' '}
                                <Text style={styles.highlight}>{profile?.goalWeight} kg</Text>
                                {' '}in{' '}
                                <Text style={styles.highlight}>{daysToGoal} days</Text>
                            </Text>
                        )}
                    </View>

                    {/* AI Advice — 醒目展示 */}
                    <View style={styles.aiSection}>
                        <Text style={styles.aiSectionLabel}>◈ AI POWERED</Text>
                        <AdviceCard />
                    </View>

                    <NotificationSettings />

                    <TouchableOpacity
                        style={styles.feedbackBtn}
                        onPress={() => Linking.openURL('mailto:simouwang314@gmail.com?subject=Diari Food Feedback')}
                    >
                        <Text style={styles.feedbackLabel}>SHARE YOUR THOUGHTS</Text>
                        <Text style={styles.feedbackTitle}>Send Feedback</Text>
                        <Text style={styles.feedbackDesc}>Help us make Diari Food better for you</Text>
                    </TouchableOpacity>

                    <View style={{ height: 32 }} />
                </View>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    form: { padding: 20 },
    profileView: { padding: 20 },

    sectionTitle: { fontSize: 18, fontWeight: '300', color: C.text },

    label: {
        fontSize: 10,
        letterSpacing: 2,
        color: C.textMuted,
        fontWeight: '600',
        marginBottom: 8,
        marginTop: 20,
    },
    input: {
        borderBottomWidth: 1,
        borderBottomColor: C.border,
        paddingVertical: 12,
        fontSize: 16,
        color: C.text,
        backgroundColor: 'transparent',
    },
    fieldRow: { flexDirection: 'row', gap: 16 },
    fieldHalf: { flex: 1 },

    optionRow: { flexDirection: 'row', gap: 8 },
    option: {
        flex: 1,
        padding: 12,
        borderRadius: 8,
        backgroundColor: C.card,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: C.border,
        marginBottom: 4,
    },
    optionActive: { backgroundColor: C.gold, borderColor: C.gold },
    optionText: { fontSize: 13, color: C.textLight },
    optionTextActive: { color: '#fff', fontWeight: '600' },

    activityCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: C.border,
        marginBottom: 8,
        backgroundColor: C.card,
    },
    activityCardOn: { borderColor: C.gold, backgroundColor: C.goldLight },
    activityText: { flex: 1, fontSize: 13, color: C.textLight },
    activityTextOn: { color: C.text },
    activityDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: C.border },
    activityDotOn: { backgroundColor: C.gold, borderColor: C.gold },

    saveButton: {
        backgroundColor: C.text,
        borderRadius: 8,
        padding: 18,
        alignItems: 'center',
        marginTop: 32,
        marginBottom: 48,
    },
    saveButtonText: { color: '#fff', fontSize: 12, letterSpacing: 2, fontWeight: '600' },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 24,
    },
    nameEyebrow: { fontSize: 10, letterSpacing: 2, color: C.gold, fontWeight: '600', marginBottom: 4 },
    name: { fontSize: 28, fontWeight: '200', color: C.text },
    editBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: C.border },
    editBtnText: { fontSize: 12, color: C.textLight },

    statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
    statCard: {
        flex: 1,
        minWidth: '45%',
        backgroundColor: C.card,
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
    },
    statValue: { fontSize: 22, fontWeight: '300', color: C.text },
    statLabel: { fontSize: 10, letterSpacing: 1.5, color: C.textMuted, marginTop: 4, fontWeight: '600' },
    statSub: { fontSize: 11, color: C.textMuted, marginTop: 2 },

    predictionCard: {
        backgroundColor: C.card,
        borderRadius: 12,
        padding: 18,
        marginBottom: 14,
        gap: 8,
    },
    predictionLabel: { fontSize: 10, letterSpacing: 2, color: C.textMuted, fontWeight: '600', marginBottom: 4 },
    predictionText: { fontSize: 14, color: C.textLight, lineHeight: 22 },
    highlight: { color: C.gold, fontWeight: '500' },

    aiSection: {
        marginBottom: 14,
    },
    aiSectionLabel: {
        fontSize: 10,
        letterSpacing: 2,
        color: C.gold,
        fontWeight: '600',
        marginBottom: 10,
    },

    feedbackBtn: {
        backgroundColor: C.goldLight,
        borderRadius: 12,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: C.gold,
    },
    feedbackLabel: {
        fontSize: 10,
        letterSpacing: 2,
        color: C.gold,
        fontWeight: '600',
        marginBottom: 6,
    },
    feedbackTitle: {
        fontSize: 17,
        fontWeight: '300',
        color: C.text,
        marginBottom: 4,
    },
    feedbackDesc: {
        fontSize: 13,
        color: C.textLight,
    },
});