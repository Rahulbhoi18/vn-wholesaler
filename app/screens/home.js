import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, ScrollView, Pressable, Alert } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../services/api";
import { colors, spacing, radius, sizes, weights } from "../theme";
import {
  Screen, Avatar, StatCard, SellerProductRow, SectionHeading, EmptyState, Button,
} from "../components/ui";

export default function Home({ navigation }) {
  const [isProfileCompleted, setIsProfileCompleted] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({ newOrders: 0, revenue: 0 });
  const [loading, setLoading] = useState(true);

  const fetchHomeData = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const profileRes = await apiRequest("/wholesaler/profile", "GET", null, token);
      if (profileRes?.isProfileCompleted) {
        setIsProfileCompleted(true);
        if (profileRes?.profile?.businessName) setBusinessName(profileRes.profile.businessName);
      }

      const productsRes = await apiRequest("/wholesaler/products", "GET", null, token);
      if (Array.isArray(productsRes)) setProducts(productsRes);

      // Derive dashboard stats from orders (best-effort; ignored on failure).
      try {
        const ordersRes = await apiRequest("/wholesaler/orders", "GET", null, token);
        const orders = Array.isArray(ordersRes?.orders) ? ordersRes.orders : Array.isArray(ordersRes) ? ordersRes : [];
        const newOrders = orders.filter((o) => o.status === "pending").length;
        const revenue = orders.reduce(
          (sum, o) => sum + (o.totalAmount ?? (o.product?.price ?? 0) * (o.quantity ?? 1)),
          0
        );
        setStats({ newOrders, revenue });
      } catch {}
    } catch (error) {
      console.log("HOME FETCH ERROR 👉", error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchHomeData(); }, []));

  const openEdit = (product) => navigation.navigate("editProduct", { product });

  const handleDeleteProduct = (productId) => {
    Alert.alert("Delete product", "Are you sure you want to delete this product?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            const token = await AsyncStorage.getItem("token");
            if (!token) return;
            await apiRequest(`/wholesaler/products/${productId}`, "DELETE", null, token);
            setProducts((prev) => prev.filter((p) => p._id !== productId));
          } catch {
            Alert.alert("Error", "Failed to delete product");
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator style={{ flex: 1 }} size="large" color={colors.primary} />
      </Screen>
    );
  }

  const ListHeader = (
    <View>
      <View style={styles.statRow}>
        <StatCard tint="green" value={products.length} label="Products" />
        <StatCard tint="amber" value={stats.newOrders} label="New orders" />
        <StatCard tint="blue" value={`₹${formatShort(stats.revenue)}`} label="Revenue" />
      </View>
      <SectionHeading title="My products" style={styles.sectionHeading} />
    </View>
  );

  return (
    <Screen>
      {/* Shop header */}
      <View style={styles.header}>
        <View style={styles.headerInfo}>
          <Text style={styles.eyebrow}>Your shop</Text>
          <Text style={styles.shopName} numberOfLines={1}>{businessName || "My Store"}</Text>
        </View>
        <Pressable onPress={() => navigation.navigate("profile")} hitSlop={8} accessibilityLabel="Open profile">
          <Avatar name={businessName || "My Store"} size={46} rounded={radius.lg} onSurface />
        </Pressable>
      </View>

      {products.length === 0 ? (
        <ScrollView contentContainerStyle={styles.emptyScroll}>
          {ListHeader}
          <EmptyState
            emoji="📦"
            title="No products yet"
            subtitle={
              isProfileCompleted
                ? "Tap the + button below to add your first product."
                : "Complete your profile to start listing products."
            }
            action={
              !isProfileCompleted ? (
                <Button title="Set up profile" variant="secondary" block={false} onPress={() => navigation.navigate("profile")} />
              ) : null
            }
          />
        </ScrollView>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <SellerProductRow product={item} onEdit={openEdit} onDelete={handleDeleteProduct} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
          ListHeaderComponent={ListHeader}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Screen>
  );
}

// 48000 → "48k"
function formatShort(n) {
  if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: colors.surface, paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.lg,
  },
  headerInfo: { flex: 1, marginRight: spacing.md },
  eyebrow: { fontSize: sizes.sm + 0.5, fontWeight: weights.medium, color: colors.inkSubtle },
  shopName: { fontSize: sizes.xxl, fontWeight: weights.heavy, color: colors.ink },

  list: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: 110 },
  emptyScroll: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: 110, flexGrow: 1 },
  statRow: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.xxl },
  sectionHeading: { marginBottom: spacing.md },
});
