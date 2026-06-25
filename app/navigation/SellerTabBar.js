// app/navigation/SellerTabBar.js
// Seller bottom navbar: Shop · Orders · (raised + Add) · Profile.
// The center "Add" is not a tab — it pushes the AddProduct screen on the stack.
import React, { useEffect, useRef } from "react";
import { View, Text, Pressable, StyleSheet, Animated } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing, radius, sizes, weights, shadow } from "../theme";

const META = {
  home: { label: "Shop", active: "storefront", inactive: "storefront-outline" },
  orders: { label: "Orders", active: "receipt", inactive: "receipt-outline" },
  profile: { label: "Profile", active: "person", inactive: "person-outline" },
};

function TabButton({ name, focused, onPress }) {
  const meta = META[name];
  const scale = useRef(new Animated.Value(focused ? 1 : 0.92)).current;
  useEffect(() => {
    Animated.spring(scale, { toValue: focused ? 1 : 0.92, useNativeDriver: true, speed: 18, bounciness: 9 }).start();
  }, [focused, scale]);

  return (
    <Pressable style={styles.tab} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: focused }}>
      <Animated.View style={[styles.pill, focused && styles.pillActive, { transform: [{ scale }] }]}>
        <Ionicons name={focused ? meta.active : meta.inactive} size={22} color={focused ? colors.primary : colors.inkFaint} />
      </Animated.View>
      <Text style={[styles.label, { color: focused ? colors.primary : colors.inkFaint }]}>{meta.label}</Text>
    </Pressable>
  );
}

export default function SellerTabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();

  const go = (route, focused) => {
    const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
  };

  const routeByName = (n) => state.routes.find((r) => r.name === n);
  const isFocused = (n) => state.routes[state.index]?.name === n;

  const Tab = (n) => {
    const route = routeByName(n);
    if (!route) return null;
    return <TabButton name={n} focused={isFocused(n)} onPress={() => go(route, isFocused(n))} />;
  };

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 8, height: 66 + insets.bottom }]}>
      {Tab("home")}
      {Tab("orders")}

      {/* Raised center Add → pushes AddProduct on the parent stack */}
      <View style={styles.addWrap}>
        <Pressable
          style={({ pressed }) => [styles.addBtn, pressed && styles.addPressed]}
          onPress={() => (navigation.getParent() ?? navigation).navigate("addProduct")}
          accessibilityLabel="Add product"
        >
          <Ionicons name="add" size={28} color={colors.inkInverse} />
        </Pressable>
        <Text style={styles.addLabel}>Add</Text>
      </View>

      {Tab("profile")}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
    paddingHorizontal: spacing.sm,
    ...shadow.raised,
    shadowOffset: { width: 0, height: -4 },
  },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3 },
  pill: { width: 56, height: 32, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  pillActive: { backgroundColor: colors.primarySoft },
  label: { fontSize: sizes.xs - 0.5, fontWeight: weights.heavy, letterSpacing: 0.1 },

  addWrap: { flex: 1, alignItems: "center", marginTop: -24 },
  addBtn: {
    width: 54, height: 54, borderRadius: 19,
    backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
    ...shadow.primary,
  },
  addPressed: { opacity: 0.9, transform: [{ scale: 0.96 }] },
  addLabel: { fontSize: sizes.xs - 0.5, fontWeight: weights.heavy, color: colors.primary, marginTop: 5 },
});
