import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

import BookCover from "../../components/BookCover";
import { BookRow } from "./index";
import { colors } from "../../constants/styles";
import { fetchBooks } from "../../services/bookService";
import {
  getFavoriteBooks,
  toggleFavoriteBook,
} from "../../services/favoriteBookService";
import type { Book } from "../../types/book";

export default function ExploreScreen() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");
  const [books, setBooks] = useState<Book[]>([]);
  const [favorites, setFavorites] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [bookData, favoriteData] = await Promise.all([
          fetchBooks(),
          getFavoriteBooks(),
        ]);

        if (active) {
          setBooks(bookData);
          setFavorites(favoriteData);
        }
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error ? e.message : "Gagal memuat koleksi buku.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(books.map((book) => book.category.trim()).filter(Boolean)),
    );

    return ["Semua", ...unique];
  }, [books]);

  const filteredBooks = useMemo(() => {
    const keyword = query.trim().toLowerCase();

    return books.filter((book) => {
      const matchesQuery =
        !keyword ||
        `${book.title} ${book.author} ${book.category}`
          .toLowerCase()
          .includes(keyword);

      const matchesCategory =
        category === "Semua" || book.category === category;

      return matchesQuery && matchesCategory;
    });
  }, [books, query, category]);

  const featured = books.find((book) => book.coverUrl) ?? books[0];

  function openDetail(book: Book) {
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
  }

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

  const isSearching = query.trim().length > 0 || category !== "Semua";

  return (
    <SafeAreaView style={s.screen} edges={["top"]}>
      <FlatList
        data={filteredBooks}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.listContent}
        ListHeaderComponent={
          <>
            <View style={s.topbar}>
              <View>
                <Text style={s.eyebrow}>TEMUKAN BACAAN BARU</Text>
                <Text style={s.title}>Explore</Text>
              </View>

              <Pressable
                style={s.profileButton}
                onPress={() => router.push("/(app)/profile")}
              >
                <Ionicons
                  name="person-outline"
                  size={20}
                  color={colors.primary}
                />
              </Pressable>
            </View>

            <Text style={s.description}>
              Temukan buku menarik dan pilih bacaan yang sesuai dengan minatmu.
            </Text>

            <View style={s.searchBox}>
              <Ionicons
                name="search-outline"
                size={20}
                color={colors.primary}
              />

              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Cari judul, penulis, kategori..."
                placeholderTextColor="#929B93"
                style={s.searchInput}
                autoCapitalize="none"
                returnKeyType="search"
              />

              {query.length > 0 ? (
                <Pressable onPress={() => setQuery("")}>
                  <Ionicons name="close-circle" size={20} color={colors.text} />
                </Pressable>
              ) : null}
            </View>

            {!isSearching && featured ? (
              <>
                <View style={s.sectionHeading}>
                  <View>
                    <Text style={s.sectionTitle}>Pilihan untukmu</Text>
                    <Text style={s.sectionCaption}>
                      Mulai petualangan membaca berikutnya
                    </Text>
                  </View>
                  <Ionicons name="sparkles" size={21} color={colors.accent} />
                </View>

                <Pressable
                  onPress={() => openDetail(featured)}
                  style={s.featuredCard}
                >
                  <View style={s.featuredCopy}>
                    <View style={s.featuredBadge}>
                      <Ionicons name="star" size={11} color="#F5D88A" />
                      <Text style={s.featuredBadgeText}>REKOMENDASI</Text>
                    </View>

                    <Text style={s.featuredTitle} numberOfLines={3}>
                      {featured.title}
                    </Text>

                    <Text style={s.featuredAuthor} numberOfLines={1}>
                      {featured.author}
                    </Text>

                    <View style={s.featuredAction}>
                      <Text style={s.featuredActionText}>Jelajahi buku</Text>
                      <Ionicons
                        name="arrow-forward"
                        size={15}
                        color={colors.primary}
                      />
                    </View>
                  </View>

                  <BookCover uri={featured.coverUrl} large />
                </Pressable>
              </>
            ) : null}

            <View style={s.sectionHeading}>
              <View>
                <Text style={s.sectionTitle}>Kategori buku</Text>
                <Text style={s.sectionCaption}>
                  Pilih topik yang kamu sukai
                </Text>
              </View>
              <Ionicons name="grid-outline" size={20} color={colors.accent} />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.categoryList}
            >
              {categories.map((item) => {
                const selected = category === item;

                return (
                  <Pressable
                    key={item}
                    onPress={() => setCategory(item)}
                    style={[s.categoryChip, selected && s.categoryChipActive]}
                  >
                    <Text
                      style={[s.categoryText, selected && s.categoryTextActive]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={s.resultsHeader}>
              <View>
                <Text style={s.sectionTitle}>
                  {isSearching ? "Hasil penelusuran" : "Jelajahi koleksi"}
                </Text>
                <Text style={s.sectionCaption}>
                  {isSearching
                    ? "Buku yang sesuai dengan pilihanmu"
                    : "Semua buku yang tersedia"}
                </Text>
              </View>

              <View style={s.resultCount}>
                <Text style={s.resultCountText}>{filteredBooks.length}</Text>
              </View>
            </View>

            {loading ? (
              <View style={s.statusBox}>
                <ActivityIndicator color={colors.primary} />
                <Text style={s.statusText}>Memuat koleksi buku...</Text>
              </View>
            ) : null}

            {error ? (
              <View style={s.errorBox}>
                <Ionicons
                  name="cloud-offline-outline"
                  size={23}
                  color={colors.danger}
                />
                <Text style={s.errorText}>{error}</Text>
              </View>
            ) : null}
          </>
        }
        renderItem={({ item }) => (
          <BookRow
            book={item}
            favorite={favorites.some((favorite) => favorite.id === item.id)}
            onOpen={() => openDetail(item)}
            onFavorite={() => void onFavorite(item)}
          />
        )}
        ListEmptyComponent={() => {
          if (loading || error) return null;

          return (
            <View style={s.emptyBox}>
              <View style={s.emptyIcon}>
                <Ionicons
                  name="book-outline"
                  size={30}
                  color={colors.primary}
                />
              </View>

              <Text style={s.emptyTitle}>Buku tidak ditemukan</Text>

              <Text style={s.emptyDescription}>
                Coba gunakan kata kunci atau kategori yang berbeda.
              </Text>

              <Pressable
                onPress={() => {
                  setQuery("");
                  setCategory("Semua");
                }}
                style={s.resetButton}
              >
                <Text style={s.resetButtonText}>Atur ulang pencarian</Text>
              </Pressable>
            </View>
          );
        }}
        ListFooterComponent={<View style={{ height: 105 }} />}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  topbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.8,
    color: colors.accent,
  },
  title: {
    fontSize: 29,
    fontWeight: "900",
    letterSpacing: -1,
    color: colors.title,
    marginTop: 4,
  },
  profileButton: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  description: {
    fontSize: 12,
    lineHeight: 19,
    color: colors.text,
    marginTop: 7,
    maxWidth: 290,
  },
  searchBox: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 15,
    marginTop: 19,
    backgroundColor: colors.card,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    color: colors.title,
  },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 25,
    marginBottom: 13,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: -0.4,
    color: colors.title,
  },
  sectionCaption: {
    fontSize: 11,
    color: colors.text,
    marginTop: 4,
  },
  featuredCard: {
    minHeight: 185,
    backgroundColor: colors.primary,
    borderRadius: 23,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    overflow: "hidden",
  },
  featuredCopy: {
    flex: 1,
    minWidth: 0,
  },
  featuredBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFFFFF20",
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 9,
  },
  featuredBadgeText: {
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
    color: colors.white,
  },
  featuredTitle: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: "900",
    color: colors.white,
    marginTop: 12,
  },
  featuredAuthor: {
    fontSize: 10,
    color: "#E0EAE2",
    marginTop: 5,
  },
  featuredAction: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: colors.white,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
    marginTop: 13,
  },
  featuredActionText: {
    fontSize: 10,
    fontWeight: "900",
    color: colors.primary,
  },
  categoryList: {
    gap: 9,
    paddingRight: 18,
    paddingBottom: 3,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.card,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.text,
  },
  categoryTextActive: {
    color: colors.white,
  },
  resultsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 25,
    marginBottom: 13,
  },
  resultCount: {
    minWidth: 34,
    height: 32,
    paddingHorizontal: 9,
    borderRadius: 11,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  resultCountText: {
    fontSize: 12,
    fontWeight: "900",
    color: colors.primary,
  },
  statusBox: {
    padding: 25,
    alignItems: "center",
    gap: 9,
  },
  statusText: {
    fontSize: 11,
    color: colors.text,
  },
  errorBox: {
    padding: 16,
    backgroundColor: "#FCEFEB",
    borderRadius: 15,
    alignItems: "center",
    gap: 7,
  },
  errorText: {
    fontSize: 11,
    color: colors.danger,
    textAlign: "center",
  },
  emptyBox: {
    alignItems: "center",
    paddingHorizontal: 25,
    paddingVertical: 35,
  },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: "#E7EFE9",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.title,
    marginTop: 14,
  },
  emptyDescription: {
    fontSize: 11,
    lineHeight: 18,
    textAlign: "center",
    color: colors.text,
    marginTop: 6,
  },
  resetButton: {
    marginTop: 15,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  resetButtonText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.white,
  },
});
