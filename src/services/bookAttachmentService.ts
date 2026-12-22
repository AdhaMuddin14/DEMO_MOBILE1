import { decode } from "base64-arraybuffer";
import * as FileSystem from "expo-file-system/legacy";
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
  fileName?: string;
};

function getExtension(contentType: string, fileName?: string) {
  const cleanName = fileName?.split(/[?#]/)[0] ?? "";
  const dotIndex = cleanName.lastIndexOf(".");
  const originalExtension =
    dotIndex > 0 ? cleanName.slice(dotIndex + 1).toLowerCase() : "";

  if (
    originalExtension &&
    originalExtension.length <= 15 &&
    /^[a-z0-9]+$/.test(originalExtension)
  ) {
    return originalExtension;
  }

  if (contentType === "application/pdf") return "pdf";
  if (contentType === "image/jpeg") return "jpg";
  if (contentType === "image/png") return "png";
  if (contentType === "image/webp") return "webp";

  const subtype = contentType.split("/")[1]?.toLowerCase() ?? "bin";
  return subtype.replace(/[^a-z0-9]/g, "") || "bin";
}

async function readUploadBody(uri: string, webFile?: Blob | null) {
  // Browser
  if (Platform.OS === "web") {
    if (webFile) {
      if (webFile.size === 0) {
        throw new Error("Berkas yang dipilih kosong.");
      }

      return {
        body: webFile,
        size: webFile.size,
      };
    }

    const response = await fetch(uri);

    if (!response.ok) {
      throw new Error(
        `Berkas lokal tidak dapat dibaca (HTTP ${response.status}).`,
      );
    }

    const blob = await response.blob();

    if (blob.size === 0) {
      throw new Error("Berkas yang dipilih kosong.");
    }

    return {
      body: blob,
      size: blob.size,
    };
  }

  // Android dan iOS
  let fileInfo = "Belum diperiksa";

  try {
    const info = await FileSystem.getInfoAsync(uri);

    fileInfo = info.exists
      ? `File ditemukan, ukuran ${info.size ?? 0} byte`
      : "File tidak ditemukan";

    if (!info.exists) {
      throw new Error("File tidak ditemukan di cache aplikasi.");
    }

    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    if (!base64) {
      throw new Error("Isi file kosong.");
    }

    const body = decode(base64);

    if (body.byteLength === 0) {
      throw new Error("Berkas yang dipilih kosong.");
    }

    return {
      body,
      size: body.byteLength,
    };
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : "Kesalahan tidak diketahui.";

    throw new Error(
      `Pemeriksaan dokumen:\n` +
        `1. ${fileInfo}\n` +
        `2. Pembacaan isi file gagal.\n` +
        `3. Detail: ${detail}`,
    );
  }
}
export async function uploadBookAsset({
  userId,
  bucket,
  uri,
  contentType,
  webFile,
  fileName,
}: UploadBookAssetOptions) {
  const { body, size } = await readUploadBody(uri, webFile);

  const extension = getExtension(contentType, fileName);
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  const path = `${userId}/${uniqueName}.${extension}`;

  const { error } = await supabase.storage.from(bucket).upload(path, body, {
    cacheControl: "3600",
    contentType,
    upsert: false,
  });

  if (error) {
    throw error;
  }

  console.log("UPLOAD BERHASIL:", {
    bucket,
    path,
    size,
  });

  return {
    path,
    size,
  };
}

export async function createBookAssetSignedUrl(
  bucket: typeof BOOK_DOCUMENTS_BUCKET | typeof BOOK_COVERS_BUCKET,
  path: string,
) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, SIGNED_URL_EXPIRY_SECONDS);

  if (error) {
    throw error;
  }

  if (!data?.signedUrl) {
    throw new Error("Tautan file tidak berhasil dibuat.");
  }

  return data.signedUrl;
}

export async function getBookAttachment(
  userId: string,
): Promise<BookAttachment | null> {
  const { data, error } = await supabase
    .from("book_attachments")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw getAttachmentDatabaseError("Gagal memuat data lampiran", error);
  }

  return data;
}

export async function saveBookAttachment(
  userId: string,
  changes: BookAttachmentChanges,
): Promise<BookAttachment> {
  const { data, error } = await supabase
    .from("book_attachments")
    .upsert(
      {
        user_id: userId,
        ...changes,
      },
      { onConflict: "user_id" },
    )
    .select("*")
    .single();

  if (error) {
    throw getAttachmentDatabaseError("Gagal menyimpan data lampiran", error);
  }

  return data;
}

export async function removeBookAsset(
  bucket: typeof BOOK_DOCUMENTS_BUCKET | typeof BOOK_COVERS_BUCKET,
  path: string,
) {
  const { error } = await supabase.storage.from(bucket).remove([path]);

  if (error) {
    throw error;
  }
}
