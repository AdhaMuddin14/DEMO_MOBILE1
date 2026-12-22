import Constants from "expo-constants";
import * as Device from "expo-device";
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
  if (Platform.OS === "web") {
    throw new Error("Push notification hanya tersedia di aplikasi mobile.");
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reading-reminders", {
      name: "Pengingat Membaca",
      importance: Notifications.AndroidImportance.HIGH,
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
      const channel =
        await Notifications.getNotificationChannelAsync("reading-reminders");

      console.log("[BOOKLIST] Kanal:", JSON.stringify(channel));
    }
  } catch (error) {
    console.log("[BOOKLIST] Gagal memeriksa notifikasi:", String(error));
  }
}

export async function getBooklistPushToken(): Promise<string> {
  if (Platform.OS === "web") {
    throw new Error("Gunakan aplikasi Android untuk tes push.");
  }

  if (!Device.isDevice) {
    throw new Error("Gunakan HP fisik untuk pengujian ini.");
  }

  const allowed = await prepareNotifications();

  if (!allowed) {
    throw new Error("Izin notifikasi belum diberikan.");
  }

  const projectId =
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId;

  if (!projectId) {
    throw new Error("EAS projectId tidak ditemukan.");
  }

  const token = await Notifications.getExpoPushTokenAsync({
    projectId,
  });

  return token.data;
}
