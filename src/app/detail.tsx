import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { colors } from "../constants/styles";

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function Detail() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    title?: string | string[];
    author?: string | string[];
    category?: string | string[];
    year?: string | string[];
    availability?: string | string[];
  }>();

  const title = firstParam(params.title);
  const author = firstParam(params.author);
  const category = firstParam(params.category);
  const year = firstParam(params.year);
  const availability = firstParam(params.availability);

  return (
    <ScrollView
      style={detailStyles.screen}
      contentContainerStyle={detailStyles.content}
    >
      <View style={detailStyles.card}>
        <View style={detailStyles.heroIcon}>
          <Ionicons name="book-outline" size={40} color={colors.primary} />
        </View>

        <Text style={detailStyles.title}>
          {title || "Detail Buku"}
        </Text>

        {title ? (
          <View style={detailStyles.details}>
            <BookDetail label="Penulis" value={author || "Penulis tidak diketahui"} />
            <BookDetail label="Kategori" value={category || "Umum"} />
            <BookDetail label="Tahun terbit" value={year || "Tahun tidak diketahui"} />
            <BookDetail
              label="Ketersediaan"
              value={availability || "Ketersediaan belum diketahui"}
            />
          </View>
        ) : (
          <Text style={detailStyles.emptyText}>
            Belum ada buku yang dipilih. Kembali ke daftar dan pilih sebuah buku untuk melihat
            detailnya.
          </Text>
        )}

        <Pressable
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/");
          }}
          style={detailStyles.backButton}
        >
          <Ionicons name="arrow-back-outline" size={19} color={colors.white} />
          <Text style={detailStyles.backButtonText}>
            Kembali ke Daftar Buku
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function BookDetail({ label, value }: { label: string; value: string }) {
  return (
    <View style={detailStyles.detailItem}>
      <Text style={detailStyles.label}>{label}</Text>
      <Text style={detailStyles.value}>
        {value}
      </Text>
    </View>
  );
}

const detailStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 18,
  },
  card: {
    width: "100%",
    maxWidth: 700,
    alignSelf: "center",
    padding: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    shadowColor: "#17243B",
    shadowOpacity: 0.045,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  heroIcon: {
    width: 68,
    height: 68,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 14,
    borderRadius: 20,
    backgroundColor: colors.header,
  },
  title: {
    color: colors.title,
    fontSize: 23,
    lineHeight: 30,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 18,
  },
  details: {
    gap: 10,
  },
  detailItem: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: "#F8FAFE",
  },
  label: {
    color: colors.text,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  value: {
    color: colors.dark,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
    marginTop: 3,
  },
  emptyText: {
    color: colors.text,
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 8,
  },
  backButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 18,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  backButtonText: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 14,
  },
});
