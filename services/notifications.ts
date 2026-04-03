import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export async function requestNotificationPermission(): Promise<boolean> {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
}

export async function scheduleFixedReminders() {
    await Notifications.cancelAllScheduledNotificationsAsync();

    await Notifications.scheduleNotificationAsync({
        content: {
            title: '🍳 Breakfast Time',
            body: "Don't forget to log your breakfast!",
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: 8,
            minute: 0,
        },
    });

    await Notifications.scheduleNotificationAsync({
        content: {
            title: '🥗 Lunch Time',
            body: 'Time to log your lunch!',
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: 12,
            minute: 0,
        },
    });

    await Notifications.scheduleNotificationAsync({
        content: {
            title: '🍽 Dinner Time',
            body: 'Remember to log your dinner!',
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: 18,
            minute: 30,
        },
    });

    const waterHours = [9, 11, 13, 15, 17, 19];
    for (const hour of waterHours) {
        await Notifications.scheduleNotificationAsync({
            content: {
                title: '💧 Hydration Reminder',
                body: 'Time to drink some water!',
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DAILY,
                hour,
                minute: 0,
            },
        });
    }
}

export async function schedulePlanReminders(planTitle: string, actions: string[]) {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notif of scheduled) {
        if (notif.content.data?.type === 'plan') {
            await Notifications.cancelScheduledNotificationAsync(notif.identifier);
        }
    }

    await Notifications.scheduleNotificationAsync({
        content: {
            title: `📋 Your Plan: ${planTitle}`,
            body: actions[0],
            data: { type: 'plan' },
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: 9,
            minute: 30,
        },
    });
}

export async function sendWeeklyAdviceNotification() {
    await Notifications.scheduleNotificationAsync({
        content: {
            title: '🤖 Your Weekly AI Advice is Ready',
            body: 'Tap to see your personalized health insights and plan for next week.',
            data: { type: 'weekly_advice' },
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: 2,
            hour: 9,
            minute: 0,
        },
    });
}