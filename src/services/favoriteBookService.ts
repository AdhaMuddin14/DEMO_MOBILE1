import * as SecureStore from "expo-secure-store";
import type { Book } from "../types/book";

const FAVORITES_KEY = "booklist-favorite-books-v1";

export async function getFavoriteBooks(): Promise<Book[]> {
  try {
    const raw = await SecureStore.getItemAsync(FAVORITES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Book[]) : [];
  } catch {
    return [];
  }
}

export async function saveFavoriteBooks(books: Book[]): Promise<void> {
  await SecureStore.setItemAsync(FAVORITES_KEY, JSON.stringify(books));
}

export async function toggleFavoriteBook(book: Book): Promise<Book[]> {
  const current = await getFavoriteBooks();
  const exists = current.some((item) => item.id === book.id);
  const next = exists ? current.filter((item) => item.id !== book.id) : [book, ...current];
  await saveFavoriteBooks(next);
  return next;
}
