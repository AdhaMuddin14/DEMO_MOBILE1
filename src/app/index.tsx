import { Ionicons } from "@expo/vector-icons";
import { Redirect, useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors, styles } from "../constants/styles";
import { BookDeviceAccessPanel } from "../components/BookDeviceAccessPanel";
import { BookDeviceSensorsPanel } from "../components/BookDeviceSensorsPanel";
import { useAuth } from "../contexts/AuthContext";
import { fetchBooks } from "../services/bookService";
import type { Book } from "../types/book";

function BookCard({
  book,
  selected,
  onPress,
}: {
  book: Book;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${book.title}, ${selected ? "dipilih" : "belum dipilih"}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.bookCard,
        selected && { borderColor: colors.primary, borderWidth: 2 },
      ]}
    >
      <View style={styles.iconBox}>
        <Ionicons
          name={selected ? "checkmark-circle-outline" : "book-outline"}
          size={32}
          color={colors.primary}
        />
      </View>

      <View style={styles.bookInfo}>
        <Text numberOfLines={2} style={styles.bookTitle}>
          {book.title}
        </Text>
        <Text numberOfLines={1} style={styles.author}>
          Penulis: {book.author}
        </Text>
        <Text numberOfLines={2} style={styles.category}>
          {book.category} • {book.year || "Tahun tidak diketahui"}
        </Text>
        <View style={homeStyles.availabilityBadge}>
          <Text numberOfLines={1} style={styles.status}>
            {book.availability}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function Index() {
  const router = useRouter();
  const { session, user, loading: authLoading } = useAuth();
  const metadataDisplayName = user?.user_metadata?.display_name;
  const displayName =
    typeof metadataDisplayName === "string" && metadataDisplayName.trim()
      ? metadataDisplayName
      : "Anggota Perpustakaan";
  const metadataRole = user?.user_metadata?.role;
  const memberRole =
    typeof metadataRole === "string" && metadataRole.trim()
      ? metadataRole
      : "Belum ditentukan";
  const [books, setBooks] = useState<Book[]>([]);
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);
  const [selectionMessage, setSelectionMessage] = useState("");
  const [navigationMessage, setNavigationMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadBooks() {
    setLoading(true);
    setError("");

    try {
      const data = await fetchBooks();
      setBooks(data);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Terjadi kesalahan saat mengambil data buku.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (authLoading || !session) return;

    const timer = setTimeout(() => {
      void loadBooks();
    }, 0);
    return () => clearTimeout(timer);
  }, [authLoading, session]);

  const selectedBooks = selectedBookIds.flatMap((id) => {
    const selectedBook = books.find((book) => book.id === id);
    return selectedBook ? [selectedBook] : [];
  });

  function toggleBookSelection(book: Book) {
    const isSelected = selectedBookIds.includes(book.id);
    setSelectedBookIds((current) =>
      isSelected
        ? current.filter((id) => id !== book.id)
        : [...current, book.id],
    );
    setSelectionMessage(
      isSelected
        ? `"${book.title}" dihapus dari pilihan.`
        : `"${book.title}" ditambahkan ke pilihan.`,
    );
  }

  function selectNextBook() {
    const nextBook = books.find((book) => !selectedBookIds.includes(book.id));
    if (!nextBook) {
      setSelectionMessage(
        books.length
          ? "Semua buku sudah dipilih. Ketuk kartu untuk membatalkan pilihan."
          : "Belum ada buku yang dapat dipilih.",
      );
      return;
    }
    toggleBookSelection(nextBook);
  }

  function openSelectedBook() {
    const book = selectedBooks[selectedBooks.length - 1];
    if (!book) {
      setSelectionMessage(
        "Pilih buku terlebih dahulu untuk melihat detailnya.",
      );
      return;
    }

    router.push({
      pathname: "/detail",
      params: {
        id: book.id,
        title: book.title,
        author: book.author,
        category: book.category,
        year: String(book.year),
        availability: book.availability,
      },
    });
  }

  if (authLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!session) {
    return <Redirect href={"/(auth)/login" as Href} />;
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.container, { alignItems: "center" }]}
      showsVerticalScrollIndicator
    >
      <View style={[styles.header, { width: "100%", maxWidth: 900 }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.smallText}>BOOKLIST</Text>
            <Text style={styles.title}>Daftar Buku</Text>
          </View>
          <Ionicons name="library-outline" size={42} color={colors.primary} />
        </View>
        <Text style={styles.subtitle}>
          Temukan dan lihat koleksi buku pilihanmu.
        </Text>
      </View>

      <View style={homeStyles.profileCard}>
        <View style={homeStyles.profileAvatar}>
          <Ionicons name="person-outline" size={23} color={colors.primary} />
        </View>
        <View style={homeStyles.profileInfo}>
          <Text numberOfLines={1} style={homeStyles.profileName}>
            {displayName}
          </Text>
          <Text numberOfLines={1} style={homeStyles.profileEmail}>
            {user?.email ?? "Email tidak tersedia"}
          </Text>
          <Text numberOfLines={1} style={homeStyles.profileRole}>
            Peran Anggota: {memberRole}
          </Text>
        </View>
      </View>

      <View style={[styles.listContainer, { width: "100%", maxWidth: 900 }]}>
        <Text style={styles.sectionTitle}>Koleksi Buku</Text>

        {loading && (
          <View style={{ alignItems: "center", padding: 20 }}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.totalText}>Sedang mengambil data buku...</Text>
          </View>
        )}

        {!loading && error !== "" && (
          <View style={{ alignItems: "center", padding: 16 }}>
            <Text
              style={{
                color: "#DC2626",
                marginBottom: 12,
                textAlign: "center",
              }}
            >
              {error}
            </Text>
            <Pressable style={styles.button} onPress={() => void loadBooks()}>
              <Text style={styles.buttonText}>Coba Lagi</Text>
            </Pressable>
          </View>
        )}

        {!loading &&
          error === "" &&
          books.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              selected={selectedBookIds.includes(book.id)}
              onPress={() => toggleBookSelection(book)}
            />
          ))}

        {!loading && error === "" && books.length === 0 && (
          <Text style={styles.totalText}>Belum ada data buku.</Text>
        )}
      </View>

      <BookDeviceAccessPanel />
      <BookDeviceSensorsPanel />

      <View style={homeStyles.actionCard}>
        <Text style={homeStyles.actionTitle}>Aksi Koleksi</Text>
        <View style={homeStyles.actionRow}>
          <Pressable
            style={[styles.button, homeStyles.actionButton]}
            onPress={() => void loadBooks()}
            disabled={loading}
          >
            <Ionicons name="refresh-outline" size={20} color={colors.white} />
            <Text style={styles.buttonText}>Ambil Data Buku</Text>
          </Pressable>

          <Pressable
            style={[
              styles.button,
              homeStyles.actionButton,
              homeStyles.secondaryButton,
            ]}
            onPress={selectNextBook}
            disabled={loading || books.length === 0}
          >
            <Ionicons
              name="bookmark-outline"
              size={19}
              color={colors.primary}
            />
            <Text style={homeStyles.secondaryButtonText}>Pilih Buku (+1)</Text>
          </Pressable>
        </View>

        <Text style={styles.totalText}>
          Jumlah pilihan: {selectedBooks.length}
        </Text>
        {selectionMessage ? (
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: colors.text, textAlign: "center" }}
          >
            {selectionMessage}
          </Text>
        ) : null}

        <View style={homeStyles.actionRow}>
          <Pressable
            style={[
              styles.button,
              homeStyles.actionButton,
              homeStyles.secondaryButton,
            ]}
            onPress={openSelectedBook}
          >
            <Ionicons name="open-outline" size={19} color={colors.primary} />
            <Text style={homeStyles.secondaryButtonText}>
              Buka Detail Buku
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.button,
              homeStyles.actionButton,
              homeStyles.secondaryButton,
            ]}
            onPress={() => {
              const canGoBack = router.canGoBack();
              const message = canGoBack
                ? "Halaman sebelumnya tersedia."
                : "Tidak ada halaman sebelumnya.";
              setNavigationMessage(message);
              if (Platform.OS !== "web") {
                Alert.alert("Cek Navigasi", message);
              }
            }}
          >
            <Ionicons name="arrow-back-outline" size={19} color={colors.primary} />
            <Text style={homeStyles.secondaryButtonText}>Cek Kembali</Text>
          </Pressable>
        </View>

        {navigationMessage ? (
          <Text accessibilityLiveRegion="polite" style={styles.totalText}>
            {navigationMessage}
          </Text>
        ) : null}

        <Text style={styles.totalText}>Total buku: {books.length}</Text>

        <Pressable
          style={[styles.button, homeStyles.collectionButton]}
          onPress={() => router.push("/(app)")}
        >
          <Ionicons name="library-outline" size={20} color={colors.white} />
          <Text style={styles.buttonText}>Ruang Koleksi</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const homeStyles = StyleSheet.create({
  profileCard: {
    width: "100%",
    maxWidth: 900,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 15,
    marginBottom: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    shadowColor: "#17243B",
    shadowOpacity: 0.035,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  profileAvatar: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: colors.header,
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  profileName: {
    color: colors.dark,
    fontSize: 15,
    fontWeight: "700",
  },
  profileEmail: {
    color: colors.text,
    fontSize: 12,
  },
  profileRole: {
    alignSelf: "flex-start",
    marginTop: 2,
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: "700",
  },
  availabilityBadge: {
    alignSelf: "flex-start",
    marginTop: 3,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.header,
  },
  actionCard: {
    width: "100%",
    maxWidth: 900,
    gap: 10,
    padding: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    shadowColor: "#17243B",
    shadowOpacity: 0.035,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  actionTitle: {
    color: colors.dark,
    fontSize: 16,
    fontWeight: "700",
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  actionButton: {
    flex: 1,
    minWidth: 142,
    marginBottom: 0,
  },
  secondaryButton: {
    backgroundColor: colors.header,
    borderWidth: 1,
    borderColor: "#D6E3FA",
  },
  secondaryButtonText: {
    flexShrink: 1,
    color: colors.primaryDark,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  collectionButton: {
    marginTop: 4,
    marginBottom: 0,
  },
});
