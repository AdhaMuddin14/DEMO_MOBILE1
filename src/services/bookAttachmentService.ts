import { File as ExpoFile } from "expo-file-system";
import { Platform } from "react-native";

import { supabase } from "../lib/supabase";
import type { Database } from "../types/database";

export const BOOK_DOCUMENTS_BUCKET = "book-documents";
export const BOOK_COVERS_BUCKET = "book-covers";
export const SIGNED_URL_EXPIRY_SECONDS = 60 * 60;

export type BookAttachment =
  Database["public"]["Tables"]["book_attachments"]["Row"];

export type BookAttachmentChanges = Pick<
  Database["public"]["Tables"]["book_attachments"]["Update"],
  | "document_name"
  | "document_path"
  | "document_mime_type"
  | "document_size"
  | "cover_path"
>;

export class BookAttachmentsSchemaError extends Error {
  constructor() {
    super(
      "Tabel public.book_attachments belum tersedia. Jalankan supabase-book-attachments.sql di Supabase SQL Editor, lalu tekan Muat Ulang.",
    );
    this.name = "BookAttachmentsSchemaError";
  }
}

function getAttachmentDatabaseError(
  action: string,
  error: { code: string; message: string },
) {
  if (
    error.code === "PGRST205" ||
    error.message.includes("public.book_attachments")
  ) {
    return new BookAttachmentsSchemaError();
  }
  return new Error(`${action}: ${error.message}`);
}

type UploadBookAssetOptions = {
  userId: string;
  bucket: typeof BOOK_DOCUMENTS_BUCKET | typeof BOOK_COVERS_BUCKET;
  uri: string;
  contentType: string;
  webFile?: Blob | null;
};

function getExtension(contentType: string) {
  if (contentType === "application/pdf") return "pdf";
  if (contentType === "image/jpeg") return "jpg";
  if (contentType === "image/png") return "png";
  if (contentType === "image/webp") return "webp";

  const subtype = contentType.split("/")[1]?.toLowerCase() ?? "bin";
  return subtype.replace(/[^a-z0-9]/g, "") || "bin";
}

async function readUploadBody(uri: string, webFile?: Blob | null) {
  if (Platform.OS === "web") {
    if (webFile) {
      return { body: webFile, size: webFile.size };
    }

    const response = await fetch(uri);
    if (!response.ok) {
      throw new Error(`Berkas lokal tidak dapat dibaca (HTTP ${response.status}).`);
    }

    const blob = await response.blob();
    return { body: blob, size: blob.size };
  }

  const file = new ExpoFile(uri);
  if (!file.exists) {
    throw new Error("Berkas lokal tidak dapat dibaca oleh aplikasi.");
  }

  const body = await file.arrayBuffer();
  if (body.byteLength === 0) {
    throw new Error("Berkas yang dipilih kosong atau tidak dapat dibaca.");
  }

  return { body, size: body.byteLength };
}

export async function uploadBookAsset({
  userId,
  bucket,
  uri,
  contentType,
  webFile,
}: UploadBookAssetOptions) {
  const { body, size } = await readUploadBody(uri, webFile);
  const extension = getExtension(contentType);
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  const path = `${userId}/${uniqueName}.${extension}`;

  const { error } = await supabase.storage.from(bucket).upload(path, body, {
    cacheControl: "3600",
    contentType,
    upsert: false,
  });

  if (error) {
    throw new Error(`Upload ke Supabase Storage gagal: ${error.message}`);
  }

  return { path, size };
}

export async function getBookAttachment(userId: string) {
  const { data, error } = await supabase
    .from("book_attachments")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw getAttachmentDatabaseError("Gagal mengambil data lampiran", error);
  }

  return data;
}

export async function saveBookAttachment(
  userId: string,
  changes: BookAttachmentChanges,
) {
  const result = await supabase
    .from("book_attachments")
    .upsert(
      { user_id: userId, ...changes },
      { onConflict: "user_id" },
    )
    .select("*")
    .single();

  if (result.error) {
    throw getAttachmentDatabaseError(
      "Gagal menyimpan data lampiran",
      result.error,
    );
  }

  return result.data;
}

export async function createBookAssetSignedUrl(
  bucket: typeof BOOK_DOCUMENTS_BUCKET | typeof BOOK_COVERS_BUCKET,
  path: string,
) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, SIGNED_URL_EXPIRY_SECONDS);

  if (error) {
    throw new Error(`Gagal membuat signed URL: ${error.message}`);
  }

  return data.signedUrl;
}

export async function removeBookAsset(
  bucket: typeof BOOK_DOCUMENTS_BUCKET | typeof BOOK_COVERS_BUCKET,
  path: string,
) {
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) {
    throw new Error(`Gagal menghapus file lama dari Storage: ${error.message}`);
  }
}
