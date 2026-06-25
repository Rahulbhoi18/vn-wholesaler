// app/components/ui/CategoryTile.js
// Category cell: pastel emoji square + label. Two layouts:
//  - "compact" (Home 4-up row): icon over label, no card chrome
//  - "card"    (Categories grid): bordered white card
import React from "react";
import { Pressable, View, Text, StyleSheet } from "react-native";
import { colors, radius, spacing, sizes, weights, tileColorFor } from "../../theme";

export default function CategoryTile({ name, emoji = "📦", onPress, variant = "card", active = false }) {
  const bg = tileColorFor(name || emoji);
  const isCard = variant === "card";
  return (
    <Pressable onPress={onPress} style={[styles.base, isCard && styles.card, ({ pressed }) => pressed && styles.pressed]}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: bg },
          isCard ? styles.iconCard : styles.iconCompact,
          active && styles.iconActive,
        ]}
      >
        <Text style={{ fontSize: isCard ? 24 : 26 }}>{emoji}</Text>
      </View>
      <Text style={[styles.label, active && styles.labelActive]} numberOfLines={2}>{name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: "center", gap: 7 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xxl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  pressed: { opacity: 0.9 },
  iconWrap: { alignItems: "center", justifyContent: "center" },
  iconCard: { width: 48, height: 48, borderRadius: radius.lg },
  iconCompact: { width: "100%", aspectRatio: 1, borderRadius: radius.xl },
  iconActive: { borderWidth: 2, borderColor: colors.primary },
  label: { fontSize: sizes.xs, fontWeight: weights.bold, color: colors.inkMuted, textAlign: "center" },
  labelActive: { color: colors.primary },
});
