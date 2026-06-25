// app/components/ui/SellerProductRow.js
// Seller's product list row: thumb + name/category + stock + price, with edit.
// Low stock (<= threshold) is highlighted in red. Long-press triggers onDelete.
import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import Thumb from "./Thumb";
import Icon from "./Icon";
import Badge from "./Badge";
import { colors, radius, spacing, sizes, weights } from "../../theme";

const LOW_STOCK = 15;

export default function SellerProductRow({ product, onEdit, onDelete }) {
  const category = product.categoryId?.name;
  const low = Number(product.quantity) <= LOW_STOCK;

  return (
    <Pressable
      onLongPress={onDelete ? () => onDelete(product._id) : undefined}
      style={styles.row}
    >
      <Thumb uri={product.images?.[0]} emoji="📦" colorKey={product.name} size={62} rounded={radius.lg} />
      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
          {category ? <Badge label={category} fg={colors.info} bg="#EAF2FE" style={styles.catBadge} /> : null}
        </View>
        <Text style={[styles.stock, low && styles.stockLow]} numberOfLines={1}>
          {low ? "Low stock" : "In stock"}: {product.quantity} {product.unit || "units"}
        </Text>
        <Text style={styles.price}>
          ₹{product.price}
          <Text style={styles.priceUnit}> /unit</Text>
        </Text>
      </View>
      <Pressable style={styles.editBtn} onPress={() => onEdit?.(product)} hitSlop={6}>
        <Icon name="edit" size={17} color={colors.inkMuted} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md + 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xxl,
    padding: spacing.md - 1,
  },
  info: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  name: { fontSize: sizes.md + 0.5, fontWeight: weights.bold, color: colors.ink, flexShrink: 1 },
  catBadge: { paddingVertical: 2, paddingHorizontal: 7 },
  stock: { fontSize: sizes.sm, fontWeight: weights.semibold, color: colors.inkSubtle, marginVertical: 3 },
  stockLow: { color: colors.danger },
  price: { fontSize: sizes.lg + 1, fontWeight: weights.heavy, color: colors.primaryDark },
  priceUnit: { fontSize: sizes.xs, fontWeight: weights.semibold, color: colors.inkFaint },
  editBtn: {
    width: 38, height: 38, borderRadius: radius.sm + 2,
    borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.surface,
    alignItems: "center", justifyContent: "center",
  },
});
