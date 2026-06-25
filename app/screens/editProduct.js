import React, { useState, useEffect } from "react";
import {
  View, Text, TextInput, StyleSheet, ScrollView, ActivityIndicator, Alert, Modal, Pressable,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../services/api";
import { colors, spacing, radius, sizes, weights, type } from "../theme";
import { Screen, Header, Button, Chips, Icon } from "../components/ui";

const UNITS = ["kg", "litre", "pcs", "box", "dozen"];

export default function EditProduct({ navigation, route }) {
  const product = route.params?.product || {};

  const [name, setName] = useState(product.name || "");
  const [description, setDescription] = useState(product.description || "");
  const [price, setPrice] = useState(String(product.price ?? ""));
  const [quantity, setQuantity] = useState(String(product.quantity ?? ""));
  const [unit, setUnit] = useState(product.unit || "kg");
  const [selectedCategory, setSelectedCategory] = useState(
    product.categoryId?._id ? product.categoryId : null
  );

  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(true);
  const [catModal, setCatModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const initialCatId = product.categoryId?._id || product.categoryId || null;

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest("/categories", "GET");
        const cats = res?.categories || res;
        if (Array.isArray(cats)) {
          setCategories(cats);
          // Resolve the full category object (for emoji/group in the picker).
          const found = cats.find((c) => c._id === initialCatId);
          if (found) setSelectedCategory(found);
        }
      } catch (err) {
        console.log("Category fetch error:", err);
      } finally {
        setCatLoading(false);
      }
    })();
  }, []);

  // Unit chips, including the product's current unit if it's a custom value.
  const unitOptions = UNITS.includes(unit) ? UNITS : [unit, ...UNITS];

  const handleSave = async () => {
    if (!name || !price || !quantity || !unit) {
      Alert.alert("Missing fields", "Please fill name, price, quantity and unit.");
      return;
    }
    if (!selectedCategory) {
      Alert.alert("Missing category", "Please select a category.");
      return;
    }
    try {
      setSaving(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) { Alert.alert("Session expired", "Please login again."); return; }
      await apiRequest(
        `/wholesaler/products/${product._id}`,
        "PUT",
        {
          name: name.trim(),
          description: description.trim(),
          price: Number(price),
          quantity: Number(quantity),
          unit: unit.trim(),
          categoryId: selectedCategory._id,
        },
        token
      );
      navigation.goBack(); // dashboard refetches on focus
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete product", "Are you sure you want to delete this product?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            const token = await AsyncStorage.getItem("token");
            if (!token) return;
            await apiRequest(`/wholesaler/products/${product._id}`, "DELETE", null, token);
            navigation.goBack();
          } catch {
            Alert.alert("Error", "Failed to delete product");
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <Header title="Edit Product" subtitle={product.name} onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={[type.label, styles.label]}>Product name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={colors.inkFaint} />

        <View style={styles.row}>
          <View style={styles.flex1}>
            <Text style={[type.label, styles.label]}>Price (₹)</Text>
            <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="0" placeholderTextColor={colors.inkFaint} />
          </View>
          <View style={styles.flex1}>
            <Text style={[type.label, styles.label]}>Quantity</Text>
            <TextInput style={styles.input} value={quantity} onChangeText={setQuantity} keyboardType="numeric" placeholder="0" placeholderTextColor={colors.inkFaint} />
          </View>
        </View>

        <Text style={[type.label, styles.label]}>Unit</Text>
        <Chips items={unitOptions} value={unit} onChange={setUnit} />

        <Text style={[type.label, styles.label]}>Category</Text>
        {catLoading ? (
          <ActivityIndicator color={colors.primary} style={{ alignSelf: "flex-start", marginVertical: spacing.sm }} />
        ) : (
          <Pressable style={styles.select} onPress={() => setCatModal(true)}>
            <Text style={selectedCategory ? styles.selectValue : styles.selectPlaceholder}>
              {selectedCategory ? `${selectedCategory.emoji || "📦"}  ${selectedCategory.name}` : "Select a category"}
            </Text>
            <Icon name="chevron-down" size={18} color={colors.inkFaint} />
          </Pressable>
        )}

        <Text style={[type.label, styles.label]}>Description</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Short product description…"
          placeholderTextColor={colors.inkFaint}
          multiline
        />

        <Button title="Save changes" iconLeft="tick" onPress={handleSave} loading={saving} style={{ marginTop: spacing.xl }} />
        <Button title="Delete product" variant="danger" iconLeft="close" onPress={handleDelete} style={{ marginTop: spacing.md }} />
      </ScrollView>

      {/* Category picker */}
      <Modal visible={catModal} transparent animationType="slide" onRequestClose={() => setCatModal(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setCatModal(false)}>
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handle} />
            <Text style={[type.h2, { paddingHorizontal: spacing.xxl, marginBottom: spacing.md }]}>Select category</Text>
            <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl }} keyboardShouldPersistTaps="handled">
              {Object.entries(
                categories.reduce((acc, c) => {
                  const g = c.group || "Other";
                  (acc[g] = acc[g] || []).push(c);
                  return acc;
                }, {})
              ).map(([group, cats]) => (
                <View key={group}>
                  <Text style={styles.groupHeader}>{group}</Text>
                  {cats.map((cat) => {
                    const active = selectedCategory?._id === cat._id;
                    return (
                      <Pressable
                        key={cat._id}
                        style={styles.option}
                        onPress={() => { setSelectedCategory(cat); setCatModal(false); }}
                      >
                        <Text style={styles.optionEmoji}>{cat.emoji || "📦"}</Text>
                        <Text style={[styles.optionText, active && styles.optionTextActive]}>{cat.name}</Text>
                        {active ? <Icon name="tick" size={16} color={colors.primary} /> : null}
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.xxxl },
  label: { marginTop: spacing.lg, marginBottom: spacing.sm },
  input: {
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.borderStrong,
    borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingVertical: 14,
    fontSize: sizes.md + 0.5, fontWeight: weights.semibold, color: colors.ink,
  },
  textArea: { minHeight: 80, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: spacing.md },
  flex1: { flex: 1 },

  select: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.borderStrong,
    borderRadius: radius.lg, paddingHorizontal: spacing.lg, height: 52,
  },
  selectValue: { fontSize: sizes.md + 0.5, fontWeight: weights.bold, color: colors.ink },
  selectPlaceholder: { fontSize: sizes.md + 0.5, fontWeight: weights.semibold, color: colors.inkFaint },

  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: "flex-end" },
  modalSheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xxl + 2, borderTopRightRadius: radius.xxl + 2, paddingTop: spacing.md, maxHeight: "75%" },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, alignSelf: "center", marginBottom: spacing.md },
  groupHeader: { fontSize: sizes.xs, fontWeight: weights.heavy, color: colors.inkFaint, letterSpacing: 1, textTransform: "uppercase", paddingHorizontal: spacing.xxl, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  option: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.xxl, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.divider },
  optionEmoji: { fontSize: 20 },
  optionText: { flex: 1, fontSize: sizes.md + 0.5, fontWeight: weights.semibold, color: colors.inkMuted },
  optionTextActive: { color: colors.ink, fontWeight: weights.bold },
});
