import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { supabase } from "../../lib/supabase";
import { colors } from "../../constants/styles";
import { useAuth } from "../../contexts/AuthContext";

function getAuthErrorMessage(error: unknown) {
  if (error instanceof Error) {
    const message = error.message.trim();
    const normalizedMessage = message.toLowerCase();

    if (
      /failed to fetch|network request failed|networkerror|load failed|fetch failed|gagal mengambil/.test(
        normalizedMessage,
      )
    ) {
      return "Tidak dapat terhubung ke server autentikasi Supabase. Periksa koneksi internet, URL project Supabase di .env, dan status project.";
    }

    if (message) return message;
  }

  return "Permintaan autentikasi gagal. Coba lagi dan periksa koneksi internet.";
}

export default function LoginScreen() {
  const { authError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleAuth() {
    if (loading) return;

    const cleanEmail = email.trim();
    const cleanPassword = password;
    const cleanDisplayName = displayName.trim();

    if (!cleanEmail || !cleanPassword.trim()) {
      setError("Email dan password wajib diisi.");
      return;
    }

    if (isRegistering && !cleanDisplayName) {
      setError("Nama lengkap wajib diisi saat daftar.");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const result = isRegistering
        ? await supabase.auth.signUp({
            email: cleanEmail,
            password: cleanPassword,
            options: {
              data: {
                display_name: cleanDisplayName,
                role: "member",
              },
            },
          })
        : await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password: cleanPassword,
          });

      

    if (result.error) {
        setError(getAuthErrorMessage(result.error));
      } else if (isRegistering && !result.data.session) {
        setNotice("Pendaftaran berhasil. Periksa email untuk konfirmasi akun.");
      }
    } catch (authRequestError) {
      setError(getAuthErrorMessage(authRequestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={loginStyles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={loginStyles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={loginStyles.container}>
          <View style={loginStyles.brandCard}>
            <View style={loginStyles.brandRow}>
              <View style={loginStyles.brandIcon}>
                <Ionicons name="library-outline" size={27} color={colors.primary} />
              </View>
              <View style={loginStyles.brandCopy}>
                <Text style={loginStyles.brandName}>
                BOOKLIST
                </Text>
                <Text style={loginStyles.brandTitle}>
                  {isRegistering ? "Buat akun anggota" : "Selamat datang"}
                </Text>
              </View>
            </View>
            <Text style={loginStyles.subtitle}>
              {isRegistering
                ? "Daftar untuk menyimpan dan mengelola koleksi bacaan."
                : "Masuk untuk melanjutkan aktivitas membaca."}
            </Text>
          </View>

          <View style={loginStyles.formCard}>
            <Text style={loginStyles.formTitle}>
              {isRegistering ? "Daftar" : "Masuk"}
            </Text>

            {isRegistering ? (
              <View style={loginStyles.inputRow}>
                <Ionicons name="person-outline" size={19} color={colors.text} />
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Nama Lengkap"
                  placeholderTextColor="#8794A8"
                  autoCapitalize="words"
                  editable={!loading}
                  style={loginStyles.input}
                />
              </View>
            ) : null}

            <View style={loginStyles.inputRow}>
              <Ionicons name="mail-outline" size={19} color={colors.text} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email"
                placeholderTextColor="#8794A8"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                style={loginStyles.input}
              />
            </View>

            <View style={loginStyles.inputRow}>
              <Ionicons name="lock-closed-outline" size={19} color={colors.text} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor="#8794A8"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                style={loginStyles.input}
              />
            </View>

            {authError ? (
              <Text accessibilityLiveRegion="polite" style={loginStyles.errorMessage}>
                Gagal memulihkan sesi: {authError}
              </Text>
            ) : null}
            {error ? (
              <Text accessibilityLiveRegion="polite" style={loginStyles.errorMessage}>
                {error}
              </Text>
            ) : null}
            {notice ? (
              <Text accessibilityLiveRegion="polite" style={loginStyles.successMessage}>
                {notice}
              </Text>
            ) : null}

            <Pressable
              onPress={handleAuth}
              disabled={loading}
              style={[
                loginStyles.submitButton,
                loading && loginStyles.disabledButton,
              ]}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <>
                  <Text style={loginStyles.submitText}>
                    {isRegistering ? "Daftar" : "Masuk"}
                  </Text>
                  <Ionicons
                    name="arrow-forward-outline"
                    size={19}
                    color={colors.white}
                  />
                </>
              )}
            </Pressable>

            <Pressable
              disabled={loading}
              onPress={() => {
                setIsRegistering((value) => !value);
                setError("");
                setNotice("");
              }}
              style={loginStyles.switchButton}
            >
              <Text style={loginStyles.switchText}>
                {isRegistering
                  ? "Sudah punya akun? Masuk"
                  : "Belum punya akun? Daftar"}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const loginStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
  },
  container: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    gap: 14,
  },
  brandCard: {
    padding: 20,
    borderRadius: 26,
    backgroundColor: colors.header,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  brandIcon: {
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    backgroundColor: colors.card,
  },
  brandCopy: {
    flex: 1,
    gap: 2,
  },
  brandName: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.8,
  },
  brandTitle: {
    color: colors.title,
    fontSize: 25,
    lineHeight: 29,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.text,
    marginTop: 14,
    fontSize: 13,
    lineHeight: 19,
  },
  formCard: {
    gap: 12,
    padding: 20,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    shadowColor: "#17243B",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  formTitle: {
    color: colors.dark,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "700",
    marginBottom: 2,
  },
  inputRow: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.muted,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
    color: colors.dark,
    fontSize: 14,
  },
  errorMessage: {
    padding: 11,
    borderRadius: 12,
    color: colors.danger,
    backgroundColor: "#FEF2F2",
    fontSize: 12,
    lineHeight: 17,
  },
  successMessage: {
    padding: 11,
    borderRadius: 12,
    color: colors.success,
    backgroundColor: "#F0FDF4",
    fontSize: 12,
    lineHeight: 17,
  },
  submitButton: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  switchButton: {
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  switchText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
});
