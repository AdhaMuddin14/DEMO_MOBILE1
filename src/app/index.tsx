import { ActivityIndicator, View } from "react-native";
import { colors } from "../constants/styles";

export default function IndexRoute() {
  return (
    <View style={{
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.background,
    }}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}