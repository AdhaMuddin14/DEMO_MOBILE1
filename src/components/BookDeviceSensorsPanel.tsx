import { Ionicons } from "@expo/vector-icons";
import { CameraView, type CameraType, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors, styles as bookStyles } from "../constants/styles";

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function LocationValue({ label, value }: { label: string; value: string }) {
  return (
    <View style={sensorStyles.locationValue}>
      <Text style={sensorStyles.valueLabel}>{label}</Text>
      <Text selectable style={sensorStyles.valueText}>
        {value}
      </Text>
    </View>
  );
}

export function BookDeviceSensorsPanel() {
  const [location, setLocation] =
    useState<Location.LocationObject | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");


  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<CameraType>("back");
  const [cameraError, setCameraError] = useState("");

  useFocusEffect(
    useCallback(
      () => () => {
        setCameraOpen(false);
        setCameraReady(false);
      },
      [],
    ),
  );

  async function getCurrentLocation() {
    if (locationLoading) return;

    setLocationLoading(true);
    setLocationError("");

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setLocation(null);
        setLocationError(
          permission.canAskAgain
            ? "Izin lokasi ditolak. Izinkan akses lokasi untuk mengambil koordinat."
            : "Izin lokasi dinonaktifkan. Aktifkan akses lokasi BOOKLIST melalui Pengaturan perangkat.",
        );
        return;
      }

      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setLocation(null);
        setLocationError(
          "Layanan lokasi/GPS sedang nonaktif. Aktifkan lokasi perangkat lalu coba lagi.",
        );
        return;
      }

      const result = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      if (
        !result ||
        !Number.isFinite(result.coords.latitude) ||
        !Number.isFinite(result.coords.longitude)
      ) {
        setLocation(null);
        setLocationError(
          "Koordinat belum tersedia. Pastikan perangkat mendapatkan sinyal lokasi, lalu coba lagi.",
        );
        return;
      }

      setLocation(result);
    } catch (error) {
      setLocation(null);
      setLocationError(
        getErrorMessage(
          error,
          "Lokasi tidak dapat diambil. Periksa GPS dan coba lagi.",
        ),
      );
    } finally {
      setLocationLoading(false);
    }
  }

  async function openCamera() {
    if (cameraLoading) return;

    setCameraLoading(true);
    setCameraError("");

    try {
      const permission = cameraPermission?.granted
        ? cameraPermission
        : await requestCameraPermission();

      if (!permission.granted) {
        setCameraError(
          permission.canAskAgain
            ? "Izin kamera belum diberikan. Izinkan akses kamera untuk membuka pratinjau."
            : "Izin kamera dinonaktifkan. Aktifkan akses kamera BOOKLIST melalui Pengaturan perangkat.",
        );
        return;
      }

      setCameraReady(false);
      setCameraOpen(true);
    } catch (error) {
      setCameraError(
        getErrorMessage(error, "Kamera tidak dapat dibuka. Coba lagi."),
      );
    } finally {
      setCameraLoading(false);
    }
  }

  function closeCamera() {
    setCameraOpen(false);
    setCameraReady(false);
  }

  function toggleCameraFacing() {
    setCameraReady(false);
    setCameraFacing((current) => (current === "back" ? "front" : "back"));
  }

  return (
    <View style={sensorStyles.card}>
      <View style={sensorStyles.heading}>
        <View style={sensorStyles.headingIcon}>
          <Ionicons name="hardware-chip-outline" size={20} color={colors.primary} />
        </View>
        <View style={sensorStyles.headingCopy}>
          <Text style={sensorStyles.title}>Akses perangkat</Text>
          <Text style={sensorStyles.description}>
            Uji lokasi GPS dan kamera langsung dari perangkat.
          </Text>
        </View>
      </View>

      <View style={sensorStyles.section}>
        <View style={sensorStyles.sectionHeading}>
          <Ionicons name="navigate-outline" size={18} color={colors.primary} />
          <Text style={sensorStyles.sectionTitle}>Lokasi / GPS</Text>
        </View>
        <Text style={sensorStyles.helper}>
          Lokasi hanya diambil saat tombol ditekan dan izin diberikan.
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => void getCurrentLocation()}
          disabled={locationLoading}
          style={[
            bookStyles.button,
            sensorStyles.primaryButton,
            locationLoading && sensorStyles.disabledButton,
          ]}
        >
          {locationLoading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Ionicons
              name="locate-outline"
              size={19}
              color={colors.white}
            />
          )}
          <Text style={bookStyles.buttonText}>
            {locationLoading ? "Mengambil Lokasi..." : "Ambil Lokasi"}
          </Text>
        </Pressable>

        {locationError ? (
          <Text
            accessibilityLiveRegion="polite"
            style={sensorStyles.errorText}
          >
            {locationError}
          </Text>
        ) : null}

        {location ? (
          <View style={sensorStyles.locationDetails}>
            <LocationValue
              label="Latitude"
              value={location.coords.latitude.toFixed(6)}
            />
            <LocationValue
              label="Longitude"
              value={location.coords.longitude.toFixed(6)}
            />
            <LocationValue
              label="Accuracy"
              value={
                location.coords.accuracy === null
                  ? "Tidak tersedia"
                  : `${location.coords.accuracy.toFixed(1)} m`
              }
            />
          </View>
        ) : !locationError ? (
          <Text style={sensorStyles.emptyText}>
            Koordinat belum tersedia. Tekan Ambil Lokasi untuk memulai.
          </Text>
        ) : null}
      </View>

      <View style={sensorStyles.section}>
        <View style={sensorStyles.sectionHeading}>
          <Ionicons name="camera-outline" size={18} color={colors.primary} />
          <Text style={sensorStyles.sectionTitle}>Kamera</Text>
        </View>
        <Text style={sensorStyles.helper}>
          Pratinjau kamera aktif hanya selama panel ini terbuka.
        </Text>

        {cameraOpen ? (
          <>
            <View style={sensorStyles.cameraFrame}>
              <CameraView
                style={sensorStyles.cameraPreview}
                facing={cameraFacing}
                onCameraReady={() => setCameraReady(true)}
                onMountError={(event) => {
                  setCameraOpen(false);
                  setCameraReady(false);
                  setCameraError(
                    `Kamera gagal dimulai: ${event.message}`,
                  );
                }}
              />
              {!cameraReady ? (
                <View style={sensorStyles.cameraLoading}>
                  <ActivityIndicator color={colors.white} size="large" />
                  <Text style={sensorStyles.cameraLoadingText}>
                    Menyiapkan kamera...
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={sensorStyles.cameraActions}>
              <Pressable
                accessibilityRole="button"
                onPress={toggleCameraFacing}
                style={[
                  bookStyles.button,
                  sensorStyles.secondaryButton,
                  sensorStyles.cameraActionButton,
                ]}
              >
                <Ionicons
                  name="camera-reverse-outline"
                  size={19}
                  color={colors.primary}
                />
                <Text style={sensorStyles.secondaryButtonText}>
                  {cameraFacing === "back" ? "Kamera Depan" : "Kamera Belakang"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={closeCamera}
                style={[
                  bookStyles.button,
                  sensorStyles.secondaryButton,
                  sensorStyles.cameraActionButton,
                ]}
              >
                <Ionicons
                  name="close-outline"
                  size={19}
                  color={colors.primary}
                />
                <Text style={sensorStyles.secondaryButtonText}>Tutup</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => void openCamera()}
            disabled={cameraLoading}
            style={[
              bookStyles.button,
              sensorStyles.primaryButton,
              cameraLoading && sensorStyles.disabledButton,
            ]}
          >
            {cameraLoading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Ionicons
                name="camera-outline"
                size={19}
                color={colors.white}
              />
            )}
            <Text style={bookStyles.buttonText}>
              {cameraLoading ? "Meminta Izin..." : "Buka Kamera"}
            </Text>
          </Pressable>
        )}

        {cameraError ? (
          <Text
            accessibilityLiveRegion="polite"
            style={sensorStyles.errorText}
          >
            {cameraError}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const sensorStyles = StyleSheet.create({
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
  section: {
    gap: 10,
    padding: 14,
    backgroundColor: "#F8FAFE",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    color: colors.dark,
    fontSize: 14,
    fontWeight: "700",
  },
  helper: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 17,
  },
  primaryButton: {
    marginBottom: 0,
  },
  disabledButton: {
    opacity: 0.6,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  emptyText: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
  locationDetails: {
    gap: 8,
  },
  locationValue: {
    gap: 3,
    padding: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
  },
  valueLabel: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "600",
  },
  valueText: {
    color: colors.dark,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },
  cameraFrame: {
    width: "100%",
    aspectRatio: 4 / 3,
    overflow: "hidden",
    backgroundColor: "#111827",
    borderRadius: 14,
  },
  cameraPreview: {
    flex: 1,
  },
  cameraLoading: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "rgba(23, 36, 59, 0.55)",
  },
  cameraLoadingText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "600",
  },
  cameraActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  cameraActionButton: {
    flex: 1,
    minWidth: 140,
    marginBottom: 0,
    backgroundColor: colors.header,
    borderWidth: 1,
    borderColor: "#D6E3FA",
  },
  secondaryButton: {
    backgroundColor: colors.header,
  },
  secondaryButtonText: {
    flexShrink: 1,
    color: colors.primaryDark,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    textAlign: "center",
  },
});
