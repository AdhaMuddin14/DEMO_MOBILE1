import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { StyleSheet, View } from "react-native";
import { colors } from "../../constants/styles";

type IconName = keyof typeof Ionicons.glyphMap;

function TabIcon({
  focused,
  active,
  inactive,
}: {
  focused: boolean;
  active: IconName;
  inactive: IconName;
}) {
  return (
    <View style={[s.iconWrap, focused && s.iconWrapActive]}>
      <Ionicons
        name={focused ? active : inactive}
        size={21}
        color={focused ? colors.white : colors.text}
      />
    </View>
  );
}

export default function AppLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.text,
        tabBarHideOnKeyboard: true,
        tabBarStyle: s.bar,
        tabBarItemStyle: s.item,
        tabBarLabelStyle: s.label,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Beranda",
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="home" inactive="home-outline" />
          ),
        }}
      />

      <Tabs.Screen
        name="activity"
        options={{
          title: "Aktivitas",
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="checkbox" inactive="checkbox-outline" />
          ),
        }}
      />

      <Tabs.Screen
        name="favorites"
        options={{
          title: "Favorit",
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="heart" inactive="heart-outline" />
          ),
        }}
      />

      <Tabs.Screen
        name="device-access"
        options={{
          title: "Perangkat",
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="phone-portrait" inactive="phone-portrait-outline" />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="person" inactive="person-outline" />
          ),
        }}
      />

      <Tabs.Screen name="search" options={{ href: null }} />
    </Tabs>
  );
}

const s = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 12,
    height: 72,
    borderRadius: 23,
    backgroundColor: colors.card,
    borderTopWidth: 0,
    paddingTop: 7,
    paddingBottom: 7,
    elevation: 12,
    shadowColor: "#20382F",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 7 },
  },
  item: { paddingVertical: 1 },
  label: { fontSize: 10, fontWeight: "700", marginTop: 1 },
  iconWrap: {
    width: 38,
    height: 32,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrapActive: { backgroundColor: colors.primary },
});
