import { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Switch,
    Alert,
    Modal,
    ScrollView,
} from 'react-native';
import {
    requestNotificationPermission,
    scheduleFixedReminders,
    sendWeeklyAdviceNotification,
} from '../services/notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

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

const NOTIF_KEY = 'notification_settings';
const TIMES_KEY = 'notification_times';

interface NotifSettings {
    mealReminders: boolean;
    waterReminders: boolean;
    weeklyAdvice: boolean;
}

interface NotifTimes {
    breakfast: string;
    lunch: string;
    dinner: string;
    weeklyDay: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function NotificationSettings() {
    const [settings, setSettings] = useState<NotifSettings>({
        mealReminders: false,
        waterReminders: false,
        weeklyAdvice: false,
    });
    const [times, setTimes] = useState<NotifTimes>({
        breakfast: '08:00',
        lunch: '12:00',
        dinner: '18:00',
        weeklyDay: 'Monday',
    });
    const [hasPermission, setHasPermission] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState<string | null>(null);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        const data = await AsyncStorage.getItem(NOTIF_KEY);
        const timesData = await AsyncStorage.getItem(TIMES_KEY);
        if (data) setSettings(JSON.parse(data));
        if (timesData) setTimes(JSON.parse(timesData));
    };

    const saveSettings = async (newSettings: NotifSettings) => {
        await AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(newSettings));
        setSettings(newSettings);
    };

    const saveTimes = async (newTimes: NotifTimes) => {
        await AsyncStorage.setItem(TIMES_KEY, JSON.stringify(newTimes));
        setTimes(newTimes);
    };

    const handleToggle = async (key: keyof NotifSettings, value: boolean) => {
        if (value && !hasPermission) {
            const granted = await requestNotificationPermission();
            if (!granted) {
                Alert.alert('Permission Required', 'Please enable notifications in Settings.');
                return;
            }
            setHasPermission(true);
        }
        const newSettings = { ...settings, [key]: value };
        await saveSettings(newSettings);
        if (key === 'mealReminders' || key === 'waterReminders') {
            if (newSettings.mealReminders || newSettings.waterReminders) {
                await scheduleFixedReminders();
            }
        }
        if (key === 'weeklyAdvice' && value) {
            await sendWeeklyAdviceNotification();
        }
    };

    const handleTimeSelect = async (field: keyof NotifTimes, value: string) => {
        const newTimes = { ...times, [field]: value };
        await saveTimes(newTimes);
        setShowTimePicker(null);
        if (settings.mealReminders) await scheduleFixedReminders();
    };

    const items = [
        {
            key: 'mealReminders' as keyof NotifSettings,
            symbol: '◷',
            title: 'Meal Reminders',
            desc: `${times.breakfast} · ${times.lunch} · ${times.dinner}`,
            editable: [
                { label: 'Breakfast', field: 'breakfast' as keyof NotifTimes, options: HOURS },
                { label: 'Lunch', field: 'lunch' as keyof NotifTimes, options: HOURS },
                { label: 'Dinner', field: 'dinner' as keyof NotifTimes, options: HOURS },
            ],
        },
        {
            key: 'waterReminders' as keyof NotifSettings,
            symbol: '◌',
            title: 'Water Reminders',
            desc: 'Every 2 hours · 9am to 7pm',
            editable: [],
        },
        {
            key: 'weeklyAdvice' as keyof NotifSettings,
            symbol: '◈',
            title: 'Weekly AI Advice',
            desc: `Every ${times.weeklyDay} at 9am`,
            editable: [
                { label: 'Day', field: 'weeklyDay' as keyof NotifTimes, options: DAYS },
            ],
        },
    ];

    return (
        <View style={styles.container}>
            <Text style={styles.label}>NOTIFICATIONS</Text>

            {items.map((item, idx) => (
                <View key={item.key}>
                    <View style={[styles.row, idx < items.length - 1 && styles.rowBorder]}>
                        <Text style={styles.symbol}>{item.symbol}</Text>
                        <View style={styles.rowContent}>
                            <Text style={styles.itemTitle}>{item.title}</Text>
                            <TouchableOpacity
                                onPress={() => item.editable.length > 0 && setShowTimePicker(item.key)}
                                disabled={item.editable.length === 0}
                            >
                                <Text style={[styles.itemDesc, item.editable.length > 0 && styles.itemDescEditable]}>
                                    {item.desc}{item.editable.length > 0 ? ' ↗' : ''}
                                </Text>
                            </TouchableOpacity>
                        </View>
                        <Switch
                            value={settings[item.key]}
                            onValueChange={(v) => handleToggle(item.key, v)}
                            trackColor={{ false: C.border, true: C.gold }}
                            thumbColor="#fff"
                        />
                    </View>

                    {/* Time Picker Modal */}
                    {item.editable.length > 0 && (
                        <Modal visible={showTimePicker === item.key} transparent animationType="slide">
                            <View style={styles.modalOverlay}>
                                <View style={styles.modalCard}>
                                    <Text style={styles.modalTitle}>
                                        {item.title.toUpperCase()}
                                    </Text>
                                    {item.editable.map((e) => (
                                        <View key={e.field} style={styles.pickerSection}>
                                            <Text style={styles.pickerSectionLabel}>{e.label.toUpperCase()}</Text>
                                            <ScrollView
                                                horizontal
                                                showsHorizontalScrollIndicator={false}
                                                style={styles.optionScroll}
                                            >
                                                {e.options.map((opt) => (
                                                    <TouchableOpacity
                                                        key={opt}
                                                        style={[
                                                            styles.optionChip,
                                                            times[e.field] === opt && styles.optionChipOn,
                                                        ]}
                                                        onPress={() => handleTimeSelect(e.field, opt)}
                                                    >
                                                        <Text style={[
                                                            styles.optionChipText,
                                                            times[e.field] === opt && styles.optionChipTextOn,
                                                        ]}>
                                                            {opt}
                                                        </Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </ScrollView>
                                        </View>
                                    ))}
                                    <TouchableOpacity
                                        style={styles.modalCloseBtn}
                                        onPress={() => setShowTimePicker(null)}
                                    >
                                        <Text style={styles.modalCloseBtnText}>DONE</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </Modal>
                    )}
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 20,
        marginBottom: 14,
    },
    label: {
        fontSize: 10,
        letterSpacing: 2,
        color: C.textMuted,
        fontWeight: '600',
        marginBottom: 16,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        gap: 12,
    },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: C.border },
    symbol: { fontSize: 20, color: C.textMuted, width: 28, textAlign: 'center' },
    rowContent: { flex: 1 },
    itemTitle: { fontSize: 14, fontWeight: '500', color: C.text, marginBottom: 3 },
    itemDesc: { fontSize: 12, color: C.textMuted },
    itemDescEditable: { color: C.gold },

    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
    },
    modalCard: {
        backgroundColor: '#fff',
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
    pickerSection: { marginBottom: 20 },
    pickerSectionLabel: {
        fontSize: 10,
        letterSpacing: 2,
        color: C.textMuted,
        fontWeight: '600',
        marginBottom: 10,
    },
    optionScroll: { flexGrow: 0 },
    optionChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: C.border,
        marginRight: 8,
        backgroundColor: C.bg,
    },
    optionChipOn: { backgroundColor: C.gold, borderColor: C.gold },
    optionChipText: { fontSize: 13, color: C.textLight },
    optionChipTextOn: { color: '#fff', fontWeight: '600' },

    modalCloseBtn: {
        backgroundColor: C.text,
        borderRadius: 8,
        padding: 16,
        alignItems: 'center',
        marginTop: 8,
    },
    modalCloseBtnText: { color: '#fff', fontSize: 12, letterSpacing: 2, fontWeight: '600' },
});