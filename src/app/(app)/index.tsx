import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import BookCover from "../../components/BookCover";
import { colors } from "../../constants/styles";
import { useAuth } from "../../contexts/AuthContext";
import { fetchBooks } from "../../services/bookService";
import {
  getFavoriteBooks,
  toggleFavoriteBook,
} from "../../services/favoriteBookService";
import type { Book } from "../../types/book";

export default function BookHomeScreen() {
  console.log("[HOME] Beranda berhasil dirender");
  const { user } = useAuth();

  const nameValue = user?.user_metadata?.display_name;
  const name =
    typeof nameValue === "string" && nameValue.trim()
      ? nameValue.trim().split(" ")[0]
      : "Pembaca";

  const [books, setBooks] = useState<Book[]>([]);
  const [favorites, setFavorites] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Memuat data ketika pengguna melakukan refresh atau mencoba kembali.
  const load = useCallback(async (refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const [bookData, favoriteData] = await Promise.all([
        fetchBooks(),
        getFavoriteBooks(),
      ]);

      setBooks(bookData);
      setFavorites(favoriteData);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Buku gagal dimuat. Periksa koneksi internet.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Memuat buku dan favorit secara terpisah.
  useEffect(() => {
    let active = true;

    async function initializeBooks() {
      try {
        const bookData = await fetchBooks();

        if (active) {
          setBooks(bookData);
        }
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error
              ? e.message
              : "Buku gagal dimuat. Periksa koneksi internet.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    async function initializeFavorites() {
      try {
        const favoriteData = await getFavoriteBooks();

        if (active) {
          setFavorites(favoriteData);
        }
      } catch (e) {
        console.warn("Favorit gagal dimuat:", e);
      }
    }

    void initializeBooks();
    void initializeFavorites();

    return () => {
      active = false;
    };
  }, []);

  const openDetail = (book: Book) =>
    router.push({
      pathname: "/detail",
      params: {
        id: book.id,
        title: book.title,
        author: book.author,
        category: book.category,
        year: String(book.year),
        availability: book.availability,
        coverUrl: book.coverUrl ?? "",
      },
    });

  const featured = books[0];

  async function onFavorite(book: Book) {
    try {
      const next = await toggleFavoriteBook(book);
      setFavorites(next);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Gagal memperbarui buku favorit.",
      );
    }
  }

  return (
    <SafeAreaView style={s.screen} edges={["top"]}>
      <FlatList
        data={books.slice(1)}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load(true)}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={s.listContent}
        ListHeaderComponent={
          <>
            <View style={s.topbar}>
              <View>
                <Text style={s.eyebrow}>RUANG BACA DIGITAL</Text>
                <Text style={s.brand}>BOOKLIST</Text>
              </View>

              <Pressable
                style={s.avatar}
                onPress={() => router.push("/(app)/profile")}
              >
                <Ionicons
                  name="person-outline"
                  size={21}
                  color={colors.primary}
                />
              </Pressable>
            </View>

            <Text style={s.greeting}>Halo, {name} <Ionicons name="hand-right-outline" size={21} color={colors.primary} /></Text>
            <Text style={s.subGreeting}>
              Temukan bacaan berikutnya yang ingin kamu jelajahi.
            </Text>

            <Pressable
              onPress={() => router.push("/(app)/search")}
              style={s.searchBox}
            >
              <Ionicons name="search-outline" size={20} color={colors.text} />
              <Text style={s.searchPlaceholder}>
                Cari judul, penulis, atau kategori...
              </Text>
              <Ionicons
                name="options-outline"
                size={19}
                color={colors.primary}
              />
            </Pressable>

            <View style={s.statsRow}>
              <View style={s.statCard}>
                <View style={[s.statIcon, { backgroundColor: "#E7EFE9" }]}>
                  <Ionicons
                    name="library-outline"
                    size={19}
                    color={colors.primary}
                  />
                </View>
                <Text style={s.statValue}>{books.length}</Text>
                <Text style={s.statLabel}>Buku ditemukan</Text>
              </View>

              <View style={s.statCard}>
                <View style={[s.statIcon, { backgroundColor: "#F8EDE8" }]}>
                  <Ionicons name="heart-outline" size={19} color="#B85D55" />
                </View>
                <Text style={s.statValue}>{favorites.length}</Text>
                <Text style={s.statLabel}>Buku favorit</Text>
              </View>
            </View>

            <View style={s.sectionHead}>
              <View>
                <Text style={s.sectionTitle}>Rekomendasi pilihan</Text>
                <Text style={s.sectionCaption}>
                  Pilihan bacaan untuk memulai hari
                </Text>
              </View>
              <Ionicons
                name="sparkles-outline"
                size={21}
                color={colors.accent}
              />
            </View>

            {loading && !featured ? (
              <View style={s.loading}>
                <ActivityIndicator color={colors.primary} />
                <Text style={s.muted}>Menyiapkan koleksi buku...</Text>
              </View>
            ) : null}

            {error ? (
              <View style={s.errorBox}>
                <Ionicons
                  name="cloud-offline-outline"
                  size={22}
                  color={colors.danger}
                />
                <Text style={s.errorText}>{error}</Text>
                <Pressable onPress={() => void load()}>
                  <Text style={s.retry}>Coba lagi</Text>
                </Pressable>
              </View>
            ) : null}

            {featured ? (
              <Pressable
                onPress={() => openDetail(featured)}
                style={s.featured}
              >
                <View style={s.featuredCopy}>
                  <Text style={s.featuredTag}>PILIHAN HARI INI</Text>
                  <Text style={s.featuredTitle} numberOfLines={3}>
                    {featured.title}
                  </Text>
                  <Text style={s.featuredAuthor} numberOfLines={1}>
                    {featured.author}
                  </Text>
                  <View style={s.readButton}>
                    <Text style={s.readButtonText}>Lihat buku</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={15}
                      color={colors.white}
                    />
                  </View>
                </View>
                <BookCover uri={featured.coverUrl} large />
              </Pressable>
            ) : null}

            <View style={s.sectionHead}>
              <View>
                <Text style={s.sectionTitle}>Jelajahi koleksi</Text>
                <Text style={s.sectionCaption}>
                  Buku yang tersedia dari Open Library
                </Text>
              </View>
              <Pressable onPress={() => router.push("/(app)/search")}>
                <Text style={s.seeAll}>Lihat semua</Text>
              </Pressable>
            </View>
          </>
        }
        renderItem={({ item }) => (
          <BookRow
            book={item}
            favorite={favorites.some((f) => f.id === item.id)}
            onOpen={() => openDetail(item)}
            onFavorite={() => void onFavorite(item)}
          />
        )}
        ListEmptyComponent={
          !loading && !error ? (
            <Text style={s.muted}>Belum ada buku yang bisa ditampilkan.</Text>
          ) : undefined
        }
        ListFooterComponent={<View style={{ height: 100 }} />}
      />
    </SafeAreaView>
  );
}

export function BookRow({
  book,
  favorite,
  onOpen,
  onFavorite,
}: {
  book: Book;
  favorite: boolean;
  onOpen: () => void;
  onFavorite: () => void;
}) {
  return (
    <Pressable
      onPress={onOpen}
      style={({ pressed }) => [s.bookRow, pressed && { opacity: 0.86 }]}
    >
      <BookCover uri={book.coverUrl} />

      <View style={s.bookCopy}>
        <Text style={s.bookTitle} numberOfLines={2}>
          {book.title}
        </Text>
        <Text style={s.bookAuthor} numberOfLines={1}>
          {book.author}
        </Text>
        <Text style={s.bookMeta} numberOfLines={1}>
          {book.category} {"•"} {book.year || "Tahun tidak diketahui"}
        </Text>
        <View style={s.availability}>
          <View style={s.dot} />
          <Text style={s.availabilityText}>{book.availability}</Text>
        </View>
      </View>

      <Pressable
        onPress={(e) => {
          e.stopPropagation();
          onFavorite();
        }}
        hitSlop={10}
        style={s.heart}
      >
        <Ionicons
          name={favorite ? "heart" : "heart-outline"}
          size={21}
          color={favorite ? "#B85D55" : colors.text}
        />
      </Pressable>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 20,
  },
  topbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 2,
    color: colors.accent,
  },
  brand: {
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: -1,
    color: colors.title,
    marginTop: 2,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  greeting: {
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.7,
    color: colors.title,
    marginTop: 22,
  },
  subGreeting: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.text,
    marginTop: 5,
  },
  searchBox: {
    height: 54,
    marginTop: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 12,
    color: colors.text,
  },
  statsRow: {
    flexDirection: "row",
    gap: 11,
    marginTop: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 13,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.title,
    marginTop: 8,
  },
  statLabel: {
    fontSize: 11,
    color: colors.text,
    marginTop: 1,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 25,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: -0.4,
    color: colors.title,
  },
  sectionCaption: {
    fontSize: 11,
    color: colors.text,
    marginTop: 3,
  },
  featured: {
    backgroundColor: colors.primary,
    borderRadius: 23,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    overflow: "hidden",
  },
  featuredCopy: { flex: 1 },
  featuredTag: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.5,
    color: "#D5E4D9",
  },
  featuredTitle: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: "900",
    color: colors.white,
    marginTop: 8,
  },
  featuredAuthor: {
    fontSize: 11,
    color: "#DCE8DF",
    marginTop: 5,
  },
  readButton: {
    marginTop: 14,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#FFFFFF22",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  readButtonText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.white,
  },
  seeAll: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.primary,
  },
  bookRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    marginBottom: 10,
  },
  bookCopy: { flex: 1, minWidth: 0 },
  bookTitle: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "800",
    color: colors.title,
  },
  bookAuthor: {
    fontSize: 11,
    color: colors.text,
    marginTop: 4,
  },
  bookMeta: {
    fontSize: 10,
    color: colors.text,
    marginTop: 4,
  },
  availability: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  availabilityText: {
    fontSize: 10,
    color: colors.success,
    fontWeight: "700",
  },
  heart: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  loading: {
    padding: 28,
    alignItems: "center",
    gap: 10,
  },
  muted: {
    fontSize: 12,
    color: colors.text,
    textAlign: "center",
    padding: 16,
  },
  errorBox: {
    padding: 16,
    backgroundColor: "#FCEFEB",
    borderRadius: 16,
    alignItems: "center",
    gap: 7,
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    textAlign: "center",
  },
  retry: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },
});
