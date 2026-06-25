import React, { useState, useCallback, useMemo } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Pressable, LayoutAnimation, Platform, UIManager } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../services/api";
import { colors, spacing, radius, sizes, weights, type, shadow } from "../theme";
import { Screen, Header, Thumb, Badge, Chips, EmptyState, Icon } from "../components/ui";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Seller order statuses (keys match the backend) + colors.
const STATUSES = [
  { key: "pending", label: "Pending", dot: "#F59E0B", fg: colors.warning, bg: colors.warningSoft },
  { key: "shipped", label: "Accepted", dot: colors.info, fg: colors.info, bg: colors.infoSoft },
  { key: "out_for_delivery", label: "Out for delivery", dot: "#7C4DD6", fg: "#7C4DD6", bg: "#F0ECFE" },
  { key: "delivered", label: "Delivered", dot: colors.primary, fg: colors.success, bg: colors.successSoft },
  { key: "cancelled", label: "Cancelled", dot: colors.danger, fg: colors.danger, bg: colors.dangerSoft },
];
const statusOf = (key) => STATUSES.find((s) => s.key === key?.toLowerCase()) || STATUSES[0];

const FILTERS = [
  { label: "New", value: "new" },
  { label: "Packed", value: "packed" },
  { label: "Done", value: "done" },
];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("new");
  const [openId, setOpenId] = useState(null);
  const [savingId, setSavingId] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) return;
      const res = await apiRequest("/wholesaler/orders", "GET", null, token);
      if (Array.isArray(res?.orders)) setOrders(res.orders);
      else if (Array.isArray(res)) setOrders(res);
      else setOrders([]);
    } catch (err) {
      console.log("ORDERS FETCH ERROR 👉", err);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchOrders(); }, []));

  const updateStatus = async (orderId, current, newStatus) => {
    if (newStatus === current) { setOpenId(null); return; }
    try {
      setSavingId(orderId);
      const token = await AsyncStorage.getItem("token");
      await apiRequest(`/wholesaler/orders/${orderId}/status`, "PUT", { status: newStatus }, token);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, status: newStatus } : o)));
      setOpenId(null);
    } catch (err) {
      console.log("STATUS UPDATE ERROR 👉", err);
    } finally {
      setSavingId(null);
    }
  };

  const toggleOpen = (id) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenId((cur) => (cur === id ? null : id));
  };

  const visible = useMemo(() => {
    return orders.filter((o) => {
      if (filter === "new") return o.status === "pending";
      if (filter === "packed") return o.status === "shipped" || o.status === "out_for_delivery";
      return o.status === "delivered" || o.status === "cancelled";
    });
  }, [orders, filter]);

  const newCount = useMemo(() => orders.filter((o) => o.status === "pending").length, [orders]);
  const filterItems = FILTERS.map((f) => (f.value === "new" && newCount ? { ...f, label: `New · ${newCount}` } : f));

  const renderOrder = ({ item }) => {
    const st = statusOf(item.status);
    const total = item.totalAmount ?? (item.product?.price ?? 0) * (item.quantity ?? 1);
    const vendor = item.vendor?.businessName || "Vendor";
    const area = item.vendor?.address?.city || item.vendor?.address?.shopAddress;
    const isOpen = openId === item._id;
    const time = item.createdAt
      ? new Date(item.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      : "";

    return (
      <View style={[styles.card, isOpen && styles.cardOpen]}>
        <View style={styles.cardTop}>
          <View style={styles.idRow}>
            <View style={[styles.dot, { backgroundColor: st.dot }]} />
            <Text style={styles.orderId}>#{item._id?.slice(-6).toUpperCase()}</Text>
          </View>
          <Badge label={st.label} fg={st.fg} bg={st.bg} />
        </View>

        <View style={styles.productRow}>
          <Thumb uri={item.product?.images?.[0]} emoji="📦" colorKey={item.product?.name} size={48} rounded={radius.md} />
          <View style={styles.productInfo}>
            <Text style={styles.productName} numberOfLines={1}>
              {item.product?.name} × {item.quantity}
            </Text>
            <Text style={styles.vendor} numberOfLines={1}>
              {vendor}{area ? ` · ${area}` : ""}
            </Text>
          </View>
          <Text style={styles.total}>₹{total}</Text>
        </View>

        <Pressable style={styles.updateBtn} onPress={() => toggleOpen(item._id)}>
          <Text style={styles.updateBtnText}>Update status</Text>
          <Icon name={isOpen ? "chevron-up" : "chevron-down"} size={15} color={colors.primary} />
        </Pressable>

        {isOpen && (
          <View style={styles.statusList}>
            {savingId === item._id ? (
              <ActivityIndicator color={colors.primary} style={{ paddingVertical: spacing.md }} />
            ) : (
              STATUSES.map((s) => {
                const active = item.status === s.key;
                return (
                  <Pressable
                    key={s.key}
                    style={[styles.statusOption, active && { backgroundColor: s.bg, borderColor: s.fg }]}
                    onPress={() => updateStatus(item._id, item.status, s.key)}
                  >
                    <View style={[styles.dot, { backgroundColor: s.dot }]} />
                    <Text style={[styles.statusLabel, active && { color: s.fg, fontWeight: weights.heavy }]}>{s.label}</Text>
                    {active ? <Icon name="tick" size={15} color={s.fg} /> : null}
                  </Pressable>
                );
              })
            )}
          </View>
        )}

        <Text style={styles.time}>{time}</Text>
      </View>
    );
  };

  return (
    <Screen>
      <Header title="Incoming Orders" large />
      <View style={styles.filters}>
        <Chips items={filterItems} value={filter} onChange={setFilter} />
      </View>

      {loading ? (
        <ActivityIndicator style={{ flex: 1 }} size="large" color={colors.primary} />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(item) => item._id}
          renderItem={renderOrder}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md + 1 }} />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState emoji="🧾" title="No orders here" subtitle="Incoming orders from vendors will appear here." />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { backgroundColor: colors.surface, paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
  list: { padding: spacing.xl, paddingBottom: 110 },

  card: { backgroundColor: colors.surface, borderRadius: radius.xxl + 2, borderWidth: 1, borderColor: colors.border, padding: spacing.lg },
  cardOpen: { borderColor: colors.primary, ...shadow.primary, shadowOpacity: 0.14 },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
  idRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm + 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  orderId: { fontSize: sizes.md, fontWeight: weights.heavy, color: colors.ink },

  productRow: { flexDirection: "row", alignItems: "center", gap: spacing.md + 1 },
  productInfo: { flex: 1, minWidth: 0 },
  productName: { fontSize: sizes.md, fontWeight: weights.bold, color: colors.ink },
  vendor: { fontSize: sizes.sm, fontWeight: weights.semibold, color: colors.inkSubtle, marginTop: 2 },
  total: { fontSize: sizes.lg + 1, fontWeight: weights.heavy, color: colors.primaryDark },

  updateBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5,
    marginTop: spacing.md, backgroundColor: colors.primaryTint, borderRadius: radius.md, paddingVertical: 10,
  },
  updateBtnText: { fontSize: sizes.sm + 0.5, fontWeight: weights.heavy, color: colors.primary },

  statusList: { marginTop: spacing.sm, gap: 7 },
  statusOption: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    backgroundColor: colors.screen, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.transparent,
    paddingHorizontal: spacing.md + 1, paddingVertical: 11,
  },
  statusLabel: { flex: 1, fontSize: sizes.sm + 0.5, fontWeight: weights.bold, color: colors.inkMuted },

  time: { fontSize: sizes.xs, fontWeight: weights.semibold, color: colors.inkFaint, marginTop: spacing.md },
});
