import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../constants/styles";
import {
  logNotificationStatus,
  scheduleReadingReminder,
  cancelReadingReminder,
  getBooklistPushToken,
} from "../services/notificationService";

export default function ReadingReminderPanel() {
  const [title, setTitle] = useState("");
  const [id, setId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function schedule(seconds: number) {
    setBusy(true);
    try {
      if (id) {
        await cancelReadingReminder(id);
        setId(null);
      }
      const next = await scheduleReadingReminder(title, seconds);
      setId(next);
      await logNotificationStatus();
      setMessage(`Pengingat dijadwalkan dalam ${seconds} detik.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gagal menjadwalkan pengingat.");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!id) return;
    setBusy(true);
    try {
      await cancelReadingReminder(id);
      setId(null);
      setMessage("Pengingat dibatalkan.");
    } catch {
      setMessage("Gagal membatalkan pengingat.");
    } finally {
      setBusy(false);
    }
  }
async function registerPush() {
  setBusy(true);

  try {
    const token = await getBooklistPushToken();
    console.log("[BOOKLIST] Expo Push Token:", token);
    setMessage("Push token berhasil dibuat. Periksa PowerShell.");
  } catch (error) {
    setMessage(
      error instanceof Error
        ? error.message
        : "Gagal mengambil push token."
    );
  } finally {
    setBusy(false);
  }
}

  return (
    <View style={s.card}>
      <Text style={s.heading}>Pengingat membaca</Text>
      <Text style={s.caption}>Atur notifikasi untuk mengingatkan waktu membaca.</Text>
      <TextInput
        style={s.input}
        value={title}
        onChangeText={setTitle}
        placeholder="Judul buku"
        editable={!busy}
      />
      <Pressable style={s.button} disabled={busy || !title.trim()}
        onPress={() => void schedule(5)}>
        <Text style={s.buttonText}>Tes notifikasi 5 detik</Text>
      </Pressable>
      <Pressable style={s.button} disabled={busy || !title.trim()}
        onPress={() => void schedule(60)}>
        <Text style={s.buttonText}>Jadwalkan 1 menit</Text>
      </Pressable>
      {id && (
        <Pressable style={s.cancel} disabled={busy} onPress={() => void cancel()}>
          <Text style={s.buttonText}>Batalkan pengingat</Text>
        </Pressable>
      )}
<Pressable
  style={s.button}
  disabled={busy}
  onPress={() => void registerPush()}
>
  <Text style={s.buttonText}>Aktifkan push notification</Text>
</Pressable>
      {!!message && <Text style={s.caption}>{message}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 16,
    borderWidth: 1, borderColor: colors.border, gap: 10 },
  heading: { fontSize: 18, fontWeight: "800", color: colors.title },
  caption: { fontSize: 13, color: colors.text },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.border,
    borderRadius: 13, paddingHorizontal: 12, color: colors.title },
  button: { minHeight: 46, borderRadius: 13, backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center" },
  cancel: { minHeight: 46, borderRadius: 13, backgroundColor: "#B91C1C",
    alignItems: "center", justifyContent: "center" },
  buttonText: { color: colors.white, fontWeight: "700" },
});
