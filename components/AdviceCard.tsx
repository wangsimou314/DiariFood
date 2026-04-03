import { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { useAdviceStore } from '../store/adviceStore';
import { useDailyStore } from '../store/dailyStore';
import { useUserStore } from '../store/userStore';
import { schedulePlanReminders } from '../services/notifications';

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

export default function AdviceCard() {
    const { advice, selectedPlanId, isLoading, lastGenerated, loadAdvice, generateAdvice, selectPlan } =
        useAdviceStore();
    const { meals } = useDailyStore();
    const { profile, weightRecords, getDailyCalorieTarget } = useUserStore();
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        loadAdvice();
    }, []);

    const daysSinceGenerated = lastGenerated
        ? Math.floor((Date.now() - lastGenerated) / (1000 * 60 * 60 * 24))
        : null;

    const handleGenerate = async () => {
        if (!profile) {
            Alert.alert('Please complete your profile first.');
            return;
        }
        if (meals.length === 0) {
            Alert.alert('Log some meals first to get personalised advice.');
            return;
        }
        try {
            await generateAdvice(meals, profile, weightRecords, getDailyCalorieTarget());
            setExpanded(true);
        } catch (error) {
            Alert.alert('Error', 'Could not generate advice. Please try again.');
        }
    };

    const handleSelectPlan = async (planId: string) => {
        await selectPlan(planId);
        const plan = advice?.plans.find((p) => p.id === planId);
        if (plan) {
            await schedulePlanReminders(plan.title, plan.actions);
        }
        Alert.alert('Plan Saved', 'Your plan has been saved and reminders scheduled.');
    };

    const selectedPlan = advice?.plans.find((p) => p.id === selectedPlanId);

    return (
        <View style={styles.container}>

            <TouchableOpacity
                style={styles.header}
                onPress={() => advice && setExpanded(!expanded)}
            >
                <View style={styles.headerLeft}>
                    <Text style={styles.eyebrow}>WEEKLY AI ADVICE</Text>
                    {lastGenerated && (
                        <Text style={styles.subtitle}>
                            {daysSinceGenerated === 0 ? 'Generated today' : `${daysSinceGenerated} days ago`}
                        </Text>
                    )}
                </View>
                {advice && (
                    <Text style={styles.chevron}>{expanded ? '↑' : '↓'}</Text>
                )}
            </TouchableOpacity>

            {selectedPlan && !expanded && (
                <View style={styles.activePlan}>
                    <Text style={styles.activePlanLabel}>ACTIVE PLAN</Text>
                    <Text style={styles.activePlanTitle}>{selectedPlan.title}</Text>
                </View>
            )}

            {expanded && advice && (
                <View style={styles.content}>
                    <View style={styles.divider} />

                    <Text style={styles.summary}>{advice.summary}</Text>

                    {advice.issues.length > 0 && (
                        <View style={styles.issuesBox}>
                            <Text style={styles.issuesLabel}>THIS WEEK'S ISSUES</Text>
                            {advice.issues.map((issue, i) => (
                                <Text key={i} style={styles.issueText}>— {issue}</Text>
                            ))}
                        </View>
                    )}

                    <Text style={styles.plansLabel}>CHOOSE YOUR PLAN</Text>
                    {advice.plans.map((plan) => (
                        <TouchableOpacity
                            key={plan.id}
                            style={[styles.planCard, selectedPlanId === plan.id && styles.planCardOn]}
                            onPress={() => handleSelectPlan(plan.id)}
                        >
                            <View style={styles.planHeader}>
                                <Text style={[styles.planTitle, selectedPlanId === plan.id && styles.planTitleOn]}>
                                    {plan.title}
                                </Text>
                                {selectedPlanId === plan.id && (
                                    <Text style={styles.selectedMark}>✓</Text>
                                )}
                            </View>
                            <Text style={[styles.planDesc, selectedPlanId === plan.id && styles.planDescOn]}>
                                {plan.description}
                            </Text>
                            {plan.actions.map((action, i) => (
                                <Text key={i} style={[styles.actionText, selectedPlanId === plan.id && styles.actionTextOn]}>
                                    {i + 1}. {action}
                                </Text>
                            ))}
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {isLoading ? (
                <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color={C.gold} />
                    <Text style={styles.loadingText}>Analysing your week...</Text>
                </View>
            ) : (
                <TouchableOpacity style={styles.generateBtn} onPress={handleGenerate}>
                    <Text style={styles.generateBtnText}>
                        {advice ? 'REGENERATE ADVICE' : 'GET WEEKLY ADVICE'}
                    </Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: C.card,
        marginHorizontal: 16,
        marginBottom: 16,
        borderRadius: 12,
        padding: 20,
        borderWidth: 1,
        borderColor: C.border,
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    headerLeft: { flex: 1 },
    eyebrow: { fontSize: 10, letterSpacing: 2, color: C.gold, fontWeight: '600', marginBottom: 4 },
    subtitle: { fontSize: 12, color: C.textMuted },
    chevron: { fontSize: 14, color: C.textMuted, marginLeft: 8 },

    activePlan: {
        backgroundColor: C.goldLight,
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
    },
    activePlanLabel: { fontSize: 9, letterSpacing: 2, color: C.gold, fontWeight: '600', marginBottom: 4 },
    activePlanTitle: { fontSize: 13, color: C.text, fontWeight: '500' },

    content: { marginBottom: 16 },
    divider: { height: 1, backgroundColor: C.border, marginBottom: 16 },

    summary: { fontSize: 14, color: C.textLight, lineHeight: 22, marginBottom: 16 },

    issuesBox: {
        backgroundColor: C.bg,
        borderRadius: 8,
        padding: 14,
        marginBottom: 16,
    },
    issuesLabel: { fontSize: 9, letterSpacing: 2, color: C.textMuted, fontWeight: '600', marginBottom: 10 },
    issueText: { fontSize: 13, color: C.textLight, marginBottom: 6, lineHeight: 20 },

    plansLabel: { fontSize: 9, letterSpacing: 2, color: C.textMuted, fontWeight: '600', marginBottom: 12 },

    planCard: {
        borderWidth: 1,
        borderColor: C.border,
        borderRadius: 10,
        padding: 14,
        marginBottom: 10,
    },
    planCardOn: { borderColor: C.gold, backgroundColor: C.goldLight },
    planHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
    planTitle: { fontSize: 14, fontWeight: '600', color: C.text },
    planTitleOn: { color: C.text },
    selectedMark: { fontSize: 14, color: C.gold, fontWeight: '700' },
    planDesc: { fontSize: 13, color: C.textMuted, marginBottom: 10, lineHeight: 20 },
    planDescOn: { color: C.textLight },
    actionText: { fontSize: 12, color: C.textMuted, marginBottom: 4, lineHeight: 18 },
    actionTextOn: { color: C.textLight },

    loadingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 12,
    },
    loadingText: { color: C.textMuted, fontSize: 13 },

    generateBtn: {
        borderWidth: 1,
        borderColor: C.border,
        borderRadius: 8,
        padding: 14,
        alignItems: 'center',
    },
    generateBtnText: { fontSize: 11, letterSpacing: 2, color: C.textLight, fontWeight: '600' },
});