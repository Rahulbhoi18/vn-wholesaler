// app/components/ui/StatCard.js
// Compact dashboard metric tile (value + label) with a colored tint.
import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors, radius, spacing, sizes, weights } from "../../theme";

const TINTS = {
  green: { bg: colors.primaryTint, fg: colors.primaryDark, label: "#6C7C72" },
  amber: { bg: "#FFF6E8", fg: colors.warning, label: "#9C7B45" },
  blue: { bg: "#EAF2FE", fg: colors.info, label: "#5C739A" },
};

export default function StatCard({ value, label, tint = "green", style }) {
  const t = TINTS[tint] || TINTS.green;
  return (
    <View style={[styles.card, { backgroundColor: t.bg }, style]}>
      <Text style={[styles.value, { color: t.fg }]} numberOfLines={1}>{value}</Text>
      <Text style={[styles.label, { color: t.label }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: radius.xl, paddingHorizontal: spacing.md + 2, paddingVertical: spacing.md + 1 },
  value: { fontSize: sizes.h2 - 1, fontWeight: weights.heavy },
  label: { fontSize: sizes.xs, fontWeight: weights.bold, marginTop: 1 },
});
