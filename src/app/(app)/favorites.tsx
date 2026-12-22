import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "../../constants/styles";
import {
  getFavoriteBooks,
  toggleFavoriteBook,
} from "../../services/favoriteBookService";
import type { Book } from "../../types/book";
import { BookRow } from "./index";

export default function FavoritesScreen() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      let active = true;

      setLoading(true);
      setError("");

      getFavoriteBooks()
        .then((data) => {
          if (active) {
            setBooks(data);
          }
        })
        .catch((e: unknown) => {
          if (active) {
            setError(
              e instanceof Error ? e.message : "Gagal memuat buku favorit.",
            );
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });

      return () => {
        active = false;
      };
    }, []),
  );

  async function remove(book: Book) {
    try {
      const next = await toggleFavoriteBook(book);
      setBooks(next);
      setError("");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Gagal menghapus buku favorit.",
      );
    }
  }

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

  return (
    <SafeAreaView style={s.screen} edges={["top"]}>
      <View style={s.header}>
        <Text style={s.eyebrow}>KOLEKSI PRIBADI</Text>
        <Text style={s.title}>Buku favorit</Text>
        <Text style={s.caption}>Simpan buku yang ingin kamu baca kembali.</Text>

        <View style={s.count}>
          <Ionicons name="heart" size={16} color="#B85D55" />
          <Text style={s.countText}>{books.length} buku tersimpan</Text>
        </View>
      </View>

      {error ? (
        <View style={s.errorBox}>
          <Text style={s.errorText}>{error}</Text>
        </View>
      ) : null}

      {loading ? (
        <View style={s.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={s.caption}>Memuat buku favorit...</Text>
        </View>
      ) : (
        <FlatList
          data={books}
          keyExtractor={(book) => book.id}
          contentContainerStyle={s.list}
          renderItem={({ item }) => (
            <BookRow
              book={item}
              favorite
              onOpen={() => openDetail(item)}
              onFavorite={() => void remove(item)}
            />
          )}
          ListEmptyComponent={
            <View style={s.empty}>
              <View style={s.emptyIcon}>
                <Ionicons
                  name="heart-outline"
                  size={32}
                  color={colors.primary}
                />
              </View>

              <Text style={s.emptyTitle}>Belum ada buku favorit</Text>

              <Text style={s.caption}>
                Ketuk ikon hati pada buku untuk menyimpannya di sini.
              </Text>

              <Pressable
                onPress={() => router.push("/(app)/search")}
                style={s.button}
              >
                <Text style={s.buttonText}>Jelajahi buku</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.white} />
              </Pressable>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 12,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.8,
    color: colors.accent,
  },
  title: {
    fontSize: 27,
    fontWeight: "900",
    color: colors.title,
    marginTop: 5,
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.text,
    marginTop: 4,
  },
  count: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 15,
    backgroundColor: "#F8EDE8",
    alignSelf: "flex-start",
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
  },
  countText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#9B514B",
  },
  list: {
    paddingHorizontal: 18,
    paddingBottom: 110,
    flexGrow: 1,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  empty: {
    alignItems: "center",
    padding: 30,
    marginTop: 30,
  },
  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 24,
    backgroundColor: colors.header,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: colors.title,
  },
  button: {
    marginTop: 17,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  buttonText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.white,
  },
  errorBox: {
    marginHorizontal: 18,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#FCEFEB",
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
  },
});
