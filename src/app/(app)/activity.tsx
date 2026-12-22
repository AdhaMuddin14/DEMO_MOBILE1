import ReadingReminderPanel from "../../components/ReadingReminderPanel";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, FlatList, Pressable, RefreshControl,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../../constants/styles";
import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";
import type { Database } from "../../types/database";

type Task = Database["public"]["Tables"]["library_tasks"]["Row"];

export default function ActivityScreen() {
  const { user, realtimeRevision } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [points, setPoints] = useState("100");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const userId = user?.id;

  const loadTasks = useCallback(async (refresh = false) => {
    if (!userId) {
      setTasks([]);
      setLoading(false);
      return;
    }
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const { data, error: err } = await supabase
        .from("library_tasks")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (err) throw err;
      setTasks(data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message :
        (e as { message?: string }).message ?? "Gagal memuat tugas.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  useEffect(() => {
    void Promise.resolve().then(() => loadTasks());
  }, [loadTasks, realtimeRevision]);

  async function addTask() {
    if (!userId || saving) return;
    const n = Number(points);
    if (!title.trim() || !points.trim() || !Number.isInteger(n) || n < 0) {
      setError("Isi judul dan poin tugas dengan benar.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { data, error: err } = await supabase
        .from("library_tasks")
        .insert({
          user_id: userId,
          task_title: title.trim(),
          reward_points: n,
          status: "pending",
        })
        .select("*").single();
      if (err) throw err;
      setTasks(current => [data, ...current.filter(t => t.id !== data.id)]);
      setTitle("");
      setPoints("100");
    } catch (e) {
      setError((e as { message?: string }).message ?? "Gagal menambahkan tugas.");
    } finally {
      setSaving(false);
    }
  }

  async function changeTask(task: Task, remove = false) {
    if (!userId || busyId !== null) return;
    setBusyId(task.id);
    setError("");
    try {
      if (remove) {
        const { error: err } = await supabase.from("library_tasks")
          .delete().eq("id", task.id).eq("user_id", userId)
          .select("id").single();
        if (err) throw err;
        setTasks(current => current.filter(t => t.id !== task.id));
      } else {
        const status = task.status === "pending" ? "completed" : "pending";
        const { data, error: err } = await supabase.from("library_tasks")
          .update({ status }).eq("id", task.id).eq("user_id", userId)
          .select("*").single();
        if (err) throw err;
        setTasks(current => current.map(t => t.id === task.id ? data : t));
      }
    } catch (e) {
      setError((e as { message?: string }).message ?? "Gagal memperbarui tugas.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <SafeAreaView style={s.screen} edges={["top"]}>
      <FlatList
        data={tasks}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={refreshing}
          onRefresh={() => void loadTasks(true)} />}
        ListHeaderComponent={
          <View style={s.header}>
            <Text style={s.eyebrow}>BOOKLIST</Text>
            <Text style={s.title}>Aktivitas</Text>
            <Text style={s.caption}>Kelola tugas koleksi dan progres bacaanmu.</Text>
            <ReadingReminderPanel />
            <View style={s.card}>
              <Text style={s.heading}>Tambah tugas</Text>
              <Text style={s.label}>Judul tugas</Text>
              <TextInput style={s.input} value={title} onChangeText={setTitle}
                placeholder="Masukkan judul tugas" editable={!saving} />
              <Text style={s.label}>Poin</Text>
              <TextInput style={s.input} value={points} onChangeText={setPoints}
                keyboardType="number-pad" editable={!saving} />
              <Pressable style={s.button} disabled={saving} onPress={() => void addTask()}>
                {saving ? <ActivityIndicator color={colors.white} /> :
                  <Text style={s.buttonText}>Tambah tugas</Text>}
              </Pressable>
            </View>
            <Text style={s.heading}>Daftar tugas ({tasks.length})</Text>
            {!!error && <Text style={s.error}>{error}</Text>}
            {loading && <ActivityIndicator color={colors.primary} />}
          </View>
        }
        renderItem={({ item }) => (
          <View style={s.card}>
            <Text style={s.heading}>{item.task_title}</Text>
            <Text style={s.caption}>{item.reward_points} poin · {
              item.status === "completed" ? "Selesai" : "Belum selesai"
            }</Text>
            <View style={s.actions}>
              <Pressable style={[s.button, { flex: 1 }]} disabled={busyId !== null}
                onPress={() => void changeTask(item)}>
                <Text style={s.buttonText}>{item.status === "completed"
                  ? "Buka lagi" : "Tandai selesai"}</Text>
              </Pressable>
              <Pressable style={[s.button, { backgroundColor: "#B91C1C" }]}
                disabled={busyId !== null} onPress={() => Alert.alert(
                  "Hapus tugas?", item.task_title, [
                    { text: "Batal", style: "cancel" },
                    { text: "Hapus", style: "destructive",
                      onPress: () => void changeTask(item, true) },
                  ])}>
                <Ionicons name="trash-outline" size={20} color={colors.white} />
              </Pressable>
            </View>
          </View>
        )}
        ListEmptyComponent={!loading && !error ?
          <Text style={s.caption}>Belum ada tugas koleksi.</Text> : undefined}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 18, paddingBottom: 115, gap: 12 },
  header: { gap: 12 },
  eyebrow: { fontSize: 10, letterSpacing: 2, fontWeight: "800", color: colors.accent },
  title: { fontSize: 28, fontWeight: "900", color: colors.title },
  heading: { fontSize: 18, fontWeight: "800", color: colors.title },
  caption: { fontSize: 13, color: colors.text },
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 16,
    borderWidth: 1, borderColor: colors.border, gap: 10 },
  label: { fontSize: 13, fontWeight: "600", color: colors.text },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.border,
    borderRadius: 13, paddingHorizontal: 12, color: colors.title },
  button: { minHeight: 46, borderRadius: 13, backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  buttonText: { color: colors.white, fontWeight: "700" },
  actions: { flexDirection: "row", gap: 8 },
  error: { color: "#B91C1C" },
});


