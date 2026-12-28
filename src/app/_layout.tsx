import { Stack } from "expo-router";
import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { useNotificationListener } from "../services/useNotificationListener";
import "../services/notificationService";

function RootNavigation() {
  const { session, loading } = useAuth();

  useNotificationListener(!loading && !!session);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={loading}>
        <Stack.Screen name="index" />
      </Stack.Protected>

      <Stack.Protected guard={!loading && !session}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>

      <Stack.Protected guard={!loading && !!session}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="detail" />
        <Stack.Screen name="explore" />
      </Stack.Protected>
    </Stack>
  );
}

export default function Layout() {
  return (
    <AuthProvider>
      <RootNavigation />
    </AuthProvider>
  );
}