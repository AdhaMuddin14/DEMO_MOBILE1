import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function prepareNotifications(): Promise<boolean> {
  if (Platform.OS === "web") return false;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reading-reminders", {
      name: "Pengingat Membaca",
      importance: 4,
      sound: "default",
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function scheduleReadingReminder(
  title: string,
  seconds: number,
): Promise<string> {
  if (!title.trim() || !Number.isInteger(seconds) || seconds < 1) {
    throw new Error("Judul dan waktu pengingat tidak valid.");
  }

  const allowed = await prepareNotifications();

  if (!allowed) {
    throw new Error("Izin notifikasi belum diberikan.");
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Pengingat BOOKLIST",
      body: `Waktunya membaca: ${title.trim()}`,
      sound: "default",
      data: { screen: "activity" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats: false,
      ...(Platform.OS === "android" ? { channelId: "reading-reminders" } : {}),
    },
  });
}

export async function cancelReadingReminder(id: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(id);
}
export async function logNotificationStatus(): Promise<void> {
  try {
    const permissions = await Notifications.getPermissionsAsync();
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    console.log("[BOOKLIST] Izin:", JSON.stringify(permissions));
    console.log("[BOOKLIST] Jumlah jadwal:", scheduled.length);

    if (Platform.OS === "android") {
      const channel = await Notifications.getNotificationChannelAsync(
        "reading-reminders",
      );
      console.log("[BOOKLIST] Kanal:", JSON.stringify(channel));
    }
  } catch (error) {
    console.log("[BOOKLIST] Gagal memeriksa notifikasi:", String(error));
  }
}