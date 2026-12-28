import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { styles as bookStyles, colors } from "../constants/styles";
import { useAuth } from "../contexts/AuthContext";
import {
  BOOK_COVERS_BUCKET,
  BOOK_DOCUMENTS_BUCKET,
  BookAttachmentsSchemaError,
  createBookAssetSignedUrl,
  getBookAttachment,
  removeBookAsset,
  saveBookAttachment,
  uploadBookAsset,
  type BookAttachment,
} from "../services/bookAttachmentService";

type LoadingAction =
  | "document"
  | "cover"
  | "remove-document"
  | "remove-cover"
  | null;
type Feedback = {
  kind: "error" | "info" | "success";
  text: string;
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function formatFileSize(size: number | null) {
  if (size === null) return "Ukuran tidak tersedia";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function getCoverMimeType(asset: ImagePicker.ImagePickerAsset) {
  const assetMimeType = asset.mimeType?.toLowerCase() ?? asset.file?.type ?? "";
  if (assetMimeType.startsWith("image/")) return assetMimeType;

  const fileName = asset.fileName ?? asset.uri;
  const extension = fileName.split(/[?#]/)[0].split(".").pop()?.toLowerCase();
  const mimeTypeByExtension: Record<string, string> = {
    heic: "image/heic",
    jpeg: "image/jpeg",
    jpg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };

  return extension ? (mimeTypeByExtension[extension] ?? null) : null;
}

export function BookDeviceAccessPanel() {
  const { user } = useAuth();
  const userId = user?.id;
  const [attachment, setAttachment] = useState<BookAttachment | null>(null);
  const [documentUrl, setDocumentUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [loadingStoredFiles, setLoadingStoredFiles] = useState(true);
  const [schemaUnavailable, setSchemaUnavailable] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadingAction, setLoadingAction] = useState<LoadingAction>(null);
  const [loadFeedback, setLoadFeedback] = useState<Feedback | null>(null);
  const [documentFeedback, setDocumentFeedback] = useState<Feedback | null>(
    null,
  );
  const [selectedDocumentInfo, setSelectedDocumentInfo] = useState<{
    name: string;
    size?: number;
    mimeType?: string;
    uri: string;
  } | null>(null);
  const [coverFeedback, setCoverFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    let active = true;

    async function loadStoredFiles() {
      setLoadingStoredFiles(true);
      setLoadFeedback(null);
      setSchemaUnavailable(false);
      setDocumentUrl(null);
      setCoverUrl(null);

      if (!userId) {
        setAttachment(null);
        setSchemaUnavailable(false);
        setLoadFeedback({
          kind: "error",
          text: "Masuk ke akun BOOKLIST untuk melihat lampiran tersimpan.",
        });
        setLoadingStoredFiles(false);
        return;
      }

      try {
        const storedAttachment = await getBookAttachment(userId);
        if (!active) return;

        setAttachment(storedAttachment);
        if (storedAttachment?.document_path) {
          const signedUrl = await createBookAssetSignedUrl(
            BOOK_DOCUMENTS_BUCKET,
            storedAttachment.document_path,
          );
          if (!active) return;
          setDocumentUrl(signedUrl);
        }

        if (storedAttachment?.cover_path) {
          const signedUrl = await createBookAssetSignedUrl(
            BOOK_COVERS_BUCKET,
            storedAttachment.cover_path,
          );
          if (!active) return;
          setCoverUrl(signedUrl);
        }
      } catch (error) {
        if (active) {
          setSchemaUnavailable(error instanceof BookAttachmentsSchemaError);
          setLoadFeedback({
            kind: "error",
            text: getErrorMessage(
              error,
              "Gagal memuat lampiran dari Supabase.",
            ),
          });
        }
      } finally {
        if (active) setLoadingStoredFiles(false);
      }
    }

    void loadStoredFiles();
    return () => {
      active = false;
    };
  }, [reloadKey, userId]);

  async function pickDocument() {
    if (!userId || schemaUnavailable || loadingAction || loadingStoredFiles) {
      return;
    }

    setLoadingAction("document");
    setDocumentFeedback(null);
    let uploadedPath: string | null = null;

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        multiple: false,
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        setDocumentFeedback({
          kind: "info",
          text: "Pemilihan dokumen dibatalkan.",
        });
        return;
      }

      const selectedDocument = result.assets[0];

      console.log("DOKUMEN TERPILIH:", {
        name: selectedDocument?.name,
        uri: selectedDocument?.uri,
        mimeType: selectedDocument?.mimeType,
        size: selectedDocument?.size,
      });

      if (!selectedDocument) {
        throw new Error("Pemilih dokumen tidak mengembalikan file.");
      }

      setSelectedDocumentInfo({
        name: selectedDocument.name,
        size: selectedDocument.size,
        mimeType: selectedDocument.mimeType,
        uri: selectedDocument.uri,
      });

      const contentType =
        selectedDocument.mimeType?.trim() || "application/octet-stream";

      const oldPath = attachment?.document_path;
      const uploaded = await uploadBookAsset({
        userId,
        bucket: BOOK_DOCUMENTS_BUCKET,
        uri: selectedDocument.uri,
        webFile: selectedDocument.file,
        contentType,
        fileName: selectedDocument.name,
      });
      uploadedPath = uploaded.path;

      const signedUrl = await createBookAssetSignedUrl(
        BOOK_DOCUMENTS_BUCKET,
        uploaded.path,
      );
      const savedAttachment = await saveBookAttachment(userId, {
        document_name: selectedDocument.name,
        document_path: uploaded.path,
        document_mime_type: contentType,
        document_size: uploaded.size,
      });
      uploadedPath = null;

      setAttachment(savedAttachment);
      setDocumentUrl(signedUrl);

      let cleanupNotice = "";
      if (oldPath && oldPath !== uploaded.path) {
        try {
          await removeBookAsset(BOOK_DOCUMENTS_BUCKET, oldPath);
        } catch (error) {
          cleanupNotice = ` File lama belum terhapus: ${getErrorMessage(
            error,
            "gagal menghapus objek Storage.",
          )}`;
        }
      }

      setDocumentFeedback({
        kind: cleanupNotice ? "info" : "success",
        text: `Dokumen berhasil diunggah dan disimpan.${cleanupNotice}`,
      });
    } catch (error) {
      if (error instanceof BookAttachmentsSchemaError) {
        setSchemaUnavailable(true);
      }
      let message = getErrorMessage(error, "Dokumen tidak dapat diunggah.");
      if (uploadedPath) {
        try {
          await removeBookAsset(BOOK_DOCUMENTS_BUCKET, uploadedPath);
        } catch (cleanupError) {
          message += ` File sementara gagal dibersihkan: ${getErrorMessage(
            cleanupError,
            "gagal menghapus objek Storage.",
          )}`;
        }
      }
      setDocumentFeedback({ kind: "error", text: message });
    } finally {
      setLoadingAction(null);
    }
  }

  async function pickCover() {
    if (!userId || schemaUnavailable || loadingAction || loadingStoredFiles) {
      return;
    }

    setLoadingAction("cover");
    setCoverFeedback(null);
    let uploadedPath: string | null = null;

    try {
      if (Platform.OS !== "web") {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setCoverFeedback({
            kind: "error",
            text: "Izin galeri ditolak. Aktifkan akses foto di pengaturan perangkat lalu coba lagi.",
          });
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.8,
      });

      if (result.canceled) {
        setCoverFeedback({
          kind: "info",
          text: "Pemilihan foto dibatalkan.",
        });
        return;
      }

      const selectedImage = result.assets[0];
      if (!selectedImage) {
        throw new Error("Galeri tidak mengembalikan foto.");
      }

      const contentType = getCoverMimeType(selectedImage);
      if (!contentType) {
        throw new Error("Tipe foto tidak dikenali. Pilih JPG, PNG, atau WebP.");
      }

      const oldPath = attachment?.cover_path;
      const uploaded = await uploadBookAsset({
        userId,
        bucket: BOOK_COVERS_BUCKET,
        uri: selectedImage.uri,
        webFile: selectedImage.file,
        contentType,
      });
      uploadedPath = uploaded.path;

      const signedUrl = await createBookAssetSignedUrl(
        BOOK_COVERS_BUCKET,
        uploaded.path,
      );
      const savedAttachment = await saveBookAttachment(userId, {
        cover_path: uploaded.path,
      });
      uploadedPath = null;

      setAttachment(savedAttachment);
      setCoverUrl(signedUrl);

      let cleanupNotice = "";
      if (oldPath && oldPath !== uploaded.path) {
        try {
          await removeBookAsset(BOOK_COVERS_BUCKET, oldPath);
        } catch (error) {
          cleanupNotice = ` Foto lama belum terhapus: ${getErrorMessage(
            error,
            "gagal menghapus objek Storage.",
          )}`;
        }
      }

      setCoverFeedback({
        kind: cleanupNotice ? "info" : "success",
        text: `Foto sampul berhasil diunggah dan disimpan.${cleanupNotice}`,
      });
    } catch (error) {
      if (error instanceof BookAttachmentsSchemaError) {
        setSchemaUnavailable(true);
      }
      let message = getErrorMessage(error, "Foto sampul tidak dapat diunggah.");
      if (uploadedPath) {
        try {
          await removeBookAsset(BOOK_COVERS_BUCKET, uploadedPath);
        } catch (cleanupError) {
          message += ` File sementara gagal dibersihkan: ${getErrorMessage(
            cleanupError,
            "gagal menghapus objek Storage.",
          )}`;
        }
      }
      setCoverFeedback({ kind: "error", text: message });
    } finally {
      setLoadingAction(null);
    }
  }

  async function removeDocument() {
    const oldPath = attachment?.document_path;
    if (
      !userId ||
      !oldPath ||
      schemaUnavailable ||
      loadingAction ||
      loadingStoredFiles
    ) {
      return;
    }

    setLoadingAction("remove-document");
    setDocumentFeedback(null);
    try {
      await removeBookAsset(BOOK_DOCUMENTS_BUCKET, oldPath);
    } catch (error) {
      if (error instanceof BookAttachmentsSchemaError) {
        setSchemaUnavailable(true);
      }
      setDocumentFeedback({
        kind: "error",
        text: `File Storage belum terhapus dan data lampiran tetap tersedia: ${getErrorMessage(
          error,
          "gagal menghapus objek Storage.",
        )}`,
      });
      setLoadingAction(null);
      return;
    }

    try {
      const savedAttachment = await saveBookAttachment(userId, {
        document_name: null,
        document_path: null,
        document_mime_type: null,
        document_size: null,
      });
      setAttachment(savedAttachment);
      setDocumentUrl(null);
      setDocumentFeedback({
        kind: "success",
        text: "Dokumen dan file Storage berhasil dihapus.",
      });
    } catch (error) {
      if (error instanceof BookAttachmentsSchemaError) {
        setSchemaUnavailable(true);
      }
      setDocumentFeedback({
        kind: "error",
        text: `File Storage sudah terhapus, tetapi metadata belum diperbarui: ${getErrorMessage(
          error,
          "dokumen tidak dapat dihapus dari data lampiran.",
        )}`,
      });
    } finally {
      setLoadingAction(null);
    }
  }

  async function removeCover() {
    const oldPath = attachment?.cover_path;
    if (
      !userId ||
      !oldPath ||
      schemaUnavailable ||
      loadingAction ||
      loadingStoredFiles
    ) {
      return;
    }

    setLoadingAction("remove-cover");
    setCoverFeedback(null);
    try {
      await removeBookAsset(BOOK_COVERS_BUCKET, oldPath);
    } catch (error) {
      if (error instanceof BookAttachmentsSchemaError) {
        setSchemaUnavailable(true);
      }
      setCoverFeedback({
        kind: "error",
        text: `File Storage belum terhapus dan data lampiran tetap tersedia: ${getErrorMessage(
          error,
          "gagal menghapus objek Storage.",
        )}`,
      });
      setLoadingAction(null);
      return;
    }

    try {
      const savedAttachment = await saveBookAttachment(userId, {
        cover_path: null,
      });
      setAttachment(savedAttachment);
      setCoverUrl(null);
      setCoverFeedback({
        kind: "success",
        text: "Foto sampul dan file Storage berhasil dihapus.",
      });
    } catch (error) {
      if (error instanceof BookAttachmentsSchemaError) {
        setSchemaUnavailable(true);
      }
      setCoverFeedback({
        kind: "error",
        text: `File Storage sudah terhapus, tetapi metadata belum diperbarui: ${getErrorMessage(
          error,
          "foto sampul tidak dapat dihapus dari data lampiran.",
        )}`,
      });
    } finally {
      setLoadingAction(null);
    }
  }

  async function openDocument() {
    if (!documentUrl) return;

    try {
      await Linking.openURL(documentUrl);
    } catch (error) {
      setDocumentFeedback({
        kind: "error",
        text: getErrorMessage(error, "Dokumen tidak dapat dibuka."),
      });
    }
  }

  const hasDocument = Boolean(attachment?.document_path);
  const hasCover = Boolean(attachment?.cover_path);

  return (
    <View style={panelStyles.card}>
      <View style={panelStyles.heading}>
        <View style={panelStyles.headingIcon}>
          <Ionicons name="book-outline" size={20} color={colors.primary} />
        </View>
        <View style={panelStyles.headingCopy}>
          <Text style={panelStyles.title}>Bahan dan sampul buku</Text>
          <Text style={panelStyles.description}>
            Dokumen berbagai format dan foto sampul disimpan pada akun Supabase
            Anda.
          </Text>
        </View>
      </View>

      {loadingStoredFiles ? (
        <View style={panelStyles.loadingRow}>
          <ActivityIndicator color={colors.primary} />
          <Text style={panelStyles.emptyHint}>
            Memuat lampiran tersimpan...
          </Text>
        </View>
      ) : null}

      {loadFeedback ? (
        <View style={panelStyles.loadFeedback}>
          <Text style={panelStyles.error}>{loadFeedback.text}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setReloadKey((current) => current + 1)}
            style={panelStyles.retryButton}
          >
            <Ionicons name="refresh-outline" size={17} color={colors.primary} />
            <Text style={panelStyles.retryText}>Muat Ulang</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={panelStyles.assetCard}>
        <View style={panelStyles.assetHeading}>
          <Ionicons
            name="document-text-outline"
            size={18}
            color={colors.primary}
          />
          <Text style={panelStyles.assetTitle}>Dokumen</Text>
        </View>

        {hasDocument ? (
          <>
            <View style={panelStyles.fileRow}>
              <View style={panelStyles.fileIcon}>
                <Ionicons
                  name="document-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View style={panelStyles.fileCopy}>
                <Text numberOfLines={2} style={panelStyles.fileName}>
                  {attachment?.document_name ?? "Dokumen"}
                </Text>
                <Text style={panelStyles.metadata}>
                  Tipe: {attachment?.document_mime_type ?? "Tidak tersedia"}
                </Text>
                <Text style={panelStyles.metadata}>
                  Ukuran: {formatFileSize(attachment?.document_size ?? null)}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Hapus dokumen tersimpan"
                onPress={() => void removeDocument()}
                disabled={
                  schemaUnavailable ||
                  loadingAction !== null ||
                  loadingStoredFiles
                }
                hitSlop={8}
                style={panelStyles.removeButton}
              >
                {loadingAction === "remove-document" ? (
                  <ActivityIndicator color={colors.danger} size="small" />
                ) : (
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors.danger}
                  />
                )}
              </Pressable>
            </View>
            <Text selectable style={panelStyles.path}>
              Storage path: {attachment?.document_path}
            </Text>
            <Text selectable style={panelStyles.uri}>
              Signed URL (berlaku 1 jam):{" "}
              {documentUrl ?? "Tautan belum tersedia"}
            </Text>
            {documentUrl ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void openDocument()}
                style={[
                  bookStyles.button,
                  panelStyles.secondaryButton,
                  panelStyles.smallButton,
                ]}
              >
                <Ionicons
                  name="open-outline"
                  size={18}
                  color={colors.primary}
                />
                <Text style={panelStyles.secondaryButtonText}>
                  Buka Dokumen
                </Text>
              </Pressable>
            ) : null}
          </>
        ) : (
          <Text style={panelStyles.emptyHint}>
            Belum ada dokumen tersimpan pada akun ini.
          </Text>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => void pickDocument()}
          disabled={
            !userId ||
            schemaUnavailable ||
            loadingAction !== null ||
            loadingStoredFiles
          }
          style={[
            bookStyles.button,
            panelStyles.primaryButton,
            (schemaUnavailable ||
              loadingAction !== null ||
              loadingStoredFiles ||
              !userId) &&
              panelStyles.disabledButton,
          ]}
        >
          {loadingAction === "document" ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Ionicons
              name={hasDocument ? "swap-horizontal-outline" : "add-outline"}
              size={19}
              color={colors.white}
            />
          )}
          <Text style={bookStyles.buttonText}>
            {loadingAction === "document"
              ? "Mengunggah dokumen..."
              : hasDocument
                ? "Ganti Dokumen"
                : "Pilih Dokumen"}
          </Text>
        </Pressable>

        {documentFeedback ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[
              panelStyles.feedback,
              documentFeedback.kind === "error" && panelStyles.error,
              documentFeedback.kind === "success" && panelStyles.success,
            ]}
          >
            {documentFeedback.text}
          </Text>
        ) : null}
        {selectedDocumentInfo && (
          <View
            style={{
              marginTop: 16,
              padding: 16,
              borderRadius: 12,
              backgroundColor: "#F3F4F6",
              gap: 10,
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: "700", color: "#111827" }}>
              Informasi Dokumen
            </Text>

            <Text style={{ color: "#6B7280" }}>Nama File</Text>
            <Text style={{ fontWeight: "600", color: "#111827" }}>
              {selectedDocumentInfo.name}
            </Text>

            <Text style={{ color: "#6B7280" }}>Ukuran</Text>
            <Text style={{ fontWeight: "600", color: "#111827" }}>
              {selectedDocumentInfo.size !== undefined
                ? `${selectedDocumentInfo.size} bytes`
                : "Tidak tersedia"}
            </Text>

            <Text style={{ color: "#6B7280" }}>MIME Type</Text>
            <Text style={{ fontWeight: "600", color: "#111827" }}>
              {selectedDocumentInfo.mimeType || "Tidak diketahui"}
            </Text>

            <Text style={{ color: "#6B7280" }}>URI</Text>
            <Text selectable style={{ fontSize: 12, color: "#111827" }}>
              {selectedDocumentInfo.uri}
            </Text>
          </View>
        )}
      </View>

      <View style={panelStyles.assetCard}>
        <View style={panelStyles.assetHeading}>
          <Ionicons name="image-outline" size={18} color={colors.primary} />
          <Text style={panelStyles.assetTitle}>Foto sampul</Text>
        </View>

        {hasCover && coverUrl ? (
          <View style={panelStyles.coverPreviewWrap}>
            <Image
              accessibilityLabel="Preview foto sampul tersimpan"
              source={{ uri: coverUrl }}
              resizeMode="cover"
              style={panelStyles.coverPreview}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hapus foto sampul tersimpan"
              onPress={() => void removeCover()}
              disabled={
                schemaUnavailable ||
                loadingAction !== null ||
                loadingStoredFiles
              }
              hitSlop={8}
              style={panelStyles.coverRemoveButton}
            >
              {loadingAction === "remove-cover" ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Ionicons name="trash-outline" size={16} color={colors.white} />
              )}
            </Pressable>
          </View>
        ) : (
          <View style={panelStyles.emptyCover}>
            <Ionicons name="image-outline" size={28} color={colors.primary} />
            <Text style={panelStyles.emptyHint}>
              {hasCover
                ? "Tautan preview belum tersedia."
                : "Belum ada sampul tersimpan."}
            </Text>
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => void pickCover()}
          disabled={
            !userId ||
            schemaUnavailable ||
            loadingAction !== null ||
            loadingStoredFiles
          }
          style={[
            bookStyles.button,
            panelStyles.secondaryButton,
            (schemaUnavailable ||
              loadingAction !== null ||
              loadingStoredFiles ||
              !userId) &&
              panelStyles.disabledButton,
          ]}
        >
          {loadingAction === "cover" ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Ionicons
              name={hasCover ? "swap-horizontal-outline" : "images-outline"}
              size={19}
              color={colors.primary}
            />
          )}
          <Text style={panelStyles.secondaryButtonText}>
            {loadingAction === "cover"
              ? "Mengunggah sampul..."
              : hasCover
                ? "Ganti Foto Sampul"
                : "Pilih Foto Sampul"}
          </Text>
        </Pressable>

        {coverFeedback ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[
              panelStyles.feedback,
              coverFeedback.kind === "error" && panelStyles.error,
              coverFeedback.kind === "success" && panelStyles.success,
            ]}
          >
            {coverFeedback.text}
          </Text>
        ) : null}
      </View>

      <Text style={panelStyles.privacyNote}>
        File disimpan privat di Supabase Storage. Signed URL diperbarui saat
        lampiran dimuat kembali.
      </Text>
    </View>
  );
}

const panelStyles = StyleSheet.create({
  card: {
    width: "100%",
    maxWidth: 900,
    gap: 12,
    marginBottom: 20,
    padding: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    shadowColor: "#17243B",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 2,
  },
  headingIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.header,
  },
  headingCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.dark,
    fontSize: 17,
    fontWeight: "700",
  },
  description: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 17,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 8,
  },
  loadFeedback: {
    alignItems: "center",
    gap: 8,
    padding: 12,
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 10,
  },
  retryText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  assetCard: {
    gap: 10,
    padding: 14,
    backgroundColor: "#F8FAFE",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
  },
  assetHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  assetTitle: {
    color: colors.dark,
    fontSize: 14,
    fontWeight: "700",
  },
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
  },
  fileIcon: {
    width: 38,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: colors.header,
  },
  fileCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  fileName: {
    color: colors.dark,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
  metadata: {
    color: colors.text,
    fontSize: 11,
  },
  path: {
    color: colors.text,
    fontSize: 10,
    lineHeight: 14,
  },
  uri: {
    color: colors.text,
    fontSize: 10,
    lineHeight: 14,
  },
  removeButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "#FEF2F2",
  },
  emptyHint: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 17,
  },
  primaryButton: {
    marginBottom: 0,
  },
  secondaryButton: {
    marginBottom: 0,
    backgroundColor: colors.header,
    borderWidth: 1,
    borderColor: "#D6E3FA",
  },
  secondaryButtonText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: "700",
  },
  smallButton: {
    minHeight: 40,
    marginBottom: 0,
    paddingVertical: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  emptyCover: {
    minHeight: 138,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    backgroundColor: colors.header,
  },
  coverPreviewWrap: {
    width: 136,
    height: 182,
    alignSelf: "center",
    position: "relative",
  },
  coverPreview: {
    width: "100%",
    height: "100%",
    borderRadius: 14,
    backgroundColor: colors.header,
  },
  coverRemoveButton: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "#B91C1C",
  },
  feedback: {
    textAlign: "center",
    fontSize: 12,
    lineHeight: 17,
  },
  error: {
    color: colors.danger,
    textAlign: "center",
  },
  success: {
    color: colors.success,
  },
  privacyNote: {
    color: colors.text,
    fontSize: 11,
    lineHeight: 16,
    textAlign: "center",
  },
});

