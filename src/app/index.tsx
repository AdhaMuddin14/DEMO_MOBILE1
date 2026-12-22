import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { colors } from "../constants/styles";
import { useAuth } from "../contexts/AuthContext";

export default function IndexRoute() {
  const { session, loading } = useAuth();
  if (loading) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}><ActivityIndicator color={colors.primary} size="large" /></View>;
  return <Redirect href={session ? "/(app)" : "/(auth)/login"} />;
}
