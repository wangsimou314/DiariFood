import { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    ScrollView,
    KeyboardAvoidingView,
    TouchableWithoutFeedback,
    Keyboard,
    Platform,
} from 'react-native';
import { useUserStore } from '../store/userStore';
import { UserProfile } from '../types';

const C = {
    bg: '#FFFFFF',
    text: '#2C3E50',
    textLight: '#8E9BAE',
    textMuted: '#B8C1CC',
    gold: '#C9A96E',
    goldLight: '#F5EFE6',
    border: '#EEEEEA',
};

const GOALS = [
    { key: 'lose', emoji: '↓', title: 'Lose Weight', desc: 'Reduce body fat gradually' },
    { key: 'maintain', emoji: '→', title: 'Stay Balanced', desc: 'Maintain current weight' },
    { key: 'gain', emoji: '↑', title: 'Build Muscle', desc: 'Gain lean muscle mass' },
];

const ACTIVITY_LEVELS = [
    { key: 'sedentary', title: 'Mostly sitting', desc: 'Desk job, little exercise' },
    { key: 'light', title: 'Lightly active', desc: 'Exercise 1–3 days/week' },
    { key: 'moderate', title: 'Moderately active', desc: 'Exercise 3–5 days/week' },
    { key: 'active', title: 'Very active', desc: 'Exercise 6–7 days/week' },
    { key: 'veryActive', title: 'Athlete', desc: 'Intense daily training' },
];

interface Props {
    onComplete: () => void;
}

export default function OnboardingScreen({ onComplete }: Props) {
    const { saveProfile } = useUserStore();
    const [step, setStep] = useState(0);
    const [form, setForm] = useState({
        name: '',
        gender: 'male' as 'male' | 'female',
        age: '',
        height: '',
        weight: '',
        activityLevel: 'moderate' as UserProfile['activityLevel'],
        goal: 'lose' as UserProfile['goal'],
        goalWeight: '',
    });

    const handleComplete = async () => {
        const profile: UserProfile = {
            name: form.name,
            gender: form.gender,
            age: Number(form.age) || 25,
            height: Number(form.height) || 170,
            weight: Number(form.weight) || 70,
            activityLevel: form.activityLevel,
            goal: form.goal,
            goalWeight: Number(form.goalWeight) || 65,
        };
        await saveProfile(profile);
        onComplete();
    };

    const steps = [
        // Step 0 — Welcome
        <View style={styles.stepContainer} key="welcome">
            <View style={styles.welcomeContent}>
                <Text style={styles.welcomeEyebrow}>WELCOME TO</Text>
                <Text style={styles.welcomeTitle}>Diari{'\n'}Food</Text>
                <Text style={styles.welcomeSubtitle}>
                    Your intelligent nutrition companion. Photograph your meals, track your progress, reach your goals.
                </Text>
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep(1)}>
                <Text style={styles.primaryBtnText}>GET STARTED</Text>
            </TouchableOpacity>
        </View>,

        // Step 1 — Goal
        <View style={styles.stepContainer} key="goal">
            <View style={{ flex: 1 }}>
                <Text style={styles.stepEyebrow}>STEP 1 OF 3</Text>
                <Text style={styles.stepTitle}>What's your{'\n'}primary goal?</Text>
                <View style={styles.goalCards}>
                    {GOALS.map((g) => (
                        <TouchableOpacity
                            key={g.key}
                            style={[styles.goalCard, form.goal === g.key && styles.goalCardOn]}
                            onPress={() => setForm({ ...form, goal: g.key as UserProfile['goal'] })}
                        >
                            <Text style={[styles.goalEmoji, form.goal === g.key && styles.goalEmojiOn]}>
                                {g.emoji}
                            </Text>
                            <Text style={[styles.goalTitle, form.goal === g.key && styles.goalTitleOn]}>
                                {g.title}
                            </Text>
                            <Text style={[styles.goalDesc, form.goal === g.key && styles.goalDescOn]}>
                                {g.desc}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep(2)}>
                <Text style={styles.primaryBtnText}>CONTINUE</Text>
            </TouchableOpacity>
        </View>,

        // Step 2 — Personal Info
        <KeyboardAvoidingView
            key="info"
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <ScrollView style={styles.scrollStep} showsVerticalScrollIndicator={false}>
                    <Text style={styles.stepEyebrow}>STEP 2 OF 3</Text>
                    <Text style={styles.stepTitle}>Tell us about{'\n'}yourself</Text>

                    <Text style={styles.fieldLabel}>YOUR NAME</Text>
                    <TextInput
                        style={styles.input}
                        value={form.name}
                        onChangeText={(v) => setForm({ ...form, name: v })}
                        placeholder="First name"
                        placeholderTextColor={C.textMuted}
                        returnKeyType="done"
                        onSubmitEditing={Keyboard.dismiss}
                    />

                    <Text style={styles.fieldLabel}>GENDER</Text>
                    <View style={styles.toggleRow}>
                        {(['male', 'female'] as const).map((g) => (
                            <TouchableOpacity
                                key={g}
                                style={[styles.toggleBtn, form.gender === g && styles.toggleBtnOn]}
                                onPress={() => setForm({ ...form, gender: g })}
                            >
                                <Text style={[styles.toggleText, form.gender === g && styles.toggleTextOn]}>
                                    {g === 'male' ? 'Male' : 'Female'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <View style={styles.fieldRow}>
                        <View style={styles.fieldHalf}>
                            <Text style={styles.fieldLabel}>AGE</Text>
                            <TextInput
                                style={styles.input}
                                value={form.age}
                                onChangeText={(v) => setForm({ ...form, age: v })}
                                keyboardType="numeric"
                                placeholder="28"
                                placeholderTextColor={C.textMuted}
                                returnKeyType="done"
                                onSubmitEditing={Keyboard.dismiss}
                            />
                        </View>
                        <View style={styles.fieldHalf}>
                            <Text style={styles.fieldLabel}>HEIGHT (CM)</Text>
                            <TextInput
                                style={styles.input}
                                value={form.height}
                                onChangeText={(v) => setForm({ ...form, height: v })}
                                keyboardType="numeric"
                                placeholder="170"
                                placeholderTextColor={C.textMuted}
                                returnKeyType="done"
                                onSubmitEditing={Keyboard.dismiss}
                            />
                        </View>
                    </View>

                    <View style={styles.fieldRow}>
                        <View style={styles.fieldHalf}>
                            <Text style={styles.fieldLabel}>CURRENT WEIGHT (KG)</Text>
                            <TextInput
                                style={styles.input}
                                value={form.weight}
                                onChangeText={(v) => setForm({ ...form, weight: v })}
                                keyboardType="numeric"
                                placeholder="70"
                                placeholderTextColor={C.textMuted}
                                returnKeyType="done"
                                onSubmitEditing={Keyboard.dismiss}
                            />
                        </View>
                        <View style={styles.fieldHalf}>
                            <Text style={styles.fieldLabel}>GOAL WEIGHT (KG)</Text>
                            <TextInput
                                style={styles.input}
                                value={form.goalWeight}
                                onChangeText={(v) => setForm({ ...form, goalWeight: v })}
                                keyboardType="numeric"
                                placeholder="65"
                                placeholderTextColor={C.textMuted}
                                returnKeyType="done"
                                onSubmitEditing={Keyboard.dismiss}
                            />
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[styles.primaryBtn, { marginTop: 32, marginBottom: 48 }]}
                        onPress={() => {
                            Keyboard.dismiss();
                            setStep(3);
                        }}
                    >
                        <Text style={styles.primaryBtnText}>CONTINUE</Text>
                    </TouchableOpacity>
                </ScrollView>
            </TouchableWithoutFeedback>
        </KeyboardAvoidingView>,

        // Step 3 — Activity
        <ScrollView key="activity" style={styles.scrollStep} showsVerticalScrollIndicator={false}>
            <Text style={styles.stepEyebrow}>STEP 3 OF 3</Text>
            <Text style={styles.stepTitle}>How active{'\n'}are you?</Text>
            <Text style={styles.stepSubtitle}>
                This helps us calculate your daily calorie needs accurately.
            </Text>

            {ACTIVITY_LEVELS.map((level) => (
                <TouchableOpacity
                    key={level.key}
                    style={[styles.activityCard, form.activityLevel === level.key && styles.activityCardOn]}
                    onPress={() => setForm({ ...form, activityLevel: level.key as UserProfile['activityLevel'] })}
                >
                    <View style={styles.activityContent}>
                        <Text style={[styles.activityTitle, form.activityLevel === level.key && styles.activityTitleOn]}>
                            {level.title}
                        </Text>
                        <Text style={[styles.activityDesc, form.activityLevel === level.key && styles.activityDescOn]}>
                            {level.desc}
                        </Text>
                    </View>
                    <View style={[styles.activityDot, form.activityLevel === level.key && styles.activityDotOn]} />
                </TouchableOpacity>
            ))}

            <TouchableOpacity
                style={[styles.primaryBtn, { marginTop: 16, marginBottom: 48 }]}
                onPress={handleComplete}
            >
                <Text style={styles.primaryBtnText}>START TRACKING</Text>
            </TouchableOpacity>
        </ScrollView>,
    ];

    return (
        <View style={styles.container}>
            {step > 0 && (
                <View style={styles.topBar}>
                    <TouchableOpacity onPress={() => setStep(step - 1)}>
                        <Text style={styles.backText}>←</Text>
                    </TouchableOpacity>
                    <View style={styles.progressBar}>
                        {[1, 2, 3].map((i) => (
                            <View key={i} style={[styles.progressDot, step >= i && styles.progressDotOn]} />
                        ))}
                    </View>
                </View>
            )}
            {steps[step]}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },

    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: 60,
        paddingBottom: 8,
        gap: 16,
    },
    backText: { fontSize: 22, color: C.textLight },
    progressBar: { flex: 1, flexDirection: 'row', gap: 6 },
    progressDot: { flex: 1, height: 2, backgroundColor: C.border, borderRadius: 1 },
    progressDotOn: { backgroundColor: C.gold },

    stepContainer: { flex: 1, paddingHorizontal: 28, paddingBottom: 48, paddingTop: 40 },
    scrollStep: { flex: 1, paddingHorizontal: 28, paddingTop: 16 },

    welcomeContent: { flex: 1, justifyContent: 'center' },
    welcomeEyebrow: { fontSize: 11, letterSpacing: 3, color: C.gold, fontWeight: '600', marginBottom: 16 },
    welcomeTitle: { fontSize: 52, fontWeight: '200', color: C.text, lineHeight: 58, marginBottom: 24 },
    welcomeSubtitle: { fontSize: 16, color: C.textLight, lineHeight: 26 },

    stepEyebrow: { fontSize: 11, letterSpacing: 3, color: C.gold, fontWeight: '600', marginBottom: 12 },
    stepTitle: { fontSize: 36, fontWeight: '200', color: C.text, lineHeight: 44, marginBottom: 8 },
    stepSubtitle: { fontSize: 14, color: C.textLight, lineHeight: 22, marginBottom: 24 },

    goalCards: { flex: 1, justifyContent: 'center', gap: 12, marginVertical: 24 },
    goalCard: {
        borderWidth: 1,
        borderColor: C.border,
        borderRadius: 12,
        padding: 20,
    },
    goalCardOn: { borderColor: C.gold, backgroundColor: C.goldLight },
    goalEmoji: { fontSize: 22, color: C.textMuted, marginBottom: 8 },
    goalEmojiOn: { color: C.gold },
    goalTitle: { fontSize: 17, fontWeight: '500', color: C.text, marginBottom: 4 },
    goalTitleOn: { color: C.text },
    goalDesc: { fontSize: 13, color: C.textMuted },
    goalDescOn: { color: C.textLight },

    fieldLabel: {
        fontSize: 10,
        letterSpacing: 2,
        color: C.textMuted,
        fontWeight: '600',
        marginBottom: 8,
        marginTop: 24,
    },
    input: {
        borderBottomWidth: 1,
        borderBottomColor: C.border,
        paddingVertical: 12,
        fontSize: 17,
        color: C.text,
    },
    fieldRow: { flexDirection: 'row', gap: 20 },
    fieldHalf: { flex: 1 },

    toggleRow: { flexDirection: 'row', gap: 10 },
    toggleBtn: {
        flex: 1,
        padding: 14,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: C.border,
        alignItems: 'center',
    },
    toggleBtnOn: { backgroundColor: C.gold, borderColor: C.gold },
    toggleText: { fontSize: 14, color: C.textLight },
    toggleTextOn: { color: '#fff', fontWeight: '600' },

    activityCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 18,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: C.border,
        marginBottom: 10,
    },
    activityCardOn: { borderColor: C.gold, backgroundColor: C.goldLight },
    activityContent: { flex: 1 },
    activityTitle: { fontSize: 15, fontWeight: '500', color: C.text, marginBottom: 3 },
    activityTitleOn: { color: C.text },
    activityDesc: { fontSize: 13, color: C.textMuted },
    activityDescOn: { color: C.textLight },
    activityDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: C.border },
    activityDotOn: { backgroundColor: C.gold, borderColor: C.gold },

    primaryBtn: {
        backgroundColor: C.text,
        borderRadius: 8,
        padding: 18,
        alignItems: 'center',
    },
    primaryBtnText: { color: '#fff', fontSize: 12, letterSpacing: 2, fontWeight: '600' },
});