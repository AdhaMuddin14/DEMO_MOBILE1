import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../constants/styles";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";

export default function EditDisplayName() {
  const { user } = useAuth();
  const display = user?.user_metadata?.display_name;
  const [name, setName] = useState(typeof display === "string" ? display : "");
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { display_name: name.trim() },
      });
      if (error) throw error;
      Alert.alert("Berhasil", "Nama pengguna diperbarui.");
    } catch (e) {
      Alert.alert("Gagal", (e as { message?: string }).message ?? "Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={s.card}>
      <Text style={s.label}>Nama pengguna</Text>
      <TextInput style={s.input} value={name} onChangeText={setName}
        editable={!busy} placeholder="Masukkan nama" />
      <Pressable style={s.button} disabled={busy || !name.trim()} onPress={() => void save()}>
        <Text style={s.text}>{busy ? "Menyimpan..." : "Simpan nama"}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginTop: 14, padding: 14, gap: 10, backgroundColor: colors.card,
    borderRadius: 17, borderWidth: 1, borderColor: colors.border },
  label: { color: colors.title, fontWeight: "700" },
  input: { minHeight: 46, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, paddingHorizontal: 12, color: colors.title },
  button: { minHeight: 44, borderRadius: 12, backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center" },
  text: { color: colors.white, fontWeight: "700" },
});
