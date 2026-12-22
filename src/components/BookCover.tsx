import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, View } from "react-native";
import { colors } from "../constants/styles";

export default function BookCover({ uri, large = false }: { uri?: string | null; large?: boolean }) {
  return (
    <View style={[s.cover, large && s.large]}>
      {uri ? <Image source={{ uri }} resizeMode="cover" style={StyleSheet.absoluteFill} /> : (
        <>
          <View style={s.spine} />
          <Ionicons name="book" size={large ? 34 : 26} color="#F7F3E9" />
        </>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  cover: { width: 76, height: 104, borderRadius: 10, overflow: "hidden", backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  large: { width: 142, height: 196, borderRadius: 14 },
  spine: { position: "absolute", left: 9, top: 0, bottom: 0, width: 5, backgroundColor: "#FFFFFF30" },
});
